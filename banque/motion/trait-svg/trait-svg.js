/* Trait SVG : un tracé qui se dessine, lié à la progression du scroll (défaut) ou joué une fois
   à l'arrivée à l'écran (data-bq-trait="entree"). Poser l'attribut sur le <svg> (tous ses tracés
   sont pris, sauf ceux marqués data-bq-trait-fixe) ou sur un tracé seul.
   API : BQ.trait.init(racine?, { debut, fin }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var FORMES = "path, line, polyline, polygon, circle, ellipse, rect";

  function nombre(attr, defaut) {
    var n = parseFloat(attr);
    return isNaN(n) ? defaut : n;
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var vide = { destroy: function () {} };
    var elements = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-trait]"));
    if (racine.matches && racine.matches("[data-bq-trait]")) elements.unshift(racine);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return vide;
    if (!("IntersectionObserver" in window)) return vide;

    var items = [];
    elements.forEach(function (el) {
      if (el.classList.contains("bq-trait--pret")) return;
      var traits = el.matches(FORMES) ? [el] : Array.prototype.slice.call(el.querySelectorAll(FORMES)).filter(function (f) {
        return !f.hasAttribute("data-bq-trait-fixe") && !f.closest("defs, clipPath, mask, pattern");
      });
      if (!traits.length) return;
      var entree = el.getAttribute("data-bq-trait") === "entree";
      var anciens = traits.map(function (f, i) {
        var ancien = f.getAttribute("pathLength");
        f.setAttribute("pathLength", "1");
        f.classList.add("bq-trait__ligne");
        f.style.setProperty("--bq-trait-p", 0);
        f.style.setProperty("--bq-trait-i", i);
        return ancien;
      });
      el.classList.add("bq-trait--pret");
      items.push({
        el: el, traits: traits, anciens: anciens, entree: entree,
        suite: el.getAttribute("data-bq-trait-ordre") === "suite",
        debut: nombre(el.getAttribute("data-bq-trait-debut"), options.debut != null ? options.debut : 0.85),
        fin: nombre(el.getAttribute("data-bq-trait-fin"), options.fin != null ? options.fin : 0.5),
        haut: 0, h: 0, visible: false, valeurs: []
      });
    });
    if (!items.length) return vide;

    var lies = items.filter(function (it) { return !it.entree; });
    var vh = 0;
    var raf = 0;
    var attente = 0;
    var visibles = 0;

    function dessiner() {
      var sy = window.pageYOffset;
      for (var k = 0; k < lies.length; k++) {
        var it = lies[k];
        if (!it.visible) continue;
        // 0 quand le haut du dessin passe la ligne « debut », 1 quand son bas atteint « fin ».
        var longueur = vh * (it.debut - it.fin) + it.h;
        var p = longueur > 0 ? (vh * it.debut - (it.haut - sy)) / longueur : 1;
        p = p < 0 ? 0 : p > 1 ? 1 : p;
        var n = it.traits.length;
        for (var i = 0; i < n; i++) {
          var v = it.suite ? p * n - i : p;
          v = Math.round((v < 0 ? 0 : v > 1 ? 1 : v) * 1000) / 1000;
          if (v !== it.valeurs[i]) {
            it.valeurs[i] = v;
            it.traits[i].style.setProperty("--bq-trait-p", v);
          }
        }
      }
    }

    function mesurer() {
      attente = 0;
      vh = window.innerHeight;
      var sy = window.pageYOffset;
      lies.forEach(function (it) {
        var r = it.el.getBoundingClientRect();
        it.haut = r.top + sy;
        it.h = r.height;
      });
      dessiner();
    }
    function planifier() {
      if (!attente) attente = requestAnimationFrame(mesurer);
    }

    function boucle() {
      raf = 0;
      if (!visibles || document.hidden) return;
      dessiner();
      raf = requestAnimationFrame(boucle);
    }
    function lancer() {
      if (!raf && visibles && !document.hidden) raf = requestAnimationFrame(boucle);
    }

    function trouver(cible) {
      for (var i = 0; i < items.length; i++) if (items[i].el === cible) return items[i];
      return null;
    }

    var io = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        var it = trouver(e.target);
        if (it) it.visible = e.isIntersecting;
      });
      visibles = lies.filter(function (it) { return it.visible; }).length;
      lancer();
    });
    var ioEntree = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        var it = trouver(e.target);
        if (!it || !e.isIntersecting) return;
        ioEntree.unobserve(e.target);
        // La transition n'est branchée qu'ici : posée dès le départ, elle animerait l'effacement.
        it.el.classList.add("bq-trait--entree");
        it.traits.forEach(function (f) { f.style.setProperty("--bq-trait-p", 1); });
      });
    }, { threshold: 0.35 });
    items.forEach(function (it) { (it.entree ? ioEntree : io).observe(it.el); });

    var ro = null;
    if (lies.length) {
      ro = "ResizeObserver" in window ? new ResizeObserver(planifier) : null;
      if (ro) ro.observe(document.body);
      window.addEventListener("resize", planifier);
      window.addEventListener("load", planifier);
      document.addEventListener("visibilitychange", lancer);
      mesurer();
    }

    return {
      destroy: function () {
        cancelAnimationFrame(raf);
        cancelAnimationFrame(attente);
        visibles = 0;
        io.disconnect();
        ioEntree.disconnect();
        if (ro) ro.disconnect();
        window.removeEventListener("resize", planifier);
        window.removeEventListener("load", planifier);
        document.removeEventListener("visibilitychange", lancer);
        items.forEach(function (it) {
          it.el.classList.remove("bq-trait--pret", "bq-trait--entree");
          it.traits.forEach(function (f, i) {
            f.classList.remove("bq-trait__ligne");
            f.style.removeProperty("--bq-trait-p");
            f.style.removeProperty("--bq-trait-i");
            if (it.anciens[i] == null) f.removeAttribute("pathLength");
            else f.setAttribute("pathLength", it.anciens[i]);
          });
        });
      }
    };
  }

  BQ.trait = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
