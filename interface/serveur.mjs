#!/usr/bin/env node
// interface/serveur.mjs — La galaxie : interface locale pour explorer BONDS et équiper les projets.
//
// Serveur node:http sans dépendance, lié à 127.0.0.1. Il sert la page (interface/public), les
// fichiers de la banque (démos, médias, avec Range pour les vidéos), des vignettes réduites des
// PNG, une API JSON en lecture, et lance les scripts de BONDS d'une liste blanche fermée
// (interface/lib/commandes.mjs) en renvoyant leur sortie au fil de l'eau.
//
// Usage : npm run interface [-- --port=4317]

import { createServer } from "node:http";
import { createReadStream, statSync, existsSync } from "node:fs";
import { join, resolve, extname, sep } from "node:path";
import { P } from "../scripts/lib/paths.mjs";
import { parseArgs } from "../scripts/lib/log.mjs";
import { vignette } from "./lib/png.mjs";
import * as D from "./lib/donnees.mjs";
import { preparer, lancer, enClair, listeActions, occupe } from "./lib/commandes.mjs";
import * as Maillon from "./lib/maillon.mjs"; // bras Automatisations (ADR 0003)
import * as Pilote from "../scripts/lib/pilote.mjs"; // missions confiées à Claude (/bonds pilote)

const args = parseArgs();
if (args.help) {
  console.log(`Usage : npm run interface [-- --port=<n>]

Lance la galaxie BONDS sur http://127.0.0.1:<port> (4317 par défaut).
Lit bonds.manifest.json, banque/registre.json, core/loadouts, core/poles et les bonds-lock.json
des projets du Bureau. Les actions qui écrivent dans un projet demandent de taper son nom.
Ctrl+C pour arrêter.`);
  process.exit(0);
}
const PORT = Number(args.port ?? process.env.BONDS_PORT ?? 4317);
const HOTE = "127.0.0.1";
const MARQUE_FIN = "\n@@bonds-fin:";

const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".md": "text/plain; charset=utf-8",
  ".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".mp4": "video/mp4", ".webm": "video/webm",
  ".woff2": "font/woff2", ".glb": "model/gltf-binary", ".ico": "image/x-icon",
};

/** Résout un chemin sous une racine, ou null s'il en sort. */
function sous(racine, rel) {
  const r = resolve(racine);
  const p = resolve(r, "." + sep + decodeURIComponent(rel).replace(/^\/+/, ""));
  const norm = (s) => s.toLowerCase();
  return norm(p) === norm(r) || norm(p).startsWith(norm(r + sep)) ? p : null;
}

function json(res, code, data) {
  const corps = JSON.stringify(data);
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(corps);
}

function servirFichier(req, res, chemin, { cache = "no-cache" } = {}) {
  let st;
  try { st = statSync(chemin); } catch { return json(res, 404, { erreur: "introuvable" }); }
  if (st.isDirectory()) {
    const index = join(chemin, "index.html");
    return existsSync(index) ? servirFichier(req, res, index, { cache }) : json(res, 404, { erreur: "introuvable" });
  }
  const type = TYPES[extname(chemin).toLowerCase()] ?? "application/octet-stream";
  const plage = req.headers.range && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
  if (plage) {
    const debut = plage[1] ? Number(plage[1]) : Math.max(0, st.size - Number(plage[2]));
    const fin = plage[1] && plage[2] ? Math.min(Number(plage[2]), st.size - 1) : st.size - 1;
    if (debut >= st.size || debut > fin) { res.writeHead(416, { "Content-Range": `bytes */${st.size}` }); return res.end(); }
    res.writeHead(206, { "Content-Type": type, "Content-Length": fin - debut + 1, "Content-Range": `bytes ${debut}-${fin}/${st.size}`, "Accept-Ranges": "bytes", "Cache-Control": cache });
    return createReadStream(chemin, { start: debut, end: fin }).pipe(res);
  }
  res.writeHead(200, { "Content-Type": type, "Content-Length": st.size, "Accept-Ranges": "bytes", "Cache-Control": cache });
  if (req.method === "HEAD") return res.end();
  createReadStream(chemin).pipe(res);
}

function lireCorps(req) {
  return new Promise((ok, ko) => {
    let s = "";
    req.setEncoding("utf8");
    req.on("data", (c) => { s += c; if (s.length > 64_000) { ko(new Error("corps trop gros")); req.destroy(); } });
    req.on("end", () => { try { ok(s ? JSON.parse(s) : {}); } catch { ko(new Error("JSON invalide")); } });
  });
}

/** Garde-fous HTTP : seul l'hôte local est servi, et les POST viennent de la page elle-même. */
function hoteAccepte(req) {
  const h = (req.headers.host ?? "").toLowerCase();
  return h === `${HOTE}:${PORT}` || h === `localhost:${PORT}`;
}

