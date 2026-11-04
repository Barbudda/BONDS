#!/usr/bin/env node
// doctor.mjs — bilan de santé de BONDS. Code de sortie 1 si au moins un contrôle échoue.
//
// Usage : node scripts/doctor.mjs [--json] [--verbose] [--help]
//
// Contrôles :
//   a. manifeste à jour et assets core valides (via build-manifest.mjs)      échec
//   b. aucun secret : catalogue MCP en ${VAR}, aucun motif de clé en clair   échec
//   c. aucun asset core « incompatible »                                     échec
//   d. loadouts cohérents (skills, agents, MCP, templates existants)         échec
//   e. Node ≥ 22 (échec) ; Python disponible (avertissement)
//   f. tâche planifiée Windows « BONDS-veille »                              avertissement
//   g. skill /bonds installé dans ~/.claude/skills/bonds                     avertissement
//   h. fichiers d'état de la veille présents et lisibles                     avertissement
//
// Ne lit aucun .env et n'affiche jamais la valeur d'un secret détecté (seulement fichier, ligne, motif).

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";

import { P } from "./lib/paths.mjs";
import { isFile, listFiles, readJson, walk } from "./lib/fs.mjs";
import { hashPath , hashDir } from "./lib/hash.mjs";
import { log, parseArgs } from "./lib/log.mjs";
import { inspecter, chargerExceptions, appliquerExceptions, formater } from "./lib/garde.mjs";
import { buildManifest, compareWithDisk } from "./build-manifest.mjs";

const toPosix = (p) => p.split("\\").join("/");
const rel = (p) => toPosix(relative(P.root, p));

/** Rapport : une ligne par contrôle. etat ∈ ok | echec | avert | info. */
const rapport = [];
const ajoute = (etat, nom, message, details = []) => rapport.push({ etat, nom, message, details });
const ok = (nom, message, details) => ajoute("ok", nom, message, details);
const echec = (nom, message, details) => ajoute("echec", nom, message, details);
const avert = (nom, message, details) => ajoute("avert", nom, message, details);
const info = (nom, message, details) => ajoute("info", nom, message, details);

/** Lance une commande (sans shell, puis avec shell sur Windows si introuvable) ; sortie ou null si échec. */
function tryRun(cmd, args, { shell = false } = {}) {
  const r = spawnSync(cmd, args, {
    stdio: ["ignore", "pipe", "pipe"], windowsHide: true, timeout: 15_000, encoding: "utf8", shell,
  });
  if (r.error) {
    if (!shell && r.error.code === "ENOENT" && process.platform === "win32") return tryRun(cmd, args, { shell: true });
    return null;
  }
  if (r.status !== 0) return null;
  return `${r.stdout ?? ""}${r.stderr ?? ""}`.trim();
}

// ---------------------------------------------------------------------------------------------
// a. Manifeste et validité des assets
// ---------------------------------------------------------------------------------------------

function controleManifeste() {
  let construit;
  try {
    construit = buildManifest();
  } catch (e) {
    echec("manifeste", `génération impossible : ${e.message}`);
    return null;
  }
  const { manifest, problems, warnings } = construit;
  const n = manifest.compte;
  const cmp = compareWithDisk(manifest);
  const diff = [
    ...cmp.ajoutes.map((id) => `ajouté : ${id}`),
    ...cmp.supprimes.map((id) => `supprimé : ${id}`),
    ...cmp.modifies.map((id) => `modifié : ${id}`),
    ...cmp.autres,
  ];
  if (!cmp.existe) echec("manifeste", "bonds.manifest.json absent — lance `npm run manifest`");
  else if (!cmp.aJour) {
    echec("manifeste", `bonds.manifest.json périmé (${cmp.ajoutes.length} ajout(s), ${cmp.supprimes.length} suppression(s), ${cmp.modifies.length} modifié(s)) — lance \`npm run manifest\``, diff);
  } else ok("manifeste", `à jour : ${manifest.assets.length} assets (${n.core} core, ${n.annexe} annexe)`);

  const fmt = (p) => `${p.id} : ${p.problemes.join(" ; ")}`;
  const corePb = problems.filter((p) => p.tier === "core");
  const annexePb = problems.filter((p) => p.tier !== "core");
  if (corePb.length) echec("assets core", `${corePb.length} asset(s) core invalide(s)`, corePb.map(fmt));
  else ok("assets core", `${n.core} asset(s) core valide(s)`);
  if (annexePb.length) avert("assets annexe", `${annexePb.length} asset(s) annexe invalide(s), non bloquant`, annexePb.map(fmt));
  if (warnings.length) avert("génération", `${warnings.length} avertissement(s) de build-manifest`, warnings);
  return manifest;
}

