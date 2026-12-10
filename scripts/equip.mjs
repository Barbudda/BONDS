#!/usr/bin/env node
// scripts/equip.mjs — Équipe un projet depuis BONDS.
//
// Analyse la stack du projet (port de `analyze()` de Second), choisit un loadout de `core/loadouts/`,
// copie les assets de `core/` dans `<projet>/.claude/`, fusionne `.mcp.json`, rend le template
// `CLAUDE.md` et écrit `bonds-lock.json`.
//
// Garde-fous (ADR 0005 de Second, repris tels quels) :
//   - la cible doit être un vrai projet (.git / package.json / Cargo.toml / pyproject.toml / go.mod) ;
//   - toutes les écritures sont confinées à .claude/, .mcp.json, CLAUDE.md (bloc balisé), bonds-lock.json ;
//   - jamais d'écrasement sans --force, jamais de suppression, .mcp.json.bak une seule fois.
//
// Usage : node scripts/equip.mjs <projet> [--loadout=<id>] [--dry-run] [--update] [--force] [--yes]
// Exporte aussi analyze(), chooseLoadout(), resolveLoadout(), loadLoadouts() pour réutilisation.

import { existsSync, statSync, cpSync, copyFileSync } from "node:fs";
import { join, resolve, basename, dirname, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline";
import { P } from "./lib/paths.mjs";
import { readJson, writeJson, readText, writeText, listFiles, listDirs, isFile, ensureDir, SKIP_DIRS } from "./lib/fs.mjs";
import { sha1, hashFile } from "./lib/hash.mjs";
import { log, parseArgs } from "./lib/log.mjs";
import { dossierVault } from "./lib/vault.mjs";

const PROJECT_MARKERS = [".git", "package.json", "Cargo.toml", "pyproject.toml", "go.mod"];
const AGENTS_CAP = 5;
const AGENT_TOUJOURS = "design-craft-expert";
const BLOC_DEBUT = "<!-- bonds:start -->";
const BLOC_FIN = "<!-- bonds:end -->";
const SIDECAR_SKILL = "bonds.meta.json";
const posix = (p) => p.split("\\").join("/");
const OBSIDIAN_DEFAUT = posix(join(P.desktop, "ObidianVault"));

// ── 1) Analyse du projet (port de Second/packages/core/src/provision/provisioner.ts, l. 48-86) ──

/**
 * Détecte la stack d'un projet à partir de package.json et de marqueurs de fichiers.
 * @returns {{ path: string, name: string, kinds: string[], markers: string[], deps: Record<string,string> }}
 */
export function analyze(projectPath) {
  const path = resolve(projectPath);
  const kinds = new Set();
  const markers = [];
  let deps = {};
  const has = (rel) => existsSync(join(path, rel));

  if (has("package.json")) {
    markers.push("package.json"); kinds.add("node");
    let pkg = {};
    try { pkg = readJson(join(path, "package.json")); } catch { /* package.json illisible : on continue */ }
    deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
    if (pkg.workspaces) kinds.add("monorepo");
    // Monorepo : les dépendances vivent dans apps/* et packages/* ; on les agrège un cran plus bas
    // (le package.json racine d'un monorepo est souvent vide, ce qui masquerait toute la stack).
    for (const dossier of ["apps", "packages"]) {
      if (!has(dossier)) continue;
      kinds.add("monorepo");
      for (const sous of listDirs(join(path, dossier))) {
        const pj = join(path, dossier, sous, "package.json");
        if (!existsSync(pj)) continue;
        try { const p = readJson(pj); deps = { ...deps, ...(p.dependencies ?? {}), ...(p.devDependencies ?? {}) }; markers.push(`${dossier}/${sous}`); } catch { /* ignoré */ }
      }
    }
    const dep = (n) => n in deps;
    if (dep("next")) { kinds.add("next"); kinds.add("frontend"); }
    if (dep("react") || dep("react-dom")) { kinds.add("react"); kinds.add("frontend"); }
    if (dep("vue")) { kinds.add("vue"); kinds.add("frontend"); }
    if (dep("svelte") || dep("@sveltejs/kit")) { kinds.add("svelte"); kinds.add("frontend"); }
    if (dep("react-native") || dep("expo")) { kinds.add("mobile"); kinds.add("frontend"); }
    if (dep("@tauri-apps/api") || dep("@tauri-apps/cli")) { kinds.add("tauri"); kinds.add("desktop"); }
    if (dep("electron")) { kinds.add("desktop"); }
    if (dep("express") || dep("fastify") || dep("koa") || dep("hono") || dep("@nestjs/core")) { kinds.add("backend"); kinds.add("api"); }
  }
  if (has("Cargo.toml")) { markers.push("Cargo.toml"); kinds.add("rust"); }
  if (has("src-tauri") || has("src-tauri/Cargo.toml")) { markers.push("src-tauri"); kinds.add("tauri"); kinds.add("desktop"); kinds.add("rust"); }
  if (has("pyproject.toml") || has("requirements.txt")) { markers.push("python"); kinds.add("python"); kinds.add("backend"); }
  if (has("go.mod")) { markers.push("go.mod"); kinds.add("go"); kinds.add("backend"); }
  if (has(".git")) markers.push(".git");
  // Monorepo apps/ : on inspecte un cran (best-effort).
  if (has("apps")) { markers.push("apps/"); kinds.add("monorepo"); }
  // fullstack = front + back
  if (kinds.has("frontend") && (kinds.has("backend") || kinds.has("api") || kinds.has("rust") || kinds.has("python"))) kinds.add("fullstack");
  // défaut raisonnable
  if (kinds.size === 0) kinds.add("backend");

  return { path, name: basename(path), kinds: [...kinds], markers, deps };
}

// ── 2) Loadouts : lecture, score, héritage ──────────────────────────────────

/** Lit tous les loadouts de core/loadouts/*.json, indexés par id. */
export function loadLoadouts(dir = P.coreLoadouts) {
  const files = listFiles(dir, ".json");
  if (!files.length) {
    throw new Error(`Aucun loadout dans ${dir}. Attendus : base.json, vitrine-premium.json, saas-webapp.json.`);
  }
  const out = {};
  for (const f of files) {
    let l;
    try { l = readJson(join(dir, f)); } catch (e) { throw new Error(`Loadout illisible : ${join(dir, f)} (${e.message})`); }
    const id = l.id ?? f.replace(/\.json$/i, "");
    out[id] = { ...l, id };
  }
  return out;
}

/**
 * Score d'un loadout : +1 par dépendance, fichier ou kind de `detect` présent.
 *
 * `deps_fortes` et `files_fortes` valent POIDS_FORT : ce sont les signaux qui ne mentent pas
 * (un dossier `src/app/[lang]`, une dépendance `next-intl`). Sans eux, un projet Next banal marquait
 * 5 avec react + tailwind + next et battait un loadout spécifique qui ne marquait que 1 — c'est ce
 * qui arrivait à Subworker face à son propre loadout `landing-conversion` (constaté le 2026-10-23).
 */
const POIDS_FORT = 3;

export function scoreLoadout(loadout, profile) {
  const d = loadout.detect ?? {};
  let score = 0;
  const raisons = [];
  const aFichier = (f) => existsSync(join(profile.path, f));
  for (const dep of d.deps_fortes ?? []) if (dep in (profile.deps ?? {})) { score += POIDS_FORT; raisons.push(`dépendance ${dep} (forte)`); }
  for (const f of d.files_fortes ?? []) if (aFichier(f)) { score += POIDS_FORT; raisons.push(`fichier ${f} (fort)`); }
  for (const dep of d.deps_any ?? []) if (dep in (profile.deps ?? {})) { score++; raisons.push(`dépendance ${dep}`); }
  for (const f of d.files_any ?? []) if (aFichier(f)) { score++; raisons.push(`fichier ${f}`); }
  for (const k of d.kinds_any ?? []) if (profile.kinds.includes(k)) { score++; raisons.push(`kind ${k}`); }
  return { score, raisons };
}

/**
 * Choisit un loadout : `forced` (--loadout) gagne ; sinon meilleur score ; égalité ou aucun signal → base.
 * @returns {{ id: string, scores: Record<string,{score:number,raisons:string[]}>, raison: string }}
 */
export function chooseLoadout(profile, loadouts, forced = null) {
  if (forced) {
    if (!loadouts[forced]) {
      throw new Error(`Loadout « ${forced} » inconnu. Disponibles : ${Object.keys(loadouts).sort().join(", ")}.`);
    }
    return { id: forced, scores: {}, raison: "imposé par --loadout" };
  }
  const scores = {};
  for (const [id, l] of Object.entries(loadouts)) scores[id] = scoreLoadout(l, profile);
  const max = Math.max(0, ...Object.values(scores).map((s) => s.score));
  const gagnants = Object.keys(scores).filter((id) => max > 0 && scores[id].score === max).sort();
  let id, raison;
  if (gagnants.length === 1) {
    id = gagnants[0];
    raison = `meilleur score (${max}) : ${scores[id].raisons.join(", ")}`;
  } else if (gagnants.length > 1) {
    // Égalité : `detect.priorite` départage (saas-webapp > vitrine-premium > base) ; sans priorité → base.
    const prio = (l) => Number(loadouts[l].detect?.priorite ?? -1);
    const meilleur = [...gagnants].sort((a, b) => prio(b) - prio(a))[0];
    if (prio(meilleur) > Math.max(...gagnants.filter((g) => g !== meilleur).map(prio))) {
      id = meilleur;
      raison = `égalité (${max}) entre ${gagnants.join(" et ")} → ${id} par priorité ; précisez --loadout=<id> si besoin`;
    } else {
      id = "base";
      raison = `égalité (${max}) entre ${gagnants.join(" et ")} → base ; précisez --loadout=<id> si besoin`;
    }
  } else {
    id = "base";
    raison = "aucun signal de détection → base";
  }
  if (!loadouts[id]) throw new Error(`Le loadout « ${id} » est introuvable dans ${P.coreLoadouts}.`);
  return { id, scores, raison };
}

/**
 * Résout la chaîne d'héritage (`herite`) et fusionne : enfant d'abord, puis parent, dédoublonné.
 * Agents plafonnés à AGENTS_CAP en gardant l'ordre ; `design-craft-expert` survit toujours au plafond.
 */
export function resolveLoadout(id, loadouts) {
  const chain = [];
  const vus = new Set();
  let cur = id;
  while (cur) {
    if (vus.has(cur)) throw new Error(`Héritage circulaire dans les loadouts : ${[...vus, cur].join(" → ")}`);
    const l = loadouts[cur];
    if (!l) throw new Error(`Loadout « ${cur} » introuvable (hérité par « ${chain.at(-1)?.id ?? "?"} »).`);
    vus.add(cur);
    chain.push(l);
    cur = l.herite || null;
  }
  const uniq = (arr) => [...new Set(arr.filter(Boolean))];
  const skills = uniq(chain.flatMap((l) => l.skills ?? []));
  const agentsTous = uniq(chain.flatMap((l) => l.agents ?? []));
  let agents = agentsTous.slice(0, AGENTS_CAP);
  if (agentsTous.includes(AGENT_TOUJOURS) && !agents.includes(AGENT_TOUJOURS)) {
    agents = [...agentsTous.slice(0, AGENTS_CAP - 1), AGENT_TOUJOURS];
  }
  const mcp = uniq(chain.flatMap((l) => l.mcp ?? []));
  const premier = (k) => chain.find((l) => l[k] !== undefined && l[k] !== null)?.[k];
  return {
    id,
    nom: chain[0].nom ?? id,
    description_fr: chain[0].description_fr ?? "",
    chaine: chain.map((l) => l.id),
    skills,
    agents,
    agentsEcartes: agentsTous.filter((a) => !agents.includes(a)),
    mcp,
    design_md: !!premier("design_md"),
    template: premier("template") ?? `CLAUDE.${id}.md`,
    notes_fr: chain.flatMap((l) => l.notes_fr ?? []),
  };
}

// ── 3) Manifeste + catalogue → plan d'installation ──────────────────────────

function lireManifeste() {
  if (!existsSync(P.manifest)) {
    throw new Error(`Manifeste introuvable : ${P.manifest}. Lancez « npm run manifest » dans BONDS.`);
  }
  const m = readJson(P.manifest);
  return { manifeste: m, parId: new Map((m.assets ?? []).map((a) => [a.id, a])) };
}

function lireCatalogue() {
  if (!existsSync(P.coreMcp)) return { mcpServers: {} };
  const c = readJson(P.coreMcp);
  return { mcpServers: c.mcpServers ?? {} };
}

/** Entrée du catalogue MCP sans la clé « bonds » (ce qui est réellement injecté). */
const defSansBonds = (def) => Object.fromEntries(Object.entries(def).filter(([k]) => k !== "bonds"));

/**
 * Construit la liste des assets à installer pour un loadout résolu, avec hash/source/résumé du manifeste.
 * Échoue (en français) si un asset manque au manifeste ou n'est pas au tier core.
 */
export function planifier(loadout, parId, catalogue) {
  const assets = [];
  const erreurs = [];
  const notes = [];
  const depuisManifeste = (id, type) => {
    const a = parId.get(id);
    if (!a) { erreurs.push(`${id} absent du manifeste (asset manquant dans core/ ou manifeste périmé : « npm run manifest »).`); return null; }
    if (a.tier !== "core") { erreurs.push(`${id} est au tier « ${a.tier} » : seul core/ est injectable (annexe = consultable uniquement).`); return null; }
    if (a.statut === "incompatible") { erreurs.push(`${id} est marqué « incompatible » : il ne peut pas être injecté.`); return null; }
    if (a.type !== type) notes.push(`${id} : type ${a.type} dans le manifeste (attendu ${type}).`);
    return a;
  };

  for (const name of loadout.skills) {
    // Un asset « cli » (sidecar type: cli) vit aussi dans core/skills/<name>/SKILL.md : il s'installe comme un skill.
    const id = !parId.has(`skill:${name}`) && parId.has(`cli:${name}`) ? `cli:${name}` : `skill:${name}`;
    const a = depuisManifeste(id, id.startsWith("cli:") ? "cli" : "skill");
    const src = join(P.coreSkills, name);
    if (!isFile(join(src, "SKILL.md"))) { erreurs.push(`${id} : dossier core/skills/${name}/SKILL.md introuvable.`); continue; }
    if (!a) continue;
    assets.push({ id, type: "skill", name, src, cible: `.claude/skills/${name}`, source: a.source ?? null, hash: a.hash, resume_fr: a.resume_fr ?? "", description: a.description ?? "" });
  }
  for (const name of loadout.agents) {
    const id = `agent:${name}`;
    const a = depuisManifeste(id, "agent");
    const src = join(P.coreAgents, `${name}.md`);
    if (!isFile(src)) { erreurs.push(`${id} : fichier core/agents/${name}.md introuvable.`); continue; }
    if (!a) continue;
    assets.push({ id, type: "agent", name, src, cible: `.claude/agents/${name}.md`, source: a.source ?? null, hash: a.hash, resume_fr: a.resume_fr ?? "", description: a.description ?? "" });
  }
  for (const key of loadout.mcp) {
    const id = `mcp:${key}`;
    const def = catalogue.mcpServers[key];
    if (!def) { erreurs.push(`${id} absent du catalogue core/mcp/servers.json.`); continue; }
    const statut = def.bonds?.statut ?? "non-testé";
    if (statut === "incompatible") { notes.push(`${id} ignoré : marqué incompatible dans le catalogue.`); continue; }
    const a = parId.get(id);
    if (a && a.tier !== "core") { erreurs.push(`${id} est au tier « ${a.tier} » dans le manifeste.`); continue; }
    const propre = defSansBonds(def);
    assets.push({
      id, type: "mcp", name: key, def: propre, cible: `.mcp.json#${key}`,
      source: a?.source ?? `core/mcp/servers.json#${key}`,
      hash: a?.hash ?? sha1(JSON.stringify(propre)),
      resume_fr: a?.resume_fr ?? def.bonds?.resume_fr ?? "", description: a?.description ?? def.bonds?.note ?? "",
      secret: def.bonds?.secret ?? [], statut,
    });
  }
  if (loadout.design_md) {
    const fichiers = listFiles(P.coreDesignMd, ".md").filter((f) => f.toLowerCase() !== "index.md");
    if (!fichiers.length) notes.push(`design_md demandé mais core/design-md/ est vide : rien à copier.`);
    for (const f of fichiers) {
      const slug = f.replace(/\.md$/i, "");
      const id = `design-md:${slug}`;
      const src = join(P.coreDesignMd, f);
      const a = parId.get(id);
      if (a && a.tier !== "core") continue; // un design-md en annexe n'est pas injecté
      assets.push({ id, type: "design-md", name: slug, src, cible: `.claude/design-md/${f}`, source: a?.source ?? null, hash: a?.hash ?? hashFile(src), resume_fr: a?.resume_fr ?? "", description: a?.description ?? "" });
    }
  }
  return { assets, erreurs, notes };
}

// ── 4) Garde-fous cible ─────────────────────────────────────────────────────

function verifierCible(proj) {
  if (!existsSync(proj) || !statSync(proj).isDirectory()) throw new Error(`Cible invalide (dossier inexistant) : ${proj}`);
  const meme = (a, b) => (process.platform === "win32" ? a.toLowerCase() === b.toLowerCase() : a === b);
  if (meme(proj, P.root)) throw new Error(`Refusé : la cible est BONDS lui-même (${proj}).`);
  if (!PROJECT_MARKERS.some((m) => existsSync(join(proj, m)))) {
    throw new Error(`Refusé : ${proj} ne ressemble pas à un projet (aucun marqueur ${PROJECT_MARKERS.join(" / ")}).`);
  }
}

/** Anti-traversée : tout chemin écrit doit rester sous le projet. */
function dansProjet(proj, p) {
  const a = resolve(p);
  const norm = (s) => (process.platform === "win32" ? s.toLowerCase() : s);
  if (norm(a) !== norm(proj) && !norm(a).startsWith(norm(proj + sep))) throw new Error(`Hors projet refusé : ${p}`);
  return a;
}

// ── 5) Rendu du template et fusion CLAUDE.md ────────────────────────────────

const ligneListe = (a) => `- ${a.name} — ${a.resume_fr || a.description || "(sans résumé)"}`;
const rendreListe = (assets) => (assets.length ? assets.map(ligneListe).join("\n") : "- (aucun)");

export function rendreTemplate(text, ctx) {
  return text.replace(/\{\{(PROJECT_NAME|LOADOUT|DATE|SKILLS_LIST|AGENTS_LIST|MCP_LIST|VAULT|BONDS)\}\}/g, (_, k) => ctx[k] ?? "");
}

/** Variables communes à tous les templates : dossier du projet dans le vault (passation), racine de BONDS. */
const varsProjet = (proj) => ({ VAULT: dossierVault(basename(proj))?.chemin ?? "(vault Obsidian introuvable)", BONDS: P.root });

function extraireBloc(text) {
  const i = text.indexOf(BLOC_DEBUT);
  const j = text.indexOf(BLOC_FIN);
  return i >= 0 && j > i ? text.slice(i, j + BLOC_FIN.length) : null;
}

/**
 * CLAUDE.md absent → template entier (balisé) ; présent → remplace le bloc balisé, sinon l'ajoute en fin.
 * `debut` / `fin` permettent un bloc par pôle (`<!-- bonds:pole:<id>:start -->`) à côté du bloc du
 * loadout : les deux se régénèrent sans se marcher dessus.
 */
export function fusionnerClaudeMd(existant, rendu, debut = BLOC_DEBUT, fin = BLOC_FIN) {
  const extraire = (t) => {
    const i = t.indexOf(debut);
    const j = t.indexOf(fin);
    return i >= 0 && j > i ? t.slice(i, j + fin.length) : null;
  };
  const bloc = extraire(rendu) ?? `${debut}\n${rendu.trim()}\n${fin}`;
  if (existant == null) return (extraire(rendu) ? rendu.trim() : bloc) + "\n";
  const i = existant.indexOf(debut);
  const j = existant.indexOf(fin);
  if (i >= 0 && j > i) return existant.slice(0, i) + bloc + existant.slice(j + fin.length);
  return existant.replace(/\s*$/, "\n\n") + bloc + "\n";
}

// ── 5 bis) Pôles ────────────────────────────────────────────────────────────
//
// Un pôle (core/poles/<id>.json) équipe une équipe métier complète : un chef en skill, qui tourne
// dans la session principale parce qu'un sous-agent ne peut pas en lancer d'autres, et ses
// sous-agents. Il s'installe EN PLUS du loadout : pas d'héritage, pas de plafond d'agents (le
// plafond de 5 protège un loadout généraliste, alors qu'un pôle n'a de sens que complet), un bloc
// CLAUDE.md à lui, et une entrée `poles` dans bonds-lock.json pour que --update le suive.

export function loadPoles(dir = P.corePoles) {
  if (!existsSync(dir)) return {};
  const out = {};
  for (const f of listFiles(dir, ".json")) {
    let p;
    try { p = readJson(join(dir, f)); } catch (e) { throw new Error(`Pôle illisible : ${join(dir, f)} (${e.message})`); }
    const id = p.id ?? f.replace(/\.json$/i, "");
    out[id] = { ...p, id };
  }
  return out;
}

/** Même forme qu'un loadout résolu, pour réutiliser planifier() et installer() tels quels. */
export function resolvePole(id, poles) {
  const p = poles[id];
  if (!p) throw new Error(`Pôle « ${id} » introuvable dans core/poles/. Disponibles : ${Object.keys(poles).join(", ") || "(aucun)"}.`);
  const uniq = (arr) => [...new Set((arr ?? []).filter(Boolean))];
  return {
    id, nom: p.nom ?? id, description_fr: p.description_fr ?? "", chaine: [id],
    skills: uniq(p.skills), agents: uniq(p.agents), agentsEcartes: [], mcp: uniq(p.mcp),
    design_md: false, template: p.template ?? `POLE.${id}.md`, notes_fr: p.notes_fr ?? [],
    chef: p.chef ?? null, dossiers_projet: p.dossiers_projet ?? [],
  };
}

const marqueursPole = (id) => [`<!-- bonds:pole:${id}:start -->`, `<!-- bonds:pole:${id}:end -->`];

// ── 6) Placeholders MCP ─────────────────────────────────────────────────────

export function resoudrePlaceholders(v, ctx) {
  if (typeof v === "string") return v.replaceAll("{{PROJECT_ROOT}}", ctx.projectRoot).replaceAll("{{OBSIDIAN_VAULT}}", ctx.obsidian);
  if (Array.isArray(v)) return v.map((x) => resoudrePlaceholders(x, ctx));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, resoudrePlaceholders(x, ctx)]));
  return v;
}

