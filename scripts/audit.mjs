#!/usr/bin/env node
// scripts/audit.mjs — Partie DÉTERMINISTE de la checklist « pas l'air fait par une IA » (docs/PAS-IA.md).
//
// Ne fait aucun appel IA : grep de textes de remplissage, d'AI-isms FR/EN, densité d'emojis du README,
// historique git, signatures de code, accessibilité rapide, prise en charge de prefers-reduced-motion.
// Les vérifications non déterministes (revue visuelle, humanizer, plausibilité des commits) sont faites
// par la session via le skill /bonds audit.
//
// Usage : node scripts/audit.mjs <projet> [--json]
// Sortie : constats groupés par catégorie, sévérité BLOQUANT / AVERTISSEMENT, verdict final.
// Code de sortie : 1 si au moins un BLOQUANT, 0 sinon.

import { existsSync, statSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve, extname } from "node:path";
import { spawnSync } from "node:child_process";
import { readJson } from "./lib/fs.mjs";
import { log, parseArgs } from "./lib/log.mjs";
import { verifierSignaux, CATEGORIE as CAT_SIGNAUX, SIGNAUX, BLOQUANTS, MANUELS } from "./lib/vibecode.mjs";

// ── Listes (les mots interdits vivent ici, pas dans le skill) ───────────────

const AI_ISMS_FR = [
  "plongeons", "dans cet article nous allons", "n'hésitez pas", "il est important de noter",
  "en conclusion", "révolutionnaire", "sans effort",
  // Vocabulaire « luxe » relevé sur Premium Care (liste noire de son DESIGN.md, 2026-10) : des
  // expressions entières, donc sans faux positif. La règle derrière : le design porte le haut de
  // gamme, pas les mots.
  "savoir-faire d'exception", "au-delà de vos attentes", "votre satisfaction est notre priorité",
  "n'attendez plus", "l'art de sublimer", "une expérience unique",
  "laissez-vous séduire", "sur-mesure et d'exception", "nous mettons un point d'honneur",
];
/**
 * Une ligne qui NOMME un tic pour l'interdire n'est pas une ligne qui l'emploie. Le `DESIGN.md` de
 * Premium Care liste sa propre liste noire : sans cette exception, l'audit punissait le projet
 * d'avoir documenté ses interdits (relevé le 2026-10-23). Même esprit que les blocs de code.
 */
