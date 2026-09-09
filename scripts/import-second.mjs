#!/usr/bin/env node
// Migration one-shot de Second vers BONDS : hub ~/.second (skills, catalogue MCP), dépôt Second
// (.claude/skills, .claude/agents, workers TypeScript) et les skills uniques de Poliguide / RankForge.
//
// - Lecture seule sur Second et sur les projets voisins.
// - `--dry-run` affiche le plan complet sans rien écrire ; sans option, l'import est réel.
// - Idempotent : une destination existante est ignorée (sauf `--force`, qui recopie par-dessus).
// - Ne supprime jamais rien. Les collisions de nom dans un même pack reçoivent un suffixe « -2 ».
// - Chaque asset copié reçoit son sidecar (`bonds.meta.json` pour un skill, `<id>.meta.json` pour un agent).

import { existsSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { P, SKILL_META, metaFor } from "./lib/paths.mjs";
import { parseFrontmatter, asList } from "./lib/frontmatter.mjs";
import { hashDir } from "./lib/hash.mjs";
import {
  walk, listDirs, listFiles, readJson, writeJson, readText, writeText, copyDir, copyFile, isDir, isFile,
} from "./lib/fs.mjs";
import { defaultMeta, assetId } from "./lib/manifest.mjs";
import { log, parseArgs } from "./lib/log.mjs";

// ---------------------------------------------------------------------------------------------------
// Arguments
// ---------------------------------------------------------------------------------------------------

const args = parseArgs();
if (args.help || args.h) {
  console.log(`Usage : node scripts/import-second.mjs [--dry-run] [--force] [--help]

Reprend dans BONDS le matériau de Second (lecture seule sur les sources) :
  A) ~/.second/skills/*                    -> core/skills/<nom> (liste retenue) ou annexe/skills/<pack>/<nom>
  B) Second/.claude/skills/*               -> creative-web -> core ; everything-claude-code -> annexe/ecc ;
                                              famille ruflo -> annexe/ruflo ; le reste -> annexe/second
  C) Poliguide token-economy, RankForge supabase* -> core/skills
  D) Second/.claude/agents/**              -> core/agents ou annexe/agents/<pack>
  E) workers.ts (10 workers)               -> core/agents ou annexe/agents/second
  F) ~/.second/mcp/servers.json            -> core/mcp/servers.json (sanitisé : secrets en \${VAR}, chemins en {{PROJECT_ROOT}})
  G) un sidecar de métadonnées par asset (source, licence, langue, statut, runtime, catégories, résumé FR)

Options :
  --dry-run   affiche le plan complet, n'écrit rien
  --force     recopie les destinations déjà présentes (jamais de suppression)
  --help      cette aide

Idempotent : sans --force, tout asset déjà présent est ignoré (son sidecar est ajouté s'il manque).`);
  process.exit(0);
}

const DRY = Boolean(args["dry-run"]);
const FORCE = Boolean(args.force);
const TODAY = new Date().toISOString().slice(0, 10);

// ---------------------------------------------------------------------------------------------------
// Tables de décision
// ---------------------------------------------------------------------------------------------------

const URL = {
  superpowers: "https://github.com/obra/superpowers",
  ecc: "https://github.com/affaan-m/ECC",
  hermes: "https://github.com/NousResearch/hermes-agent",
  uiUxProMax: "https://github.com/nextlevelbuilder/ui-ux-pro-max-skill",
  supabase: "https://github.com/supabase/agent-skills",
  ruflo: "https://github.com/ruvnet/ruflo",
};

/** Skills du hub qui entrent au core (à plat). */
const HUB_CORE = [
  "brainstorming", "writing-plans", "executing-plans", "systematic-debugging", "test-driven-development",
  "verification-before-completion", "ecc-coding-standards", "ecc-frontend-patterns", "ecc-backend-patterns",
  "ecc-security-review", "react-design-craft", "ui-ux-pro-max", "hermes-humanizer",
];

/** Skills du hub issus d'obra/superpowers (les six « méthode » du core en font partie). */
const SUPERPOWERS = new Set([
  "brainstorming", "writing-plans", "executing-plans", "systematic-debugging", "test-driven-development",
  "verification-before-completion", "dispatching-parallel-agents", "finishing-a-development-branch",
  "receiving-code-review", "requesting-code-review", "subagent-driven-development", "using-git-worktrees",
  "using-superpowers", "writing-skills",
]);

/** Skills du hub attendus « incompatible » (frontmatter `platforms` sans windows) — contrôle croisé. */
const INCOMPATIBLES_ATTENDUS = new Set([
  "hermes-audiocraft", "hermes-bioinformatics", "hermes-darwinian-evolver", "hermes-here-now",
  "hermes-hermes-s6-container-supervision", "hermes-lm-evaluation-harness", "hermes-memento-flashcards",
  "hermes-obliteratus", "hermes-openhands", "hermes-python-debugpy", "hermes-qmd", "hermes-research-paper-writing",
  "hermes-searxng-search", "hermes-vllm", "hermes-watchers", "hermes-web-pentest",
]);

/** Famille ruflo / claude-flow dans Second/.claude/skills. */
const RUFLO_PREFIXES = ["agentdb-", "v3-", "swarm-", "reasoningbank-", "github-"];
const RUFLO_NAMES = new Set([
  "sparc-methodology", "stream-chain", "hooks-automation", "pair-programming", "skill-builder", "browser",
  "verification-quality",
]);
const isRuflo = (n) => RUFLO_NAMES.has(n) || RUFLO_PREFIXES.some((p) => n.startsWith(p));

/** Agents de Second/.claude/agents (niveau racine) retenus au core. */
const AGENTS_CORE = new Set([
  "design-craft-expert", "creative-director", "motion-designer", "threejs-engineer", "frontend-architect",
  "visual-qa", "performance-engineer", "shader-artist", "interaction-designer",
]);

/** Workers de workers.ts : destination par identifiant. */
const WORKERS_CORE = ["qa-test-expert", "backend-expert", "api-expert", "database-expert", "security-expert"];
const WORKERS_ANNEXE = ["ui-ux-expert", "devops-expert", "performance-expert", "rust-tauri-expert", "retrospective-agent"];

/** Catégories (loadouts) des assets core. Un asset annexe n'a jamais de catégorie. */
const CAT_SKILL = {
  base: [
    "brainstorming", "writing-plans", "executing-plans", "systematic-debugging", "test-driven-development",
    "verification-before-completion", "ecc-coding-standards", "token-economy", "hermes-humanizer",
  ],
  "vitrine-premium": ["react-design-craft", "ui-ux-pro-max", "ecc-frontend-patterns"], // + tout creative-web
  "saas-webapp": [
    "react-design-craft", "ui-ux-pro-max", "ecc-frontend-patterns", "ecc-backend-patterns", "ecc-security-review",
    "supabase", "supabase-postgres-best-practices",
  ],
};
const CAT_AGENT = {
  base: ["qa-test-expert"],
  "vitrine-premium": [
    "design-craft-expert", "creative-director", "motion-designer", "threejs-engineer", "frontend-architect",
    "visual-qa", "performance-engineer", "shader-artist", "interaction-designer",
  ],
  "saas-webapp": ["design-craft-expert", "backend-expert", "api-expert", "database-expert", "security-expert", "code-reviewer"],
};

/** Résumés français des assets core (une phrase). Les scripts sont déterministes : pas d'IA ici. */
const RESUME_FR = {
  // Skills — méthode (superpowers)
  "skill:brainstorming": "Dialogue de cadrage avant tout développement : explore l'intention, les besoins et le design d'une fonctionnalité avant d'écrire du code.",
  "skill:writing-plans": "Rédige un plan d'implémentation détaillé, découpé en tâches vérifiables, à partir d'un design validé.",
  "skill:executing-plans": "Exécute un plan d'implémentation étape par étape, avec points de contrôle et revue entre chaque lot.",
  "skill:systematic-debugging": "Méthode de débogage systématique : reproduire, isoler, formuler une hypothèse et la vérifier avant de corriger.",
  "skill:test-driven-development": "Cycle rouge-vert-refactor strict : écrire le test qui échoue avant le code, puis nettoyer.",
  "skill:verification-before-completion": "Impose de prouver qu'un travail est terminé (tests, sortie réelle) avant de le déclarer fini.",
  // Skills — ECC
  "skill:ecc-coding-standards": "Standards de code universels TypeScript/JavaScript/React/Node : nommage, structure, gestion d'erreurs, bonnes pratiques.",
  "skill:ecc-frontend-patterns": "Patterns frontend React/Next.js : gestion d'état, performance, composition de composants et bonnes pratiques UI.",
  "skill:ecc-backend-patterns": "Patterns backend Node.js/Express/Next.js : architecture d'API, accès base de données et pratiques côté serveur.",
  "skill:ecc-security-review": "Checklist de revue sécurité pour l'authentification, les entrées utilisateur, les secrets, les endpoints et les paiements.",
  // Skills — design
  "skill:react-design-craft": "Composants React de qualité exposition : stance esthétique avant le code, tokens CSS, construction par couches, anti-templates.",
  "skill:ui-ux-pro-max": "Base de connaissances UI/UX (styles, palettes, pairings de polices, guidelines UX) pour orienter une interface web ou mobile.",
  "skill:hermes-humanizer": "Réécrit un texte pour supprimer les tics d'écriture IA et lui rendre une voix humaine et précise.",
  // Skills — creative-web
  "skill:awwwards-redesign": "Transforme une page existante en version nettement plus premium : hiérarchie, typographie, motion, layout, images et transitions.",
  "skill:creative-direction": "Pose une direction artistique avant le code : concept visuel, palette, typographies, style d'animation et signatures visuelles.",
  "skill:figma-to-premium-code": "Convertit une maquette Figma en code React/Tailwind premium avec design tokens, responsive et animations adaptées.",
  "skill:image-transformation-lab": "Effets avancés sur images : morphing, displacement maps, hover reveal, avant/après, carrousels immersifs et masques animés.",
  "skill:immersive-landing-page": "Construit une landing page niveau Awwwards : hero mémorable, sections cinématiques, animations au scroll, micro-interactions.",
  "skill:interaction-lab": "Interactions avancées : hover magnétique, curseur custom, menus animés, transitions de page, drag et carrousels inertiels.",
  "skill:luxury-design-system": "Design system haut de gamme : palette, typographies fortes, spacing cohérent, composants et états animés.",
  "skill:motion-audit": "Audite les animations d'un site : fluidité, durées, easing, cohérence, utilité, performance et prefers-reduced-motion.",
  "skill:scroll-cinema": "Site scroll-cinéma premium : une scène héros verrouillée image par image au scroll, avec clip rendu et narration.",
  "skill:scroll-storytelling": "Expérience scroll-telling premium avec GSAP ScrollTrigger et Lenis : parallaxe, timelines, textes et images synchronisés.",
  "skill:threejs-r3f-scene": "Scène 3D web avec Three.js / React Three Fiber / Drei : modèles GLTF, lumières, caméra animée, shaders simples, repli mobile.",
  "skill:visual-performance-optimizer": "Optimise LCP/CLS/INP, images, vidéos, textures, GLTF, shaders et bundle sans sacrifier la qualité visuelle.",
  "skill:webgl-hero": "Hero WebGL spectaculaire : particules, displacement, distorsion d'image, shaders et transitions premium.",
  // Skills — uniques promus
  "skill:token-economy": "Économie de tokens : plan mode, /compact, sous-agents, sortie plafonnée et maintien d'un CODEMAP du projet.",
  "skill:supabase": "Guide officiel Supabase : Database, Auth, Edge Functions, Realtime, Storage, SSR (supabase-js, @supabase/ssr), CLI et migrations.",
  "skill:supabase-postgres-best-practices": "Bonnes pratiques Postgres pour Supabase : index, requêtes, connexions, verrous, RLS, schéma et monitoring.",
  // Agents — créatifs (Second)
  "agent:design-craft-expert": "Ingénieur front et designer UI : composants React de qualité exposition, conçus et non assemblés, via la skill react-design-craft.",
  "agent:creative-director": "Directeur artistique web premium : direction visuelle, concepts, niveau Awwwards et cohérence esthétique du site.",
  "agent:motion-designer": "Expert animation web (GSAP, Framer Motion, ScrollTrigger, Lenis) : chorégraphie des transitions, micro-interactions et scroll.",
  "agent:threejs-engineer": "Expert 3D web (Three.js, React Three Fiber, Drei) : scènes, modèles GLTF, caméra, lumières, shaders et optimisation mobile.",
  "agent:frontend-architect": "Architecte frontend premium (Next.js, React, Tailwind) : structure, design system, composabilité, performance et maintenabilité.",
  "agent:visual-qa": "Contrôle qualité visuelle via Playwright : captures desktop/tablette/mobile, bugs visuels, cohérence design et revue d'animations.",
  "agent:performance-engineer": "Ingénieur performance web : Core Web Vitals, budget de bundle, images, fonts, rendu et fluidité des animations.",
  "agent:shader-artist": "Artiste shader / WebGL (GLSL) : displacement, noise, particules, transitions visuelles, effets fluides et optimisation GPU.",
  "agent:interaction-designer": "Designer d'interactions : curseur custom, hover, drag, navigation animée, carrousels, transitions de page et micro-feedbacks.",
  // Agents — ECC
  "agent:code-reviewer": "Relecteur de code expert (ECC) : qualité, sécurité et maintenabilité, à lancer systématiquement après chaque modification.",
  // Agents — workers Second
  "agent:qa-test-expert": "Expert QA / tests : stratégie de tests, couverture utile, tests unitaires, d'intégration et E2E, non-régression.",
  "agent:backend-expert": "Expert backend : architecture serveur, logique métier, robustesse, gestion des erreurs et performances côté serveur.",
  "agent:api-expert": "Expert API : contrats d'API, validation des entrées, codes d'erreur, versionnement, documentation et sécurité des endpoints.",
  "agent:database-expert": "Expert base de données : modélisation, migrations, index, requêtes performantes et intégrité des données.",
  "agent:security-expert": "Expert sécurité : authentification, autorisation, secrets, injections, OWASP et revue des surfaces d'attaque.",
};

/** Catalogue MCP : résumés FR, statuts forcés et notes. */
const MCP_RESUME_FR = {
  filesystem: "Accès fichiers (lecture/écriture) limité à la racine du projet équipé.",
  memory: "Graphe de connaissances persistant entre sessions (entités, relations, observations).",
  "sequential-thinking": "Raisonnement pas à pas structuré pour les problèmes complexes.",
  context7: "Documentation à jour des bibliothèques et frameworks, injectée à la demande.",
  playwright: "Pilotage d'un navigateur (navigation, captures, formulaires) pour tester et vérifier visuellement.",
  git: "Opérations git (status, diff, log, commit, branches) sur le dépôt du projet.",
  obsidian: "Lecture/écriture de notes dans le coffre Obsidian ({{OBSIDIAN_VAULT}}).",
  sqlite: "Requêtes SQL sur une base SQLite locale du projet ({{PROJECT_ROOT}}/data.db).",
  docker: "Gestion de conteneurs et d'images Docker depuis la session.",
  "taskmaster-ai": "Gestion de tâches pilotée par IA (nécessite une clé API Anthropic).",
  figma: "Lecture des maquettes Figma (nœuds, styles, tokens) pour les convertir en code.",
  ruflo: "Orchestration de swarms d'agents (claude-flow v3) : mémoire, hooks, coordination.",
  "n8n-mcp": "Catalogue et validation de workflows n8n (525+ nœuds), via Docker.",
  hermes: "Hermes Agent (Nous Research) en MCP : web, navigateur avec vision, image, TTS.",
  "chrome-devtools": "Chrome DevTools en MCP : audits Lighthouse, traces de performance, réseau, console et captures pour mesurer LCP/CLS/INP.",
};
const MCP_VERIFIES = new Set(["filesystem", "memory", "sequential-thinking", "context7", "playwright", "git", "docker"]);
const MCP_NON_TESTES = {
  hermes: "Nécessite l'installation locale de Hermes Agent (commande `hermes`, pas npx) ; jamais validé depuis BONDS.",
  "n8n-mcp": "Nécessite Docker Desktop démarré ; jamais validé depuis BONDS.",
  ruflo: "Paquet lourd et mouvant (ruflo@latest) ; connexion MCP instable observée sous Windows ; jamais validé depuis BONDS.",
  "taskmaster-ai": "Paquet instable (Cannot find module) et clé API Anthropic requise ; jamais validé depuis BONDS.",
};
const MCP_CATEGORIES = {
  context7: ["base"], "sequential-thinking": ["base"], memory: ["base"], git: ["base"],
  playwright: ["vitrine-premium", "saas-webapp"], "chrome-devtools": ["vitrine-premium", "saas-webapp"],
  figma: ["vitrine-premium"],
};
const CHROME_DEVTOOLS = {
  command: "npx",
  args: ["-y", "chrome-devtools-mcp@latest"],
  bonds: {
    statut: "vérifié",
    note: "Ajouté par BONDS (absent du hub Second). Audits Lighthouse et traces de performance sur le site en cours.",
    secret: [],
    categories: MCP_CATEGORIES["chrome-devtools"],
    resume_fr: MCP_RESUME_FR["chrome-devtools"],
  },
};

/** Projets voisins consultés pour le statut « vérifié » (un skill présent dans ≥ 2 projets a tourné pour de vrai). */
const VOISINS = ["AngeXdetailing", "Esthetique Nautique", "RankForge", "Poliguide", "Terouva"];
const VOISIN_REFERENCE = "Esthetique Nautique"; // les creative-web core déjà utilisés là-bas sont « vérifié »

// ---------------------------------------------------------------------------------------------------
// Contexte : usages dans les projets voisins
// ---------------------------------------------------------------------------------------------------

const usageSkills = new Map(); // nom -> nombre de projets voisins qui l'ont dans .claude/skills
const usageAgents = new Map(); // nom -> nombre de projets voisins qui l'ont dans .claude/agents
const refSkills = new Set();   // skills présents dans le projet de référence
const refAgents = new Set();
for (const v of VOISINS) {
  const base = join(P.desktop, v);
  for (const n of listDirs(join(base, ".claude", "skills"))) {
    usageSkills.set(n, (usageSkills.get(n) ?? 0) + 1);
    if (v === VOISIN_REFERENCE) refSkills.add(n);
  }
  for (const f of listFiles(join(base, ".claude", "agents"), ".md")) {
    const n = f.replace(/\.md$/i, "");
    usageAgents.set(n, (usageAgents.get(n) ?? 0) + 1);
    if (v === VOISIN_REFERENCE) refAgents.add(n);
  }
}

// ---------------------------------------------------------------------------------------------------
// Utilitaires
// ---------------------------------------------------------------------------------------------------

const rel = (p) => relative(P.root, p).split("\\").join("/");
const relDesktop = (p) => relative(P.desktop, p).split("\\").join("/");
const relHome = (p) => "~/" + relative(P.second.hub, p).split("\\").join("/").replace(/^/, ".second/");

const truncate = (s, n = 160) => {
  const t = String(s ?? "").replace(/\s+/g, " ").trim();
  return t.length <= n ? t : t.slice(0, n - 1).trimEnd() + "…";
};

/** fr si le corps est majoritairement français (heuristique de mots-outils), sinon en. */
function langueOf(body) {
  const fr = (body.match(/\b(le|la|les|des|pour|avec)\b/gi) ?? []).length;
  const en = (body.match(/\b(the|and|with|for)\b/gi) ?? []).length;
  return fr > en ? "fr" : "en";
}

/** Licence : frontmatter `license`, sinon première ligne d'un fichier LICENSE du dossier, sinon null. */
function licenceOf(fm, dir) {
  const v = fm.license ?? fm.licence;
  if (v) return truncate(typeof v === "object" ? JSON.stringify(v) : v, 80);
  if (!dir) return null;
  const lic = listFiles(dir).find((f) => /^LICEN[CS]E/i.test(f));
  if (!lic) return null;
  const first = readText(join(dir, lic)).split(/\r?\n/).find((l) => l.trim());
  return first ? truncate(first, 80) : null;
}

function runtimeOf(dir) {
  const files = walk(dir);
  if (files.some((f) => f.toLowerCase().endsWith(".py"))) return "python-stdlib";
  if (files.some((f) => /\.(mjs|cjs|js|ts)$/i.test(f))) return "node";
  return "markdown";
}

const uniq = (arr) => [...new Set(arr.filter(Boolean).map(String))];

function categoriesOf(table, name, tier, extra = []) {
  if (tier !== "core") return [];
  return uniq([...Object.keys(table).filter((c) => table[c].includes(name)), ...extra]);
}

/** Lit un SKILL.md (ou rien si absent : cas d'une collection sans SKILL.md racine). */
function readSkill(dir) {
  const f = join(dir, "SKILL.md");
  if (!isFile(f)) return { data: {}, body: "", absent: true };
  const { data, body } = parseFrontmatter(readText(f));
  return { data, body, absent: false };
}

/** Réservation des destinations : une collision dans le même dossier reçoit un suffixe -2, -3… */
const claimed = new Set();
function claim(dir, name, ext = "") {
  let final = name;
  for (let i = 2; claimed.has(join(dir, final + ext).toLowerCase()); i++) final = `${name}-${i}`;
  claimed.add(join(dir, final + ext).toLowerCase());
  return { final, dest: join(dir, final + ext), collision: final !== name };
}

function decideAction(dest, sidecar) {
  if (!existsSync(dest)) return "copier";
  if (FORCE) return "recopier";
  return existsSync(sidecar) ? "existe" : "sidecar";
}

// ---------------------------------------------------------------------------------------------------
// Plan
// ---------------------------------------------------------------------------------------------------

/** @type {Array<object>} */
const ops = [];
const compteurs = { collisions: 0, incompatibles: 0, identiques: 0, doublons: 0 };

/**
 * Planifie la copie d'un dossier de skill.
 * @param {object} o
 * @param {string} o.src dossier source
 * @param {"core"|"annexe"} o.tier
 * @param {string|null} o.pack pack annexe (hermes|superpowers|ecc|ruflo|second|autres)
 * @param {string} o.name nom souhaité
 * @param {string} o.source provenance (URL ou "second:<chemin>")
 * @param {string} o.sourceType github|npm|second|local
 * @param {string} o.famille étiquette d'origine (tag)
 * @param {string[]} [o.notes] notes supplémentaires
 * @param {boolean} [o.creativeWeb] skill creative-web (catégorie vitrine-premium + statut via projet de référence)
 */
function planSkill(o) {
  const dir = o.tier === "core" ? P.coreSkills : join(P.annexeSkills, o.pack);
  const { final, dest, collision } = claim(dir, o.name);
  const idName = o.tier === "core" ? final : `${o.pack}/${final}`;
  const id = assetId("skill", idName);
  const { data: fm, body, absent } = readSkill(o.src);
  const plateformes = asList(fm.platforms).map((s) => s.toLowerCase());
  const notes = [...(o.notes ?? [])];

  let statut = "non-testé";
  if (plateformes.length && !plateformes.includes("windows")) {
    statut = "incompatible";
    notes.push(`frontmatter platforms = [${plateformes.join(", ")}] : Windows exclu`);
  } else if ((usageSkills.get(o.name) ?? 0) >= 2) {
    statut = "vérifié";
    notes.push(`utilisé dans ${usageSkills.get(o.name)} projets voisins`);
  } else if (o.creativeWeb && o.tier === "core" && refSkills.has(o.name)) {
    statut = "vérifié";
    notes.push(`déjà utilisé par ${VOISIN_REFERENCE}`);
  }
  if (statut === "incompatible") compteurs.incompatibles++;
  if (statut === "incompatible" && o.tier === "core") log.warn(`${id} : core mais incompatible Windows — à arbitrer`);
  if (collision) { compteurs.collisions++; notes.push(`collision de nom dans ${rel(dir)} : renommé ${final}`); }
  if (absent) notes.push("collection sans SKILL.md racine (sous-skills dans les sous-dossiers)");

  const homepage = fm.metadata?.hermes?.homepage;
  if (homepage) notes.push(`origine amont : ${homepage}`);

  const coreResume = RESUME_FR[assetId("skill", o.name)];
  let resume_fr, note;
  if (o.tier === "core") {
    resume_fr = coreResume ?? "";
    if (!coreResume) { notes.push("résumé FR à rédiger"); log.warn(`${id} : pas de résumé FR dans la table du script`); }
    note = notes.join(" ; ");
  } else {
    resume_fr = truncate(fm.description, 160);
    note = ["résumé FR à rédiger", ...notes].join(" ; ");
  }

  const meta = defaultMeta({
    source: o.source,
    sourceType: o.sourceType,
    licence: licenceOf(fm, o.src),
    langue: absent ? "en" : langueOf(body),
    statut,
    runtime: runtimeOf(o.src),
    plateformes,
    tags: uniq([o.famille, ...asList(fm.tags), ...asList(fm.metadata?.hermes?.tags)]),
    categories: categoriesOf(CAT_SKILL, o.name, o.tier, o.creativeWeb ? ["vitrine-premium"] : []),
    resume_fr,
    importe_le: TODAY,
    derniere_verif: statut === "vérifié" ? TODAY : null,
    note,
  });

  const sidecar = join(dest, SKILL_META);
  ops.push({ type: "skill", id, name: final, tier: o.tier, pack: o.pack, src: o.src, dest, sidecar, meta, action: decideAction(dest, sidecar), raison: collision ? "collision → " + final : "" });
}

/** Trace une décision d'ignorer (doublon, identique) sans copie. */
function planSkip(type, name, src, raison) {
  ops.push({ type, id: assetId(type, name), name, src, dest: null, action: "ignorer", raison });
}

/**
 * Planifie la copie d'un agent (.md) ou l'écriture d'un worker (contenu en mémoire).
 * @param {object} o { src?|content, tier, pack, name, source, sourceType, famille, notes?, licence? }
 */
function planAgent(o) {
  const dir = o.tier === "core" ? P.coreAgents : join(P.annexeAgents, o.pack);
  const { final, dest, collision } = claim(dir, o.name, ".md");
  const idName = o.tier === "core" ? final : `${o.pack}/${final}`;
  const id = assetId("agent", idName);
  const text = o.content ?? readText(o.src);
  const { data: fm, body } = parseFrontmatter(text);
  const notes = [...(o.notes ?? [])];

  let statut = "non-testé";
  if ((usageAgents.get(o.name) ?? 0) >= 2) {
    statut = "vérifié";
    notes.push(`utilisé dans ${usageAgents.get(o.name)} projets voisins`);
  } else if (o.tier === "core" && refAgents.has(o.name)) {
    statut = "vérifié";
    notes.push(`déjà utilisé par ${VOISIN_REFERENCE}`);
  }
  if (collision) { compteurs.collisions++; notes.push(`collision de nom dans ${rel(dir)} : renommé ${final}`); }

  const coreResume = RESUME_FR[assetId("agent", o.name)];
  let resume_fr, note;
  if (o.tier === "core") {
    resume_fr = coreResume ?? "";
    if (!coreResume) { notes.push("résumé FR à rédiger"); log.warn(`${id} : pas de résumé FR dans la table du script`); }
    note = notes.join(" ; ");
  } else {
    resume_fr = truncate(fm.description, 160);
    note = ["résumé FR à rédiger", ...notes].join(" ; ");
  }

  const meta = defaultMeta({
    source: o.source,
    sourceType: o.sourceType,
    licence: licenceOf(fm, null),
    langue: langueOf(body),
    statut,
    runtime: "markdown",
    plateformes: asList(fm.platforms).map((s) => s.toLowerCase()),
    tags: uniq([o.famille, ...asList(fm.tags)]),
    categories: categoriesOf(CAT_AGENT, o.name, o.tier),
    resume_fr,
    importe_le: TODAY,
    derniere_verif: statut === "vérifié" ? TODAY : null,
    note,
  });

  const sidecar = metaFor(dest);
  ops.push({ type: "agent", id, name: final, tier: o.tier, pack: o.pack, src: o.src ?? null, content: o.content ?? null, dest, sidecar, meta, action: decideAction(dest, sidecar), raison: collision ? "collision → " + final : "" });
}

// --- A) Hub ~/.second/skills ------------------------------------------------------------------------

function planHubSkills() {
  const hub = P.second.hubSkills;
  if (!isDir(hub)) throw new Error(`Hub Second introuvable : ${hub}`);
  const names = listDirs(hub);
  log.info(`A) hub ~/.second/skills : ${names.length} skills`);
  const incompatTrouves = new Set();
  for (const name of names) {
    const src = join(hub, name);
    const { data: fm } = readSkill(src);
    const plat = asList(fm.platforms).map((s) => s.toLowerCase());
    if (plat.length && !plat.includes("windows")) incompatTrouves.add(name);

    let pack, source, sourceType, famille;
    if (name.startsWith("hermes-")) { pack = "hermes"; source = URL.hermes; sourceType = "github"; famille = "hermes"; }
    else if (name.startsWith("ecc-")) { pack = "ecc"; source = URL.ecc; sourceType = "github"; famille = "ecc"; }
    else if (SUPERPOWERS.has(name)) { pack = "superpowers"; source = URL.superpowers; sourceType = "github"; famille = "superpowers"; }
    else if (name === "ui-ux-pro-max") { pack = "autres"; source = URL.uiUxProMax; sourceType = "github"; famille = "ui-ux-pro-max"; }
    else { pack = "autres"; source = `second:${relHome(src)}`; sourceType = "second"; famille = "second"; }

    const tier = HUB_CORE.includes(name) ? "core" : "annexe";
    planSkill({ src, tier, pack: tier === "core" ? null : pack, name, source, sourceType, famille, notes: [`repris de ${relHome(src)}`] });
  }
  for (const n of INCOMPATIBLES_ATTENDUS) if (!incompatTrouves.has(n)) log.warn(`attendu incompatible mais Windows déclaré : ${n}`);
  for (const n of incompatTrouves) if (!INCOMPATIBLES_ATTENDUS.has(n)) log.warn(`incompatible non prévu dans la liste : ${n}`);
}

// --- B) Second/.claude/skills -----------------------------------------------------------------------

function planRepoSkills() {
  const repo = P.second.repoSkills;
  if (!isDir(repo)) throw new Error(`Skills du dépôt Second introuvables : ${repo}`);
  const hub = P.second.hubSkills;

  // creative-web -> core (sauf react-design-craft, doublon du hub)
  const cw = join(repo, "creative-web");
  const cwNames = listDirs(cw);
  log.info(`B) Second/.claude/skills/creative-web : ${cwNames.length} skills`);
  for (const name of cwNames) {
    const src = join(cw, name);
    if (name === "react-design-craft") {
      const identique = isDir(join(hub, name)) && hashDir(src) === hashDir(join(hub, name));
      compteurs.doublons++;
      planSkip("skill", name, src, `doublon du hub (${identique ? "identique" : "contenu différent"}) : ignoré, le hub fait foi`);
      continue;
    }
    planSkill({ src, tier: "core", pack: null, name, source: `second:${relDesktop(src)}`, sourceType: "second", famille: "creative-web", creativeWeb: true });
  }

  // everything-claude-code -> annexe/skills/ecc
  const ecc = join(repo, "everything-claude-code");
  const eccNames = listDirs(ecc);
  log.info(`B) Second/.claude/skills/everything-claude-code : ${eccNames.length} skills`);
  for (const name of eccNames) {
    planSkill({ src: join(ecc, name), tier: "annexe", pack: "ecc", name, source: URL.ecc, sourceType: "github", famille: "ecc" });
  }

  // le reste : doublons du hub (comparés), famille ruflo, ou second
  const others = listDirs(repo).filter((n) => !["creative-web", "everything-claude-code"].includes(n));
  log.info(`B) Second/.claude/skills (autres dossiers racine) : ${others.length} skills`);
  for (const name of others) {
    const src = join(repo, name);
    if (isDir(join(hub, name))) {
      if (hashDir(src) === hashDir(join(hub, name))) {
        compteurs.identiques++;
        planSkip("skill", name, src, "identique au hub (hashDir) : ignoré");
        continue;
      }
      planSkill({ src, tier: "annexe", pack: "second", name, source: `second:${relDesktop(src)}`, sourceType: "second", famille: "second", notes: ["variante du dépôt Second, différente du hub (hashDir)"] });
      continue;
    }
    if (isRuflo(name)) {
      planSkill({ src, tier: "annexe", pack: "ruflo", name, source: URL.ruflo, sourceType: "github", famille: "ruflo" });
    } else {
      planSkill({ src, tier: "annexe", pack: "second", name, source: `second:${relDesktop(src)}`, sourceType: "second", famille: "second" });
    }
  }
}

// --- C) Skills uniques à promouvoir ----------------------------------------------------------------

function planUniqueSkills() {
  log.info("C) skills uniques : Poliguide/token-economy, RankForge/supabase*");
  const te = join(P.desktop, "Poliguide", ".claude", "skills", "token-economy");
  if (isDir(te)) {
    planSkill({ src: te, tier: "core", pack: null, name: "token-economy", source: `local:${relDesktop(te)}`, sourceType: "local", famille: "poliguide" });
  } else log.warn(`introuvable : ${te}`);

  const rf = join(P.desktop, "RankForge");
  const lock = readJson(join(rf, "skills-lock.json"), { skills: {} });
  for (const name of ["supabase", "supabase-postgres-best-practices"]) {
    const src = join(rf, ".agents", "skills", name);
    if (!isDir(src)) { log.warn(`introuvable : ${src}`); continue; }
    const l = lock.skills?.[name];
    const notes = [];
    let source = URL.supabase, sourceType = "github";
    if (l) {
      if (l.source) source = /^https?:/.test(l.source) ? l.source : `https://github.com/${l.source}`;
      sourceType = l.sourceType ?? sourceType;
      if (l.skillPath) notes.push(`skillPath amont : ${l.skillPath}`);
      if (l.computedHash) notes.push(`hash skills-lock RankForge : ${l.computedHash}`);
    } else notes.push("absent de RankForge/skills-lock.json");
    planSkill({ src, tier: "core", pack: null, name, source, sourceType, famille: "supabase", notes });
  }
}

// --- E) Workers depuis workers.ts (planifiés avant D pour absorber les doublons) --------------------

async function loadWorkers() {
  const ts = P.second.workersTs;
  if (isFile(ts)) {
    try {
      const m = await import(pathToFileURL(ts).href);
      if (Array.isArray(m.WORKERS) && m.WORKERS.length) return { workers: m.WORKERS, via: "import TypeScript natif" };
      throw new Error("export WORKERS absent ou vide");
    } catch (e) {
      log.warn(`import de workers.ts impossible (${e.message}) : repli sur l'extraction regex`);
    }
    try {
      const txt = readText(ts);
      const workers = [];
      const re = /id:\s*"([^"]+)"[\s\S]*?agent\(\s*"[^"]+",\s*"((?:[^"\\]|\\.)*)",\s*`([\s\S]*?)`\s*\)/g;
      let m;
      while ((m = re.exec(txt))) {
        const [, id, descRaw, bodyRaw] = m;
        const description = JSON.parse(`"${descRaw}"`);
        const body = bodyRaw.replace(/\\`/g, "`").replace(/\\\$\{/g, "${");
        workers.push({ id, description, content: `---\nname: ${id}\ndescription: ${JSON.stringify(description)}\n---\n\n${body.trim()}\n` });
      }
      if (workers.length) return { workers, via: "extraction regex" };
      throw new Error("aucun worker extrait");
    } catch (e) {
      log.warn(`extraction regex impossible (${e.message}) : repli sur AngeXdetailing/.claude/agents`);
    }
  } else log.warn(`workers.ts introuvable : ${ts} — repli sur AngeXdetailing/.claude/agents`);

  const dir = join(P.desktop, "AngeXdetailing", ".claude", "agents");
  const workers = [];
  for (const id of [...WORKERS_CORE, ...WORKERS_ANNEXE]) {
    const f = join(dir, `${id}.md`);
    if (isFile(f)) workers.push({ id, content: readText(f) });
  }
  return { workers, via: "fichiers provisionnés dans AngeXdetailing" };
}