// ── 7) Installation (copies confinées, idempotente) ─────────────────────────

function copierSkill(src, dest, overwrite) {
  cpSync(src, dest, {
    recursive: true,
    force: overwrite,
    errorOnExist: false,
    filter: (p) => { const b = p.split(/[\\/]/).pop(); return !SKIP_DIRS.has(b) && b !== SIDECAR_SKILL; },
  });
}

/**
 * Applique le plan. Retourne { ajoutes, ignores, notes } (chaque entrée : { id, cible }).
 * `dryRun` n'écrit rien ; `force` écrase les copies existantes (jamais de suppression).
 */
function installer(proj, assets, { force = false, dryRun = false } = {}) {
  const res = { ajoutes: [], ignores: [], notes: [] };
  const tag = dryRun ? "[dry-run] " : "";
  const claudeDir = dansProjet(proj, join(proj, ".claude"));

  // Skills, agents, design-md : copies
  for (const a of assets.filter((x) => x.type !== "mcp")) {
    const dest = dansProjet(proj, join(proj, ...a.cible.split("/")));
    const existe = existsSync(dest);
    if (existe && !force) { res.ignores.push({ id: a.id, cible: a.cible, raison: "déjà présent" }); continue; }
    if (!dryRun) {
      if (a.type === "skill") { ensureDir(join(claudeDir, "skills")); copierSkill(a.src, dest, force); }
      else { ensureDir(dirname(dest)); copyFileSync(a.src, dest); }
    }
    res.ajoutes.push({ id: a.id, cible: a.cible, raison: existe ? `${tag}écrasé (--force)` : `${tag}copié` });
  }

  // MCP : fusion dans .mcp.json
  const mcp = assets.filter((x) => x.type === "mcp");
  if (mcp.length) {
    const mcpFile = dansProjet(proj, join(proj, ".mcp.json"));
    const bakFile = dansProjet(proj, join(proj, ".mcp.json.bak"));
    let cfg = { mcpServers: {} };
    let lisible = true;
    if (existsSync(mcpFile)) {
      try { cfg = readJson(mcpFile); if (!cfg.mcpServers || typeof cfg.mcpServers !== "object") cfg.mcpServers = {}; }
      catch { lisible = false; res.notes.push(".mcp.json illisible (JSON invalide) : non modifié, aucun serveur MCP injecté."); }
    }
    if (lisible) {
      const ctx = { projectRoot: posix(proj), obsidian: posix(process.env.OBSIDIAN_VAULT || OBSIDIAN_DEFAUT) };
      let change = false;
      for (const a of mcp) {
        const existe = a.name in cfg.mcpServers;
        if (existe && !force) { res.ignores.push({ id: a.id, cible: a.cible, raison: "déjà présent" }); continue; }
        cfg.mcpServers[a.name] = resoudrePlaceholders(a.def, ctx);
        change = true;
        res.ajoutes.push({ id: a.id, cible: a.cible, raison: existe ? `${tag}remplacé (--force)` : `${tag}fusionné` });
        if (a.secret?.length) res.notes.push(`${a.id} attend ${a.secret.map((s) => `\${${s}}`).join(", ")} dans l'environnement (jamais en clair dans .mcp.json).`);
        if (a.statut === "non-testé") res.notes.push(`${a.id} est « non-testé » : à vérifier à la première session.`);
      }
      if (change && !dryRun) {
        if (existsSync(mcpFile) && !existsSync(bakFile)) { copyFileSync(mcpFile, bakFile); res.notes.push("Sauvegarde .mcp.json.bak créée (une seule fois)."); }
        writeJson(mcpFile, cfg);
      }
    }
  }
  return res;
}

