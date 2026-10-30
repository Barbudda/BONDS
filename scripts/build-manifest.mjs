#!/usr/bin/env node
// build-manifest.mjs — génère bonds.manifest.json, l'index de tous les assets de core/ et annexe/.
// Jamais édité à la main : `npm run manifest`. Voir docs/adr/0001-cadrage.md, section « Manifeste ».
//
// Usage : node scripts/build-manifest.mjs [--check] [--quiet] [--help]
//   --check   n'écrit rien ; code de sortie 1 si le manifeste sur disque diffère de ce qui serait
//             généré (genere_le et bondsCommit sont ignorés dans la comparaison)
//   --quiet   n'affiche que les problèmes et le bilan
//
// Ce qui est parcouru :
//   core/skills/<nom>/SKILL.md                  → skill:<nom>        (cli:<nom> si le sidecar dit "type": "cli")
//   annexe/skills/<pack>/<nom>/SKILL.md         → skill:<pack>/<nom>
//   core/agents/<nom>.md                        → agent:<nom>
//   annexe/agents/<pack>/<nom>.md               → agent:<pack>/<nom>
//   core/design-md/<slug>.md (sauf INDEX.md)    → design-md:<slug>
//   annexe/design-md/<slug>.md                  → design-md:<slug>   (tier annexe, sidecar <slug>.meta.json)
//   core/mcp/servers.json (chaque clé)          → mcp:<clé>          (métadonnées dans son bloc "bonds")
//   annexe/mcp/servers.json (chaque clé)        → mcp:<clé>          (tier annexe, jamais injecté par equip)
//
// Le frontmatter (name, description, tools, platforms, license) reste la source de vérité ; le sidecar
// (bonds.meta.json pour un skill, <id>.meta.json pour un agent ou un design-md) porte le reste, complété
// par defaultMeta(). Exporte buildManifest() et compareWithDisk() pour scripts/doctor.mjs.

import { execFileSync } from "node:child_process";
import { basename, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { P, SKILL_META, metaFor } from "./lib/paths.mjs";
import { asList, parseFrontmatter } from "./lib/frontmatter.mjs";
import { hashPath, sha1 } from "./lib/hash.mjs";
import { isFile, listDirs, listFiles, readJson, readText } from "./lib/fs.mjs";
import {
  MANIFEST_VERSION, STATUTS, TIERS, TYPES, assetId, defaultMeta, readManifest, validateAsset, writeManifest,
} from "./lib/manifest.mjs";
import { log, parseArgs } from "./lib/log.mjs";

/** Packs reconnus dans annexe/ (un pack = une origine). Un autre nom n'est qu'un avertissement. */
export const PACKS = ["hermes", "superpowers", "ecc", "ruflo", "second", "claude-seo", "autres"];

/** Étage annexe des MCP et des DESIGN.md : consultables, jamais injectés par equip (facultatifs sur disque). */
export const ANNEXE_MCP = join(P.annexe, "mcp", "servers.json");
export const ANNEXE_DESIGN_MD = join(P.annexe, "design-md");

/** Fichiers .md qui ne sont jamais des assets. */
const NON_ASSET_MD = new Set(["INDEX.md", "README.md"]);

/** Clés de frontmatter projetées dans l'entrée ; les autres sont conservées sous `frontmatter`. */
const FM_PROJETEES = new Set([
  "name", "description", "tools", "allowed-tools", "platforms", "license", "licence", "__invalid_frontmatter",
]);

const toPosix = (p) => p.split("\\").join("/");
const rel = (p) => toPosix(relative(P.root, p));

/** JSON canonique (clés triées) : sert aux empreintes et aux comparaisons. */
export function stableStringify(v) {
  if (Array.isArray(v)) return `[${v.map(stableStringify).join(",")}]`;
  if (v && typeof v === "object") {
    return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stableStringify(v[k])}`).join(",")}}`;
  }
  return JSON.stringify(v) ?? "null";
}