const workerContents = new Map(); // id -> contenu normalisé (pour repérer les doublons de D)
const normText = (s) => s.replace(/\r\n/g, "\n").trim();

async function planWorkers() {
  const { workers, via } = await loadWorkers();
  log.info(`E) workers : ${workers.length} chargés (${via})`);
  for (const id of [...WORKERS_CORE, ...WORKERS_ANNEXE]) {
    const w = workers.find((x) => x.id === id);
    if (!w) { log.warn(`worker absent : ${id}`); continue; }
    workerContents.set(id, normText(w.content));
    const tier = WORKERS_CORE.includes(id) ? "core" : "annexe";
    planAgent({
      content: w.content, tier, pack: tier === "core" ? null : "second", name: id,
      source: `second:${relDesktop(P.second.workersTs)}#${id}`, sourceType: "second", famille: "second-workers",
      notes: [`worker Second (${via})`],
    });
  }
}

// --- D) Agents Second/.claude/agents ---------------------------------------------------------------

function planAgents() {
  const root = P.second.repoAgents;
  if (!isDir(root)) throw new Error(`Agents du dépôt Second introuvables : ${root}`);

  const top = listFiles(root, ".md");
  log.info(`D) Second/.claude/agents (racine) : ${top.length} agents`);
  for (const f of top) {
    const name = f.replace(/\.md$/i, "");
    const src = join(root, f);
    if (workerContents.has(name) && workerContents.get(name) === normText(readText(src))) {
      compteurs.identiques++;
      planSkip("agent", name, src, "identique au worker de workers.ts : ignoré");
      continue;
    }
    const tier = AGENTS_CORE.has(name) ? "core" : "annexe";
    planAgent({ src, tier, pack: tier === "core" ? null : "second", name, source: `second:${relDesktop(src)}`, sourceType: "second", famille: "second" });
  }

  for (const sub of ["ecc", "everything-claude-code"]) {
    const dir = join(root, sub);
    const files = listFiles(dir, ".md");
    log.info(`D) Second/.claude/agents/${sub} : ${files.length} agents`);
    for (const f of files) {
      const name = f.replace(/\.md$/i, "");
      const src = join(dir, f);
      const tier = sub === "everything-claude-code" && name === "code-reviewer" ? "core" : "annexe";
      planAgent({ src, tier, pack: tier === "core" ? null : "ecc", name, source: URL.ecc, sourceType: "github", famille: "ecc", notes: [`repris de ${relDesktop(src)}`] });
    }
  }

  const ruflo = join(root, "ruflo");
  const files = walk(ruflo).filter((f) => f.toLowerCase().endsWith(".md")).sort();
  log.info(`D) Second/.claude/agents/ruflo (récursif, aplati) : ${files.length} agents`);
  for (const src of files) {
    const name = basename(src).replace(/\.md$/i, "");
    planAgent({ src, tier: "annexe", pack: "ruflo", name, source: URL.ruflo, sourceType: "github", famille: "ruflo", notes: [`repris de ${relDesktop(src)}`] });
  }
}

