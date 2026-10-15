// Schéma du manifeste et des sidecars. Toute valeur énumérée vit ici.
import { P } from "./paths.mjs";
import { readJson, writeJson } from "./fs.mjs";

export const MANIFEST_VERSION = 1;

export const TYPES = ["skill", "agent", "mcp", "design-md", "cli"];
export const TIERS = ["core", "annexe"];
export const STATUTS = ["vérifié", "non-testé", "incompatible"];
export const RUNTIMES = ["markdown", "node", "python-stdlib", "binaire", "docker"];
export const LANGUES = ["fr", "en", "mixte"];
/**
 * Catégories de projets (loadouts). `base` s'applique à tout projet web.
 *
 * Cette liste doit suivre `core/loadouts/`. `app-premium` y avait son loadout et
 * était déjà le loadout d'un projet réel (Terouva), mais manquait ici : tout
 * asset s'en réclamant échouait à la validation. Ajouté le 2026-10-12.
 */
export const CATEGORIES = ["base", "vitrine-premium", "saas-webapp", "app-premium", "landing-conversion"];

/**
 * Sidecar par défaut d'un asset. Le frontmatter (name/description/tools/platforms/license…) reste la
 * source de vérité pour ce qu'il contient ; le sidecar porte le reste.
 */
export function defaultMeta(partial = {}) {
  return {
    source: null,           // URL du repo ou "second:<chemin relatif>" ou "local"
    sourceType: null,       // github | npm | second | local
    licence: null,          // SPDX ou texte court, null si inconnue
    langue: "en",
    statut: "non-testé",
    runtime: "markdown",
    plateformes: [],        // [] = non déclaré
    tags: [],
    categories: [],         // sous-ensemble de CATEGORIES
    resume_fr: "",          // une phrase en français
    importe_le: null,       // ISO date
    derniere_verif: null,   // ISO date
    note: "",
    ...partial,
  };
}

/** Identifiant d'asset : `<type>:<nom>` (nom = dossier du skill, fichier de l'agent sans .md, clé MCP). */
export const assetId = (type, name) => `${type}:${name}`;

export function readManifest() {
  return readJson(P.manifest, { version: MANIFEST_VERSION, genere_le: null, assets: [] });
}

export function writeManifest(m) {
  writeJson(P.manifest, m);
}

/** Vérifie qu'une entrée respecte les énumérations ; renvoie la liste des problèmes. */
export function validateAsset(a) {
  const pb = [];
  if (!TYPES.includes(a.type)) pb.push(`type inconnu « ${a.type} »`);
  if (!TIERS.includes(a.tier)) pb.push(`tier inconnu « ${a.tier} »`);
  if (!STATUTS.includes(a.statut)) pb.push(`statut inconnu « ${a.statut} »`);
  if (!RUNTIMES.includes(a.runtime)) pb.push(`runtime inconnu « ${a.runtime} »`);
  if (a.langue && !LANGUES.includes(a.langue)) pb.push(`langue inconnue « ${a.langue} »`);
  for (const c of a.categories ?? []) if (!CATEGORIES.includes(c)) pb.push(`catégorie inconnue « ${c} »`);
  if (!a.id || !a.id.startsWith(`${a.type}:`)) pb.push(`id « ${a.id} » ne correspond pas au type`);
  if (a.tier === "core" && a.statut === "incompatible") pb.push("un asset core ne peut pas être incompatible");
  return pb;
}