// ---------------------------------------------------------------------------------------------
// b. Secrets
// ---------------------------------------------------------------------------------------------

/** Formes admises pour une valeur d'env du catalogue MCP : `${VAR}`, ou un placeholder de chemin résolu par equip. */
const PLACEHOLDER = /^(\$\{[A-Z0-9_]+\}|\{\{(PROJECT_ROOT|OBSIDIAN_VAULT)\}\}(\/[^\s]*)?)$/;

/** Motifs de clés en clair. Les libellés sont affichés, jamais la valeur. */
const MOTIFS = [
  { motif: "sk-ant-… (Anthropic)", re: /sk-ant-[A-Za-z0-9_-]{20,}/g },
  { motif: "ghp_… (GitHub)", re: /ghp_[A-Za-z0-9]{20,}/g },
  { motif: "github_pat_… (GitHub)", re: /github_pat_[A-Za-z0-9_]{20,}/g },
  { motif: "xoxb-/xoxp-… (Slack)", re: /xox[bp]-[A-Za-z0-9-]{10,}/g },
  { motif: "AKIA… (AWS)", re: /\bAKIA[0-9A-Z]{16}\b/g },
  { motif: "apikey_…", re: /apikey_[A-Za-z0-9]{12,}/gi },
  { motif: "clé privée PEM", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g, pem: true },
];

/** Valeurs d'exemple des documentations importées (xxxx, …, EXAMPLE, your-token) : pas des secrets. */
const FAUX_POSITIF = /xxxx|\.\.\.|example|exemple|your|placeholder|redacted|\*{3}|0{8}|1234567/i;

const EXT_BINAIRES = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".pdf", ".zip", ".gz", ".tgz", ".7z", ".rar",
  ".woff", ".woff2", ".ttf", ".otf", ".eot", ".mp4", ".mp3", ".wav", ".webm", ".wasm", ".exe", ".dll",
  ".node", ".pyc", ".so", ".dylib", ".jar", ".class", ".bin",
]);
const TAILLE_MAX = 2 * 1024 * 1024;