function commitBonds() {
  try {
    const r = spawnSync("git", ["-C", P.root, "rev-parse", "HEAD"], { encoding: "utf8" });
    const sha = (r.stdout ?? "").trim();
    return r.status === 0 && /^[0-9a-f]{40}$/.test(sha) ? sha : null;
  } catch { return null; }
}

/** Écrit/actualise bonds-lock.json (fusion avec l'existant : dérogations et dates conservées). */
function ecrireLock(proj, loadoutId, assets, ancien, { dryRun, pole = null }) {
  const now = new Date().toISOString();
  const poles = { ...(ancien?.poles ?? {}) };
  if (pole) poles[pole] = { installeLe: poles[pole]?.installeLe ?? now, misAJourLe: now };
  const lock = {
    version: 1,
    bondsHome: P.root,
    bondsCommit: commitBonds(),
    loadout: loadoutId,
    equipeLe: ancien?.equipeLe ?? now,
    misAJourLe: now,
    ...(Object.keys(poles).length ? { poles } : {}),
    assets: { ...(ancien?.assets ?? {}) },
    derogations: ancien?.derogations ?? [],
  };
  for (const a of assets) {
    const prev = lock.assets[a.id];
    lock.assets[a.id] = {
      type: a.type,
      source: a.source,
      hash: a.hash,
      cible: a.cible,
      installeLe: prev && prev.hash === a.hash ? prev.installeLe : now,
    };
  }
  if (!dryRun) writeJson(dansProjet(proj, join(proj, "bonds-lock.json")), lock);
  return lock;
}