// --- F) Catalogue MCP ------------------------------------------------------------------------------

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Regex insensible à la casse et au sens des slashs pour un chemin absolu. */
const pathRe = (p) => new RegExp(p.split(/[\\/]+/).filter(Boolean).map(escapeRe).join("[\\\\/]+") + "(?=$|[\\\\/])", "gi");
const RE_SECOND = pathRe(P.second.repo);
const OBSIDIAN_VAULT = process.env.OBSIDIAN_VAULT || join(P.desktop, "ObidianVault");
const RE_OBSIDIAN = pathRe(OBSIDIAN_VAULT);
const RE_SECRET_OK = /^\$\{[A-Z0-9_]+\}$/;
const RE_PATH_PLACEHOLDER = /^\{\{(PROJECT_ROOT|OBSIDIAN_VAULT)\}\}(\/.*)?$/;

const mcpJournal = []; // lignes FR décrivant les transformations (jamais de valeur secrète)

function replacePaths(s, ctx) {
  let out = String(s);
  if (RE_SECOND.test(out)) { out = out.replace(RE_SECOND, "{{PROJECT_ROOT}}"); mcpJournal.push(`${ctx} : chemin Second → {{PROJECT_ROOT}}`); }
  RE_SECOND.lastIndex = 0;
  if (RE_OBSIDIAN.test(out)) { out = out.replace(RE_OBSIDIAN, "{{OBSIDIAN_VAULT}}"); mcpJournal.push(`${ctx} : chemin du coffre Obsidian → {{OBSIDIAN_VAULT}}`); }
  RE_OBSIDIAN.lastIndex = 0;
  return out.replace(/\\/g, "/");
}

