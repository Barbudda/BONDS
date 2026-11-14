#!/usr/bin/env node
// banque-media.mjs — fait le lien entre les recettes Higgsfield et les médias rangés dans la banque.
//
// Usage :
//   node scripts/banque-media.mjs --liste                 état de chaque recette (rangée ou non)
//   node scripts/banque-media.mjs --lots [taille]         découpe ce qui reste en lots (media/lots/lot-NN.md)
//        --packs a,b   seulement ces packs (fichiers media/lots/packs-NN.md)
//        --prefixe x   nom des fichiers de lots (défaut : lot, ou packs avec --packs)
//   node scripts/banque-media.mjs --prompt <packs|tout>   message prêt à coller dans Claude chat
//   node scripts/banque-media.mjs --ranger <fichier>      télécharge et range les médias listés
//   options : --dry-run (n'écrit rien), --ecraser (remplace un média déjà rangé), --help
//
// Pourquoi ce détour : depuis Claude Code, Higgsfield refuse les générations illimitées de l'essai
// (elles ne marchent que dans Claude chat, Cowork ou ChatGPT). On génère donc là-bas, on récupère
// les liens, et ce script les range ici avec la recette qui les a produits.
//
// Format du fichier à ranger : une ligne par média, « <id-recette> <url> » (espace ou tabulation).
// Les lignes vides et celles qui commencent par # sont ignorées. Exemple : banque/media/a-ranger.txt
//
// Pour chaque pack touché, le script écrit banque/media/<pack>/ : les fichiers, meta.json,
// README.md et demo.html (planche). Lancer ensuite `npm run banque` pour mettre à jour la galerie.

import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join, extname } from "node:path";

import { P } from "./lib/paths.mjs";
import { log, parseArgs } from "./lib/log.mjs";

const args = parseArgs();
const DOSSIER = join(P.banque, "media");
const RECETTES = join(DOSSIER, "recettes.json");

if (args.help || (!args.liste && !args.prompt && !args.ranger && !args.lots)) {
  console.log(readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(1, 22).map((l) => l.replace(/^\/\/ ?/, "")).join("\n"));
  process.exit(args.help ? 0 : 1);
}

const R = JSON.parse(readFileSync(RECETTES, "utf8"));
const index = new Map();
for (const pack of R.packs) for (const r of pack.recettes) index.set(r.id, { pack, recette: r });

