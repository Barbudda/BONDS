/* Zoom hero. Deux rôles :
   1. Média (toujours) : point d'intérêt data-bq-point, teinte jusqu'au chargement, échec propre ;
      pour une <video> : lecture seulement à l'écran, coupée en mouvement réduit, bouton pause
      ajouté si elle dure plus de 5 s.
   2. Scroll (repli) : là où animation-timeline existe, le CSS fait tout. Sinon le script écrit
      --bq-zoom-hero-p (0 à 1) sur la section pendant qu'elle est épinglée.
   API : BQ.zoomHero.init(racine?, { natif, libelles: { pause, lecture } }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var NATIF = !!(window.CSS && CSS.supports && CSS.supports("animation-timeline: view()"));

  function preparerMedia(section, reduit, options) {
    var media = section.querySelector(".bq-zoom-hero__media");
    if (!media) return null;
    var cadre = section.querySelector(".bq-zoom-hero__cadre") || section;
    var img = media.querySelector("img");
    var video = media.querySelector("video");
    var defaire = [];
    function ecouter(cible, evt, fn) {
      cible.addEventListener(evt, fn);
      defaire.push(function () { cible.removeEventListener(evt, fn); });
    }

    var point = (img && img.getAttribute("data-bq-point")) || (video && video.getAttribute("data-bq-point")) ||
      media.getAttribute("data-bq-point") || section.getAttribute("data-bq-point");
    if (point) media.style.setProperty("--bq-zoom-hero-point", point);

    if (img) {
      ecouter(img, "load", function () { media.classList.remove("bq-zoom-hero__media--attente", "bq-zoom-hero__media--echec"); });
      ecouter(img, "error", function () {
        media.classList.remove("bq-zoom-hero__media--attente");
        media.classList.add("bq-zoom-hero__media--echec");
      });
      if (!img.complete) { if (!reduit) media.classList.add("bq-zoom-hero__media--attente"); }
      else if (!img.naturalWidth && img.getAttribute("src")) media.classList.add("bq-zoom-hero__media--echec");
    }

    if (video) {
      var libelles = options.libelles || {};
      var txtPause = libelles.pause || "Pause";
      var txtLecture = libelles.lecture || "Lecture";
      var arretVoulu = reduit; // en mouvement réduit, la vidéo ne part que si on le demande
      var aLecran = false;
      var bouton = section.querySelector("[data-bq-zoom-hero-pause]");
      var boutonCree = false;

      video.muted = true;
      if (reduit) { video.removeAttribute("autoplay"); video.pause(); }

      function jouer() {
        if (arretVoulu || !aLecran || document.hidden) { video.pause(); return; }
        if (!video.getAttribute("src") && !video.querySelector("source")) return; // emplacement vide
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      }
      function peindreBouton() {
        if (!bouton) return;
        bouton.textContent = arretVoulu ? txtLecture : txtPause;
        bouton.setAttribute("aria-pressed", arretVoulu ? "true" : "false");
      }
      function surClic() { arretVoulu = !arretVoulu; peindreBouton(); jouer(); }
      function brancherBouton() {
        if (!bouton) return;
        bouton.addEventListener("click", surClic);
        peindreBouton();
      }
      function verifierDuree() {
        if (bouton || !(video.duration > 5)) return;
        bouton = document.createElement("button");
        bouton.type = "button";
        bouton.className = "bq-zoom-hero__pause";
        bouton.setAttribute("data-bq-zoom-hero-pause", "");
        cadre.appendChild(bouton);
        boutonCree = true;
        brancherBouton();
      }
      brancherBouton();

      ecouter(video, "loadedmetadata", verifierDuree);
      ecouter(video, "loadeddata", function () { media.classList.add("bq-zoom-hero__media--video"); jouer(); });
      ecouter(video, "emptied", function () { media.classList.remove("bq-zoom-hero__media--video"); });
      ecouter(document, "visibilitychange", jouer);
      if (video.readyState >= 1) verifierDuree();
      if (video.readyState >= 2) media.classList.add("bq-zoom-hero__media--video");

      var io = null;
      if ("IntersectionObserver" in window) {
        io = new IntersectionObserver(function (entrees) {
          aLecran = entrees[entrees.length - 1].isIntersecting;
          jouer();
        });
        io.observe(media);
      } else {
        aLecran = true;
      }
      defaire.push(function () {
        if (io) io.disconnect();
        if (bouton) bouton.removeEventListener("click", surClic);
        if (boutonCree && bouton.parentNode) bouton.parentNode.removeChild(bouton);
      });
    }

    return function () {
      defaire.forEach(function (f) { f(); });
      media.classList.remove("bq-zoom-hero__media--attente", "bq-zoom-hero__media--echec", "bq-zoom-hero__media--video");
      if (point) media.style.removeProperty("--bq-zoom-hero-point");
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var vide = { destroy: function () {} };
    var sections = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-zoom-hero]"));
    if (racine.matches && racine.matches("[data-bq-zoom-hero]")) sections.unshift(racine);
    if (!sections.length) return vide;

    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Le média n'est préparé qu'une fois par section, même si init est rappelé (repli forcé).
    var marquees = [];
    var medias = sections.map(function (el) {
      if (el.hasAttribute("data-bq-zoom-hero-actif")) return null;
      el.setAttribute("data-bq-zoom-hero-actif", "");
      marquees.push(el);
      return preparerMedia(el, reduit, options);
    }).filter(Boolean);
    function libererMedias() {
      medias.forEach(function (f) { f(); });
      marquees.forEach(function (el) { el.removeAttribute("data-bq-zoom-hero-actif"); });
    }
    var sansScroll = { destroy: libererMedias };

    if (reduit) return sansScroll;
    if (NATIF && options.natif !== false) return sansScroll;
    if (!("IntersectionObserver" in window)) return sansScroll;

    var items = [];
    sections.forEach(function (el) {
      var cadre = el.querySelector(".bq-zoom-hero__cadre");
      if (!cadre || el.classList.contains("bq-zoom-hero--js")) return;
      el.classList.add("bq-zoom-hero--js");
      items.push({ el: el, cadre: cadre, haut: 0, course: 0, p: -1, visible: false });
    });
    if (!items.length) return sansScroll;

    var raf = 0;
    var attente = 0;
    var visibles = 0;

    function dessiner() {
      var sy = window.pageYOffset;
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (!it.visible) continue;
        var p = it.course > 0 ? (sy - it.haut) / it.course : 0;
        p = Math.round((p < 0 ? 0 : p > 1 ? 1 : p) * 10000) / 10000;
        if (p !== it.p) {
          it.p = p;
          it.el.style.setProperty("--bq-zoom-hero-p", p);
        }
      }
    }

    function mesurer() {
      attente = 0;
      var sy = window.pageYOffset;
      items.forEach(function (it) {
        it.haut = it.el.getBoundingClientRect().top + sy;
        it.course = it.el.offsetHeight - it.cadre.offsetHeight;
      });
      dessiner();
    }
    function planifier() {
      if (!attente) attente = requestAnimationFrame(mesurer);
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
        libererMedias();
        items.forEach(function (it) {
          it.el.classList.remove("bq-zoom-hero--js");
          it.el.style.removeProperty("--bq-zoom-hero-p");
        });
      }
    };
  }

  BQ.zoomHero = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