// ── 8) Affichage ────────────────────────────────────────────────────────────

function afficherProposition(profile, choix, loadout, assets, scores) {
  log.h("Analyse du projet");
  console.log(`  Projet   : ${profile.name} (${posix(profile.path)})`);
  console.log(`  Stack    : ${profile.kinds.join(", ")}`);
  console.log(`  Marqueurs: ${profile.markers.join(", ") || "(aucun)"}`);
  if (scores && Object.keys(scores).length) {
    console.log(`  Scores   : ${Object.entries(scores).map(([id, s]) => `${id}=${s.score}`).join("  ")}`);
  }
  log.h(`Loadout proposé : ${loadout.id} — ${loadout.nom}`);
  console.log(`  Raison   : ${choix.raison}`);
  if (loadout.chaine.length > 1) console.log(`  Héritage : ${loadout.chaine.join(" → ")}`);
  if (loadout.description_fr) console.log(`  ${loadout.description_fr}`);
  const par = (t) => assets.filter((a) => a.type === t);
  const bloc = (titre, liste) => {
    console.log(`\n  ${titre} (${liste.length}) :`);
    for (const a of liste) console.log(`    - ${a.name}${a.resume_fr ? ` — ${a.resume_fr}` : ""}`);
    if (!liste.length) console.log("    (aucun)");
  };
  bloc("Skills", par("skill"));
  bloc("Agents (plafond 5)", par("agent"));
  if (loadout.agentsEcartes.length) console.log(`    écartés par le plafond : ${loadout.agentsEcartes.join(", ")}`);
  bloc("Serveurs MCP", par("mcp"));
  if (loadout.design_md) console.log(`\n  DESIGN.md de référence : ${par("design-md").length} fichier(s) → .claude/design-md/`);
  console.log(`  Template : core/templates/${loadout.template} → CLAUDE.md (bloc ${BLOC_DEBUT} … ${BLOC_FIN})`);
  for (const n of loadout.notes_fr) console.log(`  Note     : ${n}`);
}