function controleSecrets() {
  const details = [];

  // Catalogue MCP : chaque valeur d'env doit être un placeholder ${VAR}.
  if (isFile(P.coreMcp)) {
    let servers = {};
    try {
      servers = readJson(P.coreMcp)?.mcpServers ?? {};
    } catch (e) {
      details.push(`core/mcp/servers.json illisible (${e.message})`);
    }
    for (const [cle, srv] of Object.entries(servers)) {
      const env = srv && typeof srv === "object" && srv.env && typeof srv.env === "object" ? srv.env : {};
      for (const [nom, val] of Object.entries(env)) {
        if (typeof val !== "string" || !PLACEHOLDER.test(val)) {
          details.push(`core/mcp/servers.json : ${cle} → env ${nom} n'est pas un placeholder (attendu "\${${nom}}", {{PROJECT_ROOT}} ou {{OBSIDIAN_VAULT}})`);
        }
      }
    }
  }

  // Motifs de clés dans tous les fichiers texte des dossiers versionnés (node_modules et .git exclus).
  const dossiers = [P.core, P.annexe, P.veille, join(P.root, "scripts"), join(P.root, "skill")];
  let analyses = 0;
  let ignores = 0;
  for (const d of dossiers) {
    for (const f of walk(d)) {
      if (EXT_BINAIRES.has(extname(f).toLowerCase())) { ignores++; continue; }
      let buf;
      try {
        if (statSync(f).size > TAILLE_MAX) { ignores++; continue; }
        buf = readFileSync(f);
      } catch {
        continue;
      }
      if (buf.subarray(0, 8000).includes(0)) { ignores++; continue; }
      analyses++;
      const lignes = buf.toString("utf8").split(/\r?\n/);
      for (let i = 0; i < lignes.length; i++) {
        for (const { motif, re, pem } of MOTIFS) {
          re.lastIndex = 0;
          let m;
          while ((m = re.exec(lignes[i]))) {
            if (pem) {
              // Un en-tête PEM seul (cité dans une doc) n'est pas une clé : il faut un corps base64 derrière.
              const suivante = lignes.slice(i + 1, i + 4).find((l) => l.trim());
              if (!suivante || !/^[A-Za-z0-9+/=]{40,}$/.test(suivante.trim())) continue;
            } else if (FAUX_POSITIF.test(m[0])) continue;
            details.push(`${rel(f)}:${i + 1} : motif ${motif}`);
          }
        }
      }
    }
  }

  if (details.length) echec("secrets", `${details.length} valeur(s) suspecte(s) — la valeur n'est jamais affichée, corrige ou déplace-la dans .env`, details);
  else ok("secrets", `aucun secret détecté (${analyses} fichiers texte analysés, ${ignores} binaires ou volumineux ignorés)`);
}

// ---------------------------------------------------------------------------------------------
// b bis. Garde-barrière : ce qui est injecté dans une session ne doit pas chercher à détourner
// l'agent. Contrôle de lecture seule, aucun fichier n'est exécuté. Voir scripts/lib/garde.mjs.
// ---------------------------------------------------------------------------------------------

function controleGarde() {
  const exceptions = chargerExceptions(join(P.core, "garde-exceptions.json"));
  const lots = [];
  for (const famille of ["skills", "agents", "design-md"]) {
    const base = join(P.core, famille);
    if (!isDirSafe(base)) continue;
    if (famille === "skills") {
      for (const d of listDirsSafe(base)) lots.push({ id: `core/skills/${d}`, chemin: join(base, d) });
    } else {
      lots.push({ id: `core/${famille}`, chemin: base });
    }
  }

  const details = [];
  let bloquants = 0;
  for (const lot of lots) {
    const r = appliquerExceptions(inspecter(lot.chemin), lot.id, exceptions);
    if (!r.constats.length) continue;
    bloquants += r.bloquants;
    for (const ligne of formater(r.constats, `${lot.id} `)) details.push(ligne);
  }

  if (bloquants) {
    echec("garde-barrière", `${bloquants} motif(s) bloquant(s) dans le core — un asset injecté ne doit pas détourner l'agent`, details);
  } else if (details.length) {
    avert("garde-barrière", `${details.length} signalement(s) non bloquant(s) dans le core`, details);
  } else {
    ok("garde-barrière", `${lots.length} asset(s) core contrôlés, aucun motif suspect`);
  }
}

/** Petits utilitaires locaux : le garde ne doit jamais faire tomber le doctor sur un dossier absent. */
function isDirSafe(p) {
  try { return statSync(p).isDirectory(); } catch { return false; }
}
function listDirsSafe(p) {
  try { return readdirSync(p, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name); } catch { return []; }
}

// ---------------------------------------------------------------------------------------------
// c. Compatibilité du core
// ---------------------------------------------------------------------------------------------

function controleCompatibilite(manifest) {
  if (!manifest) return;
  const inc = manifest.assets.filter((a) => a.tier === "core" && a.statut === "incompatible").map((a) => a.id);
  if (inc.length) echec("compatibilité", `${inc.length} asset(s) core « incompatible » — à déplacer dans annexe/`, inc);
  else ok("compatibilité", "aucun asset core incompatible");
}

/** Claude Code tronque description + when_to_use à 1 536 caractères dans le listing des skills (doc du 2026-09). */
const MAX_DESCRIPTION = 1536;

