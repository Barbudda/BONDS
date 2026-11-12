#!/usr/bin/env node
// banque.mjs — valide les pièces de banque/ et génère le registre lu par la galerie.
//
// Usage : node scripts/banque.mjs [--check] [--json] [--help]
//
//   (sans option)  valide chaque pièce puis écrit banque/registre.js et banque/registre.json
//   --check        valide seulement, et échoue si le registre sur disque n'est plus à jour
//   --json         imprime le rapport de validation en JSON
//
// Une pièce = banque/<categorie>/<slug>/ avec meta.json (contrat : banque/CONVENTIONS.md).
// Erreurs (code de sortie 1) : fiche invalide, fichier annoncé absent, démo ou README manquant,
// Lorem Ipsum, police interdite dans le code livré. Avertissements : tiret cadratin ou emoji
// dans le texte visible d'une démo, section de README manquante, `window.BQ` sans champ `api`.
//
// Le registre embarque le README et le code de chaque pièce : la galerie (banque/index.html)
// s'ouvre en double-clic, sans serveur, et `fetch()` est interdit en file://.

import { existsSync, readFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";

import { P } from "./lib/paths.mjs";
import { listDirs, readText, writeText } from "./lib/fs.mjs";
import { log, parseArgs } from "./lib/log.mjs";

const CATEGORIES = ["tokens", "motion", "composants", "fonds", "gabarits", "media"];
const STATUTS = ["vérifié", "non-testé", "incompatible"];
const CHAMPS = ["id", "titre", "categorie", "resume", "tags", "fichiers", "statut", "cree"];
const SECTIONS_README = ["Ce que ça fait", "Intégration", "Réglages"];
const POLICES_INTERDITES = ["Inter", "Geist", "Space Grotesk", "Roboto", "Poppins", "Montserrat", "Open Sans", "Arial"];
const TAILLE_MAX_EMBARQUEE = 80 * 1024;
const EXT_TEXTE = new Set([".css", ".js", ".html", ".json", ".md", ".svg", ".glsl", ".txt"]);

const args = parseArgs();
if (args.help) {
  console.log(readText(new URL(import.meta.url)).split("\n").slice(1, 18).map((l) => l.replace(/^\/\/ ?/, "")).join("\n"));
  process.exit(0);
}

/** Texte visible approximatif d'une page : sans <script>, <style>, balises ni commentaires. */
function texteVisible(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ");
}

const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F000}-\u{1F2FF}]/u;

/**
 * Polices interdites choisies en premier : chargées depuis Google Fonts (`family=Inter`) ou
 * placées en tête d'une pile (`font-family: "Inter", …`, `--f-texte: Inter, …`). Une police
 * citée en repli plus loin dans la pile n'est pas visée.
 */
function policesInterdites(code) {
  return POLICES_INTERDITES.filter((p) => {
    const gf = new RegExp(`family=${p.replace(/ /g, "\\+")}(?![A-Za-z+])`, "i");
    const tete = new RegExp(`(font-family|--f-[a-z-]+)\\s*:\\s*["']?${p}["']?\\s*[,;}]`, "i");
    return gf.test(code) || tete.test(code);
  });
}

