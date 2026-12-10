// scripts/lib/vault.mjs — Le dossier d'un projet dans le vault Obsidian d'Hugo (P.vault).
//
// La passation entre sessions passe par là : après un /clear, la session lit `02 - État & Roadmap`
// plutôt que de relire l'historique. Ce module retrouve le dossier d'un projet (les noms du vault ne
// suivent pas toujours ceux du Bureau : « Guéthary Surfboards » pour Guethary-Surfboards) et crée les
// notes qui manquent, au format de `_Charte des notes.md`. Jamais d'écrasement.

import { existsSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { P } from "./paths.mjs";

const cle = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

/** { chemin, existe } du dossier du projet dans le vault, ou null si le vault est introuvable. */
export function dossierVault(nomProjet) {
  if (!existsSync(P.vault)) return null;
  const trouve = readdirSync(P.vault, { withFileTypes: true })
    .find((e) => e.isDirectory() && !e.name.startsWith(".") && cle(e.name) === cle(nomProjet));
  return trouve ? { chemin: join(P.vault, trouve.name), existe: true } : { chemin: join(P.vault, nomProjet), existe: false };
}

const tete = (projet, type, statut, titre, enBref, tags) => `---
projet: ${projet}
type: ${type}
statut: ${statut}
maj: ${new Date().toISOString().slice(0, 10)}
tags:
  - ${cle(projet) || "projet"}
${tags.map((t) => `  - ${t}`).join("\n")}
---

# ${titre}

> [!info] En bref
> ${enBref}
`;

/** Les cinq notes de départ, au format de la charte. `chemin` = dossier du code. */
function notes(projet, chemin) {
  return {
    "00 - Index.md": `${tete(projet, "index", "actif", `🗂️ ${projet} — Index`, `Sommaire du projet. Dossier : \`${chemin}\`.`, ["index"])}
## À lire après un /clear (dans cet ordre)
1. [[02 - État & Roadmap]] : la passation, où on en est et la prochaine tâche.
2. [[01 - Architecture]] : la stack et l'organisation du code.
3. [[04 - Build, run & pièges]] : commandes et pièges.

## Le reste
- [[10 - Journal des sessions]] : 5 lignes max par étape franchie.
- Décisions : \`docs/adr/\` dans le dépôt (pas recopiées ici).
`,
    "01 - Architecture.md": `${tete(projet, "architecture", "en-cours", "🏗️ Architecture", "La stack, les dossiers qui comptent, les choix qui tiennent le reste.", ["architecture"])}
> [!todo] À remplir
> À écrire dès que la stack est choisie : courte, mise à jour quand l'architecture change.

Retour : [[00 - Index]]
`,
    "02 - État & Roadmap.md": `${tete(projet, "etat", "en-cours", "📊 État & Roadmap", "La passation : c'est cette note qu'on lit après un /clear, pas l'historique de conversation.", ["roadmap"])}
## État au ${new Date().toISOString().slice(0, 10)}
- Note créée par BONDS ; rien n'est encore fait.

## Prochaine tâche
- …

## Règle de passation
Fin de gros chantier : dire « c'est fini » + la prochaine tâche, mettre à jour cette note, 5 lignes dans [[10 - Journal des sessions]], puis Hugo fait /clear.

Retour : [[00 - Index]]
`,
    "04 - Build, run & pièges.md": `${tete(projet, "guide", "actif", "🛠️ Build, run & pièges", "Comment lancer, tester, déployer, et ce qui a déjà mordu.", ["build"])}
## Commandes
- …

## Pièges
> [!warning] À compléter à chaque piège rencontré, en une ligne.

Retour : [[00 - Index]]
`,
    "10 - Journal des sessions.md": `${tete(projet, "note", "actif", "📓 Journal des sessions", "5 lignes max par étape franchie, la plus récente en bas.", ["journal"])}
Retour : [[00 - Index]]
`,
  };
}

// Chaque note de départ a un rôle ; les vaults plus anciens le tiennent sous un autre nom
// (« 03 - État actuel & Roadmap », « 12 - Journal des sessions », « 06 - Pièges & leçons »).
const ROLES = {
  "00 - Index.md": /index/i,
  "01 - Architecture.md": /architecture/i,
  "02 - État & Roadmap.md": /roadmap/i,
  "04 - Build, run & pièges.md": /build|pi[eè]ges/i,
  "10 - Journal des sessions.md": /journal/i,
};

/** Notes existantes du dossier, par rôle : { "02 - État & Roadmap.md": "03 - État actuel & Roadmap.md", … }. */
export function notesParRole(chemin) {
  const fichiers = existsSync(chemin) ? readdirSync(chemin).filter((f) => f.endsWith(".md")) : [];
  return Object.fromEntries(Object.entries(ROLES).map(([role, re]) => [role, fichiers.find((f) => re.test(f.replace(/^\d+\w?\s*-\s*/, ""))) ?? null]));
}

/**
 * Crée le dossier du projet dans le vault et les notes dont le rôle manque. Renvoie
 * { chemin, crees, vaultAbsent }. N'écrit rien en `dryRun` ; ne touche jamais à une note existante.
 */
export function preparerVault(nomProjet, cheminCode, { dryRun = false } = {}) {
  const d = dossierVault(nomProjet);
  if (!d) return { chemin: null, crees: [], vaultAbsent: true };
  const deja = notesParRole(d.chemin);
  const manquantes = Object.entries(notes(nomProjet, cheminCode)).filter(([f]) => !deja[f]);
  if (!dryRun && manquantes.length) {
    mkdirSync(d.chemin, { recursive: true });
    for (const [f, texte] of manquantes) writeFileSync(join(d.chemin, f), texte, { flag: "wx" });
  }
  return { chemin: d.chemin, crees: manquantes.map(([f]) => f), vaultAbsent: false };
}