function controleDescriptions(manifest) {
  if (!manifest) return;
  const longs = manifest.assets
    .filter((a) => a.tier === "core" && ["skill", "cli", "agent"].includes(a.type))
    .map((a) => ({ id: a.id, n: `${a.description ?? ""}${a.when_to_use ?? ""}`.length }))
    .filter((x) => x.n > MAX_DESCRIPTION);
  if (longs.length) avert("descriptions", `${longs.length} asset(s) core dont la description dépasse ${MAX_DESCRIPTION} caractères (tronquée par Claude Code : mettre le cas d'usage en premier)`, longs.map((x) => `${x.id} : ${x.n} caractères`));
  else ok("descriptions", `aucune description core au-dessus de ${MAX_DESCRIPTION} caractères`);
}

// ---------------------------------------------------------------------------------------------
// d. Loadouts
// ---------------------------------------------------------------------------------------------

const LOADOUTS_ATTENDUS = ["base", "vitrine-premium", "saas-webapp"];

function controleLoadouts(manifest) {
  const fichiers = listFiles(P.coreLoadouts, ".json");
  if (!fichiers.length) {
    info("loadouts", "aucun loadout dans core/loadouts (phase 2 non commencée) : contrôle ignoré");
    return;
  }
  if (!manifest) {
    avert("loadouts", "manifeste non construit : loadouts non vérifiés");
    return;
  }
  const nomsCore = (types) => new Set(
    manifest.assets.filter((a) => a.tier === "core" && types.includes(a.type)).map((a) => a.id.slice(a.type.length + 1)),
  );
  const skills = nomsCore(["skill", "cli"]);
  const agents = nomsCore(["agent"]);
  const mcp = nomsCore(["mcp"]);
  const templates = new Set(listFiles(P.coreTemplates, ".md"));
  const ids = new Set(fichiers.map((f) => f.replace(/\.json$/i, "")));
  const liste = (v) => (Array.isArray(v) ? v.map(String) : []);
  const pb = [];
  const remarques = [];

  for (const f of fichiers) {
    const id = f.replace(/\.json$/i, "");
    let lo;
    try {
      lo = readJson(join(P.coreLoadouts, f));
    } catch (e) {
      pb.push(`${f} : JSON illisible (${e.message})`);
      continue;
    }
    if (!lo || typeof lo !== "object" || Array.isArray(lo)) {
      pb.push(`${f} : doit être un objet JSON`);
      continue;
    }
    if (lo.id && lo.id !== id) pb.push(`${f} : id « ${lo.id} » différent du nom de fichier`);
    if (lo.herite != null && !ids.has(String(lo.herite))) pb.push(`${id} : hérite d'un loadout inconnu « ${lo.herite} »`);
    for (const s of liste(lo.skills)) if (!skills.has(s)) pb.push(`${id} : skill core introuvable « ${s} »`);
    for (const a of liste(lo.agents)) if (!agents.has(a)) pb.push(`${id} : agent core introuvable « ${a} »`);
    for (const m of liste(lo.mcp)) if (!mcp.has(m)) pb.push(`${id} : serveur MCP introuvable dans core/mcp/servers.json « ${m} »`);
    if (lo.template && !templates.has(String(lo.template))) pb.push(`${id} : template introuvable core/templates/${lo.template}`);
    if (!lo.template) remarques.push(`${id} : aucun template déclaré`);
    if (lo.design_md === true && !manifest.assets.some((a) => a.type === "design-md")) {
      remarques.push(`${id} : design_md = true mais core/design-md est vide`);
    }
  }
  for (const attendu of LOADOUTS_ATTENDUS) if (!ids.has(attendu)) remarques.push(`loadout attendu absent : ${attendu}.json`);

  // Pôles (core/poles) : mêmes références à vérifier, sans héritage.
  const pFichiers = existsSync(P.corePoles) ? listFiles(P.corePoles, ".json") : [];
  for (const f of pFichiers) {
    const id = f.replace(/\.json$/i, "");
    let po;
    try { po = readJson(join(P.corePoles, f)); } catch (e) { pb.push(`pôle ${f} : JSON illisible (${e.message})`); continue; }
    if (po.id && po.id !== id) pb.push(`pôle ${f} : id « ${po.id} » différent du nom de fichier`);
    for (const s of liste(po.skills)) if (!skills.has(s)) pb.push(`pôle ${id} : skill core introuvable « ${s} »`);
    for (const a of liste(po.agents)) if (!agents.has(a)) pb.push(`pôle ${id} : agent core introuvable « ${a} »`);
    for (const m of liste(po.mcp)) if (!mcp.has(m)) pb.push(`pôle ${id} : serveur MCP introuvable « ${m} »`);
    if (po.chef && !liste(po.skills).includes(String(po.chef))) pb.push(`pôle ${id} : le chef « ${po.chef} » n'est pas dans ses skills`);
    if (po.template && !templates.has(String(po.template))) pb.push(`pôle ${id} : template introuvable core/templates/${po.template}`);
  }
  if (pFichiers.length) info("poles", `${pFichiers.length} pôle(s) : ${pFichiers.map((f) => f.replace(/\.json$/i, "")).join(", ")}`);

  if (pb.length) echec("loadouts", `${pb.length} référence(s) cassée(s) dans core/loadouts`, [...pb, ...remarques]);
  else if (remarques.length) avert("loadouts", `${fichiers.length} loadout(s) cohérent(s), ${remarques.length} remarque(s)`, remarques);
  else ok("loadouts", `${fichiers.length} loadout(s) cohérent(s) : ${[...ids].join(", ")}`);
}

