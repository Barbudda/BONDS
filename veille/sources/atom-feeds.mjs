// Collecteur : flux Atom des dépôts suivis (releases.atom, et commits.atom pour les listes awesome).
// Aucune clé : GitHub sert ces flux publiquement. Lecture avec rss-parser (parseString, pour passer
// par le fetch cadencé de run.mjs).
//
// REPOS est la liste à éditer pour suivre un dépôt de plus ou de moins :
//   { repo: "owner/name", kind: "<kind BONDS>", awesome: true|false, commits: true|false, feeds: [...] }
//   - kind    : skill | mcp | agent | cli | design | plugin | inconnu (attribué aux éléments du flux)
//   - awesome : liste « awesome » → aussi surveillée par awesome-diff.mjs (nouveaux liens du README)
//   - commits : suivre commits.atom en plus de releases.atom (bruyant : réservé aux listes awesome)
//   - feeds   : remplace les flux par défaut (ex. le feed.xml du changelog de Claude Code)

import Parser from "rss-parser";

export const id = "atom-feeds";
export const label_fr = "Flux Atom GitHub (releases + commits des listes awesome)";

export const REPOS = [
  { repo: "anthropics/claude-code", kind: "cli", feeds: ["https://raw.githubusercontent.com/anthropics/claude-code/main/feed.xml"] },
  { repo: "anthropics/skills", kind: "skill" },
  { repo: "vercel-labs/skills", kind: "skill" },
  { repo: "pbakaus/impeccable", kind: "skill" },
  { repo: "Leonxlnx/taste-skill", kind: "skill" },
  { repo: "microsoft/playwright-cli", kind: "cli" },
  { repo: "img2threejs/img2threejs", kind: "cli" },
  { repo: "VoltAgent/awesome-design-md", kind: "design", awesome: true, commits: true },
  { repo: "bergside/awesome-design-skills", kind: "design", awesome: true, commits: true },
  { repo: "hesreallyhim/awesome-claude-code", kind: "inconnu", awesome: true, commits: true },
  { repo: "ComposioHQ/awesome-claude-skills", kind: "skill", awesome: true, commits: true, branch: "master" },
  { repo: "VoltAgent/awesome-agent-skills", kind: "skill", awesome: true, commits: true },
  { repo: "punkpeye/awesome-mcp-servers", kind: "mcp", awesome: true, commits: true },
  { repo: "obra/superpowers", kind: "skill" },
  { repo: "affaan-m/ECC", kind: "skill" },
  { repo: "NousResearch/hermes-agent", kind: "agent" },
  { repo: "GoogleChrome/modern-web-guidance", kind: "plugin" },
  { repo: "mattpocock/skills", kind: "skill" },
  { repo: "superdesigndev/superdesign-skill", kind: "skill" },
  { repo: "blader/humanizer", kind: "skill" },
  { repo: "anthropics/claude-plugins-official", kind: "plugin", commits: true },
];

/** Sujets de commit sans intérêt pour la veille (fusions, maintenance, mise à jour de README). */
export const BRUIT_COMMIT = /^(merge (branch|pull request|remote)|chore[:(]|ci[:(]|build[:(]|docs?: update readme|update readme|bump |release v?\d|\[skip ci\])/i;

const parser = new Parser({ customFields: { item: ["updated", "published"] } });

/** Flux à lire pour une entrée de REPOS. */
export function feedsFor(entry) {
  if (entry.feeds?.length) return entry.feeds.map((url) => ({ url, type: "changelog" }));
  const out = [{ url: `https://github.com/${entry.repo}/releases.atom`, type: "releases" }];
  if (entry.commits) out.push({ url: `https://github.com/${entry.repo}/commits.atom`, type: "commits" });
  return out;
}

const itemDate = (it) => it.isoDate ?? it.pubDate ?? it.updated ?? it.published ?? null;

export async function collect(ctx) {
  const { fetchText, log } = ctx;
  const since = new Date(ctx.since).getTime();
  const items = [];
  const seen = new Set();

  for (const entry of REPOS) {
    for (const feed of feedsFor(entry)) {
      let xml;
      try {
        xml = await fetchText(feed.url, { headers: { Accept: "application/atom+xml, application/rss+xml, application/xml;q=0.9, */*;q=0.8" } });
      } catch {
        continue;
      }
      let parsed;
      try {
        parsed = await parser.parseString(xml);
      } catch (e) {
        log.warn(`atom-feeds : flux illisible ${feed.url} (${e.message})`);
        continue;
      }
      for (const it of parsed.items ?? []) {
        const url = it.link;
        if (!url || seen.has(url)) continue;
        const d = itemDate(it);
        const t = d ? new Date(d).getTime() : NaN;
        if (Number.isFinite(t) && t <= since) continue;
        seen.add(url);
        const title = String(it.title ?? "").replace(/\s+/g, " ").trim();
        // Commits de fusion ou de maintenance : jamais installables, ils ont pollué les premiers lots de tri.
        if (feed.type === "commits" && BRUIT_COMMIT.test(title)) continue;
        items.push({
          url,
          title: `${entry.repo} — ${title || feed.type}`,
          author: it.author ?? it.creator ?? null,
          publishedAt: d,
          stars: null,
          description: String(it.contentSnippet ?? it.summary ?? "").slice(0, 300),
          kind: entry.kind ?? "inconnu",
          raw: { repo: entry.repo, feed: feed.type, feedUrl: feed.url, entryId: it.id ?? it.guid ?? null },
        });
      }
    }
  }
  return items;
}
