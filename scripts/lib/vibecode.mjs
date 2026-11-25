// scripts/lib/vibecode.mjs — les 38 signaux « vibecodé » (docs/PAS-IA.md, section dédiée).
//
// Détecteurs DÉTERMINISTES (regex, comptages) sur les fichiers texte d'un projet web. Ils ne prouvent
// rien : ils signalent des défauts de starter que la revue visuelle confirme ou écarte. Les sévérités
// vivent dans BLOQUANTS ci-dessous (26/27 seulement si le site collecte des données), tout le reste
// est un AVERTISSEMENT. Les messages citent le numéro du reel : « [n°22] … ».
//
// Cinq signaux n'ont pas de détecteur (MANUELS) : ils se lisent à l'œil. Le 18 (démo réelle du
// produit) n'a qu'un test grossier et reste surtout une revue visuelle. Un signal sans détecteur
// est déclaré comme tel plutôt que mécanisé de travers : un comptage de mots a été écrit pour le
// 36 puis retiré, parce qu'il relevait de bons titres et ratait le mauvais exemple d'origine.

import { extname, join, relative, basename } from "node:path";
import { existsSync, readdirSync } from "node:fs";

export const CATEGORIE = "Signaux vibecodés";
export const BLOQUANTS = new Set([1, 4, 7, 9, 12, 15, 26, 27, 31, 33, 46, 47]);
export const SIGNAUX = {
  1: "dégradé violent", 2: "icônes lucide", 3: "fond blanc pur", 4: "texte arc-en-ciel", 5: "ombres portées",
  6: "trois cartes en rang", 7: "emojis", 8: "verre liquide", 9: "tirets cadratins", 10: "Inter / Geist / Space Grotesk",
  11: "liseré coloré à gauche", 12: "faux témoignages", 13: "grille bento", 14: "fenêtre de terminal",
  15: "« ce n'est pas X, c'est Y »", 16: "puces à coche", 17: "trois offres tarifaires", 18: "pas de démo réelle",
  19: "coins très arrondis partout", 20: "violet et noir", 21: "pas d'écran squelette", 22: "orbes flous",
  23: "grille de points", 24: "icônes sparkle", 25: "flèches animées", 26: "pas de CGU", 27: "pas de politique de confidentialité",
  28: "hover animé partout", 29: "couleurs néon", 30: "pastels basiques",
  // 31 à 34 : ajoutés à docs/PAS-IA.md après des audits réels, mais la table s'arrêtait à 30 et
  // l'audit ne pouvait donc pas les rapporter (relevé sur Atomik-Panda, 2026-10-23).
  31: "le livrable s'explique à son lecteur", 32: "« on » pour un groupe identifiable",
  33: "fichier cité absent de public/", 34: "surlignage tactile par défaut sur fond sombre",
  // 35 à 38 : relevés sur deux reels d'avant/après envoyés par Hugo le 2026-10-30. Même origine
  // que les 30 premiers (un praticien qui démonte des pages), et mêmes défauts de starter.
  35: "appel à l'action qui ne dit pas ce qu'il fait", 36: "titre de hero qui décrit au lieu d'affirmer",
  37: "photo de stock de professionnels souriants", 38: "navigation cachée sur grand écran",
  // 39 : relevé par Hugo sur Terouva le 2026-10-31, « typique d'une IA ».
  39: "surtitre « Lieu · Année » au-dessus d'un titre",
  // 40 a 45 : relus sur le reel source lui-meme le 2026-11-11, en comparant image par image.
  // Un tiers de notre table ne venait pas de ce reel, et un tiers du reel manquait chez nous.
  40: "informations de contact factices",
  41: "formulaire qui demande trop",
  42: "clic posé sur un élément que le clavier n'atteint pas",
  43: "espacements arbitraires et incohérents",
  44: "shadcn/ui laissé par défaut",
  45: "mode sombre à faible contraste",
  // 46 à 48 : relevés par Hugo sur Solenna le 2026-11-25 (« ça fait ultra IA »), après qu'un DESIGN.md
  // les avait prescrits à six sessions à la fois. Revue humaine : un détecteur de capitales ou
  // d'italique relèverait aussi les usages légitimes (nom de champ, titre d'œuvre).
  46: "sur-titre décoratif en capitales au-dessus d'un titre",
  47: "italique d'accent ou fin de titre en couleur",
  48: "phrase-formule d'affiche",
};
/**
 * Signaux sans détecteur déterministe : ils restent à la revue visuelle et au skill
 * `signaux-vibecodes`. Déclarés ici pour que la table reste alignée sur docs/PAS-IA.md, et pour que
 * `npm run test-audit` ne les exige pas sur les fixtures.
 */