function convertServer(key, srv) {
  const out = { command: srv.command };
  const notes = [];
  const secret = [];

  if (Array.isArray(srv.args)) {
    out.args = srv.args.map((a, i) => {
      let v = replacePaths(a, `${key}.args[${i}]`);
      if (key === "sqlite" && /\.db$/i.test(v)) {
        mcpJournal.push(`${key}.args[${i}] : base second.db du hub → {{PROJECT_ROOT}}/data.db`);
        notes.push("Chemin de base remplacé : {{PROJECT_ROOT}}/data.db (le hub pointait sur second.db de Second).");
        v = "{{PROJECT_ROOT}}/data.db";
      }
      return v;
    });
  }

  if (srv.env && typeof srv.env === "object") {
    out.env = {};
    for (const [k, raw] of Object.entries(srv.env)) {
      const v = replacePaths(raw, `${key}.env.${k}`);
      if (RE_SECRET_OK.test(v)) { out.env[k] = v; secret.push(k); }
      else if (RE_PATH_PLACEHOLDER.test(v)) { out.env[k] = v; notes.push(`env ${k} = ${v} (résolu par equip).`); }
      else {
        out.env[k] = `\${${k}}`;
        secret.push(k);
        mcpJournal.push(`${key}.env.${k} : valeur littérale remplacée par \${${k}} (déclarée dans bonds.secret)`);
        notes.push(`env ${k} : valeur littérale du hub remplacée par \${${k}} — à définir dans .env.`);
      }
    }
  }

  let statut = srv.disabled ? "non-testé" : MCP_VERIFIES.has(key) ? "vérifié" : "non-testé";
  if (MCP_NON_TESTES[key]) { statut = "non-testé"; notes.unshift(MCP_NON_TESTES[key]); }
  if (srv.disabled) notes.push("Désactivé dans le hub Second.");
  if (srv._note) notes.push(`Note Second : ${String(srv._note).trim()}`);
  if (srv.command !== "npx") notes.push(`Commande « ${srv.command} » (pas npx) : dépend d'une installation locale.`);

  out.bonds = {
    statut,
    note: notes.join(" "),
    secret: uniq(secret),
    categories: MCP_CATEGORIES[key] ?? [],
    resume_fr: MCP_RESUME_FR[key] ?? "Serveur MCP repris du hub Second (résumé FR à rédiger).",
  };
  if (!MCP_RESUME_FR[key]) log.warn(`MCP ${key} : pas de résumé FR dans la table du script`);
  return out;
}

