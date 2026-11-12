/* Hero plein cadre : film d'ambiance (vraie <video> avec poster) ou photo seule.
   - Bouton pause : le film se met en pause d'office si l'utilisateur a demandé moins d'animations,
     et quand le hero sort de l'écran. Sans film (photo seule, ou vidéo réduite à son poster), le
     bouton reste caché.
   - Photo : point d'intérêt lu dans data-bq-point, fondu au chargement, teinte gardée si le
     fichier manque.
   - Voile : si la pièce « photo » est chargée (BQ.photo.mesurer), le ton de la zone sous le texte
     est posé en data-bq-ton="clair|sombre" et le voile s'allège quand la photo le permet. Sinon
     le voile par défaut, calculé pour une photo blanche, reste en place.
   API : BQ.heroCadre.init(racine?, { textePause, texteLecture, ton, zone }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  function borne(v) { return Math.max(0, Math.min(1, v)); }

  /* Le texte posé sur le voile est-il clair ? (avec un thème sombre, le couple s'inverse) */
  function texteClair(el) {
    var couleur = getComputedStyle(el).color;
    var n = (couleur.match(/[\d.]+/g) || []).map(Number);
    if (n.length < 3) return true;
    var k = /^color\(/.test(couleur) ? 255 : 1;
    return (0.299 * n[0] + 0.587 * n[1] + 0.114 * n[2]) * k > 128;
  }

  function monter(hero, options) {
    var cadre = hero.querySelector(".bq-hero-cadre__media");
    var video = hero.querySelector("video");
    var image = cadre && cadre.querySelector("img");
    var contenu = hero.querySelector(".bq-hero-cadre__contenu");
    var bouton = hero.querySelector(".bq-hero-cadre__pause");
    var libelle = bouton && bouton.querySelector(".bq-hero-cadre__pause-texte");
    var textePause = options.textePause || hero.getAttribute("data-bq-hero-cadre-pause") || "Mettre le film en pause";
    var texteLecture = options.texteLecture || hero.getAttribute("data-bq-hero-cadre-lecture") || "Relancer le film";
    var arretVoulu = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var visible = true;
    var sonde = null, minuteur = 0;

    /* ---- Film ---------------------------------------------------------------------------- */
    function aUnFilm() { return !!video && !!(video.getAttribute("src") || video.querySelector("source")); }

    function appliquer() {
      var film = aUnFilm();
      if (bouton) bouton.hidden = !film;
      hero.classList.toggle("bq-hero-cadre--pause", film && arretVoulu);
      if (libelle) libelle.textContent = arretVoulu ? texteLecture : textePause;
      if (!film) return;
      if (arretVoulu || !visible) video.pause();
      else {
        var p = video.play();
        // Lecture refusée (économie d'énergie, réglage du navigateur) : l'état affiché suit.
        if (p && p.catch) p.catch(function () {
          if (!visible || !aUnFilm() || !video.paused) return;
          arretVoulu = true;
          hero.classList.add("bq-hero-cadre--pause");
          if (libelle) libelle.textContent = texteLecture;
        });
      }
    }
    function auClic() { arretVoulu = !arretVoulu; appliquer(); }
    if (bouton) bouton.addEventListener("click", auClic);

    var io = null;
    if (video && "IntersectionObserver" in window) {
      io = new IntersectionObserver(function (entrees) {
        visible = entrees[0].isIntersecting;
        appliquer();
      }, { threshold: 0.05 });
      io.observe(hero);
    }

    /* ---- Photo : point d'intérêt, état de chargement --------------------------------------- */
    var media = image || video;
    var point = media && (media.getAttribute("data-bq-point") || (cadre && cadre.getAttribute("data-bq-point")));
    if (point) media.style.objectPosition = point;

    function charge() { if (cadre) cadre.setAttribute("data-bq-etat", "charge"); mesurer(); }
    function echec() { if (cadre) cadre.setAttribute("data-bq-etat", "echec"); poserTon(null); }
    // Un film qui ne se charge pas laisse son poster ; sans poster, la teinte d'attente.
    function echecVideo() { if (!video.getAttribute("poster")) echec(); }
    if (image) {
      image.addEventListener("load", charge);
      image.addEventListener("error", echec);
      if (image.complete && image.naturalWidth) charge();
      else if (image.complete && image.getAttribute("src")) echec();
      else if (cadre) cadre.setAttribute("data-bq-etat", "attente");
    } else if (video) {
      video.addEventListener("error", echecVideo, true);
      video.addEventListener("loadeddata", charge);
    }

    /* ---- Ton de la zone sous le texte ------------------------------------------------------ */
    function zone() {
      var z = options.zone || hero.getAttribute("data-bq-hero-cadre-zone");
      if (z) return z;
      if (!contenu || !cadre) return "bas";
      var c = cadre.getBoundingClientRect(), t = contenu.getBoundingClientRect();
      if (!c.width || !c.height) return "bas";
      var x = borne((t.left - c.left) / c.width), y = borne((t.top - c.top) / c.height);
      var l = Math.min(1 - x, t.width / c.width), h = Math.min(1 - y, t.height / c.height);
      return [x, y, l, h].map(function (v) { return Math.round(borne(v) * 100); }).join(" ");
    }

    function poserTon(m) {
      if (!m) {
        hero.removeAttribute("data-bq-ton");
        hero.classList.remove("bq-hero-cadre--voile-leger");
        return;
      }
      hero.setAttribute("data-bq-ton", m.ton);
      var clair = texteClair(contenu || hero);
      hero.classList.toggle("bq-hero-cadre--voile-leger", clair ? m.ton === "sombre" : m.ton === "clair");
    }

    function mesurer() {
      var outil = options.ton !== false && window.BQ.photo && window.BQ.photo.mesurer;
      if (!outil) return poserTon(null);
      if (image) return poserTon(image.naturalWidth ? outil(image, zone()) : null);
      var poster = video && video.getAttribute("poster");
      if (!poster || !cadre) return poserTon(null);
      // Vidéo : on mesure son poster, posé invisible dans le cadre pour suivre le même recadrage.
      if (!sonde) {
        sonde = new Image();
        sonde.alt = "";
        sonde.setAttribute("aria-hidden", "true");
        sonde.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;visibility:hidden;pointer-events:none";
        sonde.addEventListener("load", function () { poserTon(outil(sonde, zone())); });
        sonde.addEventListener("error", function () { poserTon(null); });
        cadre.appendChild(sonde);
      }
      sonde.style.objectPosition = getComputedStyle(video).objectPosition;
      if (sonde.getAttribute("src") !== poster) sonde.src = poster;
      else if (sonde.complete && sonde.naturalWidth) poserTon(outil(sonde, zone()));
    }

    function plusTard() {
      clearTimeout(minuteur);
      minuteur = setTimeout(function () { appliquer(); mesurer(); }, 200);
    }
    window.addEventListener("resize", plusTard);
    document.addEventListener("bq:photos", plusTard);
    if (video) { video.addEventListener("loadedmetadata", plusTard); video.addEventListener("emptied", plusTard); }

    appliquer();
    if (!image) mesurer();

    return function () {
      clearTimeout(minuteur);
      window.removeEventListener("resize", plusTard);
      document.removeEventListener("bq:photos", plusTard);
      if (bouton) { bouton.removeEventListener("click", auClic); bouton.hidden = true; }
      if (io) io.disconnect();
      if (image) { image.removeEventListener("load", charge); image.removeEventListener("error", echec); }
      if (video) {
        video.removeEventListener("error", echecVideo, true);
        video.removeEventListener("loadeddata", charge);
        video.removeEventListener("loadedmetadata", plusTard);
        video.removeEventListener("emptied", plusTard);
      }
      if (sonde) sonde.remove();
      if (point) media.style.objectPosition = "";
      if (cadre) cadre.removeAttribute("data-bq-etat");
      hero.removeAttribute("data-bq-ton");
      hero.classList.remove("bq-hero-cadre--pause", "bq-hero-cadre--voile-leger");
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var heros = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-hero-cadre]"));
    if (racine.matches && racine.matches("[data-bq-hero-cadre]")) heros.unshift(racine);
    var nettoyages = heros.map(function (h) { return monter(h, options); });
    return { destroy: function () { nettoyages.forEach(function (n) { n(); }); } };
  }

  BQ.heroCadre = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