// ---------------------------------------------------------------------------------------------
// e. Runtimes
// ---------------------------------------------------------------------------------------------

function controleRuntimes() {
  const majeure = Number(process.versions.node.split(".")[0]);
  if (majeure >= 22) ok("node", `Node ${process.versions.node}`);
  else echec("node", `Node ${process.versions.node} : BONDS exige Node ≥ 22`);

  const py = tryRun("py", ["-3", "--version"]) ?? tryRun("python", ["--version"]);
  if (py) ok("python", `${py.split("\n")[0]} (stdlib seulement, jamais de pip)`);
  else avert("python", "Python introuvable (py -3 / python) : les skills python-stdlib ne tourneront pas");
}

// ---------------------------------------------------------------------------------------------
// f. Tâche planifiée
// ---------------------------------------------------------------------------------------------

function controleTache() {
  if (process.platform !== "win32") {
    info("tâche planifiée", "hors Windows : contrôle ignoré");
    return;
  }
  if (tryRun("schtasks", ["/Query", "/TN", "BONDS-veille"]) != null) ok("tâche planifiée", "BONDS-veille présente dans le Planificateur");
  else avert("tâche planifiée", "BONDS-veille absente — voir docs/VEILLE.md pour la créer (schtasks /Create … node veille/run.mjs)");
}

// ---------------------------------------------------------------------------------------------
// g. Skill /bonds global
// ---------------------------------------------------------------------------------------------

function controleSkill() {
  // Le marqueur bonds.home.txt n'existe que côté installé : il ne doit pas faire croire à une différence.
  const IGNORE_SKILL = { ignore: ["bonds.meta.json", "bonds.home.txt"] };
  const cible = toPosix(P.claudeSkillBonds);
  if (!isFile(join(P.claudeSkillBonds, "SKILL.md"))) {
    avert("skill /bonds", `${cible} absent — lance \`npm run install-skill\``);
    return;
  }
  if (isFile(join(P.skillSrc, "SKILL.md"))) {
    try {
      if (hashDir(P.skillSrc, IGNORE_SKILL) !== hashDir(P.claudeSkillBonds, IGNORE_SKILL)) {
        avert("skill /bonds", "installé mais différent de skill/bonds — relance `npm run install-skill`");
        return;
      }
    } catch {
      // Comparaison impossible (OneDrive, droits) : la présence suffit.
    }
  }
  ok("skill /bonds", `installé dans ${cible}`);
}