function planMcp() {
  const hubFile = P.second.hubMcp;
  if (!isFile(hubFile)) throw new Error(`Catalogue MCP du hub introuvable : ${hubFile}`);
  const hub = readJson(hubFile);
  const repoFile = join(P.second.repo, ".mcp.json");
  const repo = isFile(repoFile) ? readJson(repoFile) : { mcpServers: {} };
  const hubKeys = Object.keys(hub.mcpServers ?? {});
  const repoKeys = Object.keys(repo.mcpServers ?? {});
  log.info(`F) MCP : ${hubKeys.length} serveurs dans le hub, ${repoKeys.length} dans Second/.mcp.json`);
  for (const k of repoKeys.filter((k) => !hubKeys.includes(k))) mcpJournal.push(`${k} : présent dans Second/.mcp.json seulement (non repris, le hub fait foi)`);
  for (const k of hubKeys.filter((k) => !repoKeys.includes(k))) mcpJournal.push(`${k} : présent dans le hub seulement`);

  const out = {
    $comment: `Catalogue MCP de BONDS, repris du hub Second (~/.second/mcp/servers.json) le ${TODAY} puis sanitisé. ` +
      "npx uniquement (pas d'uvx/pipx). Secrets : uniquement des ${VAR} en env, jamais de valeur en clair (doctor échoue sinon) ; " +
      "la liste bonds.secret indique les variables à définir dans .env. Placeholders de chemin : {{PROJECT_ROOT}} (racine du projet équipé) " +
      "et {{OBSIDIAN_VAULT}} (env OBSIDIAN_VAULT), résolus par equip. La clé « bonds » (statut, note, secret, categories, resume_fr) est retirée par equip avant fusion dans le .mcp.json du projet.",
    mcpServers: {},
  };
  for (const [key, srv] of Object.entries(hub.mcpServers ?? {})) {
    out.mcpServers[key] = convertServer(key, srv);
    if (key === "playwright") out.mcpServers["chrome-devtools"] = CHROME_DEVTOOLS;
  }
  if (!out.mcpServers["chrome-devtools"]) out.mcpServers["chrome-devtools"] = CHROME_DEVTOOLS;
  mcpJournal.push("chrome-devtools : ajouté (Lighthouse / performance), vérifié");

  // Garde-fou : aucune valeur d'env ne doit rester littérale.
  for (const [k, s] of Object.entries(out.mcpServers)) {
    for (const [ek, ev] of Object.entries(s.env ?? {})) {
      if (!RE_SECRET_OK.test(ev) && !RE_PATH_PLACEHOLDER.test(ev)) throw new Error(`MCP ${k}.env.${ek} : valeur non sanitisée`);
    }
  }

  const dest = P.coreMcp;
  const action = !existsSync(dest) ? "écrire" : FORCE ? "réécrire" : "existe";
  ops.push({ type: "mcp", id: "mcp:catalogue", name: "servers.json", tier: "core", dest, data: out, action, raison: action === "existe" ? "déjà présent (utiliser --force)" : "" });
}