function afficherResultat(res, extras = []) {
  log.h("Résultat");
  const ligne = (e) => `    ${e.id.padEnd(36)} → ${e.cible.padEnd(40)} ${e.raison ?? ""}`;
  console.log(`  Ajoutés (${res.ajoutes.length}) :`);
  for (const e of res.ajoutes) console.log(ligne(e));
  if (!res.ajoutes.length) console.log("    (aucun)");
  console.log(`  Ignorés (${res.ignores.length}) :`);
  for (const e of res.ignores) console.log(ligne(e));
  if (!res.ignores.length) console.log("    (aucun)");
  const notes = [...res.notes, ...extras];
  console.log(`  Notes (${notes.length}) :`);
  for (const n of notes) console.log(`    - ${n}`);
  if (!notes.length) console.log("    (aucune)");
}

function demander(question) {
  return new Promise((res) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    let fini = false;
    rl.question(question, (a) => { fini = true; rl.close(); res(a.trim()); });
    rl.on("close", () => { if (!fini) res(""); });
  });
}

function aide() {
  console.log(`Usage : node scripts/equip.mjs <projet> [options]

Équipe un projet avec un loadout de BONDS (copie des skills/agents/design-md, fusion .mcp.json,
CLAUDE.md balisé, bonds-lock.json). Rien n'est installé sans confirmation.

Options :
  --loadout=<id>   Impose le loadout (base | vitrine-premium | saas-webapp) au lieu de la détection
  --dry-run        Affiche la proposition et ce qui serait écrit, sans rien écrire
  --yes            Ne demande pas de confirmation (à utiliser après un --dry-run validé)
  --force          Écrase les copies existantes (jamais de suppression)
  --pole=<id>      Installe un pôle métier de core/poles/ (chef en skill + sous-agents) EN PLUS du
                   loadout déjà en place : sans plafond d'agents, bloc CLAUDE.md à part, suivi par
                   --update. Disponibles : ${Object.keys(loadPoles()).join(", ") || "(aucun)"}
  --update         Compare bonds-lock.json au manifeste : assets modifiés / retirés / nouveaux ;
                   avec --force applique les changements (loadout et pôles installés)
  --help           Cette aide

Garde-fous : la cible doit contenir ${PROJECT_MARKERS.join(", ")} ; écritures confinées à
.claude/, .mcp.json, CLAUDE.md et bonds-lock.json ; .mcp.json.bak créé une seule fois.`);
}

