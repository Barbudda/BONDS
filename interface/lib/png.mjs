// interface/lib/png.mjs — Réduction de PNG en pur Node (node:zlib), sans dépendance native.
//
// Les médias de la banque sont des PNG RGBA 8 bits de 2048 px et 6 à 8 Mo : trop lourds pour
// peupler un écran entier. On les décode, on les réduit par moyenne de zone pondérée par l'alpha
// (pas de liseré sombre autour des détourages) et on ré-encode. Le résultat est mis en cache dans
// interface/.cache/ et reconstruit quand l'original change.

import { inflateSync, deflateSync } from "node:zlib";
import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

const TABLE_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = TABLE_CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Décode un PNG 8 bits RGB/RGBA non entrelacé en RGBA. Renvoie null pour tout autre format. */
export function decoder(buf) {
  if (!buf.subarray(0, 8).equals(SIGNATURE)) return null;
  let pos = 8, w = 0, h = 0, profondeur = 0, typeCouleur = 0, entrelace = 0;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("ascii", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") {
      w = data.readUInt32BE(0); h = data.readUInt32BE(4);
      profondeur = data[8]; typeCouleur = data[9]; entrelace = data[12];
    } else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    pos += 12 + len;
  }
  if (profondeur !== 8 || entrelace !== 0 || (typeCouleur !== 6 && typeCouleur !== 2)) return null;
  const bpp = typeCouleur === 6 ? 4 : 3;
  const brut = inflateSync(Buffer.concat(idat));
  const ligne = w * bpp;
  const px = Buffer.alloc(w * h * bpp);
  for (let y = 0; y < h; y++) {
    const filtre = brut[y * (ligne + 1)];
    const src = y * (ligne + 1) + 1;
    const dst = y * ligne;
    for (let x = 0; x < ligne; x++) {
      const v = brut[src + x];
      const a = x >= bpp ? px[dst + x - bpp] : 0;
      const b = y > 0 ? px[dst - ligne + x] : 0;
      const c = x >= bpp && y > 0 ? px[dst - ligne + x - bpp] : 0;
      let r;
      switch (filtre) {
        case 0: r = v; break;
        case 1: r = v + a; break;
        case 2: r = v + b; break;
        case 3: r = v + ((a + b) >> 1); break;
        case 4: {
          const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
          r = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
          break;
        }
        default: return null;
      }
      px[dst + x] = r & 0xff;
    }
  }
  if (bpp === 4) return { w, h, rgba: px };
  const rgba = Buffer.alloc(w * h * 4);
  for (let i = 0, j = 0; i < px.length; i += 3, j += 4) { rgba[j] = px[i]; rgba[j + 1] = px[i + 1]; rgba[j + 2] = px[i + 2]; rgba[j + 3] = 255; }
  return { w, h, rgba };
}

/** Réduction par moyenne de zone, pondérée par l'alpha. */
export function reduire({ w, h, rgba }, largeur) {
  if (largeur >= w) return { w, h, rgba };
  const W = largeur, H = Math.max(1, Math.round((h * largeur) / w));
  const out = Buffer.alloc(W * H * 4);
  const sx = w / W, sy = h / H;
  for (let Y = 0; Y < H; Y++) {
    const y0 = Math.floor(Y * sy), y1 = Math.min(h, Math.max(y0 + 1, Math.floor((Y + 1) * sy)));
    for (let X = 0; X < W; X++) {
      const x0 = Math.floor(X * sx), x1 = Math.min(w, Math.max(x0 + 1, Math.floor((X + 1) * sx)));
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let y = y0; y < y1; y++) {
        let i = (y * w + x0) * 4;
        for (let x = x0; x < x1; x++, i += 4) {
          const al = rgba[i + 3];
          r += rgba[i] * al; g += rgba[i + 1] * al; b += rgba[i + 2] * al; a += al; n++;
        }
      }
      const o = (Y * W + X) * 4;
      if (a > 0) { out[o] = Math.round(r / a); out[o + 1] = Math.round(g / a); out[o + 2] = Math.round(b / a); }
      out[o + 3] = Math.round(a / n);
    }
  }
  return { w: W, h: H, rgba: out };
}

function morceau(type, data) {
  const t = Buffer.from(type, "ascii");
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
}

/** Encode du RGBA en PNG (filtre « sub » par ligne, suffisant pour des vignettes). */
export function encoder({ w, h, rgba }) {
  const ligne = w * 4;
  const brut = Buffer.alloc(h * (ligne + 1));
  for (let y = 0; y < h; y++) {
    const o = y * (ligne + 1);
    brut[o] = 1;
    for (let x = 0; x < ligne; x++) {
      const v = rgba[y * ligne + x];
      const a = x >= 4 ? rgba[y * ligne + x - 4] : 0;
      brut[o + 1 + x] = (v - a) & 0xff;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([SIGNATURE, morceau("IHDR", ihdr), morceau("IDAT", deflateSync(brut, { level: 6 })), morceau("IEND", Buffer.alloc(0))]);
}

/**
 * Vignette en cache. Renvoie le chemin du fichier à servir : la vignette, ou l'original quand le
 * format n'est pas pris en charge (on ne casse jamais l'affichage pour une question de poids).
 */
export function vignette(original, largeur, dossierCache) {
  const st = statSync(original);
  const cle = createHash("sha1").update(`${original}|${st.mtimeMs}|${st.size}|${largeur}`).digest("hex");
  const cible = join(dossierCache, `${cle}.png`);
  if (existsSync(cible)) return cible;
  const img = decoder(readFileSync(original));
  if (!img) return original;
  mkdirSync(dossierCache, { recursive: true });
  writeFileSync(cible, encoder(reduire(img, largeur)));
  return cible;
}
