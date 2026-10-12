// Rendu de promo.html en MP4, image par image, sans dépendance : Chromium (celui que Playwright a
// déjà téléchargé) piloté par le protocole DevTools via le WebSocket natif de Node, puis ffmpeg.
//
//   node promo/render.mjs                      vidéo complète, 30 i/s -> promo/out/rushpilot-promo.mp4
//   node promo/render.mjs --fps 60             60 i/s
//   node promo/render.mjs --stills 2,6,13,19   captures PNG de contrôle (promo/out/still-<t>.png)
//
// Le temps est imposé à la page (window.__render(t)) : aucune image n'est sautée, quelle que soit
// la vitesse de la machine.

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : def;
};
const FPS = Number(opt("fps", 30));
const STILLS = opt("stills", null);
const OUT = opt("out", join(here, "out", "rushpilot-promo.mp4"));
const PAGE = opt("page", "promo.html");
const W = Number(opt("width", 1920));
const H = Number(opt("height", 1080));
mkdirSync(join(here, "out"), { recursive: true });

/** Chromium le plus récent installé par Playwright. */
function findChrome() {
  const root = join(homedir(), "AppData", "Local", "ms-playwright");
  const dirs = readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse();
  for (const d of dirs) {
    for (const sub of ["chrome-win64", "chrome-win"]) {
      const exe = join(root, d, sub, "chrome.exe");
      if (existsSync(exe)) return exe;
    }
  }
  throw new Error("Chromium introuvable dans ms-playwright");
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PORT = 9300 + Math.floor(Math.random() * 500);
const profile = mkdtempSync(join(tmpdir(), "rp-promo-"));
const chrome = spawn(findChrome(), [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  `--window-size=${W},${H}`,
  "--hide-scrollbars",
  "--force-device-scale-factor=1",
  "--allow-file-access-from-files",
  "--disable-gpu-vsync",
  "about:blank",
], { stdio: "ignore" });

let ws;
try {
  // Attend que le port DevTools réponde, puis se branche sur l'onglet.
  let target;
  for (let i = 0; i < 100 && !target; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      target = list.find((x) => x.type === "page");
    } catch {}
    if (!target) await sleep(100);
  }
  if (!target) throw new Error("DevTools ne répond pas");

  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let seq = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const { res, rej } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? rej(new Error(m.error.message)) : res(m.result);
    }
  };
  const cdp = (method, params = {}) =>
    new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => {
    const r = await cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };

  await cdp("Page.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await cdp("Page.navigate", { url: pathToFileURL(join(here, PAGE)).href + "?render=1" });
  for (let i = 0; i < 100; i++) {
    if (await evaluate("document.readyState === 'complete' && typeof window.__ready !== 'undefined'").catch(() => false)) break;
    await sleep(100);
  }
  await evaluate("window.__ready");
  const duration = await evaluate("window.__duration");

  /** Pose l'instant t, laisse le navigateur peindre, capture l'image. */
  const frameAt = async (t, format = "png") => {
    await evaluate(`(window.__render(${t}), new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))`);
    const shot = await cdp("Page.captureScreenshot", { format, clip: { x: 0, y: 0, width: W, height: H, scale: 1 } });
    return Buffer.from(shot.data, "base64");
  };

  if (STILLS) {
    for (const s of STILLS.split(",").map(Number)) {
      const file = join(here, "out", `still-${s.toFixed(2)}.png`);
      writeFileSync(file, await frameAt(s));
      console.log(file);
    }
  } else {
    const total = Math.round(duration * FPS);
    const ff = spawn("ffmpeg", [
      "-y", "-loglevel", "error",
      "-f", "image2pipe", "-framerate", String(FPS), "-i", "-",
      "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p",
      "-movflags", "+faststart", OUT,
    ], { stdio: ["pipe", "inherit", "inherit"] });
    const started = Date.now();
    for (let f = 0; f < total; f++) {
      const buf = await frameAt(f / FPS);
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
      if (f % FPS === 0) process.stdout.write(`\r${f}/${total} images (${Math.round((Date.now() - started) / 1000)} s)`);
    }
    ff.stdin.end();
    await new Promise((r, j) => ff.on("close", (c) => (c === 0 ? r() : j(new Error(`ffmpeg ${c}`)))));
    console.log(`\n${OUT}`);
  }
} finally {
  try { ws?.close(); } catch {}
  chrome.kill();
  await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}
