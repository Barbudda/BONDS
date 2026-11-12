/* Inclinaison : la carte penche de quelques degrés vers le curseur, un reflet suit, et tout
   revient à plat en douceur à la sortie. Boucle rAF par carte, arrêtée dès le repos.
   Photos : dans un cadre .bq-inclinaison__photo, data-bq-point devient object-position, la teinte
   tient la place jusqu'au chargement, une image qui échoue est cachée (aussi au tactile et en
   mouvement réduit, où la carte reste à plat).
   API : BQ.inclinaison.init(racine?, { max, lissage, perspective, reflet }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var VIDE = { destroy: function () {} };

  function nombre(el, attr, repli) {
    var v = parseFloat(el.getAttribute(attr));
    return isNaN(v) ? repli : v;
  }
  function choisir(a, b) { return a != null ? a : b; }
  function borner(v, min, max) { return Math.max(min, Math.min(max, v)); }

  /* Contrat photo des cadres d'une carte. Renvoie de quoi se débrancher. */
  function habiller(el, fondu) {
    var cadres = Array.prototype.slice.call(el.querySelectorAll(".bq-inclinaison__photo"));
    if (el.classList.contains("bq-inclinaison__photo")) cadres.unshift(el);
    var defaire = [];
    cadres.forEach(function (cadre) {
      if (cadre.hasAttribute("data-bq-inclinaison-suivi")) return;
      var img = cadre.querySelector("img");
      var point = (img && img.getAttribute("data-bq-point")) || cadre.getAttribute("data-bq-point");
      if (point) cadre.style.setProperty("--bq-inclinaison-point", point);
      if (!img) return;
      cadre.setAttribute("data-bq-inclinaison-suivi", "");
      function ok() { cadre.classList.remove("bq-inclinaison__photo--attente", "bq-inclinaison__photo--echec"); }
      function ko() {
        cadre.classList.remove("bq-inclinaison__photo--attente");
        cadre.classList.add("bq-inclinaison__photo--echec");
      }
      img.addEventListener("load", ok);
      img.addEventListener("error", ko);
      if (!img.complete) { if (fondu) cadre.classList.add("bq-inclinaison__photo--attente"); }
      else if (!img.naturalWidth && img.getAttribute("src")) ko();
      defaire.push(function () {
        img.removeEventListener("load", ok);
        img.removeEventListener("error", ko);
        cadre.classList.remove("bq-inclinaison__photo--attente", "bq-inclinaison__photo--echec");
        cadre.removeAttribute("data-bq-inclinaison-suivi");
      });
    });
    return function () { defaire.forEach(function (f) { f(); }); };
  }

  function monter(el, options) {
    // 6 degrés par défaut ; au-delà de 12 l'effet devient un gadget, on plafonne.
    var max = borner(nombre(el, "data-bq-inclinaison-max", choisir(options.max, 6)), 0, 12);
    var lissage = borner(nombre(el, "data-bq-inclinaison-lissage", choisir(options.lissage, 0.12)), 0.02, 1);
    var perspective = nombre(el, "data-bq-inclinaison-perspective", choisir(options.perspective, 900));
    var avecReflet = el.getAttribute("data-bq-inclinaison-reflet") !== "non" && options.reflet !== false;

    var reflet = null, tache = null;
    if (avecReflet) {
      reflet = document.createElement("span");
      reflet.className = "bq-inclinaison__reflet";
      reflet.setAttribute("aria-hidden", "true");
      tache = document.createElement("i");
      reflet.appendChild(tache);
      el.appendChild(reflet);
    }

    var rx = 0, ry = 0, lx = 0.5, ly = 0.5, o = 0;        // valeurs affichées
    var trx = 0, tryy = 0, tlx = 0.5, tly = 0.5, to = 0;  // cibles
    var rect = null;
    var raf = 0, dernier = 0;

    function ecrire() {
      var plat = Math.abs(rx) < 0.01 && Math.abs(ry) < 0.01;
      el.style.transform = plat ? "" :
        "perspective(" + perspective + "px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
      if (reflet) {
        reflet.style.opacity = o.toFixed(3);
        // La tache fait deux fois la carte : 50 % de sa taille = une carte entière.
        tache.style.transform = "translate3d(" + ((lx - 0.5) * 50).toFixed(2) + "%," + ((ly - 0.5) * 50).toFixed(2) + "%,0)";
      }
    }

    function boucle(t) {
      var dt = Math.max(0, Math.min((t - dernier) / 1000, 0.05));
      dernier = t;
      var k = 1 - Math.pow(1 - lissage, dt * 60);
      rx += (trx - rx) * k;
      ry += (tryy - ry) * k;
      lx += (tlx - lx) * k;
      ly += (tly - ly) * k;
      o += (to - o) * k;
      var arrive = Math.abs(trx - rx) < 0.01 && Math.abs(tryy - ry) < 0.01 && Math.abs(to - o) < 0.005 &&
        Math.abs(tlx - lx) < 0.002 && Math.abs(tly - ly) < 0.002;
      if (arrive) { rx = trx; ry = tryy; lx = tlx; ly = tly; o = to; }
      ecrire();
      raf = arrive ? 0 : requestAnimationFrame(boucle);
    }
    function lancer() {
      if (raf) return;
      dernier = performance.now();
      raf = requestAnimationFrame(boucle);
    }

    function surEntree(e) {
      if (e.pointerType === "touch") return;
      rect = el.getBoundingClientRect();
    }
    function surMouvement(e) {
      if (e.pointerType === "touch") return;
      if (!rect) rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var nx = borner((e.clientX - rect.left) / rect.width, 0, 1);
      var ny = borner((e.clientY - rect.top) / rect.height, 0, 1);
      // Le bord sous le curseur s'enfonce : la carte « regarde » le pointeur.
      tryy = (nx - 0.5) * 2 * max;
      trx = -(ny - 0.5) * 2 * max;
      tlx = nx;
      tly = ny;
      to = 1;
      lancer();
    }
    function surSortie() {
      trx = tryy = 0;
      to = 0;
      rect = null;
      lancer();
    }
    function invalider() { rect = null; }

    el.addEventListener("pointerenter", surEntree);
    el.addEventListener("pointermove", surMouvement, { passive: true });
    el.addEventListener("pointerleave", surSortie);
    el.addEventListener("pointercancel", surSortie);
    window.addEventListener("scroll", invalider, { passive: true, capture: true });
    window.addEventListener("resize", invalider);

    return function demonter() {
      el.removeEventListener("pointerenter", surEntree);
      el.removeEventListener("pointermove", surMouvement, { passive: true });
      el.removeEventListener("pointerleave", surSortie);
      el.removeEventListener("pointercancel", surSortie);
      window.removeEventListener("scroll", invalider, { passive: true, capture: true });
      window.removeEventListener("resize", invalider);
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      el.style.transform = "";
      if (reflet && reflet.parentNode) reflet.parentNode.removeChild(reflet);
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var els = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-inclinaison]"));
    if (racine.matches && racine.matches("[data-bq-inclinaison]")) els.unshift(racine);
    if (!els.length) return VIDE;
    var reduit = !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var demontages = els.map(function (el) { return habiller(el, !reduit); });
    var retour = {
      destroy: function () {
        demontages.forEach(function (d) { d(); });
        demontages = [];
      }
    };
    if (!window.matchMedia || !window.PointerEvent) return retour;
    if (reduit) return retour;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return retour;

    demontages = demontages.concat(els.map(function (el) { return monter(el, options); }));
    return retour;
  }

  BQ.inclinaison = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
