#!/usr/bin/env node
// admit.mjs — applique les décisions de triage de `/bonds veille`, sans IA et sans surprise.
//
// Le skill lit les candidats, Hugo décide en session, puis ce script exécute : clone, copie, sidecar,
// entrée de catalogue MCP, statut du candidat, rejets.json. Rien n'est installé ni exécuté (aucun
// `npx`, aucun script du dépôt cloné). Voir docs/ADMISSION.md pour le protocole.
//
// Usage : node scripts/admit.mjs <decisions.json> [--dry-run] [--only-tier=annexe] [--force] [--tmp=<dossier>] [--help]
//
// Entrée : { "decisions": [ { id, file, title, url, kind, decision, name, resume_fr, raison, licence,
//   windows_ok, runtime, categories, install: { type: "git"|"npm-mcp"|"none", repo_url, subpath,
//   mcp_command, mcp_args, env_vars } } ] }
//   file      nom du fichier candidat sous veille/candidats/ (repli : recherche par id)
//   decision  rejeter | plus-tard | admettre-core | admettre-annexe
//   kind      skill | cli | plugin | agent | design | mcp
//
// Comportement :
//   rejeter          id + url dans veille/rejets.json (dédoublonné) ; candidat → statut "rejeté"
//   plus-tard        candidat → statut "plus-tard"
//   admettre-*       kind skill/cli/plugin/agent/design + install.type "git" : clone --depth 1 dans le
//                    dossier temporaire (réutilisé s'il existe), localisation de l'asset (subpath, SKILL.md
//                    racine, skills/ ou .claude/skills/ → un asset par sous-dossier, plafond 15), copie
//                    dans core/ ou annexe/…/autres/, sidecar bonds.meta.json ou <nom>.meta.json.
//                    kind mcp + install.type "npm-mcp" : entrée dans core/mcp/servers.json ou
//                    annexe/mcp/servers.json (env en ${VAR} uniquement, jamais de valeur en clair).
//                    kind mcp autre : skill annexe si un SKILL.md existe, sinon candidat "plus-tard"
//                    avec la note « installation manuelle requise ».
//   --only-tier=annexe   rétrograde les décisions core en annexe (tierDemande: "core" dans le candidat)
//   --force              écrase une destination existante (sinon : erreur, rien n'est touché)
//   --dry-run            n'écrit rien dans BONDS (ni core/, ni annexe/, ni veille/) ; les clones dans le
//                        dossier temporaire sont tout de même faits pour prévisualiser ce qui serait copié
//   --tmp=<dossier>      dossier des clones (défaut : BONDS_ADMIT_TMP, sinon <tmp système>/bonds-admit)
//   --max-sous-assets=N  plafond de sous-assets copiés par dépôt (défaut 15, max 200)
//   --ignorer-garde      passe outre le garde-barrière (motifs bloquants signalés, asset copié quand même)
//
// Garde-barrière : avant toute copie, l'asset cloné est contrôlé par scripts/lib/garde.mjs
// (injection de prompt, exfiltration, obfuscation, secrets, binaires, hooks d'installation).
// Un motif bloquant refuse la copie et l'explique. Rien n'est exécuté pendant le contrôle.
//
// Termine par un tableau (admis core / admis annexe / rejetés / plus-tard / erreurs). Code 1 s'il y a
// au moins une erreur. Ensuite : `npm run manifest` puis `npm run doctor`.

import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { P, SKILL_META, metaFor } from "./lib/paths.mjs";
import {
  copyDir, copyFile, ensureDir, isDir, isFile, listDirs, listFiles, readJson, readText, walk, writeJson,
} from "./lib/fs.mjs";
import { CATEGORIES, RUNTIMES, defaultMeta } from "./lib/manifest.mjs";
import { log, parseArgs } from "./lib/log.mjs";
import { inspecter, formater, chargerExceptions, appliquerExceptions } from "./lib/garde.mjs";
import { ANNEXE_DESIGN_MD, ANNEXE_MCP } from "./build-manifest.mjs";

const DECISIONS = ["rejeter", "plus-tard", "admettre-core", "admettre-annexe"];
const KINDS_GIT = new Set(["skill", "cli", "plugin", "agent", "design"]);
const KINDS = new Set([...KINDS_GIT, "mcp"]);
// Plafond par defaut. Un depot qui porte trente skills en perdrait la moitie en silence :
// `--max-sous-assets=N` le releve, et l'avertissement nomme toujours ce qui est omis.
const MAX_SOUS_ASSETS_DEFAUT = 15;
let MAX_SOUS_ASSETS = MAX_SOUS_ASSETS_DEFAUT;
export function reglerPlafond(n) {
  if (Number.isInteger(n) && n > 0 && n <= 200) MAX_SOUS_ASSETS = n;
}
const NOTE_MANUEL = "installation manuelle requise";
const PACK = "autres";

