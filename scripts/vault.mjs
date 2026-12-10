#!/usr/bin/env node
// scripts/vault.mjs — Prépare le dossier d'un projet dans le vault Obsidian (passation entre sessions).
//
// Usage : node scripts/vault.mjs <projet> [--dry-run]
//   <projet> = nom d'un dossier du Bureau, ou chemin absolu du projet.
// Retrouve le dossier existant du vault (accents et tirets ignorés) ou le crée, puis ajoute les notes
// absentes (00, 01, 02, 04, 10) au format de la charte du vault. N'écrase jamais une note.

import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import { P } from "./lib/paths.mjs";
import { parseArgs } from "./lib/log.mjs";
import { preparerVault } from "./lib/vault.mjs";

const a = parseArgs();
if (typeof a["dry-run"] === "string") { a._.push(a["dry-run"]); a["dry-run"] = true; }
const [cible] = a._;
if (a.help || !cible) {
  console.log(`Usage : node scripts/vault.mjs <projet> [--dry-run]

Crée <vault>/<projet>/ et ses notes absentes (00 - Index, 01 - Architecture, 02 - État & Roadmap,
04 - Build, run & pièges, 10 - Journal des sessions). Vault : ${P.vault} (BONDS_VAULT pour changer).`);
  process.exit(cible ? 0 : 1);
}

const chemin = /^[a-zA-Z]:[\\/]|^\//.test(cible) ? cible : join(P.desktop, cible);
if (!existsSync(chemin)) { console.error(`Projet introuvable : ${chemin}`); process.exit(1); }
const r = preparerVault(basename(chemin), chemin, { dryRun: !!a["dry-run"] });
if (r.vaultAbsent) { console.error(`Vault introuvable : ${P.vault}`); process.exit(1); }
const pre = a["dry-run"] ? "[dry-run] " : "";
console.log(r.crees.length ? `${pre}${r.chemin} : ${r.crees.join(", ")} ${a["dry-run"] ? "seraient créées" : "créées"}.` : `${r.chemin} : rien à créer, les notes sont là.`);
