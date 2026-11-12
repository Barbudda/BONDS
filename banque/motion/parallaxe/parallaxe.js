/* Parallaxe légère : data-bq-parallaxe="0.2" retient 20 % du défilement (l'élément paraît plus
   loin), une valeur négative le fait devancer la page (il paraît plus près).
   Si le navigateur gère animation-timeline : view(), le CSS fait tout et aucune boucle ne tourne.
   Photos : dans .bq-parallaxe__cadre, le débord de l'image est calculé en CSS à partir de la
   vitesse (jamais de bord visible). Le script pose data-bq-point en object-position, garde la
   teinte du cadre jusqu'au chargement et cache une image qui échoue.
   API : BQ.parallaxe.init(racine?, { natif }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var NATIF = !!(window.CSS && CSS.supports && CSS.supports("animation-timeline: view()"));

  /* Contrat photo sur un élément <img> ou <video> animé. Renvoie de quoi se débrancher. */
  function photo(el, fondu, surCharge) {
    var tag = el.tagName;
    if (tag !== "IMG" && tag !== "VIDEO") return null;
    var cadre = el.closest ? el.closest(".bq-parallaxe__cadre") : null;
    var point = el.getAttribute("data-bq-point") || (cadre && cadre.getAttribute("data-bq-point"));
    if (point) el.style.objectPosition = point;
    if (tag !== "IMG") return null;
    function ok() {
      el.classList.remove("bq-parallaxe--attente", "bq-parallaxe--echec");
      if (surCharge) surCharge();
    }
    function ko() {
      el.classList.remove("bq-parallaxe--attente");
      el.classList.add("bq-parallaxe--echec");
    }
    el.addEventListener("load", ok);
    el.addEventListener("error", ko);
    if (!el.complete) { if (fondu && cadre) el.classList.add("bq-parallaxe--attente"); }
    else if (!el.naturalWidth && el.getAttribute("src")) ko();
    return function () {
      el.removeEventListener("load", ok);
      el.removeEventListener("error", ko);
      el.classList.remove("bq-parallaxe--attente", "bq-parallaxe--echec");
      if (point) el.style.objectPosition = "";
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var vide = { destroy: function () {} };
    var elements = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-parallaxe]"));
    if (racine.matches && racine.matches("[data-bq-parallaxe]")) elements.unshift(racine);
    if (!elements.length) return vide;

    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var planifier = function () {};
    var photos = [];
    elements.forEach(function (el) {
      // L'élément animé est la photo elle-même, ou un bloc libre (figure) qui en contient.
      var cibles = el.tagName === "IMG" || el.tagName === "VIDEO" ? [el] : Array.prototype.slice.call(el.querySelectorAll("img"));
      cibles.forEach(function (c) {
        var retirer = photo(c, !reduit, function () { planifier(); });
        if (retirer) photos.push(retirer);
      });
    });
    function liberer() { photos.forEach(function (retirer) { retirer(); }); }
    if (reduit) return { destroy: liberer };

    var items = elements.map(function (el) {
      var v = parseFloat(el.getAttribute("data-bq-parallaxe"));
      var pose = !isNaN(v);
      if (!pose && isNaN(parseFloat(getComputedStyle(el).getPropertyValue("--bq-parallaxe-vitesse")))) {
        // Attribut vide et aucune vitesse en CSS : on écrit le défaut.
        v = 0.2;
        pose = true;
      }
      // La vitesse doit exister en CSS : le débord de la photo dans son cadre en est déduit.
      if (pose) el.style.setProperty("--bq-parallaxe-vitesse", v);
      return { el: el, v: pose ? v : 0.2, pose: pose, force: 1, haut: 0, h: 0, y: 0, visible: false };
    });

    function nettoyer() {
      liberer();
      items.forEach(function (it) {
        it.el.classList.remove("bq-parallaxe");
        it.el.style.translate = "";
        if (it.pose) it.el.style.removeProperty("--bq-parallaxe-vitesse");
      });
    }

    // Chemin 1 : scroll-driven natif, le compositeur s'en charge.
    if (NATIF && options.natif !== false) {
      items.forEach(function (it) { it.el.classList.add("bq-parallaxe"); });
      return { destroy: nettoyer };
    }

    // Chemin 2 : boucle rAF, uniquement tant qu'un élément est à l'écran.
    var vh = 0;
    var raf = 0;
    var attente = 0;
    var visibles = 0;

    function dessiner() {
      var sy = window.pageYOffset;
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (!it.visible) continue;
        var centre = it.haut + it.h / 2 - sy - vh / 2;
        var y = Math.round(-centre * it.v * it.force * 10) / 10;
        if (y !== it.y) {
          it.y = y;
          it.el.style.translate = "0 " + y + "px";
        }
      }
    }

    // Toutes les lectures de mise en page sont ici, jamais dans la boucle.
    function mesurer() {
      attente = 0;
      vh = window.innerHeight;
      var sy = window.pageYOffset;
      items.forEach(function (it) {
        var r = it.el.getBoundingClientRect();
        var cs = getComputedStyle(it.el);
        it.haut = r.top + sy - it.y;
        it.h = r.height;
        var force = parseFloat(cs.getPropertyValue("--bq-parallaxe-force"));
        it.force = isNaN(force) ? 1 : force;
        if (!it.pose) {
          var v = parseFloat(cs.getPropertyValue("--bq-parallaxe-vitesse"));
          it.v = isNaN(v) ? 0.2 : v;
        }
      });
      dessiner();
    }
    // Rappelée au chargement de chaque photo (une image libre change de hauteur) et sur bq:photos.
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
    }, { rootMargin: "25% 0px 25% 0px" });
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
        nettoyer();
      }
    };
  }

  BQ.parallaxe = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