/** Nom d'asset ou clé de catalogue : un segment de chemin sûr, sans point double. */
const NOM_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/;
/** Variable d'environnement : identifiant majuscule, jamais une valeur. */
const ENV_RE = /^[A-Z][A-Z0-9_]*$/;
/** Un argument qui ressemble à un jeton : motifs connus, ou longue chaîne alphanumérique mêlant lettres et chiffres. */
const JETON_RE = /sk-ant-|ghp_|github_pat_|xox[bp]-|\bAKIA[0-9A-Z]{16}\b|(token|key|secret|password|pwd)=|^(?=.*\d)(?=.*[A-Za-z])[A-Za-z0-9_-]{24,}$/i;

const toPosix = (p) => p.split("\\").join("/");
const rel = (p) => toPosix(relative(P.root, p));
const nowIso = () => new Date().toISOString();
const today = () => nowIso().slice(0, 10);
const texte = (v) => (typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim());

// ---------------------------------------------------------------------------------------------
// Dépôt : URL, clone, localisation de l'asset
// ---------------------------------------------------------------------------------------------

/**
 * Normalise une URL de dépôt. Accepte http(s) seulement (pas de ssh, pas de chemin local) ; une URL
 * GitHub `…/tree/<branche>/<chemin>` ou `…/blob/<branche>/<fichier>` donne le dépôt et, à défaut
 * d'un `install.subpath` explicite, le sous-chemin.
 */
export function parseRepoUrl(raw) {
  const s = texte(raw);
  if (!s) throw new Error("install.repo_url manquant");
  let u;
  try {
    u = new URL(s);
  } catch {
    throw new Error(`install.repo_url invalide : ${s}`);
  }
  if (!["http:", "https:"].includes(u.protocol)) throw new Error(`install.repo_url doit être en http(s) : ${s}`);
  const segs = u.pathname.split("/").filter(Boolean);
  const host = u.hostname.toLowerCase();
  if (host === "github.com" || host === "www.github.com") {
    if (segs.length < 2) throw new Error(`URL GitHub incomplète (attendu owner/repo) : ${s}`);
    const repo = segs[1].replace(/\.git$/i, "");
    const cloneUrl = `https://github.com/${segs[0]}/${repo}`;
    let subpath = null;
    if ((segs[2] === "tree" || segs[2] === "blob") && segs.length > 4) subpath = segs.slice(4).join("/");
    return { cloneUrl, subpath, host: "github.com", sourceType: "github" };
  }
  return { cloneUrl: `${u.origin}${u.pathname.replace(/\/+$/, "")}`, subpath: null, host, sourceType: "git" };
}

/** Nom déduit de l'URL du dépôt (dernier segment, en minuscules, caractères sûrs). */
export function nomDepuisUrl(cloneUrl) {
  const last = cloneUrl.split("/").filter(Boolean).pop() ?? "";
  return last.replace(/\.git$/i, "").toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^[-.]+|[-.]+$/g, "");
}

function runGit(args, cwd) {
  const opts = { cwd, stdio: ["ignore", "pipe", "pipe"], windowsHide: true, timeout: 180_000, encoding: "utf8" };
  let r = spawnSync("git", args, opts);
  if (r.error && r.error.code === "ENOENT" && process.platform === "win32") r = spawnSync("git", args, { ...opts, shell: true });
  if (r.error) throw new Error(`git introuvable ou injoignable (${r.error.message})`);
  if (r.status !== 0) {
    const err = `${r.stderr ?? ""}`.trim().split(/\r?\n/).filter(Boolean).pop() ?? `code ${r.status}`;
    throw new Error(`git clone a échoué : ${err}`);
  }
}

/** Clone superficiel dans `dest`, ou réutilise un clone déjà présent (même session, relance après erreur). */
function cloneDepot(cloneUrl, dest) {
  if (isDir(dest) && (isDir(join(dest, ".git")) || listDirs(dest).length || listFiles(dest).length)) {
    return { reutilise: true };
  }
  ensureDir(dest);
  runGit(["clone", "--depth", "1", "--quiet", "--", cloneUrl, dest], P.root);
  return { reutilise: false };
}

/** Sous-dossiers `<dir>/<x>/SKILL.md`. */
const skillDirsIn = (dir) => listDirs(dir).filter((d) => isFile(join(dir, d, "SKILL.md"))).map((d) => join(dir, d));
const mdFilesIn = (dir) => listFiles(dir, ".md").filter((f) => !/^(README|INDEX|CHANGELOG|LICENSE)\.md$/i.test(f)).map((f) => join(dir, f));

/** Applique le plafond : renvoie { pris, omis }. */
function plafonne(list) {
  return { pris: list.slice(0, MAX_SOUS_ASSETS), omis: list.slice(MAX_SOUS_ASSETS).map((p) => basename(p)) };
}

/**
 * Localise le ou les assets dans un clone selon le kind. Renvoie { assets: [{type, src, name}], omis }.
 * type ∈ skill | agent | design (un `cli` ou un `plugin` est copié comme un skill).
 */
