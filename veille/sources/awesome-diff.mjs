// Collecteur : nouveaux liens dans les listes « awesome » suivies (README.md brut sur GitHub, sans clé).
// Pour chaque liste marquée `awesome: true` dans REPOS (atom-feeds.mjs) : on télécharge le README
// (branche main, repli master), on le hache ; s'il a changé depuis state.lists[repo].hash, on extrait
// les liens https://github.com/<owner>/<repo> et on propose ceux absents de l'ensemble mémorisé.
// L'ensemble est conservé dans l'état (plafonné à 5000 liens par liste).
//
// Premier passage : on mémorise la base sans rien proposer (une liste comme awesome-mcp-servers
// contient plus d'un millier de liens ; les proposer d'un coup noierait le triage).

import { sha1 } from "../../scripts/lib/hash.mjs";
import { REPOS } from "./atom-feeds.mjs";

export const id = "awesome-diff";
export const label_fr = "Listes awesome — nouveaux liens GitHub dans le README";

export const LISTS = REPOS.filter((r) => r.awesome);
const BRANCHES = ["main", "master"];
const MAX_LINKS = 5000;
/** Premiers segments de chemin github.com qui ne sont pas des propriétaires de dépôt. */
const NOT_OWNERS = new Set([
  "topics", "orgs", "sponsors", "search", "features", "settings", "marketplace", "apps", "login",
  "about", "site", "collections", "events", "explore", "trending", "security", "contact", "pricing",
  "enterprise", "readme", "notifications", "new", "organizations", "team", "customer-stories",
  "github", "issues", "pulls", "discussions", "codespaces", "copilot", "mobile", "resources",
]);
const LINK_RE = /https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/g;

const stripMd = (s) => String(s ?? "")
  .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
  .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
  .replace(/<[^>]+>/g, " ")
  .replace(/[*_`#>|-]+/g, " ")
  .replace(/\s+/g, " ")
  .trim();

/** Extrait { "owner/repo": "ligne de contexte" } d'un README, hors dépôt de la liste elle-même. */
export function extractRepoLinks(markdown, selfRepo) {
  const out = new Map();
  const self = selfRepo.toLowerCase();
  for (const line of markdown.split(/\r?\n/)) {
    for (const m of line.matchAll(LINK_RE)) {
      const owner = m[1];
      const repo = m[2].replace(/\.git$/i, "").replace(/\.+$/, "");
      if (!repo || NOT_OWNERS.has(owner.toLowerCase())) continue;
      const full = `${owner}/${repo}`;
      if (full.toLowerCase() === self) continue;
      if (!out.has(full)) out.set(full, stripMd(line).slice(0, 200));
    }
  }
  return out;
}

export async function collect(ctx) {
  const { state, fetchText, log } = ctx;
  state.lists ??= {};
  const items = [];

  for (const list of LISTS) {
    let text = null;
    // Branche déclarée dans REPOS d'abord (évite un 404 inutile), puis main, puis master.
    const branches = [...new Set([list.branch, ...BRANCHES].filter(Boolean))];
    for (const branch of branches) {
      try {
        text = await fetchText(`https://raw.githubusercontent.com/${list.repo}/${branch}/README.md`);
        break;
      } catch (e) {
        if (e?.status === 404) continue;
        break;
      }
    }
    if (text == null) continue;

    const hash = sha1(text.replace(/\r\n/g, "\n"));
    const prev = state.lists[list.repo];
    if (prev?.hash === hash) { log.info(`awesome-diff : ${list.repo} inchangé`); continue; }

    const links = extractRepoLinks(text, list.repo);
    if (!prev?.links) {
      state.lists[list.repo] = { hash, links: [...links.keys()].slice(-MAX_LINKS) };
      log.info(`awesome-diff : ${list.repo} — base initialisée (${links.size} liens), aucun candidat émis`);
      continue;
    }

    const known = new Set(prev.links);
    const fresh = [...links.entries()].filter(([full]) => !known.has(full));
    for (const [full, context] of fresh) {
      items.push({
        url: `https://github.com/${full}`,
        title: full,
        author: full.split("/")[0],
        publishedAt: null,
        stars: null,
        description: context,
        kind: list.kind ?? "inconnu",
        raw: { list: list.repo, context },
      });
    }
    const merged = [...prev.links, ...fresh.map(([full]) => full)];
    state.lists[list.repo] = { hash, links: merged.slice(-MAX_LINKS) };
    log.info(`awesome-diff : ${list.repo} — ${fresh.length} nouveau(x) lien(s)`);
  }
  return items;
}
