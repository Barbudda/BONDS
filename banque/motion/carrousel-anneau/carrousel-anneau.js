/* Carrousel en anneau : les visuels tournent sur un anneau 3D en perspective (bureau) ou marchent
   sur une ligne diagonale (scène étroite). Ressorts critiques, flou de profondeur, glisser, élan,
   pavé tactile, clavier, lecture auto avec repères, curseur facultatif.
   API : BQ.anneau.init(racine?, options?) -> { destroy, suivant, precedent, aller(i), lecture,
         pause, progres(p), rafraichir, index() }
   Émet sur la racine (remonte) : bq:anneau:change { index, nom, total }, bq:anneau:voir (annulable).
   Écoute : bq:photos sur document, load des images, bq:flip:ouvre / bq:flip:ferme venus de sa scène.
   Coopère avec BQ.flip s'il est chargé (clic sur le visuel de devant). */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var TAU = Math.PI * 2;
  var instances = typeof WeakMap === "function" ? new WeakMap() : null;
  var toile = null;

  var DEFAUTS = {
    mode: "auto",        // "anneau", "ligne" ou "auto" (ligne sous `bascule` px de large)
    bascule: 750,
    corps: 8,            // nombre minimal de corps sur l'anneau (les visuels sont clonés pour l'atteindre)
    raideur: 95,         // K du ressort ; l'amortissement est critique (2 * racine de K)
    grossi: 1.08,        // le visuel de devant est 8 % plus grand (anneau)
    rayon: 0.62,         // rayon de l'anneau, en largeurs de scène
    perspective: 1.65,   // distance de la caméra, en largeurs de scène
    horizon: 0.36,       // hauteur de la ligne de fuite, en hauteurs de scène
    sol: 34,             // marge sous les pieds du visuel de devant (px)
    flou: 1,             // multiplicateur du flou de profondeur (0 = aucun)
    entree: 1.15,        // rotation d'entrée, en pas
    auto: 5000,          // lecture auto : ms par visuel (0 = pas de lecture auto)
    reperes: true,
    reflet: true,
    pieds: true,         // repérage des pieds sur les détourés transparents
    curseur: false,
    voir: "dans",        // "dans" (calque sur la pièce), "plein" (plein écran) ou "non"
    pilote: "",          // "externe" : plus de lecture auto, la position vient de progres(p)
    pauseSur: "",        // sélecteur : survol = pause, clic = arrêt de la lecture auto
    texteGlisser: "Glisser",
    texteVoir: "Voir",
    ligne: { ax: 0.3, ay: 22, sx: 0.32, sy: 22, sr: 0.76, ex: 0.55 }
  };
  var ICONES = {
    pause: '<svg class="bq-anneau__ic-pause" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4.5 2.5v9M9.5 2.5v9"/></svg>',
    lecture: '<svg class="bq-anneau__ic-lecture" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M4 2.5l7 4.5-7 4.5z"/></svg>',
    gauche: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg>',
    droite: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3l5 5-5 5"/></svg>'
  };

  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mod(v, m) { return ((v % m) + m) % m; }
  function deux(i) { return (i < 9 ? "0" : "") + (i + 1); }
  function reduit() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function mediaDe(fig) { return fig.querySelector("picture") || fig.querySelector("img"); }
  function imgDe(fig) { return fig.querySelector("img"); }

  function lireOptions(el, options) {
    var o = {}, k;
    for (k in DEFAUTS) o[k] = DEFAUTS[k];
    function attr(nom) { return el.getAttribute("data-bq-anneau-" + nom); }
    function nombre(cle, nom) { var v = attr(nom || cle); if (v != null && v !== "" && !isNaN(parseFloat(v))) o[cle] = parseFloat(v); }
    function ouiNon(cle, nom) { var v = attr(nom || cle); if (v != null) o[cle] = !/^(non|false|0)$/.test(v); }
    ["bascule", "corps", "raideur", "grossi", "rayon", "perspective", "horizon", "sol", "flou", "entree"].forEach(function (c) { nombre(c); });
    var auto = attr("auto");
    if (auto != null) o.auto = /^(non|false|0)$/.test(auto) ? 0 : (parseFloat(auto) || DEFAUTS.auto);
    ["reperes", "reflet", "pieds"].forEach(function (c) { ouiNon(c); });
    if (el.hasAttribute("data-bq-anneau-curseur")) o.curseur = !/^(non|false|0)$/.test(attr("curseur"));
    if (attr("mode")) o.mode = attr("mode");
    if (attr("voir")) o.voir = attr("voir");
    if (attr("pause-sur")) o.pauseSur = attr("pause-sur");
    if (attr("curseur-glisser")) o.texteGlisser = attr("curseur-glisser");
    if (attr("curseur-voir")) o.texteVoir = attr("curseur-voir");
    if (el.getAttribute("data-bq-pilote")) o.pilote = el.getAttribute("data-bq-pilote");
    for (k in (options || {})) {
      if (k === "ligne") { var l = {}, j; for (j in DEFAUTS.ligne) l[j] = DEFAUTS.ligne[j]; for (j in options.ligne) l[j] = options.ligne[j]; o.ligne = l; }
      else o[k] = options[k];
    }
    o.corps = Math.max(6, Math.round(o.corps));
    return o;
  }

  function creer(racine, options) {
    var scene = racine.querySelector(".bq-anneau__scene");
    if (!scene) return null;
    var originaux = Array.prototype.filter.call(scene.children, function (c) { return c.classList.contains("bq-anneau__corps"); });
    var n = originaux.length;
    if (!n) return null;

    var o = lireOptions(racine, options);
    var N = n * Math.ceil(o.corps / n);
    var K = o.raideur, C = 2 * Math.sqrt(K);
    var sansAnim = reduit();
    var externe = o.pilote === "externe";
    var detruit = false;
    var crees = [];           // éléments ajoutés par le script, retirés au destroy
    var defaire = [];         // écouteurs à retirer
    function ecoute(cible, type, fn, opt) { cible.addEventListener(type, fn, opt); defaire.push(function () { cible.removeEventListener(type, fn, opt); }); }

    // --- État -------------------------------------------------------------------------------
    var index = 0, target = 0, cur = sansAnim ? 0 : -o.entree, vel = 0;
    var W = 0, H = 0, hM = 0, wM = 0, fs = 1, unite = 120, mode = "";
    var glisse = false, visible = !("IntersectionObserver" in window), raf = 0, dernier = 0;
    var herosPret = false, jetonHeros = 0, flipOuvert = false, auRepos = false;
    var autoActif = o.auto > 0 && !sansAnim && !externe, ecoule = 0, survolPause = false, focusClavier = false;
    var bloqueClic = 0;

    // --- Corps et clones ----------------------------------------------------------------------
    var corps = [];
    function nomDe(i) {
      var f = originaux[i], legende = f.querySelector("figcaption"), im = imgDe(f);
      return f.getAttribute("data-bq-anneau-nom") || (legende && legende.textContent.trim()) || (im && im.getAttribute("alt")) || "Visuel " + (i + 1);
    }
    function nettoyerClone(el) {
      el.removeAttribute("id");
      Array.prototype.forEach.call(el.querySelectorAll("[id]"), function (x) { x.removeAttribute("id"); });
      var tous = Array.prototype.slice.call(el.querySelectorAll("[data-demo-photo]"));
      if (el.hasAttribute && el.hasAttribute("data-demo-photo")) tous.push(el);
      tous.forEach(function (x) { x.removeAttribute("data-demo-photo"); x.removeAttribute("data-demo-photo-perso"); });
      var ims = el.tagName === "IMG" ? [el] : Array.prototype.slice.call(el.querySelectorAll("img"));
      ims.forEach(function (im) { im.setAttribute("draggable", "false"); });
      return ims;
    }
    var attributsPoses = [];
    originaux.forEach(function (f, i) {
      var im = imgDe(f);
      if (im) im.setAttribute("draggable", "false");
      var point = (im && im.getAttribute("data-bq-point")) || f.getAttribute("data-bq-point");
      if (point) f.style.setProperty("--bq-anneau-point", point);
      if (!f.hasAttribute("aria-hidden")) { f.setAttribute("aria-hidden", "true"); attributsPoses.push(f); }
      corps.push({ el: f, i: i, clone: false, cache: {}, g: 0, p: 0, v: 0 });
    });
    for (var a = n; a < N; a++) {
      var clone = originaux[a % n].cloneNode(true);
      clone.classList.add("bq-anneau__corps--clone");
      clone.setAttribute("aria-hidden", "true");
      nettoyerClone(clone).forEach(function (im) { im.alt = ""; im.loading = "lazy"; });
      scene.appendChild(clone);
      crees.push(clone);
      corps.push({ el: clone, i: a % n, clone: true, cache: {}, g: 0, p: 0, v: 0 });
    }
    corps.forEach(function (c, a) { c.el.setAttribute("data-bq-anneau-rang", a); });

    // --- Héros : le visuel de devant, net et cliquable, visible seulement au repos ------------
    var peutVoir = o.voir !== "non";
    var heros = document.createElement("div");
    heros.className = "bq-anneau__heros";
    heros.setAttribute("role", "group");
    heros.setAttribute("aria-roledescription", "diapositive");
    var cible = document.createElement(peutVoir ? "button" : "div");
    cible.className = "bq-anneau__voir";
    if (peutVoir) cible.type = "button";
    heros.appendChild(cible);
    scene.appendChild(heros);
    crees.push(heros);

    var reflet = null;
    if (o.reflet && !sansAnim) {
      reflet = document.createElement("span");
      reflet.className = "bq-anneau__reflet";
      reflet.setAttribute("aria-hidden", "true");
      scene.appendChild(reflet);
      crees.push(reflet);
    }

    var annonce = document.createElement("p");
    annonce.className = "bq-anneau__annonce";
    annonce.setAttribute("aria-live", autoActif ? "off" : "polite");
    annonce.setAttribute("aria-atomic", "true");
    racine.appendChild(annonce);
    crees.push(annonce);

    // --- Commandes : lecture, repères 01..n, ligne de progression, flèches ---------------------
    var commandes = document.createElement("div");
    commandes.className = "bq-anneau__commandes";
    var btnLecture = null, reperes = [], ligneProg = null;
    if (o.auto > 0 && !sansAnim && !externe) {
      btnLecture = document.createElement("button");
      btnLecture.type = "button";
      btnLecture.className = "bq-anneau__lecture";
      btnLecture.setAttribute("aria-label", "Lecture automatique");
      btnLecture.setAttribute("aria-pressed", "true");
      btnLecture.innerHTML = ICONES.pause + ICONES.lecture;
      commandes.appendChild(btnLecture);
    }
    if (o.reperes) {
      var liste = document.createElement("ol");
      liste.className = "bq-anneau__reperes";
      for (var r = 0; r < n; r++) {
        var li = document.createElement("li");
        li.className = "bq-anneau__repere";
        var b = document.createElement("button");
        b.type = "button";
        b.className = "bq-anneau__repere-bouton";
        b.setAttribute("data-bq-anneau-vers", r);
        b.setAttribute("aria-label", deux(r) + " : " + nomDe(r));
        b.innerHTML = '<span class="bq-anneau__repere-texte"><span class="bq-anneau__repere-num">' + deux(r) + '</span><span class="bq-anneau__repere-nom"></span></span><span class="bq-anneau__repere-barre"><i></i></span>';
        b.querySelector(".bq-anneau__repere-nom").textContent = nomDe(r);
        li.appendChild(b);
        liste.appendChild(li);
        reperes.push({ li: li, bouton: b, plein: b.querySelector("i") });
      }
      commandes.appendChild(liste);
    }
    ligneProg = document.createElement("span");
    ligneProg.className = "bq-anneau__ligne";
    ligneProg.setAttribute("aria-hidden", "true");
    ligneProg.innerHTML = "<i></i>";
    commandes.appendChild(ligneProg);
    var fleches = document.createElement("div");
    fleches.className = "bq-anneau__fleches";
    fleches.innerHTML =
      '<button type="button" class="bq-anneau__fleche" data-bq-anneau-pas="-1" aria-label="Visuel précédent">' + ICONES.gauche + "</button>" +
      '<button type="button" class="bq-anneau__fleche" data-bq-anneau-pas="1" aria-label="Visuel suivant">' + ICONES.droite + "</button>";
    commandes.appendChild(fleches);
    racine.appendChild(commandes);
    crees.push(commandes);

    // --- Accessibilité de la région -------------------------------------------------------------
    var ariaPoses = [];
    function poserAria(el, nom, valeur) { if (!el.hasAttribute(nom)) { el.setAttribute(nom, valeur); ariaPoses.push([el, nom]); } }
    if (racine.tagName !== "SECTION") poserAria(racine, "role", "region");
    poserAria(racine, "aria-roledescription", "carrousel");
    if (!racine.hasAttribute("aria-labelledby")) poserAria(racine, "aria-label", "Carrousel de visuels");
    poserAria(scene, "tabindex", "0");
    poserAria(scene, "role", "group");
    poserAria(scene, "aria-label", "Visuels : flèches gauche et droite pour changer");

    // --- Mesures ----------------------------------------------------------------------------------
    function mesurer() {
      W = scene.clientWidth;
      H = scene.clientHeight;
      if (!W || !H) return;
      var nouveau = o.mode === "anneau" || o.mode === "ligne" ? o.mode : (W < o.bascule ? "ligne" : "anneau");
      fs = nouveau === "anneau" ? o.grossi : 1;
      hM = nouveau === "anneau" ? Math.max(200, Math.round((H - o.sol - 18) / fs)) : Math.max(200, Math.round(H - 24 - 18));
      scene.style.setProperty("--bq-anneau-h", hM + "px");
      wM = corps[0].el.offsetWidth || hM * 0.5625;
      unite = nouveau === "anneau" ? Math.max(120, 0.3 * W) : Math.max(90, W * o.ligne.sx * 1.6);
      var hx = nouveau === "anneau" ? 0.5 * W : o.ligne.ax * W, hy = nouveau === "anneau" ? o.sol : o.ligne.ay;
      heros.style.transform = "translate3d(" + hx.toFixed(2) + "px," + (-hy).toFixed(2) + "px,0) translateX(-50%) scale(" + fs.toFixed(4) + ")";
      if (nouveau !== mode) {
        var ancien = mode;
        mode = nouveau;
        racine.classList.toggle("bq-anneau--anneau", mode === "anneau");
        racine.classList.toggle("bq-anneau--ligne", mode === "ligne");
        if (mode === "ligne") {
          var depart = cur - target; // l'entrée (ou un mouvement en cours) se poursuit dans l'autre disposition
          corps.forEach(function (c, a) {
            var but = rang(a);
            c.g = but; c.p = but >= 0 ? but - depart : but; c.v = 0;
          });
        } else if (ancien) { cur = target; vel = 0; }
      }
      corps.forEach(function (c) { appliquerPied(c); });
      appliquerPied({ el: heros, i: index });
    }

    // --- Placement -----------------------------------------------------------------------------------
    function poser(c, x, bas, ech, op, flou, z) {
      var demi = wM * ech / 2;
      if (x + demi < -4 || x - demi > W + 4) op = 0;
      var k = c.cache, s = c.el.style;
      op = Math.round(op * 1000) / 1000;
      if (op < 0.01) {
        if (k.vis !== 0) { s.visibility = "hidden"; k.vis = 0; }
        return;
      }
      if (k.vis !== 1) { s.visibility = "visible"; k.vis = 1; }
      var tr = "translate3d(" + x.toFixed(2) + "px," + (-bas).toFixed(2) + "px,0) translateX(-50%) scale(" + ech.toFixed(4) + ")";
      if (k.tr !== tr) { s.transform = tr; k.tr = tr; }
      if (k.op !== op) { s.opacity = op; k.op = op; }
      var pe = op < 0.5 ? "none" : "auto";
      if (k.pe !== pe) { s.pointerEvents = pe; k.pe = pe; }
      var f = Math.round(flou * 10) / 10;
      if (f < 0.05) f = 0;
      if (k.f !== f) { s.filter = f ? "blur(" + f + "px)" : ""; k.f = f; }
      if (k.z !== z) { s.zIndex = z; k.z = z; }
    }

    function dessinerAnneau(repos) {
      var cx = 0.5 * W, R = o.rayon * W, P = o.perspective * W, sol = H - o.sol, hor = o.horizon * H, pas = TAU / N;
      for (var a = 0; a < N; a++) {
        var phi = mod((a - cur) * pas, TAU);
        if (phi > Math.PI) phi -= TAU;
        var cos = Math.cos(phi), z = R * (1 - cos), persp = P / (P + z), sl = Math.abs(phi) / pas;
        var ech = persp * (1 + (fs - 1) * borne(1 - sl, 0, 1));
        var x = cx + R * Math.sin(phi) * persp;
        var bas = H - (hor + (sol - hor) * persp);
        var flou = (sl <= 1 ? 1.8 * sl : Math.min(1.8 + (sl - 1) * 2, 6.5)) * o.flou;
        var op = borne((cos + 0.55) / 0.3, 0, 1);
        if (repos && sl < 0.02) op = 0; // le héros, identique, prend la place : l'échange ne se voit pas
        poser(corps[a], x, bas, ech, op, flou, Math.round(ech * 1000));
      }
    }

    // Rang d'un corps sur la ligne : 0 devant, k derrière, -1 juste sorti (invisible, côté caméra).
    function rang(a) { var g = mod(a - target, N); return g >= N - 1 ? g - N : g; }
    function dessinerLigne(repos) {
      var l = o.ligne;
      for (var a = 0; a < N; a++) {
        var c = corps[a], p = c.p, x, bas, ech, op, flou, z;
        if (p < 0) {
          var e = -p;
          x = W * (l.ax - l.ex * e); bas = l.ay - 22 * e; ech = 1 + 0.14 * e;
          op = Math.max(0, 1 - 1.05 * e); flou = 4 * Math.min(e, 1) * o.flou; z = 1001;
        } else {
          x = W * (l.ax + l.sx * p); bas = l.ay + l.sy * p; ech = Math.pow(l.sr, p);
          op = p <= 3 ? 1 - 0.13 * p : Math.max(0, 0.61 * (4 - p));
          flou = Math.min(0.9 * p, 3.2) * o.flou; z = 1000 - Math.round(10 * p);
        }
        if (repos && Math.abs(p) < 0.02) op = 0;
        poser(c, x, bas, ech, op, flou, z);
      }
    }
    function dessiner(repos) {
      if (!W || !H) return;
      repos = !!repos && herosPret;
      if (mode === "anneau") dessinerAnneau(repos); else dessinerLigne(repos);
      if (repos !== auRepos) { auRepos = repos; racine.classList.toggle("bq-anneau--repos", repos); }
    }

    // --- Physique ---------------------------------------------------------------------------------------
    function pasAnneau(dt) {
      if (sansAnim) { cur = target; vel = 0; }
      else {
        var h = dt / 3;
        for (var s = 0; s < 3; s++) { var acc = -K * (cur - target) - C * vel; vel += acc * h; cur += vel * h; }
      }
      if (!glisse && Math.abs(cur - target) <= 0.0005 && Math.abs(vel) <= 0.0005) {
        target = cur = mod(Math.round(target), N); vel = 0;
        return false;
      }
      return true;
    }
    function pasLigne(dt) {
      var actif = false, h = dt / 3;
      for (var a = 0; a < N; a++) {
        var c = corps[a], but = rang(a), vise = but, tau;
        if (but - c.g > N / 2) {
          // de l'avant vers l'arrière : le corps finit d'abord de sortir vers la caméra, puis réapparaît au fond
          if (!sansAnim && c.p > -0.95 && c.p < 1) vise = -1.05;
          else { c.g += N; c.p += N; }
        } else if (c.g - but > N / 2) { c.g -= N; c.p -= N; }
        if (sansAnim) { c.g = c.p = but; c.v = 0; continue; }
        tau = glisse ? 0.016 : (vise < 0 || c.p < -0.02) ? 0.1 : 0.03 + 0.04 * Math.min(vise, 4);
        c.g += (vise - c.g) * (1 - Math.exp(-dt / tau));
        for (var s = 0; s < 3; s++) { var acc = -K * (c.p - c.g) - C * c.v; c.v += acc * h; c.p += c.v * h; }
        if (vise !== but || Math.abs(c.p - but) > 0.0005 || Math.abs(c.v) > 0.0005) actif = true;
        else { c.p = c.g = but; c.v = 0; }
      }
      if (!actif && !glisse) {
        var t = mod(Math.round(target), N);
        if (t !== target) { target = t; corps.forEach(function (c, a) { c.g = c.p = rang(a); }); }
      }
      return actif || glisse;
    }

    // --- Boucle : ne tourne que visible, onglet actif, et s'il reste du mouvement ou une lecture ------
    function peutAvancer() {
      return autoActif && visible && !document.hidden && !glisse && !survolPause && !focusClavier && !flipOuvert && n > 1;
    }
    function image(t) {
      raf = 0;
      if (detruit) return;
      var ecart = dernier ? t - dernier : 16;
      dernier = t;
      var dt = Math.min(0.034, ecart / 1000);
      var bouge = mode === "anneau" ? pasAnneau(dt) : pasLigne(dt);
      dessiner(!bouge);
      var lit = peutAvancer();
      if (lit) {
        ecoule += Math.min(250, ecart);
        if (ecoule >= o.auto) { ecoule = 0; allerA(Math.round(target) + 1); return; }
        if (reperes[index]) reperes[index].plein.style.transform = "scaleX(" + (ecoule / o.auto).toFixed(4) + ")";
      }
      if ((bouge || lit) && visible && !document.hidden) raf = requestAnimationFrame(image);
      else dernier = 0;
    }
    function relancer() {
      if (detruit || raf || !visible || document.hidden || !W) return;
      dernier = 0;
      raf = requestAnimationFrame(image);
    }

    // --- Héros, repères, annonce ----------------------------------------------------------------------------
    function majHeros() {
      var jeton = ++jetonHeros;
      herosPret = false;
      dessiner(false);
      var media = mediaDe(originaux[index]);
      cible.textContent = "";
      heros.setAttribute("aria-label", (index + 1) + " sur " + n + " : " + nomDe(index));
      if (peutVoir) cible.setAttribute("aria-label", "Agrandir : " + nomDe(index));
      heros.classList.toggle("bq-anneau__heros--echec", originaux[index].classList.contains("bq-anneau__corps--echec"));
      appliquerPied({ el: heros, i: index });
      heros.style.setProperty("--bq-anneau-point", originaux[index].style.getPropertyValue("--bq-anneau-point") || "50% 50%");
      if (!media) { herosPret = true; return; }
      var copie = media.cloneNode(true);
      var ims = nettoyerClone(copie);
      ims.forEach(function (im) { im.loading = "eager"; });
      cible.appendChild(copie);
      var im = ims[0];
      var fin = function () { if (jeton !== jetonHeros || detruit) return; herosPret = true; if (raf) return; dessiner(estAuRepos()); relancer(); };
      if (im && im.decode) im.decode().then(fin, fin); else fin();
    }
    function estAuRepos() {
      if (glisse) return false;
      if (mode === "anneau") return Math.abs(cur - target) <= 0.0005 && Math.abs(vel) <= 0.0005;
      return corps.every(function (c, a) { return Math.abs(c.p - rang(a)) <= 0.0005; });
    }
    function majReperes() {
      reperes.forEach(function (rp, i) {
        rp.li.classList.toggle("bq-anneau__repere--courant", i === index);
        rp.li.classList.toggle("bq-anneau__repere--passe", i < index);
        rp.plein.style.transform = "";
        if (i === index) rp.bouton.setAttribute("aria-current", "true"); else rp.bouton.removeAttribute("aria-current");
      });
      ligneProg.firstChild.style.transform = "scaleX(" + ((index + 1) / n).toFixed(4) + ")";
      racine.classList.toggle("bq-anneau--lecture", autoActif);
      if (btnLecture) btnLecture.setAttribute("aria-pressed", String(autoActif));
      annonce.setAttribute("aria-live", autoActif ? "off" : "polite");
    }
    function changement(silencieux) {
      ecoule = 0;
      majHeros();
      majReperes();
      if (!silencieux) annonce.textContent = "Visuel " + (index + 1) + " sur " + n + " : " + nomDe(index);
      if (reflet && !silencieux) { reflet.classList.remove("bq-anneau__reflet--joue"); void reflet.offsetWidth; reflet.classList.add("bq-anneau__reflet--joue"); }
      if (!silencieux) racine.dispatchEvent(new CustomEvent("bq:anneau:change", { bubbles: true, detail: { index: index, nom: nomDe(index), total: n } }));
    }

    // --- Navigation ---------------------------------------------------------------------------------------------
    function allerA(T) {
      target = T;
      var i = mod(Math.round(T), n);
      dessiner(false);
      if (i !== index) { index = i; changement(); } else ecoule = 0;
      relancer();
    }
    function suivant() { allerA(Math.round(target) + 1); }
    function precedent() { allerA(Math.round(target) - 1); }
    function aller(i) {
      i = mod(Math.round(i) || 0, n);
      var d = mod(i - index, n);
      if (d > n / 2) d -= n;
      allerA(Math.round(target) + d);
    }
    function arreterLecture() { if (!autoActif) return; autoActif = false; majReperes(); }
    function lecture() { if (!(o.auto > 0) || sansAnim || externe) return; autoActif = true; ecoule = 0; majReperes(); relancer(); }
    function progres(p) {
      p = borne(+p || 0, 0, 1);
      target = p * (n - 1);
      var i = mod(Math.round(target), n);
      dessiner(false);
      if (i !== index) { index = i; changement(); }
      relancer();
    }

    function voir() {
      if (!peutVoir) return;
      var im = cible.querySelector("img");
      if (!im) return;
      var ev = new CustomEvent("bq:anneau:voir", { bubbles: true, cancelable: true, detail: { index: index, nom: nomDe(index), image: im } });
      if (!racine.dispatchEvent(ev) || !BQ.flip || !BQ.flip.ouvrir) return;
      arreterLecture();
      var f = originaux[index];
      BQ.flip.ouvrir(im, {
        dans: o.voir === "plein" ? null : racine,
        titre: f.getAttribute("data-bq-flip-titre") || nomDe(index),
        surtitre: f.getAttribute("data-bq-flip-surtitre") || deux(index) + " / " + deux(n - 1),
        pins: f.getAttribute("data-bq-flip-pins"),
        src: f.getAttribute("data-bq-flip-src")
      });
    }

    // --- Glisser, élan, clic ----------------------------------------------------------------------------------------
    var ptr = null;
    function pointeurBas(e) {
      if (flipOuvert || (e.pointerType === "mouse" && e.button !== 0) || e.isPrimary === false) return;
      ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, t0: target, base: Math.round(target), pts: [], rejete: false };
    }
    function pointeurBouge(e) {
      if (!ptr || e.pointerId !== ptr.id || ptr.rejete) return;
      var dx = e.clientX - ptr.x, dy = e.clientY - ptr.y;
      if (!glisse) {
        if (Math.abs(dx) > 8 && Math.abs(dx) > 1.2 * Math.abs(dy)) {
          glisse = true;
          racine.classList.add("bq-anneau--glisse");
          try { scene.setPointerCapture(ptr.id); } catch (err) {}
          dessiner(false);
        } else if (Math.abs(dy) > 10) { ptr.rejete = true; return; } // on laisse le scroll vertical
        else return;
      }
      var t = ptr.t0 - dx / unite;
      if (mode === "ligne") t = borne(t, ptr.base - 1, ptr.base + 1); // un geste = un pas
      target = t;
      ptr.pts.push({ x: e.clientX, t: e.timeStamp });
      if (ptr.pts.length > 6) ptr.pts.shift();
      relancer();
    }
    function pointeurHaut(e) {
      if (!ptr || e.pointerId !== ptr.id) return;
      var p = ptr;
      ptr = null;
      if (!glisse) return;
      glisse = false;
      racine.classList.remove("bq-anneau--glisse");
      try { scene.releasePointerCapture(p.id); } catch (err) {}
      bloqueClic = performance.now() + 60;
      var dx = e.clientX - p.x, vx = 0;
      if (p.pts.length > 1) {
        var a = p.pts[0], z = p.pts[p.pts.length - 1];
        if (z.t > a.t) vx = (z.x - a.x) / (z.t - a.t); // px par ms
      }
      var but;
      if (e.type === "pointercancel") but = p.base;
      else if (mode === "ligne") but = p.base + ((Math.abs(dx) > 30 || Math.abs(vx) > 0.3) ? (dx < 0 ? 1 : -1) : 0);
      else {
        but = Math.round(target - vx * 160 / unite);
        if (Math.abs(vx) > 0.3 && but === p.base) but += vx < 0 ? 1 : -1;
        but = borne(but, p.base - 2, p.base + 2);
      }
      allerA(but);
    }
    function surClic(e) {
      if (performance.now() < bloqueClic) { e.preventDefault(); return; }
      if (e.target.closest(".bq-anneau__voir")) { voir(); return; }
      var el = e.target.closest(".bq-anneau__corps");
      if (!el || !scene.contains(el)) return;
      var a = parseInt(el.getAttribute("data-bq-anneau-rang"), 10);
      if (isNaN(a)) return;
      var base = Math.round(target), d = mod(a - base, N);
      if (d > N / 2) d -= N;
      if (d === 0) voir(); else allerA(base + d);
    }
    ecoute(scene, "pointerdown", pointeurBas);
    ecoute(scene, "pointermove", pointeurBouge);
    ecoute(scene, "pointerup", pointeurHaut);
    ecoute(scene, "pointercancel", pointeurHaut);
    ecoute(scene, "click", surClic);
    ecoute(scene, "dragstart", function (e) { e.preventDefault(); });

    // Pavé tactile horizontal : on accumule, un pas au-delà de 45, puis verrou de 520 ms.
    var cumul = 0, verrou = 0, dernierRoue = 0;
    ecoute(scene, "wheel", function (e) {
      if (flipOuvert || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      var t = performance.now();
      if (t < verrou) return;
      if (t - dernierRoue > 220) cumul = 0;
      dernierRoue = t;
      cumul += e.deltaX;
      if (Math.abs(cumul) > 45) { if (cumul > 0) suivant(); else precedent(); cumul = 0; verrou = t + 520; }
    }, { passive: false });

    ecoute(racine, "keydown", function (e) {
      if (flipOuvert || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (e.target.closest && e.target.closest("input, textarea, select, [contenteditable], .bq-flip")) return;
      e.preventDefault();
      if (e.key === "ArrowRight") suivant(); else precedent();
    });
    ecoute(commandes, "click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      if (b === btnLecture) { if (autoActif) arreterLecture(); else lecture(); return; }
      if (b.hasAttribute("data-bq-anneau-pas")) { if (b.getAttribute("data-bq-anneau-pas") === "1") suivant(); else precedent(); return; }
      if (b.hasAttribute("data-bq-anneau-vers")) aller(parseInt(b.getAttribute("data-bq-anneau-vers"), 10));
    });
    // Un utilisateur au clavier dans la pièce : la lecture attend qu'il en sorte.
    ecoute(racine, "focusin", function (e) {
      var v = false;
      try { v = e.target.matches(":focus-visible"); } catch (err) { v = true; }
      focusClavier = v;
    });
    ecoute(racine, "focusout", function (e) { if (!racine.contains(e.relatedTarget)) { focusClavier = false; relancer(); } });
    ecoute(racine, "bq:flip:ouvre", function () { flipOuvert = true; arreterLecture(); });
    ecoute(document, "bq:flip:ferme", function () { if (flipOuvert) { flipOuvert = false; relancer(); } });

    if (o.pauseSur) {
      var zones = [];
      try { zones = Array.prototype.slice.call(document.querySelectorAll(o.pauseSur)); } catch (err) {}
      zones.forEach(function (z) {
        ecoute(z, "pointerenter", function () { survolPause = true; });
        ecoute(z, "pointerleave", function () { survolPause = false; relancer(); });
        ecoute(z, "click", arreterLecture);
      });
    }

    // --- Curseur « Glisser / Voir » (souris fine uniquement) ---------------------------------------------------------
    var curseur = null, rafCurseur = 0, cx = 0, cy = 0, tx = 0, ty = 0, curseurVu = false;
    if (o.curseur && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      curseur = document.createElement("div");
      curseur.className = "bq-anneau__curseur";
      curseur.setAttribute("aria-hidden", "true");
      curseur.innerHTML = '<span class="bq-anneau__curseur-rond"><span class="bq-anneau__curseur-texte"></span></span>';
      scene.appendChild(curseur);
      crees.push(curseur);
      racine.classList.add("bq-anneau--curseur");
      var texteCurseur = curseur.querySelector(".bq-anneau__curseur-texte");
      var etatCurseur = "";
      var poserEtat = function (etat) {
        if (etat === etatCurseur) return;
        etatCurseur = etat;
        curseur.setAttribute("data-etat", etat);
        texteCurseur.textContent = etat === "voir" ? o.texteVoir : o.texteGlisser;
      };
      var imageCurseur = function () {
        rafCurseur = 0;
        var k = sansAnim ? 1 : 0.18;
        cx += (tx - cx) * k; cy += (ty - cy) * k;
        curseur.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)";
        if (curseurVu && (Math.abs(tx - cx) > 0.1 || Math.abs(ty - cy) > 0.1)) rafCurseur = requestAnimationFrame(imageCurseur);
      };
      ecoute(scene, "pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        var rect = scene.getBoundingClientRect();
        tx = e.clientX - rect.left; ty = e.clientY - rect.top;
        if (!curseurVu) { curseurVu = true; cx = tx; cy = ty; curseur.classList.add("bq-anneau__curseur--vu"); }
        var etat = "glisser";
        if (glisse) etat = "glisse";
        else if (e.target.closest(".bq-anneau__voir")) etat = peutVoir && BQ.flip ? "voir" : "glisser";
        else if (e.target.closest(".bq-anneau__corps")) etat = "point";
        poserEtat(etat);
        if (!rafCurseur) rafCurseur = requestAnimationFrame(imageCurseur);
      });
      ecoute(scene, "pointerleave", function () { curseurVu = false; curseur.classList.remove("bq-anneau__curseur--vu"); });
      var finGlisse = function () { if (etatCurseur === "glisse") poserEtat("glisser"); };
      ecoute(scene, "pointerup", finGlisse);
      ecoute(scene, "pointercancel", finGlisse);
      poserEtat("glisser");
    }

    // --- Photos : chargement, échec, clones à jour, pieds ------------------------------------------------------------
    var pieds = [];
    function mesurerPied(i) {
      pieds[i] = 0;
      if (!o.pieds || racine.classList.contains("bq-anneau--cadres")) return;
      var im = imgDe(originaux[i]);
      if (!im || !im.naturalWidth) return;
      try {
        toile = toile || document.createElement("canvas");
        var w = 48, h = Math.max(8, Math.min(240, Math.round(48 * im.naturalHeight / im.naturalWidth)));
        toile.width = w; toile.height = h;
        var ctx = toile.getContext("2d", { willReadFrequently: true });
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(im, 0, 0, w, h);
        var d = ctx.getImageData(0, 0, w, h).data, bas = -1;
        for (var y = h - 1; y >= 0 && bas < 0; y--) {
          for (var x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { bas = y; break; }
        }
        if (bas >= 0) pieds[i] = { vide: borne((h - 1 - bas) / h, 0, 0.4), ratio: im.naturalWidth / im.naturalHeight };
      } catch (err) { pieds[i] = 0; } // image d'une autre origine sans CORS, ou file:// : pas de décalage
    }
    function appliquerPied(c) {
      var p = pieds[c.i];
      if (!p || !p.vide || !hM) { c.el.style.removeProperty("--bq-anneau-pied"); return; }
      // part de la hauteur de la boîte : l'image en « contain » peut être moins haute que sa boîte
      var part = p.vide * Math.min(1, (wM / hM) / p.ratio);
      c.el.style.setProperty("--bq-anneau-pied", part.toFixed(4));
    }
    function surImage(i, ok) {
      corps.forEach(function (c) {
        if (c.i !== i) return;
        c.el.classList.toggle("bq-anneau__corps--charge", true);
        c.el.classList.toggle("bq-anneau__corps--echec", !ok);
        if (c.clone) {
          // le clone reprend exactement le média de l'original (utile quand les photos sont remplacées)
          var vieux = mediaDe(c.el), neuf = mediaDe(originaux[i]);
          if (vieux && neuf) {
            var copie = neuf.cloneNode(true);
            nettoyerClone(copie).forEach(function (im) { im.alt = ""; });
            vieux.parentNode.replaceChild(copie, vieux);
          }
        }
      });
      if (ok) mesurerPied(i); else pieds[i] = 0;
      corps.forEach(function (c) { if (c.i === i) appliquerPied(c); });
      if (i === index) majHeros();
    }
    originaux.forEach(function (f, i) {
      var im = imgDe(f);
      if (!im) return;
      ecoute(im, "load", function () { surImage(i, true); });
      ecoute(im, "error", function () { surImage(i, false); });
      if (im.complete && im.getAttribute("src")) surImage(i, im.naturalWidth > 0);
    });
    function rafraichir() {
      originaux.forEach(function (f, i) { var im = imgDe(f); if (im && im.complete) surImage(i, im.naturalWidth > 0); });
      corps.forEach(function (c) { c.cache = {}; });
      mesurer();
      dessiner(estAuRepos());
      relancer();
    }
    ecoute(document, "bq:photos", function () { setTimeout(function () { if (!detruit) rafraichir(); }, 60); });

    // --- Observateurs -----------------------------------------------------------------------------------------------------
    var ro = null, io = null;
    if ("ResizeObserver" in window) {
      ro = new ResizeObserver(function () { mesurer(); dessiner(estAuRepos()); relancer(); });
      ro.observe(scene);
    } else ecoute(window, "resize", function () { mesurer(); dessiner(estAuRepos()); relancer(); });
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(function (es) {
        visible = es[es.length - 1].isIntersecting;
        if (visible) relancer();
      }, { threshold: 0.05 });
      io.observe(racine);
    }
    ecoute(document, "visibilitychange", function () { if (!document.hidden) relancer(); });

    // --- Départ --------------------------------------------------------------------------------------------------------------
    racine.classList.add("bq-anneau--pret");
    mesurer();
    changement(true);
    dessiner(false);
    relancer();

    var api = {
      suivant: suivant,
      precedent: precedent,
      aller: aller,
      lecture: lecture,
      pause: arreterLecture,
      progres: progres,
      rafraichir: rafraichir,
      index: function () { return index; },
      destroy: function () {
        if (detruit) return;
        detruit = true;
        cancelAnimationFrame(raf);
        cancelAnimationFrame(rafCurseur);
        if (ro) ro.disconnect();
        if (io) io.disconnect();
        defaire.forEach(function (f) { f(); });
        if (flipOuvert && BQ.flip && BQ.flip.fermer) { try { BQ.flip.fermer(); } catch (err) {} }
        crees.forEach(function (el) { el.remove(); });
        originaux.forEach(function (f) {
          ["transform", "opacity", "visibility", "pointerEvents", "filter", "zIndex"].forEach(function (p) { f.style[p] = ""; });
          f.style.removeProperty("--bq-anneau-pied");
          f.style.removeProperty("--bq-anneau-point");
          f.removeAttribute("data-bq-anneau-rang");
          f.classList.remove("bq-anneau__corps--charge", "bq-anneau__corps--echec");
        });
        attributsPoses.forEach(function (f) { f.removeAttribute("aria-hidden"); });
        ariaPoses.forEach(function (p) { p[0].removeAttribute(p[1]); });
        scene.style.removeProperty("--bq-anneau-h");
        ["pret", "anneau", "ligne", "repos", "glisse", "lecture", "curseur"].forEach(function (c) { racine.classList.remove("bq-anneau--" + c); });
        if (racine.bqPilote === pilote) delete racine.bqPilote;
        if (instances) instances.delete(racine);
      }
    };
    var pilote = { progres: progres };
    racine.bqPilote = pilote;
    return api;
  }

  function init(racine, options) {
    racine = racine || document;
    var els = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-anneau]"));
    if (racine.matches && racine.matches("[data-bq-anneau]")) els.unshift(racine);
    var liste = [];
    els.forEach(function (el) {
      var inst = instances && instances.get(el);
      if (!inst) {
        inst = creer(el, options);
        if (inst && instances) instances.set(el, inst);
      }
      if (inst) liste.push(inst);
    });
    function tous(nom) { return function (x) { liste.forEach(function (i) { i[nom](x); }); }; }
    return {
      instances: liste,
      suivant: tous("suivant"),
      precedent: tous("precedent"),
      aller: tous("aller"),
      lecture: tous("lecture"),
      pause: tous("pause"),
      progres: tous("progres"),
      rafraichir: tous("rafraichir"),
      index: function () { return liste.length ? liste[0].index() : -1; },
      destroy: tous("destroy")
    };
  }

  BQ.anneau = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