export function localiserAssets(root, { kind, name, subpath }) {
  const sub = subpath ? resolve(root, subpath.replace(/^[\\/]+/, "")) : null;
  if (sub && !sub.toLowerCase().startsWith(root.toLowerCase())) throw new Error(`install.subpath sort du dépôt : ${subpath}`);
  if (sub && !isDir(sub) && !isFile(sub)) throw new Error(`install.subpath introuvable dans le clone : ${subpath}`);
  const unique = (type, src) => ({ assets: [{ type, src, name }], omis: [] });
  const collection = (type, srcs) => {
    const { pris, omis } = plafonne(srcs);
    return {
      assets: pris.map((src) => ({ type, src, name: `${name}--${basename(src).replace(/\.md$/i, "").toLowerCase()}` })),
      omis,
    };
  };

  if (kind === "design") {
    if (sub) {
      if (isFile(sub)) return unique("design", sub);
      if (isFile(join(sub, "DESIGN.md"))) return unique("design", join(sub, "DESIGN.md"));
      throw new Error(`aucun DESIGN.md dans install.subpath ${subpath}`);
    }
    if (isFile(join(root, "DESIGN.md"))) return unique("design", join(root, "DESIGN.md"));
    throw new Error("aucun DESIGN.md à la racine du dépôt : précise install.subpath");
  }

  if (kind === "agent") {
    if (sub) {
      if (isFile(sub) && /\.md$/i.test(sub)) return unique("agent", sub);
      if (isDir(sub) && mdFilesIn(sub).length) return collection("agent", mdFilesIn(sub));
      throw new Error(`install.subpath ne pointe ni un agent .md ni un dossier d'agents : ${subpath}`);
    }
    for (const d of ["agents", ".claude/agents"]) {
      const files = mdFilesIn(join(root, d));
      if (files.length) return collection("agent", files);
    }
    throw new Error("aucun agent .md trouvé (agents/ ou .claude/agents/) : précise install.subpath");
  }

  // skill, cli, plugin
  if (sub) {
    if (isDir(sub) && isFile(join(sub, "SKILL.md"))) return unique("skill", sub);
    if (isDir(sub) && skillDirsIn(sub).length) return collection("skill", skillDirsIn(sub));
    if (isDir(sub) && skillDirsIn(join(sub, "skills")).length) return collection("skill", skillDirsIn(join(sub, "skills")));
    throw new Error(`aucun SKILL.md dans install.subpath ${subpath}`);
  }
  if (isFile(join(root, "SKILL.md"))) return unique("skill", root);
  for (const d of ["skills", ".claude/skills"]) {
    const dirs = skillDirsIn(join(root, d));
    if (dirs.length) return collection("skill", dirs);
  }
  // Certains dépôts posent un dossier par skill directement à la racine, sans `skills/`
  // (relevé sur tushaarmehtaa/tushar-skills, trente-cinq skills, le 2026-11-03). On exige
  // au moins deux dossiers porteurs d'un SKILL.md pour ne pas confondre avec un dépôt
  // ordinaire qui contiendrait un exemple isolé.
  const racine = skillDirsIn(root);
  if (racine.length >= 2) return collection("skill", racine);
  throw new Error("aucun SKILL.md trouvé (racine, skills/ ou .claude/skills/) : précise install.subpath");
}

// ---------------------------------------------------------------------------------------------
// Sidecar : licence, langue, runtime
// ---------------------------------------------------------------------------------------------

/** Licence lue dans LICENSE* du clone : identifiant court quand il est évident, sinon la première ligne. */
export function licenceDepuis(root) {
  const f = listFiles(root).find((n) => /^(LICENSE|LICENCE|COPYING)(\.(md|txt|rst))?$/i.test(n));
  if (!f) return null;
  let text;
  try {
    text = readText(join(root, f));
  } catch {
    return null;
  }
  const premiere = text.split(/\r?\n/).map((l) => l.trim()).find(Boolean) ?? "";
  const l = premiere.toLowerCase();
  const entete = text.slice(0, 400);
  if (/^(the )?mit licen[cs]e/.test(l)) return "MIT";
  if (l.includes("apache licen")) return /2\.0/.test(entete) ? "Apache-2.0" : premiere.slice(0, 80);
  if (l.includes("isc licen")) return "ISC";
  if (l.includes("mozilla public licen")) return /2\.0/.test(entete) ? "MPL-2.0" : premiere.slice(0, 80);
  if (l.includes("unlicense") || l.includes("public domain")) return "Unlicense";
  if (l.includes("bsd") && /2-clause/.test(entete)) return "BSD-2-Clause";
  if (l.includes("bsd") && /3-clause/.test(entete)) return "BSD-3-Clause";
  return premiere.slice(0, 80) || null;
}

const FR_RE = /\b(le|la|les|des|une|est|pour|avec|dans|sur|pas|vous|nous|cette|sont|être|qui|que|ce|ne)\b/gi;
const EN_RE = /\b(the|and|with|for|this|that|you|is|are|use|when|from|of|to|it)\b/gi;

