#!/usr/bin/env node
// scripts/inventaire.mjs — Écrit dans un projet équipé un inventaire lisible de ce que BONDS y a ajouté.
//
// Un projet équipé reçoit des dizaines de dossiers dans .claude/ : sans explication, c'est opaque.
// Ce script croise le `bonds-lock.json` du projet et le `bonds.manifest.json` de BONDS, puis écrit
// `docs/ARSENAL-BONDS.md` : chaque skill, agent et serveur MCP avec son résumé en français, groupé
// par rôle, plus la provenance et la façon de s'en servir. Entièrement déterministe, aucun appel IA.
//
// Usage : node scripts/inventaire.mjs <projet> [--sortie=<chemin relatif>] [--dry-run] [--help]

import { existsSync, statSync } from "node:fs";
import { join, resolve, basename, dirname } from "node:path";
import { pathToFileURL } from "node:url";
import { P } from "./lib/paths.mjs";
import { readJson, writeText, isFile } from "./lib/fs.mjs";
import { log, parseArgs } from "./lib/log.mjs";

const SORTIE_DEFAUT = "docs/ARSENAL-BONDS.md";
const posix = (p) => p.split("\\").join("/");

// ── Familles : un asset est rangé dans la première famille dont un motif correspond ──────────
// L'ordre compte : les motifs les plus spécifiques d'abord.
const FAMILLES = [
  {
    titre: "Direction artistique et design",
    intro: "À lire **avant** d'écrire un composant. La direction se décide une fois, s'écrit dans `DESIGN.md`, puis contraint tout le reste.",
    motifs: [/^taste-/, /^creative-direction$/, /^frontend-design$/, /^sheleg-design$/, /^luxury-design-system$/, /^ui-ux-pro-max$/, /^react-design-craft$/, /^design-skill-/, /^awwwards-redesign$/, /^immersive-landing-page$/, /^creative-director$/, /^design-craft-expert$/],
  },
  {
    titre: "Anti-IA : le visuel",
    intro: "Les défauts qui font dire « c'est généré ». `signaux-vibecodes` est la référence : 30 signaux numérotés, huit bloquants. `/bonds audit` les vérifie automatiquement.",
    motifs: [/^signaux-vibecodes$/, /^impeccable$/, /^ui-slop-audit$/, /^anti-ui-slop$/],
  },
  {
    titre: "Anti-IA : le texte",
    intro: "Tout texte visible passe par là avant livraison : tics d'écriture, tournures d'assistant, remplissage.",
    motifs: [/humanizer/, /^no-ai-slop$/, /^sepia$/, /^avoid-ai-writing$/, /^zero-slop$/, /^clear-writing$/, /^copywriting$/, /^ux-writing$/],
  },
  {
    titre: "Animation et mouvement",
    intro: "Le vocabulaire d'animation et son exécution. Une animation doit clarifier, jamais décorer ; `prefers-reduced-motion` est non négociable.",
    motifs: [/^emil-/, /^gsap-/, /^motion-/, /^interaction-lab$/, /^scroll-/, /^interaction-designer$/],
  },
  {
    titre: "SEO, performance et web moderne",
    intro: "Être trouvé et rester rapide. Les images sont presque toujours le premier levier de performance.",
    motifs: [/^seo-/, /^ai-seo$/, /^web-performance$/, /^visual-performance-optimizer$/, /^modern-web-guidance$/],
  },
  {
    titre: "Images, 3D et média",
    intro: "Réservé aux moments forts. Une scène 3D ou un effet lourd doit avoir un repli mobile.",
    motifs: [/^img2threejs$/, /^threejs-/, /^webgl-/, /^image-transformation-lab$/],
  },
  {
    titre: "Méthode de travail",
    intro: "Comment mener une tâche : cadrer, planifier, vérifier avant de dire que c'est fini.",
    motifs: [/^writing-plans$/, /^executing-plans$/, /^brainstorming$/, /^grill-me$/, /^systematic-debugging$/, /^test-driven-development$/, /^verification-before-completion$/, /^token-economy$/, /^ecc-coding-standards$/],
  },
  {
    titre: "Code, données et sécurité",
    intro: "Patrons de code côté interface et côté serveur, revue de sécurité, base de données.",
    motifs: [/^ecc-/, /^supabase/, /^backend-expert$/, /^api-expert$/, /^database-expert$/, /^security-expert$/, /^code-reviewer$/],
  },
  {
    titre: "Vérification et navigateur",
    intro: "La preuve : captures réelles, mesures réelles. Pas de « ça devrait marcher ».",
    motifs: [/^playwright/, /^browser/, /^visual-qa$/, /^qa-test-expert$/],
  },
];
const AUTRES = { titre: "Autres", intro: "Assets qui ne rentrent dans aucune famille ci-dessus.", motifs: [] };