async function api(req, res, url) {
  const q = url.searchParams;
  switch (url.pathname) {
    case "/api/etat": return json(res, 200, { ...D.etat(), actions: listeActions(), occupe: occupe() });
    case "/api/maillon": return json(res, 200, await Maillon.etat());
    case "/api/assets": return json(res, 200, D.assetsLegers());
    case "/api/asset": {
      const a = D.assetDetail(q.get("id") ?? "");
      return a ? json(res, 200, a) : json(res, 404, { erreur: "asset inconnu" });
    }
    case "/api/banque": return json(res, 200, D.pieces());
    case "/api/piece": {
      const p = D.piece(q.get("id") ?? "");
      return p ? json(res, 200, p) : json(res, 404, { erreur: "pièce inconnue" });
    }
    case "/api/loadouts": return json(res, 200, D.loadoutsEtPoles());
    case "/api/projets": return json(res, 200, D.projets({ frais: q.has("frais") }));
    case "/api/pilote": {
      if (req.method === "GET") return json(res, 200, { demandes: Pilote.lireFile().slice(-40).reverse() });
      if (req.method !== "POST") return json(res, 405, { erreur: "GET ou POST attendu" });
      if (req.headers["x-bonds"] !== "interface") return json(res, 403, { erreur: "en-tête X-Bonds manquant" });
      try {
        const c = await lireCorps(req);
        if (c.annuler) {
          const d = Pilote.trouver(String(c.annuler));
          if (!d || d.statut !== "en-attente") throw new Error("Seule une mission en attente s'annule ici.");
          return json(res, 200, Pilote.marquer(d.id, "annulee"));
        }
        let projet, chemin;
        if (c.type === "nouveau") {
          projet = String(c.projet ?? "").trim();
          const pb = Pilote.nomNouveauInvalide(projet);
          if (pb) throw new Error(pb);
          chemin = join(P.desktop, projet);
        } else {
          const p = D.projetParNom(String(c.projet ?? ""));
          if (!p) throw new Error(`Projet inconnu : « ${c.projet} » (seuls les dossiers du Bureau sont acceptés).`);
          ({ nom: projet, chemin } = p);
        }
        return json(res, 200, Pilote.ajouter({ type: c.type === "nouveau" ? "nouveau" : "projet", projet, chemin, intention: c.intention }));
      } catch (e) { return json(res, 400, { erreur: e.message }); }
    }
    case "/api/executer": {
      if (req.method !== "POST") return json(res, 405, { erreur: "POST attendu" });
      if (req.headers["x-bonds"] !== "interface") return json(res, 403, { erreur: "en-tête X-Bonds manquant" });
      let prep;
      try { prep = preparer(await lireCorps(req)); } catch (e) { return json(res, 400, { erreur: e.message }); }
      if (occupe()) return json(res, 409, { erreur: `Une commande tourne déjà : ${occupe()}` });
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
      res.write(`$ ${enClair(prep)}\n\n`);
      lancer(prep, (t) => res.write(t), (code) => { D.invaliderProjets(); res.end(`${MARQUE_FIN}${code}@@`); });
      return;
    }
    default: return json(res, 404, { erreur: "route inconnue" });
  }
}

const serveur = createServer(async (req, res) => {
  try {
    if (!hoteAccepte(req)) { res.writeHead(421); return res.end("Hôte refusé"); }
    const url = new URL(req.url, `http://${HOTE}:${PORT}`);
    if (url.pathname.startsWith("/api/")) return await api(req, res, url);
    if (url.pathname === "/vignette") {
      const original = sous(P.banque, url.searchParams.get("f") ?? "");
      const largeur = Math.min(2400, Math.max(64, Number(url.searchParams.get("l") ?? 640)));
      if (!original || !existsSync(original)) return json(res, 404, { erreur: "média introuvable" });
      const ext = extname(original).toLowerCase();
      const fichier = ext === ".png" ? vignette(original, largeur, P.interfaceCache) : original;
      return servirFichier(req, res, fichier, { cache: "max-age=3600" });
    }
    if (url.pathname.startsWith("/banque/")) {
      const f = sous(P.banque, url.pathname.slice("/banque/".length));
      return f ? servirFichier(req, res, f) : json(res, 403, { erreur: "hors banque" });
    }
    const f = sous(P.interfacePublic, url.pathname === "/" ? "index.html" : url.pathname);
    return f ? servirFichier(req, res, f) : json(res, 403, { erreur: "refusé" });
  } catch (e) {
    if (!res.headersSent) json(res, 500, { erreur: e.message });
    else res.end();
  }
});

serveur.on("error", (e) => {
  if (e.code === "EADDRINUSE") console.error(`Le port ${PORT} est pris : relance avec « npm run interface -- --port=<autre> ».`);
  else console.error(`Serveur arrêté : ${e.message}`);
  process.exit(1);
});

serveur.listen(PORT, HOTE, () => {
  console.log(`\n  BONDS · galaxie  →  http://${HOTE}:${PORT}\n`);
  console.log(`  Lecture : manifeste, registre de la banque, loadouts, pôles, projets de ${P.desktop.split(sep).join("/")}`);
  console.log("  Ctrl+C pour arrêter.\n");
});
