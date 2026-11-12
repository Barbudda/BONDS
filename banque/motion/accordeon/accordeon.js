/* Accordéon : complément de accordeon.css.
   - Là où le CSS sait animer la hauteur (interpolate-size + ::details-content), ce script ne fait
     que régler le mode « un seul ouvert » avec l'attribut name natif.
   - Ailleurs, il anime la hauteur du <details> avec la Web Animations API.
   - En mouvement réduit, il laisse le comportement natif, instantané.
   API : BQ.accordeon.init(racine?, { unique, duree }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var VIDE = { destroy: function () {} };
  var compteur = 0;

  function cssSaitAnimer() {
    try {
      return !!window.CSS && CSS.supports("interpolate-size", "allow-keywords") &&
        CSS.supports("selector(::details-content)");
    } catch (e) { return false; }
  }

  function monter(groupe, options, natif, reduit) {
    var unique = groupe.getAttribute("data-bq-accordeon") === "unique" || options.unique === true;
    var nomNatif = "name" in HTMLDetailsElement.prototype;
    var nomsPoses = [];
    var anims = [];   // { d, anim }

    function tous() { return Array.prototype.slice.call(groupe.querySelectorAll("details")); }
    function appartient(d) { return d && d.closest("[data-bq-accordeon]") === groupe; }

    // Mode natif : le navigateur ferme les autres tout seul, et le CSS anime la fermeture.
    if (unique && natif && nomNatif) {
      var nom = "bq-accordeon-" + (++compteur);
      tous().forEach(function (d) {
        if (!appartient(d) || d.hasAttribute("name")) return;
        d.setAttribute("name", nom);
        nomsPoses.push(d);
      });
    }

    function duree() {
      if (options.duree != null) return options.duree;
      var v = getComputedStyle(groupe).getPropertyValue("--bq-accordeon-duree").trim();
      var n = parseFloat(v);
      if (isNaN(n)) return 380;
      return /ms$/.test(v) ? n : n * 1000;
    }

    function animDe(d) {
      for (var i = 0; i < anims.length; i++) if (anims[i].d === d) return anims[i];
      return null;
    }
    function arreter(d) {
      var a = animDe(d);
      if (!a) return;
      anims.splice(anims.indexOf(a), 1);
      a.anim.onfinish = null;
      a.anim.cancel();
      d.style.overflow = "";
    }
    function animer(d, de, vers, apres) {
      d.style.overflow = "hidden";
      var anim = d.animate(
        [{ height: de + "px" }, { height: vers + "px" }],
        { duration: duree(), easing: "cubic-bezier(0.16, 1, 0.3, 1)" }
      );
      var entree = { d: d, anim: anim };
      anims.push(entree);
      anim.onfinish = function () {
        anims.splice(anims.indexOf(entree), 1);
        d.style.overflow = "";
        if (apres) apres();
      };
    }

    function hauteurFermee(d) {
      var s = d.querySelector("summary");
      return (s ? s.offsetHeight : 0) + (d.offsetHeight - d.clientHeight);
    }

    function ouvrir(d) {
      var depart = d.open ? d.offsetHeight : hauteurFermee(d);
      arreter(d);
      d.classList.remove("bq-accordeon--ferme");
      d.open = true;
      var arrivee = d.offsetHeight;
      animer(d, depart, arrivee);
      if (unique) {
        tous().forEach(function (autre) {
          if (autre !== d && appartient(autre) && autre.open && !autre.classList.contains("bq-accordeon--ferme")) fermer(autre);
        });
      }
    }
    function fermer(d) {
      var depart = d.offsetHeight;
      arreter(d);
      // La classe retourne l'icône tout de suite, l'attribut open ne tombe qu'à la fin.
      d.classList.add("bq-accordeon--ferme");
      animer(d, depart, hauteurFermee(d), function () {
        d.open = false;
        d.classList.remove("bq-accordeon--ferme");
      });
    }

    function surClic(e) {
      var s = e.target.closest ? e.target.closest("summary") : null;
      if (!s) return;
      var d = s.parentNode;
      if (!d || d.tagName !== "DETAILS" || !appartient(d)) return;
      e.preventDefault();
      if (!d.open || d.classList.contains("bq-accordeon--ferme")) ouvrir(d);
      else fermer(d);
    }

    // Repli pour « un seul ouvert » quand rien n'anime (mouvement réduit sans attribut name).
    function surBascule(e) {
      var d = e.target;
      if (!d.open || !appartient(d)) return;
      tous().forEach(function (autre) { if (autre !== d && appartient(autre)) autre.open = false; });
    }

    var animeEnJs = !natif && !reduit && !!Element.prototype.animate;
    var basculeManuelle = unique && !animeEnJs && !(natif && nomNatif);
    if (animeEnJs) groupe.addEventListener("click", surClic);
    if (basculeManuelle) groupe.addEventListener("toggle", surBascule, true);

    return function demonter() {
      groupe.removeEventListener("click", surClic);
      groupe.removeEventListener("toggle", surBascule, true);
      anims.slice().forEach(function (a) { arreter(a.d); });
      tous().forEach(function (d) {
        if (d.classList.contains("bq-accordeon--ferme")) { d.open = false; d.classList.remove("bq-accordeon--ferme"); }
      });
      nomsPoses.forEach(function (d) { d.removeAttribute("name"); });
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var groupes = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-accordeon]"));
    if (racine.matches && racine.matches("[data-bq-accordeon]")) groupes.unshift(racine);
    if (!groupes.length || !("HTMLDetailsElement" in window)) return VIDE;
    var natif = cssSaitAnimer();
    var reduit = !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var demontages = groupes.map(function (g) { return monter(g, options, natif, reduit); });
    return {
      destroy: function () {
        demontages.forEach(function (d) { d(); });
        demontages = [];
      }
    };
  }

  BQ.accordeon = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
