// Frontmatter YAML robuste (CRLF, BOM, absence de frontmatter, tableaux JSON dans le YAML).
import { parse as parseYaml, stringify as stringifyYaml } from "yaml";

const FM_RE = /^﻿?---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

/**
 * @param {string} text contenu complet du fichier
 * @returns {{ data: Record<string, unknown>, body: string, raw: string|null }}
 */
export function parseFrontmatter(text) {
  const m = FM_RE.exec(text);
  if (!m) return { data: {}, body: text, raw: null };
  let data = {};
  try {
    const parsed = parseYaml(m[1]);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) data = parsed;
  } catch {
    // YAML invalide : on garde un objet vide plutôt que de casser le manifeste ; le doctor le signalera.
    data = { __invalid_frontmatter: true };
  }
  return { data, body: text.slice(m[0].length), raw: m[1] };
}

/** Reconstruit un fichier avec un frontmatter (données mises à jour). */
export function withFrontmatter(data, body) {
  const yaml = stringifyYaml(data, { lineWidth: 0 }).trimEnd();
  return `---\n${yaml}\n---\n\n${body.replace(/^\s*\n/, "")}`;
}

/** Normalise un champ `tools`/`platforms` qui peut être une liste YAML, une chaîne "a, b" ou un JSON. */
export function asList(v) {
  if (v == null) return [];
  if (Array.isArray(v)) return v.map(String).map((s) => s.trim()).filter(Boolean);
  if (typeof v === "string") {
    const s = v.trim();
    if (s.startsWith("[")) {
      try { return asList(JSON.parse(s)); } catch { /* tombe sur le split */ }
    }
    return s.split(/[,\s]+/).map((x) => x.trim()).filter(Boolean);
  }
  return [String(v)];
}
