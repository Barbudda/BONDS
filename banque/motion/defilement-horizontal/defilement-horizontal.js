/* Défilement horizontal : sur grand écran, la section s'allonge de la largeur à parcourir, son
   cadre reste collé et la piste avance avec le scroll vertical. En dessous du seuil, ou avec le
   mouvement réduit, on laisse le scroll horizontal natif (scroll-snap) défini par le CSS.
   Photos : dans chaque cadre .bq-horizontal__photo, data-bq-point devient object-position, la
   teinte tient la place jusqu'au chargement, une image qui échoue est cachée. En mode épinglé,
   les photos de la piste sont demandées dès que la section arrive à l'écran, avant de glisser
   dans le champ. La piste est remesurée au chargement de chaque photo et sur bq:photos.
   API : BQ.horizontal.init(racine?, { min }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  /* Contrat photo d'un cadre. Renvoie de quoi se débrancher. */
  function photo(cadre, fondu, surCharge) {
    var img = cadre.querySelector("img");
    var point = (img && img.getAttribute("data-bq-point")) || cadre.getAttribute("data-bq-point");
    if (point) cadre.style.setProperty("--bq-horizontal-point", point);
    if (!img) return function () {};
    function ok() {
      cadre.classList.remove("bq-horizontal__photo--attente", "bq-horizontal__photo--echec");
      surCharge();
    }
    function ko() {
      cadre.classList.remove("bq-horizontal__photo--attente");
      cadre.classList.add("bq-horizontal__photo--echec");
    }
    img.addEventListener("load", ok);
    img.addEventListener("error", ko);
    if (!img.complete) { if (fondu) cadre.classList.add("bq-horizontal__photo--attente"); }
    else if (!img.naturalWidth && img.getAttribute("src")) ko();
    return function () {
      img.removeEventListener("load", ok);
      img.removeEventListener("error", ko);
      cadre.classList.remove("bq-horizontal__photo--attente", "bq-horizontal__photo--echec");
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var vide = { destroy: function () {} };
    var sections = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-horizontal]"));
    if (racine.matches && racine.matches("[data-bq-horizontal]")) sections.unshift(racine);
    if (!sections.length) return vide;

    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var planifier = function () {};
    var photos = [];
    sections.forEach(function (el) {
      Array.prototype.forEach.call(el.querySelectorAll(".bq-horizontal__photo"), function (cadre) {
        if (cadre.hasAttribute("data-bq-horizontal-suivi")) return;
        cadre.setAttribute("data-bq-horizontal-suivi", "");
        var retirer = photo(cadre, !reduit, function () { planifier(); });
        photos.push(function () { retirer(); cadre.removeAttribute("data-bq-horizontal-suivi"); });
      });
    });
    function libererPhotos() { photos.forEach(function (f) { f(); }); photos = []; }
    var statique = { destroy: libererPhotos };

    if (reduit) return statique;
    if (!("IntersectionObserver" in window)) return statique;

    var items = [];
    sections.forEach(function (el) {
      var cadre = el.querySelector(".bq-horizontal__cadre");
      var piste = el.querySelector(".bq-horizontal__piste");
      if (!cadre || !piste) return;
      var min = parseFloat(el.getAttribute("data-bq-horizontal-min"));
      items.push({
        el: el, cadre: cadre, piste: piste,
        jauge: el.querySelector(".bq-horizontal__jauge > span"),
        min: !isNaN(min) ? min : (options.min != null ? options.min : 800),
        epingle: false, visible: false, precharge: false,
        haut: 0, colle: 0, course: 0, distance: 0, x: null
      });
    });
    if (!items.length) return statique;

    var raf = 0;
    var attente = 0;
    var visibles = 0;

    function liberer(it) {
      it.epingle = false;
      it.x = null;
      it.el.classList.remove("bq-horizontal--epingle");
      it.el.style.removeProperty("--bq-horizontal-distance");
      it.piste.style.transform = "";
      if (it.jauge) it.jauge.style.transform = "";
    }

    function dessiner() {
      var sy = window.pageYOffset;
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (!it.epingle || !it.visible || it.course <= 0) continue;
        var p = (sy - it.haut + it.colle) / it.course;
        p = p < 0 ? 0 : p > 1 ? 1 : p;
        var x = Math.round(-p * it.distance * 10) / 10;
        if (x === it.x) continue;
        it.x = x;
        it.piste.style.transform = "translate3d(" + x + "px,0,0)";
        if (it.jauge) it.jauge.style.transform = "scaleX(" + p.toFixed(4) + ")";
      }
    }

    // Mesures : au chargement et à chaque changement de taille, jamais dans la boucle.
    function mesurer() {
      attente = 0;
      var sy = window.pageYOffset;
      var large = window.innerWidth;
      items.forEach(function (it) {
        var distance = large >= it.min ? it.piste.offsetWidth - it.cadre.clientWidth : 0;
        if (distance <= 0) {
          if (it.epingle) liberer(it);
          return;
        }
        it.epingle = true;
        it.distance = distance;
        it.cadre.scrollLeft = 0;
        it.el.classList.add("bq-horizontal--epingle");
        it.el.style.setProperty("--bq-horizontal-distance", distance + "px");
        it.haut = it.el.getBoundingClientRect().top + sy;
        it.colle = parseFloat(getComputedStyle(it.cadre).top) || 0;
        it.course = it.el.offsetHeight - it.cadre.offsetHeight;
        it.x = null;
      });
      dessiner();
    }
    planifier = function () {
      if (!attente) attente = requestAnimationFrame(mesurer);
    };

    // Épinglée et à l'écran : les photos encore « lazy » de la piste sont demandées maintenant,
    // pour être là avant de glisser dans le champ.
    function precharger(it) {
      if (it.precharge || !it.epingle) return;
      it.precharge = true;
      Array.prototype.forEach.call(it.piste.querySelectorAll("img[loading=lazy]"), function (img) { img.loading = "eager"; });
    }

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
          if (items[i].el === e.target) {
            items[i].visible = e.isIntersecting;
            if (e.isIntersecting) precharger(items[i]);
            break;
          }
        }
      });
      visibles = items.filter(function (it) { return it.visible; }).length;
      lancer();
    }, { rootMargin: "50% 0px 50% 0px" });

    // Clavier : un lien hors champ qui prend le focus ramène la page à la bonne hauteur.
    function surFocus(e) {
      var it = null;
      for (var i = 0; i < items.length; i++) {
        if (items[i].piste.contains(e.target)) { it = items[i]; break; }
      }
      if (!it || !it.epingle) return;
      try { if (!e.target.matches(":focus-visible")) return; } catch (err) { return; }
      var enfant = e.target;
      while (enfant && enfant.parentNode !== it.piste) enfant = enfant.parentNode;
      if (!enfant) return;
      var p = (enfant.offsetLeft + enfant.offsetWidth / 2 - it.cadre.clientWidth / 2) / it.distance;
      p = p < 0 ? 0 : p > 1 ? 1 : p;
      window.scrollTo(0, it.haut - it.colle + p * it.course);
    }

    items.forEach(function (it) {
      io.observe(it.el);
      it.piste.addEventListener("focusin", surFocus);
    });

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
          it.piste.removeEventListener("focusin", surFocus);
          liberer(it);
        });
      }
    };
  }

  BQ.horizontal = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