function validerPiece(categorie, slug) {
  const dir = join(P.banque, categorie, slug);
  const id = `${categorie}/${slug}`;
  const erreurs = [];
  const avertissements = [];
  const metaPath = join(dir, "meta.json");

  if (!existsSync(metaPath)) return { id, erreurs: ["meta.json absent"], avertissements, piece: null };

  let meta;
  try {
    meta = JSON.parse(readFileSync(metaPath, "utf8"));
  } catch (e) {
    return { id, erreurs: [`meta.json illisible : ${e.message}`], avertissements, piece: null };
  }

  for (const c of CHAMPS) if (meta[c] == null || meta[c] === "") erreurs.push(`champ « ${c} » manquant`);
  if (meta.id && meta.id !== id) erreurs.push(`id « ${meta.id} » ne correspond pas au dossier « ${id} »`);
  if (meta.categorie && meta.categorie !== categorie) erreurs.push(`categorie « ${meta.categorie} » ≠ dossier « ${categorie} »`);
  if (meta.statut && !STATUTS.includes(meta.statut)) erreurs.push(`statut « ${meta.statut} » inconnu (${STATUTS.join(", ")})`);
  if (meta.tags && !Array.isArray(meta.tags)) erreurs.push("tags doit être un tableau");
  if (meta.fichiers && !Array.isArray(meta.fichiers)) erreurs.push("fichiers doit être un tableau");
  if (categorie !== "media" && !meta.reduced_motion) avertissements.push("reduced_motion non décrit");

  const demo = existsSync(join(dir, "demo.html"));
  if (!demo && categorie !== "media") erreurs.push("demo.html absent");

  const readmePath = join(dir, "README.md");
  const readme = existsSync(readmePath) ? readFileSync(readmePath, "utf8") : null;
  if (!readme) erreurs.push("README.md absent");
  else if (categorie !== "media") {
    for (const s of SECTIONS_README) {
      if (!new RegExp(`^##\\s+${s}`, "mi").test(readme)) avertissements.push(`README : section « ${s} » absente`);
    }
  }

  const sources = {};
  for (const f of Array.isArray(meta.fichiers) ? meta.fichiers : []) {
    const fp = join(dir, f);
    if (!existsSync(fp)) { erreurs.push(`fichier annoncé absent : ${f}`); continue; }
    if (!EXT_TEXTE.has(extname(f).toLowerCase())) continue;
    const taille = statSync(fp).size;
    const code = readFileSync(fp, "utf8");
    if (/lorem ipsum/i.test(code)) erreurs.push(`Lorem Ipsum dans ${f}`);
    const interdites = policesInterdites(code);
    if (interdites.length) erreurs.push(`police interdite dans ${f} : ${interdites.join(", ")}`);
    if (/window\.BQ\b/.test(code) && extname(f) === ".js" && !meta.api) avertissements.push(`${f} s'enregistre dans window.BQ mais meta.json n'a pas de champ « api »`);
    if (taille <= TAILLE_MAX_EMBARQUEE) sources[f] = code;
  }

  if (categorie === "gabarits") {
    if (!Array.isArray(meta.assemble) || !meta.assemble.length) erreurs.push("gabarit sans champ « assemble » (liste des pièces utilisées)");
    for (const pid of Array.isArray(meta.assemble) ? meta.assemble : []) {
      if (!existsSync(join(P.banque, pid, "meta.json"))) erreurs.push(`pièce assemblée introuvable : ${pid}`);
    }
  }

  if (demo) {
    const html = readFileSync(join(dir, "demo.html"), "utf8");
    // Tout fichier local lié par la démo doit exister (un gabarit pointe vers les pièces en ../../).
    for (const m of html.matchAll(/(?:src|href)="(\.{1,2}\/[^"?#]+)"/g)) {
      // « introuvable » : fichier absent exprès, pour montrer l'état d'échec d'une image.
      if (!/introuvable/.test(m[1]) && !existsSync(join(dir, m[1]))) erreurs.push(`demo.html lie un fichier absent : ${m[1]}`);
    }
    const visible = texteVisible(html);
    if (/lorem ipsum/i.test(html)) erreurs.push("Lorem Ipsum dans demo.html");
    if (visible.includes("—")) avertissements.push("tiret cadratin dans le texte visible de demo.html");
    if (EMOJI.test(visible)) avertissements.push("emoji dans le texte visible de demo.html");
    const interdites = policesInterdites(html);
    if (interdites.length) erreurs.push(`police interdite dans demo.html : ${interdites.join(", ")}`);
  }

  const piece = {
    ...meta,
    chemin: id,
    demo: demo ? `${id}/demo.html` : null,
    readme: readme || "",
    sources,
  };
  return { id, erreurs, avertissements, piece };
}

const resultats = [];
for (const categorie of CATEGORIES) {
  const base = join(P.banque, categorie);
  if (!existsSync(base)) continue;
  for (const slug of listDirs(base)) {
    if (slug.startsWith("_")) continue; // _sources, _brouillons : dossiers de travail, pas des pièces
    if (!existsSync(join(base, slug, "meta.json")) && categorie === "media") continue; // dossiers de travail
    resultats.push(validerPiece(categorie, slug));
  }
}

const nbErreurs = resultats.reduce((n, r) => n + r.erreurs.length, 0);
const nbAvert = resultats.reduce((n, r) => n + r.avertissements.length, 0);

if (args.json) {
  console.log(JSON.stringify(resultats.map(({ piece, ...r }) => r), null, 2));
} else {
  log.h(`Banque : ${resultats.length} pièces`);
  for (const r of resultats) {
    if (!r.erreurs.length && !r.avertissements.length) continue;
    console.log(`  ${r.id}`);
    for (const e of r.erreurs) console.log(`    ✖ ${e}`);
    for (const a of r.avertissements) console.log(`    ⚠ ${a}`);
  }
  const parCat = CATEGORIES.map((c) => `${c} ${resultats.filter((r) => r.id.startsWith(c + "/")).length}`).join(" · ");
  console.log(`  ${parCat}`);
}

const pieces = resultats
  .filter((r) => r.piece && !r.erreurs.length)
  .map((r) => r.piece)
  .sort((a, b) => CATEGORIES.indexOf(a.categorie) - CATEGORIES.indexOf(b.categorie) || a.titre.localeCompare(b.titre, "fr"));

// Liens inverses : chaque pièce sait dans quels gabarits elle sert.
for (const g of pieces.filter((x) => x.categorie === "gabarits")) {
  for (const pid of g.assemble || []) {
    const cible = pieces.find((x) => x.id === pid);
    if (cible) (cible.utilise_dans = cible.utilise_dans || []).push(g.id);
  }
}

// Pas d'horodatage : le registre doit être identique à contenu identique (--check, diff git).
const registre = { version: 1, pieces };
const json = JSON.stringify(registre, null, 1) + "\n";
const js =
  "// Généré par scripts/banque.mjs (npm run banque). Ne pas éditer à la main.\n" +
  "window.BANQUE = " + JSON.stringify(registre) + ";\n";

if (args.check) {
  const surDisque = existsSync(P.banqueRegistreJs) ? readFileSync(P.banqueRegistreJs, "utf8") : "";
  const ajour = surDisque === js;
  if (!ajour) log.err("registre.js n'est plus à jour : lancer npm run banque");
  if (nbErreurs) log.err(`${nbErreurs} erreur(s), ${nbAvert} avertissement(s)`);
  else log.ok(`aucune erreur, ${nbAvert} avertissement(s)`);
  process.exit(nbErreurs || !ajour ? 1 : 0);
}

writeText(P.banqueRegistreJs, js);
writeText(P.banqueRegistreJson, json);
const ecartees = resultats.length - pieces.length;
if (nbErreurs) log.err(`${nbErreurs} erreur(s) : ${ecartees} pièce(s) écartée(s) du registre`);
log.ok(`registre écrit : ${pieces.length} pièces, ${(Buffer.byteLength(js) / 1024).toFixed(0)} ko, ${nbAvert} avertissement(s)`);
process.exit(nbErreurs ? 1 : 0);
