#!/usr/bin/env node
// reparer-frontmatter.mjs — remet d'aplomb un frontmatter YAML cassé par une description non quotée.
//
// Pourquoi ce script existe. Une description de skill contient presque toujours un « : » (« Audit
// SEO : 62 règles »). Non quotée, YAML la lit comme une table et le frontmatter devient invalide,
// donc `npm run manifest` refuse l'asset en core. Le cas s'est présenté sur un skill maison le
// 2026-10-31, puis sur un skill importé le 2026-11-03 : il revient à chaque import.
//
// Usage :
//   node scripts/reparer-frontmatter.mjs                 tout le core et l'annexe (dry-run)
//   node scripts/reparer-frontmatter.mjs --ecrire        applique les réparations
//   node scripts/reparer-frontmatter.mjs <fichier…>      des fichiers précis
//   node scripts/reparer-frontmatter.mjs --help
//
// Ne touche qu'à la ligne `description:` et seulement si le frontmatter est déjà invalide : un
// frontmatter qui se lit n'est jamais réécrit.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { P } from "./lib/paths.mjs";
import { walk } from "./lib/fs.mjs";
import { log, parseArgs } from "./lib/log.mjs";

const args = parseArgs();

if (args.help) {
  console.log(`reparer-frontmatter.mjs — quote une description qui casse son frontmatter YAML.

  node scripts/reparer-frontmatter.mjs            simulation sur core/ et annexe/
  node scripts/reparer-frontmatter.mjs --ecrire   applique
  node scripts/reparer-frontmatter.mjs <fichier…> cible des fichiers précis

Seuls les frontmatters déjà invalides sont touchés, et seule la ligne description est modifiée.`);
  process.exit(0);
}

const cibles = args._?.length
  ? args._
  : [P.core, P.annexe].flatMap((r) => walk(r).filter((f) => /SKILL\.md$/i.test(f)));

let casses = 0;
let repares = 0;
const restants = [];

for (const fichier of cibles) {
  let brut;
  try {
    brut = readFileSync(fichier, "utf8");
  } catch {
    continue;
  }
  const m = /^(﻿?---\r?\n)([\s\S]*?)(\r?\n---\r?\n)/.exec(brut);
  if (!m) continue;

  try {
    parse(m[2]);
    continue; // déjà valide : on ne touche à rien
  } catch {
    casses++;
  }

  const repare = m[2].replace(
    /^(description:[ \t]*)(?!["'|>])(.*)$/m,
    (_, cle, val) => `${cle}"${val.replace(/\\/g, "\\\\").replace(/"/g, '\\"').trimEnd()}"`,
  );

  try {
    parse(repare);
  } catch (e) {
    restants.push(`${fichier} : ${e.message.split("\n")[0]}`);
    continue;
  }

  if (args.ecrire) writeFileSync(fichier, m[1] + repare + m[3] + brut.slice(m[0].length));
  log.info(`${args.ecrire ? "réparé" : "réparable"} : ${fichier.replace(P.root, "").replace(/\\/g, "/")}`);
  repares++;
}

console.log(`\n${casses} frontmatter(s) invalide(s), ${repares} ${args.ecrire ? "réparé(s)" : "réparable(s)"}`);
if (restants.length) {
  log.err(`${restants.length} hors de portée de ce script (à corriger à la main) :`);
  for (const r of restants) console.log(`    ${r}`);
}
if (!args.ecrire && repares) log.info("relance avec --ecrire pour appliquer.");
process.exit(restants.length ? 1 : 0);
