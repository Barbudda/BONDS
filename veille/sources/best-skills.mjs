// Collecteur : classement quotidien des skills d'agents (LinklyAI/best-skills, données CC BY 4.0, sans clé).
// Le dépôt publie chaque jour des CSV agrégeant skills.sh, ClawHub, Tencent SkillHub et GitHub :
// data/latest/rankings/trending-7d.csv (croissance sur 7 jours) et top-installs.csv (cumul).
// On ne propose que les entrées qui montent (trending) et qu'on n'a pas encore vues dans l'état.
// Colonnes (2026-09) : rank, skill, platform, vendor, source_skillssh, slug_clawhub, url, match,
// description, description_zh, installs_skillssh, trending_rank_skillssh, weekly_recent, weekly_prev,
// growth_pct, data_source.

export const id = "best-skills";
export const label_fr = "Classement best-skills (CSV quotidien, skills.sh + ClawHub + GitHub)";
export const firstRunDays = 7;

const CSV = "https://raw.githubusercontent.com/LinklyAI/best-skills/main/data/latest/rankings/trending-7d.csv";
const MAX_RANG = 100;
const MIN_HEBDO = 200;      // installations sur 7 jours en dessous desquelles on ignore
const MAX_MEMOIRE = 2000;   // slugs mémorisés dans l'état

/** Parseur CSV minimal (guillemets doubles, virgules dans les champs, CRLF). */
export function parseCsv(text) {
  const lignes = [];
  let ligne = [], champ = "", entreGuillemets = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (entreGuillemets) {
      if (c === '"') { if (text[i + 1] === '"') { champ += '"'; i++; } else entreGuillemets = false; }
      else champ += c;
    } else if (c === '"') entreGuillemets = true;
    else if (c === ",") { ligne.push(champ); champ = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      ligne.push(champ); champ = "";
      if (ligne.some((x) => x !== "")) lignes.push(ligne);
      ligne = [];
    } else champ += c;
  }
  if (champ !== "" || ligne.length) { ligne.push(champ); if (ligne.some((x) => x !== "")) lignes.push(ligne); }
  if (!lignes.length) return [];
  const entete = lignes[0].map((h) => h.trim());
  return lignes.slice(1).map((l) => Object.fromEntries(entete.map((h, j) => [h, (l[j] ?? "").trim()])));
}

export async function collect(ctx) {
  const { state, fetchText, log } = ctx;
  state.vus ??= [];
  const vus = new Set(state.vus);
  const items = [];
  let text;
  try { text = await fetchText(CSV); } catch { return items; }
  const lignes = parseCsv(text);
  let retenus = 0;
  for (const r of lignes) {
    const rang = Number(r.rank);
    const hebdo = Number(r.weekly_recent) || 0;
    if (!Number.isFinite(rang) || rang > MAX_RANG || hebdo < MIN_HEBDO) continue;
    const slug = `${r.platform}:${r.vendor}/${r.skill}`;
    if (vus.has(slug)) continue;
    vus.add(slug);
    retenus++;
    const repo = /^[\w.-]+\/[\w.-]+$/.test(r.source_skillssh) ? `https://github.com/${r.source_skillssh}` : null;
    const url = r.url || repo;
    if (!url) continue;
    const croissance = r.growth_pct ? `${r.growth_pct} %` : "nouveau";
    items.push({
      url,
      title: `${r.skill} (${r.vendor})`,
      author: r.vendor || null,
      publishedAt: null,
      stars: null,
      description: `${r.description || ""} — rang ${rang}, ${hebdo} installations sur 7 jours (${croissance})${repo ? `, dépôt ${repo}` : ""}`.trim(),
      kind: "skill",
      raw: { rang, plateforme: r.platform, depot: repo, installs: Number(r.installs_skillssh) || null, hebdo, croissance: r.growth_pct || null, source: r.data_source },
    });
  }
  state.vus = [...vus].slice(-MAX_MEMOIRE);
  log.info(`best-skills : ${lignes.length} lignes lues, ${retenus} nouvelle(s) entrée(s) au-dessus de ${MIN_HEBDO} installations/semaine`);
  return items;
}