/** SHA du commit courant de BONDS, ou null (pas de git, pas de dépôt, dossier OneDrive sans .git…). */
export function gitCommit() {
  try {
    const out = execFileSync("git", ["rev-parse", "HEAD"], {
      cwd: P.root, stdio: ["ignore", "pipe", "ignore"], windowsHide: true, timeout: 10_000,
    });
    const sha = out.toString("utf8").trim();
    return /^[0-9a-f]{40}$/.test(sha) ? sha : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------------------------
// Lecture des sources
// ---------------------------------------------------------------------------------------------

/** Lit un sidecar JSON ; `meta` vaut {} s'il est absent ou illisible (l'erreur est renvoyée à part). */
function readSidecar(file) {
  if (!isFile(file)) return { meta: {}, erreur: null };
  try {
    const meta = readJson(file);
    if (!meta || typeof meta !== "object" || Array.isArray(meta)) {
      return { meta: {}, erreur: `${rel(file)} : le sidecar doit être un objet JSON` };
    }
    return { meta, erreur: null };
  } catch (e) {
    return { meta: {}, erreur: `${rel(file)} : sidecar illisible (${e.message})` };
  }
}

/** Lit le frontmatter d'un .md ; `invalide` = YAML cassé (parseur réel, cf. lib/frontmatter.mjs). */
function readFm(file) {
  const { data, body } = parseFrontmatter(readText(file));
  const invalide = data.__invalid_frontmatter === true;
  const fm = { ...data };
  delete fm.__invalid_frontmatter;
  return { fm, invalide, body };
}

const texte = (v) => (typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim());

const estScalaire = (v) => v == null || ["string", "number", "boolean"].includes(typeof v);
/** Valeur « plate » de frontmatter : scalaire, liste de scalaires, ou `metadata` (objet de scalaires). */
const estPlat = (k, v) =>
  estScalaire(v)
  || (Array.isArray(v) && v.every(estScalaire))
  || (k === "metadata" && v && typeof v === "object" && Object.values(v).every(estScalaire));

/**
 * Construit une entrée du manifeste (contrat 8) à partir d'un frontmatter et d'un sidecar.
 * Ordre des clés stable : identité, contenu, puis métadonnées du sidecar.
 */
function makeEntry({ type, tier, idName, fallbackName, path, hash, fm, meta, pack = null, extra = {} }) {
  const m = defaultMeta(meta);
  const entry = {
    id: assetId(type, idName),
    type,
    tier,
    name: texte(fm.name) || fallbackName,
    path,
    description: texte(fm.description),
    hash,
    tools: asList(fm.tools ?? fm["allowed-tools"]),
    source: m.source ?? null,
    sourceType: m.sourceType ?? null,
    licence: m.licence ?? fm.license ?? fm.licence ?? null,
    langue: m.langue,
    statut: m.statut,
    runtime: m.runtime,
    plateformes: Array.isArray(m.plateformes) && m.plateformes.length ? m.plateformes : asList(fm.platforms),
    tags: Array.isArray(m.tags) ? m.tags : [],
    categories: Array.isArray(m.categories) ? m.categories : [],
    resume_fr: texte(m.resume_fr),
    importe_le: m.importe_le ?? null,
    derniere_verif: m.derniere_verif ?? null,
    note: texte(m.note),
    ...extra,
  };
  if (pack) entry.pack = pack;
  // Le reste du frontmatter n'est gardé que s'il est plat : les systèmes de design complets
  // (colors, typography, components…) d'un DESIGN.md restent dans le fichier, pas dans l'index.
  const reste = Object.fromEntries(Object.entries(fm).filter(([k, v]) => !FM_PROJETEES.has(k) && estPlat(k, v)));
  if (Object.keys(reste).length) entry.frontmatter = reste;
  return entry;
}

/** Valide et range une entrée ; les problèmes sont bloquants pour core, signalés pour annexe. */
function addAsset(res, entry, { invalide = false, erreur = null } = {}) {
  const pb = validateAsset(entry);
  if (invalide) pb.push("frontmatter YAML invalide");
  if (erreur) pb.push(erreur);
  if (res.ids.has(entry.id)) pb.push(`identifiant en double (déjà vu dans ${res.ids.get(entry.id)})`);
  else res.ids.set(entry.id, entry.path);
  if (pb.length) res.problems.push({ id: entry.id, tier: entry.tier, path: entry.path, problemes: pb });
  else if (entry.tier === "core" && !entry.description) {
    res.warnings.push(`${entry.id} : description absente dans le frontmatter`);
  }
  res.assets.push(entry);
}

function collectSkillDir({ dir, tier, idName, pack, res }) {
  const skillMd = join(dir, "SKILL.md");
  if (!isFile(skillMd)) {
    res.warnings.push(`${rel(dir)} : pas de SKILL.md, dossier ignoré`);
    return;
  }
  const { fm, invalide } = readFm(skillMd);
  const { meta, erreur } = readSidecar(join(dir, SKILL_META));
  const type = meta.type === "cli" ? "cli" : "skill";
  const entry = makeEntry({
    type, tier, idName, fallbackName: basename(dir), path: rel(dir), hash: hashPath(dir), fm, meta, pack,
  });
  addAsset(res, entry, { invalide, erreur });
}

function collectAgentsIn(dir, tier, pack, res) {
  for (const sub of listDirs(dir)) {
    res.warnings.push(`${rel(join(dir, sub))} : sous-dossier ignoré (les agents sont des fichiers .md à plat)`);
  }
  for (const f of listFiles(dir, ".md")) {
    if (NON_ASSET_MD.has(f)) continue;
    const file = join(dir, f);
    const slug = f.replace(/\.md$/i, "");
    const { fm, invalide } = readFm(file);
    const { meta, erreur } = readSidecar(metaFor(file));
    const entry = makeEntry({
      type: "agent", tier, idName: pack ? `${pack}/${slug}` : slug, fallbackName: slug,
      path: rel(file), hash: hashPath(file), fm, meta, pack,
    });
    addAsset(res, entry, { invalide, erreur });
  }
}

/** DESIGN.md à plat dans un dossier (core/design-md ou annexe/design-md) ; même id `design-md:<slug>` aux deux étages. */
function collectDesignMdIn(dir, tier, res) {
  for (const sub of listDirs(dir)) {
    res.warnings.push(`${rel(join(dir, sub))} : sous-dossier ignoré (attendu ${rel(dir)}/<slug>.md)`);
  }
  for (const f of listFiles(dir, ".md")) {
    if (NON_ASSET_MD.has(f)) continue;
    const file = join(dir, f);
    const slug = f.replace(/\.md$/i, "");
    const { fm, invalide } = readFm(file);
    const { meta, erreur } = readSidecar(metaFor(file));
    // Un DESIGN.md est un document de référence copié tel quel, jamais chargé par Claude Code : un
    // frontmatter YAML cassé (fréquent en amont, descriptions non citées) est signalé sans bloquer.
    if (invalide) res.warnings.push(`${rel(file)} : frontmatter YAML invalide (fichier amont conservé tel quel), nom = slug`);
    const entry = makeEntry({
      type: "design-md", tier, idName: slug, fallbackName: slug,
      path: rel(file), hash: hashPath(file), fm, meta,
    });
    addAsset(res, entry, { erreur });
  }
}

/**
 * Catalogue MCP (core/mcp/servers.json ou annexe/mcp/servers.json). Le catalogue core est attendu (son
 * absence est signalée) ; l'annexe est facultative. Même id `mcp:<clé>` aux deux étages : une clé
 * présente dans les deux catalogues est un doublon signalé par addAsset.
 */
function collectMcpIn(file, tier, res) {
  if (!isFile(file)) {
    if (tier === "core") res.warnings.push(`${rel(file)} absent : aucun serveur MCP core dans le manifeste`);
    return;
  }
  let catalogue;
  try {
    catalogue = readJson(file);
  } catch (e) {
    res.problems.push({ id: "mcp:*", tier, path: rel(file), problemes: [`catalogue illisible (${e.message})`] });
    return;
  }
  const servers = catalogue?.mcpServers && typeof catalogue.mcpServers === "object" ? catalogue.mcpServers : {};
  for (const [key, srv] of Object.entries(servers)) {
    const { bonds = {}, ...conf } = srv && typeof srv === "object" ? srv : {};
    const command = typeof conf.command === "string" ? conf.command : "";
    const args = Array.isArray(conf.args) ? conf.args.map(String) : [];
    const pkg = command === "npx" ? args.find((a) => !a.startsWith("-")) ?? null : null;
    const meta = { ...bonds };
    delete meta.secret;
    delete meta.type;
    if (!meta.source && pkg) meta.source = `npm:${pkg}`;
    if (!meta.sourceType && pkg) meta.sourceType = "npm";
    if (!meta.runtime) meta.runtime = command === "docker" ? "docker" : command === "npx" || command === "node" ? "node" : "binaire";
    const secret = Array.isArray(bonds.secret) ? bonds.secret.map(String) : Object.keys(conf.env ?? {});
    const entry = makeEntry({
      type: "mcp", tier, idName: key, fallbackName: key, path: rel(file),
      // Empreinte de la configuration seule (sans le bloc "bonds"), pour qu'un changement de
      // métadonnée ne fasse pas croire à equip/update que le serveur a changé.
      hash: sha1(stableStringify(conf)),
      fm: { description: texte(bonds.resume_fr) },
      meta,
      extra: { command, args, secret },
    });
    addAsset(res, entry, {});
  }
}

// ---------------------------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------------------------

const tierRank = (t) => (TIERS.indexOf(t) === -1 ? TIERS.length : TIERS.indexOf(t));
const cmpAssets = (a, b) => tierRank(a.tier) - tierRank(b.tier) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/**
 * Parcourt core/ et annexe/ et construit le manifeste en mémoire (rien n'est écrit).
 * @returns {{ manifest: object, problems: {id,tier,path,problemes:string[]}[], warnings: string[] }}
 */
export function buildManifest() {
  const res = { assets: [], problems: [], warnings: [], ids: new Map() };

  for (const name of listDirs(P.coreSkills)) {
    collectSkillDir({ dir: join(P.coreSkills, name), tier: "core", idName: name, pack: null, res });
  }
  for (const pack of listDirs(P.annexeSkills)) {
    const packDir = join(P.annexeSkills, pack);
    if (!PACKS.includes(pack)) res.warnings.push(`annexe/skills/${pack} : pack inconnu (attendus : ${PACKS.join(", ")})`);
    if (isFile(join(packDir, "SKILL.md"))) {
      res.warnings.push(`annexe/skills/${pack}/SKILL.md : skill posé directement sous le pack, ignoré (attendu annexe/skills/<pack>/<nom>/SKILL.md)`);
    }
    for (const name of listDirs(packDir)) {
      collectSkillDir({ dir: join(packDir, name), tier: "annexe", idName: `${pack}/${name}`, pack, res });
    }
  }

  collectAgentsIn(P.coreAgents, "core", null, res);
  for (const pack of listDirs(P.annexeAgents)) {
    if (!PACKS.includes(pack)) res.warnings.push(`annexe/agents/${pack} : pack inconnu (attendus : ${PACKS.join(", ")})`);
    collectAgentsIn(join(P.annexeAgents, pack), "annexe", pack, res);
  }
  for (const f of listFiles(P.annexeAgents, ".md")) {
    res.warnings.push(`annexe/agents/${f} : agent posé directement sous annexe/agents, ignoré (attendu annexe/agents/<pack>/<nom>.md)`);
  }

  collectDesignMdIn(P.coreDesignMd, "core", res);
  collectDesignMdIn(ANNEXE_DESIGN_MD, "annexe", res);
  collectMcpIn(P.coreMcp, "core", res);
  collectMcpIn(ANNEXE_MCP, "annexe", res);

  res.assets.sort(cmpAssets);
  const manifest = {
    version: MANIFEST_VERSION,
    genere_le: new Date().toISOString(),
    bondsCommit: gitCommit(),
    compte: {
      core: res.assets.filter((a) => a.tier === "core").length,
      annexe: res.assets.filter((a) => a.tier === "annexe").length,
    },
    assets: res.assets,
  };
  return { manifest, problems: res.problems, warnings: res.warnings };
}

/**
 * Compare un manifeste construit au fichier sur disque, en ignorant genere_le et bondsCommit
 * (sinon chaque commit rendrait le manifeste « périmé » et chaque régénération ferait un commit).
 * @returns {{ existe: boolean, aJour: boolean, ajoutes: string[], supprimes: string[], modifies: string[], autres: string[] }}
 */
export function compareWithDisk(manifest) {
  const r = { existe: isFile(P.manifest), aJour: false, ajoutes: [], supprimes: [], modifies: [], autres: [] };
  if (!r.existe) return r;
  let disk;
  try {
    disk = readManifest();
  } catch (e) {
    r.autres.push(`bonds.manifest.json illisible (${e.message})`);
    return r;
  }
  const entete = (m) => {
    const c = { ...m };
    delete c.genere_le;
    delete c.bondsCommit;
    delete c.assets;
    return c;
  };
  if (stableStringify(entete(disk)) !== stableStringify(entete(manifest))) r.autres.push("en-tête différent (version ou compte)");
  const parId = (m) => new Map((Array.isArray(m.assets) ? m.assets : []).map((a) => [a.id, a]));
  const avant = parId(disk);
  const apres = parId(manifest);
  for (const id of apres.keys()) if (!avant.has(id)) r.ajoutes.push(id);
  for (const id of avant.keys()) if (!apres.has(id)) r.supprimes.push(id);
  for (const [id, e] of apres) {
    if (avant.has(id) && stableStringify(avant.get(id)) !== stableStringify(e)) r.modifies.push(id);
  }
  r.aJour = !r.ajoutes.length && !r.supprimes.length && !r.modifies.length && !r.autres.length;
  return r;
}

// ---------------------------------------------------------------------------------------------
// Affichage
// ---------------------------------------------------------------------------------------------

function printTable(entete, lignes) {
  const rows = [entete, ...lignes].map((r) => r.map(String));
  const largeurs = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length)));
  for (const [n, r] of rows.entries()) {
    console.log("  " + r.map((c, i) => (i === 0 ? c.padEnd(largeurs[i]) : c.padStart(largeurs[i]))).join("  "));
    if (n === 0) console.log("  " + largeurs.map((l) => "-".repeat(l)).join("  "));
  }
}

