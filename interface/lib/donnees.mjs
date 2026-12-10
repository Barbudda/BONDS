// interface/lib/donnees.mjs — Lecture des fichiers de BONDS pour l'interface.
//
// Tout est lu, rien n'est écrit : bonds.manifest.json et banque/registre.json (générés), les
// loadouts et pôles de core/, le catalogue MCP, et les bonds-lock.json des projets du Bureau.
// La comparaison lock ↔ manifeste reprend celle de `equip --update` pour que l'interface et le
// script disent toujours la même chose.

import { existsSync, statSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { P } from "../../scripts/lib/paths.mjs";
import { readJson, readText, isFile } from "../../scripts/lib/fs.mjs";
import {
  analyze, chooseLoadout, loadLoadouts, resolveLoadout, loadPoles, resolvePole, planifier,
} from "../../scripts/equip.mjs";

const MARQUEURS_PROJET = [".git", "package.json", "Cargo.toml", "pyproject.toml", "go.mod"];
const posix = (p) => p.split("\\").join("/");

// ── Cache par date de modification : on relit un fichier seulement s'il a changé ──

const caches = new Map();
function lireAvecCache(chemin, lecteur) {
  let mtime = 0;
  try { mtime = statSync(chemin).mtimeMs; } catch { return null; }
  const c = caches.get(chemin);
  if (c && c.mtime === mtime) return c.valeur;
  const valeur = lecteur(chemin);
  caches.set(chemin, { mtime, valeur });
  return valeur;
}

export function manifeste() {
  const m = lireAvecCache(P.manifest, readJson);
  if (!m) throw new Error("bonds.manifest.json introuvable : lance « npm run manifest ».");
  if (!m._parId) Object.defineProperty(m, "_parId", { value: new Map(m.assets.map((a) => [a.id, a])) });
  return m;
}

export function registre() {
  return lireAvecCache(P.banqueRegistreJson, readJson) ?? { pieces: [] };
}

function catalogue() {
  return lireAvecCache(P.coreMcp, readJson) ?? { mcpServers: {} };
}

function commitCourant() {
  const r = spawnSync("git", ["-C", P.root, "rev-parse", "HEAD"], { encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : null;
}

// Un appel git coûte ~100 ms sous Windows : on garde le résultat tant que HEAD ne bouge pas.
const retards = new Map();
function commitsDepuis(sha, head) {
  if (!sha) return null;
  const cle = `${sha}..${head}`;
  if (retards.has(cle)) return retards.get(cle);
  const r = spawnSync("git", ["-C", P.root, "rev-list", "--count", `${sha}..HEAD`], { encoding: "utf8" });
  const n = r.status === 0 ? Number(r.stdout.trim()) : null;
  retards.set(cle, n);
  return n;
}

// ── Loadouts et pôles résolus, avec leur plan d'installation ──

function planDe(resolu) {
  const m = manifeste();
  return planifier(resolu, m._parId, { mcpServers: catalogue().mcpServers ?? {} });
}

export function loadoutsEtPoles() {
  const bruts = loadLoadouts();
  const poles = loadPoles();
  const decrire = (resolu, brut) => {
    const plan = planDe(resolu);
    const secrets = [...new Set(plan.assets.flatMap((a) => a.secret ?? []))];
    return {
      id: resolu.id, nom: resolu.nom, description_fr: resolu.description_fr,
      herite: brut.herite ?? null, chaine: resolu.chaine, template: resolu.template,
      skills: resolu.skills, agents: resolu.agents, agentsEcartes: resolu.agentsEcartes,
      mcp: resolu.mcp, design_md: resolu.design_md, notes_fr: resolu.notes_fr,
      chef: resolu.chef ?? null,
      nbAssets: plan.assets.length, secrets, erreurs: plan.erreurs, notes: plan.notes,
    };
  };
  return {
    loadouts: Object.keys(bruts).sort().map((id) => decrire(resolveLoadout(id, bruts), bruts[id])),
    poles: Object.keys(poles).sort().map((id) => decrire(resolvePole(id, poles), poles[id])),
  };
}

// ── Assets du manifeste ──

const LEGER = ["id", "type", "tier", "name", "statut", "categories", "tags", "resume_fr", "source", "licence", "langue", "runtime", "path"];

/** Index inverse : pour chaque asset, les loadouts / pôles qui l'injectent. */
function indexLoadouts() {
  const { loadouts, poles } = loadoutsEtPoles();
  const idx = new Map();
  const ajouter = (id, qui) => { if (!idx.has(id)) idx.set(id, []); idx.get(id).push(qui); };
  for (const l of [...loadouts, ...poles.map((p) => ({ ...p, id: `pôle ${p.id}` }))]) {
    for (const s of l.skills) ajouter(`skill:${s}`, l.id), ajouter(`cli:${s}`, l.id);
    for (const a of l.agents) ajouter(`agent:${a}`, l.id);
    for (const k of l.mcp) ajouter(`mcp:${k}`, l.id);
  }
  return idx;
}

export function assetsLegers() {
  const m = manifeste();
  const idx = indexLoadouts();
  const installes = indexInstallations();
  return m.assets.map((a) => {
    const o = Object.fromEntries(LEGER.map((k) => [k, a[k] ?? null]));
    o.description = (a.description ?? "").slice(0, 280);
    o.loadouts = idx.get(a.id) ?? [];
    o.projets = installes.get(a.id)?.length ?? 0;
    return o;
  });
}

/** Fiche complète d'un asset, avec un extrait de son fichier principal. */
export function assetDetail(id) {
  const m = manifeste();
  const a = m._parId.get(id);
  if (!a) return null;
  let fichier = join(P.root, a.path ?? "");
  try { if (statSync(fichier).isDirectory()) fichier = join(fichier, "SKILL.md"); } catch { fichier = null; }
  let contenu = null;
  if (a.type === "mcp") {
    const def = catalogue().mcpServers?.[a.name];
    if (def) contenu = JSON.stringify(Object.fromEntries(Object.entries(def).filter(([k]) => k !== "bonds")), null, 2);
  } else if (fichier && isFile(fichier)) {
    contenu = readText(fichier).slice(0, 14000);
  }
  let fichiers = [];
  if (a.type === "skill" || a.type === "cli") {
    try { fichiers = readdirSync(join(P.root, a.path)).filter((f) => f !== "bonds.meta.json").slice(0, 40); } catch { /* sans liste */ }
  }
  return {
    ...a, contenu, fichiers,
    loadouts: indexLoadouts().get(id) ?? [],
    projets: indexInstallations().get(id) ?? [],
  };
}

// ── Banque ──

export function pieces() {
  return registre().pieces.map(({ readme, ...reste }) => reste);
}

export function piece(id) {
  return registre().pieces.find((p) => p.id === id) ?? null;
}

// ── Projets du Bureau ──

function estProjet(dossier) {
  return MARQUEURS_PROJET.some((m) => existsSync(join(dossier, m)));
}

function lireLock(dossier) {
  const f = join(dossier, "bonds-lock.json");
  if (!isFile(f)) return null;
  try { return lireAvecCache(f, readJson); } catch { return { illisible: true }; }
}

/** Compare un lock au manifeste et aux loadouts, comme `equip --update`. */
function comparer(lock, loadouts = loadLoadouts(), plans = new Map()) {
  const m = manifeste();
  const cat = catalogue().mcpServers ?? {};
  // Plusieurs projets partagent le même loadout : son plan est calculé une fois par passage.
  const planMemo = (cle, f) => (plans.has(cle) ? plans.get(cle) : (plans.set(cle, f()), plans.get(cle)));
  if (!loadouts[lock.loadout]) {
    return { erreur: `loadout « ${lock.loadout} » introuvable dans core/loadouts/`, modifies: [], nouveaux: [], retires: [], horsLoadout: [], aJour: 0 };
  }
  const base = planMemo(`l:${lock.loadout}`, () => planDe(resolveLoadout(lock.loadout, loadouts)));
  const plan = { ...base, assets: [...base.assets] };
  const polesDispo = planMemo("poles", () => loadPoles());
  for (const idPole of Object.keys(lock.poles ?? {})) {
    if (!polesDispo[idPole]) continue;
    const pp = planMemo(`p:${idPole}`, () => planDe(resolvePole(idPole, polesDispo)));
    const deja = new Set(plan.assets.map((a) => a.id));
    plan.assets.push(...pp.assets.filter((a) => !deja.has(a.id)));
  }
  const voulus = new Map(plan.assets.map((a) => [a.id, a]));
  const modifies = [], retires = [], nouveaux = [], horsLoadout = [];
  let aJour = 0;
  for (const [id, e] of Object.entries(lock.assets ?? {})) {
    const a = m._parId.get(id);
    const encoreCore = a ? a.tier === "core" : id.startsWith("mcp:") && id.slice(4) in cat;
    if (!encoreCore) { retires.push(id); continue; }
    const v = voulus.get(id);
    if (!v) { horsLoadout.push(id); continue; }
    if (v.hash !== e.hash) modifies.push(id); else aJour++;
  }
  for (const a of plan.assets) if (!(a.id in (lock.assets ?? {}))) nouveaux.push(a.id);
  return { modifies, nouveaux, retires, horsLoadout, aJour };
}

let memoProjets = { quand: 0, valeur: null };

/** À appeler après une commande qui a pu écrire un lock. */
export function invaliderProjets() { memoProjets = { quand: 0, valeur: null }; }

/** Projets d'un niveau sous le Bureau : équipés (bonds-lock.json) ou équipables (marqueur de projet). */
export function projets({ frais = false } = {}) {
  if (!frais && memoProjets.valeur && Date.now() - memoProjets.quand < 4000) return memoProjets.valeur;
  const racine = P.desktop;
  let noms = [];
  try { noms = readdirSync(racine, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name); } catch { /* Bureau absent */ }
  const head = commitCourant();
  const loadouts = loadLoadouts();
  const plans = new Map();
  const out = [];
  for (const nom of noms.sort((a, b) => a.localeCompare(b, "fr"))) {
    const chemin = join(racine, nom);
    if (posix(chemin).toLowerCase() === posix(P.root).toLowerCase()) continue;
    const lock = lireLock(chemin);
    if (!lock && !estProjet(chemin)) continue;
    const p = { nom, chemin: posix(chemin), equipe: !!lock && !lock.illisible };
    if (lock?.illisible) p.erreur = "bonds-lock.json illisible";
    if (p.equipe) {
      const c = comparer(lock, loadouts, plans);
      Object.assign(p, {
        loadout: lock.loadout, poles: Object.keys(lock.poles ?? {}),
        equipeLe: lock.equipeLe ?? null, misAJourLe: lock.misAJourLe ?? null,
        bondsCommit: lock.bondsCommit ?? null, retardCommits: lock.bondsCommit && lock.bondsCommit !== head ? commitsDepuis(lock.bondsCommit, head) : 0,
        nbAssets: Object.keys(lock.assets ?? {}).length, derogations: lock.derogations ?? [],
        ecart: c,
        etat: c.erreur ? "erreur" : c.modifies.length || c.nouveaux.length ? "en-retard" : "a-jour",
      });
    } else if (!p.erreur) {
      try {
        const profil = analyze(chemin);
        const choix = chooseLoadout(profil, loadouts);
        p.stack = profil.kinds;
        p.suggestion = { loadout: choix.id, raison: choix.raison };
      } catch { /* analyse best-effort */ }
      p.etat = "libre";
    }
    out.push(p);
  }
  memoProjets = { quand: Date.now(), valeur: out };
  return out;
}

/** Pour chaque asset, les projets qui l'ont dans leur lock. */
function indexInstallations() {
  const idx = new Map();
  for (const p of projets()) {
    if (!p.equipe) continue;
    const lock = lireLock(p.chemin);
    for (const id of Object.keys(lock?.assets ?? {})) {
      if (!idx.has(id)) idx.set(id, []);
      idx.get(id).push(p.nom);
    }
  }
  return idx;
}

export function projetParNom(nom) {
  return projets().find((p) => p.nom === nom) ?? null;
}

export function etat() {
  const m = manifeste();
  const r = registre();
  const parCat = {};
  for (const p of r.pieces) parCat[p.categorie] = (parCat[p.categorie] ?? 0) + 1;
  const parType = {};
  for (const a of m.assets) {
    const k = `${a.type}:${a.tier}`;
    parType[k] = (parType[k] ?? 0) + 1;
  }
  const ps = projets();
  const lp = loadoutsEtPoles();
  return {
    manifeste: { genereLe: m.genere_le, bondsCommit: m.bondsCommit, compte: m.compte, parType },
    head: commitCourant(),
    banque: { total: r.pieces.length, parCategorie: parCat },
    loadouts: lp.loadouts.map((l) => l.id), poles: lp.poles.map((p) => p.id),
    projets: {
      equipes: ps.filter((p) => p.equipe).length,
      enRetard: ps.filter((p) => p.etat === "en-retard").length,
      libres: ps.filter((p) => !p.equipe).length,
    },
    racineProjets: posix(P.desktop),
    racineBonds: posix(P.root),
  };
}

