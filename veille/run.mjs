#!/usr/bin/env node
// veille/run.mjs — orchestre la veille sans clé : exécute chaque collecteur de `veille/sources/`
// l'un après l'autre, normalise les résultats, déduplique (sha1 de l'URL) contre `seen.json` et
// `rejets.json`, écrit un fichier par nouveauté dans `candidats/` et avance `state.json`.
//
// Aucun appel à une API IA : le tri intelligent se fait en session avec `/bonds veille`.
// Politesse réseau : 1 requête/s par hôte, User-Agent honnête, délai 20 s, une seule relance.

import { pathToFileURL } from "node:url";
import { join } from "node:path";
import { existsSync } from "node:fs";
import { P } from "../scripts/lib/paths.mjs";
import { readJson, writeJson, listFiles, ensureDir } from "../scripts/lib/fs.mjs";
import { sha1 } from "../scripts/lib/hash.mjs";
import { log, parseArgs } from "../scripts/lib/log.mjs";

export const USER_AGENT = "BONDS-veille/0.1 (+personal tech watch; contact: hugopoene74@gmail.com)";
const TIMEOUT_MS = 20_000;       // délai maximal par requête
const HOST_INTERVAL_MS = 1_000;  // au plus une requête par seconde et par hôte
const DEFAULT_DAYS = 7;          // fenêtre du premier passage (un collecteur peut exporter `firstRunDays`)
const KINDS = new Set(["skill", "mcp", "agent", "cli", "design", "plugin", "inconnu"]);

const HELP = `Usage : node veille/run.mjs [options]

Lance la veille sans clé : chaque collecteur de veille/sources/ est exécuté à la suite, les
nouveautés sont écrites dans veille/candidats/<date>-<slug>.json, puis state.json et seen.json
sont mis à jour. Rien n'est installé : le tri se fait ensuite en session avec /bonds veille.

Options :
  --only=<id,id>   n'exécute que ces collecteurs (ex. --only=mcp-registry,hn)
  --since=<ISO>    force la date de départ pour tous les collecteurs (ex. 2026-09-01)
  --limit=<n>      au plus n éléments traités par collecteur (pour tester)
  --dry-run        n'écrit rien (ni candidats, ni state.json, ni seen.json)
  --rescore        ne collecte rien : recalcule le score de tous les candidats existants
  --verbose        journalise chaque requête HTTP (utile pour vérifier la cadence)
  --help           affiche cette aide

Sans --since, la date de départ est le dernier passage du collecteur (state.json), ou
« maintenant − 7 jours » au premier passage (calibré pour une veille quotidienne).`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------------------------
// HTTP : cadence par hôte, User-Agent, délai, relance unique sur erreur transitoire.
// ---------------------------------------------------------------------------------------------

const nextAllowed = new Map(); // hôte -> horodatage de la prochaine requête autorisée

async function throttle(host) {
  const now = Date.now();
  const at = Math.max(now, nextAllowed.get(host) ?? 0);
  nextAllowed.set(host, at + HOST_INTERVAL_MS);
  if (at > now) await sleep(at - now);
}

function retryDelay(res) {
  const ra = Number(res.headers.get("retry-after"));
  if (Number.isFinite(ra) && ra > 0 && ra <= 30) return ra * 1000;
  return 2_000;
}

function makeHttp(stats, verbose) {
  async function request(url, opts = {}) {
    const u = new URL(url);
    const headers = { "User-Agent": USER_AGENT, ...(opts.headers ?? {}) };
    for (let attempt = 1; ; attempt++) {
      await throttle(u.host);
      stats.requetes++;
      if (verbose) log.info(`  GET ${u.host}${u.pathname}${u.search ? "?" + u.search.slice(1, 70) : ""}`);
      let res;
      try {
        res = await fetch(url, {
          headers,
          redirect: "follow",
          signal: AbortSignal.timeout(opts.timeout ?? TIMEOUT_MS),
        });
      } catch (e) {
        const msg = e?.name === "TimeoutError" ? "délai dépassé (20 s)" : (e?.cause?.message ?? e?.message ?? String(e));
        if (attempt < 2) { await sleep(2_000); continue; }
        const err = new Error(`${msg} — ${url}`);
        err.transient = true;
        throw err;
      }
      if (res.ok) return res;
      const retryable = res.status === 429 || res.status >= 500;
      if (retryable && attempt < 2) { await sleep(retryDelay(res)); continue; }
      const err = new Error(`HTTP ${res.status} — ${url}`);
      err.status = res.status;
      err.headers = res.headers;
      try { await res.body?.cancel(); } catch { /* sans importance */ }
      throw err;
    }
  }

  const wrap = (parse) => async (url, opts = {}) => {
    try {
      const res = await request(url, opts);
      return await parse(res);
    } catch (e) {
      stats.erreurs++;
      e.compte = true; // déjà compté : le collecteur peut relancer l'erreur sans double comptage
      log.warn(e.message);
      throw e;
    }
  };

  return {
    fetchJson: wrap((res) => res.json()),
    fetchText: wrap((res) => res.text()),
  };
}

