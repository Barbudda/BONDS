// Petits utilitaires fichiers, sans dépendance. Tous synchrones : les scripts BONDS sont courts et déterministes.
import {
  existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, statSync, cpSync, copyFileSync,
} from "node:fs";
import { join, dirname } from "node:path";

export const SKIP_DIRS = new Set(["node_modules", ".git", "__pycache__", ".playwright-cli", ".DS_Store"]);

export function ensureDir(dir) {
  mkdirSync(dir, { recursive: true });
  return dir;
}

/** Liste récursive des fichiers (chemins absolus), en ignorant les dossiers lourds. */
export function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.isFile()) out.push(p);
  }
  return out;
}

/** Sous-dossiers directs (noms). */
export function listDirs(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !SKIP_DIRS.has(e.name))
    .map((e) => e.name)
    .sort();
}

/** Fichiers directs filtrés par extension (noms). */
export function listFiles(dir, ext = null) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && (!ext || e.name.toLowerCase().endsWith(ext)))
    .map((e) => e.name)
    .sort();
}

export function readJson(file, fallback = undefined) {
  if (!existsSync(file)) {
    if (fallback !== undefined) return fallback;
    throw new Error(`Fichier JSON introuvable : ${file}`);
  }
  return JSON.parse(readFileSync(file, "utf8").replace(/^﻿/, ""));
}

export function writeJson(file, data) {
  ensureDir(dirname(file));
  writeFileSync(file, JSON.stringify(data, null, 2) + "\n", "utf8");
}

export function readText(file) {
  return readFileSync(file, "utf8").replace(/^﻿/, "");
}

export function writeText(file, text) {
  ensureDir(dirname(file));
  writeFileSync(file, text, "utf8");
}

/** Copie récursive d'un dossier (sans node_modules/.git). N'écrase pas si `overwrite` est faux. */
export function copyDir(src, dest, { overwrite = false } = {}) {
  if (existsSync(dest) && !overwrite) return false;
  cpSync(src, dest, {
    recursive: true,
    force: overwrite,
    filter: (p) => !SKIP_DIRS.has(p.split(/[\\/]/).pop()),
  });
  return true;
}

export function copyFile(src, dest, { overwrite = false } = {}) {
  if (existsSync(dest) && !overwrite) return false;
  ensureDir(dirname(dest));
  copyFileSync(src, dest);
  return true;
}

export const isDir = (p) => existsSync(p) && statSync(p).isDirectory();
export const isFile = (p) => existsSync(p) && statSync(p).isFile();