// ── 9) Commande principale ──────────────────────────────────────────────────

/**
 * Rend le template du loadout et remplace le bloc balisé de CLAUDE.md (ou crée le fichier).
 * `assets` = ceux du loadout seul : les pôles ont leur propre bloc. Renvoie la ligne de compte rendu.
 */
function blocClaude(proj, loadout, assets, { dryRun, date = null }) {
  const tplFile = join(P.coreTemplates, loadout.template);
  if (!isFile(tplFile)) return `Template introuvable : core/templates/${loadout.template} — CLAUDE.md non touché.`;
  const par = (t) => assets.filter((a) => a.type === t);
  const rendu = rendreTemplate(readText(tplFile), {
    PROJECT_NAME: basename(proj), LOADOUT: loadout.id, DATE: (date ?? new Date().toISOString()).slice(0, 10),
    SKILLS_LIST: rendreListe(par("skill")), AGENTS_LIST: rendreListe(par("agent")), MCP_LIST: rendreListe(par("mcp")),
    ...varsProjet(proj),
  });
  const claudeMd = dansProjet(proj, join(proj, "CLAUDE.md"));
  const existant = isFile(claudeMd) ? readText(claudeMd) : null;
  const nouveau = fusionnerClaudeMd(existant, rendu);
  if (existant === nouveau) return "CLAUDE.md : bloc BONDS inchangé.";
  if (!dryRun) writeText(claudeMd, nouveau);
  const pre = dryRun ? "[dry-run] " : "";
  return existant == null ? `${pre}CLAUDE.md créé depuis ${loadout.template}.`
    : `${pre}CLAUDE.md : bloc ${BLOC_DEBUT} … ${BLOC_FIN} ${existant.includes(BLOC_DEBUT) ? "remplacé" : "ajouté en fin de fichier"}.`;
}

