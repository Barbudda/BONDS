/* Transition de page, variante « même document » : bascule entre des vues d'une même page avec
   document.startViewTransition. Sans l'API ou en mouvement réduit, la bascule est immédiate.
   (La transition entre deux documents n'a pas besoin de ce script : voir transition-page.css.)

   Balisage : un conteneur [data-bq-transition], des vues [data-bq-transition-vue="nom"], des
   déclencheurs [data-bq-transition-vers="nom"] n'importe où dans la page.
   API : BQ.transition.init(racine?, { depart }) -> { destroy, aller(nom) }
         BQ.transition.jouer(miseAJour, sens?) : enveloppe n'importe quel changement de DOM. */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var VIDE = { destroy: function () {}, aller: function () {} };

  function reduit() {
    return !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  // Exécute miseAJour() dans une View Transition si c'est possible, sinon tout de suite.
  function jouer(miseAJour, sens) {
    var html = document.documentElement;
    if (!document.startViewTransition || reduit()) {
      miseAJour();
      return null;
    }
    if (sens) html.setAttribute("data-bq-transition-sens", sens);
    var transition = document.startViewTransition(miseAJour);
    function nettoyer() { html.removeAttribute("data-bq-transition-sens"); }
    transition.finished.then(nettoyer, nettoyer);
    return transition;
  }

  function monter(conteneur, options) {
    var vues = Array.prototype.slice.call(conteneur.querySelectorAll("[data-bq-transition-vue]"));
    if (vues.length < 2) return null;
    var nomDe = function (v) { return v.getAttribute("data-bq-transition-vue"); };
    var courante = null;

    function trouver(nom) {
      for (var i = 0; i < vues.length; i++) if (nomDe(vues[i]) === nom) return vues[i];
      return null;
    }
    function afficher(vue) {
      vues.forEach(function (v) { v.hidden = v !== vue; });
      courante = vue;
      Array.prototype.forEach.call(document.querySelectorAll("[data-bq-transition-vers]"), function (d) {
        if (!trouver(d.getAttribute("data-bq-transition-vers"))) return;
        if (d.getAttribute("data-bq-transition-vers") === nomDe(vue)) d.setAttribute("aria-current", "true");
        else d.removeAttribute("aria-current");
      });
    }

    function aller(nom, donnerFocus) {
      var cible = trouver(nom);
      if (!cible || cible === courante) return;
      var sens = vues.indexOf(cible) > vues.indexOf(courante) ? "avant" : "arriere";
      jouer(function () {
        afficher(cible);
        if (!donnerFocus) return;
        // Le focus suit le contenu (titre désigné, sinon la vue elle-même), une fois la vue
        // affichée : la mise à jour est appelée en différé par startViewTransition.
        var point = cible.querySelector("[data-bq-transition-focus]") || cible;
        if (!point.hasAttribute("tabindex")) point.setAttribute("tabindex", "-1");
        point.focus({ preventScroll: true });
      }, sens);
      conteneur.dispatchEvent(new CustomEvent("bq:transition", { bubbles: true, detail: { vue: nom, sens: sens } }));
    }

    function surClic(e) {
      if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var d = e.target.closest ? e.target.closest("[data-bq-transition-vers]") : null;
      if (!d) return;
      var nom = d.getAttribute("data-bq-transition-vers");
      if (!trouver(nom)) return;
      e.preventDefault();
      aller(nom, true);
    }

    var depart = trouver(conteneur.getAttribute("data-bq-transition") || options.depart) || vues[0];
    afficher(depart);
    document.addEventListener("click", surClic);

    return {
      aller: function (nom) { aller(nom, false); },
      demonter: function () {
        document.removeEventListener("click", surClic);
        // Retour à l'état sans JS : toutes les vues visibles.
        vues.forEach(function (v) { v.hidden = false; });
      }
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var conteneurs = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-transition]"));
    if (racine.matches && racine.matches("[data-bq-transition]")) conteneurs.unshift(racine);
    var groupes = conteneurs.map(function (c) { return monter(c, options); }).filter(Boolean);
    if (!groupes.length) return VIDE;
    return {
      aller: function (nom) { groupes.forEach(function (g) { g.aller(nom); }); },
      destroy: function () {
        groupes.forEach(function (g) { g.demonter(); });
        groupes = [];
      }
    };
  }

  BQ.transition = { init: init, jouer: jouer };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