/** « fr » si le texte a nettement plus de mots-outils français qu'anglais, sinon « en ». */
export function langueDe(text) {
  const fr = (text.match(FR_RE) ?? []).length;
  const en = (text.match(EN_RE) ?? []).length;
  return fr > en ? "fr" : "en";
}

/** Runtime déduit des fichiers copiés : python-stdlib si un .py, node si un .mjs/.js/.ts, sinon markdown. */
export function runtimeDe(src) {
  const files = isDir(src) ? walk(src) : [src];
  const exts = new Set(files.map((f) => extname(f).toLowerCase()));
  if (exts.has(".py")) return "python-stdlib";
  if ([".mjs", ".cjs", ".js", ".ts"].some((e) => exts.has(e))) return "node";
  return "markdown";
}

function categoriesDe(d, avert) {
  const list = Array.isArray(d.categories) ? d.categories.map(String) : [];
  const ok = list.filter((c) => CATEGORIES.includes(c));
  const ko = list.filter((c) => !CATEGORIES.includes(c));
  if (ko.length) avert(`catégorie(s) inconnue(s) ignorée(s) : ${ko.join(", ")} (attendues : ${CATEGORIES.join(", ")})`);
  return ok;
}

function sidecarPour(d, { root, src, mainFile, repo, avert }) {
  const runtimeDemande = texte(d.runtime);
  if (runtimeDemande && !RUNTIMES.includes(runtimeDemande)) avert(`runtime inconnu « ${runtimeDemande} », détection automatique`);
  let langue = "en";
  try {
    langue = langueDe(readText(mainFile));
  } catch {
    // fichier illisible : « en » par défaut
  }
  const meta = defaultMeta({
    source: repo.source,
    sourceType: repo.sourceType,
    licence: texte(d.licence) || licenceDepuis(root),
    langue,
    statut: d.windows_ok === false ? "incompatible" : "non-testé",
    runtime: RUNTIMES.includes(runtimeDemande) ? runtimeDemande : runtimeDe(src),
    plateformes: [],
    tags: [],
    categories: categoriesDe(d, avert),
    resume_fr: texte(d.resume_fr),
    importe_le: today(),
    note: texte(d.raison),
  });
  if (d.kind === "cli") meta.type = "cli";
  return meta;
}

// ---------------------------------------------------------------------------------------------
// Destinations
// ---------------------------------------------------------------------------------------------

function destinationPour(type, tier, name) {
  if (type === "skill") return tier === "core" ? join(P.coreSkills, name) : join(P.annexeSkills, PACK, name);
  if (type === "agent") return tier === "core" ? join(P.coreAgents, `${name}.md`) : join(P.annexeAgents, PACK, `${name}.md`);
  if (type === "design") return tier === "core" ? join(P.coreDesignMd, `${name}.md`) : join(ANNEXE_DESIGN_MD, `${name}.md`);
  throw new Error(`type d'asset inattendu : ${type}`);
}

const cataloguePour = (tier) => (tier === "core" ? P.coreMcp : ANNEXE_MCP);
const COMMENT_CORE = "Catalogue MCP de BONDS. npx uniquement (pas d'uvx/pipx). Secrets : uniquement des ${VAR} en env, jamais de valeur en clair (doctor échoue sinon) ; la liste bonds.secret indique les variables à définir dans .env. La clé « bonds » est retirée par equip avant fusion dans le .mcp.json du projet.";
const COMMENT_ANNEXE = "Catalogue MCP annexe : consultable, jamais injecté par equip.";

// ---------------------------------------------------------------------------------------------
// Contexte d'exécution : candidats, rejets, catalogues (écrits une fois, à la fin)
// ---------------------------------------------------------------------------------------------

class Contexte {
  constructor({ dryRun, force, onlyTier, tmp, ignorerGarde = false }) {
    this.dryRun = dryRun;
    this.force = force;
    this.onlyTier = onlyTier;
    this.tmp = tmp;
    this.ignorerGarde = ignorerGarde;
    this.exceptions = chargerExceptions(join(P.core, "garde-exceptions.json"));
    this.rejets = readJson(P.veilleRejets, { ids: [], urls: [] });
    this.rejets.ids = Array.isArray(this.rejets.ids) ? this.rejets.ids : [];
    this.rejets.urls = Array.isArray(this.rejets.urls) ? this.rejets.urls : [];
    this.rejetsModifies = false;
    this.catalogues = new Map(); // fichier -> { data, modifie, cree }
    this.candidatsEcrits = [];
    this.fichiersEcrits = [];
  }

  candidat(d) {
    const nomFichier = texte(d.file) ? basename(texte(d.file)) : null;
    if (nomFichier) {
      const p = join(P.veilleCandidats, nomFichier);
      if (isFile(p)) return { path: p, data: readJson(p) };
    }
    const id = texte(d.id);
    if (id) {
      for (const f of listFiles(P.veilleCandidats, ".json")) {
        const p = join(P.veilleCandidats, f);
        try {
          const data = readJson(p);
          if (data?.id === id) return { path: p, data };
        } catch {
          // candidat illisible : ignoré
        }
      }
    }
    return null;
  }

