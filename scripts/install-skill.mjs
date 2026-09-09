#!/usr/bin/env node
// scripts/install-skill.mjs — Installe le skill /bonds globalement (visible dans toutes les sessions).
//
// Copie skill/bonds/ → ~/.claude/skills/bonds/ (écrase), puis écrit bonds.home.txt avec le chemin de
// BONDS pour que le skill retrouve l'armurerie même sans variable d'environnement BONDS_HOME.
//
// Usage : node scripts/install-skill.mjs [--dry-run] [--uninstall]

import { existsSync, cpSync, rmSync } from "node:fs";
import { join } from "node:path";
import { P } from "./lib/paths.mjs";
import { writeText, isFile, walk, SKIP_DIRS } from "./lib/fs.mjs";
import { log, parseArgs } from "./lib/log.mjs";

const MARQUEUR = "bonds.home.txt";

function aide() {
  console.log(`Usage : node scripts/install-skill.mjs [--dry-run] [--uninstall]

Installe le skill /bonds dans ${P.claudeSkillBonds} (copie, écrasement des fichiers existants)
et y écrit ${MARQUEUR} contenant le chemin de BONDS.

Options :
  --dry-run     Affiche ce qui serait fait, sans écrire
  --uninstall   Supprime ${P.claudeSkillBonds}
  --help        Cette aide`);
}

function main() {
  const args = parseArgs();
  if (args.help) { aide(); return 0; }
  const dryRun = !!args["dry-run"];
  const tag = dryRun ? "[dry-run] " : "";
  const src = P.skillSrc;
  const dest = P.claudeSkillBonds;

  if (args.uninstall) {
    if (!existsSync(dest)) { log.info(`Rien à désinstaller : ${dest} n'existe pas.`); return 0; }
    if (!dryRun) rmSync(dest, { recursive: true, force: true });
    log.ok(`${tag}Skill /bonds désinstallé : ${dest}`);
    return 0;
  }

  if (!isFile(join(src, "SKILL.md"))) throw new Error(`Source introuvable : ${join(src, "SKILL.md")}`);
  const fichiers = walk(src).map((f) => f.slice(src.length + 1).split("\\").join("/"));
  log.h("Installation du skill /bonds");
  console.log(`  Source      : ${src}`);
  console.log(`  Destination : ${dest}`);
  console.log(`  Fichiers    : ${fichiers.join(", ")}`);
  console.log(`  Marqueur    : ${MARQUEUR} → ${P.root}`);

  if (!dryRun) {
    cpSync(src, dest, {
      recursive: true, force: true,
      filter: (p) => !SKIP_DIRS.has(p.split(/[\\/]/).pop()),
    });
    writeText(join(dest, MARQUEUR), P.root + "\n");
  }
  log.ok(`${tag}Skill installé (${fichiers.length} fichier(s) + ${MARQUEUR}). Il est visible dans toute nouvelle session Claude Code via /bonds.`);
  return 0;
}

try { process.exit(main()); } catch (e) { log.err(e.message); process.exit(1); }
