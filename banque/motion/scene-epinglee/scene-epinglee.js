/* Scène épinglée : l'horloge commune de la banque. Une section haute, une scène collée à
   l'écran, une progression lissée et un pointeur lissé distribués aux enfants.
   API : BQ.scene.init(racine?, { hauteur, lissage, pointeur, pilote }) -> { destroy, progres(p), lire() }
   Racine  : [data-bq-scene] sans valeur (ou sans plage chiffrée).
   Enfants : [data-bq-scene="de a"], [data-bq-scene-sortie="de a"], [data-bq-scene-piece]. */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function seg(p, a, b) { return a === b ? (p >= b ? 1 : 0) : clamp((p - a) / (b - a)); }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function plage(txt) {
    if (!txt) return null;
    var n = txt.trim().split(/[\s,;]+/).map(parseFloat);
    return n.length >= 2 && !isNaN(n[0]) && !isNaN(n[1]) ? [n[0], n[1]] : null;
  }
  function estRacine(el) {
    return el.nodeType === 1 && el.hasAttribute("data-bq-scene") && !plage(el.getAttribute("data-bq-scene"));
  }
  function racineDe(el) {
    for (var n = el.parentElement; n; n = n.parentElement) if (estRacine(n)) return n;
    return null;
  }
  function nombre(v, repli) { v = parseFloat(v); return isNaN(v) ? repli : v; }

  function creer(el, o) {
    var cadre = el.querySelector(".bq-scene__cadre") || el;
    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var externe = (o.pilote || el.getAttribute("data-bq-pilote")) === "externe";
    var lissage = nombre(o.lissage != null ? o.lissage : el.getAttribute("data-bq-scene-lissage"), 0.86);
    var suivi = nombre(o.pointeur != null ? o.pointeur : el.getAttribute("data-bq-scene-pointeur"), 0.06);
    var tactile = window.matchMedia("(hover: none), (pointer: coarse)").matches;
    var hauteur = o.hauteur != null ? o.hauteur : el.getAttribute("data-bq-scene-hauteur");
    if (hauteur != null && hauteur !== "") el.style.setProperty("--bq-scene-hauteur", parseFloat(hauteur) + "vh");

    var enfants = Array.prototype.filter.call(
      el.querySelectorAll("[data-bq-scene],[data-bq-scene-sortie],[data-bq-scene-piece]"),
      function (n) { return !estRacine(n) && racineDe(n) === el; }
    ).map(function (n) {
      return {
        el: n,
        entree: plage(n.getAttribute("data-bq-scene")),
        sortie: plage(n.getAttribute("data-bq-scene-sortie")),
        courbe: n.getAttribute("data-bq-scene-courbe") === "ease" ? ease : null,
        piece: n.hasAttribute("data-bq-scene-piece"),
        garde: n.hasAttribute("data-bq-scene-garde"),
        k: -1, s: -1, cache: null, pilote: null
      };
    });

    function nettoyer() {
      el.classList.remove("bq-scene--pret", "bq-scene--statique");
      ["--bq-scene-p", "--bq-sx", "--bq-sy"].forEach(function (v) { el.style.removeProperty(v); });
      enfants.forEach(function (c) {
        c.el.style.removeProperty("--bq-k");
        c.el.style.removeProperty("--bq-sortie");
        c.el.style.visibility = "";
      });
      delete el.bqPilote;
    }

    // Mouvement réduit : pas d'épinglage, tout est à l'état final, les pièces gèrent le leur.
    if (reduit) {
      el.classList.add("bq-scene--statique");
      el.style.setProperty("--bq-scene-p", "1");
      enfants.forEach(function (c) {
        c.el.style.setProperty("--bq-k", "1");
        c.el.style.setProperty("--bq-sortie", "0");
      });
      el.bqPilote = { progres: function () {} };
      return { el: el, destroy: nettoyer, progres: function () {}, lire: function () { return { p: 1, sx: 0, sy: 0 }; } };
    }

    el.classList.add("bq-scene--pret");

    var p = 0, sp = -1, mx = 0, my = 0, sx = 0, sy = 0;
    var raf = 0, dernier = 0, aLecran = !("IntersectionObserver" in window), course = 0, io = null, ro = null;

    function mesurerCourse() { course = el.offsetHeight - cadre.offsetHeight; }
    function mesurer() {
      var r = el.getBoundingClientRect();
      if (course > 1) return clamp(-r.top / course);
      // Scène pas plus haute que l'écran : on suit sa traversée.
      return clamp((window.innerHeight - r.top) / (window.innerHeight + r.height));
    }

    function rendre() {
      el.style.setProperty("--bq-scene-p", sp.toFixed(4));
      el.style.setProperty("--bq-sx", sx.toFixed(4));
      el.style.setProperty("--bq-sy", sy.toFixed(4));
      for (var i = 0; i < enfants.length; i++) {
        var c = enfants[i];
        var k = c.entree ? seg(sp, c.entree[0], c.entree[1]) : (c.piece && !c.sortie ? sp : 1);
        var s = c.sortie ? seg(sp, c.sortie[0], c.sortie[1]) : 0;
        if (c.courbe) { k = c.courbe(k); s = c.courbe(s); }
        var pilote = c.piece ? c.el.bqPilote : null;
        var change = k !== c.k || s !== c.s;
        if (change) {
          c.el.style.setProperty("--bq-k", k.toFixed(4));
          c.el.style.setProperty("--bq-sortie", s.toFixed(4));
          var cache = !c.garde && ((c.entree && k <= 0) || s >= 1);
          if (cache !== c.cache) { c.el.style.visibility = cache ? "hidden" : ""; c.cache = cache; }
        }
        // Le pilote d'une pièce peut arriver après la scène (ordre des scripts) : on le reprend dès qu'il existe.
        if (pilote && (change || pilote !== c.pilote)) { c.pilote = pilote; pilote.progres(k, s); }
        c.k = k; c.s = s;
      }
      el.dispatchEvent(new CustomEvent("bq:scene", { bubbles: true, detail: { p: sp, sx: sx, sy: sy } }));
    }

    function image(t) {
      raf = requestAnimationFrame(image);
      var dt = Math.min(64, dernier ? t - dernier : 16.7);
      dernier = t;
      if (!externe) p = mesurer();
      var ap = sp, ax = sx, ay = sy;
      if (sp < 0 || lissage <= 0) sp = p;
      else {
        sp += (p - sp) * (1 - Math.pow(lissage, dt / 16.7));
        if (Math.abs(p - sp) < 0.0002) sp = p;
      }
      var f = 1 - Math.pow(1 - suivi, dt / 16.7);
      sx += (mx - sx) * f; sy += (my - sy) * f;
      if (Math.abs(mx - sx) < 0.0004) sx = mx;
      if (Math.abs(my - sy) < 0.0004) sy = my;
      // Rien n'a bougé : on n'écrit rien. Une pièce dont le pilote vient d'arriver est quand même servie.
      if (sp === ap && sx === ax && sy === ay && !pieceEnAttente()) return;
      rendre();
    }
    function pieceEnAttente() {
      for (var i = 0; i < enfants.length; i++) if (enfants[i].piece && enfants[i].el.bqPilote !== (enfants[i].pilote || undefined)) return true;
      return false;
    }

    function ajuster() {
      var tourne = aLecran && !document.hidden;
      if (tourne && !raf) { dernier = 0; raf = requestAnimationFrame(image); }
      else if (!tourne && raf) { cancelAnimationFrame(raf); raf = 0; }
    }

    function surPointeur(e) {
      if (e.pointerType === "touch") return;
      mx = e.clientX / window.innerWidth - 0.5;
      my = e.clientY / window.innerHeight - 0.5;
    }

    mesurerCourse();
    if ("ResizeObserver" in window) {
      ro = new ResizeObserver(mesurerCourse);
      ro.observe(el);
      if (cadre !== el) ro.observe(cadre);
    }
    window.addEventListener("resize", mesurerCourse);
    if (!tactile && suivi > 0) window.addEventListener("pointermove", surPointeur, { passive: true });
    document.addEventListener("visibilitychange", ajuster);
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(function (es) { aLecran = es[es.length - 1].isIntersecting; ajuster(); });
      io.observe(el);
    }

    // Première image tout de suite : pas d'état intermédiaire au chargement.
    if (!externe) p = mesurer();
    sp = p;
    rendre();
    ajuster();

    function progres(v) {
      p = clamp(+v || 0);
      if (!raf) { sp = p; rendre(); }
    }
    el.bqPilote = { progres: progres };

    return {
      el: el,
      progres: progres,
      lire: function () { return { p: sp, sx: sx, sy: sy }; },
      destroy: function () {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        if (io) io.disconnect();
        if (ro) ro.disconnect();
        window.removeEventListener("resize", mesurerCourse);
        window.removeEventListener("pointermove", surPointeur);
        document.removeEventListener("visibilitychange", ajuster);
        nettoyer();
      }
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var els = Array.prototype.filter.call(racine.querySelectorAll("[data-bq-scene]"), estRacine);
    if (racine.nodeType === 1 && estRacine(racine)) els.unshift(racine);
    var instances = els.map(function (el) { return creer(el, options); });
    return {
      instances: instances,
      progres: function (p) { instances.forEach(function (i) { i.progres(p); }); },
      lire: function () { return instances[0] ? instances[0].lire() : { p: 0, sx: 0, sy: 0 }; },
      destroy: function () { instances.forEach(function (i) { i.destroy(); }); instances = []; }
    };
  }

  BQ.scene = { init: init, seg: seg, ease: ease, clamp: clamp };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
