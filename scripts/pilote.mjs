#!/usr/bin/env node
// scripts/pilote.mjs — La file des missions choisies dans la galaxie, côté terminal.
//
// Lu par /bonds pilote : la session BONDS liste les missions, les montre à Hugo, et sur son accord
// prépare chaque projet (dossier, boîte aux lettres) puis ouvre une session avec le prompt rendu ici.
// Aussi utilisé par Maillon pour déposer une note dans la boîte aux lettres d'un projet.
//
// Écrit hors de BONDS (dossier de projet, .claude/a-faire.md) : --dry-run montre sans faire.

import { mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { P } from "./lib/paths.mjs";
import { parseArgs } from "./lib/log.mjs";
import { readText } from "./lib/fs.mjs";
import * as F from "./lib/pilote.mjs";
import { preparerVault } from "./lib/vault.mjs";

const a = parseArgs();
// parseArgs prend la valeur qui suit un drapeau : « --dry-run <id> » mangerait l'identifiant.
if (typeof a["dry-run"] === "string") { a._.push(a["dry-run"]); a["dry-run"] = true; }
const dryRun = !!a["dry-run"];
const [cmd, x] = a._;

const AIDE = `Usage : node scripts/pilote.mjs <commande> [arguments]

  list [--tout] [--json]          missions en attente (ou toutes)
  prompt <id>                     le prompt de départ de la session à ouvrir
  preparer <id> [--dry-run]       nouveau projet : crée le dossier sur le Bureau ; dans tous les cas,
                                  dépose la mission dans <projet>/.claude/a-faire.md
  marquer <id> <statut> [--session=<id>]   statut : ${F.STATUTS.join(", ")}
  deposer <projet> --titre=<t> (--texte=<t> | --fichier=<f>) [--source=<s>] [--dry-run]
                                  dépose une note dans la boîte aux lettres d'un projet du Bureau
                                  (<projet> = nom du dossier ou chemin absolu)

Les missions viennent de la galaxie (npm run interface) et vivent dans pilotage/demandes.json.`;

function cheminProjet(v) {
  if (!v) throw new Error("Projet manquant.");
  const c = /^[a-zA-Z]:[\\/]|^\//.test(v) ? v : join(P.desktop, v);
  if (!existsSync(c)) throw new Error(`Projet introuvable : ${c}`);
  return c;
}

function exiger(id) {
  const d = F.trouver(id);
  if (!d) throw new Error(`Mission inconnue : ${id ?? "(aucun identifiant)"}`);
  return d;
}

try {
  if (a.help || !cmd) { console.log(AIDE); process.exit(cmd ? 0 : 1); }

  if (cmd === "list") {
    const liste = a.tout ? F.lireFile() : F.enAttente();
    if (a.json) { console.log(JSON.stringify(liste, null, 2)); process.exit(0); }
    if (!liste.length) { console.log("Aucune mission en attente. Elles se choisissent dans la galaxie (npm run interface)."); process.exit(0); }
    for (const d of liste) {
      console.log(`${d.id}  [${d.statut}]  ${d.type === "nouveau" ? "NOUVEAU " : ""}${d.projet}`);
      console.log(`    ${d.intention.replace(/\s+/g, " ").slice(0, 160)}${d.intention.length > 160 ? "…" : ""}`);
    }
  } else if (cmd === "prompt") {
    process.stdout.write(F.prompt(exiger(x)));
  } else if (cmd === "preparer") {
    const d = exiger(x);
    if (d.type === "nouveau") {
      if (existsSync(d.chemin)) console.log(`Dossier déjà là : ${d.chemin}`);
      else {
        console.log(`${dryRun ? "[dry-run] " : ""}Crée ${d.chemin}`);
        if (!dryRun) mkdirSync(d.chemin, { recursive: true });
      }
    }
    if (dryRun && !existsSync(d.chemin)) {
      console.log(`[dry-run] Déposerait la mission dans ${join(d.chemin, F.BOITE)}`);
    } else {
      const r = F.deposer(d.chemin, { titre: d.type === "nouveau" ? "Lancement du projet" : "Mission", texte: d.intention, source: `galaxie BONDS, mission ${d.id}` }, { dryRun });
      console.log(`${dryRun ? "[dry-run] " : ""}${r.ajoute ? "Mission déposée" : "Mission déjà déposée"} : ${r.fichier}`);
    }
    // Le dossier du vault, pour que la session tienne sa passation dès le premier chantier.
    const v = preparerVault(d.projet, d.chemin, { dryRun });
    if (v.vaultAbsent) console.log("Vault Obsidian introuvable : passation sans vault.");
    else console.log(v.crees.length ? `${dryRun ? "[dry-run] " : ""}Vault ${v.chemin} : ${v.crees.join(", ")}` : `Vault déjà prêt : ${v.chemin}`);
    if (!dryRun) F.marquer(d.id, "preparee");
  } else if (cmd === "marquer") {
    const [, , statut] = a._;
    const d = F.marquer(exiger(x).id, statut, a.session ? { session: String(a.session) } : {});
    console.log(`${d.id} → ${d.statut}`);
  } else if (cmd === "deposer") {
    const chemin = cheminProjet(x);
    const texte = a.fichier ? readText(String(a.fichier)) : a.texte;
    if (!texte || texte === true) throw new Error("Texte manquant : --texte=<t> ou --fichier=<f>.");
    const r = F.deposer(chemin, { titre: String(a.titre ?? "Note"), texte: String(texte), source: String(a.source ?? "BONDS") }, { dryRun });
    console.log(`${dryRun ? "[dry-run] " : ""}${r.ajoute ? "Déposé" : "Déjà présent, rien à faire"} : ${r.fichier}`);
  } else {
    throw new Error(`Commande inconnue : ${cmd}\n\n${AIDE}`);
  }
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
