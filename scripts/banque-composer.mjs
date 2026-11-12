#!/usr/bin/env node
// banque-composer.mjs — emporte des pièces de la banque (ou un gabarit entier) dans un projet.
//
// Usage :
//   node scripts/banque-composer.mjs --pieces <id,id,…> --vers <dossier du projet> [options]
//   node scripts/banque-composer.mjs --liste                 ids disponibles, par catégorie
//
//   --pieces     ids de la banque : motion/scene-epinglee,composants/photo,…
//                Un gabarit (gabarits/<slug>) emporte aussi toutes les pièces qu'il assemble,
//                et sa page devient page-exemple.html avec les chemins réécrits.
//   --vers       dossier de destination (ex. ../Guethary-Surfboards/public/bq)
//   --assembler  écrit en plus bq.css et bq.js : toutes les pièces en deux fichiers à inclure
//   --ecraser    remplace des fichiers déjà présents (sinon ils sont gardés et signalés)
//   --dry-run    montre ce qui serait écrit, n'écrit rien
//
// Écrit dans <vers> : un dossier par pièce (<slug>/ avec ses fichiers à copier, sans la démo),
// BANQUE.md (balisage d'intégration de chaque pièce, tiré de son README) et banque-lock.json
// (empreinte de chaque pièce au moment de la copie, pour savoir plus tard si la banque a évolué).
// N'écrit jamais ailleurs que dans <vers>.

import { existsSync, readFileSync, writeFileSync, mkdirSync, statSync } from "node:fs";
import { join, resolve, dirname, relative } from "node:path";

import { P } from "./lib/paths.mjs";
import { log, parseArgs } from "./lib/log.mjs";
import { hashDir } from "./lib/hash.mjs";

const args = parseArgs();
if (args.help || (!args.pieces && !args.liste)) {
  console.log(readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(1, 22).map((l) => l.replace(/^\/\/ ?/, "")).join("\n"));
  process.exit(args.help ? 0 : 1);
}

if (!existsSync(P.banqueRegistreJson)) {
  log.err("registre absent : lancer d'abord npm run banque");
  process.exit(1);
}
const registre = JSON.parse(readFileSync(P.banqueRegistreJson, "utf8"));
const parId = new Map(registre.pieces.map((p) => [p.id, p]));

if (args.liste) {
  let cat = "";
  for (const p of registre.pieces) {
    if (p.categorie !== cat) { cat = p.categorie; log.h(cat); }
    console.log(`  ${p.id.padEnd(40)} ${p.titre}`);
  }
  process.exit(0);
}

if (!args.vers) { log.err("--vers <dossier> manquant"); process.exit(1); }
const VERS = resolve(String(args.vers));
const SEC = resolve(P.root);
if (VERS === SEC || VERS.startsWith(SEC + "\\") || VERS.startsWith(SEC + "/")) {
  log.err("--vers doit être hors de BONDS (c'est le projet qui reçoit les pièces)");
  process.exit(1);
}
const sec = !!args["dry-run"];

// Résolution : ids demandés + pièces assemblées par les gabarits, sans doublon, ordre stable.
const demandes = String(args.pieces).split(",").map((s) => s.trim()).filter(Boolean);
const choisis = [];
const ajouter = (id, via) => {
  const p = parId.get(id);
  if (!p) { log.err(`pièce inconnue : ${id}${via ? ` (assemblée par ${via})` : ""}`); process.exitCode = 1; return; }
  if (choisis.some((x) => x.id === id)) return;
  if (p.categorie === "gabarits") for (const sous of p.assemble || []) ajouter(sous, id);
  choisis.push(p);
};
demandes.forEach((id) => ajouter(id));
if (process.exitCode) process.exit(1);

const ecrits = [], gardes = [];
function ecrire(chemin, contenu) {
  if (existsSync(chemin) && !args.ecraser) { gardes.push(relative(VERS, chemin)); return; }
  ecrits.push(relative(VERS, chemin));
  if (sec) return;
  mkdirSync(dirname(chemin), { recursive: true });
  writeFileSync(chemin, contenu);
}

const slugDe = (p) => p.id.split("/")[1];
const css = [], js = [], lock = {}, notices = [];

