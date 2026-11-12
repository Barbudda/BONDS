/* Zoom hero : repli JS pour les navigateurs sans animation-timeline. Là où elle existe, le CSS
   fait tout et ce script ne lance rien. Sinon il écrit --bq-zoom-hero-p (0 à 1) sur la section
   pendant qu'elle est épinglée ; le CSS en déduit l'échelle, l'arrondi et le fondu du titre.
   API : BQ.zoomHero.init(racine?, { natif }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var NATIF = !!(window.CSS && CSS.supports && CSS.supports("animation-timeline: view()"));

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var vide = { destroy: function () {} };
    var sections = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-zoom-hero]"));
    if (racine.matches && racine.matches("[data-bq-zoom-hero]")) sections.unshift(racine);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return vide;
    if (NATIF && options.natif !== false) return vide;
    if (!("IntersectionObserver" in window)) return vide;

    var items = [];
    sections.forEach(function (el) {
      var cadre = el.querySelector(".bq-zoom-hero__cadre");
      if (!cadre || el.classList.contains("bq-zoom-hero--js")) return;
      el.classList.add("bq-zoom-hero--js");
      items.push({ el: el, cadre: cadre, haut: 0, course: 0, p: -1, visible: false });
    });
    if (!items.length) return vide;

    var raf = 0;
    var attente = 0;
    var visibles = 0;

    function dessiner() {
      var sy = window.pageYOffset;
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (!it.visible) continue;
        var p = it.course > 0 ? (sy - it.haut) / it.course : 0;
        p = Math.round((p < 0 ? 0 : p > 1 ? 1 : p) * 10000) / 10000;
        if (p !== it.p) {
          it.p = p;
          it.el.style.setProperty("--bq-zoom-hero-p", p);
        }
      }
    }

    function mesurer() {
      attente = 0;
      var sy = window.pageYOffset;
      items.forEach(function (it) {
        it.haut = it.el.getBoundingClientRect().top + sy;
        it.course = it.el.offsetHeight - it.cadre.offsetHeight;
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
    });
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
        items.forEach(function (it) {
          it.el.classList.remove("bq-zoom-hero--js");
          it.el.style.removeProperty("--bq-zoom-hero-p");
        });
      }
    };
  }

  BQ.zoomHero = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