async function modeUpdate(proj, args) {
  const lockFile = join(proj, "bonds-lock.json");
  if (!isFile(lockFile)) throw new Error(`Aucun bonds-lock.json dans ${proj} : lancez d'abord equip sans --update.`);
  const ancien = readJson(lockFile);
  const loadouts = loadLoadouts();
  const loadoutId = args.loadout ?? ancien.loadout;
  if (!loadouts[loadoutId]) throw new Error(`Loadout « ${loadoutId} » (du lock) introuvable dans core/loadouts/.`);
  const loadout = resolveLoadout(loadoutId, loadouts);
  const { parId } = lireManifeste();
  const catalogue = lireCatalogue();
  const plan = planifier(loadout, parId, catalogue);
  const assetsLoadout = [...plan.assets]; // avant fusion des pôles : ils ont leur propre bloc CLAUDE.md
  // Les pôles installés font partie de ce que le projet veut : sans eux, leurs assets passeraient
  // pour « hors loadout » et ne seraient jamais mis à jour.
  const polesDispo = loadPoles();
  for (const idPole of Object.keys(ancien.poles ?? {})) {
    if (!polesDispo[idPole]) { log.warn(`Pôle « ${idPole} » (du lock) introuvable dans core/poles/ : ignoré.`); continue; }
    const pp = planifier(resolvePole(idPole, polesDispo), parId, catalogue);
    plan.erreurs.push(...pp.erreurs);
    const deja = new Set(plan.assets.map((a) => a.id));
    plan.assets.push(...pp.assets.filter((a) => !deja.has(a.id)));
  }
  for (const e of plan.erreurs) log.warn(e);

  const voulus = new Map(plan.assets.map((a) => [a.id, a]));
  const modifies = [], retires = [], nouveaux = [], horsLoadout = [];
  for (const [id, e] of Object.entries(ancien.assets ?? {})) {
    const m = parId.get(id);
    // Un MCP absent du manifeste reste « core » tant qu'il figure au catalogue.
    const encoreCore = m ? m.tier === "core" : id.startsWith("mcp:") && id.slice(4) in catalogue.mcpServers;
    if (!encoreCore) { retires.push({ id, cible: e.cible }); continue; }
    const v = voulus.get(id);
    if (!v) { horsLoadout.push({ id, cible: e.cible }); continue; }
    if (v.hash !== e.hash) modifies.push(v);
  }
  for (const a of plan.assets) if (!(a.id in (ancien.assets ?? {}))) nouveaux.push(a);

  log.h(`Mise à jour : ${posix(proj)} (loadout ${loadoutId})`);
  const liste = (titre, l, f = (x) => x.id) => {
    console.log(`  ${titre} (${l.length}) :`);
    for (const x of l) console.log(`    - ${f(x)}`);
    if (!l.length) console.log("    (aucun)");
  };
  liste("Modifiés dans BONDS depuis l'installation", modifies, (a) => `${a.id} → ${a.cible}`);
  liste("Nouveaux dans le loadout", nouveaux, (a) => `${a.id} → ${a.cible}`);
  liste("Retirés du core (copies conservées, jamais supprimées)", retires, (a) => `${a.id} (${a.cible})`);
  if (horsLoadout.length) liste("Présents dans le lock mais hors loadout actuel (non touchés)", horsLoadout);

  const aFaire = [...modifies, ...nouveaux];
  // Le bloc CLAUDE.md suit le template du loadout : un template modifié dans BONDS doit arriver ici
  // aussi. Date d'équipement reprise du lock, pour ne pas la réécrire à chaque mise à jour.
  const ecrire = !!args.force && !args["dry-run"];
  const ligneClaude = blocClaude(proj, loadout, assetsLoadout, { dryRun: !ecrire, date: ancien.equipeLe });
  console.log(`  ${ligneClaude}`);
  if (!aFaire.length) {
    log.ok(ecrire || ligneClaude.includes("inchangé") ? "Assets alignés sur BONDS." : "Assets alignés sur BONDS ; --update --force régénère le bloc CLAUDE.md.");
    return 0;
  }
  if (!ecrire) {
    console.log(`\n  ${aFaire.length} changement(s) à appliquer : relancez avec --update --force pour écrire (dry-run : rien n'a été modifié).`);
    return 0;
  }
  const res = installer(proj, aFaire, { force: true, dryRun: false });
  ecrireLock(proj, loadoutId, plan.assets.filter((a) => a.id in (ancien.assets ?? {}) || aFaire.includes(a)), ancien, { dryRun: false });
  afficherResultat(res, ["bonds-lock.json actualisé.", "Les serveurs MCP modifiés sont chargés au prochain démarrage de session."]);
  return 0;
}