// ---------------------------------------------------------------------------------------------
// Normalisation des éléments.
// ---------------------------------------------------------------------------------------------

export function normalizeUrl(raw) {
  let s = String(raw ?? "").trim();
  if (!s) return null;
  if (s.startsWith("git+")) s = s.slice(4);
  try {
    const u = new URL(s);
    if (!/^https?:$/.test(u.protocol)) return null;
    u.hash = "";
    u.hostname = u.hostname.toLowerCase();
    if (u.hostname === "github.com") {
      u.search = "";
      u.pathname = u.pathname.replace(/\.git$/i, "");
    }
    if (u.pathname.length > 1) u.pathname = u.pathname.replace(/\/+$/, "");
    return u.toString();
  } catch {
    return null;
  }
}

export function slugify(title) {
  const s = String(title ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return (s || "sans-titre").slice(0, 60).replace(/-+$/, "") || "sans-titre";
}

const clip = (s, n) => {
  const t = String(s ?? "").replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t;
};

function toIso(v) {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

// Score déterministe (aucune IA) : sert uniquement à ORDONNER le triage en session, jamais à filtrer.
// Sources suivies et étoiles pèsent positivement ; les mots-clés du périmètre (web premium, design,
// outillage Claude Code) aussi ; le bruit métier (CRM, finance, santé…) et l'inconnu sans mot-clé pèsent
// négativement. Recalculable à tout moment avec `--rescore`.
const SOURCES_SUIVIES = new Set(["atom-feeds", "awesome-diff", "marketplaces", "github-trending"]);
const MOTS_UTILES = /\b(design|ui|ux|front-?end|tailwind|next\.?js|react|three\.?js|webgl|gsap|framer|motion|figma|playwright|lighthouse|supabase|vercel|claude[ -]?code|skills?|sub-?agents?|agents?|mcp|plugins?|scrap(?:e|ing|er)|browser|a11y|accessibilit\w*|seo|images?|video|3d|shaders?|animations?|landing|portfolio|awwwards|typograph\w*|prototyp\w*)\b/gi;
const MOTS_BRUIT = /\b(crm|leads?|contact finder|invoic\w*|payroll|accounting|recruit\w*|real estate|insurance|mortgage|casino|betting|crypto|nft|erp|salesforce|hubspot|zendesk|jira|licen[cs]e changes|contractor|dental|clinic|law firm|legal|pharma|telecom|logistics|warehouse|hotel|restaurant|church|dating)\b/i;

export function scoreItem(it) {
  let s = 0;
  const texte = `${it.title ?? ""} ${it.description ?? ""}`;
  if (SOURCES_SUIVIES.has(it.source)) s += 3;
  if (it.source === "github-search" || it.source === "github-trending") {
    if (it.stars >= 100) s += 3; else if (it.stars >= 20) s += 2; else if (it.stars >= 5) s += 1;
  }
  if (["skill", "design", "cli", "plugin", "agent"].includes(it.kind)) s += 2;
  else if (it.kind === "mcp") s += 1;
  const utiles = (texte.match(MOTS_UTILES) ?? []).length;
  s += Math.min(3, utiles);
  if (MOTS_BRUIT.test(texte)) s -= 3;
  if (it.kind === "inconnu" && utiles === 0) s -= 2;
  if (it.source === "mcp-registry" && utiles === 0) s -= 2;
  return s;
}

function normalizeItem(item, sourceId, collecteLe) {
  const url = normalizeUrl(item?.url);
  if (!url) return null;
  const stars = Number(item.stars);
  const out = {
    id: sha1(url),
    source: sourceId,
    kind: KINDS.has(item.kind) ? item.kind : "inconnu",
    url,
    title: clip(item.title || url, 200),
    author: item.author ? clip(item.author, 100) : null,
    publishedAt: toIso(item.publishedAt),
    stars: Number.isFinite(stars) ? stars : null,
    score: 0,
    description: clip(item.description, 500),
    raw: item.raw && typeof item.raw === "object" ? item.raw : {},
    collecteLe,
    statut: "nouveau",
  };
  out.score = scoreItem(out);
  return out;
}

/** `--rescore` : recalcule le score de tous les candidats (après un changement des règles ci-dessus). */
function rescore() {
  const files = listFiles(P.veilleCandidats, ".json");
  let changes = 0;
  const repartition = {};
  for (const f of files) {
    const p = join(P.veilleCandidats, f);
    const it = readJson(p);
    const s = scoreItem(it);
    repartition[s] = (repartition[s] ?? 0) + 1;
    if (it.score !== s) { it.score = s; writeJson(p, it); changes++; }
  }
  const dist = Object.keys(repartition).map(Number).sort((a, b) => b - a).map((k) => `${k}:${repartition[k]}`).join("  ");
  log.ok(`rescore : ${files.length} candidat(s) relus, ${changes} score(s) mis à jour · répartition ${dist || "(vide)"}`);
  return 0;
}

// ---------------------------------------------------------------------------------------------
// Chargement des collecteurs.
// ---------------------------------------------------------------------------------------------

async function loadCollectors() {
  const out = [];
  for (const f of listFiles(P.veilleSources, ".mjs")) {
    if (f.startsWith("_")) continue; // fichiers utilitaires
    const mod = await import(pathToFileURL(join(P.veilleSources, f)).href);
    if (!mod.id || typeof mod.collect !== "function") {
      log.warn(`sources/${f} ignoré : il doit exporter { id, label_fr, collect }`);
      continue;
    }
    out.push({ id: mod.id, label_fr: mod.label_fr ?? mod.id, collect: mod.collect, firstRunDays: mod.firstRunDays ?? DEFAULT_DAYS, file: f });
  }
  return out;
}

function computeSince(forced, colState, col, now) {
  if (forced) return forced;
  if (colState.lastRun) return colState.lastRun;
  return new Date(now - col.firstRunDays * 86_400_000).toISOString();
}

// ---------------------------------------------------------------------------------------------
// Programme principal.
// ---------------------------------------------------------------------------------------------

async function main() {
  const args = parseArgs();
  if (args.help) { console.log(HELP); return 0; }
  if (args.rescore) return rescore();

  const dryRun = Boolean(args["dry-run"]);
  const verbose = Boolean(args.verbose);
  const limit = args.limit !== undefined ? Number(args.limit) : null;
  if (limit !== null && (!Number.isInteger(limit) || limit < 1)) {
    log.err("--limit attend un entier ≥ 1");
    return 2;
  }
  let forcedSince = null;
  if (args.since) {
    const d = new Date(args.since);
    if (Number.isNaN(d.getTime())) { log.err(`--since : date invalide « ${args.since} »`); return 2; }
    forcedSince = d.toISOString();
  }

  const state = readJson(P.veilleState, {});
  const seen = readJson(P.veilleSeen, { ids: [] });
  const rejets = readJson(P.veilleRejets, { ids: [], urls: [] });
  const seenIds = new Set(seen.ids ?? []);
  const rejetIds = new Set(rejets.ids ?? []);
  const rejetUrls = new Set((rejets.urls ?? []).map((u) => normalizeUrl(u) ?? u));

  let collectors = await loadCollectors();
  if (args.only) {
    const wanted = String(args.only).split(",").map((s) => s.trim()).filter(Boolean);
    const known = new Set(collectors.map((c) => c.id));
    for (const w of wanted) if (!known.has(w)) log.warn(`collecteur inconnu « ${w} » (disponibles : ${[...known].join(", ")})`);
    collectors = collectors.filter((c) => wanted.includes(c.id));
  }
  if (collectors.length === 0) { log.err("aucun collecteur à exécuter"); return 2; }

  const runStart = new Date();
  const collecteLe = runStart.toISOString();
  const datePrefix = collecteLe.slice(0, 10);
  const usedFiles = new Set();
  const newIdsThisRun = new Set();
  const summary = [];

  log.h(`Veille BONDS — ${collecteLe}${dryRun ? " (simulation, aucune écriture)" : ""}`);
  log.info(`${collectors.length} collecteur(s) : ${collectors.map((c) => c.id).join(", ")}`);
  ensureDir(P.veilleCandidats);

  for (const col of collectors) {
    const stats = { requetes: 0, erreurs: 0, recuperes: 0, nouveaux: 0, doublons: 0, rejetes: 0, fatal: false };
    const colState = state[col.id] ?? {};
    const since = computeSince(forcedSince, colState, col, runStart.getTime());
    const http = makeHttp(stats, verbose);
    const ctx = { since, state: colState, ...http, log, sleep, limit, dryRun };

    log.h(`${col.id} — ${col.label_fr}`);
    log.info(`depuis ${since}`);

    let items = [];
    try {
      items = (await col.collect(ctx)) ?? [];
      if (!Array.isArray(items)) throw new Error("le collecteur n'a pas renvoyé un tableau");
    } catch (e) {
      if (!e?.compte) stats.erreurs++;
      stats.fatal = true;
      log.err(`${col.id} : ${e?.message ?? e}`);
    }
    if (limit !== null && items.length > limit) items = items.slice(0, limit);
    stats.recuperes = items.length;

    for (const raw of items) {
      const it = normalizeItem(raw, col.id, collecteLe);
      if (!it) { log.warn(`élément sans URL exploitable ignoré (${clip(raw?.title, 60) || "sans titre"})`); continue; }
      if (rejetIds.has(it.id) || rejetUrls.has(it.url)) { stats.rejetes++; continue; }
      if (seenIds.has(it.id) || newIdsThisRun.has(it.id)) { stats.doublons++; continue; }

      const base = `${datePrefix}-${slugify(it.title)}`;
      let file = join(P.veilleCandidats, `${base}.json`);
      if (existsSync(file) || usedFiles.has(file)) file = join(P.veilleCandidats, `${base}-${it.id.slice(0, 6)}.json`);
      usedFiles.add(file);
      newIdsThisRun.add(it.id);
      stats.nouveaux++;
      if (dryRun) {
        log.info(`+ [${it.kind}] ${it.title} — ${it.url}`);
      } else {
        writeJson(file, it);
        seenIds.add(it.id);
        if (verbose) log.info(`+ ${file.split(/[\\/]/).pop()}`);
      }
    }

    if (!stats.fatal) state[col.id] = { ...colState, lastRun: collecteLe };
    log.info(`${stats.recuperes} récupéré(s), ${stats.nouveaux} nouveau(x), ${stats.doublons} déjà vu(s), ${stats.rejetes} rejeté(s), ${stats.erreurs} erreur(s), ${stats.requetes} requête(s)`);
    summary.push({ id: col.id, ...stats });
  }

  if (!dryRun) {
    writeJson(P.veilleState, state);
    writeJson(P.veilleSeen, { ids: [...seenIds] });
  }

  // Résumé final.
  log.h("Résumé");
  const w = Math.max(10, ...summary.map((s) => s.id.length));
  console.log(`${"collecteur".padEnd(w)}  récupérés  nouveaux  erreurs`);
  for (const s of summary) {
    const flag = s.fatal ? "  (échec)" : "";
    console.log(`${s.id.padEnd(w)}  ${String(s.recuperes).padStart(9)}  ${String(s.nouveaux).padStart(8)}  ${String(s.erreurs).padStart(7)}${flag}`);
  }
  const total = summary.reduce((n, s) => n + s.nouveaux, 0);
  const errs = summary.reduce((n, s) => n + s.erreurs, 0);
  console.log("");
  if (dryRun) log.ok(`simulation terminée : ${total} candidat(s) auraient été écrits, ${errs} erreur(s)`);
  else log.ok(`${total} nouveau(x) candidat(s) dans veille/candidats/, ${errs} erreur(s) — tri en session avec /bonds veille`);
  return 0;
}

main().then(
  (code) => process.exit(code ?? 0),
  (e) => { log.err(e?.stack ?? e); process.exit(1); },
);
