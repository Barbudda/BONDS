#!/usr/bin/env node
// scripts/test-audit.mjs — Test de non-régression des détecteurs « vibecodé ».
//
// Lance scripts/audit.mjs sur tests/fixtures-vibecode (un projet factice volontairement mauvais)
// et vérifie que les 30 signaux se déclenchent, qu'aucun détecteur ne plante, et que les huit
// signaux bloquants sont bien rapportés comme bloquants. À lancer après toute modification de
// scripts/audit.mjs ou de scripts/lib/vibecode.mjs.
//
// Usage : node scripts/test-audit.mjs [--verbose]

import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { P } from "./lib/paths.mjs";
import { BLOQUANTS, SIGNAUX } from "./lib/vibecode.mjs";
import { log, parseArgs } from "./lib/log.mjs";

const FIXTURES = join(P.root, "tests", "fixtures-vibecode");

function main() {
  const args = parseArgs();
  const r = spawnSync(process.execPath, [join(P.root, "scripts", "audit.mjs"), FIXTURES, "--json"], {
    encoding: "utf8", maxBuffer: 32 * 1024 * 1024,
  });
  if (r.error) { log.err(`audit.mjs n'a pas démarré : ${r.error.message}`); return 1; }
  if (r.status === 2) { log.err(`audit.mjs a planté :\n${(r.stderr || "").slice(0, 800)}`); return 1; }

  let j;
  try { j = JSON.parse(r.stdout); } catch (e) { log.err(`sortie JSON illisible : ${e.message}`); return 1; }

  const vus = new Map(); // n° -> sévérités rencontrées
  for (const c of j.constats ?? []) {
    const m = /\[n°(\d+)\]/.exec(c.message ?? "");
    if (!m) continue;
    const n = Number(m[1]);
    if (!vus.has(n)) vus.set(n, new Set());
    vus.get(n).add(c.severite);
  }

  const attendus = Object.keys(SIGNAUX).map(Number).sort((a, b) => a - b);
  const manquants = attendus.filter((n) => !vus.has(n));
  // Un signal bloquant doit être rapporté comme BLOQUANT au moins une fois sur les fixtures.
  const malClasses = [...BLOQUANTS].filter((n) => vus.has(n) && !vus.get(n).has("BLOQUANT")).sort((a, b) => a - b);

  log.h("Test des détecteurs vibecodés");
  console.log(`  Fixtures : ${FIXTURES.split(/[\\/]/).slice(-2).join("/")} · ${j.fichiers} fichier(s) analysé(s)`);
  console.log(`  Signaux détectés : ${vus.size}/${attendus.length} · ${j.bloquants} bloquant(s), ${j.avertissements} avertissement(s)`);
  if (args.verbose) {
    for (const n of attendus) {
      const s = vus.get(n);
      console.log(`    n°${String(n).padStart(2)} ${SIGNAUX[n].padEnd(34)} ${s ? [...s].join(", ") : "ABSENT"}`);
    }
  }

  let code = 0;
  if (manquants.length) {
    log.err(`${manquants.length} signal(aux) non détecté(s) : ${manquants.map((n) => `n°${n} (${SIGNAUX[n]})`).join(", ")}`);
    code = 1;
  }
  if (malClasses.length) {
    log.err(`signal(aux) bloquant(s) rapporté(s) sans sévérité BLOQUANT : ${malClasses.map((n) => `n°${n}`).join(", ")}`);
    code = 1;
  }
  if (!code) log.ok(`les ${attendus.length} signaux se déclenchent, les ${BLOQUANTS.size} bloquants sont bien classés.`);
  return code;
}

try { process.exit(main()); } catch (e) { log.err(e.message); process.exit(1); }
