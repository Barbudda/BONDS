// Collecteur : recherche de dépôts GitHub par topic (API REST publique).
// Endpoint : /search/repositories?q=topic:<t>+created:><date>&sort=updated&per_page=50
// Sans clé : 10 requêtes/minute → 7 s de pause entre deux topics. Si GITHUB_TOKEN est présent dans
// l'environnement (.env chargé par la tâche planifiée ou la session), on l'envoie en Bearer et la
// pause tombe à 1 s.
//
// Non fait, volontairement : la recherche de code (`path:SKILL.md`) n'est pas disponible sans
// authentification (HTTP 401). À réactiver le jour où un PAT est fourni.

export const id = "github-search";
export const label_fr = "GitHub — dépôts récents par topic (API publique)";
/** Premier passage plafonné à 14 jours : au-delà, la recherche renvoie trop de bruit. */
export const firstRunDays = 14;

/** topic GitHub -> kind BONDS */
export const TOPICS = {
  "claude-skills": "skill",
  "claude-code-skills": "skill",
  "agent-skills": "skill",
  "claude-plugin": "plugin",
  "mcp-server": "mcp",
  "claude-design": "design",
  "claude-code": "inconnu",
};

const BASE = "https://api.github.com/search/repositories";
const PAUSE_ANON_MS = 7_000;
const PAUSE_AUTH_MS = 1_000;

export async function collect(ctx) {
  const { fetchJson, sleep, log } = ctx;
  const token = process.env.GITHUB_TOKEN?.trim();
  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const date = ctx.since.slice(0, 10);
  const items = [];
  const seen = new Set();
  const topics = Object.entries(TOPICS);

  for (let i = 0; i < topics.length; i++) {
    const [topic, kind] = topics[i];
    if (i > 0) await sleep(token ? PAUSE_AUTH_MS : PAUSE_ANON_MS);

    const u = new URL(BASE);
    u.searchParams.set("q", `topic:${topic} created:>${date}`);
    u.searchParams.set("sort", "updated");
    u.searchParams.set("order", "desc");
    u.searchParams.set("per_page", "50");

    let data;
    try {
      data = await fetchJson(u.toString(), { headers });
    } catch (e) {
      if (e?.status === 403 || e?.status === 429) {
        const reset = Number(e.headers?.get("x-ratelimit-reset"));
        const when = Number.isFinite(reset) && reset > 0 ? new Date(reset * 1000).toISOString().slice(11, 19) : "?";
        log.warn(`github-search : limite de débit atteinte (réinitialisation ${when} UTC), arrêt du collecteur pour ce passage`);
        break;
      }
      continue;
    }

    for (const r of data.items ?? []) {
      if (!r.full_name || seen.has(r.full_name)) continue;
      seen.add(r.full_name);
      items.push({
        url: r.html_url,
        title: r.full_name,
        author: r.owner?.login ?? null,
        publishedAt: r.created_at ?? null,
        stars: r.stargazers_count ?? null,
        description: r.description ?? "",
        kind,
        raw: {
          topic,
          topics: (r.topics ?? []).slice(0, 20),
          language: r.language ?? null,
          license: r.license?.spdx_id ?? null,
          pushed_at: r.pushed_at ?? null,
          archived: Boolean(r.archived),
          fork: Boolean(r.fork),
        },
      });
    }
    if (ctx.limit && items.length >= ctx.limit) break;
  }
  return items;
}
