/* Préchargeur : écran d'entrée dont le compteur 0 -> 100 suit le VRAI chargement (photos du
   premier écran chargées et décodées, polices via document.fonts.ready, événement load). Pas de
   faux délai au-delà de `min` (1,2 s au plus). Sortie en rideau, puis plus rien jusqu'à la fin
   de la session. Photos comptées : toute <img> qui n'est pas en loading="lazy", plus celles qui
   portent data-bq-prechargeur-attendre. [data-bq-prechargeur-detail] affiche « 3 / 7 ».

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

    var detail = el.querySelector("[data-bq-prechargeur-detail]");

    // Photos comptées : celles du premier écran, c'est-à-dire toutes les <img> qui ne sont pas
    // en loading="lazy" (plus celles marquées data-bq-prechargeur-attendre). Une photo compte
    // quand elle est chargée ET décodée : le rideau ne se lève jamais sur un cadre encore vide.
    // Une photo en échec compte aussi, pour ne pas bloquer l'entrée.
    var images = Array.prototype.filter.call(document.images, function (img) {
      if (el.contains(img)) return false;
      return img.loading !== "lazy" || img.hasAttribute("data-bq-prechargeur-attendre");
    });
    var total = images.length + 1;   // + 1 pour les polices
    var fait = 0;
    var photosFaites = 0;
    var toutesDecodees = !images.length;
    var charge = document.readyState === "complete";
    var termine = false;
    var ecoutes = [];

    function unDePlus() { fait++; }
    function ecrireDetail() {
      if (detail) detail.textContent = photosFaites + " / " + images.length;
    }
    images.forEach(function (img) {
      var fini = false;
      function surFin() {
        if (fini || termine) return;
        fini = true;
        fait++;
        photosFaites++;
        if (photosFaites === images.length) toutesDecodees = true;
        ecrireDetail();
      }
      function decoder() {
        if (img.naturalWidth) img.classList.remove("bq-prechargeur--echec");
        if (img.decode && img.naturalWidth) img.decode().then(surFin, surFin);
        else { echec(); }
      }
      // Photo en échec : comptée quand même, et cachée (le fond de son cadre reste).
      function echec() {
        img.classList.add("bq-prechargeur--echec");
        surFin();
      }
      // Une image marquée « attendre » mais différée est demandée tout de suite.
      if (img.loading === "lazy") img.loading = "eager";
      if (img.complete) { decoder(); return; }
      img.addEventListener("load", decoder);
      img.addEventListener("error", echec);
      ecoutes.push(function () {
        img.removeEventListener("load", decoder);
        img.removeEventListener("error", echec);
      });
    });
    ecrireDetail();
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      document.fonts.ready.then(function () { if (!termine) unDePlus(); }, function () { if (!termine) unDePlus(); });
    } else {
      unDePlus();
    }

    function surLoad() { charge = true; }
    window.addEventListener("load", surLoad);
    var garde = window.setTimeout(function () { charge = true; toutesDecodees = true; }, max);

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
      // 100 seulement quand la page est chargée et que les photos comptées sont décodées.
      var reel = charge && toutesDecodees ? 1 : Math.min(fait / total, 0.99);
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
