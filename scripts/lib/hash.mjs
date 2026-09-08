// Empreintes de contenu : un asset = un hash stable (fichiers triés, chemins relatifs POSIX, CRLF normalisés).
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { relative } from "node:path";
import { walk } from "./fs.mjs";

export const sha1 = (s) => createHash("sha1").update(s).digest("hex");

const norm = (buf) => buf.toString("utf8").replace(/\r\n/g, "\n");

/** Hash d'un fichier seul (contenu, CRLF normalisés). */
export function hashFile(file) {
  return sha1(norm(readFileSync(file)));
}

/**
 * Hash d'un dossier : concatène `chemin-relatif\0contenu\0` pour chaque fichier trié.
 * Ignore les sidecars BONDS (`bonds.meta.json`) pour que la métadonnée ne change pas l'empreinte.
 */
export function hashDir(dir, { ignore = ["bonds.meta.json"] } = {}) {
  const files = walk(dir).filter((f) => !ignore.includes(f.split(/[\\/]/).pop())).sort();
  const h = createHash("sha1");
  for (const f of files) {
    const rel = relative(dir, f).split("\\").join("/");
    h.update(rel).update("\0").update(norm(readFileSync(f))).update("\0");
  }
  return h.digest("hex");
}

/** Hash d'un chemin quel qu'il soit (fichier ou dossier). */
export function hashPath(p) {
  return statSync(p).isDirectory() ? hashDir(p) : hashFile(p);
}