const familleDe = (nom) => FAMILLES.find((f) => f.motifs.some((re) => re.test(nom))) ?? AUTRES;

/** Source lisible : « dépôt owner/repo », « hérité de Second », « écrit pour BONDS ». */
function provenance(source) {
  if (!source) return "origine non renseignée";
  const s = String(source);
  const gh = /github\.com\/([\w.-]+\/[\w.-]+)/.exec(s);
  if (gh) return gh[1];
  if (s.startsWith("second:")) return "hérité du hub de Second";
  if (s === "local") return "écrit pour BONDS";
  return s.length > 60 ? s.slice(0, 57) + "…" : s;
}

function construire(proj, lock, parId) {
  const assets = Object.entries(lock.assets ?? {}).map(([id, e]) => {
    const m = parId.get(id) ?? {};
    const nom = id.includes(":") ? id.slice(id.indexOf(":") + 1) : id;
    return {
      id, nom, type: e.type ?? m.type ?? "skill", cible: e.cible ?? "",
      resume: (m.resume_fr || m.description || "").replace(/\s+/g, " ").trim(),
      source: provenance(m.source ?? e.source), statut: m.statut ?? "non-testé", licence: m.licence ?? null,
    };
  });

  const skills = assets.filter((a) => a.type === "skill" || a.type === "cli");
  const agents = assets.filter((a) => a.type === "agent");
  const mcp = assets.filter((a) => a.type === "mcp");
  const design = assets.filter((a) => a.type === "design-md");

  const L = [];
  const date = (lock.misAJourLe ?? lock.equipeLe ?? "").slice(0, 10);
  L.push(`# Ce que BONDS a ajouté à ce projet`);
  L.push("");
  L.push(`> Inventaire **généré** le ${date || "(date inconnue)"} par \`scripts/inventaire.mjs\` de BONDS.`);
  L.push(`> Ne pas l'éditer à la main : il est réécrit à chaque \`/bonds update\`.`);
  L.push(`> Loadout : **${lock.loadout ?? "?"}** · ${assets.length} éléments · source : \`${posix(lock.bondsHome ?? "")}\``);
  L.push("");
  L.push("## En deux phrases");
  L.push("");
  L.push("BONDS est une bibliothèque personnelle d'outils pour Claude Code. Équiper un projet, c'est y copier");
  L.push("une sélection de **skills** (modes d'emploi que la session suit), d'**agents** (experts à qui déléguer)");
  L.push("et de **serveurs MCP** (outils externes : navigateur, docs, git), plus un `CLAUDE.md` qui fixe les règles.");
  L.push("Rien ici n'est obligatoire : c'est un réservoir dans lequel la session pioche selon la tâche.");
  L.push("");
  L.push("## Comment s'en servir");
  L.push("");
  L.push("- **Les skills** se déclenchent seuls quand la tâche correspond à leur description, ou se demandent par leur nom.");
  L.push("- **Les agents** se délèguent explicitement (« fais relire ça par `visual-qa` »).");
  L.push("- **Les serveurs MCP** ne sont chargés qu'au **démarrage d'une session** : après un équipement, relancer ou `/clear`.");
  L.push("- `/bonds audit` lance la checklist « pas l'air fait par une IA » ; un constat bloquant n'est pas négociable.");
  L.push("- `/bonds update` réapplique les évolutions de BONDS ; `/skill-doctor` montre les skills jamais utilisés.");
  L.push("");

  const bloc = (titre, liste, colonne) => {
    if (!liste.length) return;
    L.push(`## ${titre} (${liste.length})`);
    L.push("");
    for (const f of [...FAMILLES, AUTRES]) {
      const items = liste.filter((a) => familleDe(a.nom) === f).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
      if (!items.length) continue;
      L.push(`### ${f.titre}`);
      L.push("");
      if (f.intro) { L.push(f.intro); L.push(""); }
      L.push(`| ${colonne} | À quoi ça sert | Provenance |`);
      L.push("|---|---|---|");
      for (const a of items) {
        const resume = a.resume ? a.resume.slice(0, 230) : "_résumé absent du manifeste_";
        L.push(`| \`${a.nom}\` | ${resume.replace(/\|/g, "/")} | ${a.source} |`);
      }
      L.push("");
    }
  };

  bloc("Skills", skills, "Skill");
  bloc("Agents", agents, "Agent");

  if (mcp.length) {
    L.push(`## Serveurs MCP (${mcp.length})`);
    L.push("");
    L.push("Outils externes branchés sur la session, déclarés dans `.mcp.json`. **Chargés au démarrage de session seulement.**");
    L.push("");
    L.push("| Serveur | À quoi ça sert | Provenance |");
    L.push("|---|---|---|");
    for (const a of mcp.sort((x, y) => x.nom.localeCompare(y.nom, "fr"))) {
      L.push(`| \`${a.nom}\` | ${(a.resume || "_résumé absent_").slice(0, 230).replace(/\|/g, "/")} | ${a.source} |`);
    }
    L.push("");
  }

  if (design.length) {
    L.push(`## Références de design (${design.length})`);
    L.push("");
    L.push("Fichiers `DESIGN.md` de marques connues, copiés dans `.claude/design-md/`. Ce sont des **graines** :");
    L.push("on en lit une proche du ton visé, on l'adapte, on **ne la copie jamais telle quelle**.");
    L.push("");
    L.push(design.map((a) => `\`${a.nom}\``).sort().join(" · "));
    L.push("");
  }

  const derog = lock.derogations ?? [];
  if (derog.length) {
    L.push("## Dérogations");
    L.push("");
    L.push("Écarts assumés à la règle, consignés dans `bonds-lock.json`.");
    L.push("");
    for (const d of derog) L.push(`- **${d.critere ?? "?"}** : ${d.raison ?? ""} (${d.par ?? "?"}, ${(d.le ?? "").slice(0, 10)})`);
    L.push("");
  }

  L.push("## Où est quoi");
  L.push("");
  L.push("| Chemin | Contenu |");
  L.push("|---|---|");
  L.push("| `.claude/skills/` | Les skills, un dossier par skill, chacun avec son `SKILL.md` |");
  L.push("| `.claude/agents/` | Les agents, un fichier Markdown par agent |");
  L.push("| `.claude/design-md/` | Les références de design |");
  L.push("| `.mcp.json` | Les serveurs MCP du projet (sauvegarde dans `.mcp.json.bak`) |");
  L.push("| `CLAUDE.md` | Les règles du projet ; le bloc entre les balises `bonds:` est régénéré par BONDS |");
  L.push("| `bonds-lock.json` | Ce qui a été installé : source, empreinte, date. Permet `/bonds update` |");
  L.push("");
  return L.join("\n") + "\n";
}

