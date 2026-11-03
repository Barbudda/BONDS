#!/usr/bin/env node
// garde.mjs — passe le contrôle de sécurité sur des assets déjà présents, ou sur un dossier donné.
//
// Usage :
//   node scripts/garde.mjs                 contrôle core/ et annexe/, asset par asset
//   node scripts/garde.mjs --core          core/ seulement
//   node scripts/garde.mjs <dossier>       un dossier quelconque (un asset téléchargé, par exemple)
//   node scripts/garde.mjs --json          sortie machine
//   node scripts/garde.mjs --help
//
// Ne lit que des fichiers, n'exécute rien, n'appelle pas le réseau. Code de sortie 1 s'il reste un
// BLOQUANT. Les motifs vivent dans scripts/lib/garde.mjs, avec la raison de chacun.

import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import { P } from "./lib/paths.mjs";
import { listDirs, listFiles, isDir } from "./lib/fs.mjs";
import { log, parseArgs } from "./lib/log.mjs";
import { inspecter, formater, chargerExceptions, appliquerExceptions } from "./lib/garde.mjs";

const EXCEPTIONS = chargerExceptions(join(P.core, "garde-exceptions.json"));

const args = parseArgs();

if (args.help) {
  console.log(`garde.mjs — contrôle de sécurité déterministe des assets de BONDS.

  node scripts/garde.mjs             core/ et annexe/
  node scripts/garde.mjs --core      core/ seulement
  node scripts/garde.mjs <dossier>   un dossier quelconque
  node scripts/garde.mjs --json      sortie machine

Deux niveaux : BLOQUANT refuse l'entrée d'un asset, AVERTISSEMENT se consigne.
Rien n'est exécuté, rien n'est téléchargé. Voir docs/ADMISSION.md.`);
  process.exit(0);
}

/** Rassemble les dossiers d'assets à contrôler : un skill, un agent, un design-md. */
function assetsDe(racine, etage) {
  const lots = [];
  for (const famille of ["skills", "agents", "design-md"]) {
    const base = join(racine, famille);
    if (!isDir(base)) continue;
    if (famille === "skills") {
      // core/skills/<nom>/ ; annexe/skills/<pack>/<nom>/
      for (const d of listDirs(base)) {
        const chemin = join(base, d);
        if (existsSync(join(chemin, "SKILL.md"))) lots.push({ id: `${etage}/skills/${d}`, chemin });
        else for (const s of listDirs(chemin)) lots.push({ id: `${etage}/skills/${d}/${s}`, chemin: join(chemin, s) });
      }
    } else {
      // Des fichiers .md à plat, parfois rangés par pack : on contrôle le dossier entier d'un coup.
      lots.push({ id: `${etage}/${famille}`, chemin: base });
    }
  }
  return lots;
}

const cible = args._?.[0];
let lots;
if (cible) {
  if (!isDir(cible)) {
    log.err(`dossier introuvable : ${cible}`);
    process.exit(2);
  }
  lots = [{ id: basename(cible), chemin: cible }];
} else {
  lots = assetsDe(P.core, "core");
  if (!args.core) lots = lots.concat(assetsDe(P.annexe, "annexe"));
}

const resultats = [];
let bloquants = 0;
let avertissements = 0;
let fichiers = 0;
let excuses = 0;

for (const lot of lots) {
  const r = appliquerExceptions(inspecter(lot.chemin), lot.id, EXCEPTIONS);
  fichiers += r.fichiers;
  excuses += r.excuses;
  if (!r.constats.length) continue;
  bloquants += r.bloquants;
  avertissements += r.constats.length - r.bloquants;
  resultats.push({ ...lot, ...r });
}

if (args.json) {
  console.log(JSON.stringify({ lots: lots.length, fichiers, bloquants, avertissements, resultats }, null, 2));
  process.exit(bloquants ? 1 : 0);
}

console.log(`\n== Garde-barrière ==`);
console.log(`  ${lots.length} asset(s), ${fichiers} fichier(s) lu(s)\n`);

const parGravite = (a, b) => (a.gravite === b.gravite ? 0 : a.gravite === "bloquant" ? -1 : 1);
for (const r of resultats.sort((a, b) => b.bloquants - a.bloquants)) {
  console.log(`  ${r.id}`);
  for (const ligne of formater(r.constats.sort(parGravite), "    ")) console.log(ligne);
}

console.log(`\n== Bilan ==`);
console.log(`  ${bloquants} bloquant(s), ${avertissements} avertissement(s) sur ${lots.length} asset(s)`);
if (excuses) console.log(`  ${excuses} constat(s) couvert(s) par core/garde-exceptions.json`);
if (bloquants) log.err("au moins un asset porte un motif bloquant : il ne devrait pas être injecté dans une session.");
else log.ok("aucun motif bloquant.");

process.exit(bloquants ? 1 : 0);
