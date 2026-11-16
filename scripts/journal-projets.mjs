#!/usr/bin/env node
// scripts/journal-projets.mjs — Le journal de la semaine, déposé dans la boîte aux lettres des projets.
//
// Pour chaque projet du Bureau équipé par BONDS (bonds-lock.json) et versionné par git : les commits
// des N derniers jours, les fichiers modifiés non commités, et ce qui attend encore dans
// .claude/a-faire.md. Rien n'est déposé pour un projet sans activité. Le but : qu'une session qui
// rouvre le projet sache où on en était sans qu'Hugo réexplique. Déterministe, aucun appel IA ;
// Maillon le planifie le vendredi soir (exemples/bonds/journal-projets.json).
//
// Usage : node scripts/journal-projets.mjs [--jours=7] [--json] [--dry-run] [--projet=<nom>]

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "./lib/log.mjs";
import { readText } from "./lib/fs.mjs";
import { projetsDuBureau, deposer, BOITE } from "./lib/pilote.mjs";

const a = parseArgs();
if (a.help) {
  console.log(`Usage : node scripts/journal-projets.mjs [--jours=7] [--json] [--dry-run] [--projet=<nom>]

Dépose « Journal de la semaine » dans <projet>/.claude/a-faire.md pour chaque projet équipé qui a
bougé. --dry-run montre sans écrire.`);
  process.exit(0);
}
const dryRun = !!a["dry-run"];
const jours = Math.max(1, Number(a.jours ?? 7));
const MAX_COMMITS = 30;

const git = (cwd, ...args) => {
  const r = spawnSync("git", args, { cwd, encoding: "utf8", windowsHide: true });
  return r.status === 0 ? r.stdout.trim() : null;
};

/** Titres des entrées encore dans « À faire ». */
function enAttente(chemin) {
  const f = join(chemin, BOITE);
  if (!existsSync(f)) return [];
  const aFaire = readText(f).split(/^## Fait/m)[0];
  return [...aFaire.matchAll(/^### (.+)$/gm)].map((m) => m[1]).filter((t) => !/Journal de la semaine/.test(t));
}

const semaine = new Date().toISOString().slice(0, 10);
const resultats = [];
for (const p of projetsDuBureau().filter((x) => x.equipe && (!a.projet || x.nom === a.projet))) {
  if (git(p.chemin, "rev-parse", "--is-inside-work-tree") !== "true") continue;
  const log = git(p.chemin, "log", `--since=${jours}.days`, "--date=short", "--pretty=format:%ad %h %s") ?? "";
  const commits = log ? log.split("\n") : [];
  const modifies = (git(p.chemin, "status", "--porcelain") ?? "").split("\n").filter(Boolean);
  const attente = enAttente(p.chemin);
  if (!commits.length && !modifies.length) { resultats.push({ projet: p.nom, actif: false }); continue; }
  const texte = [
    `${commits.length} commit${commits.length > 1 ? "s" : ""} en ${jours} jours${modifies.length ? `, ${modifies.length} fichier${modifies.length > 1 ? "s" : ""} modifié${modifies.length > 1 ? "s" : ""} non commité${modifies.length > 1 ? "s" : ""}` : ""}.`,
    "",
    ...commits.slice(0, MAX_COMMITS).map((c) => `- ${c}`),
    ...(commits.length > MAX_COMMITS ? [`- … et ${commits.length - MAX_COMMITS} autres`] : []),
    ...(modifies.length ? ["", "Non commité : " + modifies.slice(0, 12).map((l) => `\`${l.slice(3)}\``).join(", ") + (modifies.length > 12 ? ", …" : "")] : []),
    ...(attente.length ? ["", `Encore en attente ici : ${attente.join(" ; ")}.`] : []),
    "",
    "Lis ce journal pour reprendre le fil, dis-moi en deux lignes où en est le projet, puis déplace l'entrée sous « Fait ».",
  ].join("\n");
  const r = deposer(p.chemin, { titre: `Journal de la semaine (${semaine})`, texte, source: "journal hebdomadaire (Maillon)" }, { dryRun });
  resultats.push({ projet: p.nom, actif: true, commits: commits.length, nonCommites: modifies.length, enAttente: attente.length, depot: r.ajoute ? r.fichier : null });
}

const actifs = resultats.filter((r) => r.actif);
if (a.json) {
  console.log(JSON.stringify({ projets: resultats.length, actifs: actifs.length, resultats, essai: dryRun }, null, 2));
} else {
  for (const r of resultats) console.log(r.actif ? `++  ${r.projet}  ${r.commits} commit(s), ${r.nonCommites} non commité(s)${r.depot ? "" : " (déjà déposé)"}` : `..  ${r.projet}  rien cette semaine`);
  if (!resultats.length) console.log("Aucun projet équipé et versionné sur le Bureau.");
  if (dryRun) console.log("\n[dry-run] Rien n'a été déposé.");
}