const LIGNE_CONSIGNE = /(?:\binterdits?\b|\bproscrits?\b|\bbannis?\b|liste noire|blacklist|à (?:bannir|éviter|proscrire)|ne jamais|sans jamais|ne pas (?:dire|écrire|employer|utiliser|mettre)|on n'écrit pas)/i;
/** Début d'un bloc de prose : une ligne qui n'en est pas un continue le bloc précédent (et sa consigne). */
const DEBUT_BLOC = /^\s*$|^\s*(?:#{1,6}\s|[-*+]\s|\d+[.)]\s|>|\|)/;
/**
 * Tics marketing français en un seul mot : souvent légitimes chez un vrai client (un artisan a le
 * droit d'être passionné), donc toujours AVERTISSEMENT, jamais bloquant, même en prose. C'est leur
 * accumulation qui trahit la page générée, pas une occurrence.
 */
const TICS_MARKETING_FR = [
  "excellence", "passion", "sublimer", "prestige", "ultime", "incontournable", "authenticité",
  "exigence", "raffinement", "exception",
];
const AI_ISMS_EN = [
  "delve", "in today's fast-paced", "unlock", "seamless", "leverage", "game-changer",
  "it's important to note", "in conclusion", "elevate your", "robust and scalable",
];
const PLACEHOLDERS = ["lorem ipsum", "your company", "john doe", "jane doe", "todo: replace", "insert text here"];
const LIBS_MOTION = ["framer-motion", "motion", "gsap", "@gsap/react"];

const MAX_TAILLE = 1024 * 1024; // 1 Mo
const MAX_LIGNES = 800;
const MAX_EMOJIS_README = 5;
const MAX_AFFICHES = 25; // constats affichés par catégorie avant « +N autres »

const IGNORER_DIRS = new Set([
  "node_modules", ".git", ".next", "dist", "build", "out", "coverage", ".turbo", ".cache", ".vercel",
  ".playwright-cli", "__pycache__", ".venv", "venv", ".claude", "target", ".svelte-kit", ".astro", ".nuxt", ".output",
  // Outillage d'agents installé dans le projet : ce n'est pas le produit qu'on audite.
  ".claude-flow", ".swarm", ".hive-mind", ".ruflo", ".agents", ".cursor", ".github", "src-tauri",
]);
/**
 * Sorties de construction aux noms variables : `.next-dev-1` d'un serveur de développement, et
 * surtout `.next-corrompu-<heure>` que laisse le contournement de R19 sous OneDrive. Elles
 * échappaient à la liste ci-dessus, qui ne compare que des noms exacts, et leurs fichiers
 * compilés déclenchaient des signaux par paquets : un `polyfills.js` contient « 0123456789 »,
 * qui se lisait comme un numéro de téléphone factice, et des dégradés à 176 teintes.
 */
const IGNORER_PREFIXES = [".next-", ".nuxt-", ".output-", "dist-", "build-"];
/**
 * Matière d'entrée, pas contenu livré : brief d'un client, prompt de départ, textes bruts, photos
 * avant tri. Ces documents citent souvent des messages réels, emojis et tirets compris ; les auditer
 * polluerait le verdict. Chemins relatifs à la racine du projet, séparateurs POSIX.
 */
const IGNORER_CHEMINS = ["docs/source", "assets-src", "brief-source"];
const IGNORER_FICHIERS = new Set([
  "package-lock.json", "pnpm-lock.yaml", "yarn.lock", "bun.lockb", "bonds-lock.json",
  "CLAUDE.md", "AGENTS.md", ".mcp.json", ".mcp.json.bak",
]);
const EXT_TEXTE = new Set([
  ".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".vue", ".svelte", ".astro", ".html", ".htm", ".md", ".mdx",
  ".txt", ".json", ".css", ".scss", ".sass", ".less", ".yml", ".yaml", ".toml", ".py", ".rs", ".go", ".php",
  ".rb", ".java", ".kt", ".swift", ".c", ".h", ".cpp", ".hpp", ".cs", ".sh", ".ps1", ".xml",
]);
// Texte visible par l'utilisateur (copy) : AI-isms bloquants dans la prose, avertissement dans les composants.
const EXT_PROSE = new Set([".md", ".mdx", ".txt", ".html", ".htm"]);
const EXT_COMPOSANT = new Set([".tsx", ".jsx", ".vue", ".svelte", ".astro", ".json"]);
const EXT_CODE = new Set([".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".vue", ".svelte", ".astro", ".py", ".rs", ".go", ".php", ".rb", ".java", ".kt", ".swift", ".c", ".h", ".cpp", ".hpp", ".cs"]);
const EXT_STYLE = new Set([".css", ".scss", ".sass", ".less"]);
const EXT_MARKUP = new Set([".html", ".htm", ".tsx", ".jsx", ".vue", ".svelte", ".astro", ".md", ".mdx"]);

const CATEGORIES = ["Texte de remplissage", "AI-isms", "README", "Historique git", "Signature de code", "Accessibilité", "Mouvement réduit", CAT_SIGNAUX];

// ── Utilitaires ─────────────────────────────────────────────────────────────

const posix = (p) => p.split("\\").join("/");
const echapper = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Motif « mot entier » tolérant aux apostrophes typographiques et aux lettres accentuées. */
const motif = (terme, suffixe = "") =>
  new RegExp(`(?<![\\p{L}\\p{N}])${echapper(terme).replace(/'/g, "['’]")}${suffixe}(?![\\p{L}\\p{N}])`, "iu");
const EMOJI_RE = /\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F/gu;
const EMOJI_TITRE_RE = /^#{1,6}\s*(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F?)/u;

function lireTexte(file) {
  const buf = readFileSync(file);
  if (buf.subarray(0, 8000).includes(0)) return null; // binaire
  return buf.toString("utf8").replace(/^\uFEFF/, "");
}

/** Liste des fichiers texte ≤ 1 Mo du projet (chemins absolus), dossiers lourds ignorés. */
function collecter(proj) {
  const out = [];
  const marcher = (dir) => {
    let entries;
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (IGNORER_DIRS.has(e.name)) continue;
      if (IGNORER_PREFIXES.some((p) => e.name.startsWith(p))) continue;
      const p = join(dir, e.name);
      const rel = posix(p.startsWith(proj) ? p.slice(proj.length + 1) : p);
      if (IGNORER_CHEMINS.some((c) => rel === c || rel.startsWith(c + "/"))) continue;
      if (e.isDirectory()) { marcher(p); continue; }
      if (!e.isFile() || IGNORER_FICHIERS.has(e.name)) continue;
      if (!EXT_TEXTE.has(extname(e.name).toLowerCase())) continue;
      try { if (statSync(p).size > MAX_TAILLE) continue; } catch { continue; }
      out.push(p);
    }
  };
  marcher(proj);
  return out.sort();
}

const ligneDe = (text, index) => text.slice(0, index).split("\n").length;

// ── Vérifications ───────────────────────────────────────────────────────────

class Rapport {
  constructor(proj) { this.proj = proj; this.constats = []; }
  ajouter(categorie, severite, fichier, ligne, message) {
    this.constats.push({ categorie, severite, fichier: fichier ? posix(fichier.startsWith(this.proj) ? fichier.slice(this.proj.length + 1) : fichier) : null, ligne: ligne ?? null, message });
  }
  bloquant(c, f, l, m) { this.ajouter(c, "BLOQUANT", f, l, m); }
  avert(c, f, l, m) { this.ajouter(c, "AVERTISSEMENT", f, l, m); }
}

/** (a) Texte de remplissage et (b) AI-isms, ligne par ligne. */
function verifierTexte(r, file, text, ext) {
  const lignes = text.split("\n");
  const prose = EXT_PROSE.has(ext);
  const composant = EXT_COMPOSANT.has(ext);
  const motifsPlaceholders = PLACEHOLDERS.map((t) => [t, motif(t)]);
  const motifsAi = [
    ...AI_ISMS_FR.map((t) => [t, motif(t)]),
    ...AI_ISMS_EN.map((t) => {
      if (t === "delve") return [t, motif("delv", "(?:e|es|ed|ing)")];
      if (t === "unlock") return [t, motif("unlock", "(?:s|ed|ing)?")];
      if (t === "leverage") return [t, motif("leverag", "(?:e|es|ed|ing)")];
      if (t === "seamless") return [t, motif("seamless", "(?:ly)?")];
      return [t, motif(t)];
    }),
  ];
  const motifsTics = TICS_MARKETING_FR.map((t) => [t, motif(t, "(?:s|es)?")]);
  const ticsVus = [];
  let enBlocCode = false; // les blocs ``` d'un Markdown citent du code ou un texte tiers : pas de la copie
  let enConsigne = false; // bloc de prose qui énumère des tournures à ne pas employer
  lignes.forEach((ligne, i) => {
    if (prose && /^\s*(```|~~~)/.test(ligne)) { enBlocCode = !enBlocCode; return; }
    if (prose && enBlocCode) return;
    if (prose) {
      if (DEBUT_BLOC.test(ligne)) enConsigne = false; // nouveau bloc : l'état repart à zéro…
      if (LIGNE_CONSIGNE.test(ligne)) enConsigne = true; // … et s'ouvre peut-être sur une consigne
      if (enConsigne) return; // une ligne qui nomme un tic pour l'interdire ne l'emploie pas
    }
    for (const [t, re] of motifsPlaceholders) if (re.test(ligne)) r.bloquant("Texte de remplissage", file, i + 1, `« ${t} » : ${ligne.trim().slice(0, 80)}`);
    if (!prose && !composant) return;
    for (const [t, re] of motifsAi) {
      if (!re.test(ligne)) continue;
      const msg = `« ${t} » : ${ligne.trim().slice(0, 80)}`;
      if (prose) r.bloquant("AI-isms", file, i + 1, msg);
      else r.avert("AI-isms", file, i + 1, msg + " (vérifier que ce n'est pas un identifiant de code)");
    }
    for (const [t, re] of motifsTics) {
      if (re.test(ligne)) ticsVus.push({ mot: t, ligne: i + 1, extrait: ligne.trim().slice(0, 70) });
    }
  });
  // Un mot de vocabulaire marketing passe ; leur accumulation dans un même fichier est le signal.
  if (ticsVus.length) {
    const distincts = [...new Set(ticsVus.map((x) => x.mot))];
    const seuil = prose ? 3 : 2;
    if (distincts.length >= seuil) {
      r.avert("AI-isms", file, ticsVus[0].ligne, `vocabulaire marketing accumulé (${distincts.length} mots : ${distincts.join(", ")}) — le design porte le haut de gamme, pas les mots.`);
    }
  }
}

/** (c) README : présence et sections vides. Les emojis sont traités par le signal n°7 (BLOQUANT). */
function verifierReadme(r, proj) {
  let readme = null;
  try { readme = readdirSync(proj).find((f) => /^readme\.(md|mdx|txt)$/i.test(f)) ?? null; } catch { /* ignore */ }
  if (!readme) { r.avert("README", null, null, "Aucun README à la racine du projet."); return; }
  const file = join(proj, readme);
  const text = lireTexte(file);
  if (text == null) return;
  const lignes = text.split("\n");
  lignes.forEach((l, i) => {
    if (EMOJI_TITRE_RE.test(l)) r.avert("README", file, i + 1, `titre avec emoji : ${l.trim().slice(0, 60)} (voir aussi signal n°7)`);
    if (/^#{1,6}\s/.test(l)) {
      const suite = lignes.slice(i + 1).findIndex((x) => x.trim() !== "");
      const prochain = lignes.slice(i + 1).findIndex((x) => /^#{1,6}\s/.test(x));
      if (prochain !== -1 && (suite === -1 || suite >= prochain)) r.avert("README", file, i + 1, `section vide : ${l.trim().slice(0, 60)}`);
    }
  });
}

/** (d) Historique git : trailers Claude, sujets trop longs, commit initial géant unique. */
function verifierGit(r, proj) {
  if (!existsSync(join(proj, ".git"))) { r.avert("Historique git", null, null, "Pas de dépôt git : l'historique ne peut pas être vérifié."); return; }
  const git = (...a) => spawnSync("git", ["-C", proj, ...a], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  const total = git("rev-list", "--count", "HEAD");
  if (total.status !== 0) { r.avert("Historique git", null, null, "Dépôt git sans commit (ou git indisponible) : rien à vérifier."); return; }
  const nb = parseInt(total.stdout.trim(), 10) || 0;
  const logRes = git("log", "-n", "50", "--format=%H%x1f%s%x1f%b%x1e");
  const commits = (logRes.stdout ?? "").split("\x1e").map((s) => s.trim()).filter(Boolean).map((s) => {
    const [sha, sujet, corps] = s.split("\x1f");
    return { sha: (sha ?? "").slice(0, 7), sujet: sujet ?? "", corps: corps ?? "" };
  });
  let coauteurs = 0;
  for (const c of commits) {
    if (/co-authored-by:.*claude/i.test(`${c.sujet}\n${c.corps}`)) coauteurs++;
    if (c.sujet.length > 72) r.avert("Historique git", null, null, `${c.sha} : sujet de ${c.sujet.length} caractères (> 72) : ${c.sujet.slice(0, 60)}…`);
  }
  if (coauteurs) r.avert("Historique git", null, null, `${coauteurs} commit(s) sur ${commits.length} portent un trailer « Co-Authored-By: Claude » (décision d'Hugo du 2026-09-09 : avertissement, jamais bloquant).`);
  if (nb === 1) {
    const fichiers = (git("show", "--format=", "--name-only", "HEAD").stdout ?? "").split("\n").filter(Boolean).length;
    r.avert("Historique git", null, null, `Un seul commit (${fichiers} fichier(s)) : un historique crédible est granulaire, pas un commit initial géant.`);
  }
}

/** (e) Signatures de code et défauts de style « par défaut ». */
function verifierCode(r, file, text, ext) {
  const lignes = text.split("\n");
  const code = EXT_CODE.has(ext);
  const markup = EXT_MARKUP.has(ext) || code;
  if (code && lignes.length > MAX_LIGNES) r.avert("Signature de code", file, null, `${lignes.length} lignes (> ${MAX_LIGNES}) : fichier à découper.`);
  if (EXT_STYLE.has(ext) && /--background:\s*oklch\(1 0 0\)/.test(text) && /--foreground:\s*oklch\(0\.145 0 0\)/.test(text)) {
    r.avert("Signature de code", file, null, "bloc de variables shadcn par défaut (oklch) : thème non personnalisé.");
  }
  const commentaire = /(\/\/|#|\/\*|^\s*\*|<!--|\{\/\*)/;
  lignes.forEach((l, i) => {
    if (code || EXT_MARKUP.has(ext)) {
      if (commentaire.test(l) && /\bas an ai\b/i.test(l)) r.bloquant("Signature de code", file, i + 1, `commentaire « as an AI » : ${l.trim().slice(0, 80)}`);
      if (commentaire.test(l) && /\bgenerated by\b/i.test(l)) r.avert("Signature de code", file, i + 1, `commentaire « generated by » : ${l.trim().slice(0, 80)}`);
      if (/(\/\/|#)\s*TODO:?\s*implement/i.test(l)) r.avert("Signature de code", file, i + 1, `« TODO: implement » : ${l.trim().slice(0, 80)}`);
    }
    if (markup) {
      if (/bg-gradient-to-\w+/.test(l) && /\bfrom-(purple|violet|indigo)\b/.test(l)) r.avert("Signature de code", file, i + 1, "dégradé violet générique (bg-gradient-to-* from-purple/violet/indigo) : hero « IA » reconnaissable.");
      if (/\bbg-white\b/.test(l) && /\brounded-lg\b/.test(l) && /\bshadow(-\w+)?\b/.test(l)) r.avert("Signature de code", file, i + 1, "trio de carte par défaut (bg-white rounded-lg shadow) : composant non dessiné.");
    }
  });
}

// Attributs d'une balise, en tolérant des accolades JSX (deux niveaux : onClick={() => {}}).
const ATTRS = String.raw`((?:[^>{]|\{(?:[^{}]|\{[^{}]*\})*\})*?)`;
const IMG_RE = new RegExp(String.raw`<(img|Image)\b${ATTRS}/?>`, "g");
const BUTTON_RE = new RegExp(String.raw`<button\b${ATTRS}(/>|>([\s\S]*?)</button>)`, "gi");

/** (f) Accessibilité rapide : <img> sans alt, <button> sans texte ni aria-label. */
function verifierA11y(r, file, text, ext) {
  if (!EXT_MARKUP.has(ext)) return;
  for (const m of text.matchAll(IMG_RE)) {
    const attrs = m[2];
    if (!/\balt\s*=/.test(attrs) && !/\{\s*\.\.\./.test(attrs)) r.avert("Accessibilité", file, ligneDe(text, m.index), `<${m[1]}> sans attribut alt.`);
  }
  for (const m of text.matchAll(BUTTON_RE)) {
    const attrs = m[1];
    if (/\baria-label(ledby)?\s*=|\btitle\s*=|\{\s*\.\.\./.test(attrs)) continue;
    const interieur = (m[3] ?? "").replace(/<[^>]+>/g, " ").trim();
    if (!interieur) r.avert("Accessibilité", file, ligneDe(text, m.index), "<button> sans texte ni aria-label.");
  }
}

/** (g) prefers-reduced-motion obligatoire dès qu'une lib d'animation est une dépendance. */
function verifierMouvement(r, proj, fichiers) {
  const pkgFile = join(proj, "package.json");
  if (!existsSync(pkgFile)) return;
  let pkg = {};
  try { pkg = readJson(pkgFile); } catch { return; }
  const deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
  const libs = LIBS_MOTION.filter((l) => l in deps);
  if (!libs.length) return;
  const re = /prefers-reduced-motion|useReducedMotion|reducedMotion|motion-reduce:|motion-safe:/;
  const preuve = fichiers.find((f) => {
    const ext = extname(f).toLowerCase();
    if (!EXT_STYLE.has(ext) && !EXT_CODE.has(ext) && !EXT_MARKUP.has(ext)) return false;
    const t = lireTexte(f);
    return t != null && re.test(t);
  });
  if (preuve) r.ajouter("Mouvement réduit", "OK", preuve, null, `prefers-reduced-motion pris en charge (${libs.join(", ")}).`);
  else r.bloquant("Mouvement réduit", "package.json", null, `${libs.join(", ")} en dépendance mais aucune prise en charge de prefers-reduced-motion (CSS @media, useReducedMotion, MotionConfig reducedMotion, motion-reduce:).`);
}

// ── Sortie ──────────────────────────────────────────────────────────────────

function afficher(r, nbFichiers) {
  log.h(`Audit pas-IA (déterministe) : ${posix(r.proj)}`);
  console.log(`  Fichiers texte analysés : ${nbFichiers}`);
  for (const cat of CATEGORIES) {
    const liste = r.constats.filter((c) => c.categorie === cat && c.severite !== "OK");
    const ok = r.constats.filter((c) => c.categorie === cat && c.severite === "OK");
    console.log(`\n-- ${cat} --`);
    if (!liste.length) { console.log(ok.length ? `  ✔ ${ok[0].message} (${ok[0].fichier})` : "  (rien à signaler)"); continue; }
    for (const c of liste.slice(0, MAX_AFFICHES)) {
      const ou = c.fichier ? `${c.fichier}${c.ligne ? `:${c.ligne}` : ""} — ` : "";
      console.log(`  [${c.severite}] ${ou}${c.message}`);
    }
    if (liste.length > MAX_AFFICHES) console.log(`  … +${liste.length - MAX_AFFICHES} autre(s) dans cette catégorie (voir --json).`);
  }
}

function bilan(r) {
  const bloquants = r.constats.filter((c) => c.severite === "BLOQUANT").length;
  const avertissements = r.constats.filter((c) => c.severite === "AVERTISSEMENT").length;
  const verdict = bloquants
    ? `BLOQUÉ — ${bloquants} bloquant(s) : le projet ne peut pas être déclaré « fini » tant qu'ils subsistent (sauf dérogation explicite de Hugo, consignée dans bonds-lock.json).`
    : `OK côté déterministe — aucun bloquant (${avertissements} avertissement(s)). Les vérifications non déterministes (visuel, humanizer, plausibilité git) restent à faire en session.`;
  return { bloquants, avertissements, verdict };
}

function aide() {
  console.log(`Usage : node scripts/audit.mjs <projet> [--json]

Partie déterministe de la checklist pas-IA (docs/PAS-IA.md) : texte de remplissage, AI-isms FR/EN,
README, historique git, signatures de code, accessibilité rapide, prefers-reduced-motion, et les
${Object.keys(SIGNAUX).length} signaux « vibecodé » (catégorie « Signaux vibecodés », messages [n°X] ; BLOQUANT : ${[...BLOQUANTS].sort((a, b) => a - b).join(", ")}
— 26 et 27 seulement si le site collecte des données ; ${[...MANUELS].sort((a, b) => a - b).join(" et ")} se vérifient à l'œil, en session).
Un bloc de prose qui s'ouvre sur une interdiction (« Interdit : … », « Mots interdits »…) est ignoré :
un DESIGN.md qui porte sa liste noire n'est pas une page qui emploie ces mots.
Ne scanne que les fichiers texte ≤ 1 Mo, hors node_modules/.next/dist/build/.git/.claude, et les
chemins de documents sources (${IGNORER_CHEMINS.join(", ")}).

Options :
  --json    Sortie JSON (constats + verdict) au lieu du rapport lisible
  --help    Cette aide

Code de sortie : 1 si au moins un BLOQUANT, 0 sinon.`);
}

function main() {
  const args = parseArgs();
  if (args.help) { aide(); return 0; }
  if (!args._[0]) { aide(); throw new Error("Chemin du projet manquant."); }
  const proj = resolve(args._[0]);
  if (!existsSync(proj) || !statSync(proj).isDirectory()) throw new Error(`Dossier introuvable : ${proj}`);

  const r = new Rapport(proj);
  const fichiers = collecter(proj);
  for (const f of fichiers) {
    const text = lireTexte(f);
    if (text == null) continue;
    const ext = extname(f).toLowerCase();
    verifierTexte(r, f, text, ext);
    verifierCode(r, f, text, ext);
    verifierA11y(r, f, text, ext);
  }
  verifierReadme(r, proj);
  verifierGit(r, proj);
  verifierMouvement(r, proj, fichiers);
  verifierSignaux(r, proj, fichiers, lireTexte);

  const { bloquants, avertissements, verdict } = bilan(r);
  if (args.json) {
    console.log(JSON.stringify({
      projet: posix(proj), fichiers: fichiers.length, bloquants, avertissements,
      verdict: bloquants ? "bloque" : "ok", message: verdict,
      constats: r.constats.filter((c) => c.severite !== "OK"),
    }, null, 2));
  } else {
    afficher(r, fichiers.length);
    log.h("Bilan");
    console.log(`  ${bloquants} bloquant(s), ${avertissements} avertissement(s)`);
    console.log(`  VERDICT : ${verdict}`);
  }
  return bloquants ? 1 : 0;
}

try { process.exit(main()); } catch (e) { log.err(e.message); process.exit(2); }
