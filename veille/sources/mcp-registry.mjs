// Collecteur : registre MCP officiel (registry.modelcontextprotocol.io), API publique sans clé.
// Endpoint : GET /v0/servers?updated_since=<ISO>&limit=100, pagination par `metadata.nextCursor`.
// Curseur conservé dans state.cursor = dernier `updatedAt` observé.

export const id = "mcp-registry";
export const label_fr = "Registre MCP officiel (registry.modelcontextprotocol.io)";
/** Premier passage limité à 7 jours : le registre reçoit des dizaines de mises à jour par jour. */
export const firstRunDays = 7;
/** Espaces de noms du registre à ignorer (fiches auto-générées, hors périmètre). */
export const BRUIT_REGISTRE = /^(ai\.getvda|io\.github\.getvda)\//;

const BASE = "https://registry.modelcontextprotocol.io/v0/servers";
const MAX_PAGES = 10; // 10 × 100 serveurs par passage, largement assez pour une cadence quotidienne
/** Dépôts « fourre-tout » qui ne désignent pas le serveur lui-même. */
const PLACEHOLDER_REPOS = new Set(["https://github.com/modelcontextprotocol/registry"]);

export async function collect(ctx) {
  const { state, fetchJson, log } = ctx;
  const since = state.cursor ?? ctx.since;
  const items = [];
  const seenNames = new Set();
  let cursor = null;
  let pages = 0;
  let minUpdated = null;
  let maxUpdated = null;
  let complete = false;

  for (;;) {
    const u = new URL(BASE);
    u.searchParams.set("updated_since", since);
    u.searchParams.set("limit", "100");
    if (cursor) u.searchParams.set("cursor", cursor);

    let data;
    try {
      data = await fetchJson(u.toString(), { headers: { Accept: "application/json" } });
    } catch {
      break; // erreur déjà journalisée et comptée par run.mjs ; on garde ce qu'on a
    }
    pages++;

    for (const entry of data.servers ?? []) {
      const s = entry.server ?? {};
      const meta = entry._meta?.["io.modelcontextprotocol.registry/official"] ?? {};
      const updated = meta.updatedAt ?? meta.publishedAt ?? null;
      if (updated) {
        if (!minUpdated || updated < minUpdated) minUpdated = updated;
        if (!maxUpdated || updated > maxUpdated) maxUpdated = updated;
      }
      if (!s.name || meta.isLatest === false) continue; // anciennes versions d'un même serveur
      if (meta.status && meta.status !== "active") continue; // deprecated / deleted
      if (seenNames.has(s.name)) continue;
      seenNames.add(s.name);

      const repo = s.repository?.url && !PLACEHOLDER_REPOS.has(s.repository.url.replace(/\.git$/, "")) ? s.repository.url : null;
      const url = repo || s.websiteUrl || `${BASE}/${encodeURIComponent(s.name)}`;
      // Bruit connu du registre : fiches auto-générées ai.getvda/* (13 dans un seul lot de tri).
      if (BRUIT_REGISTRE.test(String(s.name ?? ""))) continue;
      items.push({
        url,
        title: s.title && s.title !== s.name ? `${s.title} (${s.name})` : s.name,
        author: s.name.includes("/") ? s.name.split("/")[0] : null,
        publishedAt: meta.publishedAt ?? updated,
        stars: null,
        description: s.description ?? "",
        kind: "mcp",
        raw: {
          name: s.name,
          version: s.version ?? null,
          repository: s.repository?.url ?? null,
          websiteUrl: s.websiteUrl ?? null,
          remotes: (s.remotes ?? []).map((r) => r.type).filter(Boolean),
          packages: (s.packages ?? []).map((p) => ({ registryType: p.registryType ?? null, identifier: p.identifier ?? null })),
          status: meta.status ?? null,
          updatedAt: updated,
        },
      });
    }

    cursor = data.metadata?.nextCursor ?? null;
    if (!cursor) { complete = true; break; }
    if (ctx.limit && items.length >= ctx.limit) { log.info(`mcp-registry : limite atteinte, pagination interrompue`); break; }
    if (pages >= MAX_PAGES) { log.warn(`mcp-registry : ${MAX_PAGES} pages lues, la suite sera reprise au prochain passage`); break; }
  }

  // Pagination complète : on repart du plus récent. Interrompue : on repart du plus ancien vu
  // (les pages sont triées par nom, pas par date), la déduplication absorbe le recouvrement.
  if (complete && maxUpdated) state.cursor = maxUpdated;
  else if (!complete && minUpdated) state.cursor = minUpdated;
  return items;
}