  majCandidat(cand, patch) {
    if (!cand) return false;
    Object.assign(cand.data, patch);
    if (!this.dryRun) writeJson(cand.path, cand.data);
    this.candidatsEcrits.push(rel(cand.path));
    return true;
  }

  rejeter(id, url) {
    let ajout = false;
    if (id && !this.rejets.ids.includes(id)) { this.rejets.ids.push(id); ajout = true; }
    if (url && !this.rejets.urls.includes(url)) { this.rejets.urls.push(url); ajout = true; }
    if (ajout) this.rejetsModifies = true;
    return ajout;
  }

  catalogue(tier) {
    const file = cataloguePour(tier);
    if (this.catalogues.has(file)) return this.catalogues.get(file);
    let data;
    let cree = false;
    if (isFile(file)) {
      data = readJson(file);
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error(`${rel(file)} : catalogue illisible (objet JSON attendu)`);
      if (!data.mcpServers || typeof data.mcpServers !== "object") data.mcpServers = {};
    } else {
      data = { $comment: tier === "core" ? COMMENT_CORE : COMMENT_ANNEXE, mcpServers: {} };
      cree = true;
    }
    const c = { file, data, modifie: false, cree };
    this.catalogues.set(file, c);
    return c;
  }

  /** Écrit rejets.json et les catalogues modifiés (rien en dry-run). */
  flush() {
    if (this.rejetsModifies) {
      if (!this.dryRun) writeJson(P.veilleRejets, this.rejets);
      this.fichiersEcrits.push(rel(P.veilleRejets));
    }
    for (const c of this.catalogues.values()) {
      if (!c.modifie && !c.cree) continue;
      if (!this.dryRun) writeJson(c.file, c.data);
      this.fichiersEcrits.push(rel(c.file) + (c.cree ? " (créé)" : ""));
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Traitement d'une décision
// ---------------------------------------------------------------------------------------------

/** Tier effectif d'une admission : rétrogradé par --only-tier=annexe ou par windows_ok === false. */
function tierEffectif(d, ctx, notes) {
  const demande = d.decision === "admettre-core" ? "core" : "annexe";
  let tier = demande;
  if (tier === "core" && ctx.onlyTier === "annexe") {
    tier = "annexe";
    notes.push("core demandé, rétrogradé en annexe (--only-tier=annexe)");
  }
  if (tier === "core" && d.windows_ok === false) {
    tier = "annexe";
    notes.push("core demandé, rétrogradé en annexe : windows_ok = false (un asset core ne peut pas être incompatible)");
  }
  return { tier, tierDemande: demande };
}

function admettreDepot(d, ctx, { tier, cand, notes, avert }) {
  const install = d.install && typeof d.install === "object" ? d.install : {};
  const repo = parseRepoUrl(install.repo_url ?? d.url);
  const name = texte(d.name) || nomDepuisUrl(repo.cloneUrl);
  if (!NOM_RE.test(name) || name.includes("..")) throw new Error(`nom d'asset invalide « ${name} » (lettres, chiffres, . _ -)`);
  const subpath = texte(install.subpath) || repo.subpath;

  const cloneDir = join(ctx.tmp, name);
  const { reutilise } = cloneDepot(repo.cloneUrl, cloneDir);
  notes.push(reutilise ? `clone réutilisé : ${toPosix(cloneDir)}` : `cloné (--depth 1) dans ${toPosix(cloneDir)}`);

  const kind = d.kind === "mcp" ? "skill" : d.kind;
  const { assets, omis } = localiserAssets(cloneDir, { kind, name, subpath });
  if (omis.length) avert(`plafond de ${MAX_SOUS_ASSETS} sous-assets atteint, non copiés : ${omis.join(", ")}`);

  const source = subpath ? `${repo.cloneUrl}/tree/HEAD/${toPosix(subpath)}` : repo.cloneUrl;
  const copies = [];
  const erreurs = [];
  for (const a of assets) {
    if (!NOM_RE.test(a.name)) { erreurs.push(`${a.name} : nom invalide`); continue; }
    const dest = destinationPour(a.type, tier, a.name);
    const existe = a.type === "skill" ? isDir(dest) : isFile(dest);
    if (existe && !ctx.force) { erreurs.push(`${rel(dest)} existe déjà (--force pour écraser)`); continue; }
    // Garde-barriere : on ne copie pas dans BONDS un asset qui porte un motif bloquant. Le
    // controle lit les fichiers du clone, il n'en execute aucun. Voir scripts/lib/garde.mjs.
    const garde = appliquerExceptions(inspecter(a.src), `${tier}/skills/${a.name}`, ctx.exceptions ?? []);
    for (const c of garde.constats.filter((x) => x.gravite !== "bloquant")) {
      avert(`${a.name} : [${c.id}] ${c.fichier}${c.ligne ? ":" + c.ligne : ""} — ${c.libelle}`);
    }
    if (garde.bloquants && !ctx.ignorerGarde) {
      const detail = formater(garde.constats.filter((x) => x.gravite === "bloquant")).join(" ; ");
      erreurs.push(`${a.name} : refuse par le garde-barriere — ${detail}`);
      continue;
    }
    if (garde.bloquants) avert(`${a.name} : ${garde.bloquants} motif(s) bloquant(s) passes outre (--ignorer-garde)`);
    const mainFile = a.type === "skill" ? join(a.src, "SKILL.md") : a.src;
    const meta = sidecarPour(d, { root: cloneDir, src: a.src, mainFile, repo: { source, sourceType: repo.sourceType }, avert });
    if (a.type !== "skill") delete meta.type;
    const sidecar = a.type === "skill" ? join(dest, SKILL_META) : metaFor(dest);
    if (!ctx.dryRun) {
      if (a.type === "skill") copyDir(a.src, dest, { overwrite: ctx.force });
      else copyFile(a.src, dest, { overwrite: ctx.force });
      writeJson(sidecar, meta);
    }
    copies.push(rel(dest));
    if (existe) notes.push(`${rel(dest)} écrasé (--force)`);
  }
  if (!copies.length) throw new Error(erreurs.join(" ; ") || "rien à copier");
  for (const e of erreurs) avert(e);

  const destination = copies.length === 1 ? copies[0] : copies;
  ctx.majCandidat(cand, { statut: "admis", tier, destination, admisLe: nowIso(), decideLe: nowIso(), raison: texte(d.raison) || cand?.data?.raison });
  const parent = rel(dirname(destinationPour(assets[0].type, tier, assets[0].name)));
  return { destination: copies.length === 1 ? copies[0] : `${copies.length} assets → ${parent}/` };
}

function admettreMcpNpm(d, ctx, { tier, cand, notes, avert }) {
  const install = d.install ?? {};
  const key = texte(d.name) || (install.repo_url ? nomDepuisUrl(parseRepoUrl(install.repo_url).cloneUrl) : "");
  if (!NOM_RE.test(key) || key.includes("..")) throw new Error(`clé MCP invalide « ${key} »`);
  const command = texte(install.mcp_command) || "npx";
  let args = Array.isArray(install.mcp_args) ? install.mcp_args.map((a) => texte(a)).filter(Boolean) : [];
  if (command === "npx" && args[0] !== "-y") args = ["-y", ...args];
  if (command === "npx" && !args.some((a) => !a.startsWith("-"))) throw new Error("install.mcp_args ne contient aucun paquet npm");
  const suspect = args.find((a) => JETON_RE.test(a));
  if (suspect) throw new Error(`un argument ressemble à un jeton (${suspect.slice(0, 6)}…) : rien n'est écrit, passe le secret en env ${"${VAR}"}`);

  const envVars = Array.isArray(install.env_vars) ? install.env_vars.map((v) => texte(v)).filter(Boolean) : [];
  const mauvaises = envVars.filter((v) => !ENV_RE.test(v));
  if (mauvaises.length) throw new Error(`install.env_vars doit lister des noms de variables (MAJUSCULES), pas des valeurs : ${mauvaises.map((v) => v.slice(0, 6) + "…").join(", ")}`);
  const env = Object.fromEntries(envVars.map((v) => [v, `\${${v}}`]));

  const cat = ctx.catalogue(tier);
  if (cat.data.mcpServers[key] && !ctx.force) throw new Error(`${rel(cat.file)} : la clé « ${key} » existe déjà (--force pour écraser)`);
  if (cat.data.mcpServers[key]) notes.push(`clé « ${key} » écrasée (--force)`);

  const entry = { command, args };
  if (envVars.length) entry.env = env;
  entry.bonds = {
    statut: "non-testé",
    note: texte(d.raison),
    secret: envVars,
    categories: categoriesDe(d, avert),
    resume_fr: texte(d.resume_fr),
    importe_le: today(),
  };
  if (texte(install.repo_url)) entry.bonds.source = texte(install.repo_url);
  cat.data.mcpServers[key] = entry;
  cat.modifie = true;

  const destination = `${rel(cat.file)}#${key}`;
  ctx.majCandidat(cand, { statut: "admis", tier, destination, admisLe: nowIso(), decideLe: nowIso(), raison: texte(d.raison) || cand?.data?.raison });
  return { destination };
}

function traiter(d, ctx) {
  const notes = [];
  const avert = (m) => notes.push(`⚠ ${m}`);
  const row = { decision: texte(d.decision), nom: texte(d.name) || texte(d.title) || texte(d.id).slice(0, 12), kind: texte(d.kind) || "?", tier: "", destination: "", etat: "", notes };

  try {
    if (!DECISIONS.includes(row.decision)) throw new Error(`décision inconnue « ${row.decision} » (attendu : ${DECISIONS.join(", ")})`);
    const cand = ctx.candidat(d);
    if (!cand) avert("candidat introuvable dans veille/candidats (statut non consigné)");
    const id = texte(d.id) || cand?.data?.id || "";
    const url = texte(d.url) || cand?.data?.url || "";

    if (row.decision === "rejeter") {
      const ajout = ctx.rejeter(id, url);
      ctx.majCandidat(cand, { statut: "rejeté", decideLe: nowIso(), raison: texte(d.raison) });
      row.etat = "rejeté";
      row.destination = ajout ? "veille/rejets.json" : "déjà dans rejets.json";
      return row;
    }
    if (row.decision === "plus-tard") {
      ctx.majCandidat(cand, { statut: "plus-tard", decideLe: nowIso(), ...(texte(d.raison) ? { raison: texte(d.raison) } : {}) });
      row.etat = "plus-tard";
      return row;
    }

    // admettre-core / admettre-annexe
    const kind = texte(d.kind);
    if (!KINDS.has(kind)) throw new Error(`kind inconnu « ${kind || "(vide)"} » (attendu : ${[...KINDS].join(", ")})`);
    const install = d.install && typeof d.install === "object" ? d.install : {};
    const type = texte(install.type) || (texte(install.repo_url) ? "git" : "none");
    const { tier, tierDemande } = tierEffectif(d, ctx, notes);
    row.tier = tier;
    const patchTier = tier !== tierDemande ? { tierDemande } : {};
    if (Object.keys(patchTier).length && cand) Object.assign(cand.data, patchTier);

    if (kind === "mcp") {
      if (type === "npm-mcp") {
        row.destination = admettreMcpNpm(d, ctx, { tier, cand, notes, avert }).destination;
        row.etat = "admis";
        return row;
      }
      // MCP « git » ou inconnu : skill annexe s'il y a un SKILL.md, sinon on remet à plus tard.
      if (type === "git" && texte(install.repo_url)) {
        try {
          const r = admettreDepot(d, ctx, { tier: "annexe", cand, notes, avert });
          if (tier === "core") { notes.push("MCP hors npm : rangé en annexe comme skill"); if (cand) Object.assign(cand.data, { tierDemande: "core" }); }
          row.tier = "annexe";
          row.destination = r.destination;
          row.etat = "admis";
          return row;
        } catch (e) {
          if (!/aucun SKILL\.md/.test(e.message)) throw e;
          notes.push(e.message);
        }
      }
      ctx.majCandidat(cand, { statut: "plus-tard", decideLe: nowIso(), note: NOTE_MANUEL, ...(texte(d.raison) ? { raison: texte(d.raison) } : {}) });
      row.etat = "plus-tard";
      row.destination = NOTE_MANUEL;
      return row;
    }

    // skill, cli, plugin, agent, design
    if (type === "npm-mcp") throw new Error(`install.type « npm-mcp » est réservé au kind mcp`);
    if (type !== "git") {
      ctx.majCandidat(cand, { statut: "plus-tard", decideLe: nowIso(), note: NOTE_MANUEL, ...(texte(d.raison) ? { raison: texte(d.raison) } : {}) });
      row.etat = "plus-tard";
      row.destination = `${NOTE_MANUEL} (install.type « ${type} »)`;
      return row;
    }
    row.destination = admettreDepot(d, ctx, { tier, cand, notes, avert }).destination;
    row.etat = "admis";
    return row;
  } catch (e) {
    row.etat = "erreur";
    row.destination = e.message;
    return row;
  }
}

// ---------------------------------------------------------------------------------------------
// Affichage
// ---------------------------------------------------------------------------------------------

function printTable(entete, lignes) {
  const rows = [entete, ...lignes].map((r) => r.map(String));
  const largeurs = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length)));
  for (const [n, r] of rows.entries()) {
    console.log("  " + r.map((c, i) => c.padEnd(largeurs[i])).join("  ").trimEnd());
    if (n === 0) console.log("  " + largeurs.map((l) => "-".repeat(l)).join("  "));
  }
}

