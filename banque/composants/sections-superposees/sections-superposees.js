/* Sections superposées : script facultatif de la variante « colle ».
   Chaque panneau devient collant et s'arrête quand son bas atteint le bas de l'écran (même s'il
   est plus haut que l'écran) ; pendant que le suivant le recouvre, il reçoit
   --bq-superposees-couvert (0 à 1) dont le CSS se sert pour le faire reculer.
   API : BQ.superposees.init(racine?, {}) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function creer(el) {
    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var colle = el.getAttribute("data-bq-superposees") === "colle";
    if (reduit || !colle) return { el: el, destroy: function () {} };

    var panneaux = Array.prototype.filter.call(el.children, function (n) { return n.classList.contains("bq-superposees__panneau"); });
    var etat = panneaux.map(function () { return -1; });
    var raf = 0, io = null, ro = null, aLecran = false;

    // Un panneau plus haut que l'écran colle avec un « top » négatif : son bas s'arrête en bas de l'écran.
    function mesurer() {
      var vh = window.innerHeight;
      panneaux.forEach(function (p) {
        p.style.setProperty("--bq-superposees-haut", Math.min(0, vh - p.offsetHeight) + "px");
      });
    }

    function image() {
      raf = requestAnimationFrame(image);
      var vh = window.innerHeight, hauts = [], i;
      for (i = 0; i < panneaux.length; i++) hauts.push(panneaux[i].getBoundingClientRect().top);
      for (i = 0; i < panneaux.length - 1; i++) {
        var c = Math.round(clamp((vh - hauts[i + 1]) / vh) * 1000) / 1000;
        if (c !== etat[i]) { etat[i] = c; panneaux[i].style.setProperty("--bq-superposees-couvert", c); }
      }
    }
    function ajuster() {
      var tourne = aLecran && !document.hidden;
      if (tourne && !raf) raf = requestAnimationFrame(image);
      else if (!tourne && raf) { cancelAnimationFrame(raf); raf = 0; }
    }

    el.classList.add("bq-superposees--colle");
    mesurer();
    if ("ResizeObserver" in window) {
      ro = new ResizeObserver(mesurer);
      panneaux.forEach(function (p) { ro.observe(p); });
    }
    window.addEventListener("resize", mesurer);
    document.addEventListener("visibilitychange", ajuster);
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(function (es) { aLecran = es[es.length - 1].isIntersecting; ajuster(); });
      io.observe(el);
    } else { aLecran = true; ajuster(); }

    return {
      el: el,
      destroy: function () {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        if (io) io.disconnect();
        if (ro) ro.disconnect();
        window.removeEventListener("resize", mesurer);
        document.removeEventListener("visibilitychange", ajuster);
        el.classList.remove("bq-superposees--colle");
        panneaux.forEach(function (p) {
          p.style.removeProperty("--bq-superposees-haut");
          p.style.removeProperty("--bq-superposees-couvert");
        });
      }
    };
  }

  function init(racine, options) {
    racine = racine || document;
    var els = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-superposees]"));
    if (racine.nodeType === 1 && racine.matches("[data-bq-superposees]")) els.unshift(racine);
    var instances = els.map(function (el) { return creer(el, options || {}); });
    return {
      instances: instances,
      destroy: function () { instances.forEach(function (i) { i.destroy(); }); instances = []; }
    };
  }

  BQ.superposees = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
