// Collecteur : recherche npm par mot-clé (API publique registry.npmjs.org, sans clé).
// Endpoint : /-/v1/search?text=keywords:<k>&size=50 — classement par pertinence, sans tri par date :
// on ne garde que les paquets dont la dernière publication est postérieure à `since`.

export const id = "npm";
export const label_fr = "npm (paquets récents par mot-clé)";

/** mot-clé npm -> kind BONDS */
export const KEYWORDS = {
  "mcp-server": "mcp",
  "claude-skill": "skill",
  "agent-skill": "skill",
  "claude-code": "skill",
};
const SIZE = 50;
const BASE = "https://registry.npmjs.org/-/v1/search";

const cleanRepo = (u) => (u ? String(u).replace(/^git\+/, "").replace(/\.git$/, "").replace(/^git:\/\//, "https://") : null);

export async function collect(ctx) {
  const { fetchJson } = ctx;
  const since = new Date(ctx.since).getTime();
  const items = [];
  const seen = new Set();

  for (const [kw, kind] of Object.entries(KEYWORDS)) {
    const u = new URL(BASE);
    u.searchParams.set("text", `keywords:${kw}`);
    u.searchParams.set("size", String(SIZE));

    let data;
    try {
      data = await fetchJson(u.toString(), { headers: { Accept: "application/json" } });
    } catch {
      continue;
    }

    for (const o of data.objects ?? []) {
      const p = o.package ?? {};
      if (!p.name || seen.has(p.name)) continue;
      const date = p.date ? new Date(p.date).getTime() : 0;
      if (!(date > since)) continue;
      seen.add(p.name);
      const repo = cleanRepo(p.links?.repository);
      items.push({
        url: p.links?.npm || `https://www.npmjs.com/package/${p.name}`,
        title: p.name,
        author: p.author?.name ?? p.publisher?.username ?? null,
        publishedAt: p.date ?? null,
        stars: null,
        description: p.description ?? "",
        kind,
        raw: {
          version: p.version ?? null,
          repository: repo,
          homepage: p.links?.homepage ?? null,
          license: p.license ?? null,
          keywords: (p.keywords ?? []).slice(0, 20),
          downloadsWeekly: o.downloads?.weekly ?? null,
          keyword: kw,
        },
      });
    }
  }
  return items;
}