const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

function afficher(rows, ctx) {
  log.h(ctx.dryRun ? "Décisions (dry-run : rien n'a été écrit dans BONDS)" : "Décisions appliquées");
  printTable(
    ["Décision", "Nom", "Kind", "Tier", "État", "Destination / détail"],
    rows.map((r) => [r.decision, clip(r.nom, 32), r.kind, r.tier || "-", r.etat, clip(r.destination, 90)]),
  );
  for (const r of rows) {
    for (const n of r.notes) console.log(`    ${r.nom} : ${n}`);
  }
  const n = (pred) => rows.filter(pred).length;
  const bilan = [
    ["admis core", n((r) => r.etat === "admis" && r.tier === "core")],
    ["admis annexe", n((r) => r.etat === "admis" && r.tier === "annexe")],
    ["rejetés", n((r) => r.etat === "rejeté")],
    ["plus-tard", n((r) => r.etat === "plus-tard")],
    ["erreurs", n((r) => r.etat === "erreur")],
  ];
  log.h("Bilan");
  printTable(["Résultat", "Nombre"], bilan);
  if (ctx.fichiersEcrits.length || ctx.candidatsEcrits.length) {
    console.log(`\n  Fichiers ${ctx.dryRun ? "qui seraient " : ""}écrits : ${[...new Set([...ctx.fichiersEcrits, ...ctx.candidatsEcrits])].join(", ")}`);
  }
  console.log(`\n  Ensuite : lance npm run manifest${ctx.dryRun ? " (après une exécution sans --dry-run)" : ""}, puis npm run doctor.`);
}

