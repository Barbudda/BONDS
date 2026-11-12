/* Transition de page, variante « même document » : bascule entre des vues d'une même page avec
   document.startViewTransition. Sans l'API ou en mouvement réduit, la bascule est immédiate.
   (La transition entre deux documents n'a pas besoin de ce script : voir transition-page.css.)

   Balisage : un conteneur [data-bq-transition], des vues [data-bq-transition-vue="nom"], des
   déclencheurs [data-bq-transition-vers="nom"] n'importe où dans la page.
   Photos partagées entre deux documents (facultatif, à charger alors sur les deux pages) :
   - cadres .bq-transition__photo : data-bq-point devient object-position, teinte jusqu'au
     chargement, image en échec cachée ;
   - lien [data-bq-transition-precharge="hero-1600.jpg"] : la grande photo de la page suivante
     est demandée et décodée dès le survol, le focus ou le toucher du lien ;
   - à l'arrivée (évènement pagereveal), une photo partagée qui n'est pas encore chargée perd son
     nom le temps de la transition : la vignette ne se transforme jamais en cadre vide.
   API : BQ.transition.init(racine?, { depart }) -> { destroy, aller(nom) }
         BQ.transition.jouer(miseAJour, sens?) : enveloppe n'importe quel changement de DOM.
         BQ.transition.precharger(url, srcset?, sizes?) -> Promise */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  function reduit() {
    return !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  /* Préchargement d'une photo de la page suivante : une fois par URL, gardée en mémoire. */
  var prechargees = {};
  function precharger(url, srcset, sizes) {
    var cle = url + "|" + (srcset || "");
    if (prechargees[cle]) return prechargees[cle].promesse;
    var img = new Image();
    img.decoding = "async";
    if (sizes) img.sizes = sizes;
    if (srcset) img.srcset = srcset;
    img.src = url;
    var promesse = img.decode ? img.decode().then(function () { return img; }, function () { return img; })
      : new Promise(function (ok) { img.onload = img.onerror = function () { ok(img); }; });
    prechargees[cle] = { img: img, promesse: promesse };
    return promesse;
  }
  function surIntention(e) {
    var lien = e.target && e.target.closest ? e.target.closest("[data-bq-transition-precharge]") : null;
    if (!lien) return;
    var url = lien.getAttribute("data-bq-transition-precharge");
    if (url) precharger(url, lien.getAttribute("data-bq-transition-precharge-srcset"), lien.getAttribute("data-bq-transition-precharge-sizes"));
  }

  /* Contrat photo des cadres .bq-transition__photo. Renvoie de quoi se débrancher. */
  function habiller(racine) {
    var cadres = Array.prototype.slice.call(racine.querySelectorAll(".bq-transition__photo"));
    var defaire = [];
    var fondu = !reduit();
    cadres.forEach(function (cadre) {
      if (cadre.hasAttribute("data-bq-transition-suivi")) return;
      var img = cadre.querySelector("img");
      var point = (img && img.getAttribute("data-bq-point")) || cadre.getAttribute("data-bq-point");
      if (point) cadre.style.setProperty("--bq-transition-point", point);
      if (!img) return;
      cadre.setAttribute("data-bq-transition-suivi", "");
      function ok() { cadre.classList.remove("bq-transition__photo--attente", "bq-transition__photo--echec"); }
      function ko() {
        cadre.classList.remove("bq-transition__photo--attente");
        cadre.classList.add("bq-transition__photo--echec");
      }
      img.addEventListener("load", ok);
      img.addEventListener("error", ko);
      if (!img.complete) { if (fondu) cadre.classList.add("bq-transition__photo--attente"); }
      else if (!img.naturalWidth && img.getAttribute("src")) ko();
      defaire.push(function () {
        img.removeEventListener("load", ok);
        img.removeEventListener("error", ko);
        cadre.classList.remove("bq-transition__photo--attente", "bq-transition__photo--echec");
        cadre.removeAttribute("data-bq-transition-suivi");
      });
    });
    return function () { defaire.forEach(function (f) { f(); }); };
  }

  /* Arrivée sur la page par une transition entre documents : une photo partagée pas encore
     chargée ne doit pas servir de cible (la vignette deviendrait un cadre vide). On lui retire
     son nom le temps de la transition : la vignette s'efface avec l'ancienne page, la photo
     arrive ensuite en fondu sur sa teinte. */
  window.addEventListener("pagereveal", function (e) {
    var vt = e.viewTransition;
    if (!vt) return;
    var retires = [];
    Array.prototype.forEach.call(document.querySelectorAll(".bq-transition-partage"), function (el) {
      var img = el.tagName === "IMG" ? el : (el.classList.contains("bq-transition__photo") ? el.querySelector("img") : null);
      if (!img || (img.complete && img.naturalWidth)) return;
      el.style.viewTransitionName = "none";
      retires.push(el);
    });
    if (!retires.length) return;
    function remettre() { retires.forEach(function (el) { el.style.viewTransitionName = ""; }); }
    vt.finished.then(remettre, remettre);
  });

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

    var deshabiller = habiller(racine);
    var cible = racine.addEventListener ? racine : document;
    cible.addEventListener("pointerover", surIntention, { passive: true });
    cible.addEventListener("focusin", surIntention);
    cible.addEventListener("touchstart", surIntention, { passive: true });

    return {
      aller: function (nom) { groupes.forEach(function (g) { g.aller(nom); }); },
      destroy: function () {
        groupes.forEach(function (g) { g.demonter(); });
        groupes = [];
        deshabiller();
        cible.removeEventListener("pointerover", surIntention, { passive: true });
        cible.removeEventListener("focusin", surIntention);
        cible.removeEventListener("touchstart", surIntention, { passive: true });
      }
    };
  }

  BQ.transition = { init: init, jouer: jouer, precharger: precharger };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
