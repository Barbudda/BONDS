/* Points chauds : points posés sur une vraie photo. Les positions sont en % de l'IMAGE (pas du
   cadre) : le script recalcule la position réelle à partir du recadrage (object-fit +
   object-position, donc data-bq-point), au chargement, au redimensionnement et à « bq:photos ».
   Un seul point ouvert à la fois (survol, focus clavier ou clic), clavier complet, liaison
   facultative avec une liste, apparition décalée pilotable.
   API : BQ.points.init(racine?, { pilote, duree, decalage, seuil, lien }) -> { destroy, progres(p) }
   Évènement : « bq:points:actif » sur la racine, detail { index, point, ligne, epingle }. */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var MOTS = { left: 0, top: 0, center: 0.5, right: 1, bottom: 1 };

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function sortie(t) { return 1 - Math.pow(1 - t, 3); }
  function nombre(v, repli) { var n = parseFloat(v); return isNaN(n) ? repli : n; }
  function reduit() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }

  function lireXY(el) {
    var v = String(el.getAttribute("data-bq-points-xy") || "50 50").split(/[\s,]+/);
    return [clamp(nombre(v[0], 50) / 100), clamp(nombre(v[1], 50) / 100)];
  }
  // Un axe d'object-position calculé : « 30% », « 12px » ou un mot-clé.
  function decalage(val, libre) {
    if (!val) return libre * 0.5;
    if (/%$/.test(val)) return (libre * parseFloat(val)) / 100;
    if (/px$/.test(val)) return parseFloat(val);
    return libre * (MOTS[val] != null ? MOTS[val] : 0.5);
  }

  function monter(racine, options) {
    var img = racine.querySelector(".bq-points__photo") || racine.querySelector(":scope > img, :scope > picture > img");
    var points = Array.prototype.slice.call(racine.querySelectorAll(".bq-points__point"));
    if (!img || !points.length) return null;

    var externe = options.pilote === "externe" || racine.getAttribute("data-bq-pilote") === "externe";
    var duree = nombre(racine.getAttribute("data-bq-points-duree"), options.duree != null ? options.duree : 900);
    var dec = nombre(racine.getAttribute("data-bq-points-decalage"), options.decalage != null ? options.decalage : 0.5);
    var lienSel = racine.getAttribute("data-bq-points-lien") || options.lien;
    var point = img.getAttribute("data-bq-point") || racine.getAttribute("data-bq-point");
    if (point) racine.style.setProperty("--bq-points-cadrage", point);

    racine.classList.add("bq-points--pret");
    var items = points.map(function (el, i) {
      if (el.tagName !== "BUTTON" && !el.hasAttribute("tabindex")) el.setAttribute("tabindex", "0");
      if (el.tagName !== "BUTTON") el.setAttribute("role", "button");
      el.setAttribute("aria-expanded", "false");
      return { el: el, i: i, xy: lireXY(el), nom: el.getAttribute("data-bq-points-nom") };
    });

    /* ---- Liste liée ---- */
    var lignes = [];
    var liste = lienSel ? document.querySelector(lienSel) : null;
    if (liste) {
      var cands = liste.querySelectorAll("[data-bq-points-ligne]");
      if (!cands.length) cands = liste.children;
      var parNom = {};
      Array.prototype.forEach.call(cands, function (l) { var n = l.getAttribute("data-bq-points-ligne"); if (n) parNom[n] = l; });
      items.forEach(function (it) { it.ligne = (it.nom && parNom[it.nom]) || cands[it.i] || null; });
      lignes = items.filter(function (it) { return it.ligne; });
    }

    /* ---- Placement selon le recadrage ---- */
    function placer() {
      var cw = img.clientWidth, ch = img.clientHeight;
      if (!cw || !ch) return;
      var nw = img.naturalWidth || nombre(img.getAttribute("width"), cw);
      var nh = img.naturalHeight || nombre(img.getAttribute("height"), ch);
      var cs = getComputedStyle(img);
      var fit = cs.objectFit;
      var e = fit === "contain" ? Math.min(cw / nw, ch / nh) : fit === "none" ? 1 : Math.max(cw / nw, ch / nh);
      var dw = fit === "fill" ? cw : nw * e, dh = fit === "fill" ? ch : nh * e;
      var pos = String(cs.objectPosition || "50% 50%").split(/\s+/);
      var ox = decalage(pos[0], cw - dw), oy = decalage(pos[1] || "50%", ch - dh);
      var bx = img.offsetLeft, by = img.offsetTop;
      // Écritures seulement, après toutes les lectures.
      items.forEach(function (it) {
        var x = ox + it.xy[0] * dw, y = oy + it.xy[1] * dh;
        var hors = x < 0 || y < 0 || x > cw || y > ch;
        it.el.style.left = (bx + x).toFixed(1) + "px";
        it.el.style.top = (by + y).toFixed(1) + "px";
        it.el.classList.toggle("bq-points__point--hors", hors);
        it.el.classList.toggle("bq-points__point--gauche", x > cw * 0.58);
        it.el.classList.toggle("bq-points__point--haut", y > ch * 0.8);
      });
    }
    var rafPlacer = 0;
    function placerBientot() { cancelAnimationFrame(rafPlacer); rafPlacer = requestAnimationFrame(placer); }

    function charge() { racine.classList.add("bq-points--charge"); racine.classList.remove("bq-points--echec"); placerBientot(); }
    function echec() { racine.classList.add("bq-points--echec", "bq-points--charge"); }
    img.addEventListener("load", charge);
    img.addEventListener("error", echec);
    if (img.complete && img.naturalWidth) charge();
    else if (img.complete && img.getAttribute("src")) echec();
    placer();

    var ro = "ResizeObserver" in window ? new ResizeObserver(placerBientot) : null;
    if (ro) ro.observe(img);
    window.addEventListener("resize", placerBientot);
    document.addEventListener("bq:photos", placerBientot);

    /* ---- Un seul ouvert : survol > focus clavier > épinglé (clic) ---- */
    var etat = { survole: -1, focus: -1, epingle: -1, actif: -1 };
    function appliquer() {
      var a = etat.survole >= 0 ? etat.survole : etat.focus >= 0 ? etat.focus : etat.epingle;
      if (a === etat.actif) return;
      etat.actif = a;
      items.forEach(function (it) {
        var on = it.i === a;
        it.el.classList.toggle("bq-points__point--on", on);
        it.el.setAttribute("aria-expanded", on ? "true" : "false");
        if (it.ligne) it.ligne.classList.toggle("bq-points-ligne--on", on);
      });
      var it = items[a];
      racine.dispatchEvent(new CustomEvent("bq:points:actif", {
        bubbles: true,
        detail: { index: a, point: it ? it.el : null, ligne: it ? it.ligne || null : null, epingle: a >= 0 && a === etat.epingle }
      }));
    }

    var ecouteurs = [];
    function sur(el, type, fn) { el.addEventListener(type, fn); ecouteurs.push([el, type, fn]); }

    items.forEach(function (it) {
      sur(it.el, "pointerenter", function (e) { if (e.pointerType === "mouse") { etat.survole = it.i; appliquer(); } });
      sur(it.el, "pointerleave", function (e) { if (e.pointerType === "mouse") { etat.survole = -1; appliquer(); } });
      sur(it.el, "focus", function () {
        var clavier = true;
        try { clavier = it.el.matches(":focus-visible"); } catch (err) {}
        if (clavier) { etat.focus = it.i; appliquer(); }
      });
      sur(it.el, "blur", function () { if (etat.focus === it.i) { etat.focus = -1; appliquer(); } });
      sur(it.el, "click", function () {
        if (etat.epingle === it.i) { etat.epingle = -1; etat.survole = -1; etat.focus = -1; }
        else {
          etat.epingle = it.i;
          if (it.ligne) it.ligne.scrollIntoView({ block: "nearest", behavior: reduit() ? "auto" : "smooth" });
        }
        appliquer();
      });
      sur(it.el, "keydown", function (e) {
        var k = e.key, cible = -1;
        if (k === "Escape") { etat.epingle = etat.focus = etat.survole = -1; appliquer(); return; }
        if (it.el.tagName !== "BUTTON" && (k === "Enter" || k === " ")) { e.preventDefault(); it.el.click(); return; }
        if (k === "ArrowRight" || k === "ArrowDown") cible = (it.i + 1) % items.length;
        else if (k === "ArrowLeft" || k === "ArrowUp") cible = (it.i - 1 + items.length) % items.length;
        else if (k === "Home") cible = 0;
        else if (k === "End") cible = items.length - 1;
        if (cible < 0) return;
        e.preventDefault();
        // On saute les points hors cadre (recadrés).
        for (var n = 0; n < items.length && items[cible].el.classList.contains("bq-points__point--hors"); n++) {
          cible = k === "ArrowLeft" || k === "ArrowUp" || k === "End" ? (cible - 1 + items.length) % items.length : (cible + 1) % items.length;
        }
        items[cible].el.focus();
        etat.focus = cible; appliquer();
      });
      if (it.ligne) {
        sur(it.ligne, "pointerenter", function () { etat.survole = it.i; appliquer(); });
        sur(it.ligne, "pointerleave", function () { etat.survole = -1; appliquer(); });
        sur(it.ligne, "focusin", function () { etat.focus = it.i; appliquer(); });
        sur(it.ligne, "focusout", function () { if (etat.focus === it.i) { etat.focus = -1; appliquer(); } });
      }
    });

    /* ---- Apparition décalée : progres(p), p de 0 à 1 ---- */
    var n = items.length;
    var largeur = 1 / (1 + (n - 1) * dec), pas = largeur * dec;
    function progres(p) {
      if (reduit()) p = 1;
      p = clamp(+p || 0);
      items.forEach(function (it) {
        var k = sortie(clamp((p - it.i * pas) / largeur));
        it.el.style.setProperty("--bq-points-k", k.toFixed(4));
        it.el.style.visibility = k <= 0.001 ? "hidden" : "";
      });
    }

    var io = null, raf = 0;
    function jouer() {
      var debut = 0;
      function image(t) {
        if (!debut) debut = t;
        var p = (t - debut) / duree;
        progres(p);
        raf = p < 1 ? requestAnimationFrame(image) : 0;
      }
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(image);
    }
    if (reduit()) progres(1);
    else if (externe) progres(0);
    else if ("IntersectionObserver" in window) {
      progres(0);
      io = new IntersectionObserver(function (entrees) {
        if (!entrees.some(function (e) { return e.isIntersecting; })) return;
        io.disconnect(); io = null;
        jouer();
      }, { threshold: options.seuil != null ? options.seuil : 0.35 });
      io.observe(racine);
    } else progres(1);

    var pilote = { progres: progres };
    racine.bqPilote = pilote;

    var inst = {
      progres: progres,
      placer: placer,
      ouvrir: function (i) { etat.epingle = i == null ? -1 : i; appliquer(); },
      destroy: function () {
        cancelAnimationFrame(raf); cancelAnimationFrame(rafPlacer);
        if (io) io.disconnect();
        if (ro) ro.disconnect();
        window.removeEventListener("resize", placerBientot);
        document.removeEventListener("bq:photos", placerBientot);
        img.removeEventListener("load", charge);
        img.removeEventListener("error", echec);
        ecouteurs.forEach(function (e) { e[0].removeEventListener(e[1], e[2]); });
        items.forEach(function (it) {
          it.el.classList.remove("bq-points__point--on", "bq-points__point--gauche", "bq-points__point--haut", "bq-points__point--hors");
          it.el.removeAttribute("aria-expanded");
          it.el.style.left = it.el.style.top = it.el.style.visibility = "";
          it.el.style.removeProperty("--bq-points-k");
          if (it.ligne) it.ligne.classList.remove("bq-points-ligne--on");
        });
        racine.classList.remove("bq-points--pret", "bq-points--charge", "bq-points--echec");
        if (racine.bqPilote === pilote) delete racine.bqPilote;
        if (racine._bqPoints === inst) delete racine._bqPoints;
      }
    };
    racine._bqPoints = inst;
    return inst;
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var els = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-points]"));
    if (racine.matches && racine.matches("[data-bq-points]")) els.unshift(racine);
    var instances = els.map(function (el) {
      if (el._bqPoints) el._bqPoints.destroy();
      return monter(el, options);
    }).filter(Boolean);
    return {
      progres: function (p) { instances.forEach(function (i) { i.progres(p); }); },
      destroy: function () { instances.forEach(function (i) { i.destroy(); }); }
    };
  }

  BQ.points = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