// ---------------------------------------------------------------------------------------------
// h. État de la veille
// ---------------------------------------------------------------------------------------------

function controleVeille() {
  const attendus = [
    ["state.json", P.veilleState, (d) => d && typeof d === "object" && !Array.isArray(d)],
    ["seen.json", P.veilleSeen, (d) => Array.isArray(d?.ids)],
    ["rejets.json", P.veilleRejets, (d) => Array.isArray(d?.ids) && Array.isArray(d?.urls)],
  ];
  const pb = [];
  for (const [nom, file, forme] of attendus) {
    if (!isFile(file)) {
      pb.push(`veille/${nom} absent`);
      continue;
    }
    try {
      if (!forme(readJson(file))) pb.push(`veille/${nom} : forme inattendue`);
    } catch (e) {
      pb.push(`veille/${nom} illisible (${e.message})`);
    }
  }
  const sources = listFiles(P.veilleSources, ".mjs").length;
  let nouveaux = 0;
  for (const c of listFiles(P.veilleCandidats, ".json")) {
    try {
      if ((readJson(join(P.veilleCandidats, c)).statut ?? "nouveau") === "nouveau") nouveaux++;
    } catch {
      // candidat illisible : ignoré ici, run.mjs le signalera
    }
  }
  if (pb.length) avert("veille", `état de la veille incomplet — un premier \`npm run veille\` le crée`, pb);
  else ok("veille", `état lisible · ${sources} collecteur(s) · ${nouveaux} candidat(s) à trier (/bonds veille)`);
}

// ---------------------------------------------------------------------------------------------
// Affichage
// ---------------------------------------------------------------------------------------------

function afficher(args) {
  const max = args.verbose ? Infinity : 25;
  const sortie = { ok: log.ok, echec: log.err, avert: log.warn, info: (...a) => log.info("·", ...a) };
  log.h("Docteur BONDS");
  console.log(`  Racine : ${toPosix(P.root)}`);
  for (const c of rapport) {
    sortie[c.etat](`${c.nom} — ${c.message}`);
    const d = c.details ?? [];
    for (const x of d.slice(0, max)) console.log(`      - ${x}`);
    if (d.length > max) console.log(`      … et ${d.length - max} autre(s) (--verbose pour tout voir)`);
  }
  const n = (e) => rapport.filter((c) => c.etat === e).length;
  log.h("Bilan");
  console.log(`  ${n("ok")} ok · ${n("echec")} échec(s) · ${n("avert")} avertissement(s) · ${n("info")} info`);
  console.log(n("echec") ? "  BONDS a besoin d'une intervention : corrige les échecs ci-dessus." : "  BONDS est en bonne santé.");
}

function usage() {
  console.log(`doctor — bilan de santé de BONDS (manifeste, secrets, compatibilité, loadouts, machine).

Usage : node scripts/doctor.mjs [--json] [--verbose] [--help]

  --json      rapport en JSON (pour le skill /bonds)
  --verbose   affiche tous les détails (par défaut : 25 lignes par contrôle)
  --help      cette aide

Code de sortie 1 si un contrôle échoue (manifeste périmé, asset core invalide ou incompatible, secret
en clair, loadout cassé, Node < 22). Les autres contrôles ne donnent que des avertissements.
Racine : ${P.root} (surchargeable par BONDS_HOME).`);
}

function main() {
  const args = parseArgs();
  if (args.help || args.h) {
    usage();
    return 0;
  }
  const manifest = controleManifeste();
  controleSecrets();
  controleGarde();
  controleCompatibilite(manifest);
  controleDescriptions(manifest);
  controleLoadouts(manifest);
  controleRuntimes();
  controleTache();
  controleSkill();
  controleVeille();

  const echecs = rapport.filter((c) => c.etat === "echec").length;
  if (args.json) {
    console.log(JSON.stringify({ date: new Date().toISOString(), bondsHome: toPosix(P.root), sain: echecs === 0, controles: rapport }, null, 2));
  } else afficher(args);
  return echecs ? 1 : 0;
}

process.exitCode = main();