function printResume(manifest, problems, warnings) {
  const { assets, compte } = manifest;
  const n = (pred) => assets.filter(pred).length;
  const ligne = (label, pred) => [label, n((a) => a.tier === "core" && pred(a)), n((a) => a.tier === "annexe" && pred(a)), n(pred)];

  log.h("Manifeste");
  printTable(
    ["Type", "core", "annexe", "total"],
    [...TYPES.map((t) => ligne(t, (a) => a.type === t)), ["total", compte.core, compte.annexe, assets.length]],
  );
  console.log("");
  printTable(
    ["Statut", "core", "annexe", "total"],
    STATUTS.map((s) => ligne(s, (a) => a.statut === s)),
  );
  console.log("");
  console.log(`  Commit : ${manifest.bondsCommit ?? "(hors git)"} · problèmes : ${problems.length} · avertissements : ${warnings.length}`);
}

function usage() {
  console.log(`build-manifest — génère bonds.manifest.json à partir de core/ et annexe/.

Usage : node scripts/build-manifest.mjs [--check] [--quiet] [--help]

  --check   n'écrit rien ; code 1 si le manifeste sur disque diffère de ce qui serait généré
            (genere_le et bondsCommit ignorés)
  --quiet   n'affiche que les problèmes et le bilan
  --help    cette aide

Code de sortie 1 si un asset core est invalide (frontmatter YAML cassé, sidecar illisible, statut
« incompatible », énumération inconnue…). Les assets annexe invalides sont seulement signalés.
Racine : ${P.root} (surchargeable par BONDS_HOME).`);
}