async function modePole(proj, idPole, args) {
  const dryRun = !!args["dry-run"];
  const pole = resolvePole(idPole, loadPoles());
  const { parId } = lireManifeste();
  const plan = planifier(pole, parId, lireCatalogue());
  if (plan.erreurs.length) throw new Error(`Le pôle « ${idPole} » n'est pas installable :\n  - ${plan.erreurs.join("\n  - ")}`);

  log.h(`Pôle ${pole.nom} → ${posix(proj)}`);
  console.log(`  ${pole.description_fr}`);
  const par = (t) => plan.assets.filter((a) => a.type === t);
  for (const [titre, t] of [["Skills", "skill"], ["Agents (sans plafond)", "agent"], ["Serveurs MCP", "mcp"]]) {
    console.log(`  ${titre} (${par(t).length}) : ${par(t).map((a) => a.name).join(", ") || "(aucun)"}`);
  }
  if (pole.chef) console.log(`  Point d'entrée : /${pole.chef}`);
  for (const n of [...plan.notes, ...pole.notes_fr]) log.warn(n);

  if (dryRun) log.info("Mode dry-run : rien ne sera écrit.");
  else if (!args.yes) {
    const rep = (await demander("\nInstaller ce pôle dans le projet ? (o/N) ")).toLowerCase();
    if (!["o", "oui", "y", "yes"].includes(rep)) { log.info("Annulé : rien n'a été écrit (relancez avec --yes après validation)."); return 0; }
  }

  const res = installer(proj, plan.assets, { force: !!args.force, dryRun });
  const extras = [];
  const tplFile = join(P.coreTemplates, pole.template);
  if (!isFile(tplFile)) extras.push(`Template introuvable : core/templates/${pole.template} — CLAUDE.md non touché.`);
  else {
    const rendu = rendreTemplate(readText(tplFile), {
      PROJECT_NAME: basename(proj), LOADOUT: idPole, DATE: new Date().toISOString().slice(0, 10),
      SKILLS_LIST: rendreListe(par("skill")), AGENTS_LIST: rendreListe(par("agent")), MCP_LIST: rendreListe(par("mcp")),
      ...varsProjet(proj),
    });
    const [debut, fin] = marqueursPole(idPole);
    const claudeMd = dansProjet(proj, join(proj, "CLAUDE.md"));
    const existant = isFile(claudeMd) ? readText(claudeMd) : null;
    const nouveau = fusionnerClaudeMd(existant, rendu, debut, fin);
    if (existant === nouveau) extras.push(`CLAUDE.md : bloc du pôle ${idPole} inchangé.`);
    else {
      if (!dryRun) writeText(claudeMd, nouveau);
      extras.push(`${dryRun ? "[dry-run] " : ""}CLAUDE.md : bloc ${debut} ${existant?.includes(debut) ? "remplacé" : "ajouté"}.`);
    }
  }
  const lockFile = join(proj, "bonds-lock.json");
  const ancien = isFile(lockFile) ? readJson(lockFile) : null;
  ecrireLock(proj, ancien?.loadout ?? null, plan.assets, ancien, { dryRun, pole: idPole });
  extras.push(`${dryRun ? "[dry-run] " : ""}bonds-lock.json : pôle ${idPole} enregistré (${plan.assets.length} assets).`);
  const manquants = pole.dossiers_projet.filter((f) => !existsSync(join(proj, f)));
  if (manquants.length) extras.push(`À créer dans le projet (le chef /${pole.chef ?? idPole} s'en charge) : ${manquants.join(", ")}.`);
  if (res.ajoutes.some((e) => e.id.startsWith("mcp:"))) extras.push("Les serveurs MCP sont chargés au prochain démarrage de session Claude Code.");
  afficherResultat(res, extras);
  if (dryRun) log.ok("Dry-run terminé : aucune écriture.");
  else log.ok(`Pôle ${idPole} installé : ${posix(proj)}`);
  return 0;
}

async function main() {
  const args = parseArgs();
  if (args.help) { aide(); return 0; }
  if (!args._[0]) { aide(); throw new Error("Chemin du projet manquant."); }
  const proj = resolve(args._[0]);
  const dryRun = !!args["dry-run"];
  verifierCible(proj);

  if (args.update) return modeUpdate(proj, args);
  if (args.pole) return modePole(proj, String(args.pole), args);

  const profile = analyze(proj);
  const loadouts = loadLoadouts();
  const choix = chooseLoadout(profile, loadouts, args.loadout ?? null);
  const loadout = resolveLoadout(choix.id, loadouts);
  const { parId } = lireManifeste();
  const plan = planifier(loadout, parId, lireCatalogue());
  if (plan.erreurs.length) {
    throw new Error(`Le loadout « ${loadout.id} » n'est pas installable :\n  - ${plan.erreurs.join("\n  - ")}`);
  }
  afficherProposition(profile, choix, loadout, plan.assets, choix.scores);
  for (const n of plan.notes) log.warn(n);

  if (dryRun) {
    log.info("Mode dry-run : rien ne sera écrit.");
  } else if (!args.yes) {
    const rep = (await demander("\nInstaller ce loadout dans le projet ? (o/N) ")).toLowerCase();
    if (!["o", "oui", "y", "yes"].includes(rep)) { log.info("Annulé : rien n'a été écrit (relancez avec --yes après validation)."); return 0; }
  }

  // Installation
  const res = installer(proj, plan.assets, { force: !!args.force, dryRun });

  // CLAUDE.md
  const extras = [blocClaude(proj, loadout, plan.assets, { dryRun })];

  // Lock
  const lockFile = join(proj, "bonds-lock.json");
  const ancien = isFile(lockFile) ? readJson(lockFile) : null;
  ecrireLock(proj, loadout.id, plan.assets, ancien, { dryRun });
  extras.push(`${dryRun ? "[dry-run] " : ""}bonds-lock.json ${ancien ? "actualisé" : "créé"} (${plan.assets.length} assets, loadout ${loadout.id}).`);
  if (res.ajoutes.some((e) => e.id.startsWith("mcp:"))) extras.push("Les serveurs MCP sont chargés au prochain démarrage de session Claude Code.");
  if (loadout.design_md) extras.push("Pour un site vitrine : partir d'un DESIGN.md de .claude/design-md/ comme graine (taste-skill en amont, Impeccable en aval).");

  afficherResultat(res, extras);
  if (dryRun) log.ok("Dry-run terminé : aucune écriture.");
  else log.ok(`Projet équipé : ${posix(proj)}`);
  return 0;
}

const estScript = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (estScript) {
  main().then((code) => process.exit(code ?? 0)).catch((e) => { log.err(e.message); process.exit(1); });
}
