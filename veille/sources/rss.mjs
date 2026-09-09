// Collecteur : flux RSS/Atom génériques (newsletters, chaînes YouTube…), sans clé.
// FEEDS est la liste à éditer : { url, label, kind, match }
//   - url   : adresse du flux
//   - label : nom lisible (préfixe des titres)
//   - kind  : kind BONDS attribué (souvent « inconnu » : c'est le tri en session qui classe)
//   - match : regex optionnelle ; si présente, seuls les éléments dont le titre ou le résumé
//             correspond sont conservés (utile pour les flux qui parlent de tout)
//
// Flux YouTube : https://www.youtube.com/feeds/videos.xml?channel_id=<ID de la chaîne>
//   (l'ID commence par « UC… », visible dans « À propos » de la chaîne ou dans le code source
//   de sa page). Liste vide par défaut : Hugo l'alimente.

import Parser from "rss-parser";

export const id = "rss";
export const label_fr = "Flux RSS/Atom (newsletters, YouTube)";

const SUJET = /(claude|anthropic|mcp|skill|agent|cursor|codex|design)/i;

export const FEEDS = [
  { url: "https://rss.beehiiv.com/feeds/2R3C6Bt5wj.xml", label: "The Rundown AI", kind: "inconnu", match: null },
  // TLDR (pont RSS non officiel de bullrich.dev — un élément par lien de la newsletter, d'où le filtre)
  { url: "https://bullrich.dev/tldr-rss/ai.rss", label: "TLDR AI", kind: "inconnu", match: SUJET },
  // { url: "https://bullrich.dev/tldr-rss/tech.rss", label: "TLDR Tech", kind: "inconnu", match: SUJET },
  // { url: "https://bullrich.dev/tldr-rss/design.rss", label: "TLDR Design", kind: "design", match: null },
  // Chaînes YouTube (vide par défaut) — format :
  // { url: "https://www.youtube.com/feeds/videos.xml?channel_id=UCxxxxxxxxxxxxxxxxxxxxxx", label: "Nom de la chaîne", kind: "inconnu", match: SUJET },
];

const parser = new Parser({ customFields: { item: ["updated", "published", "media:group"] } });
const itemDate = (it) => it.isoDate ?? it.pubDate ?? it.updated ?? it.published ?? null;

export async function collect(ctx) {
  const { fetchText, log } = ctx;
  const since = new Date(ctx.since).getTime();
  const items = [];
  const seen = new Set();

  for (const feed of FEEDS) {
    let xml;
    try {
      xml = await fetchText(feed.url, { headers: { Accept: "application/rss+xml, application/atom+xml, application/xml;q=0.9, */*;q=0.8" } });
    } catch {
      continue;
    }
    let parsed;
    try {
      parsed = await parser.parseString(xml);
    } catch (e) {
      log.warn(`rss : flux illisible ${feed.url} (${e.message})`);
      continue;
    }
    for (const it of parsed.items ?? []) {
      const url = it.link;
      if (!url || seen.has(url)) continue;
      const d = itemDate(it);
      const t = d ? new Date(d).getTime() : NaN;
      if (Number.isFinite(t) && t <= since) continue;
      const title = String(it.title ?? "").replace(/\s+/g, " ").trim();
      const snippet = String(it.contentSnippet ?? it.summary ?? "").replace(/\s+/g, " ").trim();
      if (feed.match && !feed.match.test(`${title} ${snippet}`)) continue;
      seen.add(url);
      items.push({
        url,
        title: `${feed.label} — ${title || url}`,
        author: it.creator ?? it.author ?? parsed.title ?? feed.label,
        publishedAt: d,
        stars: null,
        description: snippet.slice(0, 300),
        kind: feed.kind ?? "inconnu",
        raw: { feed: feed.url, label: feed.label, entryId: it.guid ?? it.id ?? null },
      });
    }
  }
  return items;
}
