// BONDS · archipel — la page. Vanilla, sans dépendance.
// Lit l'API locale (interface/serveur.mjs) ; n'écrit jamais rien elle-même : les écritures passent
// par les scripts de BONDS, lancés côté serveur depuis une liste blanche, après confirmation.

(() => {
  "use strict";

  // ── Outils ──────────────────────────────────────────────────────────

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
  const sansAccent = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const court = (sha) => (sha ? sha.slice(0, 7) : "?");
  const date = (iso, heure = true) => {
    if (!iso) return "?";
    const o = { day: "numeric", month: "short", year: "numeric" };
    if (heure) Object.assign(o, { hour: "2-digit", minute: "2-digit" });
    return new Date(iso).toLocaleString("fr-FR", o);
  };
  const pluriel = (n, un, plusieurs = un + "s") => `${n} ${n > 1 ? plusieurs : un}`;
  const vign = (f, l = 640) => `/vignette?f=${encodeURIComponent(f)}&l=${l}`;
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
    notifier.t = setTimeout(() => n.classList.remove("est-visible"), 2200);
  }

  async function copier(texte, quoi = "Copié") {
    try { await navigator.clipboard.writeText(texte); }
    catch {
      const t = Object.assign(document.createElement("textarea"), { value: texte });
      document.body.append(t); t.select(); document.execCommand("copy"); t.remove();
    }
    notifier(`${quoi} dans le presse-papiers`);
  }

  const stock = {
    lire(cle, defaut) { try { return JSON.parse(localStorage.getItem(cle)) ?? defaut; } catch { return defaut; } },
    ecrire(cle, v) { try { localStorage.setItem(cle, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
  };

  // ── État ────────────────────────────────────────────────────────────

  const S = {
    etat: null, assets: null, pieces: null, lp: null, projets: null,
    panier: stock.lire("bonds.panier", []),
    panierProjet: stock.lire("bonds.panier.projet", ""),
    panierDossier: stock.lire("bonds.panier.dossier", "public/bq"),
    composer: { loadout: null, poles: new Set(), projet: "" },
    ile: null,
  };

  const ILES = [
    // x, y : centre voulu À L'ÉCRAN (en %), t : largeur à l'écran ; z ne sert qu'à la parallaxe.
    { id: "skills", nom: "Skills", img: "ile-cristaux", x: 50, y: 50, z: 0, t: 27, teinte: "rgba(70, 240, 200, .34)", entree: 0.1, periode: 9 },
    { id: "agents", nom: "Agents", img: "ile-temple", x: 26, y: 29, z: -150, t: 16.5, teinte: "rgba(255, 214, 160, .26)", entree: 0.35, periode: 11 },
    { id: "loadouts", nom: "Loadouts", img: "ile-desert-arche", x: 73, y: 27, z: -120, t: 17.5, teinte: "rgba(255, 179, 92, .3)", entree: 0.5, periode: 10 },
    { id: "projets", nom: "Ports", img: "ile-phare", x: 76, y: 66, z: 120, t: 24, teinte: "rgba(139, 233, 255, .38)", entree: 0.25, periode: 8 },
    { id: "banque", nom: "Banque", img: "ile-mousse-cascade", x: 22, y: 68, z: 140, t: 25, teinte: "rgba(150, 255, 190, .26)", entree: 0.2, periode: 12 },
    { id: "mcp", nom: "MCP", img: "ile-pins-neige", x: 38, y: 18, z: -360, t: 9.5, teinte: "rgba(190, 220, 255, .3)", entree: 0.65, periode: 13 },
    { id: "design-md", nom: "Design-md", img: "ile-serre", x: 8, y: 31, z: -300, t: 9.5, teinte: "rgba(220, 255, 210, .26)", entree: 0.75, periode: 10 },
    { id: "annexe", nom: "Annexe", img: "rochers-flottants", x: 93.5, y: 45, z: -640, t: 10.5, teinte: "rgba(160, 170, 220, .22)", entree: 0.9, periode: 15, lointaine: true, opacite: 0.62 },
  ];
  // Compensation de la perspective (1400 px, origine 50 % 40 %) : on place l'île en 3D pour
  // qu'elle tombe à (x, y) avec la largeur t une fois projetée.
  const PERSPECTIVE = 1400;
  const projeter = (ile) => {
    const f = PERSPECTIVE / (PERSPECTIVE - ile.z);
    return { x: 50 + (ile.x - 50) / f, y: 40 + (ile.y - 40) / f, t: ile.t / f };
  };
  const imgIle = (ile, l = 720) => vign(`media/iles-flottantes/${ile.img}.png`, l);
  const FILS = [["skills", "loadouts"], ["agents", "loadouts"], ["mcp", "loadouts"], ["design-md", "loadouts"], ["loadouts", "projets"], ["banque", "projets"], ["annexe", "skills"]];

  // ── Chargement ──────────────────────────────────────────────────────

  async function charger({ assets = true, pieces = true } = {}) {
    const [etat, lp, projets] = await Promise.all([api("/api/etat"), api("/api/loadouts"), api("/api/projets?frais")]);
    Object.assign(S, { etat, lp, projets });
    if (assets || !S.assets) S.assets = await api("/api/assets");
    if (pieces || !S.pieces) S.pieces = await api("/api/banque");
    S.parId = new Map(S.assets.map((a) => [a.id, a]));
  }

  // ── Instruments (en-tête) ───────────────────────────────────────────

  function rendreInstruments() {
    const e = S.etat;
    const perime = e.manifeste.bondsCommit && e.head && e.manifeste.bondsCommit !== e.head;
    const jauges = [
      `<span class="jauge ${perime ? "jauge--alerte" : ""}"><span class="point"></span>Manifeste <b>${h(date(e.manifeste.genereLe))}</b>${perime ? ` · généré sur ${h(court(e.manifeste.bondsCommit))}, HEAD ${h(court(e.head))}` : ""} · <button data-cmd="manifest">régénérer</button></span>`,
      `<span class="jauge">Banque <b>${e.banque.total}</b> pièces · <button data-cmd="banque">registre</button></span>`,
      `<span class="jauge ${e.projets.enRetard ? "jauge--alerte" : ""}"><span class="point"></span><a href="#/projets" style="text-decoration:none">Ports <b>${e.projets.equipes}</b> équipés${e.projets.enRetard ? ` · <b>${e.projets.enRetard}</b> en retard` : ""}</a></span>`,
      `<span class="jauge"><button data-cmd="doctor">doctor</button> · <button data-relire>relire</button></span>`,
    ];
    $("#instruments").innerHTML = jauges.join("");
  }

  $("#instruments").addEventListener("click", async (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.relire !== undefined) { await rafraichir(); notifier("Fichiers relus"); return; }
    const titres = { manifest: "Régénérer le manifeste", banque: "Régénérer le registre de la banque", doctor: "Santé de BONDS" };
    const code = await executer({ action: b.dataset.cmd }, titres[b.dataset.cmd]);
    if (b.dataset.cmd !== "doctor" && code === 0) await rafraichir();
  });

  // ── L'archipel ──────────────────────────────────────────────────────

  function legende(id) {
    const e = S.etat, t = e.manifeste.parType;
    const n = (k) => t[k] ?? 0;
    switch (id) {
      case "skills": return [n("skill:core") + n("cli:core"), `injectables · ${n("skill:annexe") + n("cli:annexe")} en annexe`];
      case "agents": return [n("agent:core"), `au core · ${n("agent:annexe")} en annexe`];
      case "mcp": return [n("mcp:core"), "serveurs npx, secrets en ${VAR}"];
      case "design-md": return [n("design-md:core"), "références de direction"];
      case "banque": return [e.banque.total, `pièces · ${e.banque.parCategorie.media ?? 0} packs médias`];
      case "loadouts": return [e.loadouts.length, `loadouts · ${e.poles.length} pôles · le chantier`];
      case "projets": return [e.projets.equipes, e.projets.enRetard ? `équipés · <b>${e.projets.enRetard} EN RETARD</b>` : "équipés, tous à jour"];
      case "annexe": return [e.manifeste.compte.annexe, "consultable, jamais injecté"];
    }
    return [0, ""];
  }

  function rendreArchipel() {
    const monde = $("#monde");
    monde.innerHTML = ILES.map((ile) => {
      const [nombre, texte] = legende(ile.id);
      const pr = projeter(ile);
      const style = [
        `--x:${pr.x.toFixed(2)}%`, `--y:${pr.y.toFixed(2)}%`, `--z:${ile.z}px`, `--taille:min(${pr.t.toFixed(2)}vw, ${(pr.t * 1.6).toFixed(2)}vh)`,
        `--teinte:${ile.teinte}`, `--entree:${ile.entree}s`, `--periode:${ile.periode}s`, `--delai:-${(ile.periode * ile.entree * 3).toFixed(1)}s`,
        ile.opacite ? `--opacite:${ile.opacite}` : "",
      ].join(";");
      return `<button class="ile ${ile.lointaine ? "ile--lointaine" : ""}" data-ile="${ile.id}" style="${style}" aria-label="${h(ile.nom)} : ${nombre}">
        <span class="ile__halo"></span>
        <span class="ile__flotte"><img class="ile__img" src="${imgIle(ile)}" alt="" draggable="false"></span>
        <span class="ile__plaque"><span class="ile__nom">${h(ile.nom)}</span><span class="ile__nombre">${nombre}</span><span class="ile__legende">${texte}</span></span>
      </button>`;
    }).join("");
    tracerFils();
  }

  $("#monde").addEventListener("click", (ev) => {
    const b = ev.target.closest(".ile");
    if (b) location.hash = `#/${b.dataset.ile}`;
  });
  $("#monde").addEventListener("pointerover", (ev) => {
    const b = ev.target.closest(".ile");
    $$("#fils .fil-lumiere").forEach((p) => p.classList.toggle("est-actif", !!b && p.dataset.lien.split(" ").includes(b.dataset.ile)));
  });

  function tracerFils() {
    const svg = $("#fils");
    if (innerWidth <= 820) { svg.innerHTML = ""; return; }
    const pos = {};
    for (const el of $$("#monde .ile")) {
      const r = el.getBoundingClientRect();
      pos[el.dataset.ile] = [r.left + r.width / 2, r.top + r.height * 0.42];
    }
    const actifs = new Set($$("#fils .fil-lumiere.est-actif").map((p) => p.dataset.lien));
    const chemins = FILS.filter(([a, b]) => pos[a] && pos[b]).map(([a, b]) => {
      const [x1, y1] = pos[a], [x2, y2] = pos[b];
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + Math.hypot(x2 - x1, y2 - y1) * 0.18;
      const d = `M${x1.toFixed(1)},${y1.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
      const lien = `${a} ${b}`;
      return `<path class="fil-fond" d="${d}"/><path class="fil-lumiere ${actifs.has(lien) ? "est-actif" : ""}" data-lien="${lien}" d="${d}"/>`;
    });
    svg.innerHTML = `<defs><linearGradient id="fil-degrade" x1="0" x2="1"><stop offset="0" stop-color="#8be9ff" stop-opacity=".9"/><stop offset=".5" stop-color="#ffffff" stop-opacity=".6"/><stop offset="1" stop-color="#ffb35c" stop-opacity=".8"/></linearGradient></defs>${chemins.join("")}`;
  }

  // Parallaxe au pointeur : le monde pivote de quelques degrés, les fils suivent.
  let filsJusqua = 0;
  function boucleFils(t) {
    if (t < filsJusqua && !document.body.classList.contains("atlas-ouvert")) tracerFils();
    requestAnimationFrame(boucleFils);
  }
  if (!mouvementReduit) {
    addEventListener("pointermove", (ev) => {
      if (document.body.classList.contains("atlas-ouvert")) return;
      const px = (ev.clientX / innerWidth) * 2 - 1, py = (ev.clientY / innerHeight) * 2 - 1;
      document.documentElement.style.setProperty("--px", px.toFixed(3));
      document.documentElement.style.setProperty("--py", py.toFixed(3));
      filsJusqua = performance.now() + 1400;
    }, { passive: true });
    requestAnimationFrame(boucleFils);
  }
  addEventListener("resize", () => tracerFils());
  setTimeout(tracerFils, 1700);

  // ── Ciel : étoiles et mer de nuages ─────────────────────────────────

  (function ciel() {
    const c = $(".ciel__etoiles"), ctx = c.getContext("2d");
    let etoiles = [], w = 0, hgt = 0;
    const dpr = Math.min(2, devicePixelRatio || 1);
    function semer() {
      w = innerWidth; hgt = innerHeight;
      c.width = w * dpr; c.height = hgt * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round((w * hgt) / 5200);
      etoiles = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * hgt * 0.8, r: Math.random() ** 3 * 1.5 + 0.25,
        a: Math.random() * 0.7 + 0.15, f: Math.random() * 6.28, v: Math.random() * 0.0016 + 0.0004, p: Math.random() * 0.8 + 0.2,
      }));
    }
    function dessiner(t) {
      ctx.clearRect(0, 0, w, hgt);
      const px = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--px")) || 0;
      for (const e of etoiles) {
        const al = mouvementReduit ? e.a : e.a * (0.6 + 0.4 * Math.sin(t * e.v + e.f));
        ctx.globalAlpha = al;
        ctx.fillStyle = e.r > 1.2 ? "#dff7ff" : "#c8d2ff";
        ctx.beginPath(); ctx.arc(e.x - px * 10 * e.p, e.y, e.r, 0, 6.283); ctx.fill();
      }
      if (!mouvementReduit && !document.hidden) requestAnimationFrame(dessiner);
    }
    semer(); requestAnimationFrame(dessiner);
    addEventListener("resize", semer);
    document.addEventListener("visibilitychange", () => { if (!document.hidden && !mouvementReduit) requestAnimationFrame(dessiner); });
    const mer = $(".ciel__mer");
    if (mouvementReduit) mer.removeAttribute("autoplay");
    else mer.play().catch(() => {});
  })();

  // ── Atlas : ouvrir une île ──────────────────────────────────────────

  const TEXTES = {
    skills: { sur: "Île des cristaux · core", titre: "Les <em>skills</em>", chapo: "Ce que les sessions savent faire. Seul le <b>core</b> est injectable ; un skill entre dans un projet par son loadout ou son pôle." },
    agents: { sur: "Île du temple · core", titre: "Les <em>agents</em>", chapo: "Les sous-agents spécialisés. Un loadout en garde <b>cinq au plus</b> ; design-craft-expert survit toujours au plafond." },
    mcp: { sur: "Île des pins · catalogue", titre: "Les serveurs <em>MCP</em>", chapo: "Catalogue <b>npx</b> fusionné dans le .mcp.json des projets. Les secrets restent des <b>${VAR}</b>, chargés au prochain démarrage de session." },
    "design-md": { sur: "La serre · références", titre: "Les <em>DESIGN.md</em>", chapo: "Graines de direction artistique copiées dans .claude/design-md/ par les loadouts qui les demandent." },
    annexe: { sur: "Rochers dans la brume", titre: "L'<em>annexe</em>", chapo: "Tout ce qui a été évalué sans entrer au core. <b>Consultable, jamais injecté</b> : on promeut un asset en le déplaçant vers core/, puis npm run manifest." },
    banque: { sur: "Île de la cascade · banque", titre: "La <em>banque</em>", chapo: "Pièces de design et de motion à copier dans les sites : thèmes, fonds, motion, composants, gabarits et médias générés. Remplis le panier, puis emporte-les dans un projet." },
    loadouts: { sur: "L'arche · le chantier", titre: "Composer un <em>loadout</em>", chapo: "Un loadout de base, des pôles métier, une cible. L'aperçu montre ce que <b>equip</b> installera vraiment : héritage, plafond d'agents, MCP et secrets." },
    projets: { sur: "Le phare · les ports", titre: "Les <em>projets</em>", chapo: "Chaque projet du Bureau, comparé à BONDS comme le fait <b>equip --update</b> : ce qui a changé depuis l'équipement, ce qui manque, ce qui a quitté le core." },
  };

  function ouvrirIle(id, arg) {
    const ile = ILES.find((i) => i.id === id);
    if (!ile) return fermerIle();
    const deja = S.ile === id;
    S.ile = id;
    const scene = $("#scene"), cible = $(`.ile[data-ile="${id}"]`);
    if (!deja && cible && innerWidth > 820) {
      $$(".ile").forEach((el) => el.classList.toggle("est-cible", el === cible));
      const r = cible.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      $("#monde").style.transformOrigin = `${cx}px ${cy}px`;
      $("#monde").style.setProperty("--plongee", `translate3d(${(innerWidth / 2 - cx).toFixed(0)}px, ${(innerHeight * 0.09 - cy).toFixed(0)}px, 0) scale(1.45)`);
      scene.classList.add("est-plongee");
    }
    document.body.classList.add("atlas-ouvert");
    const t = TEXTES[id];
    $("#atlas-sur").textContent = t.sur;
    $("#atlas-titre").innerHTML = t.titre;
    $("#atlas-chapo").innerHTML = t.chapo;
    const emb = $("#atlas-embleme");
    emb.src = imgIle(ile, 320);
    $("#atlas").style.setProperty("--teinte", ile.teinte);
    const atlas = $("#atlas");
    atlas.hidden = false;
    requestAnimationFrame(() => setTimeout(() => atlas.classList.add("est-ouvert"), deja ? 0 : 280));
    if (!deja) $("#atlas-corps").scrollTop = 0;
    RENDUS[id](arg);
  }

  function fermerIle() {
    S.ile = null;
    document.body.classList.remove("atlas-ouvert");
    $("#atlas").classList.remove("est-ouvert");
    $("#scene").classList.remove("est-plongee");
    $$(".ile").forEach((el) => el.classList.remove("est-cible"));
    setTimeout(() => { if (!S.ile) { $("#atlas").hidden = true; $("#atlas-corps").innerHTML = ""; } }, 900);
    setTimeout(tracerFils, 1100);
  }

  $("#atlas-fermer").addEventListener("click", () => { location.hash = "#/"; });

  // ── Îles d'assets (skills, agents, MCP, design-md, annexe) ──────────

  const FILTRES = {}; // par île : { q, statut, categorie, type, tri, limite }
  const STATUTS = ["vérifié", "non-testé", "incompatible"];

  function assetsDe(id) {
    const A = S.assets;
    switch (id) {
      case "skills": return A.filter((a) => a.tier === "core" && (a.type === "skill" || a.type === "cli"));
      case "agents": return A.filter((a) => a.tier === "core" && a.type === "agent");
      case "mcp": return A.filter((a) => a.tier === "core" && a.type === "mcp");
      case "design-md": return A.filter((a) => a.tier === "core" && a.type === "design-md");
      case "annexe": return A.filter((a) => a.tier === "annexe");
    }
    return [];
  }

  function eclat(a) {
    const nl = a.loadouts.filter((l) => !l.startsWith("pôle")).length;
    const np = a.loadouts.filter((l) => l.startsWith("pôle")).length;
    return `<button class="eclat" data-asset="${h(a.id)}">
      <span class="eclat__nom"><span class="point-statut point-statut--${h(a.statut)}" title="${h(a.statut)}"></span>${h(a.name)}</span>
      <p class="eclat__texte">${h(a.resume_fr || a.description || "Sans résumé.")}</p>
      <span class="eclat__pied">
        ${a.tier === "annexe" ? `<span class="puce puce--terne">${h(a.type)}</span>` : ""}
        ${nl ? `<span class="puce puce--lueur">${pluriel(nl, "loadout")}</span>` : ""}
        ${np ? `<span class="puce puce--lueur">${pluriel(np, "pôle")}</span>` : ""}
        ${a.projets ? `<span class="puce">${pluriel(a.projets, "projet")}</span>` : ""}
        ${(a.categories || []).slice(0, 2).map((c) => `<span class="puce puce--terne">${h(c)}</span>`).join("")}
      </span>
    </button>`;
  }

  function rendreAssets(id) {
    const F = (FILTRES[id] ??= { q: "", statut: "", categorie: "", type: "", tri: "nom", limite: 120 });
    const tous = assetsDe(id);
    const cats = [...new Set(tous.flatMap((a) => a.categories || []))].sort();
    const types = id === "annexe" ? [...new Set(tous.map((a) => a.type))].sort() : [];
    const puce = (groupe, val, libelle, n) => `<button class="puce" data-filtre="${groupe}" data-val="${h(val)}" aria-pressed="${F[groupe] === val}">${h(libelle)}${n != null ? ` · ${n}` : ""}</button>`;
    $("#atlas-outils").innerHTML = `
      <label class="recherche"><span class="visuellement-cache">Filtrer</span><input type="search" id="filtre-q" placeholder="Filtrer ${tous.length} éléments…" value="${h(F.q)}"></label>
      ${types.length ? types.map((t) => puce("type", t, t, tous.filter((a) => a.type === t).length)).join("") + `<span class="separateur"></span>` : ""}
      ${STATUTS.map((s) => puce("statut", s, s, tous.filter((a) => a.statut === s).length)).join("")}
      ${cats.length ? `<span class="separateur"></span>` + cats.map((c) => puce("categorie", c, c)).join("") : ""}
      <span class="separateur"></span>
      <button class="puce" data-tri aria-pressed="${F.tri === "projets"}">trier par usage</button>`;
    const q = sansAccent(F.q);
    let liste = tous.filter((a) =>
      (!F.statut || a.statut === F.statut) && (!F.categorie || (a.categories || []).includes(F.categorie)) && (!F.type || a.type === F.type) &&
      (!q || sansAccent(`${a.name} ${a.resume_fr} ${a.description} ${(a.tags || []).join(" ")}`).includes(q)));
    liste.sort(F.tri === "projets" ? (a, b) => b.projets - a.projets || b.loadouts.length - a.loadouts.length || a.name.localeCompare(b.name) : (a, b) => a.name.localeCompare(b.name));
    const visibles = liste.slice(0, F.limite);
    $("#atlas-corps").innerHTML = liste.length
      ? `<div class="grille">${visibles.map(eclat).join("")}</div>${liste.length > F.limite ? `<div class="plus"><button class="bouton" data-plus>Afficher ${Math.min(120, liste.length - F.limite)} de plus · ${liste.length - F.limite} restants</button></div>` : ""}`
      : `<p class="atlas__vide">Rien ne correspond. Élargis les filtres.</p>`;
    const champ = $("#filtre-q");
    champ.addEventListener("input", () => { F.q = champ.value; F.limite = 120; rendreCorpsAssets(id); });
  }

  function rendreCorpsAssets(id) {
    const pos = $("#filtre-q").selectionStart;
    rendreAssets(id);
    const c = $("#filtre-q"); c.focus(); c.setSelectionRange(pos, pos);
  }

  $("#atlas-outils").addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b || !FILTRES[S.ile]) return;
    const F = FILTRES[S.ile];
    if (b.dataset.filtre) { F[b.dataset.filtre] = F[b.dataset.filtre] === b.dataset.val ? "" : b.dataset.val; F.limite = 120; }
    else if (b.dataset.tri !== undefined) F.tri = F.tri === "projets" ? "nom" : "projets";
    rendreAssets(S.ile);
  });

  $("#atlas-corps").addEventListener("click", (ev) => {
    const plus = ev.target.closest("[data-plus]");
    if (plus && FILTRES[S.ile]) { FILTRES[S.ile].limite += 120; rendreAssets(S.ile); return; }
    const a = ev.target.closest("[data-asset]");
    if (a) ouvrirFicheAsset(a.dataset.asset);
  });

  // ── Fiche ───────────────────────────────────────────────────────────

  function ouvrirFiche(html, { large = false } = {}) {
    const f = $("#fiche");
    $("#fiche-corps").innerHTML = html;
    $("#fiche-corps").scrollTop = 0;
    f.classList.toggle("fiche--large", large);
    f.hidden = false;
    requestAnimationFrame(() => f.classList.add("est-ouverte"));
  }
  function fermerFiche() {
    const f = $("#fiche");
    f.classList.remove("est-ouverte");
    setTimeout(() => { if (!f.classList.contains("est-ouverte")) { f.hidden = true; $("#fiche-corps").innerHTML = ""; } }, 700);
  }
  $("#fiche-fermer").addEventListener("click", fermerFiche);

  async function ouvrirFicheAsset(id) {
    let a;
    try { a = await api(`/api/asset?id=${encodeURIComponent(id)}`); } catch (e) { notifier(e.message); return; }
    const ligne = (k, v) => (v ? `<dt>${k}</dt><dd>${v}</dd>` : "");
    ouvrirFiche(`
      <p class="fiche__sur"><span class="puce">${h(a.type)}</span><span class="puce ${a.tier === "core" ? "puce--lueur" : "puce--terne"}">${h(a.tier)}</span><span class="puce ${a.statut === "incompatible" ? "puce--rouge" : a.statut === "vérifié" ? "puce--lueur" : ""}">${h(a.statut)}</span></p>
      <h2 class="fiche__titre">${h(a.name)}</h2>
      ${a.resume_fr ? `<p class="fiche__resume">${h(a.resume_fr)}</p>` : ""}
      ${a.description && a.description !== a.resume_fr ? `<p class="fiche__desc">${h(a.description)}</p>` : ""}
      <dl>
        ${ligne("id", `<code>${h(a.id)}</code>`)}
        ${ligne("chemin", h(a.path))}
        ${ligne("source", h(a.source))}
        ${ligne("licence", h(a.licence))}
        ${ligne("langue", h(a.langue))}
        ${ligne("runtime", h(a.runtime))}
        ${ligne("catégories", h((a.categories || []).join(", ")))}
        ${ligne("importé le", h(a.importe_le))}
        ${ligne("vérifié le", h(a.derniere_verif))}
        ${ligne("note", h(a.note))}
        ${a.secret?.length ? ligne("secrets", a.secret.map((s) => `<code>\${${h(s)}}</code>`).join(" ")) : ""}
      </dl>
      <h3>Dans les loadouts</h3>
      <div class="nuee">${a.loadouts.length ? a.loadouts.map((l) => `<a class="puce puce--lueur" href="#/loadouts/${encodeURIComponent(l.replace(/^pôle /, ""))}">${h(l)}</a>`).join("") : `<span class="note">Aucun loadout ne l'injecte${a.tier === "annexe" ? " (annexe : consultable seulement)" : ""}.</span>`}</div>
      <h3>Installé dans</h3>
      <div class="nuee">${a.projets.length ? a.projets.map((p) => `<a class="puce" href="#/projets/${encodeURIComponent(p)}">${h(p)}</a>`).join("") : `<span class="note">Aucun projet.</span>`}</div>
      ${a.fichiers?.length ? `<h3>Fichiers</h3><div class="nuee">${a.fichiers.map((f) => `<span class="puce puce--terne">${h(f)}</span>`).join("")}</div>` : ""}
      ${a.contenu ? `<details class="repli"><summary>Lire le contenu</summary><pre>${h(a.contenu)}</pre></details>` : ""}
      <div class="actions">
        <button class="bouton" data-copier="${h(a.id)}">Copier l'id</button>
        <button class="bouton" data-copier="${h(a.path)}">Copier le chemin</button>
      </div>`);
  }

  $("#fiche").addEventListener("click", (ev) => {
    const c = ev.target.closest("[data-copier]");
    if (c) { copier(c.dataset.copier); return; }
    const a = ev.target.closest("[data-asset]");
    if (a) { ouvrirFicheAsset(a.dataset.asset); return; }
    const p = ev.target.closest("[data-piece]");
    if (p) { ouvrirFichePiece(p.dataset.piece); return; }
  });

  // ── Banque ──────────────────────────────────────────────────────────

  const CATS = [["", "Tout"], ["tokens", "Thèmes"], ["fonds", "Fonds"], ["motion", "Motion"], ["composants", "Composants"], ["gabarits", "Gabarits"], ["media", "Médias"]];
  const FB = { cat: "", q: "" };
  const EXT_IMG = /\.(png|jpe?g|webp|gif|svg)$/i, EXT_VID = /\.(mp4|webm)$/i;

  function apercuMedia(p, largeur = 560) {
    const fichiers = p.fichiers || [];
    const img = p.vignette && EXT_IMG.test(p.vignette) ? p.vignette : fichiers.find((f) => EXT_IMG.test(f));
    if (img) return `<img src="${vign(`${p.chemin}/${img}`, largeur)}" alt="" loading="lazy">`;
    const vid = fichiers.find((f) => EXT_VID.test(f));
    if (vid) return `<video src="/banque/${h(p.chemin)}/${h(vid)}#t=0.5" muted loop playsinline preload="metadata"></video>`;
    return `<span class="vitrine__glyphe">${h(p.categorie)}</span>`;
  }

  function vitrine(p) {
    const dans = S.panier.includes(p.id);
    return `<article class="vitrine" data-id="${h(p.id)}">
      <button class="vitrine__apercu" data-piece="${h(p.id)}" aria-label="Ouvrir ${h(p.titre)}" ${p.categorie !== "media" ? `data-demo="/banque/${h(p.demo)}"` : ""}>
        ${p.categorie === "media" ? apercuMedia(p) : `<span class="vitrine__glyphe">${h(p.categorie)}</span>`}
      </button>
      <div class="vitrine__corps">
        <div class="vitrine__ligne"><h3 class="vitrine__titre">${h(p.titre)}</h3>
          <button class="bouton bouton--petit ajouter" data-panier="${h(p.id)}" aria-pressed="${dans}">${dans ? "Au panier" : "+ Panier"}</button></div>
        <p class="vitrine__texte">${h(p.resume)}</p>
        <span class="vitrine__meta">${h(p.id)}${p.api ? ` · ${h(p.api)}` : ""}${p.poids ? ` · ${h(p.poids)}` : ""}</span>
      </div>
    </article>`;
  }

  let observateurDemos = null;
  function rendreBanque(arg) {
    if (arg && CATS.some(([c]) => c === arg)) FB.cat = arg;
    const compte = (c) => (c ? S.pieces.filter((p) => p.categorie === c).length : S.pieces.length);
    $("#atlas-outils").innerHTML = `
      <label class="recherche"><span class="visuellement-cache">Filtrer</span><input type="search" id="banque-q" placeholder="Filtrer les pièces, les tags…" value="${h(FB.q)}"></label>
      ${CATS.map(([c, l]) => `<button class="puce" data-cat="${c}" aria-pressed="${FB.cat === c}">${l} · ${compte(c)}</button>`).join("")}`;
    const q = sansAccent(FB.q);
    const liste = S.pieces.filter((p) => (!FB.cat || p.categorie === FB.cat) && (!q || sansAccent(`${p.titre} ${p.id} ${p.resume} ${(p.tags || []).join(" ")}`).includes(q)));
    $("#atlas-corps").innerHTML = liste.length ? `<div class="vitrines">${liste.map(vitrine).join("")}</div>` : `<p class="atlas__vide">Aucune pièce ne correspond.</p>`;
    $("#banque-q").addEventListener("input", (ev) => {
      FB.q = ev.target.value;
      const pos = ev.target.selectionStart;
      rendreBanque();
      const c = $("#banque-q"); c.focus(); c.setSelectionRange(pos, pos);
    });
    monterDemos();
  }

  // Les démos ne tournent que dans les vitrines visibles : montées en entrant, démontées en sortant.
  function monterDemos() {
    observateurDemos?.disconnect();
    observateurDemos = new IntersectionObserver((entrees) => {
      for (const e of entrees) {
        const b = e.target, src = b.dataset.demo;
        if (e.isIntersecting && !b.querySelector("iframe")) {
          const f = document.createElement("iframe");
          f.src = src; f.loading = "lazy"; f.tabIndex = -1; f.setAttribute("aria-hidden", "true"); f.title = "";
          b.prepend(f);
        } else if (!e.isIntersecting) b.querySelector("iframe")?.remove();
      }
    }, { root: $("#atlas-corps"), rootMargin: "80px" });
    $$("#atlas-corps [data-demo]").forEach((b) => observateurDemos.observe(b));
  }

  $("#atlas-corps").addEventListener("pointerover", (ev) => {
    const v = ev.target.closest(".vitrine__apercu video");
    if (v && !mouvementReduit) v.play().catch(() => {});
  });
  $("#atlas-corps").addEventListener("pointerout", (ev) => {
    const v = ev.target.closest(".vitrine__apercu video");
    if (v) v.pause();
  });

  $("#atlas-outils").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-cat]");
    if (b && S.ile === "banque") { FB.cat = b.dataset.cat; rendreBanque(); }
  });

  $("#atlas-corps").addEventListener("click", (ev) => {
    const pan = ev.target.closest("[data-panier]");
    if (pan) { basculerPanier(pan.dataset.panier); return; }
    const p = ev.target.closest("[data-piece]");
    if (p) ouvrirFichePiece(p.dataset.piece);
  });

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
        const cells = (r) => r.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
        const corps = rangs.filter((r) => !/^\|[\s:|-]+\|$/.test(r));
        out.push(`<table>${corps.map((r, k) => `<tr>${cells(r).map((c) => (k ? `<td>${inline(c)}</td>` : `<th>${inline(c)}</th>`)).join("")}</tr>`).join("")}</table>`);
      } else if (!l.trim()) i++;
      else {
        const para = [];
        while (i < lignes.length && lignes[i].trim() && !/^(#|```|\s*[-*]\s|\||\s*\d+\.\s)/.test(lignes[i])) para.push(lignes[i++]);
        out.push(`<p>${inline(para.join(" "))}</p>`);
      }
    }
    return out.join("");
  }

  async function ouvrirFichePiece(id) {
    let p;
    try { p = await api(`/api/piece?id=${encodeURIComponent(id)}`); } catch (e) { notifier(e.message); return; }
    const dans = S.panier.includes(p.id);
    const medias = p.categorie === "media" ? (p.fichiers || []).filter((f) => EXT_IMG.test(f) || EXT_VID.test(f)) : [];
    const vue = (f) => (EXT_VID.test(f) ? `<video src="/banque/${h(p.chemin)}/${h(f)}" muted loop autoplay playsinline controls></video>` : `<img src="${vign(`${p.chemin}/${f}`, 1400)}" alt="${h(f)}">`);
    ouvrirFiche(`
      <p class="fiche__sur"><span class="puce">${h(p.categorie)}</span><span class="puce ${p.statut === "vérifié" ? "puce--lueur" : ""}">${h(p.statut)}</span>${p.api ? `<span class="puce puce--lueur">${h(p.api)}</span>` : ""}</p>
      <h2 class="fiche__titre">${h(p.titre)}</h2>
      <p class="fiche__resume">${h(p.resume)}</p>
      <div class="fiche__demo" id="fiche-demo">${medias.length ? vue(medias[0]) : `<iframe src="/banque/${h(p.demo)}" title="Démo ${h(p.titre)}"></iframe>`}</div>
      ${medias.length > 1 ? `<div class="galerie">${medias.map((f, k) => `<button data-media="${h(f)}" data-src="${EXT_VID.test(f) ? `/banque/${h(p.chemin)}/${h(f)}` : vign(`${p.chemin}/${f}`, 1400)}" aria-pressed="${k === 0}" title="${h(f)}">${EXT_VID.test(f) ? `<video src="/banque/${h(p.chemin)}/${h(f)}#t=0.5" muted preload="metadata"></video>` : `<img src="${vign(`${p.chemin}/${f}`, 240)}" alt="" loading="lazy">`}</button>`).join("")}</div>` : ""}
      <div class="actions">
        <button class="bouton ${dans ? "" : "bouton--action"}" data-panier="${h(p.id)}">${dans ? "Retirer du panier" : "Ajouter au panier"}</button>
        <a class="bouton" href="/banque/${h(p.demo)}" target="_blank" rel="noopener">Ouvrir la démo</a>
        <button class="bouton" data-copier="${h(p.id)}">Copier l'id</button>
      </div>
      ${p.assemble?.length ? `<h3>Assemble</h3><div class="nuee">${p.assemble.map((x) => `<button class="puce puce--lueur" data-piece="${h(x)}">${h(x)}</button>`).join("")}</div>` : ""}
      ${p.reglages?.length ? `<h3>Réglages</h3><div class="lecture"><table><tr><th>réglage</th><th>défaut</th><th>effet</th></tr>${p.reglages.map((r) => `<tr><td><code>${h(r.nom)}</code></td><td>${h(r.defaut)}</td><td>${h(r.effet)}</td></tr>`).join("")}</table></div>` : ""}
      <dl>
        ${p.dependances?.length ? `<dt>dépendances</dt><dd>${h(p.dependances.join(" · "))}</dd>` : ""}
        ${p.reduced_motion ? `<dt>mouvement réduit</dt><dd>${h(p.reduced_motion)}</dd>` : ""}
        ${p.poids ? `<dt>poids</dt><dd>${h(p.poids)}</dd>` : ""}
        ${p.compatibilite ? `<dt>compatibilité</dt><dd>${h(p.compatibilite)}</dd>` : ""}
        <dt>source</dt><dd>${h(p.source)}</dd>
        <dt>licence</dt><dd>${h(p.licence)}</dd>
        <dt>fichiers</dt><dd>${h((p.fichiers || []).join(", "))}</dd>
      </dl>
      ${p.readme ? `<details class="repli" open><summary>Mode d'emploi</summary><div class="lecture">${markdown(p.readme)}</div></details>` : ""}`, { large: true });
  }

  $("#fiche").addEventListener("click", (ev) => {
    const m = ev.target.closest("[data-media]");
    if (m) {
      $$(".galerie button").forEach((x) => x.setAttribute("aria-pressed", x === m));
      const src = m.dataset.src;
      $("#fiche-demo").innerHTML = EXT_VID.test(m.dataset.media)
        ? `<video src="${h(src)}" muted loop autoplay playsinline controls></video>`
        : `<img src="${h(src)}" alt="${h(m.dataset.media)}">`;
      return;
    }
    const pan = ev.target.closest("[data-panier]");
    if (pan) {
      basculerPanier(pan.dataset.panier);
      const dans = S.panier.includes(pan.dataset.panier);
      pan.textContent = dans ? "Retirer du panier" : "Ajouter au panier";
      pan.classList.toggle("bouton--action", !dans);
    }
  });

  // ── Panier ──────────────────────────────────────────────────────────

  function basculerPanier(id) {
    S.panier = S.panier.includes(id) ? S.panier.filter((x) => x !== id) : [...S.panier, id];
    stock.ecrire("bonds.panier", S.panier);
    $$(`[data-panier="${CSS.escape(id)}"].ajouter`).forEach((b) => {
      const dans = S.panier.includes(id);
      b.setAttribute("aria-pressed", dans); b.textContent = dans ? "Au panier" : "+ Panier";
    });
    rendrePanier();
  }

  function optionsProjets(choisi, { libres = true } = {}) {
    const eq = S.projets.filter((p) => p.equipe), li = S.projets.filter((p) => !p.equipe);
    const opt = (p) => `<option value="${h(p.nom)}" ${p.nom === choisi ? "selected" : ""}>${h(p.nom)}${p.equipe ? ` · ${h(p.loadout)}` : p.suggestion ? ` · suggéré : ${h(p.suggestion.loadout)}` : ""}</option>`;
    return `<option value="">Choisir un projet…</option><optgroup label="Équipés">${eq.map(opt).join("")}</optgroup>${libres && li.length ? `<optgroup label="À équiper">${li.map(opt).join("")}</optgroup>` : ""}`;
  }

  function cheminProjet(nom) { return S.projets.find((p) => p.nom === nom)?.chemin ?? ""; }
  const qq = (s) => `"${s}"`;

  function rendrePanier() {
    const el = $("#panier");
    if (!S.panier.length) { el.hidden = true; return; }
    el.hidden = false;
    const projet = S.panierProjet, dossier = S.panierDossier;
    const vers = projet ? `${cheminProjet(projet)}/${dossier}` : "<projet>/" + dossier;
    const ligne = `npm run banque-composer -- --pieces ${S.panier.join(",")} --vers ${qq(vers)} --dry-run`;
    el.innerHTML = `
      <div class="panier__tete">
        <span class="panier__titre">Panier · ${pluriel(S.panier.length, "pièce")}</span>
        <span><button class="bouton bouton--petit bouton--fantome" data-replier>${el.classList.contains("est-replie") ? "Déplier" : "Replier"}</button>
        <button class="bouton bouton--petit bouton--fantome" data-vider>Vider</button></span>
      </div>
      <div class="panier__detail" style="display:grid;gap:12px">
        <ul class="panier__liste">${S.panier.map((id) => `<li><button class="bouton--fantome" style="background:none;border:0;color:inherit;cursor:pointer;padding:0" data-piece-panier="${h(id)}">${h(id)}</button><button class="bouton bouton--rond bouton--petit bouton--fantome" data-retirer="${h(id)}" aria-label="Retirer ${h(id)}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></li>`).join("")}</ul>
        <label class="champ"><span>Projet cible</span><select id="panier-projet">${optionsProjets(projet)}</select></label>
        <label class="champ"><span>Sous-dossier du projet</span><input id="panier-dossier" value="${h(dossier)}"></label>
        <div class="commande"><span class="commande__tete">depuis BONDS <button class="bouton bouton--petit" data-copier-ligne>Copier</button></span><code>${h(ligne)}</code></div>
        <div class="actions">
          <button class="bouton" data-essai ${projet ? "" : "disabled"}>Essai à blanc</button>
          <button class="bouton bouton--action" data-emporter ${projet ? "" : "disabled"}>Emporter</button>
          <button class="bouton" data-bloc>Bloc session</button>
        </div>
      </div>`;
    $("#panier-projet").addEventListener("change", (ev) => { S.panierProjet = ev.target.value; stock.ecrire("bonds.panier.projet", S.panierProjet); rendrePanier(); });
    $("#panier-dossier").addEventListener("change", (ev) => { S.panierDossier = ev.target.value.trim() || "public/bq"; stock.ecrire("bonds.panier.dossier", S.panierDossier); rendrePanier(); });
    el.dataset.ligne = ligne;
  }

  $("#panier").addEventListener("click", async (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    const el = $("#panier");
    if (b.dataset.replier !== undefined) { el.classList.toggle("est-replie"); rendrePanier(); }
    else if (b.dataset.vider !== undefined) { S.panier = []; stock.ecrire("bonds.panier", []); rendrePanier(); if (S.ile === "banque") rendreBanque(); }
    else if (b.dataset.retirer) basculerPanier(b.dataset.retirer);
    else if (b.dataset.piecePanier) ouvrirFichePiece(b.dataset.piecePanier);
    else if (b.dataset.copierLigne !== undefined) copier(el.dataset.ligne, "Commande copiée");
    else if (b.dataset.bloc !== undefined) copier(blocBanque(), "Bloc de session copié");
    else if (b.dataset.essai !== undefined) executer({ action: "banque-essai", projet: S.panierProjet, pieces: S.panier, sousDossier: S.panierDossier }, `Essai : banque → ${S.panierProjet}`);
    else if (b.dataset.emporter !== undefined) {
      const ok = await confirmer({
        titre: `Emporter ${pluriel(S.panier.length, "pièce")} dans ${S.panierProjet}`,
        texte: `<p>banque-composer copie les fichiers des pièces, écrit BANQUE.md et banque-lock.json dans le sous-dossier. Rien n'est écrasé.</p><code>${h(el.dataset.ligne.replace(" --dry-run", ""))}</code>`,
        nom: S.panierProjet,
      });
      if (ok) executer({ action: "banque-emporter", projet: S.panierProjet, pieces: S.panier, sousDossier: S.panierDossier, confirmation: S.panierProjet }, `Banque → ${S.panierProjet}`);
    }
  });

  function blocBanque() {
    const parId = new Map(S.pieces.map((p) => [p.id, p]));
    const vers = S.panierProjet ? S.panierDossier : "public/bq";
    return [
      "Pose ces pièces de la banque BONDS dans ce projet (skill banque-design) :",
      ...S.panier.map((id) => `- ${id} — ${parId.get(id)?.resume ?? ""}`),
      "",
      `Elles sont (ou seront) copiées dans ${vers}/ avec BANQUE.md, qui donne le balisage de chacune.`,
      "Intègre-les avec de vraies photos du projet, règle-les par leurs variables --bq-* et le thème, et garde le repli prefers-reduced-motion.",
    ].join("\n");
  }

  // ── Le chantier : composer un loadout ───────────────────────────────

  function rendreChantier(arg) {
    const C = S.composer;
    const L = S.lp.loadouts, P = S.lp.poles;
    if (arg) {
      if (L.some((l) => l.id === arg)) C.loadout = arg;
      else if (P.some((p) => p.id === arg)) C.poles.add(arg);
      else if (S.projets.some((p) => p.nom === arg)) choisirCible(arg);
    }
    if (!C.loadout) C.loadout = "vitrine-premium";
    const lo = L.find((l) => l.id === C.loadout) ?? L[0];
    const poles = P.filter((p) => C.poles.has(p.id));
    const proj = S.projets.find((p) => p.nom === C.projet);
    $("#atlas-outils").innerHTML = `<span class="note">Équiper ne s'applique qu'après une confirmation où tu tapes le nom du projet. Sans <code>--force</code>, equip n'écrase aucune copie existante.</span>`;

    const chips = (ids, prefixe, cls = "") => ids.map((n) => {
      const id = S.parId.has(`${prefixe}:${n}`) ? `${prefixe}:${n}` : S.parId.has(`cli:${n}`) ? `cli:${n}` : `${prefixe}:${n}`;
      return `<button class="puce ${cls}" data-asset="${h(id)}">${h(n)}</button>`;
    }).join("");
    const secrets = [...new Set([...lo.secrets, ...poles.flatMap((p) => p.secrets)])];
    const total = lo.nbAssets + poles.reduce((s, p) => s + p.nbAssets, 0);

    const lignes = commandesComposer(lo, poles, proj);
    $("#atlas-corps").innerHTML = `
      <div class="chantier">
        <div class="colonne">
          <p class="colonne__titre">Loadout</p>
          ${L.map((l) => `<button class="carte-choix" data-loadout="${h(l.id)}" aria-pressed="${l.id === lo.id}">
            <span class="carte-choix__nom">${h(l.nom)}</span>
            <span class="carte-choix__id">${h(l.id)}${l.herite ? ` ← ${h(l.herite)}` : ""} · ${l.nbAssets} assets</span>
            <span class="carte-choix__texte">${h(l.description_fr)}</span></button>`).join("")}
          <p class="colonne__titre" style="margin-top:14px">Pôles métier, en plus</p>
          ${P.map((p) => `<button class="carte-choix" role="switch" data-pole="${h(p.id)}" aria-checked="${C.poles.has(p.id)}">
            <span class="carte-choix__nom">${h(p.nom)}</span>
            <span class="carte-choix__id">pôle ${h(p.id)} · ${p.nbAssets} assets${p.chef ? ` · chef ${h(p.chef)}` : ""}</span>
            <span class="carte-choix__texte">${h(p.description_fr)}</span></button>`).join("")}
        </div>

        <div class="colonne">
          <p class="colonne__titre">Ce qu'equip installera · ${total} assets</p>
          <div class="panneau"><h3>Chaîne <b>${h(lo.chaine.join(" ← "))}</b></h3><p class="note">Template ${h(lo.template)}${lo.design_md ? " · DESIGN.md de référence copiés" : ""}</p>${lo.erreurs.length ? `<p class="note note--ambre">${lo.erreurs.map(h).join("<br>")}</p>` : ""}</div>
          <div class="panneau"><h3>Skills <b>${lo.skills.length}</b></h3><div class="nuee">${chips(lo.skills, "skill")}</div></div>
          <div class="panneau"><h3>Agents <b>${lo.agents.length}/5</b></h3><div class="nuee">${chips(lo.agents, "agent", "puce--lueur")}${chips(lo.agentsEcartes, "agent", "puce--terne")}</div>${lo.agentsEcartes.length ? `<p class="note" style="margin-top:8px">En gris : écartés par le plafond de cinq.</p>` : ""}</div>
          <div class="panneau"><h3>MCP <b>${lo.mcp.length}</b></h3><div class="nuee">${chips(lo.mcp, "mcp")}</div>${secrets.length ? `<p class="note note--ambre" style="margin-top:8px">Secrets attendus dans l'environnement : ${secrets.map((s) => `<code>\${${h(s)}}</code>`).join(" ")}</p>` : ""}</div>
          ${poles.map((p) => `<div class="panneau"><h3>Pôle ${h(p.id)} <b>${p.nbAssets}</b></h3><div class="nuee">${chips(p.skills, "skill")}${chips(p.agents, "agent", "puce--lueur")}${chips(p.mcp, "mcp")}</div><p class="note" style="margin-top:8px">Sans plafond d'agents, bloc CLAUDE.md à part, suivi par --update.</p></div>`).join("")}
        </div>

        <div class="colonne">
          <p class="colonne__titre">Cible</p>
          <label class="champ"><span>Projet du Bureau</span><select id="chantier-projet">${optionsProjets(C.projet)}</select></label>
          ${proj ? etatCible(proj, lo) : `<p class="note">Choisis un projet pour lancer l'essai ou équiper. Les commandes ci-dessous restent copiables.</p>`}
          <div class="actions">
            <button class="bouton" data-chantier="essai" ${proj ? "" : "disabled"}>Essai à blanc</button>
            <button class="bouton bouton--action" data-chantier="equiper" ${proj ? "" : "disabled"}>Équiper</button>
          </div>
          <div class="commande"><span class="commande__tete">dans un terminal ouvert sur BONDS <button class="bouton bouton--petit" data-copier-texte="lignes">Copier</button></span><code>${h(lignes)}</code></div>
          <div class="commande"><span class="commande__tete">à coller dans la session du projet <button class="bouton bouton--petit" data-copier-texte="bloc">Copier</button></span><code>${h(blocComposer(lo, poles, proj))}</code></div>
        </div>
      </div>`;
    $("#chantier-projet").addEventListener("change", (ev) => { choisirCible(ev.target.value); rendreChantier(); });
  }

  function choisirCible(nom) {
    const C = S.composer;
    C.projet = nom;
    const p = S.projets.find((x) => x.nom === nom);
    if (!p) return;
    C.loadout = p.equipe ? p.loadout : p.suggestion?.loadout ?? C.loadout;
    if (p.equipe) C.poles = new Set(p.poles);
  }

  function etatCible(p, lo) {
    if (!p.equipe) return `<p class="note">${h(p.nom)} n'est pas équipé. Stack : ${h((p.stack || []).join(", "))}. Detect suggère <b>${h(p.suggestion?.loadout ?? "base")}</b> (${h(p.suggestion?.raison ?? "")}).</p>`;
    const change = p.loadout !== lo.id;
    return `<p class="note">${h(p.nom)} est équipé en <b>${h(p.loadout)}</b>${p.poles.length ? ` + pôles ${h(p.poles.join(", "))}` : ""} depuis le ${h(date(p.equipeLe, false))}.
      ${change ? `<br><span class="note--ambre">Le lock passera de ${h(p.loadout)} à ${h(lo.id)} ; les assets déjà copiés restent en place.</span>` : `<br>Pour aligner les copies existantes, passe plutôt par le port du projet (mise à jour).`}</p>`;
  }

  function commandesComposer(lo, poles, proj) {
    const ch = proj ? qq(proj.chemin) : `"<chemin du projet>"`;
    return [
      `npm run equip -- ${ch} --loadout=${lo.id} --dry-run`,
      ...poles.map((p) => `npm run equip -- ${ch} --pole=${p.id} --dry-run`),
      `# après validation : mêmes lignes avec --yes à la place de --dry-run`,
      `node scripts/inventaire.mjs ${ch}`,
    ].join("\n");
  }

  function blocComposer(lo, poles, proj) {
    const secrets = [...new Set([...lo.secrets, ...poles.flatMap((p) => p.secrets)])];
    return [
      `Équipe ce projet${proj ? ` (${proj.nom})` : ""} avec BONDS.`,
      `Loadout voulu : ${lo.id} (${lo.nom}).${poles.length ? ` Pôles en plus : ${poles.map((p) => p.id).join(", ")}.` : ""}`,
      `1. /bonds equip ${lo.id} : montre-moi la proposition (dry-run) et attends mon accord avant --yes.`,
      ...poles.map((p, k) => `${k + 2}. /bonds pole ${p.id} : même règle, dry-run puis accord.`),
      `${poles.length + 2}. Génère l'inventaire (docs/ARSENAL-BONDS.md) et rappelle-moi que les MCP se chargent au prochain démarrage de session.`,
      secrets.length ? `Secrets à définir dans l'environnement : ${secrets.map((s) => "${" + s + "}").join(", ")}.` : "",
      lo.design_md ? "Pour la direction : propose 2 ou 3 graines de DESIGN.md proches du ton voulu avant de coder." : "",
    ].filter(Boolean).join("\n");
  }

  $("#atlas-corps").addEventListener("click", async (ev) => {
    if (S.ile !== "loadouts") return;
    const C = S.composer;
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.loadout) { C.loadout = b.dataset.loadout; rendreChantier(); }
    else if (b.dataset.pole) { C.poles.has(b.dataset.pole) ? C.poles.delete(b.dataset.pole) : C.poles.add(b.dataset.pole); rendreChantier(); }
    else if (b.dataset.copierTexte) {
      const lo = S.lp.loadouts.find((l) => l.id === C.loadout), poles = S.lp.poles.filter((p) => C.poles.has(p.id));
      const proj = S.projets.find((p) => p.nom === C.projet);
      copier(b.dataset.copierTexte === "bloc" ? blocComposer(lo, poles, proj) : commandesComposer(lo, poles, proj), b.dataset.copierTexte === "bloc" ? "Bloc de session copié" : "Commandes copiées");
    } else if (b.dataset.chantier === "essai") {
      const suite = [{ action: "equip-essai", projet: C.projet, loadout: C.loadout }, ...[...C.poles].map((p) => ({ action: "pole-essai", projet: C.projet, pole: p }))];
      await enchainer(suite, `Essai : ${C.loadout} → ${C.projet}`);
    } else if (b.dataset.chantier === "equiper") {
      const poles = [...C.poles];
      const ok = await confirmer({
        titre: `Équiper ${C.projet}`,
        texte: `<p>Loadout <b>${h(C.loadout)}</b>${poles.length ? `, puis ${poles.map((p) => `pôle <b>${h(p)}</b>`).join(", ")}` : ""}, puis l'inventaire. Écrit dans .claude/, .mcp.json (.bak une fois), le bloc balisé de CLAUDE.md, bonds-lock.json et docs/ARSENAL-BONDS.md. Rien n'est écrasé ni supprimé.</p><p>Lance d'abord l'essai à blanc si tu ne l'as pas lu.</p>`,
        nom: C.projet,
      });
      if (!ok) return;
      const suite = [
        { action: "equip", projet: C.projet, loadout: C.loadout, confirmation: C.projet },
        ...poles.map((p) => ({ action: "pole", projet: C.projet, pole: p, confirmation: C.projet })),
        { action: "inventaire", projet: C.projet, confirmation: C.projet },
      ];
      const code = await enchainer(suite, `Équipement : ${C.loadout} → ${C.projet}`);
      if (code === 0) { await rafraichir({ assets: true, pieces: false }); notifier(`${C.projet} est équipé`); }
    }
  });

  // ── Les ports : projets ─────────────────────────────────────────────

  function ecart(p) {
    if (!p.equipe) return `<span class="puce puce--terne">suggéré : ${h(p.suggestion?.loadout ?? "base")}</span>`;
    const e = p.ecart;
    if (e.erreur) return `<span class="puce puce--rouge">${h(e.erreur)}</span>`;
    if (p.etat === "a-jour") return `<span class="puce puce--lueur">aligné sur BONDS · ${e.aJour} assets</span>`;
    return [
      e.modifies.length ? `<span class="puce puce--ambre">${e.modifies.length} modifiés</span>` : "",
      e.nouveaux.length ? `<span class="puce puce--ambre">${e.nouveaux.length} nouveaux</span>` : "",
      e.retires.length ? `<span class="puce puce--rouge">${e.retires.length} retirés du core</span>` : "",
    ].join("");
  }

  function port(p) {
    return `<button class="port port--${p.etat}" data-projet="${h(p.nom)}">
      <span><span class="port__nom">${h(p.nom)}</span><span class="port__chemin" style="display:block">${p.equipe ? `équipé le ${h(date(p.equipeLe, false))}` : h((p.stack || []).join(" · "))}</span></span>
      <span class="port__loadout">${p.equipe ? `<span>${h(p.loadout)}</span>${p.poles.length ? `<span style="color:var(--encre-3)">+ ${h(p.poles.join(", "))}</span>` : ""}` : `<span style="color:var(--encre-3)">non équipé</span>`}</span>
      <span class="port__ecart">${ecart(p)}${p.equipe && p.retardCommits ? `<span class="puce puce--terne">${p.retardCommits} commits BONDS depuis</span>` : ""}</span>
      <span class="port__phare" aria-label="${p.etat}"></span>
    </button>`;
  }

  function rendrePorts(arg) {
    const eq = S.projets.filter((p) => p.equipe), li = S.projets.filter((p) => !p.equipe);
    const retard = eq.filter((p) => p.etat === "en-retard");
    $("#atlas-outils").innerHTML = `<span class="note">Projets trouvés un niveau sous ${h(S.etat.racineProjets)}. Un projet est équipé quand il a un bonds-lock.json.</span>`;
    $("#atlas-corps").innerHTML = `
      <div class="sommaire">
        <div><b>${eq.length}</b><span>équipés</span></div>
        <div><b>${retard.length}</b><span>en retard sur BONDS</span></div>
        <div><b>${eq.length - retard.length}</b><span>alignés</span></div>
        <div><b>${li.length}</b><span>à équiper</span></div>
      </div>
      <p class="intertitre">Équipés</p>
      <div class="ports">${[...eq].sort((a, b) => (a.etat === b.etat ? a.nom.localeCompare(b.nom) : a.etat === "en-retard" ? -1 : 1)).map(port).join("")}</div>
      ${li.length ? `<p class="intertitre">À équiper</p><div class="ports">${li.map(port).join("")}</div>` : ""}`;
    if (arg) ouvrirFicheProjet(arg);
  }

  $("#atlas-corps").addEventListener("click", (ev) => {
    if (S.ile !== "projets") return;
    const b = ev.target.closest("[data-projet]");
    if (b) ouvrirFicheProjet(b.dataset.projet);
  });

  function lignesProjet(p) {
    const ch = qq(p.chemin);
    if (!p.equipe) return `npm run equip -- ${ch} --dry-run\nnpm run equip -- ${ch} --loadout=${p.suggestion?.loadout ?? "base"} --dry-run`;
    return [`npm run equip -- ${ch} --update`, `npm run equip -- ${ch} --update --force`, `npm run audit -- ${ch}`, `node scripts/inventaire.mjs ${ch}`].join("\n");
  }

  function blocProjet(p) {
    if (!p.equipe) {
      return [`Ce projet n'est pas encore équipé par BONDS.`, `1. /bonds equip ${p.suggestion?.loadout ?? ""} : analyse la stack, montre la proposition (dry-run) et attends mon accord avant --yes.`, `2. Génère l'inventaire et rappelle-moi que les MCP se chargent au prochain démarrage de session.`].join("\n");
    }
    const e = p.ecart;
    return [
      `Ce projet est équipé par BONDS : loadout ${p.loadout}${p.poles.length ? `, pôles ${p.poles.join(", ")}` : ""}, depuis le ${date(p.equipeLe, false)}.`,
      p.etat === "a-jour"
        ? `Il est aligné sur BONDS (${e.aJour} assets à jour).`
        : `BONDS a bougé depuis : ${e.modifies.length} asset(s) modifié(s), ${e.nouveaux.length} nouveau(x) dans le loadout${e.retires.length ? `, ${e.retires.length} retiré(s) du core` : ""}.`,
      `1. /bonds status : montre-moi l'arsenal installé.`,
      p.etat === "a-jour" ? `2. /bonds audit avant de déclarer quoi que ce soit fini.` : `2. /bonds update : montre-moi le diff (dry-run) et attends mon accord avant --update --force.`,
      `3. Ensuite, régénère docs/ARSENAL-BONDS.md et rappelle-moi : MCP au prochain démarrage, CLAUDE.md relu après /clear.`,
    ].join("\n");
  }

  function ouvrirFicheProjet(nom) {
    const p = S.projets.find((x) => x.nom === nom);
    if (!p) { notifier(`Projet introuvable : ${nom}`); return; }
    const liste = (titre, ids, ouvert = false) => (ids.length ? `<details class="repli" ${ouvert ? "open" : ""}><summary>${titre} <b>${ids.length}</b></summary><ul class="liste-ecart">${ids.map((id) => `<li><button data-asset="${h(id)}">${h(id)}</button><span>${h(S.parId.get(id)?.type ?? "")}</span></li>`).join("")}</ul></details>` : "");
    const e = p.ecart;
    ouvrirFiche(`
      <p class="fiche__sur"><span class="puce ${p.etat === "a-jour" ? "puce--lueur" : p.etat === "en-retard" ? "puce--ambre" : "puce--terne"}">${{ "a-jour": "aligné", "en-retard": "en retard", libre: "non équipé", erreur: "erreur" }[p.etat]}</span>${p.equipe ? `<span class="puce">${h(p.loadout)}</span>${p.poles.map((x) => `<span class="puce">pôle ${h(x)}</span>`).join("")}` : ""}</p>
      <h2 class="fiche__titre">${h(p.nom)}</h2>
      <p class="fiche__desc"><code style="font:400 12px var(--f-mono)">${h(p.chemin)}</code></p>
      ${p.equipe ? `
      <dl>
        <dt>équipé le</dt><dd>${h(date(p.equipeLe))}</dd>
        <dt>mis à jour le</dt><dd>${h(date(p.misAJourLe))}</dd>
        <dt>BONDS au lock</dt><dd>${h(court(p.bondsCommit))}${p.retardCommits ? ` · ${p.retardCommits} commits depuis` : " · HEAD"}</dd>
        <dt>assets au lock</dt><dd>${p.nbAssets} (${e.aJour ?? 0} identiques au manifeste)</dd>
        ${p.derogations.length ? `<dt>dérogations</dt><dd>${h(JSON.stringify(p.derogations))}</dd>` : ""}
      </dl>
      ${e.erreur ? `<p class="note note--ambre">${h(e.erreur)}</p>` : ""}
      ${liste("Modifiés dans BONDS", e.modifies, true)}
      ${liste("Nouveaux dans le loadout", e.nouveaux)}
      ${liste("Retirés du core (copies conservées)", e.retires)}
      ${liste("Hors loadout actuel (non touchés)", e.horsLoadout)}
      <div class="actions">
        <button class="bouton" data-fp="update-essai">Vérifier (dry-run)</button>
        <button class="bouton bouton--action" data-fp="update" ${p.etat === "en-retard" ? "" : "disabled"}>Mettre à jour</button>
        <button class="bouton" data-fp="audit">Audit pas-IA</button>
        <button class="bouton" data-fp="inventaire">Inventaire</button>
        <a class="bouton bouton--fantome" href="#/loadouts/${encodeURIComponent(p.nom)}">Recomposer</a>
      </div>` : `
      <p class="fiche__desc">Stack détectée : ${h((p.stack || []).join(", ") || "?")}. Détection : <b>${h(p.suggestion?.loadout ?? "base")}</b>, ${h(p.suggestion?.raison ?? "")}.</p>
      <div class="actions">
        <a class="bouton bouton--action" href="#/loadouts/${encodeURIComponent(p.nom)}">Composer son loadout</a>
        <button class="bouton" data-fp="equip-essai">Essai de détection</button>
      </div>`}
      <h3>Dans un terminal ouvert sur BONDS</h3>
      <div class="commande"><span class="commande__tete">commandes <button class="bouton bouton--petit" data-copier-fp="lignes">Copier</button></span><code>${h(lignesProjet(p))}</code></div>
      <h3>Dans la session Claude Code du projet</h3>
      <div class="commande"><span class="commande__tete">bloc à coller <button class="bouton bouton--petit" data-copier-fp="bloc">Copier</button></span><code>${h(blocProjet(p))}</code></div>`);
    $("#fiche").dataset.projet = p.nom;
  }

  $("#fiche").addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-fp], [data-copier-fp]");
    if (!b) return;
    const p = S.projets.find((x) => x.nom === $("#fiche").dataset.projet);
    if (!p) return;
    if (b.dataset.copierFp) { copier(b.dataset.copierFp === "bloc" ? blocProjet(p) : lignesProjet(p), b.dataset.copierFp === "bloc" ? "Bloc de session copié" : "Commandes copiées"); return; }
    const action = b.dataset.fp;
    const titres = { "update-essai": `Vérifier ${p.nom}`, update: `Mettre à jour ${p.nom}`, audit: `Audit pas-IA : ${p.nom}`, inventaire: `Inventaire : ${p.nom}`, "equip-essai": `Essai de détection : ${p.nom}` };
    const ecrit = action === "update" || action === "inventaire";
    if (ecrit) {
      const ok = await confirmer({
        titre: titres[action],
        texte: action === "update"
          ? `<p>equip --update --force écrase les copies modifiées dans BONDS (${p.ecart.modifies.length}), ajoute les nouvelles (${p.ecart.nouveaux.length}) et actualise bonds-lock.json. Rien n'est supprimé.</p>`
          : `<p>Réécrit docs/ARSENAL-BONDS.md dans le projet à partir du lock et du manifeste.</p>`,
        nom: p.nom,
      });
      if (!ok) return;
    }
    const code = await executer({ action, projet: p.nom, ...(ecrit ? { confirmation: p.nom } : {}) }, titres[action]);
    if (ecrit && code === 0) {
      await rafraichir({ assets: true, pieces: false });
      ouvrirFicheProjet(p.nom);
      notifier(`${p.nom} : fait`);
    }
  });

  const RENDUS = {
    skills: () => rendreAssets("skills"), agents: () => rendreAssets("agents"), mcp: () => rendreAssets("mcp"),
    "design-md": () => rendreAssets("design-md"), annexe: () => rendreAssets("annexe"),
    banque: rendreBanque, loadouts: rendreChantier, projets: rendrePorts,
  };

  // ── Journal : exécution des commandes ───────────────────────────────

  const J = { texte: "" };
  function journalOuvrir(titre) {
    const j = $("#journal");
    j.hidden = false;
    $("#journal-titre").textContent = titre;
    $("#journal-voyant").className = "journal__voyant est-en-cours";
    J.texte += (J.texte ? "\n\n" : "") + `━━ ${titre} ━━\n`;
    journalRendre();
  }
  function journalRendre() {
    const sortie = $("#journal-sortie");
    const propre = J.texte.replace(/\x1b\[[0-9;]*m/g, "").replace(/\n@@bonds-fin:-?\d+@@/g, "");
    sortie.innerHTML = propre.split("\n").map((l) => {
      const c = /^\$ /.test(l) || /^━━/.test(l) ? "cmd" : /✔|\bok\b|Dry-run terminé|Projet équipé/.test(l) ? "ok" : /✖|Erreur|erreur|Refusé|échec/.test(l) ? "ko" : /⚠|retard|à appliquer/.test(l) ? "av" : "";
      return c ? `<span class="${c}">${h(l)}</span>` : h(l);
    }).join("\n");
    sortie.scrollTop = sortie.scrollHeight;
  }
  $("#journal-fermer").addEventListener("click", () => { $("#journal").hidden = true; });
  $("#journal-copier").addEventListener("click", () => copier($("#journal-sortie").textContent, "Journal copié"));

  async function executer(demande, titre) {
    journalOuvrir(titre);
    let code = 1;
    try {
      const r = await fetch("/api/executer", { method: "POST", headers: { "Content-Type": "application/json", "X-Bonds": "archipel" }, body: JSON.stringify(demande) });
      if (!r.ok) {
        const e = await r.json().catch(() => ({ erreur: r.statusText }));
        J.texte += `✖ ${e.erreur}\n`;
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
        J.texte += code === 0 ? "\n✔ terminé (code 0)" : `\n✖ terminé avec le code ${code}`;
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

  // ── Boussole : recherche globale ────────────────────────────────────

  const B = { sel: 0, items: [] };
  function chercher(q) {
    const n = sansAccent(q.trim());
    if (!n) return [];
    const score = (nom, texte) => { const a = sansAccent(nom); return a === n ? 0 : a.startsWith(n) ? 1 : a.includes(n) ? 2 : sansAccent(texte).includes(n) ? 3 : 9; };
    const prendre = (liste, f, max) => liste.map((x) => [f(x), x]).filter(([s]) => s < 9).sort((a, b) => a[0] - b[0]).slice(0, max).map(([, x]) => x);
    return [
      ...prendre(S.projets, (p) => score(p.nom, p.loadout ?? ""), 4).map((p) => ({ groupe: "Ports", nom: p.nom, texte: p.equipe ? `${p.loadout} · ${p.etat === "a-jour" ? "aligné" : "en retard"}` : "non équipé", type: "projet", aller: () => (location.hash = `#/projets/${encodeURIComponent(p.nom)}`) })),
      ...prendre([...S.lp.loadouts, ...S.lp.poles], (l) => score(l.id, l.description_fr), 3).map((l) => ({ groupe: "Loadouts et pôles", nom: l.id, texte: l.description_fr, type: l.chef !== undefined && S.lp.poles.includes(l) ? "pôle" : "loadout", aller: () => (location.hash = `#/loadouts/${encodeURIComponent(l.id)}`) })),
      ...prendre(S.pieces, (p) => Math.min(score(p.titre, `${p.resume} ${(p.tags || []).join(" ")}`), score(p.id, "")), 6).map((p) => ({ groupe: "Banque", nom: p.titre, texte: p.resume, type: p.categorie, aller: () => ouvrirFichePiece(p.id) })),
      ...prendre(S.assets, (a) => score(a.name, `${a.resume_fr} ${a.description}`) + (a.tier === "annexe" ? 0.5 : 0), 9).map((a) => ({ groupe: "Assets", nom: a.name, texte: a.resume_fr || a.description, type: `${a.type} · ${a.tier}`, aller: () => ouvrirFicheAsset(a.id) })),
    ];
  }
  function rendreBoussole() {
    const r = $("#boussole-resultats");
    if (!B.items.length) { r.hidden = true; return; }
    let groupe = "";
    r.innerHTML = B.items.map((it, k) => {
      const tete = it.groupe !== groupe ? `<div class="boussole__groupe">${h((groupe = it.groupe))}</div>` : "";
      return `${tete}<button class="boussole__resultat" role="option" data-k="${k}" aria-selected="${k === B.sel}"><b>${h(it.nom)}</b><i>${h(it.type)}</i><span>${h(it.texte)}</span></button>`;
    }).join("");
    r.hidden = false;
    r.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }
  const champB = $("#boussole-champ");
  champB.addEventListener("input", () => { B.items = chercher(champB.value); B.sel = 0; rendreBoussole(); });
  champB.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowDown") { B.sel = Math.min(B.items.length - 1, B.sel + 1); rendreBoussole(); ev.preventDefault(); }
    else if (ev.key === "ArrowUp") { B.sel = Math.max(0, B.sel - 1); rendreBoussole(); ev.preventDefault(); }
    else if (ev.key === "Enter" && B.items[B.sel]) { B.items[B.sel].aller(); fermerBoussole(); }
    else if (ev.key === "Escape") fermerBoussole();
  });
  $("#boussole-resultats").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-k]");
    if (b) { B.items[Number(b.dataset.k)].aller(); fermerBoussole(); }
  });
  function fermerBoussole() { B.items = []; rendreBoussole(); champB.value = ""; champB.blur(); }
  document.addEventListener("click", (ev) => { if (!ev.target.closest("#boussole")) { $("#boussole-resultats").hidden = true; } });
  champB.addEventListener("focus", () => { if (B.items.length) rendreBoussole(); });

  document.addEventListener("keydown", (ev) => {
    const dansChamp = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
    if (ev.key === "/" && !dansChamp && !$("#confirmer").open) { ev.preventDefault(); champB.focus(); }
    else if (ev.key === "Escape" && !$("#confirmer").open && !dansChamp) {
      if (!$("#fiche").hidden && $("#fiche").classList.contains("est-ouverte")) fermerFiche();
      else if (S.ile) location.hash = "#/";
    }
  });

  // ── Routage ─────────────────────────────────────────────────────────

  function router() {
    const [, ile, arg] = location.hash.match(/^#\/([^/]*)\/?(.*)$/) ?? [];
    if (!ile) { fermerFiche(); fermerIle(); return; }
    if (ile !== S.ile) fermerFiche();
    ouvrirIle(ile, arg ? decodeURIComponent(arg) : undefined);
  }
  addEventListener("hashchange", router);

  async function rafraichir(opts = {}) {
    await charger(opts);
    rendreInstruments();
    if (!S.ile) rendreArchipel();
    else {
      $$(".ile").forEach((el) => {
        const [n, t] = legende(el.dataset.ile);
        el.querySelector(".ile__nombre").textContent = n;
        el.querySelector(".ile__legende").innerHTML = t;
      });
      RENDUS[S.ile]();
    }
    rendrePanier();
  }

  // ── Démarrage ───────────────────────────────────────────────────────

  (async () => {
    try {
      await charger();
    } catch (e) {
      $("#monde").innerHTML = `<p class="atlas__vide" style="position:absolute;inset:40% 0 auto">Lecture impossible : ${h(e.message)}</p>`;
      return;
    }
    S.panier = S.panier.filter((id) => S.pieces.some((p) => p.id === id));
    rendreInstruments();
    rendreArchipel();
    rendrePanier();
    router();
  })();
})();
