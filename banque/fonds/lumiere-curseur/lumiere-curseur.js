/* Lumière au curseur : met à jour --bq-lumiere-x et --bq-lumiere-y sur l'élément, en rAF, avec
   un peu d'inertie. La boucle ne tourne que pendant que le halo se déplace. Rien ne se passe au
   tactile ni en mouvement réduit : le CSS garde le halo à sa place de repos.
   API : BQ.lumiere.init(racine?, { inertie, reposX, reposY }) -> { destroy }
   Attributs : data-bq-lumiere-inertie, data-bq-lumiere-repos-x, data-bq-lumiere-repos-y.
   Sur photo (data-bq-lumiere="photo" et une <img class="bq-lumiere__photo">) : le script reprend
   data-bq-point pour le cadrage et retire la photo si elle ne charge pas. Aucun pixel n'est lu. */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var ATTR = "data-bq-lumiere";
  var vivants = new WeakMap();
  var RIEN = { destroy: function () {} };

  function nombre(el, options, cle, option, defaut) {
    var a = el.getAttribute(ATTR + "-" + cle);
    var v = a !== null && a !== "" ? parseFloat(a) : options[option];
    return typeof v === "number" && isFinite(v) ? v : defaut;
  }

  function monter(el, options) {
    var ancien = vivants.get(el);
    if (ancien) ancien.destroy();

    // Photo sous le halo : cadrage par data-bq-point, retrait propre si elle ne charge pas.
    var media = el.querySelector(".bq-lumiere__photo");
    function surErreur() { el.classList.add("bq-lumiere--echec"); }
    function surCharge() { el.classList.remove("bq-lumiere--echec"); }
    if (media) {
      var point = media.getAttribute("data-bq-point") || el.getAttribute("data-bq-point");
      if (point) el.style.setProperty("--bq-lumiere-point", point);
      media.addEventListener("error", surErreur);
      media.addEventListener("load", surCharge);
      if (media.complete && !media.naturalWidth && media.getAttribute("src")) surErreur();
    }
    function lacherMedia() {
      if (!media) return;
      media.removeEventListener("error", surErreur);
      media.removeEventListener("load", surCharge);
      el.classList.remove("bq-lumiere--echec");
      el.style.removeProperty("--bq-lumiere-point");
    }

    var souris = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!souris || reduit) {
      if (!media) return RIEN;
      var fixe = { destroy: function () { lacherMedia(); vivants.delete(el); } };
      vivants.set(el, fixe);
      return fixe;
    }

    var raf = 0, cadre = null, aMesurer = true, pret = false, dedans = false;
    var px = 0, py = 0, cx = 0, cy = 0;

    function image() {
      raf = 0;
      // lecture de la géométrie d'abord, écriture des variables ensuite
      if (aMesurer || !cadre) { cadre = el.getBoundingClientRect(); aMesurer = false; }
      var inertie = Math.min(1, Math.max(0.01, nombre(el, options, "inertie", "inertie", 0.12)));
      var reposX = cadre.width * nombre(el, options, "repos-x", "reposX", 30) / 100;
      var reposY = cadre.height * nombre(el, options, "repos-y", "reposY", 25) / 100;
      var tx = dedans ? px - cadre.left : reposX;
      var ty = dedans ? py - cadre.top : reposY;
      if (!pret) { cx = reposX; cy = reposY; pret = true; }
      cx += (tx - cx) * inertie;
      cy += (ty - cy) * inertie;
      el.style.setProperty("--bq-lumiere-x", cx.toFixed(1) + "px");
      el.style.setProperty("--bq-lumiere-y", cy.toFixed(1) + "px");
      if (Math.abs(tx - cx) + Math.abs(ty - cy) > 0.3) raf = requestAnimationFrame(image);
    }
    function demander() { if (!raf) raf = requestAnimationFrame(image); }

    function surMouvement(e) {
      if (e.pointerType === "touch") return;
      px = e.clientX; py = e.clientY;
      dedans = true;
      aMesurer = true;
      demander();
    }
    // Le pointeur sort : le halo retourne doucement à sa place de repos.
    function surSortie() {
      dedans = false;
      aMesurer = true;
      demander();
    }

    el.addEventListener("pointermove", surMouvement, { passive: true });
    el.addEventListener("pointerleave", surSortie);

    var instance = {
      destroy: function () {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        el.removeEventListener("pointermove", surMouvement);
        el.removeEventListener("pointerleave", surSortie);
        el.style.removeProperty("--bq-lumiere-x");
        el.style.removeProperty("--bq-lumiere-y");
        lacherMedia();
        vivants.delete(el);
      }
    };
    vivants.set(el, instance);
    return instance;
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var elements = Array.prototype.slice.call(racine.querySelectorAll("[" + ATTR + "]"));
    if (racine.matches && racine.matches("[" + ATTR + "]")) elements.unshift(racine);
    var instances = elements.map(function (el) { return monter(el, options); });
    return { destroy: function () { instances.forEach(function (i) { i.destroy(); }); } };
  }

  BQ.lumiere = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
