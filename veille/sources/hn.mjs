// Collecteur : Hacker News via l'API publique Algolia (sans clé).
// Endpoint : search_by_date?query=<q>&tags=story&numericFilters=created_at_i><since_unix>
// Une requête par entrée de QUERIES, 50 histoires les plus récentes chacune.

export const id = "hn";
export const label_fr = "Hacker News (API Algolia, histoires récentes)";

export const QUERIES = ["claude skill", "claude code", "mcp server", "agent skills", "design skill"];
/** Seuil de points minimal (0 = tout garder ; monter à 5-10 si la file devient trop bruyante). */
export const MIN_POINTS = 0;

const BASE = "https://hn.algolia.com/api/v1/search_by_date";

const stripHtml = (s) => String(s ?? "").replace(/<[^>]+>/g, " ").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/\s+/g, " ").trim();

export async function collect(ctx) {
  const { fetchJson } = ctx;
  const sinceUnix = Math.floor(new Date(ctx.since).getTime() / 1000);
  const items = [];
  const seen = new Set();

  for (const q of QUERIES) {
    const u = new URL(BASE);
    u.searchParams.set("query", q);
    u.searchParams.set("tags", "story");
    u.searchParams.set("numericFilters", `created_at_i>${sinceUnix}`);
    u.searchParams.set("hitsPerPage", "50");

    let data;
    try {
      data = await fetchJson(u.toString(), { headers: { Accept: "application/json" } });
    } catch {
      continue; // erreur journalisée par run.mjs, on passe à la requête suivante
    }

    for (const hit of data.hits ?? []) {
      if (!hit.objectID || seen.has(hit.objectID)) continue;
      seen.add(hit.objectID);
      const points = Number(hit.points ?? 0);
      if (points < MIN_POINTS) continue;
      const hnUrl = `https://news.ycombinator.com/item?id=${hit.objectID}`;
      items.push({
        url: hit.url || hnUrl,
        title: hit.title ?? "",
        author: hit.author ?? null,
        publishedAt: hit.created_at ?? null,
        stars: points,
        description: stripHtml(hit.story_text).slice(0, 300),
        kind: "inconnu",
        raw: {
          objectID: hit.objectID,
          hnUrl,
          points,
          num_comments: hit.num_comments ?? 0,
          query: q,
        },
      });
    }
  }
  return items;
}
