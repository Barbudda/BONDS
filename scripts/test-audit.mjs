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
import { BLOQUANTS, SIGNAUX, MANUELS } from "./lib/vibecode.mjs";
import { log, parseArgs } from "./lib/log.mjs";

const FIXTURES = join(P.root, "tests", "fixtures-vibecode");
const FIXTURES_CONSIGNES = join(P.root, "tests", "fixtures-consignes");
/** Lignes de `fixtures-consignes/DESIGN.md` : copie à relever, consignes à laisser passer. */
const COPIE = [13, 15];
const CONSIGNES = [18, 19, 21, 22, 23];

/** Lance audit.mjs sur un projet et rend les constats en JSON. */
function auditer(projet) {
  const r = spawnSync(process.execPath, [join(P.root, "scripts", "audit.mjs"), projet, "--json"], {
    encoding: "utf8", maxBuffer: 32 * 1024 * 1024,
  });
  if (r.error) return { erreur: `audit.mjs n'a pas démarré : ${r.error.message}` };
  if (r.status === 2) return { erreur: `audit.mjs a planté :\n${(r.stderr || "").slice(0, 800)}` };
  try { return { j: JSON.parse(r.stdout) }; } catch (e) { return { erreur: `sortie JSON illisible : ${e.message}` }; }
}

/**
 * Un document qui énumère ses propres interdits ne doit pas être relevé pour les contenir : sans
 * cette séparation, le `DESIGN.md` de Premium Care sortait quatre bloquants (2026-10-23).
 */
function testerConsignes() {
  const { j, erreur } = auditer(FIXTURES_CONSIGNES);
  if (erreur) { log.err(erreur); return 1; }
  const releves = new Set(
    (j.constats ?? []).filter((c) => /AI-isms|remplissage/i.test(c.categorie)).map((c) => c.ligne),
  );
  const muettes = COPIE.filter((l) => !releves.has(l));
  const bavardes = CONSIGNES.filter((l) => releves.has(l));
  console.log(`  Consignes : ${COPIE.length} ligne(s) de copie attendue(s), ${CONSIGNES.length} de consigne à ignorer`);
  let code = 0;
  if (muettes.length) { log.err(`copie non relevée aux lignes ${muettes.join(", ")} de fixtures-consignes/DESIGN.md`); code = 1; }
  if (bavardes.length) { log.err(`consigne relevée à tort aux lignes ${bavardes.join(", ")} de fixtures-consignes/DESIGN.md`); code = 1; }
  return code;
}

function main() {
  const args = parseArgs();
  const { j, erreur } = auditer(FIXTURES);
  if (erreur) { log.err(erreur); return 1; }

  const vus = new Map(); // n° -> sévérités rencontrées
  for (const c of j.constats ?? []) {
    const m = /\[n°(\d+)\]/.exec(c.message ?? "");
    if (!m) continue;
    const n = Number(m[1]);
    if (!vus.has(n)) vus.set(n, new Set());
    vus.get(n).add(c.severite);
  }

  // Les signaux sans détecteur (revue visuelle) ne sont pas exigés sur les fixtures.
  const attendus = Object.keys(SIGNAUX).map(Number).filter((n) => !MANUELS.has(n)).sort((a, b) => a - b);
  const manquants = attendus.filter((n) => !vus.has(n));
  // Un signal bloquant doit être rapporté comme BLOQUANT au moins une fois sur les fixtures.
  const malClasses = [...BLOQUANTS].filter((n) => !MANUELS.has(n) && vus.has(n) && !vus.get(n).has("BLOQUANT")).sort((a, b) => a - b);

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
  code = testerConsignes() || code;
  if (!code) log.ok(`les ${attendus.length} signaux se déclenchent, les ${BLOQUANTS.size} bloquants sont bien classés, les consignes ne sont pas confondues avec la copie.`);
  return code;
}

try { process.exit(main()); } catch (e) { log.err(e.message); process.exit(1); }