const EXT_MEDIA = [".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".svg", ".mp4", ".webm", ".mov", ".mp3", ".wav"];
const fichierRange = (packId, id) => {
  const d = join(DOSSIER, packId);
  if (!existsSync(d)) return null;
  return readdirSync(d).find((f) => f.replace(extname(f), "") === id && EXT_MEDIA.includes(extname(f).toLowerCase())) || null;
};

const params = (pack, r) => ({ ...pack.defaut.params, ...(r.params || {}) });
const modele = (pack, r) => r.model || pack.defaut.model;
const typeDe = (pack, r) => r.type || pack.defaut.type;
const promptComplet = (pack, r) => (pack.style ? `${r.prompt} ${R.style_commun[pack.style]}` : r.prompt).trim();

// --liste ---------------------------------------------------------------------------------------
if (args.liste) {
  let total = 0, ranges = 0;
  for (const pack of R.packs) {
    log.h(`${pack.id} — ${pack.titre}`);
    for (const r of pack.recettes) {
      total++;
      const f = fichierRange(pack.id, r.id);
      if (f) ranges++;
      console.log(`  ${f ? "✔" : "·"} ${r.id.padEnd(22)} ${modele(pack, r).padEnd(16)} ${f || ""}`);
    }
  }
  console.log(`\n  ${ranges}/${total} médias rangés`);
  process.exit(0);
}

// Message à coller dans Claude chat pour une liste de recettes ------------------------------------
function message(items, titre) {
  const lignes = [];
  if (titre) lignes.push(`# ${titre}`, "");
  lignes.push(
    "Utilise Higgsfield avec mes générations illimitées de l'essai (use_unlim: true) pour produire les médias ci-dessous.",
    "L'essai autorise une image et une vidéo en même temps : lance une vidéo, puis les images pendant qu'elle se calcule. Pour chaque recette : le modèle et les paramètres indiqués, le prompt tel quel, aucune variante.",
    "Si une recette échoue, passe à la suivante et note-la. Quand tout est fini, réponds UNIQUEMENT avec un bloc de code qui contient une ligne par média réussi au format :",
    "<id> <url du fichier>",
    "puis la liste des recettes échouées.",
    ""
  );
  for (const { pack, r } of items) {
    lignes.push(`- id: ${r.id} | ${typeDe(pack, r)} | modèle: ${modele(pack, r)} | paramètres: ${JSON.stringify(params(pack, r))}`);
    lignes.push(`  prompt: ${promptComplet(pack, r)}`);
  }
  return lignes.join("\n") + "\n";
}
const aFaire = (packs) => packs.flatMap((pack) => pack.recettes.filter((r) => args.ecraser || !fichierRange(pack.id, r.id)).map((r) => ({ pack, r })));

// --prompt --------------------------------------------------------------------------------------
if (args.prompt) {
  const voulu = args.prompt === true || args.prompt === "tout" ? R.packs.map((p) => p.id) : String(args.prompt).split(",");
  const packs = R.packs.filter((p) => voulu.includes(p.id));
  if (!packs.length) { log.err(`aucun pack « ${args.prompt} » (packs : ${R.packs.map((p) => p.id).join(", ")})`); process.exit(1); }
  console.log(message(aFaire(packs)));
  process.exit(0);
}

// --lots -----------------------------------------------------------------------------------------
// Découpe tout ce qui reste à générer en lots d'une conversation chacun. Une conversation Claude
// chat tient sans peine une douzaine d'appels ; au-delà elle ralentit et finit par se couper.
// Chaque lot mêle vidéos et images pour occuper les deux files de l'essai en même temps.
if (args.lots) {
  const taille = args.lots === true ? 12 : Number(args.lots) > 0 ? Number(args.lots) : 12;
  const voulus = args.packs ? String(args.packs).split(",").map((x) => x.trim()) : null;
  const inconnus = (voulus || []).filter((id) => !R.packs.some((p) => p.id === id));
  if (inconnus.length) { log.err(`pack(s) inconnu(s) : ${inconnus.join(", ")}`); process.exit(1); }
  const prefixe = String(args.prefixe || (voulus ? "packs" : "lot")).replace(/[^a-z0-9-]/gi, "");
  const restants = aFaire(voulus ? R.packs.filter((p) => voulus.includes(p.id)) : R.packs);
  const videos = restants.filter((x) => typeDe(x.pack, x.r) === "video");
  const images = restants.filter((x) => typeDe(x.pack, x.r) !== "video");
  const nbLots = Math.ceil(restants.length / taille);
  const lots = Array.from({ length: nbLots }, () => []);
  // Vidéos réparties d'abord à parts égales, images ensuite pour remplir.
  videos.forEach((x, i) => lots[i % nbLots].push(x));
  let k = 0;
  for (const x of images) {
    while (lots[k % nbLots].length >= taille) k++;
    lots[k % nbLots].push(x); k++;
  }
  const dossierLots = join(DOSSIER, "lots");
  if (!args["dry-run"]) {
    mkdirSync(dossierLots, { recursive: true });
    for (const f of readdirSync(dossierLots)) if (f.startsWith(prefixe + "-") && /-\d+\.md$/.test(f)) rmSync(join(dossierLots, f));
  }
  lots.forEach((lot, i) => {
    lot.sort((a, b) => (typeDe(b.pack, b.r) === "video") - (typeDe(a.pack, a.r) === "video"));
    const nom = `${prefixe}-${String(i + 1).padStart(2, "0")}.md`;
    const nv = lot.filter((x) => typeDe(x.pack, x.r) === "video").length;
    if (!args["dry-run"]) writeFileSync(join(dossierLots, nom), message(lot, `Lot ${i + 1} sur ${nbLots} : ${lot.length} médias dont ${nv} vidéo(s)`));
    log.info(`${nom} : ${lot.length} médias, ${nv} vidéo(s)`);
  });
  log.ok(`${restants.length} recettes restantes en ${nbLots} lots dans media/lots/`);
  process.exit(0);
}

// --ranger --------------------------------------------------------------------------------------
const source = String(args.ranger);
if (!existsSync(source)) { log.err(`fichier introuvable : ${source}`); process.exit(1); }
const demandes = readFileSync(source, "utf8").split(/\r?\n/)
  .map((l) => l.trim()).filter((l) => l && !l.startsWith("#"))
  .map((l) => { const [id, url] = l.split(/\s+/); return { id, url }; });

const EXT_TYPE = { "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp", "image/avif": ".avif", "image/gif": ".gif", "image/svg+xml": ".svg", "video/mp4": ".mp4", "video/webm": ".webm", "video/quicktime": ".mov", "audio/mpeg": ".mp3", "audio/wav": ".wav" };
const touches = new Set();
let ok = 0, ko = 0;

for (const { id, url } of demandes) {
  const trouve = index.get(id);
  if (!trouve) { log.warn(`${id} : recette inconnue, ignorée`); ko++; continue; }
  if (!/^https:\/\//.test(url || "")) { log.warn(`${id} : URL absente ou non https, ignorée`); ko++; continue; }
  const { pack } = trouve;
  const deja = fichierRange(pack.id, id);
  if (deja && !args.ecraser) { log.info(`${id} : déjà rangé (${deja}), --ecraser pour remplacer`); continue; }
  if (args["dry-run"]) { log.info(`${id} : serait téléchargé dans media/${pack.id}/`); touches.add(pack.id); continue; }
  try {
    const rep = await fetch(url, { redirect: "follow" });
    if (!rep.ok) throw new Error(`HTTP ${rep.status}`);
    const type = (rep.headers.get("content-type") || "").split(";")[0].trim();
    let ext = EXT_TYPE[type] || extname(new URL(url).pathname).toLowerCase();
    if (!EXT_MEDIA.includes(ext)) throw new Error(`type de fichier inattendu (${type || "inconnu"})`);
    if (ext === ".jpeg") ext = ".jpg";
    const buf = Buffer.from(await rep.arrayBuffer());
    const d = join(DOSSIER, pack.id);
    mkdirSync(d, { recursive: true });
    if (deja && deja !== id + ext) { /* l'ancien fichier d'une autre extension reste : signalé */ log.warn(`${id} : ${deja} conservé à côté du nouveau fichier`); }
    writeFileSync(join(d, id + ext), buf);
    log.ok(`${id} → media/${pack.id}/${id}${ext} (${(buf.length / 1024).toFixed(0)} ko)`);
    touches.add(pack.id); ok++;
  } catch (e) {
    log.err(`${id} : ${e.message}`); ko++;
  }
}

// Fiche, notice et planche de chaque pack touché, régénérées depuis le disque.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
for (const packId of touches) {
  if (args["dry-run"]) continue;
  const pack = R.packs.find((p) => p.id === packId);
  const d = join(DOSSIER, packId);
  const ranges = pack.recettes.map((r) => ({ r, f: fichierRange(packId, r.id) })).filter((x) => x.f);
  const premiereImage = ranges.find((x) => /\.(png|jpe?g|webp|avif|gif|svg)$/i.test(x.f));
  const meta = {
    id: `media/${packId}`,
    titre: pack.titre,
    categorie: "media",
    resume: pack.usage,
    tags: ["généré", "higgsfield", typeDe(pack, pack.recettes[0]), packId],
    fichiers: ranges.map((x) => x.f),
    dependances: [],
    vignette: premiereImage ? premiereImage.f : undefined,
    reglages: [{ nom: "recettes.json → packs." + packId, defaut: modele(pack, pack.recettes[0]), effet: "modèle, paramètres et prompts pour régénérer ou décliner" }],
    source: "généré avec Higgsfield (recettes dans banque/media/recettes.json)",
    licence: "à vérifier selon les conditions Higgsfield du compte au moment de la génération ; créditer « image générée » si publié",
    statut: "non-testé",
    cree: new Date().toISOString().slice(0, 10),
  };
  writeFileSync(join(d, "meta.json"), JSON.stringify(meta, null, 2) + "\n");

  const readme = [
    `# ${pack.titre}`,
    "",
    "## Ce que ça fait",
    "",
    pack.usage,
    "",
    "## Intégration",
    "",
    typeDe(pack, pack.recettes[0]) === "video"
      ? "```html\n<video autoplay muted loop playsinline preload=\"metadata\" poster=\"poster.jpg\">\n  <source src=\"" + (ranges[0]?.f || "boucle.mp4") + "\" type=\"video/mp4\">\n</video>\n```\n\nRecompresser avant production (HandBrake, H.264, CRF 26, sans piste audio) et extraire un poster.\nEn `prefers-reduced-motion: reduce`, ne pas lancer la lecture : afficher le poster."
      : "```html\n<img src=\"" + (ranges[0]?.f || "image.png") + "\" alt=\"\" width=\"2048\" height=\"2048\" loading=\"lazy\" decoding=\"async\">\n```\n\nConvertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.",
    "",
    "## Réglages",
    "",
    "Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt " + packId + "`.",
    "",
    "| Fichier | Modèle | Prompt |",
    "|---|---|---|",
    ...ranges.map(({ r, f }) => `| \`${f}\` | ${modele(pack, r)} | ${r.prompt.replace(/\|/g, "\\|")} |`),
    "",
    "## Accessibilité et mouvement réduit",
    "",
    "Décoratif par défaut (`alt=\"\"`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.",
    "",
  ].join("\n");
  writeFileSync(join(d, "README.md"), readme);

  const cartes = ranges.map(({ r, f }) => {
    const media = /\.(mp4|webm|mov)$/i.test(f)
      ? `<video src="${esc(f)}" muted loop playsinline preload="metadata" onmouseenter="this.play()" onmouseleave="this.pause()"></video>`
      : `<img src="${esc(f)}" alt="" loading="lazy">`;
    return `<figure>${media}<figcaption><code>${esc(r.id)}</code> ${esc(r.prompt)}</figcaption></figure>`;
  }).join("\n    ");
  const demo = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(pack.titre)}</title>
  <link rel="stylesheet" href="../../socle/demo.css">
  <script src="../../socle/demo.js" defer></script>
  <style>
    .planche { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: var(--e-5); padding: var(--e-6) var(--gouttiere); }
    figure { margin: 0; }
    figure img, figure video { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: var(--r-m); background: var(--c-surface); }
    figcaption { font-size: var(--t-xs); color: var(--c-texte-doux); margin-top: var(--e-2); line-height: 1.45; }
    figcaption code { color: var(--c-texte); font-family: var(--f-mono); }
  </style>
</head>
<body>
  <main class="planche">
    ${cartes}
  </main>
</body>
</html>
`;
  writeFileSync(join(d, "demo.html"), demo);
  log.ok(`pack ${packId} : ${ranges.length} média(s), fiche et planche régénérées`);
}

if (!args["dry-run"] && touches.size) log.info("Lancer maintenant : npm run banque");
log.info(`${ok} rangé(s), ${ko} en échec`);
process.exit(ko && !ok ? 1 : 0);
