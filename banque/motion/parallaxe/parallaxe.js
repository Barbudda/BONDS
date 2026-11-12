/* Parallaxe légère : data-bq-parallaxe="0.2" retient 20 % du défilement (l'élément paraît plus
   loin), une valeur négative le fait devancer la page (il paraît plus près).
   Si le navigateur gère animation-timeline : view(), le CSS fait tout et aucune boucle ne tourne.
   API : BQ.parallaxe.init(racine?, { natif }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var NATIF = !!(window.CSS && CSS.supports && CSS.supports("animation-timeline: view()"));

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var vide = { destroy: function () {} };
    var elements = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-parallaxe]"));
    if (racine.matches && racine.matches("[data-bq-parallaxe]")) elements.unshift(racine);
    if (!elements.length) return vide;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return vide;

    var items = elements.map(function (el) {
      var v = parseFloat(el.getAttribute("data-bq-parallaxe"));
      var pose = !isNaN(v);
      if (pose) el.style.setProperty("--bq-parallaxe-vitesse", v);
      return { el: el, v: pose ? v : 0.2, pose: pose, force: 1, haut: 0, h: 0, y: 0, visible: false };
    });

    function nettoyer() {
      items.forEach(function (it) {
        it.el.classList.remove("bq-parallaxe");
        it.el.style.translate = "";
        if (it.pose) it.el.style.removeProperty("--bq-parallaxe-vitesse");
      });
    }

    // Chemin 1 : scroll-driven natif, le compositeur s'en charge.
    if (NATIF && options.natif !== false) {
      items.forEach(function (it) { it.el.classList.add("bq-parallaxe"); });
      return { destroy: nettoyer };
    }

    // Chemin 2 : boucle rAF, uniquement tant qu'un élément est à l'écran.
    var vh = 0;
    var raf = 0;
    var attente = 0;
    var visibles = 0;

    function dessiner() {
      var sy = window.pageYOffset;
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (!it.visible) continue;
        var centre = it.haut + it.h / 2 - sy - vh / 2;
        var y = Math.round(-centre * it.v * it.force * 10) / 10;
        if (y !== it.y) {
          it.y = y;
          it.el.style.translate = "0 " + y + "px";
        }
      }
    }

    // Toutes les lectures de mise en page sont ici, jamais dans la boucle.
    function mesurer() {
      attente = 0;
      vh = window.innerHeight;
      var sy = window.pageYOffset;
      items.forEach(function (it) {
        var r = it.el.getBoundingClientRect();
        var cs = getComputedStyle(it.el);
        it.haut = r.top + sy - it.y;
        it.h = r.height;
        var force = parseFloat(cs.getPropertyValue("--bq-parallaxe-force"));
        it.force = isNaN(force) ? 1 : force;
        if (!it.pose) {
          var v = parseFloat(cs.getPropertyValue("--bq-parallaxe-vitesse"));
          it.v = isNaN(v) ? 0.2 : v;
        }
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

    var io = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        for (var i = 0; i < items.length; i++) {
          if (items[i].el === e.target) { items[i].visible = e.isIntersecting; break; }
        }
      });
      visibles = items.filter(function (it) { return it.visible; }).length;
      lancer();
    }, { rootMargin: "25% 0px 25% 0px" });
    items.forEach(function (it) { io.observe(it.el); });

    var ro = "ResizeObserver" in window ? new ResizeObserver(planifier) : null;
    if (ro) ro.observe(document.body);
    window.addEventListener("resize", planifier);
    window.addEventListener("load", planifier);
    document.addEventListener("visibilitychange", lancer);
    mesurer();

    return {
      destroy: function () {
        cancelAnimationFrame(raf);
        cancelAnimationFrame(attente);
        visibles = 0;
        io.disconnect();
        if (ro) ro.disconnect();
        window.removeEventListener("resize", planifier);
        window.removeEventListener("load", planifier);
        document.removeEventListener("visibilitychange", lancer);
        nettoyer();
      }
    };
  }

  BQ.parallaxe = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