// ---------------------------------------------------------------------------------------------------
// Exécution
// ---------------------------------------------------------------------------------------------------

function execOp(op) {
  if (DRY) return;
  switch (op.type) {
    case "skill":
      if (op.action === "copier" || op.action === "recopier") {
        copyDir(op.src, op.dest, { overwrite: true });
        writeJson(op.sidecar, op.meta);
      } else if (op.action === "sidecar") writeJson(op.sidecar, op.meta);
      break;
    case "agent":
      if (op.action === "copier" || op.action === "recopier") {
        if (op.content != null) writeText(op.dest, op.content);
        else copyFile(op.src, op.dest, { overwrite: true });
        writeJson(op.sidecar, op.meta);
      } else if (op.action === "sidecar") writeJson(op.sidecar, op.meta);
      break;
    case "mcp":
      if (op.action === "écrire" || op.action === "réécrire") writeJson(op.dest, op.data);
      break;
  }
}

const pad = (s, n) => String(s).padEnd(n);
function fmtOp(op) {
  const dest = op.dest ? rel(op.dest) : "—";
  const extra = op.meta ? `  [${op.meta.statut}, ${op.meta.runtime}${op.meta.categories.length ? ", " + op.meta.categories.join("+") : ""}]` : "";
  const raison = op.raison ? `  (${op.raison})` : "";
  return `${pad(op.action, 9)} ${pad(op.id, 56)} → ${dest}${extra}${raison}`;
}

