/* Cartes empilées : l'empilement vient du CSS (position: sticky). Ce script réduit légèrement
   chaque carte à mesure que les suivantes viennent la recouvrir, et désactive l'empilement si
   une carte ne tient pas dans l'écran.
   Photos : dans chaque cadre .bq-empile__photo, data-bq-point devient object-position, la teinte
   tient la place jusqu'au chargement, une image qui échoue est cachée. La pile est remesurée au
   chargement de chaque photo et sur bq:photos.
   API : BQ.empile.init(racine?, { reduction }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  /* Contrat photo d'un cadre. Renvoie de quoi se débrancher. */
  function photo(cadre, fondu, surCharge) {
    var img = cadre.querySelector("img");
    var point = (img && img.getAttribute("data-bq-point")) || cadre.getAttribute("data-bq-point");
    if (point) cadre.style.setProperty("--bq-empile-point", point);
    if (!img) return function () {};
    function ok() {
      cadre.classList.remove("bq-empile__photo--attente", "bq-empile__photo--echec");
      surCharge();
    }
    function ko() {
      cadre.classList.remove("bq-empile__photo--attente");
      cadre.classList.add("bq-empile__photo--echec");
    }
    img.addEventListener("load", ok);
    img.addEventListener("error", ko);
    if (!img.complete) { if (fondu) cadre.classList.add("bq-empile__photo--attente"); }
    else if (!img.naturalWidth && img.getAttribute("src")) ko();
    return function () {
      img.removeEventListener("load", ok);
      img.removeEventListener("error", ko);
      cadre.classList.remove("bq-empile__photo--attente", "bq-empile__photo--echec");
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var vide = { destroy: function () {} };
    var piles = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-empile]"));
    if (racine.matches && racine.matches("[data-bq-empile]")) piles.unshift(racine);
    if (!piles.length) return vide;

    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var planifier = function () {};
    var photos = [];
    piles.forEach(function (el) {
      Array.prototype.forEach.call(el.querySelectorAll(".bq-empile__photo"), function (cadre) {
        if (cadre.hasAttribute("data-bq-empile-suivi")) return;
        cadre.setAttribute("data-bq-empile-suivi", "");
        var retirer = photo(cadre, !reduit, function () { planifier(); });
        photos.push(function () { retirer(); cadre.removeAttribute("data-bq-empile-suivi"); });
      });
    });
    function libererPhotos() { photos.forEach(function (f) { f(); }); photos = []; }
    var statique = { destroy: libererPhotos };

    if (reduit) return statique;
    if (!("IntersectionObserver" in window)) return statique;

    var items = [];
    piles.forEach(function (el) {
      var cartes = Array.prototype.slice.call(el.children).filter(function (c) {
        return c.classList.contains("bq-empile__carte");
      });
      if (cartes.length < 2) return;
      var red = parseFloat(el.getAttribute("data-bq-empile-reduction"));
      cartes.forEach(function (c, i) { c.style.setProperty("--bq-empile-i", i); });
      items.push({
        el: el, cartes: cartes,
        reduction: !isNaN(red) ? red : (options.reduction != null ? options.reduction : 0.05),
        seuils: [], echelles: [], plat: false, visible: false
      });
    });
    if (!items.length) return statique;

    var raf = 0;
    var attente = 0;
    var visibles = 0;

    function dessiner() {
      var sy = window.pageYOffset;
      for (var k = 0; k < items.length; k++) {
        var it = items[k];
        if (!it.visible || it.plat) continue;
        var n = it.cartes.length;
        // Profondeur d'une carte = nombre (fractionnaire) de cartes arrivées par-dessus.
        var profondeur = 0;
        for (var i = n - 1; i >= 0; i--) {
          var e = Math.round(Math.max(0.5, 1 - it.reduction * profondeur) * 10000) / 10000;
          if (e !== it.echelles[i]) {
            it.echelles[i] = e;
            it.cartes[i].style.transform = e === 1 ? "" : "scale(" + e + ")";
          }
          if (i > 0) {
            var a = it.seuils[i - 1];
            var b = it.seuils[i];
            var p = b > a ? (sy - a) / (b - a) : (sy >= b ? 1 : 0);
            profondeur += p < 0 ? 0 : p > 1 ? 1 : p;
          }
        }
      }
    }

    // Positions naturelles lues en neutralisant sticky et transform le temps de la mesure.
    function mesurer() {
      attente = 0;
      var vh = window.innerHeight;
      var sy = window.pageYOffset;
      items.forEach(function (it) {
        it.el.classList.remove("bq-empile--plat");
        var colles = it.cartes.map(function (c) { return parseFloat(getComputedStyle(c).top) || 0; });
        it.el.classList.add("bq-empile--mesure");
        var plat = false;
        it.seuils = it.cartes.map(function (c, i) {
          var r = c.getBoundingClientRect();
          if (r.height > vh - colles[i]) plat = true;
          return r.top + sy - colles[i];
        });
        it.el.classList.remove("bq-empile--mesure");
        it.plat = plat;
        it.echelles = [];
        if (plat) {
          it.el.classList.add("bq-empile--plat");
          it.cartes.forEach(function (c) { c.style.transform = ""; });
        }
      });
      dessiner();
    }
    planifier = function () {
      if (!attente) attente = requestAnimationFrame(mesurer);
    };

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
    document.addEventListener("bq:photos", planifier);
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
        document.removeEventListener("bq:photos", planifier);
        document.removeEventListener("visibilitychange", lancer);
        libererPhotos();
        items.forEach(function (it) {
          it.el.classList.remove("bq-empile--plat", "bq-empile--mesure");
          it.cartes.forEach(function (c) {
            c.style.transform = "";
            c.style.removeProperty("--bq-empile-i");
          });
        });
      }
    };
  }

  BQ.empile = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