function usage() {
  console.log(`admit — applique les décisions de triage de /bonds veille (clone, copie, sidecar, catalogue MCP, rejets).

Usage : node scripts/admit.mjs <decisions.json> [--dry-run] [--only-tier=annexe] [--force] [--tmp=<dossier>] [--help]

  <decisions.json>     { "decisions": [ { id, file, url, kind, decision, name, resume_fr, raison, licence,
                         windows_ok, runtime, categories, install: { type, repo_url, subpath, mcp_command,
                         mcp_args, env_vars } } ] }
  --dry-run            n'écrit rien dans BONDS (core/, annexe/, veille/) ; les clones temporaires sont faits
  --only-tier=annexe   rétrograde toute décision core en annexe (tierDemande: "core" dans le candidat)
  --force              écrase une destination ou une clé MCP existante
  --tmp=<dossier>      dossier des clones (défaut : BONDS_ADMIT_TMP, sinon ${toPosix(join(tmpdir(), "bonds-admit"))})
  --help               cette aide

Décisions : rejeter | plus-tard | admettre-core | admettre-annexe. Kinds : skill, cli, plugin, agent, design
(install.type "git") et mcp (install.type "npm-mcp" → catalogue ; sinon skill annexe ou plus-tard).
Aucun secret n'est jamais écrit : env en \${VAR}, argument suspect → erreur. Code 1 s'il y a une erreur.
Racine : ${toPosix(P.root)} (surchargeable par BONDS_HOME).`);
}

