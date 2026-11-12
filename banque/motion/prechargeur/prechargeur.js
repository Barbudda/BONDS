/* Préchargeur : écran d'entrée dont le compteur 0 -> 100 suit le VRAI chargement (images de la
   page, polices via document.fonts.ready, événement load). Pas de faux délai au-delà de `min`
   (1,2 s au plus). Sortie en rideau, puis plus rien jusqu'à la fin de la session.

   À charger dans <head> SANS defer : la classe html.bq-prechargeur-actif est posée dès
   l'exécution, avant le premier rendu, ce qui évite un éclair de page.
   API : BQ.prechargeur.init(racine?, { min, max, forcer }) -> { destroy }
         BQ.prechargeur.rejouer() : oublie la session et relance (démo, tests)
   Événements sur document : "bq:prechargeur:sortie" (le rideau part), "bq:prechargeur:fin". */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var VIDE = { destroy: function () {} };
  var CLE = "bq-prechargeur-vu";
  var html = document.documentElement;

  function dejaVu() {
    try { return window.sessionStorage.getItem(CLE) === "1"; } catch (e) { return false; }
  }
  function marquerVu() {
    try { window.sessionStorage.setItem(CLE, "1"); } catch (e) {}
  }
  function oublier() {
    try { window.sessionStorage.removeItem(CLE); } catch (e) {}
  }
  function reduit() {
    return !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  function annoncer(nom) {
    try { document.dispatchEvent(new CustomEvent("bq:prechargeur:" + nom)); } catch (e) {}
  }
  function nombre(el, attr, repli) {
    var v = parseFloat(el.getAttribute(attr));
    return isNaN(v) ? repli : v;
  }

  // Dès l'exécution du script : on réserve l'écran si le préchargeur doit jouer.
  if (!reduit() && !dejaVu()) html.classList.add("bq-prechargeur-actif");

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var el = racine.matches && racine.matches("[data-bq-prechargeur]") ? racine :
      racine.querySelector("[data-bq-prechargeur]");

    if (!el || (!options.forcer && (reduit() || dejaVu()))) {
      html.classList.remove("bq-prechargeur-actif");
      if (el) annoncer("fin");
      return VIDE;
    }
    html.classList.add("bq-prechargeur-actif");
    el.classList.remove("bq-prechargeur--sort");
    el.hidden = false;

    var compte = el.querySelector("[data-bq-prechargeur-compte]");
    var barre = el.querySelector("[data-bq-prechargeur-barre]");
    // Durée minimale d'affichage : jamais plus de 1,2 s de délai artificiel.
    var min = Math.max(0, Math.min(nombre(el, "data-bq-prechargeur-min", options.min != null ? options.min : 600), 1200));
    // Au-delà de `max`, on n'attend plus les ressources lentes : la page s'ouvre.
    var max = nombre(el, "data-bq-prechargeur-max", options.max != null ? options.max : 6000);

    el.setAttribute("role", "progressbar");
    el.setAttribute("aria-valuemin", "0");
    el.setAttribute("aria-valuemax", "100");
    el.setAttribute("aria-valuenow", "0");
    if (!el.hasAttribute("aria-label")) el.setAttribute("aria-label", "Chargement de la page");

    var images = Array.prototype.filter.call(document.images, function (img) {
      return img.loading !== "lazy" && !el.contains(img);
    });
    var total = images.length + 1;   // + 1 pour les polices
    var fait = 0;
    var charge = document.readyState === "complete";
    var termine = false;
    var ecoutes = [];

    function unDePlus() { fait++; }
    images.forEach(function (img) {
      if (img.complete) { fait++; return; }
      var fini = false;
      var surFin = function () { if (!fini) { fini = true; fait++; } };
      img.addEventListener("load", surFin);
      img.addEventListener("error", surFin);
      ecoutes.push(function () {
        img.removeEventListener("load", surFin);
        img.removeEventListener("error", surFin);
      });
    });
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      document.fonts.ready.then(function () { if (!termine) unDePlus(); }, function () { if (!termine) unDePlus(); });
    } else {
      unDePlus();
    }

    function surLoad() { charge = true; }
    window.addEventListener("load", surLoad);
    var garde = window.setTimeout(function () { charge = true; }, max);

    var debut = performance.now();
    var dernier = debut;
    var affiche = 0;
    var dernierEntier = -1;
    var raf = 0;
    var finSortie = 0;

    function ecrire() {
      var n = Math.round(affiche * 100);
      if (barre) barre.style.transform = "scaleX(" + affiche.toFixed(4) + ")";
      if (n === dernierEntier) return;
      dernierEntier = n;
      if (compte) compte.textContent = n;
      el.setAttribute("aria-valuenow", n);
    }

    function nettoyer() {
      termine = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      window.clearTimeout(garde);
      window.clearTimeout(finSortie);
      window.removeEventListener("load", surLoad);
      el.removeEventListener("transitionend", surFinRideau);
      ecoutes.forEach(function (f) { f(); });
      ecoutes = [];
    }

    function cloturer() {
      nettoyer();
      el.hidden = true;
      el.classList.remove("bq-prechargeur--sort");
      html.classList.remove("bq-prechargeur-actif");
      annoncer("fin");
    }
    function surFinRideau(e) {
      if (e.target === el && e.propertyName === "transform") cloturer();
    }

    function sortir() {
      marquerVu();
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      annoncer("sortie");
      el.addEventListener("transitionend", surFinRideau);
      el.classList.add("bq-prechargeur--sort");
      // Si transitionend ne vient pas (onglet caché, transition coupée), on clôt quand même.
      finSortie = window.setTimeout(cloturer, 1600);
    }

    function boucle(t) {
      var dt = Math.max(0, t - dernier);
      dernier = t;
      var reel = charge ? 1 : Math.min(fait / total, 0.99);
      // Le compteur suit le chargement réel, sans aller plus vite que la durée minimale :
      // pas de saut de 12 à 100, pas d'attente inventée non plus.
      var plafondVitesse = dt / Math.max(min, 250);
      affiche = Math.min(reel, affiche + plafondVitesse);
      ecrire();
      if (affiche >= 1) { sortir(); return; }
      raf = requestAnimationFrame(boucle);
    }
    raf = requestAnimationFrame(boucle);

    return {
      destroy: function () {
        nettoyer();
        el.hidden = true;
        html.classList.remove("bq-prechargeur-actif");
      }
    };
  }

  var courant = null;
  function demarrer() { courant = init(); }
  function rejouer() {
    if (courant) courant.destroy();
    oublier();
    courant = init(document, { forcer: true });
    return courant;
  }

  BQ.prechargeur = { init: init, rejouer: rejouer };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer);
  else demarrer();
})();