for (const p of choisis) {
  const src = join(P.banque, p.id);
  const dst = join(VERS, slugDe(p));
  for (const f of p.fichiers || []) {
    const fp = join(src, f);
    if (!existsSync(fp) || !statSync(fp).isFile()) continue;
    const contenu = readFileSync(fp);
    ecrire(join(dst, f), contenu);
    if (/\.css$/.test(f)) css.push(`/* ==== ${p.id} : ${f} ==== */\n${contenu.toString("utf8")}`);
    if (/\.js$/.test(f)) js.push(`/* ==== ${p.id} : ${f} ==== */\n${contenu.toString("utf8")}`);
  }
  if (p.categorie === "gabarits" && existsSync(join(src, "demo.html"))) {
    // La page du gabarit pointe vers ../../<categorie>/<slug>/ : on réécrit vers ../<slug>/.
    const html = readFileSync(join(src, "demo.html"), "utf8")
      .replace(/(src|href)="\.\.\/\.\.\/(?:tokens|motion|composants|fonds)\/([^/"]+)\//g, '$1="../$2/')
      .replace(/(src|href)="\.\.\/\.\.\/socle\/[^"]*"/g, '$1=""')
      .replace(/<script src=""[^>]*><\/script>\s*/g, "")
      .replace(/<link rel="stylesheet" href="">\s*/g, "");
    ecrire(join(dst, "page-exemple.html"), html);
  }
  lock[p.id] = { titre: p.titre, empreinte: hashDir(src), copie_le: new Date().toISOString().slice(0, 10), statut: p.statut };
  const integration = /## Intégration\s*\n([\s\S]*?)(?=\n## )/.exec(p.readme || "");
  notices.push(`## ${p.titre} (\`${p.id}\`)\n\n${p.resume}\n\nFichiers : ${(p.fichiers || []).map((f) => "`" + slugDe(p) + "/" + f + "`").join(", ") || "aucun"}${p.api ? `  ·  API : \`${p.api}\`` : ""}\n\n${integration ? integration[1].trim() : "Voir le README de la pièce dans la banque."}\n`);
}

if (args.assembler) {
  ecrire(join(VERS, "bq.css"), `/* Généré par banque-composer depuis BONDS/banque. Pièces : ${choisis.map((p) => p.id).join(", ")} */\n\n${css.join("\n\n")}\n`);
  ecrire(join(VERS, "bq.js"), `/* Généré par banque-composer depuis BONDS/banque. Pièces : ${choisis.map((p) => p.id).join(", ")} */\n\n${js.join("\n\n")}\n`);
}

const tete = `# Pièces venues de la banque BONDS

Copiées le ${new Date().toISOString().slice(0, 10)} par \`npm run banque-composer\`. La source de chaque pièce reste
\`BONDS/banque/<id>/\` (démo, README complet, réglages). Une pièce corrigée ici doit repartir dans la
banque, sinon la prochaine copie écrasera le correctif.

${args.assembler ? "Inclure `bq.css` dans le `<head>` et `bq.js` avec `defer` : toutes les pièces ci-dessous sont dedans.\n" : "Inclure le `.css` et le `.js` de chaque pièce (chemins ci-dessous).\n"}
Les pièces lisent les variables du contrat (\`--c-*\`, \`--f-*\`, \`--ease-*\`…) : les définir dans le CSS
du projet, ou copier un thème de \`banque/tokens/\`.

`;
ecrire(join(VERS, "BANQUE.md"), tete + notices.join("\n"));
ecrire(join(VERS, "banque-lock.json"), JSON.stringify(lock, null, 2) + "\n");

log.h(`${choisis.length} pièce(s) vers ${VERS}${sec ? " (à blanc)" : ""}`);
for (const p of choisis) console.log(`  ${p.id}`);
log.info(`${ecrits.length} fichier(s) ${sec ? "seraient écrits" : "écrits"}`);
if (gardes.length) log.warn(`${gardes.length} fichier(s) déjà présents gardés (--ecraser pour remplacer) : ${gardes.slice(0, 6).join(", ")}${gardes.length > 6 ? "…" : ""}`);