function main() {
  const args = parseArgs();
  if (args.help || args.h) {
    usage();
    return 0;
  }
  // `--force decisions.json` : parseArgs prendrait le fichier pour la valeur du drapeau ; on le rend positionnel.
  for (const k of ["dry-run", "force"]) {
    if (typeof args[k] === "string") { args._.push(args[k]); args[k] = true; }
  }
  const fichier = args._[0];
  if (!fichier) {
    log.err("fichier de décisions manquant. Usage : node scripts/admit.mjs <decisions.json> [--dry-run] [--only-tier=annexe] [--force]");
    return 1;
  }
  if (args["only-tier"] !== undefined && args["only-tier"] !== "annexe") {
    log.err(`--only-tier n'accepte que « annexe » (reçu : ${args["only-tier"]})`);
    return 1;
  }
  let entree;
  try {
    entree = readJson(resolve(fichier));
  } catch (e) {
    log.err(`décisions illisibles : ${e.message}`);
    return 1;
  }
  const decisions = Array.isArray(entree?.decisions) ? entree.decisions : Array.isArray(entree) ? entree : null;
  if (!decisions || !decisions.length) {
    log.err("le fichier doit contenir { \"decisions\": [ … ] } avec au moins une décision");
    return 1;
  }

  const tmp = resolve(texte(args.tmp) || process.env.BONDS_ADMIT_TMP || join(tmpdir(), "bonds-admit"));
  const plafondDemande = Number(args["max-sous-assets"]);
  if (plafondDemande) reglerPlafond(plafondDemande);
  const ctx = new Contexte({ dryRun: Boolean(args["dry-run"]), force: Boolean(args.force), onlyTier: args["only-tier"] ?? null, tmp, ignorerGarde: Boolean(args["ignorer-garde"]) });
  log.info(`${decisions.length} décision(s) · racine ${toPosix(P.root)} · clones dans ${toPosix(tmp)}${ctx.dryRun ? " · DRY-RUN" : ""}${ctx.force ? " · FORCE" : ""}`);

  const rows = [];
  for (const [i, d] of decisions.entries()) {
    const row = traiter(d && typeof d === "object" ? d : { decision: String(d) }, ctx);
    rows.push(row);
    const marque = { admis: log.ok, rejeté: log.info, "plus-tard": log.info, erreur: log.err }[row.etat] ?? log.info;
    marque(`[${i + 1}/${decisions.length}] ${row.decision} ${row.nom} → ${row.etat}${row.destination ? ` (${clip(row.destination, 100)})` : ""}`);
  }
  ctx.flush();
  afficher(rows, ctx);
  return rows.some((r) => r.etat === "erreur") ? 1 : 0;
}

const estPrincipal = Boolean(process.argv[1])
  && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (estPrincipal) process.exitCode = main();