function aide() {
  console.log(`Usage : node scripts/inventaire.mjs <projet> [options]

Écrit dans un projet équipé un inventaire lisible de ce que BONDS y a ajouté : chaque skill, agent et
serveur MCP avec son résumé en français, groupé par rôle. Croise le bonds-lock.json du projet et le
bonds.manifest.json de BONDS. Déterministe, aucun appel IA.

Options :
  --sortie=<chemin>   Chemin relatif au projet (défaut : ${SORTIE_DEFAUT})
  --dry-run           Affiche un aperçu sans écrire
  --help              Cette aide`);
}

function main() {
  const args = parseArgs();
  if (args.help) { aide(); return 0; }
  if (!args._[0]) { aide(); throw new Error("Chemin du projet manquant."); }
  const proj = resolve(args._[0]);
  if (!existsSync(proj) || !statSync(proj).isDirectory()) throw new Error(`Dossier introuvable : ${proj}`);

  const lockFile = join(proj, "bonds-lock.json");
  if (!isFile(lockFile)) throw new Error(`Pas de bonds-lock.json dans ${posix(proj)} : ce projet n'est pas équipé (lancez /bonds equip).`);
  if (!isFile(P.manifest)) throw new Error(`Manifeste introuvable : ${P.manifest}. Lancez « npm run manifest » dans BONDS.`);

  const lock = readJson(lockFile);
  const manifeste = readJson(P.manifest);
  const parId = new Map((manifeste.assets ?? []).map((a) => [a.id, a]));
  const texte = construire(proj, lock, parId);

  const rel = args.sortie ?? SORTIE_DEFAUT;
  const cible = resolve(proj, rel);
  if (!posix(cible).startsWith(posix(proj) + "/")) throw new Error(`Hors projet refusé : ${rel}`);

  if (args["dry-run"]) {
    console.log(texte.split("\n").slice(0, 40).join("\n"));
    log.ok(`[dry-run] ${texte.split("\n").length} lignes seraient écrites dans ${rel}`);
    return 0;
  }
  writeText(cible, texte);
  log.ok(`Inventaire écrit : ${basename(proj)}/${rel} (${texte.split("\n").length} lignes, ${Object.keys(lock.assets ?? {}).length} éléments)`);
  return 0;
}

const estScript = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (estScript) {
  try { process.exit(main()); } catch (e) { log.err(e.message); process.exit(1); }
}