export const MANUELS = new Set([31, 32, 36, 37, 38, 44, 45, 46, 47, 48]);

const MAX_PAR_SIGNAL = 10;
const EXT_PROSE = new Set([".md", ".mdx", ".txt", ".html", ".htm"]);
const EXT_COMPOSANT = new Set([".tsx", ".jsx", ".vue", ".svelte", ".astro"]);
const EXT_STYLE = new Set([".css", ".scss", ".sass", ".less"]);
const EXT_CODE = new Set([".js", ".ts", ".mjs", ".cjs"]);
const EMOJI = /\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F/u;
const TEINTES = "(?:purple|violet|fuchsia|pink|rose|indigo|blue|sky|cyan|teal|emerald|green|lime|yellow|amber|orange|red)";
const COLLECTE = /<form\b|<input[^>]*type=["']email|newsletter|stripe|gtag\(|googletagmanager|plausible|posthog|@vercel\/analytics|umami|matomo|hotjar|mixpanel|segment\.com/i;
const LITTERAL = /(["'`])((?:(?!\1)[^\\\n]){12,}?)\1/g;
const TECHNIQUE = /^[\w\-:/[\].%#()\s,]+$/;

/** Texte visible d'une ligne de composant : nœuds JSX (>texte<) et littéraux ≥ 12 caractères hors attributs techniques. */
function copieDeLigne(l) {
  const morceaux = [];
  for (const m of l.matchAll(/>([^<>{}]{3,})</g)) morceaux.push(m[1]);
  // Ligne de texte JSX nue (entre deux balises sur d'autres lignes) : aucun signe de code, au moins deux mots.
  const nue = l.trim();
  if (nue && !/[<>{}=;()`]|^\/\/|^\/\*|^\*|^import\b|^export\b|^const\b|^let\b|^return\b/.test(nue) && /\S+\s+\S+/.test(nue) && /[a-zà-ÿ]/i.test(nue)) morceaux.push(nue);
  if (!/className=|class=|\bimport\b|\brequire\(|href=|src=|from ["']/.test(l)) {
    for (const m of l.matchAll(LITTERAL)) {
      if (!TECHNIQUE.test(m[2]) || /\s[a-zà-ÿ]/i.test(m[2])) morceaux.push(m[2]);
    }
  }
  return morceaux.join(" ");
}

const NON_X_MAIS_Y = [
  /\bit['’]?s not (?:a |an |the |about |just )?[^.,;!?]{2,60}[,;.]\s*(?:it['’]?s|that['’]?s)\b/i,
  /\bce n['’]est pas (?:un |une |le |la |de |du |des )?[^.,;!?]{2,60}[,;.]\s*c['’]est\b/i,
  /\bnot (?:a |an )?(?:[^.,;!?]{2,40})\.\s*(?:it['’]?s|a|an)\b[^.]{0,60}\b(?:superpower|brain|movement|experience|revolution)\b/i,
];

/** Vrai si au moins un des fichiers lus contient le motif. */
function textesContiennent(textes, re) {
  for (const [, t] of textes) if (re.test(t)) return true;
  return false;
}

export function verifierSignaux(r, proj, fichiers, lireTexte) {
  const compte = {};
  const signaler = (n, fichier, ligne, detail) => {
    compte[n] = (compte[n] ?? 0) + 1;
    if (compte[n] > MAX_PAR_SIGNAL) return;
    const msg = `[n°${n}] ${SIGNAUX[n]}${detail ? ` : ${detail}` : ""}`;
    if (BLOQUANTS.has(n)) r.bloquant(CATEGORIE, fichier, ligne, msg); else r.avert(CATEGORIE, fichier, ligne, msg);
  };
  const avertir = (n, fichier, ligne, detail) => {
    compte[n] = (compte[n] ?? 0) + 1;
    if (compte[n] <= MAX_PAR_SIGNAL) r.avert(CATEGORIE, fichier, ligne, `[n°${n}] ${SIGNAUX[n]} : ${detail}`);
  };
  const seuil = (n, total, seuilMin, tops, unite) => {
    if (total >= seuilMin) signaler(n, null, null, `${total} ${unite} (seuil ${seuilMin}), surtout ${tops.slice(0, 3).map(([f, c]) => `${f} (${c})`).join(", ")}`);
  };
  const parFichier = (obj, f, k = 1) => { obj[f] = (obj[f] ?? 0) + k; };
  const tops = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1]);
  const rel = (f) => relative(proj, f).split("\\").join("/");

  const ombres = {}, coins = {}, hovers = {};
  const pastels = new Set();
  let fondSombre = false, accentViolet = false, aDesDonnees = false, aSquelette = false, collecte = false;
  let aCgu = false, aConfidentialite = false, aMarkup = false, coches = 0;
  const textes = new Map();

  for (const f of fichiers) {
    const ext = extname(f).toLowerCase();
    const prose = EXT_PROSE.has(ext), composant = EXT_COMPOSANT.has(ext), style = EXT_STYLE.has(ext), code = EXT_CODE.has(ext);
    if (!prose && !composant && !style && !code) continue;
    const text = lireTexte(f);
    if (text == null) continue;
    textes.set(f, text);
    const chemin = rel(f).toLowerCase();
    const nom = basename(f).toLowerCase();
    const readme = /^readme\./.test(nom);
    if (composant || prose) aMarkup = true;
    if (/(terms|cgu|cgv|conditions[-_ ]?g|mentions[-_ ]?legales|legal)/i.test(chemin)) aCgu = true;
    if (/(privacy|confidentialit|rgpd|politique[-_ ]?de[-_ ]?confidentialite)/i.test(chemin)) aConfidentialite = true;
    if (/href=["'][^"']*(terms|cgu|cgv|conditions|mentions-legales|legal)/i.test(text)) aCgu = true;
    if (/href=["'][^"']*(privacy|confidentialite|rgpd)/i.test(text)) aConfidentialite = true;
    // La collecte se prouve dans le code ou le balisage, jamais dans de la prose : un brief qui parle
    // d'un formulaire ou d'une newsletter ne doit pas rendre les signaux 26 et 27 bloquants.
    const doc = ext === ".md" || ext === ".mdx" || ext === ".txt";
    if (!doc && COLLECTE.test(text)) collecte = true;
    if (/\bfetch\(|useQuery\(|useSWR\(|supabase\.|prisma\.|getServerSideProps|drizzle/.test(text)) aDesDonnees = true;
    if (/Skeleton|animate-pulse|skeleton/.test(text)) aSquelette = true;
    if (composant && /\bbg-(black|zinc-950|neutral-950|gray-950|slate-950|stone-950)\b/.test(text)) fondSombre = true;
    if (composant && /\b(purple|violet|fuchsia)-(400|500|600)\b/.test(text)) accentViolet = true;
    if (style && /(background(?:-color)?|--background|--bg)\s*:\s*(#(?:0a0a0a|09090b|000000|000|111)\b)/i.test(text)) fondSombre = true;

    // Vérifications à l'échelle du fichier (une fois par fichier).
    if (composant || code) {
      const imp = text.match(/import\s*\{([^}]*)\}\s*from\s*["']lucide-react["']/);
      if (imp) {
        const icones = imp[1].split(",").map((s) => s.trim()).filter(Boolean);
        signaler(2, f, null, `import lucide-react (${icones.slice(0, 6).join(", ")}${icones.length > 6 ? "…" : ""})`);
        if (icones.some((i) => /^Sparkles?$/.test(i))) signaler(24, f, null, "icône Sparkles importée");
      }
      if (/["']next\/font\/google["']/.test(text) && /\b(Inter|Geist|Geist_Mono|Space_Grotesk)\b/.test(text)) signaler(10, f, null, "next/font/google : Inter, Geist ou Space Grotesk");
      if (/["']geist\/font/.test(text)) signaler(10, f, null, "police Geist importée");
    }
    if (/fonts\.googleapis\.com\/css2?\?family=(Inter|Geist|Space\+Grotesk)/i.test(text)) signaler(10, f, null, "Google Fonts : Inter, Geist ou Space Grotesk");
    if (style && /font-family\s*:[^;]*\b(Inter|Geist|Space Grotesk)\b/i.test(text)) signaler(10, f, null, "font-family Inter, Geist ou Space Grotesk");
    if (style && /\b(body|html|main)\s*\{[^}]*background(?:-color)?\s*:\s*(#fff\b|#ffffff\b|white\b)/i.test(text)) signaler(3, f, null, "background blanc pur sur body/html/main");
    if (style && /--background\s*:\s*(#fff\b|#ffffff\b|0 0% 100%|oklch\(1 0 0\)|white)/i.test(text)) signaler(3, f, null, "variable --background blanche pure");
    if (composant && /<(body|main|html)\b[^>]*\bbg-white\b/.test(text)) signaler(3, f, null, "bg-white sur body/main");
    if (/\bbento\b/i.test(text) || (composant && /col-span-2/.test(text) && /row-span-2/.test(text))) signaler(13, f, null, "grille bento (col-span-2 + row-span-2 ou « bento »)");
    if (composant && /\bpricing\b|\btarifs?\b/i.test(text)) {
      const offres = new Set((text.match(/\b(Starter|Basic|Free|Pro|Premium|Business|Enterprise|Essentiel|Équipe|Entreprise)\b/g) ?? []).map((s) => s.toLowerCase()));
      // Faux positif relevé sur Atomik-Panda (2026-10-23) : « tarif » quelque part dans le fichier
      // plus un grid-cols-3 ailleurs (trois champs de cotes d'un configurateur) suffisaient.
      // Il faut maintenant trois noms d'offres distincts, ou une grille qui porte vraiment un prix.
      const prix = /[€$£]\s?\d|\d\s?[€$£]|\/\s?(mois|month|an|year)\b|\bHT\b|\bTTC\b/i.test(text);
      if (offres.size >= 3) signaler(17, f, null, `section tarifs à trois offres (${[...offres].slice(0, 3).join(", ")})`);
      else if (/grid-cols-3/.test(text) && prix) signaler(17, f, null, "grille de trois colonnes portant des prix");
    }
    if (composant && /testimonial|témoignage|avis client|what our (customers|users|clients) say|ils nous font confiance|trusted by/i.test(text)) {
      const faux = text.match(/\b(John|Jane) Doe\b|\bSarah K\.|\bAlex M\.|\bJohn Smith\b|\bMarie D\.|\bJean Dupont\b|CEO at (Acme|Company|Startup|Example)|\bAcme (Inc|Corp)\b/i);
      const etoiles = (text.match(/★{5}|⭐{5}|Array\(5\)\.fill|\[\.\.\.Array\(5\)\]/g) ?? []).length;
      if (faux) signaler(12, f, null, `nom de remplissage « ${faux[0]} »`);
      else if (etoiles >= 3) signaler(12, f, null, `${etoiles} blocs cinq étoiles identiques`);
    }
    if (composant && /<Terminal\b|terminal-window|\$ (npm (install|i) |npx |pnpm |yarn add )/.test(text)) signaler(14, f, null, "maquette de terminal dans l'interface");
    if (composant && (text.match(/\bbg-(red|yellow|green)-(400|500)\b[^\n]*\brounded-full\b|\brounded-full\b[^\n]*\bbg-(red|yellow|green)-(400|500)\b/g) ?? []).length >= 3) signaler(14, f, null, "trois pastilles macOS (rouge, jaune, verte)");
    if (composant && /\b(Sparkles?|SparklesIcon)\b/.test(text) && !/lucide-react/.test(text)) signaler(24, f, null, "composant Sparkle(s)");
    if (/✨/.test(text)) signaler(24, f, null, "✨ dans le texte");
    if (/\bneon\b/i.test(text) || /#(?:00ff[0-9a-f]{2}|ff00[0-9a-f]{2}|[0-9a-f]{2}ff00|39ff14|0ff\b|f0f\b)/i.test(text)) signaler(29, f, null, "couleur néon (#00ff…, #ff00…, « neon »)");
    if (composant && fondSombre && /\btext-(fuchsia|cyan|lime)-(300|400)\b/.test(text)) signaler(29, f, null, "texte fuchsia/cyan/lime sur fond sombre");
    for (const m of text.matchAll(/\bbg-(blue|pink|green|yellow|purple|indigo|rose|sky|emerald|amber|violet|orange)-(50|100)\b/g)) pastels.add(m[0]);

    // Ligne par ligne.
    const lignes = text.split("\n");
    let enBlocCode = false; // blocs ``` d'un Markdown : code ou texte cité, pas de la copie
    for (let i = 0; i < lignes.length; i++) {
      const l = lignes[i];
      const num = i + 1;
      if (prose && /^\s*(```|~~~)/.test(l)) { enBlocCode = !enBlocCode; continue; }
      if (prose && enBlocCode) continue;
      const contexte = lignes.slice(Math.max(0, i - 40), i).join("\n");
      const hero = /\bhero\b|<header\b|<section\b/i.test(contexte + l);

      // Texte visible (prose entière ; copie extraite des composants).
      const copie = prose ? l : composant ? copieDeLigne(l) : "";
      if (copie) {
        if (EMOJI.test(copie)) signaler(7, f, num, `${readme ? "README" : "texte visible"} : ${copie.trim().slice(0, 60)}`);
        if (/—/.test(copie)) signaler(9, f, num, copie.trim().slice(0, 70));
        if (NON_X_MAIS_Y.some((re) => re.test(copie))) signaler(15, f, num, copie.trim().slice(0, 80));
        if (/^\s*[-*]?\s*[✓✔✅]/.test(copie) || /<Check(?:Circle|Icon)?\b/.test(l)) coches++;
      }
      if (!composant && !style && !prose) continue;

      // Dégradés (1, 4).
      if (/\bbg-gradient-to-\w+\b/.test(l)) {
        const from = l.match(new RegExp(`\\bfrom-${TEINTES}-\\d{2,3}\\b`));
        const to = l.match(new RegExp(`\\bto-${TEINTES}-\\d{2,3}\\b`));
        const via = /\bvia-\w+-\d{2,3}\b/.test(l);
        if (/\bbg-clip-text\b/.test(l) && (via || (from && to))) signaler(4, f, num, "bg-clip-text + dégradé multicolore");
        else if (from && to && from[0].split("-")[1] !== to[0].split("-")[1]) {
          if (hero) signaler(1, f, num, `${from[0]} → ${to[0]} dans un hero/section`);
          else avertir(1, f, num, `dégradé saturé hors hero (${from[0]} → ${to[0]}), à justifier`);
        }
      }
      if (style && /linear-gradient\(/.test(l)) {
        const stops = (l.match(/#[0-9a-f]{3,8}\b|hsl\(|rgb\(|\b(?:purple|violet|magenta|cyan|orange|pink|lime)\b/gi) ?? []).length;
        if (/background-clip\s*:\s*text/.test(contexte + l) && stops >= 3) signaler(4, f, num, "background-clip: text + dégradé à trois teintes");
        else if (stops >= 2) avertir(1, f, num, `linear-gradient à ${stops} teintes, dégradé violent probable`);
      }
      if (/\bbackdrop-blur(-\w+)?\b/.test(l) && /\bbg-(white|black)\/(5|10|20|30)\b/.test(l)) signaler(8, f, num, "backdrop-blur + fond translucide");
      if (style && /backdrop-filter\s*:\s*blur/.test(l) && /rgba\(\s*(255|0)\s*,\s*(255|0)\s*,\s*(255|0)\s*,\s*0\.[0-3]/.test(contexte.slice(-300) + l)) signaler(8, f, num, "backdrop-filter blur + fond translucide");
      if (/\bborder-l-4\b/.test(l) && new RegExp(`\\bborder-${TEINTES}-\\d{2,3}\\b`).test(l)) signaler(11, f, num, "border-l-4 coloré");
      if (/\brounded-full\b/.test(l) && /\bblur-(2xl|3xl)\b/.test(l)) signaler(22, f, num, "rounded-full + blur-3xl (orbe décoratif)");
      if (/dot-grid|bg-dot\b|dots?-pattern|bg-\[radial-gradient\(|radial-gradient\([^)]*(circle|#[0-9a-f]{3,8})[^)]*\)\s*[0-9.]+px\s+[0-9.]+px/i.test(l)) signaler(23, f, num, "motif de points");
      if (/\bArrow(Right|UpRight|LongRight)\b/.test(l) && /group-hover:translate-x/.test(lignes.slice(Math.max(0, i - 2), i + 3).join(" "))) signaler(25, f, num, "ArrowRight + group-hover:translate-x");
      if (/\bgrid-cols-3\b/.test(l) && /<h[1-3]\b[^>]*>[^<]*(features?|fonctionnalit|why |pourquoi|avantages|services|benefits|ce que|what we)/i.test(contexte)) signaler(6, f, num, "grid-cols-3 sous un titre Fonctionnalités / Pourquoi / Services");
      const nbOmbres = (l.match(/\bshadow-(lg|xl|2xl)\b/g) ?? []).length + (style && /box-shadow\s*:[^;]*\b\d{2,}px/.test(l) ? 1 : 0);
      if (nbOmbres) parFichier(ombres, rel(f), nbOmbres);
      const nbCoins = (l.match(/\brounded-(2xl|3xl)\b/g) ?? []).length + (style && /border-radius\s*:\s*(?:(?:1[6-9]|[2-9]\d)px|(?:[1-9](?:\.\d+)?|\d{2,})rem)/.test(l) ? 1 : 0);
      if (nbCoins) parFichier(coins, rel(f), nbCoins);
      const nbHover = (l.match(/\bhover:(?:scale-1\d\d|-translate-y-\d|translate-y-\d|rotate-\d)/g) ?? []).length;
      if (nbHover) parFichier(hovers, rel(f), nbHover);
    }
  }

  // Comptages à l'échelle du projet.
  const somme = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  seuil(5, somme(ombres), 6, tops(ombres), "ombres portées larges (shadow-lg/xl/2xl, box-shadow > 10px)");
  seuil(19, somme(coins), 10, tops(coins), "rounded-2xl/3xl ou border-radius ≥ 16px");
  seuil(28, somme(hovers), 8, tops(hovers), "hover:scale / translate / rotate");
  if (coches >= 3) signaler(16, null, null, `${coches} puces à coche (✓ ✔ ✅ ou <Check/>)`);
  if (pastels.size >= 3) signaler(30, null, null, `${pastels.size} teintes pastel (${[...pastels].slice(0, 4).join(", ")})`);
  if (fondSombre && accentViolet) signaler(20, null, null, "fond noir/zinc-950 + accents violet/fuchsia");
  if (aDesDonnees && !aSquelette) signaler(21, null, null, "données chargées (fetch, useQuery, supabase, prisma…) sans Skeleton ni animate-pulse");

  // Hero sans visuel réel (18) : test grossier, la revue visuelle tranche.
  const heroFile = ["src/app/page.tsx", "app/page.tsx", "src/pages/index.tsx", "pages/index.tsx", "index.html", "src/App.tsx"]
    .map((p) => join(proj, p)).find((p) => existsSync(p));
  if (heroFile && textes.has(heroFile)) {
    const tout = textes.get(heroFile);
    const tete = tout.split("\n").slice(0, 120).join("\n");
    if (!/<(img|Image|video|iframe|picture)\b/.test(tete) && /pricing|dashboard|sign ?up|login|essai|inscription/i.test(tout)) {
      signaler(18, heroFile, null, "hero d'app sans image, vidéo ni capture du produit (à confirmer visuellement)");
    }
  }

  // 33 : un fichier cité dans le contenu mais absent de public/ laisse un cadre vide ou une image
  // muette en production. Mécanisable, et c'est le défaut le plus visible d'une page livrée.
  const servis = new Set();
  for (const base of ["public", "static", "assets"]) {
    const racine = join(proj, base);
    if (!existsSync(racine)) continue;
    const empiler = (d, prefixe) => {
      let entrees;
      try { entrees = readdirSync(d, { withFileTypes: true }); } catch { return; }
      for (const e of entrees) {
        if (e.name.startsWith(".")) continue;
        const chemin = `${prefixe}/${e.name}`;
        if (e.isDirectory()) empiler(join(d, e.name), chemin);
        else servis.add(chemin.toLowerCase());
      }
    };
    empiler(racine, "");
  }
  if (servis.size) {
    const cites = new Map();
    const REF = /(?:src|href|poster|data-src|content)\s*=\s*["'](\/[^"'?#]+\.[a-z0-9]{2,5})["']|url\(\s*["']?(\/[^"')?#]+\.[a-z0-9]{2,5})["']?\s*\)/gi;
    for (const [f, text] of textes) {
      for (const m of text.matchAll(REF)) {
        const ref = (m[1] ?? m[2] ?? "").toLowerCase();
        if (!ref || /^\/(api|_next)\//.test(ref)) continue;
        if (!cites.has(ref)) cites.set(ref, f);
      }
    }
    for (const [ref, f] of cites) {
      if (!servis.has(ref)) signaler(33, f, null, `« ${ref} » est cité mais absent de public/ : cadre vide en production`);
    }
  }

  // 34 : sur un site sombre, le surlignage tactile par défaut pose un pavé clair à chaque appui.
  if (fondSombre && !textesContiennent(textes, /-webkit-tap-highlight-color/)) {
    signaler(34, null, null, "fond sombre sans -webkit-tap-highlight-color : pavé clair au doigt sur mobile");
  }

  // 35 : un bouton doit dire ce qui se passe quand on clique. « Solution → », « En savoir plus »
  // n'engagent à rien et se retrouvent sur toutes les pages générées. Une occurrence peut être
  // légitime ; c'est la répétition qui trahit le gabarit, d'où le seuil.
  const CTA_VIDE = /(?:^|>)\s*(?:→\s*)?(en savoir plus|learn more|discover|découvrir|get started|commencer|explorer?|read more|lire la suite|voir plus|see more|click here|cliquez ici|solutions?|essayer|try it)\s*(?:→|->|»|&rarr;|&gt;)?\s*(?:<|$)/gi;
  const ctasVides = new Map();
  for (const [f, text] of textes) {
    if (!EXT_COMPOSANT.has(extname(f)) && !EXT_PROSE.has(extname(f))) continue;
    for (const m of text.matchAll(CTA_VIDE)) {
      const libelle = m[1].toLowerCase();
      if (!ctasVides.has(libelle)) ctasVides.set(libelle, f);
    }
  }
  if (ctasVides.size >= 2) {
    const [, premier] = [...ctasVides][0];
    signaler(35, premier, null, `${ctasVides.size} libellés d'action vides (${[...ctasVides.keys()].slice(0, 4).join(", ")}) : un bouton dit ce qu'il fait`);
  }

  // 39 : « France \u00b7 2026 » posé en surtitre d'un hero. Un pays et un millésime ne disent rien
  // que le reste de la page ne dise déjà, et la tournure revient sur quantité de pages générées.
  //
  // Première version écrite le 2026-10-31 : elle exigeait un `<h1>` à moins de 600 signes. Elle
  // passait les fixtures et ratait le vrai cas, où la mention vivait dans `lib/content.ts`, loin
  // de tout titre (règle R95). On cherche donc le littéral partout, en le contraignant : la chaîne
  // entière vaut « Mot(s) séparateur Année », et le séparateur n'est jamais un tiret, sinon les
  // clés de citation du genre `KC-STAR-STYLE-1915` se déclenchent. Avertissement, parce qu'une
  // date d'événement informe et reste légitime.
  const SURTITRE_LIEU_ANNEE =
    /(["'`>])\s*([\p{Lu}][\p{L}'\u2019]{1,14}(?:[\s-][\p{L}'\u2019]{1,14}){0,2})\s*[\u00b7\u2022|,\u2013\u2014]\s*((?:19|20)\d{2})\s*(["'`<])/gu;
  for (const [f, text] of textes) {
    const ext = extname(f);
    if (!EXT_COMPOSANT.has(ext) && !EXT_CODE.has(ext)) continue;
    for (const m of text.matchAll(SURTITRE_LIEU_ANNEE)) {
      // Une ligne de pied de page porte sa marque de droits : elle, c'est une date de publication.
      const autour = text.slice(Math.max(0, m.index - 160), m.index + 160);
      if (/\u00a9|copyright|tous droits|all rights/i.test(autour)) continue;
      const ligne = text.slice(0, m.index).split("\n").length;
      signaler(39, f, ligne, `« ${m[2]} \u00b7 ${m[3]} » : un lieu et un millésime au-dessus d'un titre n'informent pas`);
      break;
    }
  }

  // 36 n'a volontairement pas de détecteur. Un comptage de mots sur le h1 a été écrit puis retiré
  // le 2026-10-30 : il relevait « Les pièces de votre dossier, et celles qu'un bailleur ne peut pas
  // demander » (Terouva, 14 mots), qui est un bon titre, et ratait « Designed with your body's
  // natural biological processes in mind. » (9 mots), qui est le mauvais exemple du reel d'origine.
  // Ce n'est pas la longueur qui trahit, c'est le flou : la lecture reste humaine.

  // 40 : des coordonnees d'exemple laissees en production. C'est le defaut le plus couteux de la
  // liste : il fait perdre un client reel. Les motifs sont ceux des generateurs de gabarits.
  // Le numéro français d'exemple ne compte QUE s'il porte ses séparateurs. La suite nue
  // « 0123456789 » apparaît dans les tables de caractères des polyfills, et le détecteur criait
  // vingt-six fois sur un projet sain (R95, relevé le 2026-11-11).
  const CONTACT_FACTICE = /\b(?:123\s+Main\s+(?:St|Street)|1234\s+Elm|(?:\+1[-\s]?)?\(?555\)?[-.\s]?\d{3}[-.\s]?\d{4}|0[-.\s]1[-.\s]?23[-.\s]?45[-.\s]?67[-.\s]?89|01[-.\s]23[-.\s]45[-.\s]67[-.\s]89|(?:contact|hello|info|email|name)@(?:example|acme|yourcompany|company|domain|test)\.(?:com|fr|org)|votre@email\.|John\s+Doe|Jane\s+Doe|Acme\s+(?:Inc|Corp|SARL))\b/i;
  for (const [f, text] of textes) {
    const ext = extname(f);
    if (!EXT_COMPOSANT.has(ext) && !EXT_PROSE.has(ext) && !EXT_CODE.has(ext)) continue;
    // Une fixture ou un jeu de données de démonstration a le droit d'en contenir. Le test porte
    // sur le chemin RELATIF au projet audité : sur le chemin absolu, le dossier de fixtures de
    // BONDS lui-même excluait toute la fixture et le détecteur ne se déclenchait jamais.
    if (/(?:^|\/)(?:tests?|fixtures?|__tests__|mocks?|stories|demo|exemples?)\//i.test(rel(f))) continue;
    const m = CONTACT_FACTICE.exec(text);
    if (m) signaler(40, f, text.slice(0, m.index).split("\n").length, `« ${m[0]} » : coordonnée d'exemple laissée en place`);
  }

  // 41 : un formulaire de page vitrine qui demande plus de six champs fait fuir. Le seuil vient
  // du reel ; il se discute, mais il attrape le formulaire de contact a douze champs.
  for (const [f, text] of textes) {
    if (!EXT_COMPOSANT.has(extname(f))) continue;
    for (const bloc of text.matchAll(/<form\b[\s\S]{0,6000}?<\/form>/gi)) {
      const champs = (bloc[0].match(/<(?:input|select|textarea)\b/gi) ?? [])
        .length - (bloc[0].match(/type=["'](?:hidden|submit|button)["']/gi) ?? []).length;
      if (champs > 6) {
        signaler(41, f, text.slice(0, bloc.index).split("\n").length, `formulaire à ${champs} champs : chaque champ en plus coûte des envois`);
        break;
      }
    }
  }

  // 42 : un gestionnaire de clic sur une div ou un span. La souris marche, le clavier non, et
  // aucun lecteur d'ecran ne l'annonce. Un bouton ou un lien fait le meme travail correctement.
  for (const [f, text] of textes) {
    if (!EXT_COMPOSANT.has(extname(f))) continue;
    for (const m of text.matchAll(/<(div|span|li)\b([^>]{0,300}?)onClick=/gi)) {
      if (/role=|tabIndex|onKeyDown|onKeyUp|onKeyPress/i.test(m[2])) continue;
      signaler(42, f, text.slice(0, m.index).split("\n").length, `<${m[1]}> avec onClick sans role ni tabIndex : inatteignable au clavier`);
      break;
    }
  }

  // 43 : des valeurs d'espacement arbitraires et toutes differentes. Une echelle existe ; quand
  // on la contourne dix fois avec des pixels au jugé, le rythme de la page se voit partir.
  const arbitraires = new Map();
  for (const [f, text] of textes) {
    if (!EXT_COMPOSANT.has(extname(f))) continue;
    for (const m of text.matchAll(/\b[mp][trblxy]?-\[(\d{1,3})px\]/g)) {
      const v = m[1];
      if (!arbitraires.has(v)) arbitraires.set(v, f);
    }
  }
  if (arbitraires.size >= 8) {
    const [, premier] = [...arbitraires][0];
    signaler(43, premier, null, `${arbitraires.size} valeurs d'espacement arbitraires différentes : l'échelle n'est plus tenue`);
  }

  // 44 et 45 n'ont pas de detecteur. « shadcn laisse par defaut » se juge a l'oeil sur une
  // capture, et le contraste d'un mode sombre se mesure sur le rendu, pas sur la source : les
  // jetons passent par des variables CSS que le detecteur ne resout pas (R95).

  // Légal (26, 27) : bloquant seulement si le site collecte des données.
  if (aMarkup) {
    const legal = (n, msg) => (collecte ? signaler(n, null, null, msg) : avertir(n, null, null, msg));
    if (!aCgu) legal(26, collecte ? "formulaire, newsletter, analytique ou paiement détecté sans page ni lien CGU" : "aucune page ni lien CGU (pas de collecte détectée)");
    if (!aConfidentialite) legal(27, collecte ? "collecte détectée sans page ni lien de politique de confidentialité" : "aucune page ni lien de confidentialité (pas de collecte détectée)");
  }

  for (const [n, c] of Object.entries(compte)) {
    if (c > MAX_PAR_SIGNAL) r.avert(CATEGORIE, null, null, `[n°${n}] ${SIGNAUX[n]} : ${c - MAX_PAR_SIGNAL} occurrence(s) de plus non listée(s)`);
  }
  return compte;
}