const listeCourte = (arr, max = 20) =>
  arr.slice(0, max).map((x) => `    - ${x}`).join("\n") + (arr.length > max ? `\n    … et ${arr.length - max} autre(s)` : "");

function main() {
  const args = parseArgs();
  if (args.help || args.h) {
    usage();
    return 0;
  }
  const t0 = Date.now();
  const { manifest, problems, warnings } = buildManifest();

  if (!args.quiet) for (const w of warnings) log.warn(w);
  for (const p of problems) log.err(`${p.id} (${p.tier}, ${p.path}) : ${p.problemes.join(" ; ")}`);
  if (!args.quiet) printResume(manifest, problems, warnings);

  let code = 0;
  if (args.check) {
    const cmp = compareWithDisk(manifest);
    if (!cmp.existe) {
      log.err("bonds.manifest.json absent : lance `npm run manifest`.");
      code = 1;
    } else if (!cmp.aJour) {
      log.err(`bonds.manifest.json périmé : ${cmp.ajoutes.length} ajout(s), ${cmp.supprimes.length} suppression(s), ${cmp.modifies.length} modifié(s)${cmp.autres.length ? `, ${cmp.autres.join(", ")}` : ""}. Lance \`npm run manifest\`.`);
      if (cmp.ajoutes.length) console.log(`  Ajoutés :\n${listeCourte(cmp.ajoutes)}`);
      if (cmp.supprimes.length) console.log(`  Supprimés :\n${listeCourte(cmp.supprimes)}`);
      if (cmp.modifies.length) console.log(`  Modifiés :\n${listeCourte(cmp.modifies)}`);
      code = 1;
    } else {
      log.ok(`bonds.manifest.json à jour (${manifest.assets.length} assets).`);
    }
  } else {
    writeManifest(manifest);
    log.ok(`bonds.manifest.json écrit : ${manifest.assets.length} assets (${manifest.compte.core} core, ${manifest.compte.annexe} annexe) en ${Date.now() - t0} ms.`);
  }

  const coreInvalides = problems.filter((p) => p.tier === "core");
  if (coreInvalides.length) {
    log.err(`${coreInvalides.length} asset(s) core invalide(s) : corrige le frontmatter ou le sidecar avant de continuer.`);
    code = 1;
  }
  return code;
}

const estPrincipal = Boolean(process.argv[1])
  && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (estPrincipal) process.exitCode = main();
