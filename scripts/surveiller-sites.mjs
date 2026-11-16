#!/usr/bin/env node
// scripts/surveiller-sites.mjs — Surveillance des sites livrés, pour la boîte aux lettres des projets.
//
// Un projet du Bureau déclare son adresse publique dans <projet>/.claude/site.json ({ "url": "…" }).
// Pour chacun, lance le parcours du skill verif-site-en-ligne (liens morts, titres, descriptions,
// canoniques, h1, alt), compare au dernier passage (pilotage/surveillance.json) et ne dépose dans
// <projet>/.claude/a-faire.md que ce qui est nouveau. Déterministe, aucun appel IA : Maillon le
// planifie chaque semaine (exemples/bonds/surveillance-sites.json).
//
// Usage : node scripts/surveiller-sites.mjs [--json] [--dry-run] [--projet=<nom>]

import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { P } from "./lib/paths.mjs";
import { parseArgs } from "./lib/log.mjs";
import { readJson, writeJson } from "./lib/fs.mjs";
import { projetsDuBureau, deposer } from "./lib/pilote.mjs";

const a = parseArgs();
if (a.help) {
  console.log(`Usage : node scripts/surveiller-sites.mjs [--json] [--dry-run] [--projet=<nom>]

Parcourt chaque site déclaré dans <projet>/.claude/site.json et dépose les nouveaux problèmes dans
<projet>/.claude/a-faire.md. --dry-run parcourt sans rien écrire. Toujours code 0 sauf plantage :
le résultat est dans la sortie (--json pour Maillon).`);
  process.exit(0);
}
const dryRun = !!a["dry-run"];
const ETAT = join(P.pilotage, "surveillance.json");
const PARCOURIR = join(P.coreSkills, "verif-site-en-ligne", "scripts", "parcourir.mjs");

const etat = readJson(ETAT, {});
const sites = projetsDuBureau().filter((p) => p.site && (!a.projet || p.nom === a.projet));
const resultats = [];

for (const p of sites) {
  const r = spawnSync(process.execPath, [PARCOURIR, p.site], { encoding: "utf8", timeout: 180_000, windowsHide: true });
  const sortie = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  const problemes = r.status === 1
    ? sortie.split("\n").filter((l) => l.trim().startsWith("•")).map((l) => l.trim().slice(1).trim())
    : r.status === 0 ? [] : [`Parcours impossible (code ${r.status ?? "délai dépassé"}) : ${sortie.trim().split("\n").pop() || r.error?.message || "?"}`];
  const avant = new Set(etat[p.nom]?.url === p.site ? etat[p.nom].problemes : []);
  const nouveaux = problemes.filter((x) => !avant.has(x));
  const pages = Number(sortie.match(/^(\d+) pages parcourues/m)?.[1] ?? 0);
  let depot = null;
  if (nouveaux.length) {
    const texte = [
      `Le parcours de ${p.site} (${pages} page${pages > 1 ? "s" : ""}) trouve ${nouveaux.length} nouveau${nouveaux.length > 1 ? "x" : ""} problème${nouveaux.length > 1 ? "s" : ""} :`,
      "",
      ...nouveaux.map((x) => `- ${x}`),
      "",
      `Corrige-les, redéploie avec mon accord, puis relance le parcours (skill \`verif-site-en-ligne\`) pour confirmer.`,
    ].join("\n");
    depot = deposer(p.chemin, { titre: "Site en ligne : problèmes nouveaux", texte, source: "surveillance hebdomadaire (Maillon)" }, { dryRun }).fichier;
  }
  etat[p.nom] = { url: p.site, problemes, pages, vuLe: new Date().toISOString() };
  resultats.push({ projet: p.nom, url: p.site, pages, problemes: problemes.length, nouveaux, depot });
}

if (!dryRun && sites.length) writeJson(ETAT, etat);

const alertes = resultats.filter((r) => r.nouveaux.length);
if (a.json) {
  console.log(JSON.stringify({ sites: resultats.length, alertes: alertes.length, resultats, essai: dryRun }, null, 2));
} else if (!sites.length) {
  console.log("Aucun site déclaré : ajoute { \"url\": \"https://…\" } dans <projet>/.claude/site.json.");
} else {
  for (const r of resultats) {
    console.log(`${r.nouveaux.length ? "!!" : "ok"}  ${r.projet}  ${r.url}  ${r.pages} pages, ${r.problemes} problème(s), ${r.nouveaux.length} nouveau(x)`);
    for (const x of r.nouveaux) console.log(`      • ${x}`);
  }
  if (dryRun) console.log("\n[dry-run] Rien n'a été déposé ni mémorisé.");
}