function bucketOf(op) {
  if (op.type === "mcp") return "core/mcp";
  if (!op.dest) return op.type === "skill" ? "(skills ignorés)" : "(agents ignorés)";
  return rel(dirname(op.dest));
}

function resume() {
  log.h("Résumé");
  const buckets = new Map();
  for (const op of ops) {
    const b = bucketOf(op);
    if (!buckets.has(b)) buckets.set(b, {});
    const c = buckets.get(b);
    c[op.action] = (c[op.action] ?? 0) + 1;
  }
  const ordre = (b) => (b.startsWith("core/") ? 0 : b.startsWith("annexe/") ? 1 : 2) + b;
  for (const b of [...buckets.keys()].sort((x, y) => ordre(x).localeCompare(ordre(y)))) {
    const c = buckets.get(b);
    const total = Object.values(c).reduce((a, n) => a + n, 0);
    const detail = Object.entries(c).map(([k, n]) => `${n} ${k}`).join(", ");
    console.log(`  ${pad(b, 34)} ${String(total).padStart(4)}  (${detail})`);
  }
  const par = (t, a) => ops.filter((o) => o.type === t && a.includes(o.action)).length;
  console.log("");
  console.log(`  Skills à copier : ${par("skill", ["copier", "recopier"])} — agents à copier : ${par("agent", ["copier", "recopier"])} — catalogue MCP : ${ops.find((o) => o.type === "mcp")?.action}`);
  console.log(`  Déjà présents (ignorés) : ${par("skill", ["existe"]) + par("agent", ["existe"])} — sidecars ajoutés seuls : ${par("skill", ["sidecar"]) + par("agent", ["sidecar"])}`);
  console.log(`  Ignorés (identiques au hub / au worker) : ${compteurs.identiques} — doublons écartés : ${compteurs.doublons}`);
  console.log(`  Collisions renommées (-2…) : ${compteurs.collisions}`);
  console.log(`  Incompatibles Windows (annexe, statut « incompatible ») : ${compteurs.incompatibles}`);
  const verif = ops.filter((o) => o.meta?.statut === "vérifié").length;
  console.log(`  Statut « vérifié » (utilisé dans ≥ 2 projets voisins ou par ${VOISIN_REFERENCE}) : ${verif}`);
  if (DRY) log.info("Mode simulation (--dry-run) : rien n'a été écrit.");
  else log.ok(`Import terminé. Enchaîner : npm run manifest puis npm run doctor.`);
}

async function main() {
  log.h(`Import Second → BONDS ${DRY ? "(simulation)" : FORCE ? "(réel, --force)" : "(réel)"}`);
  log.info(`BONDS : ${P.root}`);
  log.info(`Hub : ${P.second.hub} — dépôt : ${P.second.repo}`);

  planHubSkills();
  planRepoSkills();
  planUniqueSkills();
  await planWorkers();
  planAgents();
  planMcp();

  log.h(`Plan (${ops.length} opérations)`);
  for (const op of ops) {
    console.log(fmtOp(op));
    execOp(op);
  }

  log.h("Catalogue MCP : transformations");
  for (const l of mcpJournal) console.log(`  - ${l}`);
  const mcp = ops.find((o) => o.type === "mcp");
  for (const [k, s] of Object.entries(mcp.data.mcpServers)) {
    console.log(`  ${pad(k, 20)} ${pad(s.bonds.statut, 10)} cat=[${s.bonds.categories.join(",")}] secret=[${s.bonds.secret.join(",")}]`);
  }

  resume();
}

main().catch((e) => {
  log.err(e.stack ?? e.message);
  process.exit(1);
});
