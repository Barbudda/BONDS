// interface/lib/commandes.mjs — Ce que l'interface a le droit de lancer.
//
// Liste blanche fermée : chaque action correspond à un script de BONDS avec des arguments
// construits ici, jamais une chaîne venue du navigateur. Le projet doit être l'un de ceux trouvés
// sur le Bureau, le loadout / pôle / pièce doivent exister. Toute action qui écrit dans un projet
// exige que le navigateur renvoie le nom exact du projet en confirmation.

import { spawn } from "node:child_process";
import { join, isAbsolute } from "node:path";
import { P } from "../../scripts/lib/paths.mjs";
import { projetParNom, loadoutsEtPoles, registre } from "./donnees.mjs";

const S = (nom) => join(P.root, "scripts", nom);

/** Description des actions : script, écriture ou non, constructeur d'arguments. */
const ACTIONS = {
  "equip-essai":    { titre: "equip --dry-run",           ecrit: false, projet: true, args: (c) => [S("equip.mjs"), c.chemin, "--dry-run", ...opt("loadout", c.loadout)] },
  "equip":          { titre: "equip --yes",               ecrit: true,  projet: true, args: (c) => [S("equip.mjs"), c.chemin, "--yes", ...opt("loadout", c.loadout)] },
  "pole-essai":     { titre: "equip --pole --dry-run",    ecrit: false, projet: true, args: (c) => [S("equip.mjs"), c.chemin, `--pole=${exiger(c.pole, "pôle")}`, "--dry-run"] },
  "pole":           { titre: "equip --pole --yes",        ecrit: true,  projet: true, args: (c) => [S("equip.mjs"), c.chemin, `--pole=${exiger(c.pole, "pôle")}`, "--yes"] },
  "update-essai":   { titre: "equip --update",            ecrit: false, projet: true, args: (c) => [S("equip.mjs"), c.chemin, "--update"] },
  "update":         { titre: "equip --update --force",    ecrit: true,  projet: true, args: (c) => [S("equip.mjs"), c.chemin, "--update", "--force"] },
  "inventaire":     { titre: "inventaire",                ecrit: true,  projet: true, args: (c) => [S("inventaire.mjs"), c.chemin] },
  "audit":          { titre: "audit",                     ecrit: false, projet: true, args: (c) => [S("audit.mjs"), c.chemin] },
  "banque-essai":   { titre: "banque-composer --dry-run", ecrit: false, projet: true, args: (c) => [S("banque-composer.mjs"), "--pieces", c.pieces.join(","), "--vers", c.vers, "--dry-run"] },
  "banque-emporter":{ titre: "banque-composer",           ecrit: true,  projet: true, args: (c) => [S("banque-composer.mjs"), "--pieces", c.pieces.join(","), "--vers", c.vers] },
  "manifest":       { titre: "npm run manifest",          ecrit: false, projet: false, args: () => [S("build-manifest.mjs")] },
  "banque":         { titre: "npm run banque",            ecrit: false, projet: false, args: () => [S("banque.mjs")] },
  "doctor":         { titre: "npm run doctor",            ecrit: false, projet: false, args: () => [S("doctor.mjs")] },
};

function opt(nom, val) { return val ? [`--${nom}=${val}`] : []; }
function exiger(v, quoi) { if (!v) throw new Error(`${quoi} manquant`); return v; }

export const listeActions = () => Object.fromEntries(Object.entries(ACTIONS).map(([k, a]) => [k, { titre: a.titre, ecrit: a.ecrit, projet: a.projet }]));

/** Valide une demande et renvoie { titre, argv } ou lève une erreur en français. */
export function preparer(demande) {
  const a = ACTIONS[demande?.action];
  if (!a) throw new Error(`Action inconnue : ${demande?.action}`);
  const ctx = {};
  if (a.projet) {
    const p = projetParNom(String(demande.projet ?? ""));
    if (!p) throw new Error(`Projet inconnu : « ${demande.projet} » (seuls les dossiers du Bureau sont acceptés).`);
    ctx.chemin = p.chemin;
    if (a.ecrit && demande.confirmation !== p.nom) {
      throw new Error(`Confirmation absente : tape exactement « ${p.nom} » pour autoriser l'écriture.`);
    }
  }
  const { loadouts, poles } = loadoutsEtPoles();
  if (demande.loadout) {
    if (!loadouts.some((l) => l.id === demande.loadout)) throw new Error(`Loadout inconnu : ${demande.loadout}`);
    ctx.loadout = demande.loadout;
  }
  if (demande.pole) {
    if (!poles.some((p) => p.id === demande.pole)) throw new Error(`Pôle inconnu : ${demande.pole}`);
    ctx.pole = demande.pole;
  }
  if (demande.action.startsWith("banque-")) {
    const ids = new Set(registre().pieces.map((p) => p.id));
    const pieces = Array.isArray(demande.pieces) ? demande.pieces.map(String) : [];
    if (!pieces.length) throw new Error("Panier vide.");
    const inconnues = pieces.filter((x) => !ids.has(x));
    if (inconnues.length) throw new Error(`Pièces inconnues : ${inconnues.join(", ")}`);
    const sous = String(demande.sousDossier ?? "").trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
    if (!sous || isAbsolute(sous) || sous.split("/").some((s) => s === ".." || s === "." || !/^[\w.\- ]+$/.test(s))) {
      throw new Error("Sous-dossier invalide : un chemin relatif simple, par exemple public/bq.");
    }
    ctx.pieces = pieces;
    ctx.vers = `${ctx.chemin}/${sous}`;
  }
  return { titre: a.titre, ecrit: a.ecrit, argv: a.args(ctx) };
}

let enCours = null;
export const occupe = () => enCours;

/**
 * Lance la commande et pousse sa sortie dans `ecrire(texte)`, puis appelle `fin(code)`.
 * Une seule commande à la fois : les scripts de BONDS écrivent dans les mêmes fichiers.
 */
export function lancer({ titre, argv }, ecrire, fin) {
  if (enCours) throw new Error(`Une commande tourne déjà : ${enCours}`);
  enCours = titre;
  const env = { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" };
  const enfant = spawn(process.execPath, argv, { cwd: P.root, env, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
  enfant.stdout.setEncoding("utf8");
  enfant.stderr.setEncoding("utf8");
  enfant.stdout.on("data", ecrire);
  enfant.stderr.on("data", ecrire);
  enfant.on("error", (e) => { ecrire(`\nImpossible de lancer la commande : ${e.message}\n`); });
  enfant.on("close", (code) => { enCours = null; fin(code ?? 1); });
  return enfant;
}

/** Ligne de commande lisible, à copier dans un terminal ouvert dans BONDS. */
export function enClair({ argv }) {
  const q = (s) => (/[\s'"]/.test(s) ? `"${s}"` : s);
  const [script, ...rest] = argv;
  const rel = script.replace(/\\/g, "/").replace(`${P.root.replace(/\\/g, "/")}/`, "");
  return `node ${rel} ${rest.map(q).join(" ")}`.trim();
}
