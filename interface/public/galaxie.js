// BONDS · galaxie — la page. Vanilla, sans dépendance.
// Vue générale : chaque asset est un point d'une galaxie, chaque famille un bras qui porte son nom.
// Un clic sur une partie plonge vers elle puis l'ouvre en cases lisibles ; une case ouvre la fiche.
// La page lit l'API locale (interface/serveur.mjs) et n'écrit rien elle-même : les écritures
// passent par les scripts de BONDS, côté serveur, après confirmation par le nom du projet.

(() => {
  "use strict";

  // ── Outils ──────────────────────────────────────────────────────────

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
  const sansAccent = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const court = (sha) => (sha ? sha.slice(0, 7) : "?");
  const date = (iso) => (iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "?");
  const vign = (f, l = 640) => `/vignette?f=${encodeURIComponent(f)}&l=${l}`;
  const qq = (s) => `"${s}"`;
  const mouvementReduit = matchMedia("(prefers-reduced-motion: reduce)").matches;

  async function api(chemin) {
    const r = await fetch(chemin, { cache: "no-store" });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erreur || r.statusText);
    return r.json();
  }

  function notifier(texte) {
    const n = $("#notif");
    n.textContent = texte;
    n.classList.add("est-visible");
    clearTimeout(notifier.t);
    notifier.t = setTimeout(() => n.classList.remove("est-visible"), 2000);
  }

  async function copier(texte) {
    try { await navigator.clipboard.writeText(texte); }
    catch {
      const t = Object.assign(document.createElement("textarea"), { value: texte });
      document.body.append(t); t.select(); document.execCommand("copy"); t.remove();
    }
    notifier("Copié");
  }

  const stock = {
    lire(cle, defaut) { try { return JSON.parse(localStorage.getItem(cle)) ?? defaut; } catch { return defaut; } },
    ecrire(cle, v) { try { localStorage.setItem(cle, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
  };


  // ── État ────────────────────────────────────────────────────────────

  const S = {
    etat: null, assets: null, pieces: null, lp: null, projets: null, parId: new Map(),
    panier: stock.lire("bonds.panier", []),
    panierProjet: stock.lire("bonds.panier.projet", ""),
    panierDossier: stock.lire("bonds.panier.dossier", "public/bq"),
    composer: { loadout: "vitrine-premium", poles: new Set(), projet: "" },
    famille: "",      // partie ouverte (vue en cases) ; vide = galaxie générale
    cibleCle: null,   // point cliqué dans la galaxie : sa case est mise en avant
    selection: null,  // point dont la fiche est ouverte
    carte: null,      // point dont la case est survolée
  };
  const vueCourante = () => (S.famille ? `#/f/${S.famille}` : "#/");

  async function charger() {
    const [etat, lp, projets, assets, pieces] = await Promise.all([
      api("/api/etat"), api("/api/loadouts"), api("/api/projets?frais"), api("/api/assets"), api("/api/banque"),
    ]);
    Object.assign(S, { etat, lp, projets, assets, pieces });
    S.parId = new Map(assets.map((a) => [a.id, a]));
    await window.BondsMaillon?.charger();
    await window.BondsPilote?.charger();
  }

  // ── Familles : chacune sa couleur, son bras, son nom dans le ciel ───

  const FAMILLES = [
    { id: "skills", nom: "Skills", rgb: [176, 236, 255] },
    { id: "banque", nom: "Banque", rgb: [110, 232, 196] },
    { id: "agents", nom: "Agents", rgb: [186, 158, 255] },
    { id: "mcp", nom: "MCP", rgb: [118, 172, 255] },
    { id: "design", nom: "Design", rgb: [255, 150, 206] },
    { id: "loadouts", nom: "Loadouts", rgb: [255, 214, 140] },
    { id: "projets", nom: "Projets", rgb: [255, 240, 224] },
    { id: "annexe", nom: "Annexe", rgb: [140, 130, 206] },
    { id: "automatisations", nom: "Automatisations", rgb: [206, 244, 150] }, // Maillon : interface/public/maillon.js
  ];
  const FAM = Object.fromEntries(FAMILLES.map((f) => [f.id, f]));
  const ACCENT = [255, 170, 80];
  const BRAS = ["skills", "banque", "agents", "mcp", "design", "automatisations"];

  function familleAsset(a) {
    if (a.tier === "annexe") return "annexe";
    if (a.type === "agent") return "agents";
    if (a.type === "mcp") return "mcp";
    if (a.type === "design-md") return "design";
    return "skills";
  }

  // ── La galaxie : construction ───────────────────────────────────────

  const G = {
    noeuds: [], poussiere: [], nuages: [], bandes: [], ciel: [], ancres: {}, bras: {},
    survol: null, survolFam: "", angle: 0, vitesse: 0, angleCible: null,
    px: -1e4, py: -1e4, dedans: false, inclinX: 0, inclinY: 0,
    cx: 0, cy: 0, K: 0, cxCible: 0, cyCible: 0, KCible: 1, w: 0, h: 0, dpr: 1, tilt: 0.42,
    sprites: {}, brumes: {}, alpha: Object.fromEntries(FAMILLES.map((f) => [f.id, 1])),
  };
  const TILT_LARGE = 0.42, TILT_ETROIT = 1.0, SPIN = 0.026, D = 9, ARM_IN = 1.18, WIND = 1.55;
  if (new URLSearchParams(location.search).has("test")) window.__galaxie = { G, S, plusProche: (x, y, r) => plusProche(x, y, r), dessiner: () => dessiner(0) };

  function alea(graine) {
    let s = graine >>> 0;
    return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const gauss = (r) => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.2832 * r());
  const angleBras = (b, rho) => b.base + WIND * (rho - ARM_IN);

  function construire() {
    const r = alea(7);
    const noeuds = [];
    const ajouter = (n) => { n.sx = n.sy = -1e4; noeuds.push(n); };

    // Anneau 1 : loadouts et pôles, autour du cœur.
    const LP = [...S.lp.loadouts.map((l) => ({ ...l, pole: false })), ...S.lp.poles.map((p) => ({ ...p, pole: true }))];
    LP.forEach((l, i) => {
      const th = (i / LP.length) * 6.2832 + 0.3;
      ajouter({ cle: `loadout:${l.id}`, fam: "loadouts", nom: l.nom || l.id, sous: l.pole ? "pôle" : "", x: Math.cos(th) * 0.48, z: Math.sin(th) * 0.48, y: 0.02, taille: 3.2, eclat: true, route: `#/loadout/${encodeURIComponent(l.id)}` });
    });

    // Anneau 2 : les projets ; en retard = l'accent.
    S.projets.forEach((p, i, tous) => {
      const th = (i / tous.length) * 6.2832 + 0.12, rr = 0.86 + gauss(r) * 0.015;
      ajouter({
        cle: `projet:${p.nom}`, fam: "projets", nom: p.nom, sous: p.equipe ? (p.etat === "en-retard" ? "en retard" : "à jour") : "non équipé",
        x: Math.cos(th) * rr, z: Math.sin(th) * rr, y: 0.01, taille: p.equipe ? 2.6 : 1.8, accent: p.etat === "en-retard", terne: !p.equipe,
        route: `#/projet/${encodeURIComponent(p.nom)}`,
      });
    });

    // Un bras par famille.
    const parFam = { skills: [], banque: [], agents: [], mcp: [], design: [], annexe: [], automatisations: window.BondsMaillon?.points() ?? [] };
    for (const a of S.assets) {
      const fam = familleAsset(a);
      parFam[fam].push({ cle: `asset:${a.id}`, nom: a.name, sous: fam === "annexe" ? a.type : a.type === "cli" ? "cli" : "", poids: a.projets, route: `#/asset/${encodeURIComponent(a.id)}` });
    }
    parFam.skills.sort((a, b) => b.poids - a.poids || a.nom.localeCompare(b.nom));
    for (const p of [...S.pieces].sort((a, b) => a.categorie.localeCompare(b.categorie) || a.titre.localeCompare(b.titre))) {
      parFam.banque.push({ cle: `piece:${p.id}`, nom: p.titre, sous: p.categorie, route: `#/piece/${encodeURIComponent(p.id)}` });
    }
    G.bras = {};
    BRAS.forEach((fam, k) => {
      const liste = parFam[fam], n = liste.length;
      const B = { base: k * (6.2832 / BRAS.length) + 0.5, longueur: 0.55 + 1.35 * Math.sqrt(n / 240), largeur: 0.05 + 0.07 * Math.sqrt(n / 240), n };
      G.bras[fam] = B;
      liste.forEach((it, i) => {
        const rho = ARM_IN + B.longueur * ((i + 0.5) / n) + gauss(r) * 0.03;
        const th = angleBras(B, rho) + (gauss(r) * B.largeur) / rho;
        ajouter({ ...it, fam, x: Math.cos(th) * rho, z: Math.sin(th) * rho, y: gauss(r) * 0.03, taille: fam === "skills" ? 1.6 + Math.min(0.6, (it.poids || 0) * 0.05) : 1.9 });
      });
      const rho = ARM_IN + B.longueur * 0.62, th = angleBras(B, rho);
      G.ancres[fam] = { x: Math.cos(th) * rho, z: Math.sin(th) * rho, y: 0, rho, th };
    });

    // L'annexe : un halo lointain.
    parFam.annexe.forEach((it) => {
      const rho = 3.15 + Math.pow(r(), 0.7) * 0.85, th = r() * 6.2832;
      ajouter({ ...it, fam: "annexe", x: Math.cos(th) * rho, z: Math.sin(th) * rho, y: gauss(r) * 0.12, taille: 1.25 });
    });

    // Matière : nébuleuses colorées, bandes de poussière sombre, poussière, bulbe, étoiles.
    const mobile = innerWidth < 760;
    const nuages = [], bandes = [], poussiere = [];
    for (const fam of BRAS) {
      const B = G.bras[fam], n = Math.round((mobile ? 10 : 18) + 26 * Math.sqrt(B.n / 240));
      for (let k = 0; k < n; k++) {
        const rho = ARM_IN - 0.25 + (B.longueur + 0.5) * r();
        const th = angleBras(B, rho) + (gauss(r) * (B.largeur + 0.06)) / rho;
        nuages.push({ fam, x: Math.cos(th) * rho, z: Math.sin(th) * rho, y: 0, rayon: 0.2 + r() * 0.28, a: 0.05 + r() * 0.07 });
      }
      for (let k = 0; k < (mobile ? 8 : 16); k++) {
        const rho = ARM_IN - 0.1 + (B.longueur + 0.1) * r();
        const th = angleBras(B, rho) - 0.16 / rho + (gauss(r) * 0.03) / rho;
        bandes.push({ fam, x: Math.cos(th) * rho, z: Math.sin(th) * rho, y: 0, rayon: 0.09 + r() * 0.1, a: 0.35 + r() * 0.25 });
      }
    }
    for (let k = 0; k < 16; k++) nuages.push({ fam: "loadouts", x: gauss(r) * 0.3, z: gauss(r) * 0.3, y: 0, rayon: 0.3 + r() * 0.35, a: 0.06 + r() * 0.06, chaud: true });
    for (let k = 0; k < 12; k++) { const th = r() * 6.2832; nuages.push({ fam: "projets", x: Math.cos(th) * 0.86, z: Math.sin(th) * 0.86, y: 0, rayon: 0.18 + r() * 0.15, a: 0.03 + r() * 0.03 }); }
    for (let k = 0; k < (mobile ? 14 : 28); k++) { const rho = 3.2 + r() * 0.8, th = r() * 6.2832; nuages.push({ fam: "annexe", x: Math.cos(th) * rho, z: Math.sin(th) * rho, y: gauss(r) * 0.1, rayon: 0.45 + r() * 0.4, a: 0.025 + r() * 0.025 }); }

    const nBras = mobile ? 1800 : 5600;
    for (let k = 0; k < nBras; k++) {
      const fam = BRAS[k % BRAS.length], B = G.bras[fam];
      const rho = 0.35 + (ARM_IN - 0.35 + B.longueur + 0.35) * Math.pow(r(), 0.8);
      const th = angleBras(B, rho) + (gauss(r) * (B.largeur + 0.05 + 0.03 * rho)) / Math.max(rho, 0.4);
      poussiere.push({ fam: r() < 0.55 ? fam : "blanc", x: Math.cos(th) * rho, z: Math.sin(th) * rho, y: gauss(r) * 0.03, a: 0.08 + r() * 0.32, s: r() < 0.04 ? 1.6 : 0.9 });
    }
    for (let k = 0; k < (mobile ? 600 : 1600); k++) poussiere.push({ fam: "chaud", x: gauss(r) * 0.32, z: gauss(r) * 0.32, y: gauss(r) * 0.09, a: 0.12 + r() * 0.4, s: 0.9 });
    for (let k = 0; k < (mobile ? 300 : 700); k++) {
      const rho = 3 + 1.5 * Math.sqrt(r()), th = r() * 6.2832;
      poussiere.push({ fam: "annexe", x: Math.cos(th) * rho, z: Math.sin(th) * rho, y: gauss(r) * 0.25, a: 0.06 + r() * 0.2, s: 0.8 });
    }
    // Étoiles du fond, fixes à l'écran : blanches, chaudes ou bleutées, certaines scintillent.
    const ciel = [];
    for (let k = 0; k < (mobile ? 260 : 620); k++) {
      ciel.push({ x: r(), y: r(), s: r() < 0.06 ? 1.7 : r() < 0.4 ? 1.1 : 0.7, a: 0.15 + r() * 0.55, t: r() < 0.3 ? r() * 6.28 : null, c: r() < 0.15 ? 1 : r() < 0.3 ? 2 : 0 });
    }
    Object.assign(G, { noeuds, nuages, bandes, poussiere, ciel });
  }

  // ── La galaxie : rendu ──────────────────────────────────────────────

  const toile = $("#galaxie"), ctx = toile.getContext("2d");

  function sprite(rgb) {
    const t = 64, c = document.createElement("canvas");
    c.width = c.height = t;
    const g = c.getContext("2d"), gr = g.createRadialGradient(t / 2, t / 2, 0, t / 2, t / 2, t / 2);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.12, `rgba(${rgb},0.95)`);
    gr.addColorStop(0.35, `rgba(${rgb},0.28)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, t, t);
    return c;
  }
  function brume(rgb) {
    const t = 128, c = document.createElement("canvas");
    c.width = c.height = t;
    const g = c.getContext("2d"), gr = g.createRadialGradient(t / 2, t / 2, 0, t / 2, t / 2, t / 2);
    gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.35, `rgba(${rgb},0.45)`); gr.addColorStop(0.7, `rgba(${rgb},0.1)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, t, t);
    return c;
  }

  /** Projection du disque : rotation, inclinaison, perspective. Sans K ni centre, elle donne le vecteur écran. */
  function projeteur(a, tilt, roll, cx, cy, K) {
    const ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(tilt), st = Math.sin(tilt), cr = Math.cos(roll), sr = Math.sin(roll);
    return (p) => {
      const xr = p.x * ca - p.z * sa, zr = p.x * sa + p.z * ca;
      const y1 = p.y * ct + zr * st, z1 = -p.y * st + zr * ct;
      const x2 = xr * cr - y1 * sr, y2 = xr * sr + y1 * cr, s = D / (D + z1);
      p.sx = cx + x2 * s * K; p.sy = cy - y2 * s * K; p.prof = s;
      return p;
    };
  }

  function cadrer() {
    G.dpr = Math.min(2, devicePixelRatio || 1);
    G.w = innerWidth; G.h = innerHeight;
    G.tilt = G.w < 760 ? TILT_ETROIT : TILT_LARGE;
    toile.width = G.w * G.dpr; toile.height = G.h * G.dpr;
    const fiche = $("#fiche").classList.contains("est-ouverte") && !S.famille ? $("#fiche").getBoundingClientRect().width + 24 : 0;
    const libre = G.w - (G.w > 900 ? fiche : 0);
    const haut = G.w < 760 ? 76 : 76, bas = 100;
    const Kgen = Math.min((libre - 40) / 2 / 4.7, (G.h - haut - bas - 30) / (2 * 4.1 * Math.sin(G.tilt + 0.08) + 1.2));
    if (!S.famille) {
      G.cxCible = libre / 2;
      G.cyCible = haut + (G.h - haut - bas) * (G.w < 760 ? 0.45 : 0.39);
      G.KCible = Kgen;
      G.angleCible = null;
    } else cameraFamille(Kgen);
    if (!G.K) { G.cx = G.cxCible; G.cy = G.cyCible; G.K = G.KCible; }
  }

  /** Caméra d'une partie : on tourne le disque pour l'amener devant, on grossit, on la centre en haut. */
  function cameraFamille(Kgen) {
    const fam = S.famille;
    let ancre = G.ancres[fam], zoom = 2.5, a = G.angle;
    if (ancre) {
      const voulu = -Math.PI / 2 - Math.atan2(ancre.z, ancre.x);
      a = G.angle + ((((voulu - G.angle) % 6.2832) + 9.4248) % 6.2832) - 3.1416;
    } else if (fam === "loadouts") { ancre = { x: 0, y: 0, z: 0 }; zoom = 4.2; }
    else if (fam === "projets") { ancre = { x: 0, y: 0, z: -0.6 }; zoom = 3; a = G.angle; }
    else { ancre = { x: 0, y: 0, z: 0 }; zoom = 1.25; }
    G.angleCible = a;
    const v = projeteur(a, G.tilt, 0, 0, 0, 1)({ ...ancre });
    const K = Kgen * zoom;
    G.KCible = K;
    G.cxCible = G.w / 2 - K * v.sx;
    G.cyCible = G.h * 0.3 - K * v.sy;
  }

  // Une seule boucle à la fois : elle s'arrête quand l'onglet est caché et repart à son retour.
  let dernier = 0, enBoucle = false, compteur = 0;
  function demarrer() {
    if (enBoucle) return;
    enBoucle = true; dernier = 0;
    requestAnimationFrame(image);
  }
  function image(t) {
    if (document.hidden) { enBoucle = false; return; }
    const dt = Math.min(0.05, (t - (dernier || t)) / 1000);
    dernier = t;
    if (G.angleCible != null) { G.angle += (G.angleCible - G.angle) * Math.min(1, dt * 2.4); G.vitesse = 0; }
    else {
      const cible = mouvementReduit || G.survol ? 0 : SPIN;
      G.vitesse += (cible - G.vitesse) * Math.min(1, dt * 3);
      G.angle += G.vitesse * dt;
    }
    const libre = G.dedans && !mouvementReduit && !S.famille;
    G.inclinX += ((libre ? ((G.px - G.cx) / G.w) * 0.16 : 0) - G.inclinX) * Math.min(1, dt * 2.5);
    G.inclinY += ((libre ? ((G.py - G.cy) / G.h) * 0.12 : 0) - G.inclinY) * Math.min(1, dt * 2.5);
    const k = Math.min(1, dt * (S.famille ? 2.6 : 4));
    G.cx += (G.cxCible - G.cx) * k; G.cy += (G.cyCible - G.cy) * k; G.K += (G.KCible - G.K) * k;
    for (const f of FAMILLES) {
      const but = S.famille ? (f.id === S.famille ? 1 : 0.04) : G.survolFam ? (f.id === G.survolFam ? 1 : 0.4) : 1;
      G.alpha[f.id] += (but - G.alpha[f.id]) * Math.min(1, dt * 5);
    }
    // Derrière les cases, la galaxie n'a pas besoin de 60 images par seconde.
    const calme = S.famille && document.body.classList.contains("cases-visibles");
    if (!calme || compteur++ % 6 === 0) dessiner(t / 1000);
    requestAnimationFrame(image);
  }

  const TEINTE = { blanc: [228, 232, 255], chaud: [255, 222, 186] };
  const teinte = (fam) => TEINTE[fam] ?? FAM[fam].rgb;
  const alphaDe = (fam) => G.alpha[fam] ?? G.alpha[fam === "chaud" ? "loadouts" : "skills"];

  function dessiner(temps) {
    const { cx, cy, K, dpr, w, h } = G;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const proj = projeteur(G.angle, G.tilt + G.inclinY, G.inclinX, cx, cy, K);
    const dome = (p) => {
      if (!G.dedans || S.famille) return 0;
      const dx = p.sx - G.px, dy = p.sy - G.py, d2 = dx * dx + dy * dy;
      if (d2 > 12100) return 0;
      const l = 1 - Math.sqrt(d2) / 110;
      return l * l;
    };
    ctx.globalCompositeOperation = "lighter";

    // 1. Étoiles du fond.
    const couleursCiel = ["rgb(236,234,255)", "rgb(255,214,170)", "rgb(170,200,255)"];
    for (let c = 0; c < 3; c++) {
      ctx.fillStyle = couleursCiel[c];
      for (const e of G.ciel) {
        if (e.c !== c) continue;
        ctx.globalAlpha = e.t == null || mouvementReduit ? e.a : e.a * (0.55 + 0.45 * Math.sin(temps * 1.3 + e.t));
        ctx.fillRect(e.x * w - G.inclinX * 40 - e.s / 2, e.y * h - G.inclinY * 30 - e.s / 2, e.s, e.s);
      }
    }

    // 2. Nébuleuses, colorées par famille.
    for (const n of G.nuages) {
      proj(n);
      const d = n.rayon * K * n.prof * 2.4;
      if (n.sx + d < 0 || n.sx - d > w || n.sy + d < 0 || n.sy - d > h) continue;
      ctx.globalAlpha = n.a * alphaDe(n.fam);
      ctx.drawImage(n.chaud ? G.brumes.chaud : G.brumes[n.fam], n.sx - d, n.sy - d * (0.35 + Math.sin(G.tilt) * 0.65), d * 2, d * 2 * (0.35 + Math.sin(G.tilt) * 0.65));
    }

    // 3. Bandes de poussière sombre, le long du bord intérieur des bras.
    ctx.globalCompositeOperation = "source-over";
    for (const b of G.bandes) {
      proj(b);
      const d = b.rayon * K * b.prof * 2;
      ctx.globalAlpha = b.a * Math.min(1, alphaDe(b.fam) + 0.2);
      ctx.drawImage(G.brumes.sombre, b.sx - d, b.sy - d * 0.5, d * 2, d);
    }
    ctx.globalCompositeOperation = "lighter";

    // 4. Le cœur : une lueur chaude aplatie.
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(1, Math.sin(G.tilt) + 0.1);
    const gb = ctx.createRadialGradient(0, 0, 0, 0, 0, K * 1.2);
    const ac = S.famille && S.famille !== "loadouts" ? 0.25 : 1;
    gb.addColorStop(0, `rgba(255,240,220,${0.75 * ac})`); gb.addColorStop(0.18, `rgba(255,196,140,${0.32 * ac})`);
    gb.addColorStop(0.5, `rgba(170,110,220,${0.1 * ac})`); gb.addColorStop(1, "rgba(80,40,140,0)");
    ctx.globalAlpha = 1; ctx.fillStyle = gb; ctx.beginPath(); ctx.arc(0, 0, K * 1.2, 0, 6.2832); ctx.fill();
    ctx.restore();

    // 5. Poussière, regroupée par teinte.
    const groupes = {};
    for (const p of G.poussiere) (groupes[p.fam] ??= []).push(p);
    for (const [fam, liste] of Object.entries(groupes)) {
      const rgb = teinte(fam), af = alphaDe(fam);
      if (af < 0.03) continue;
      ctx.fillStyle = `rgb(${rgb})`;
      for (const p of liste) {
        proj(p);
        if (p.sx < -4 || p.sx > w + 4 || p.sy < -4 || p.sy > h + 4) continue;
        const l = dome(p);
        ctx.globalAlpha = Math.min(1, p.a * (0.55 + 0.45 * p.prof) * af * (1 + l * 2.2));
        const s = p.s * (1 + l * 0.8) * Math.max(1, K / 260);
        ctx.fillRect(p.sx - s / 2, p.sy - s / 2 - l * 14, s, s);
      }
    }

    // 6. Les points cliquables.
    const echelle = Math.max(0.55, Math.min(1.6, K / 150));
    for (const n of G.noeuds) {
      proj(n);
      const l = dome(n);
      n.sy -= l * 14;
      const af = alphaDe(n.fam);
      if (af < 0.03) { n.cache = true; continue; }
      n.cache = false;
      const actif = n === G.survol || n.cle === S.selection || n.cle === S.carte;
      let a = (n.terne ? 0.45 : 0.9) * (0.6 + 0.4 * n.prof) * af;
      if (n.fam === "annexe" && S.famille !== "annexe") a *= 0.6;
      const taille = n.taille * echelle * (1 + l * 0.6) * (actif ? 1.7 : 1);
      ctx.globalAlpha = Math.min(1, a * (1 + l * 1.4) + (actif ? 0.5 : 0));
      const d = taille * 9;
      ctx.drawImage(n.accent || actif ? G.sprites.accent : G.sprites[n.fam], n.sx - d / 2, n.sy - d / 2, d, d);
      if (n.eclat && af > 0.5) {
        // Une petite croix de lumière sur les loadouts : les repères du cœur.
        ctx.strokeStyle = `rgba(${FAM.loadouts.rgb},.5)`; ctx.lineWidth = 0.8;
        const e = taille * 4.5;
        ctx.beginPath(); ctx.moveTo(n.sx - e, n.sy); ctx.lineTo(n.sx + e, n.sy); ctx.moveTo(n.sx, n.sy - e * 0.7); ctx.lineTo(n.sx, n.sy + e * 0.7); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    // 7. Anneau autour du point survolé, sélectionné ou dont la case est survolée.
    for (const cle of new Set([G.survol?.cle, S.selection, S.carte])) {
      const n = cle && G.noeuds.find((x) => x.cle === cle);
      if (!n || n.cache) continue;
      ctx.strokeStyle = `rgba(${ACCENT},.95)`; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(n.sx, n.sy, 7 + n.taille * echelle * 1.6, 0, 6.2832); ctx.stroke();
    }
    placerEtiquette();
    placerParties(proj);
  }

  function plusProche(x, y, rayon) {
    let meilleur = null, best = rayon * rayon;
    for (const n of G.noeuds) {
      if (n.cache) continue;
      const dx = n.sx - x, dy = n.sy - y, d = dx * dx + dy * dy;
      if (d < best) { best = d; meilleur = n; }
    }
    return meilleur;
  }

  // ── Survol : le nom du point ────────────────────────────────────────

  const etiquette = $("#etiquette");
  function placerEtiquette() {
    const n = G.survol;
    if (!n || S.famille) { etiquette.hidden = true; etiquette.dataset.cle = ""; return; }
    if (etiquette.dataset.cle !== n.cle) {
      etiquette.dataset.cle = n.cle;
      etiquette.innerHTML = `<b>${h(n.nom)}</b><span>${h(FAM[n.fam].nom)}${n.sous ? ` · ${h(n.sous)}` : ""}</span>`;
      etiquette.hidden = false;
    }
    const w = etiquette.offsetWidth, hh = etiquette.offsetHeight;
    let x = n.sx + 16, y = n.sy - hh / 2;
    if (x + w > G.w - 12) x = n.sx - 16 - w;
    x = Math.max(12, x);
    y = Math.max(72, Math.min(G.h - hh - 96, y));
    etiquette.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  }

  // ── Les parties : leur nom écrit dans la galaxie ────────────────────

  function rendreParties() {
    const compte = (f) => G.noeuds.filter((n) => n.fam === f).length;
    $("#parties").innerHTML = FAMILLES.map((f) => `<button class="partie" data-fam="${f.id}" style="--rgb:${f.rgb.join(",")}"><i></i>${f.nom}<span>${compte(f.id)}</span></button>`).join("");
    for (const b of $$("#parties .partie")) { b._w = b.offsetWidth; b._h = b.offsetHeight; }
  }

  function placerParties(proj) {
    const boutons = $$("#parties .partie");
    if (S.famille || !boutons.length) return;
    const sa = Math.sin(G.angle), ca = Math.cos(G.angle);
    const pos = boutons.map((b) => {
      const fam = b.dataset.fam;
      let p, dy = 0;
      if (G.ancres[fam]) { p = proj({ ...G.ancres[fam] }); dy = 22; }
      else if (fam === "loadouts") { p = proj({ x: 0, y: 0, z: 0 }); dy = -G.K * 0.6; }
      else if (fam === "projets") { p = proj({ x: -sa * 0.86, y: 0, z: -ca * 0.86 }); dy = 24; }
      else { p = proj({ x: sa * 3.9, y: 0, z: ca * 3.9 }); dy = -26; }
      return { b, x: p.sx - b._w / 2, y: p.sy + dy - b._h / 2, w: b._w, h: b._h };
    });
    // Jamais deux noms l'un sur l'autre, jamais sous la tête ni sur la recherche.
    pos.sort((a, b) => a.y - b.y);
    for (let i = 0; i < pos.length; i++) {
      for (let j = 0; j < i; j++) {
        const A = pos[i], B = pos[j];
        if (A.x < B.x + B.w + 6 && B.x < A.x + A.w + 6 && A.y < B.y + B.h + 4 && B.y < A.y + A.h + 4) A.y = B.y + B.h + 4;
      }
    }
    G.zonesParties = [];
    for (const q of pos) {
      q.x = Math.max(12, Math.min(G.w - q.w - 12, q.x));
      q.y = Math.max(70, Math.min(G.h - q.h - 92, q.y));
      q.b.style.transform = `translate3d(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px, 0)`;
      q.b.classList.toggle("est-survolee", G.survolFam === q.b.dataset.fam);
      G.zonesParties.push({ fam: q.b.dataset.fam, x: q.x, y: q.y, w: q.w, h: q.h });
    }
  }

  // Les noms laissent passer la souris (ils ne cachent aucun point) : un point proche a la
  // priorité, le nom ne répond que là où aucun point n'est visé. Au clavier, ce sont des boutons.
  const partieSous = (x, y) => (G.zonesParties ?? []).find((z) => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h)?.fam ?? "";
  $("#parties").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-fam]");
    if (b) { S.cibleCle = null; location.hash = `#/f/${b.dataset.fam}`; }
  });

  toile.addEventListener("pointermove", (ev) => {
    G.px = ev.clientX; G.py = ev.clientY; G.dedans = true;
    if (S.famille) return;
    G.survol = plusProche(ev.clientX, ev.clientY, ev.pointerType === "touch" ? 26 : 18);
    G.survolFam = G.survol?.fam ?? partieSous(ev.clientX, ev.clientY);
    toile.style.cursor = G.survolFam ? "pointer" : "default";
  });
  toile.addEventListener("pointerleave", () => { G.dedans = false; G.survol = null; G.survolFam = ""; G.px = G.py = -1e4; });
  toile.addEventListener("click", (ev) => {
    if (S.famille) return;
    const n = plusProche(ev.clientX, ev.clientY, 26);
    const fam = n?.fam ?? partieSous(ev.clientX, ev.clientY);
    if (fam) { S.cibleCle = n?.cle ?? null; location.hash = `#/f/${fam}`; }
    else if (!$("#fiche").hidden) location.hash = "#/";
  });

  // ── Une partie ouverte : la plongée, puis des cases à lire ──────────

  const VF = { filtre: "", limite: 240 };

  function ouvrirFamille(fam) {
    if (!FAM[fam]) { location.hash = "#/"; return; }
    const deja = S.famille === fam;
    S.famille = fam;
    G.survol = null; G.survolFam = "";
    document.body.classList.add("en-famille");
    if (!deja) {
      VF.filtre = ""; VF.limite = 240;
      document.body.classList.remove("cases-visibles");
      cadrer();
      rendreFamille();
      clearTimeout(ouvrirFamille.t);
      ouvrirFamille.t = setTimeout(() => { if (S.famille === fam) document.body.classList.add("cases-visibles"); mettreEnAvant(); }, mouvementReduit ? 0 : 750);
    } else mettreEnAvant();
  }

  function fermerFamille() {
    if (!S.famille) return;
    S.famille = ""; S.cibleCle = null; S.carte = null;
    document.body.classList.remove("cases-visibles", "en-famille");
    cadrer();
  }

  function mettreEnAvant() {
    $$("#famille-grille .case.est-cible").forEach((c) => c.classList.remove("est-cible"));
    if (!S.cibleCle) return;
    let c = $(`#famille-grille [data-cle="${CSS.escape(S.cibleCle)}"]`);
    if (!c && VF.limite < 5000) { VF.limite = 5000; rendreCases(); c = $(`#famille-grille [data-cle="${CSS.escape(S.cibleCle)}"]`); }
    if (c) {
      c.classList.add("est-cible");
      // On ne fait défiler que la grille, jamais la page.
      const g = $("#famille-grille");
      g.scrollTop += c.getBoundingClientRect().top - g.getBoundingClientRect().top - (g.clientHeight - c.offsetHeight) / 2;
    }
  }

  const sourceCourte = (s) => {
    if (!s) return "";
    const gh = String(s).match(/github\.com\/([^/]+\/[^/#?]+)/);
    if (gh) return gh[1];
    if (/^second:/.test(s)) return "Second";
    return String(s).replace(/^https?:\/\//, "").slice(0, 48);
  };
  const ligne = (k, v) => (v ? `<dt>${k}</dt><dd>${v}</dd>` : "");

  function casesDe(fam) {
    if (fam === "automatisations") return window.BondsMaillon?.cases() ?? [];
    if (fam === "banque") {
      return S.pieces.map((p) => {
        const img = p.categorie === "media" ? (p.vignette && /\.(png|jpe?g|webp)$/i.test(p.vignette) ? p.vignette : (p.fichiers || []).find((f) => /\.(png|jpe?g|webp)$/i.test(f))) : null;
        return {
          cle: `piece:${p.id}`, route: `#/piece/${encodeURIComponent(p.id)}`, texte: `${p.titre} ${p.id} ${p.resume} ${(p.tags || []).join(" ")}`,
          html: `${img ? `<img class="case__image" src="${vign(`${p.chemin}/${img}`, 420)}" alt="" loading="lazy">` : ""}
            <span class="case__tete"><b class="case__nom">${h(p.titre)}</b><span class="case__statut">${h(p.categorie)}</span></span>
            <p class="case__resume">${h(p.resume)}</p>
            <dl class="case__meta">${ligne("id", h(p.id))}${ligne("api", h(p.api))}${ligne("poids", h(p.poids))}${ligne("tags", h((p.tags || []).slice(0, 5).join(", ")))}${ligne("statut", h(p.statut))}</dl>`,
        };
      });
    }
    if (fam === "projets") {
      return S.projets.map((p) => {
        const e = p.ecart ?? {};
        const etat = { "a-jour": "à jour", "en-retard": "en retard", libre: "non équipé", erreur: "erreur" }[p.etat];
        return {
          cle: `projet:${p.nom}`, route: `#/projet/${encodeURIComponent(p.nom)}`, texte: `${p.nom} ${p.loadout ?? ""} ${(p.stack || []).join(" ")}`,
          html: `<span class="case__tete"><b class="case__nom">${h(p.nom)}</b><span class="case__statut ${p.etat === "en-retard" ? "case__statut--accent" : ""}">${etat}</span></span>
            <dl class="case__meta">${p.equipe
              ? `${ligne("loadout", h(p.loadout + (p.poles.length ? ` + ${p.poles.join(", ")}` : "")))}${ligne("équipé", h(date(p.equipeLe)))}${ligne("écart", e.erreur ? h(e.erreur) : `${e.modifies?.length ?? 0} modifiés · ${e.nouveaux?.length ?? 0} nouveaux${e.retires?.length ? ` · ${e.retires.length} retirés` : ""}`)}${ligne("BONDS", p.retardCommits ? `${p.retardCommits} commits de retard` : "à jour")}`
              : `${ligne("stack", h((p.stack || []).join(", ")))}${ligne("suggéré", h(p.suggestion?.loadout ?? "base"))}`}</dl>`,
        };
      });
    }
    if (fam === "loadouts") {
      return [...S.lp.loadouts.map((l) => ({ ...l, pole: false })), ...S.lp.poles.map((p) => ({ ...p, pole: true }))].map((l) => ({
        cle: `loadout:${l.id}`, route: `#/loadout/${encodeURIComponent(l.id)}`, texte: `${l.nom} ${l.id} ${l.description_fr}`,
        html: `<span class="case__tete"><b class="case__nom">${h(l.nom || l.id)}</b><span class="case__statut">${l.pole ? "pôle" : "loadout"}</span></span>
          <p class="case__resume">${h(l.description_fr)}</p>
          <dl class="case__meta">${ligne("id", h(l.id))}${ligne("hérite", h(l.herite))}${ligne("contenu", `${l.skills.length} skills · ${l.agents.length} agents · ${l.mcp.length} MCP`)}${ligne("secrets", h(l.secrets.join(", ")))}</dl>`,
      }));
    }
    return S.assets.filter((a) => familleAsset(a) === fam).sort((a, b) => a.name.localeCompare(b.name)).map((a) => ({
      cle: `asset:${a.id}`, route: `#/asset/${encodeURIComponent(a.id)}`, texte: `${a.name} ${a.resume_fr} ${a.description} ${(a.tags || []).join(" ")} ${(a.categories || []).join(" ")}`,
      html: `<span class="case__tete"><b class="case__nom">${h(a.name)}</b><span class="case__statut case__statut--${h(a.statut)}">${h(a.statut)}</span></span>
        <p class="case__resume">${h(a.resume_fr || a.description || "")}</p>
        <dl class="case__meta">${fam === "annexe" ? ligne("type", h(a.type)) : ""}${ligne("catégories", h((a.categories || []).join(", ")))}${ligne("source", h(sourceCourte(a.source)))}${ligne("licence", h(a.licence))}${ligne("usage", [a.loadouts.length ? `${a.loadouts.length} loadout${a.loadouts.length > 1 ? "s" : ""}` : "", a.projets ? `${a.projets} projet${a.projets > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · "))}</dl>`,
    }));
  }

  function rendreFamille() {
    const f = FAM[S.famille];
    $("#famille-titre").innerHTML = `<i style="--rgb:${f.rgb.join(",")}"></i>${f.nom}`;
    $("#famille-filtre").value = VF.filtre;
    rendreCases();
  }

  function rendreCases() {
    const q = sansAccent(VF.filtre);
    const toutes = casesDe(S.famille);
    const liste = q ? toutes.filter((c) => sansAccent(c.texte).includes(q)) : toutes;
    $("#famille-compte").textContent = q ? `${liste.length} / ${toutes.length}` : `${toutes.length}`;
    const vis = liste.slice(0, VF.limite);
    $("#famille-grille").innerHTML = vis.map((c) => `<a class="case" href="${c.route}" data-cle="${h(c.cle)}">${c.html}</a>`).join("")
      + (liste.length > VF.limite ? `<button class="bouton famille__plus" data-plus>+ ${liste.length - VF.limite}</button>` : "")
      + (liste.length ? "" : `<p class="famille__vide">Rien.</p>`);
  }

  $("#famille-filtre").addEventListener("input", (ev) => { VF.filtre = ev.target.value; VF.limite = 240; rendreCases(); });
  $("#famille-grille").addEventListener("click", (ev) => {
    if (ev.target.closest("[data-plus]")) { VF.limite += 480; rendreCases(); }
  });
  $("#famille-grille").addEventListener("pointerover", (ev) => { S.carte = ev.target.closest(".case")?.dataset.cle ?? null; });
  $("#famille-grille").addEventListener("pointerleave", () => { S.carte = null; });

  // ── Menu (régénérer, doctor) ────────────────────────────────────────

  function rendreMenu() {
    const e = S.etat;
    const perime = e.manifeste.bondsCommit && e.head && e.manifeste.bondsCommit !== e.head;
    $("#menu-bouton").classList.toggle("a-signal", !!perime);
    const missions = window.BondsPilote?.ouvertes() ?? 0;
    $("#menu-liste").innerHTML = `
      ${window.BondsPilote ? `<button data-pilote-ouvrir>Confier à Claude${missions ? ` <em>${missions} en file</em>` : ""}</button>` : ""}
      <button data-cmd="manifest">Manifeste${perime ? ` <em>périmé</em>` : ""}</button>
      <button data-cmd="banque">Registre banque</button>
      <button data-cmd="doctor">Doctor</button>
      <button data-relire>Relire</button>`;
  }
  $("#menu-bouton").addEventListener("click", () => {
    const l = $("#menu-liste");
    l.hidden = !l.hidden;
    $("#menu-bouton").setAttribute("aria-expanded", String(!l.hidden));
  });
  $("#menu-liste").addEventListener("click", async (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    $("#menu-liste").hidden = true;
    if (b.dataset.relire !== undefined) { await rafraichir(); notifier("Relu"); return; }
    if (b.dataset.piloteOuvrir !== undefined) { location.hash = "#/pilote"; return; }
    const titres = { manifest: "npm run manifest", banque: "npm run banque", doctor: "npm run doctor" };
    const code = await executer({ action: b.dataset.cmd }, titres[b.dataset.cmd]);
    if (b.dataset.cmd !== "doctor" && code === 0) await rafraichir();
  });

  // ── Fiche ───────────────────────────────────────────────────────────

  function ouvrirFiche(html, { large = false, cle = null } = {}) {
    const f = $("#fiche");
    $("#fiche-corps").innerHTML = html;
    $("#fiche-corps").scrollTop = 0;
    f.classList.toggle("fiche--large", large);
    f.hidden = false;
    S.selection = cle;
    requestAnimationFrame(() => { f.classList.add("est-ouverte"); cadrer(); });
  }
  function fermerFiche() {
    const f = $("#fiche");
    f.classList.remove("est-ouverte");
    S.selection = null;
    cadrer();
    setTimeout(() => { if (!f.classList.contains("est-ouverte")) { f.hidden = true; $("#fiche-corps").innerHTML = ""; } }, 600);
  }
  $("#fiche-fermer").addEventListener("click", () => { location.hash = vueCourante(); });

  const ligneDl = (k, v) => (v ? `<dt>${k}</dt><dd>${v}</dd>` : "");

  async function ficheAsset(id) {
    let a;
    try { a = await api(`/api/asset?id=${encodeURIComponent(id)}`); } catch (e) { notifier(e.message); return; }
    ouvrirFiche(`
      <p class="fiche__sur"><span class="puce">${h(a.type)}</span><span class="puce ${a.tier === "core" ? "puce--claire" : ""}">${h(a.tier)}</span><span class="puce">${h(a.statut)}</span></p>
      <h2 class="fiche__titre">${h(a.name)}</h2>
      ${a.resume_fr ? `<p class="fiche__resume">${h(a.resume_fr)}</p>` : ""}
      ${a.description && a.description !== a.resume_fr ? `<p class="fiche__desc">${h(a.description)}</p>` : ""}
      <dl>
        ${ligneDl("chemin", h(a.path))}
        ${ligneDl("source", h(a.source))}
        ${ligneDl("licence", h(a.licence))}
        ${a.secret?.length ? ligneDl("secrets", a.secret.map((s) => `<code>\${${h(s)}}</code>`).join(" ")) : ""}
      </dl>
      ${a.loadouts.length ? `<h3>Loadouts</h3><div class="nuee">${a.loadouts.map((l) => `<a class="puce puce--claire" href="#/loadout/${encodeURIComponent(l.replace(/^pôle /, ""))}">${h(l)}</a>`).join("")}</div>` : ""}
      ${a.projets.length ? `<h3>Projets</h3><div class="nuee">${a.projets.map((p) => `<a class="puce" href="#/projet/${encodeURIComponent(p)}">${h(p)}</a>`).join("")}</div>` : ""}
      ${a.contenu ? `<details class="repli"><summary>Contenu</summary><pre>${h(a.contenu)}</pre></details>` : ""}
      <div class="actions"><button class="bouton" data-copier="${h(a.id)}">Copier l'id</button></div>`, { cle: `asset:${a.id}` });
  }

  // ── Banque ──────────────────────────────────────────────────────────

  const EXT_IMG = /\.(png|jpe?g|webp|gif|svg)$/i, EXT_VID = /\.(mp4|webm)$/i;

  function markdown(md) {
    const lignes = String(md || "").replace(/\r/g, "").split("\n");
    const inline = (s) => h(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
    const out = [];
    let i = 0;
    while (i < lignes.length) {
      const l = lignes[i];
      if (/^```/.test(l)) {
        const bloc = [];
        i++;
        while (i < lignes.length && !/^```/.test(lignes[i])) bloc.push(lignes[i++]);
        i++;
        out.push(`<pre><code>${h(bloc.join("\n"))}</code></pre>`);
      } else if (/^#{1,4}\s/.test(l)) {
        const n = l.match(/^#+/)[0].length;
        out.push(`<h${n + 1}>${inline(l.replace(/^#+\s*/, ""))}</h${n + 1}>`); i++;
      } else if (/^\s*[-*]\s/.test(l) || /^\s*\d+\.\s/.test(l)) {
        const ordonne = /^\s*\d+\./.test(l), items = [];
        while (i < lignes.length && (/^\s*([-*]|\d+\.)\s/.test(lignes[i]) || /^\s{2,}\S/.test(lignes[i]))) {
          if (/^\s*([-*]|\d+\.)\s/.test(lignes[i])) items.push(lignes[i].replace(/^\s*([-*]|\d+\.)\s/, ""));
          else items[items.length - 1] += " " + lignes[i].trim();
          i++;
        }
        out.push(`<${ordonne ? "ol" : "ul"}>${items.map((x) => `<li>${inline(x)}</li>`).join("")}</${ordonne ? "ol" : "ul"}>`);
      } else if (/^\|/.test(l)) {
        const rangs = [];
        while (i < lignes.length && /^\|/.test(lignes[i])) rangs.push(lignes[i++]);
        const cells = (rg) => rg.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
        const corps = rangs.filter((rg) => !/^\|[\s:|-]+\|$/.test(rg));
        out.push(`<table>${corps.map((rg, k) => `<tr>${cells(rg).map((c) => (k ? `<td>${inline(c)}</td>` : `<th>${inline(c)}</th>`)).join("")}</tr>`).join("")}</table>`);
      } else if (!l.trim()) i++;
      else {
        const para = [];
        while (i < lignes.length && lignes[i].trim() && !/^(#|```|\s*[-*]\s|\||\s*\d+\.\s)/.test(lignes[i])) para.push(lignes[i++]);
        out.push(`<p>${inline(para.join(" "))}</p>`);
      }
    }
    return out.join("");
  }

  async function fichePiece(id) {
    let p;
    try { p = await api(`/api/piece?id=${encodeURIComponent(id)}`); } catch (e) { notifier(e.message); return; }
    const dans = S.panier.includes(p.id);
    const medias = p.categorie === "media" ? (p.fichiers || []).filter((f) => EXT_IMG.test(f) || EXT_VID.test(f)) : [];
    const src = (f, l = 1400) => (EXT_VID.test(f) ? `/banque/${p.chemin}/${f}` : vign(`${p.chemin}/${f}`, l));
    const vue = (f) => (EXT_VID.test(f) ? `<video src="${h(src(f))}" muted loop autoplay playsinline controls></video>` : `<img src="${h(src(f))}" alt="${h(f)}">`);
    ouvrirFiche(`
      <p class="fiche__sur"><span class="puce">${h(p.categorie)}</span>${p.api ? `<span class="puce puce--claire">${h(p.api)}</span>` : ""}</p>
      <h2 class="fiche__titre">${h(p.titre)}</h2>
      <p class="fiche__resume">${h(p.resume)}</p>
      <div class="fiche__demo" id="fiche-demo">${medias.length ? vue(medias[0]) : `<iframe src="/banque/${h(p.demo)}" title="${h(p.titre)}"></iframe>`}</div>
      ${medias.length > 1 ? `<div class="galerie">${medias.map((f, k) => `<button data-media="${h(f)}" data-src="${h(src(f))}" aria-pressed="${k === 0}" title="${h(f)}">${EXT_VID.test(f) ? `<video src="${h(src(f))}#t=0.5" muted preload="metadata"></video>` : `<img src="${h(src(f, 240))}" alt="" loading="lazy">`}</button>`).join("")}</div>` : ""}
      <div class="actions">
        <button class="bouton ${dans ? "" : "bouton--action"}" data-panier="${h(p.id)}">${dans ? "Retirer du panier" : "Au panier"}</button>
        <a class="bouton" href="/banque/${h(p.demo)}" target="_blank" rel="noopener">Démo</a>
      </div>
      ${p.assemble?.length ? `<h3>Assemble</h3><div class="nuee">${p.assemble.map((x) => `<a class="puce puce--claire" href="#/piece/${encodeURIComponent(x)}">${h(x)}</a>`).join("")}</div>` : ""}
      ${p.reglages?.length ? `<h3>Réglages</h3><div class="lecture"><table>${p.reglages.map((rg) => `<tr><td><code>${h(rg.nom)}</code></td><td>${h(rg.defaut)}</td><td>${h(rg.effet)}</td></tr>`).join("")}</table></div>` : ""}
      ${p.readme ? `<details class="repli"><summary>Mode d'emploi</summary><div class="lecture">${markdown(p.readme)}</div></details>` : ""}`, { large: true, cle: `piece:${p.id}` });
  }

  // ── Panier ──────────────────────────────────────────────────────────

  function basculerPanier(id) {
    S.panier = S.panier.includes(id) ? S.panier.filter((x) => x !== id) : [...S.panier, id];
    stock.ecrire("bonds.panier", S.panier);
    rendrePanier();
  }

  function optionsProjets(choisi) {
    const eq = S.projets.filter((p) => p.equipe), li = S.projets.filter((p) => !p.equipe);
    const opt = (p) => `<option value="${h(p.nom)}" ${p.nom === choisi ? "selected" : ""}>${h(p.nom)}</option>`;
    return `<option value="">Projet…</option><optgroup label="Équipés">${eq.map(opt).join("")}</optgroup>${li.length ? `<optgroup label="Non équipés">${li.map(opt).join("")}</optgroup>` : ""}`;
  }
  const cheminProjet = (nom) => S.projets.find((p) => p.nom === nom)?.chemin ?? "<projet>";

  function lignePanier() {
    return `npm run banque-composer -- --pieces ${S.panier.join(",")} --vers ${qq(`${cheminProjet(S.panierProjet)}/${S.panierDossier}`)} --dry-run`;
  }

  function rendrePanier() {
    const el = $("#panier");
    if (!S.panier.length) { el.hidden = true; return; }
    el.hidden = false;
    const ouvert = el.classList.contains("est-ouvert");
    el.innerHTML = `
      <button class="panier__tete" data-deplier aria-expanded="${ouvert}">Panier <b>${S.panier.length}</b></button>
      <div class="panier__detail">
        <ul class="panier__liste">${S.panier.map((id) => `<li><a href="#/piece/${encodeURIComponent(id)}">${h(id)}</a><button class="bouton bouton--rond bouton--petit bouton--fantome" data-retirer="${h(id)}" aria-label="Retirer ${h(id)}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></li>`).join("")}</ul>
        <select id="panier-projet" aria-label="Projet">${optionsProjets(S.panierProjet)}</select>
        <input id="panier-dossier" aria-label="Sous-dossier" value="${h(S.panierDossier)}">
        <div class="actions">
          <button class="bouton" data-essai ${S.panierProjet ? "" : "disabled"}>Essai</button>
          <button class="bouton bouton--action" data-emporter ${S.panierProjet ? "" : "disabled"}>Emporter</button>
          <button class="bouton bouton--fantome" data-copier-ligne>Commande</button>
          <button class="bouton bouton--fantome" data-vider>Vider</button>
        </div>
      </div>`;
    $("#panier-projet").addEventListener("change", (ev) => { S.panierProjet = ev.target.value; stock.ecrire("bonds.panier.projet", S.panierProjet); rendrePanier(); });
    $("#panier-dossier").addEventListener("change", (ev) => { S.panierDossier = ev.target.value.trim() || "public/bq"; stock.ecrire("bonds.panier.dossier", S.panierDossier); rendrePanier(); });
  }

  $("#panier").addEventListener("click", async (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    const el = $("#panier");
    if (b.dataset.deplier !== undefined) { el.classList.toggle("est-ouvert"); rendrePanier(); }
    else if (b.dataset.vider !== undefined) { S.panier = []; stock.ecrire("bonds.panier", []); rendrePanier(); }
    else if (b.dataset.retirer) basculerPanier(b.dataset.retirer);
    else if (b.dataset.copierLigne !== undefined) copier(lignePanier());
    else if (b.dataset.essai !== undefined) executer({ action: "banque-essai", projet: S.panierProjet, pieces: S.panier, sousDossier: S.panierDossier }, `banque → ${S.panierProjet} (essai)`);
    else if (b.dataset.emporter !== undefined) {
      const ok = await confirmer({ titre: `Emporter dans ${S.panierProjet}`, texte: `<code>${h(lignePanier().replace(" --dry-run", ""))}</code>`, nom: S.panierProjet });
      if (ok) executer({ action: "banque-emporter", projet: S.panierProjet, pieces: S.panier, sousDossier: S.panierDossier, confirmation: S.panierProjet }, `banque → ${S.panierProjet}`);
    }
  });

  // ── Chantier : composer un loadout (dans la fiche) ──────────────────

  function ficheLoadout(id, projet) {
    const C = S.composer;
    const L = S.lp.loadouts, P = S.lp.poles;
    // La cible d'abord (elle reprend le loadout du projet), puis le loadout demandé, qui l'emporte.
    if (projet !== undefined) choisirCible(projet);
    if (L.some((l) => l.id === id)) C.loadout = id;
    else if (P.some((p) => p.id === id)) C.poles.add(id);
    rendreChantier();
  }

  function choisirCible(nom) {
    const C = S.composer;
    C.projet = nom;
    const p = S.projets.find((x) => x.nom === nom);
    if (!p) return;
    C.loadout = p.equipe ? p.loadout : p.suggestion?.loadout ?? C.loadout;
    C.poles = new Set(p.equipe ? p.poles : []);
  }

  function rendreChantier() {
    const C = S.composer;
    const L = S.lp.loadouts, P = S.lp.poles;
    const lo = L.find((l) => l.id === C.loadout) ?? L[0];
    const poles = P.filter((p) => C.poles.has(p.id));
    const proj = S.projets.find((p) => p.nom === C.projet);
    const chips = (ids, prefixe, cls = "") => ids.map((n) => {
      const id = S.parId.has(`${prefixe}:${n}`) ? `${prefixe}:${n}` : S.parId.has(`cli:${n}`) ? `cli:${n}` : `${prefixe}:${n}`;
      return `<a class="puce ${cls}" href="#/asset/${encodeURIComponent(id)}">${h(n)}</a>`;
    }).join("");
    const secrets = [...new Set([...lo.secrets, ...poles.flatMap((p) => p.secrets)])];
    const total = lo.nbAssets + poles.reduce((s, p) => s + p.nbAssets, 0);
    const change = proj?.equipe && proj.loadout !== lo.id;
    ouvrirFiche(`
      <p class="fiche__sur"><span class="puce">loadout</span><span class="puce puce--claire">${total} assets</span></p>
      <h2 class="fiche__titre">${h(lo.nom)}</h2>
      <div class="choix">${L.map((l) => `<button class="puce" data-loadout="${h(l.id)}" aria-pressed="${l.id === lo.id}">${h(l.id)}</button>`).join("")}</div>
      <div class="choix">${P.map((p) => `<button class="puce" data-pole="${h(p.id)}" aria-pressed="${C.poles.has(p.id)}">+ ${h(p.id)}</button>`).join("")}</div>
      <div class="cible">
        <select id="chantier-projet" aria-label="Projet">${optionsProjets(C.projet)}</select>
        <button class="bouton" data-chantier="essai" ${proj ? "" : "disabled"}>Essai</button>
        <button class="bouton bouton--action" data-chantier="equiper" ${proj ? "" : "disabled"}>Équiper</button>
      </div>
      ${change ? `<p class="note">${h(proj.nom)} : ${h(proj.loadout)} → ${h(lo.id)}</p>` : ""}
      ${secrets.length ? `<p class="note">${secrets.map((s) => `<code>\${${h(s)}}</code>`).join(" ")}</p>` : ""}
      <h3>Skills · ${lo.skills.length}</h3><div class="nuee">${chips(lo.skills, "skill")}</div>
      <h3>Agents · ${lo.agents.length}/5</h3><div class="nuee">${chips(lo.agents, "agent", "puce--claire")}${chips(lo.agentsEcartes, "agent", "puce--terne")}</div>
      <h3>MCP · ${lo.mcp.length}</h3><div class="nuee">${chips(lo.mcp, "mcp")}</div>
      ${poles.map((p) => `<h3>Pôle ${h(p.id)} · ${p.nbAssets}</h3><div class="nuee">${chips(p.skills, "skill")}${chips(p.agents, "agent", "puce--claire")}${chips(p.mcp, "mcp")}</div>`).join("")}
      <div class="actions">
        <button class="bouton bouton--fantome" data-copier-texte="lignes">Commandes</button>
        <button class="bouton bouton--fantome" data-copier-texte="bloc">Bloc session</button>
      </div>`, { large: true, cle: `loadout:${lo.id}` });
    $("#chantier-projet").addEventListener("change", (ev) => { choisirCible(ev.target.value); rendreChantier(); });
    $("#fiche").dataset.vue = "chantier";
  }

  function commandesComposer(lo, poles, proj) {
    const ch = proj ? qq(proj.chemin) : `"<projet>"`;
    return [
      `npm run equip -- ${ch} --loadout=${lo.id} --dry-run`,
      ...poles.map((p) => `npm run equip -- ${ch} --pole=${p.id} --dry-run`),
      `node scripts/inventaire.mjs ${ch}`,
    ].join("\n");
  }

  function blocComposer(lo, poles) {
    const secrets = [...new Set([...lo.secrets, ...poles.flatMap((p) => p.secrets)])];
    return [
      `/bonds equip ${lo.id} : dry-run, puis attends mon accord avant --yes.`,
      ...poles.map((p) => `/bonds pole ${p.id} : même règle.`),
      `Puis l'inventaire (docs/ARSENAL-BONDS.md).`,
      secrets.length ? `Secrets attendus : ${secrets.map((s) => "${" + s + "}").join(", ")}.` : "",
    ].filter(Boolean).join("\n");
  }

  async function actionChantier(b) {
    const C = S.composer;
    const lo = S.lp.loadouts.find((l) => l.id === C.loadout), poles = S.lp.poles.filter((p) => C.poles.has(p.id));
    const proj = S.projets.find((p) => p.nom === C.projet);
    if (b.dataset.loadout) { C.loadout = b.dataset.loadout; rendreChantier(); }
    else if (b.dataset.pole) { C.poles.has(b.dataset.pole) ? C.poles.delete(b.dataset.pole) : C.poles.add(b.dataset.pole); rendreChantier(); }
    else if (b.dataset.copierTexte) copier(b.dataset.copierTexte === "bloc" ? blocComposer(lo, poles) : commandesComposer(lo, poles, proj));
    else if (b.dataset.chantier === "essai") {
      await enchainer([{ action: "equip-essai", projet: C.projet, loadout: C.loadout }, ...[...C.poles].map((p) => ({ action: "pole-essai", projet: C.projet, pole: p }))], `${C.loadout} → ${C.projet} (essai)`);
    } else if (b.dataset.chantier === "equiper") {
      const ok = await confirmer({ titre: `Équiper ${C.projet}`, texte: `<code>${h(commandesComposer(lo, poles, proj).replaceAll("--dry-run", "--yes"))}</code>`, nom: C.projet });
      if (!ok) return;
      const code = await enchainer([
        { action: "equip", projet: C.projet, loadout: C.loadout, confirmation: C.projet },
        ...[...C.poles].map((p) => ({ action: "pole", projet: C.projet, pole: p, confirmation: C.projet })),
        { action: "inventaire", projet: C.projet, confirmation: C.projet },
      ], `${C.loadout} → ${C.projet}`);
      if (code === 0) { await rafraichir(); notifier(`${C.projet} équipé`); }
    }
  }

  // ── Projets ─────────────────────────────────────────────────────────

  function lignesProjet(p) {
    const ch = qq(p.chemin);
    if (!p.equipe) return `npm run equip -- ${ch} --dry-run`;
    return [`npm run equip -- ${ch} --update`, `npm run equip -- ${ch} --update --force`, `npm run audit -- ${ch}`].join("\n");
  }

  function blocProjet(p) {
    if (!p.equipe) return `/bonds equip ${p.suggestion?.loadout ?? ""} : dry-run, puis attends mon accord avant --yes.`.replace("  ", " ");
    return p.etat === "a-jour"
      ? `/bonds status, puis /bonds audit.`
      : `/bonds update : montre-moi le diff (dry-run) et attends mon accord avant --update --force. Puis régénère l'inventaire.`;
  }

  function ficheProjet(nom) {
    const p = S.projets.find((x) => x.nom === nom);
    if (!p) { notifier(`Projet introuvable : ${nom}`); return; }
    const liste = (titre, ids, ouvert = false) => (ids.length ? `<details class="repli" ${ouvert ? "open" : ""}><summary>${titre} · ${ids.length}</summary><ul class="liste-ecart">${ids.map((id) => `<li><a href="#/asset/${encodeURIComponent(id)}">${h(id)}</a></li>`).join("")}</ul></details>` : "");
    const e = p.ecart ?? {};
    const etat = { "a-jour": "à jour", "en-retard": "en retard", libre: "non équipé", erreur: "erreur" }[p.etat];
    ouvrirFiche(`
      <p class="fiche__sur"><span class="puce ${p.etat === "en-retard" ? "puce--accent" : ""}">${etat}</span>${p.equipe ? `<a class="puce puce--claire" href="#/loadout/${encodeURIComponent(p.loadout)}/${encodeURIComponent(p.nom)}">${h(p.loadout)}</a>${p.poles.map((x) => `<span class="puce">${h(x)}</span>`).join("")}` : ""}</p>
      <h2 class="fiche__titre">${h(p.nom)}</h2>
      ${p.equipe ? `
      <dl>
        ${ligneDl("équipé", h(date(p.equipeLe)))}
        ${ligneDl("BONDS", `${h(court(p.bondsCommit))}${p.retardCommits ? ` · ${p.retardCommits} commits de retard` : ""}`)}
        ${ligneDl("assets", `${p.nbAssets}`)}
      </dl>
      ${e.erreur ? `<p class="note">${h(e.erreur)}</p>` : ""}
      ${liste("Modifiés", e.modifies || [], true)}
      ${liste("Nouveaux", e.nouveaux || [])}
      ${liste("Retirés du core", e.retires || [])}
      ${liste("Hors loadout", e.horsLoadout || [])}
      <div class="actions">
        <button class="bouton" data-fp="update-essai">Vérifier</button>
        <button class="bouton bouton--action" data-fp="update" ${p.etat === "en-retard" ? "" : "disabled"}>Mettre à jour</button>
        <button class="bouton" data-fp="audit">Audit</button>
        <button class="bouton" data-fp="inventaire">Inventaire</button>
      </div>` : `
      <dl>${ligneDl("stack", h((p.stack || []).join(", ")))}${ligneDl("suggéré", h(p.suggestion?.loadout ?? "base"))}</dl>
      <div class="actions">
        <a class="bouton bouton--action" href="#/loadout/${encodeURIComponent(p.suggestion?.loadout ?? "base")}/${encodeURIComponent(p.nom)}">Équiper</a>
        <button class="bouton" data-fp="equip-essai">Essai</button>
      </div>`}
      ${window.BondsPilote?.blocProjet(p.nom) ?? ""}
      <div class="actions">
        <button class="bouton bouton--fantome" data-copier-fp="lignes">Commandes</button>
        <button class="bouton bouton--fantome" data-copier-fp="bloc">Bloc session</button>
      </div>`, { cle: `projet:${p.nom}` });
    $("#fiche").dataset.projet = p.nom;
    $("#fiche").dataset.vue = "projet";
  }

  async function actionProjet(b) {
    const p = S.projets.find((x) => x.nom === $("#fiche").dataset.projet);
    if (!p) return;
    if (b.dataset.copierFp) { copier(b.dataset.copierFp === "bloc" ? blocProjet(p) : lignesProjet(p)); return; }
    const action = b.dataset.fp;
    const ecrit = action === "update" || action === "inventaire";
    if (ecrit) {
      const ligne = action === "update" ? `npm run equip -- ${qq(p.chemin)} --update --force` : `node scripts/inventaire.mjs ${qq(p.chemin)}`;
      if (!(await confirmer({ titre: action === "update" ? `Mettre à jour ${p.nom}` : `Inventaire de ${p.nom}`, texte: `<code>${h(ligne)}</code>`, nom: p.nom }))) return;
    }
    const code = await executer({ action, projet: p.nom, ...(ecrit ? { confirmation: p.nom } : {}) }, `${action} · ${p.nom}`);
    if (ecrit && code === 0) { await rafraichir(); ficheProjet(p.nom); }
  }

  // Délégation unique pour la fiche.
  $("#fiche").addEventListener("click", async (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.copier) return copier(b.dataset.copier);
    if (b.dataset.media) {
      $$(".galerie button").forEach((x) => x.setAttribute("aria-pressed", x === b));
      $("#fiche-demo").innerHTML = EXT_VID.test(b.dataset.media)
        ? `<video src="${h(b.dataset.src)}" muted loop autoplay playsinline controls></video>`
        : `<img src="${h(b.dataset.src)}" alt="${h(b.dataset.media)}">`;
      return;
    }
    if (b.dataset.panier) {
      basculerPanier(b.dataset.panier);
      const dans = S.panier.includes(b.dataset.panier);
      b.textContent = dans ? "Retirer du panier" : "Au panier";
      b.classList.toggle("bouton--action", !dans);
      return;
    }
    if (b.dataset.fp || b.dataset.copierFp) return actionProjet(b);
    if (b.dataset.loadout || b.dataset.pole || b.dataset.chantier || b.dataset.copierTexte) return actionChantier(b);
  });

  // ── Journal : exécution des commandes ───────────────────────────────

  const J = { texte: "" };
  function journalOuvrir(titre) {
    $("#journal").hidden = false;
    $("#journal-titre").textContent = titre;
    $("#journal-voyant").className = "journal__voyant est-en-cours";
    J.texte += (J.texte ? "\n\n" : "") + `━━ ${titre}\n`;
    journalRendre();
  }
  function journalRendre() {
    const sortie = $("#journal-sortie");
    const propre = J.texte.replace(/\x1b\[[0-9;]*m/g, "").replace(/\n@@bonds-fin:-?\d+@@/g, "");
    sortie.innerHTML = propre.split("\n").map((l) => {
      const c = /^\$ |^━━/.test(l) ? "cmd" : /✔|Dry-run terminé|Projet équipé/.test(l) ? "ok" : /✖|Erreur|Refusé|échec/.test(l) ? "ko" : /⚠|à appliquer/.test(l) ? "av" : "";
      return c ? `<span class="${c}">${h(l)}</span>` : h(l);
    }).join("\n");
    sortie.scrollTop = sortie.scrollHeight;
  }
  $("#journal-fermer").addEventListener("click", () => { $("#journal").hidden = true; });
  $("#journal-copier").addEventListener("click", () => copier($("#journal-sortie").textContent));

  async function executer(demande, titre) {
    journalOuvrir(titre);
    let code = 1;
    try {
      const r = await fetch("/api/executer", { method: "POST", headers: { "Content-Type": "application/json", "X-Bonds": "interface" }, body: JSON.stringify(demande) });
      if (!r.ok) {
        J.texte += `✖ ${(await r.json().catch(() => ({ erreur: r.statusText }))).erreur}\n`;
      } else {
        const lecteur = r.body.getReader(), dec = new TextDecoder();
        let recu = "";
        for (;;) {
          const { done, value } = await lecteur.read();
          if (done) break;
          const t = dec.decode(value, { stream: true });
          recu += t; J.texte += t;
          journalRendre();
        }
        const m = recu.match(/@@bonds-fin:(-?\d+)@@\s*$/);
        code = m ? Number(m[1]) : 1;
        J.texte += code === 0 ? "\n✔ code 0" : `\n✖ code ${code}`;
      }
    } catch (e) { J.texte += `✖ ${e.message}\n`; }
    journalRendre();
    $("#journal-voyant").className = `journal__voyant ${code === 0 ? "est-ok" : "est-echec"}`;
    return code;
  }

  async function enchainer(demandes, titre) {
    for (const d of demandes) {
      const code = await executer(d, `${titre} · ${d.action}${d.pole ? ` ${d.pole}` : ""}`);
      if (code !== 0) return code;
    }
    return 0;
  }

  // ── Confirmation ────────────────────────────────────────────────────

  function confirmer({ titre, texte, nom }) {
    const d = $("#confirmer"), champ = $("#confirmer-champ"), ok = $("#confirmer-ok");
    $("#confirmer-titre").textContent = titre;
    $("#confirmer-texte").innerHTML = texte;
    $("#confirmer-nom").textContent = nom;
    champ.value = ""; ok.disabled = true;
    champ.oninput = () => { ok.disabled = champ.value !== nom; };
    d.showModal();
    champ.focus();
    return new Promise((resoudre) => {
      d.addEventListener("close", () => resoudre(d.returnValue === "ok" && champ.value === nom), { once: true });
    });
  }


  // ── Recherche : va droit à la fiche ─────────────────────────────────

  const B = { sel: 0, items: [] };
  function chercher(q) {
    const n = sansAccent(q.trim());
    if (!n) return [];
    const score = (nom, texte = "") => { const a = sansAccent(nom); return a === n ? 0 : a.startsWith(n) ? 1 : a.includes(n) ? 2 : sansAccent(texte).includes(n) ? 3 : 9; };
    return G.noeuds
      .map((nd) => {
        const a = nd.cle.startsWith("asset:") ? S.parId.get(nd.cle.slice(6)) : null;
        return [score(nd.nom, a ? `${a.resume_fr} ${a.description}` : "") + (nd.fam === "annexe" ? 0.5 : 0), nd];
      })
      .filter(([s]) => s < 9).sort((a, b) => a[0] - b[0]).slice(0, 14).map(([, nd]) => nd);
  }
  function rendreBoussole() {
    const r = $("#boussole-resultats");
    if (!B.items.length) { r.hidden = true; return; }
    r.innerHTML = B.items.map((nd, k) => `<button class="boussole__resultat" role="option" data-k="${k}" aria-selected="${k === B.sel}" style="--rgb:${(nd.accent ? ACCENT : FAM[nd.fam].rgb).join(",")}"><i></i><b>${h(nd.nom)}</b><span>${h(FAM[nd.fam].nom)}</span></button>`).join("");
    r.hidden = false;
    r.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }
  const aller = (nd) => { location.hash = nd.route; };
  const champB = $("#boussole-champ");
  champB.addEventListener("input", () => { B.items = chercher(champB.value); B.sel = 0; rendreBoussole(); });
  champB.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowDown") { B.sel = Math.min(B.items.length - 1, B.sel + 1); rendreBoussole(); ev.preventDefault(); }
    else if (ev.key === "ArrowUp") { B.sel = Math.max(0, B.sel - 1); rendreBoussole(); ev.preventDefault(); }
    else if (ev.key === "Enter" && B.items[B.sel]) { aller(B.items[B.sel]); fermerBoussole(); }
    else if (ev.key === "Escape") fermerBoussole();
  });
  $("#boussole-resultats").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-k]");
    if (b) { aller(B.items[Number(b.dataset.k)]); fermerBoussole(); }
  });
  function fermerBoussole() { B.items = []; rendreBoussole(); champB.value = ""; champB.blur(); }
  document.addEventListener("click", (ev) => {
    if (!ev.target.closest("#boussole")) $("#boussole-resultats").hidden = true;
    if (!ev.target.closest(".menu")) $("#menu-liste").hidden = true;
  });

  // Échap remonte d'un niveau : fiche, puis partie, puis galaxie.
  document.addEventListener("keydown", (ev) => {
    const dansChamp = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
    if (ev.key === "/" && !dansChamp && !$("#confirmer").open && !S.famille) { ev.preventDefault(); champB.focus(); }
    else if (ev.key === "Escape" && !$("#confirmer").open && !dansChamp) {
      if ($("#fiche").classList.contains("est-ouverte")) location.hash = vueCourante();
      else if (S.famille) location.hash = "#/";
    }
  });

  // ── Routage ─────────────────────────────────────────────────────────
  // #/            la galaxie
  // #/f/<partie>  une partie en cases
  // #/asset/<id>, #/piece/<id>, #/projet/<nom>, #/loadout/<id>[/<projet>]  une fiche, par-dessus

  function router() {
    const [, vue, a, b] = location.hash.match(/^#\/([^/]*)\/?([^/]*)\/?(.*)$/) ?? [];
    const arg = a ? decodeURIComponent(a) : "", arg2 = b ? decodeURIComponent(b) : undefined;
    if (vue === "f" && arg) { fermerFiche(); ouvrirFamille(arg); }
    else if (vue === "asset" && arg) ficheAsset(arg);
    else if (vue === "piece" && arg) fichePiece(b ? `${arg}/${decodeURIComponent(b)}` : arg); // les ids de pièce contiennent un « / »
    else if (vue === "projet" && arg) ficheProjet(arg);
    else if (vue === "loadout" && arg) ficheLoadout(arg, arg2);
    else if (vue === "pilote" && window.BondsPilote) { const m = window.BondsPilote.fiche(); ouvrirFiche(m.html, { cle: m.cle }); }
    else if (vue === "maillon" && arg) { const m = window.BondsMaillon?.fiche(arg, arg2); if (m) ouvrirFiche(m.html, { cle: m.cle }); else location.hash = "#/f/automatisations"; }
    else { fermerFiche(); fermerFamille(); }
  }
  addEventListener("hashchange", router);
  addEventListener("bonds:pilote", () => rendreMenu());
  addEventListener("bonds:maillon", () => { construire(); rendreParties(); if (S.famille) rendreCases(); router(); });

  async function rafraichir() {
    await charger();
    construire();
    rendreParties();
    rendreMenu();
    rendrePanier();
    if (S.famille) rendreCases();
  }

  addEventListener("resize", () => {
    const etaitEtroit = G.w < 760;
    cadrer();
    if ((G.w < 760) !== etaitEtroit) construire();
    rendreParties();
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) demarrer(); });

  // ── Démarrage ───────────────────────────────────────────────────────

  (async () => {
    for (const f of FAMILLES) { G.sprites[f.id] = sprite(f.rgb.join(",")); G.brumes[f.id] = brume(f.rgb.join(",")); }
    G.sprites.accent = sprite(ACCENT.join(","));
    G.brumes.chaud = brume("255,170,110");
    G.brumes.sombre = brume("4,3,10");
    cadrer();
    try { await charger(); } catch (e) { notifier(`Lecture impossible : ${e.message}`); return; }
    S.panier = S.panier.filter((id) => S.pieces.some((p) => p.id === id));
    construire();
    rendreParties();
    rendreMenu();
    rendrePanier();
    router();
    dessiner(0);
    demarrer();
  })();
})();
