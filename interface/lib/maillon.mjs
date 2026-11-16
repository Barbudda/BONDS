// interface/lib/maillon.mjs — Le bras « Automatisations » : lecture de l'API locale de Maillon.
//
// Maillon est un outil à part (docs/adr/0003-maillon.md). La galaxie ne le démarre pas et n'écrit
// rien chez lui : elle lit, côté serveur, son API sur 127.0.0.1 (le navigateur ne peut pas, Maillon
// n'ouvre pas de CORS) avec le jeton local `MAILLON_DATA/jeton-api`, et renvoie un résumé.
// Maillon absent ou éteint n'est pas une erreur : la réponse le dit et donne la commande à lancer.

import { readFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { P } from "../../scripts/lib/paths.mjs";

const PORT_DEFAUT = 5679;
const DELAI_MS = 1500;

/** Dossier de Maillon : MAILLON_HOME, sinon le pointeur maillon.home.txt, sinon null. */
export function maillonHome() {
  if (process.env.MAILLON_HOME) return resolve(process.env.MAILLON_HOME);
  try {
    const l = readFileSync(P.maillon.pointeur, "utf8").split(/\r?\n/)[0].trim();
    return l ? resolve(l) : null;
  } catch { return null; }
}

const port = () => Number(process.env.MAILLON_PORT) || PORT_DEFAUT;

function lireJeton() {
  try { return readFileSync(join(P.maillon.donnees, "jeton-api"), "utf8").trim(); } catch { return null; }
}

async function appeler(chemin, jeton) {
  const r = await fetch(`http://127.0.0.1:${port()}${chemin}`, {
    headers: jeton ? { "X-Maillon-Jeton": jeton } : {},
    signal: AbortSignal.timeout(DELAI_MS),
  });
  if (!r.ok) throw Object.assign(new Error(`${chemin} : HTTP ${r.status}`), { statut: r.status });
  return r.json();
}

/** Commande qui lance Maillon, telle qu'on la colle dans un terminal. */
function commande(home) {
  const bin = home ? `${home.replaceAll("\\", "/")}/bin/maillon.mjs` : "$MAILLON_HOME/bin/maillon.mjs";
  return `node "${bin}" serve${port() === PORT_DEFAUT ? "" : ` --port=${port()}`}`;
}

/**
 * État de Maillon pour la galaxie. Ne lève jamais : `joignable: false` et une raison si besoin.
 * @returns {Promise<object>}
 */
export async function etat() {
  const home = maillonHome();
  const base = {
    joignable: false, port: port(), editeur: `http://127.0.0.1:${port()}/`,
    home, installe: !!home && existsSync(join(home, "bin", "maillon.mjs")), commande: commande(home),
    workflows: [], validations: [], quota: null, raison: "",
  };
  const jeton = lireJeton();
  try {
    const sante = await appeler("/api/sante", jeton);
    if (sante?.application !== "maillon") return { ...base, raison: `le port ${port()} répond, mais ce n'est pas Maillon` };
  } catch (e) {
    if (e.statut === 401) return { ...base, raison: jeton ? "jeton refusé par Maillon (MAILLON_DATA différent ?)" : `jeton introuvable dans ${P.maillon.donnees}` };
    if (e.statut) return { ...base, raison: `le port ${port()} répond, mais ce n'est pas Maillon` };
    return { ...base, raison: base.installe || !home ? "Maillon ne répond pas" : `MAILLON_HOME ne contient pas bin/maillon.mjs (${home})` };
  }
  try {
    const [wfs, execs, vals, quota] = await Promise.all([
      appeler("/api/workflows", jeton),
      appeler("/api/executions?limite=200", jeton),
      appeler("/api/validations?statut=ouverte", jeton),
      appeler("/api/quota", jeton),
    ]);
    const derniere = new Map();
    for (const e of execs) if (!derniere.has(e.workflowId)) derniere.set(e.workflowId, e);
    const resume = (e) => e && { id: e.id, statut: e.statut, debut: e.debut, fin: e.fin ?? null, mode: e.mode, essai: !!e.dryRun, dernierNoeud: e.dernierNoeud ?? null };
    return {
      ...base, joignable: true,
      workflows: wfs.map((w) => ({
        id: w.id, nom: w.name, actif: !!w.active, modifieLe: w.modifieLe ?? null,
        declencheurs: (w.declencheurs ?? []).map((d) => String(d).split(".").pop()),
        derniere: resume(derniere.get(w.id)) ?? null,
      })),
      validations: vals.filter((v) => v.statut === "ouverte").map((v) => ({
        id: v.id, executionId: v.executionId, workflowNom: v.workflowNom, noeud: v.noeud, creeLe: v.creeLe,
        question: v.demande?.question ?? "", options: (v.demande?.options ?? []).map((o) => o.libelle || o.valeur),
        attendu: v.demande?.saisie?.attendu ?? null, expireLe: v.demande?.expireLe ?? null,
      })),
      quota,
    };
  } catch (e) {
    return { ...base, raison: e.message };
  }
}
