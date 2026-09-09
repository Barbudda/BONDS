// Collecteur : marketplaces de plugins Claude Code (fichier .claude-plugin/marketplace.json brut sur
// GitHub, sans clé). On compare la liste des noms de plugins à celle mémorisée dans state.plugins ;
// les nouveaux deviennent des candidats de kind « plugin ». Au premier passage, la base est
// mémorisée sans rien émettre (des milliers de plugins) ; seuls les ajouts suivants sont proposés.

export const id = "marketplaces";
export const label_fr = "Marketplaces Claude Code (officielle + communautaire)";

export const MARKETPLACES = [
  "anthropics/claude-plugins-official",
  "anthropics/claude-plugins-community",
];
const BRANCHES = ["main", "master"];
const PATH = ".claude-plugin/marketplace.json";

const cleanGit = (u) => String(u).replace(/^git\+/, "").replace(/\.git$/, "");

/** URL la plus utile pour le triage : le dépôt du plugin, sinon sa page d'accueil, sinon le sous-dossier. */
export function pluginUrl(plugin, marketplaceRepo) {
  const src = plugin.source;
  if (typeof src === "string") {
    if (/^\.?\.?\//.test(src)) return `https://github.com/${marketplaceRepo}/tree/main/${src.replace(/^\.?\/+/, "")}`;
    if (/^[\w.-]+\/[\w.-]+$/.test(src)) return `https://github.com/${src}`;
    if (/^https?:\/\//.test(src)) return cleanGit(src);
  } else if (src && typeof src === "object") {
    if (src.repo) return `https://github.com/${src.repo}`;
    if (src.url) {
      const base = cleanGit(src.url);
      return src.path ? `${base}/tree/${src.ref || "main"}/${src.path.replace(/^\/+/, "")}` : base;
    }
  }
  if (plugin.homepage) return plugin.homepage;
  return `https://github.com/${marketplaceRepo}`;
}

export async function collect(ctx) {
  const { state, fetchText, log } = ctx;
  state.plugins ??= {};
  const items = [];

  for (const repo of MARKETPLACES) {
    let text = null;
    for (const branch of BRANCHES) {
      try {
        text = await fetchText(`https://raw.githubusercontent.com/${repo}/${branch}/${PATH}`);
        break;
      } catch (e) {
        if (e?.status === 404) continue;
        break;
      }
    }
    if (text == null) continue;

    let data;
    try {
      data = JSON.parse(text.replace(/^﻿/, ""));
    } catch (e) {
      log.warn(`marketplaces : JSON illisible pour ${repo} (${e.message})`);
      continue;
    }
    const plugins = Array.isArray(data.plugins) ? data.plugins : [];
    // Premier passage : on mémorise la base sans rien proposer (la marketplace officielle compte
    // plus de 2 500 plugins ; les proposer d'un coup noierait le triage). Seuls les ajouts suivants comptent.
    if (!(repo in state.plugins)) {
      state.plugins[repo] = plugins.map((p) => p?.name).filter(Boolean).sort();
      log.info(`marketplaces : ${repo} — base initialisée (${state.plugins[repo].length} plugins), aucun candidat émis`);
      continue;
    }
    const previous = new Set(state.plugins[repo] ?? []);
    const renames = data.renames && typeof data.renames === "object" ? data.renames : {};
    const renamedFrom = new Map(Object.entries(renames).map(([oldName, newName]) => [newName, oldName]));
    const names = [];

    for (const p of plugins) {
      if (!p?.name) continue;
      names.push(p.name);
      if (previous.has(p.name)) continue;
      // Simple renommage d'un plugin déjà vu : pas une nouveauté.
      if (renamedFrom.has(p.name) && previous.has(renamedFrom.get(p.name))) continue;
      items.push({
        url: pluginUrl(p, repo),
        title: `${p.name} (${data.name ?? repo})`,
        author: p.author?.name ?? data.owner?.name ?? null,
        publishedAt: null,
        stars: null,
        description: p.description ?? "",
        kind: "plugin",
        raw: {
          marketplace: repo,
          name: p.name,
          category: p.category ?? null,
          version: p.version ?? null,
          homepage: p.homepage ?? null,
          keywords: (p.keywords ?? []).slice(0, 20),
          source: p.source ?? null,
        },
      });
    }
    state.plugins[repo] = names.sort();
    log.info(`marketplaces : ${repo} → ${plugins.length} plugin(s), ${items.length} nouveau(x) cumulés`);
  }
  return items;
}
