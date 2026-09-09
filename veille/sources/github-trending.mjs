// Collecteur : page GitHub Trending (HTML public, sans API ni clé), vues « daily » et « weekly ».
// Analyse par expressions régulières sur les blocs <article class="Box-row"> : nom du dépôt,
// description, étoiles totales, étoiles de la période. Seuls les dépôts dont le nom ou la
// description évoque notre sujet (regex MATCH) sont conservés. Pas de date de publication :
// `publishedAt` reste nul, `raw.period` indique la vue d'origine.

export const id = "github-trending";
export const label_fr = "GitHub Trending (daily + weekly, filtré par mots-clés)";

export const PERIODS = ["daily", "weekly"];
export const MATCH = /(claude|mcp|skill|agent|cursor|codex|design)/i;

const BASE = "https://github.com/trending";
const decode = (s) => String(s ?? "")
  .replace(/<[^>]+>/g, " ")
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&nbsp;/g, " ")
  .replace(/\s+/g, " ").trim();
const num = (s) => { const n = Number(String(s ?? "").replace(/[^\d]/g, "")); return Number.isFinite(n) && s ? n : null; };

/** Découpe la page en articles et en extrait les champs. Exporté pour pouvoir être testé hors ligne. */
export function parseTrending(html, period) {
  const out = [];
  const parts = html.split(/<article class="Box-row"/).slice(1);
  for (const art of parts) {
    const end = art.indexOf("</article>");
    const a = end > 0 ? art.slice(0, end) : art;
    const h2 = /<h2[^>]*>[\s\S]*?href="\/([^"\/]+)\/([^"\/?#]+)"/.exec(a);
    if (!h2) continue;
    const owner = h2[1];
    const repo = h2[2];
    const full = `${owner}/${repo}`;
    const desc = /<p[^>]*class="[^"]*col-9[^"]*"[^>]*>([\s\S]*?)<\/p>/.exec(a);
    // Les noms de dépôts ne contiennent que [A-Za-z0-9_.-] : seul le point doit être échappé.
    const stars = new RegExp(`href="/${full.replace(/\\./g, "\\\\.")}/stargazers"[^>]*>([\\s\\S]*?)</a>`).exec(a);
    const today = /([\d,.]+)\s+stars?\s+(today|this week|this month)/i.exec(a);
    const lang = /itemprop="programmingLanguage"[^>]*>([^<]*)</.exec(a);
    out.push({
      full,
      owner,
      repo,
      description: desc ? decode(desc[1]) : "",
      stars: stars ? num(decode(stars[1])) : null,
      starsPeriod: today ? num(today[1]) : null,
      language: lang ? decode(lang[1]) : null,
      period,
    });
  }
  return out;
}

export async function collect(ctx) {
  const { fetchText, log } = ctx;
  const items = [];
  const seen = new Set();

  for (const period of PERIODS) {
    let html;
    try {
      html = await fetchText(`${BASE}?since=${period}`, { headers: { Accept: "text/html" } });
    } catch {
      continue;
    }
    const repos = parseTrending(html, period);
    if (repos.length === 0) log.warn(`github-trending : aucun bloc reconnu dans la page « ${period} » (structure HTML changée ?)`);
    for (const r of repos) {
      if (seen.has(r.full)) continue;
      if (!MATCH.test(`${r.full} ${r.description}`)) continue;
      seen.add(r.full);
      items.push({
        url: `https://github.com/${r.full}`,
        title: r.full,
        author: r.owner,
        publishedAt: null,
        stars: r.stars,
        description: r.description,
        kind: "inconnu",
        raw: { period: r.period, starsPeriod: r.starsPeriod, language: r.language },
      });
    }
  }
  return items;
}
