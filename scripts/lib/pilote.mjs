// scripts/lib/pilote.mjs — La file des missions et la boîte aux lettres des projets.
//
// Deux choses, partagées par l'interface (la galaxie), scripts/pilote.mjs (lu par /bonds pilote) et
// les scripts que Maillon planifie :
//   - la file : pilotage/demandes.json, ce qu'Hugo a choisi dans la galaxie (une mission sur un
//     projet existant, ou un nouveau projet). Rien ne s'y lance tout seul : /bonds pilote la montre,
//     Hugo confirme dans le chat, puis la session BONDS ouvre une session par mission ;
//   - la boîte aux lettres : <projet>/.claude/a-faire.md, où BONDS et Maillon déposent ce qui arrive
//     hors session. Le bloc BONDS du CLAUDE.md dit à la session du projet de la lire en premier.

import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { P } from "./paths.mjs";
import { readJson, writeJson, readText, writeText } from "./fs.mjs";
import { dossierVault } from "./vault.mjs";

export const BOITE = join(".claude", "a-faire.md");
export const SITE = join(".claude", "site.json");
export const STATUTS = ["en-attente", "preparee", "lancee", "annulee"];
const TYPES = ["projet", "nouveau"];
const MAX_INTENTION = 4000;

// ── La file ─────────────────────────────────────────────────────────

export function lireFile() {
  return readJson(P.pilotageDemandes, { demandes: [] }).demandes ?? [];
}

function ecrireFile(demandes) {
  writeJson(P.pilotageDemandes, { demandes });
}

export const enAttente = () => lireFile().filter((d) => d.statut === "en-attente" || d.statut === "preparee");
export const trouver = (id) => lireFile().find((d) => d.id === id) ?? null;

/**
 * Nom d'un nouveau dossier de projet sur le Bureau : lettres, chiffres, espace, point, tiret,
 * apostrophe ; pas de point ni d'espace final (Windows les refuse) ; le dossier ne doit pas exister.
 * Renvoie un message d'erreur, ou null si le nom est bon.
 */
