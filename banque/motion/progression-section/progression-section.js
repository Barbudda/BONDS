/* Progression par section : marque d'aria-current le lien de la section qui traverse une ligne
   de l'écran (IntersectionObserver, aucun écouteur de scroll), et fait défiler en douceur au clic.
   API : BQ.progression.init(racine?, { ligne }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var vide = { destroy: function () {} };
    var navs = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-progression]"));
    if (racine.matches && racine.matches("[data-bq-progression]")) navs.unshift(racine);
    if (!navs.length) return vide;

    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)");
    var nettoyages = [];

    navs.forEach(function (nav) {
      var paires = [];
      Array.prototype.forEach.call(nav.querySelectorAll('a[href^="#"]'), function (lien) {
        var id = lien.getAttribute("href").slice(1);
        try { id = decodeURIComponent(id); } catch (err) {}
        var cible = id ? document.getElementById(id) : null;
        if (cible) paires.push({ lien: lien, cible: cible, dedans: false });
      });
      if (!paires.length) return;

      function activer(actif) {
        paires.forEach(function (p) {
          if (p === actif) p.lien.setAttribute("aria-current", "location");
          else p.lien.removeAttribute("aria-current");
        });
      }

      // Clic : défilement fluide (instantané en mouvement réduit), puis focus sur la section
      // pour que le clavier et les lecteurs d'écran repartent du bon endroit.
      function surClic(e) {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var lien = e.target.closest ? e.target.closest('a[href^="#"]') : null;
        if (!lien) return;
        var paire = null;
        for (var i = 0; i < paires.length; i++) if (paires[i].lien === lien) paire = paires[i];
        if (!paire) return;
        e.preventDefault();
        paire.cible.scrollIntoView({ behavior: reduit.matches ? "auto" : "smooth", block: "start" });
        if (!paire.cible.hasAttribute("tabindex")) paire.cible.setAttribute("tabindex", "-1");
        paire.cible.focus({ preventScroll: true });
        try { history.pushState(null, "", lien.getAttribute("href")); } catch (err) {}
      }
      nav.addEventListener("click", surClic);

      var io = null;
      if ("IntersectionObserver" in window) {
        // La zone observée est réduite à une ligne horizontale : la section qui la traverse
        // est la section en cours. Entre deux sections, la dernière reste marquée.
        var ligne = parseFloat(nav.getAttribute("data-bq-progression-ligne"));
        if (isNaN(ligne)) ligne = options.ligne != null ? options.ligne : 0.4;
        ligne = Math.min(0.95, Math.max(0.05, ligne));
        var hautPct = Math.round(ligne * 100);
        io = new IntersectionObserver(function (entrees) {
          entrees.forEach(function (e) {
            for (var i = 0; i < paires.length; i++) {
              if (paires[i].cible === e.target) paires[i].dedans = e.isIntersecting;
            }
          });
          var actif = null;
          paires.forEach(function (p) { if (p.dedans) actif = p; });
          if (actif) activer(actif);
        }, { rootMargin: "-" + hautPct + "% 0px -" + (100 - hautPct) + "% 0px" });
        paires.forEach(function (p) { io.observe(p.cible); });
      }

      nettoyages.push(function () {
        nav.removeEventListener("click", surClic);
        if (io) io.disconnect();
        activer(null);
      });
    });

    return {
      destroy: function () {
        nettoyages.forEach(function (fn) { fn(); });
        nettoyages = [];
      }
    };
  }

  BQ.progression = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