export function nomNouveauInvalide(nom) {
  const n = String(nom ?? "").trim();
  if (!/^[\p{L}\p{N}][\p{L}\p{N} ._'-]{0,63}$/u.test(n) || /[. ]$/.test(n)) {
    return "Nom de projet invalide : lettres, chiffres, espaces, points, tirets, 64 signes au plus.";
  }
  const pris = readdirSync(P.desktop).some((x) => x.toLowerCase() === n.toLowerCase());
  return pris ? `Un dossier « ${n} » existe déjà sur le Bureau : choisis-le comme projet existant.` : null;
}

/** Ajoute une mission. `chemin` est déjà résolu et vérifié par l'appelant. */
export function ajouter({ type, projet, chemin, intention }) {
  if (!TYPES.includes(type)) throw new Error(`Type de mission inconnu : ${type}`);
  const texte = String(intention ?? "").trim();
  if (texte.length < 3) throw new Error("Dis en quelques mots ce que tu veux y faire.");
  if (texte.length > MAX_INTENTION) throw new Error(`Mission trop longue (${MAX_INTENTION} signes au plus).`);
  const demandes = lireFile();
  const d = {
    id: `${new Date().toISOString().slice(0, 10)}-${randomBytes(3).toString("hex")}`,
    type, projet, chemin, intention: texte, statut: "en-attente", creeLe: new Date().toISOString(),
  };
  demandes.push(d);
  ecrireFile(demandes);
  return d;
}

export function marquer(id, statut, extra = {}) {
  if (!STATUTS.includes(statut)) throw new Error(`Statut inconnu : ${statut} (${STATUTS.join(", ")})`);
  const demandes = lireFile();
  const d = demandes.find((x) => x.id === id);
  if (!d) throw new Error(`Mission inconnue : ${id}`);
  Object.assign(d, extra, { statut, [`${statut.replace(/-(.)/g, (_, c) => c.toUpperCase())}Le`]: new Date().toISOString() });
  ecrireFile(demandes);
  return d;
}

// ── La boîte aux lettres ───────────────────────────────────────────

const squelette = (nom) => `# À faire · ${nom}

> Boîte aux lettres du projet. BONDS et Maillon y déposent ce qui arrive hors session (mission
> choisie dans la galaxie, alerte du site en ligne, journal de la semaine). La session Claude Code
> la lit en premier, traite « À faire » dans l'ordre et déplace chaque entrée traitée sous « Fait ».

## À faire

## Fait
`;

/**
 * Dépose une entrée en tête de « À faire ». Idempotent : une entrée de même titre et même texte
 * déjà présente n'est pas redéposée (Maillon peut relancer sans doublonner).
 * Renvoie { fichier, ajoute, contenu } ; n'écrit rien en `dryRun`.
 */
export function deposer(cheminProjet, { titre, texte, source = "BONDS" }, { dryRun = false } = {}) {
  if (!existsSync(cheminProjet)) throw new Error(`Projet introuvable : ${cheminProjet}`);
  const fichier = join(cheminProjet, BOITE);
  const nom = cheminProjet.split(/[\\/]/).filter(Boolean).pop();
  const avant = existsSync(fichier) ? readText(fichier) : squelette(nom);
  const corps = String(texte ?? "").trim();
  const t = String(titre ?? "").trim() || "Note";
  // Le doublon ne se cherche que dans « À faire » : une alerte traitée puis revenue doit réapparaître.
  const aFaire = avant.split(/^## Fait/m)[0];
  if (aFaire.includes(`· ${t}\n`) && aFaire.includes(corps)) return { fichier, ajoute: false, contenu: avant };
  const entree = `### ${new Date().toISOString().slice(0, 10)} · ${t}\n_Source : ${source}_\n\n${corps}\n\n`;
  const ancre = avant.match(/^## À faire[^\n]*\n\n?/m);
  const contenu = ancre
    ? avant.slice(0, ancre.index + ancre[0].length) + entree + avant.slice(ancre.index + ancre[0].length)
    : `${avant.trimEnd()}\n\n## À faire\n\n${entree}`;
  if (!dryRun) writeText(fichier, contenu);
  return { fichier, ajoute: true, contenu };
}

// ── Les prompts de départ ──────────────────────────────────────────

/** Prompt de la session à ouvrir pour une mission, depuis core/templates/PROMPT.<lancement|mission>.md. */
export function prompt(d) {
  const tpl = readText(join(P.coreTemplates, d.type === "nouveau" ? "PROMPT.lancement.md" : "PROMPT.mission.md"));
  const equipe = existsSync(join(d.chemin, "bonds-lock.json"));
  return tpl
    .replace(/^<!--[\s\S]*?-->\n*/, "")
    .replaceAll("{{PROJET}}", d.projet)
    .replaceAll("{{CHEMIN}}", d.chemin)
    .replaceAll("{{VAULT}}", dossierVault(d.projet)?.chemin ?? "(vault Obsidian introuvable)")
    .replaceAll("{{INTENTION}}", d.intention.split("\n").map((l) => `> ${l}`).join("\n"))
    .replaceAll("{{EQUIPEMENT}}", equipe
      ? "Le projet est équipé par BONDS : CLAUDE.md et `.claude/` sont à jour de son loadout."
      : "Le projet n'est pas encore équipé par BONDS : propose `/bonds equip` (essai d'abord, puis `--yes` sur mon accord) avant d'attaquer.")
    .trim() + "\n";
}

/** Projets du Bureau qui ont une boîte aux lettres, un site déclaré, ou un bonds-lock.json. */
export function projetsDuBureau() {
  return readdirSync(P.desktop, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith("."))
    .map((e) => ({ nom: e.name, chemin: join(P.desktop, e.name) }))
    .map((p) => ({
      ...p,
      equipe: existsSync(join(p.chemin, "bonds-lock.json")),
      site: existsSync(join(p.chemin, SITE)) ? (readJson(join(p.chemin, SITE), {}).url ?? null) : null,
    }));
}
