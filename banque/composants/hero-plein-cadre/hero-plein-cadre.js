/* Hero plein cadre : bouton pause du film d'ambiance.
   Met le film en pause d'office si l'utilisateur a demandé moins d'animations, et quand le hero
   sort de l'écran. API : BQ.heroCadre.init(racine?, { textePause, texteLecture }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  function monter(hero, options) {
    var video = hero.querySelector("video");
    var bouton = hero.querySelector(".bq-hero-cadre__pause");
    if (!bouton) return function () {};

    var libelle = bouton.querySelector(".bq-hero-cadre__pause-texte");
    var textePause = options.textePause || hero.getAttribute("data-bq-hero-cadre-pause") || "Mettre le film en pause";
    var texteLecture = options.texteLecture || hero.getAttribute("data-bq-hero-cadre-lecture") || "Relancer le film";
    var arretVoulu = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var visible = true;

    function appliquer() {
      var enPause = arretVoulu || !visible;
      hero.classList.toggle("bq-hero-cadre--pause", arretVoulu);
      if (libelle) libelle.textContent = arretVoulu ? texteLecture : textePause;
      if (!video) return;
      if (enPause) video.pause();
      else {
        var p = video.play();
        // Lecture refusée (économie d'énergie, réglage du navigateur) : l'état affiché suit.
        if (p && p.catch) p.catch(function () {
          arretVoulu = true;
          hero.classList.add("bq-hero-cadre--pause");
          if (libelle) libelle.textContent = texteLecture;
        });
      }
    }

    function auClic() { arretVoulu = !arretVoulu; appliquer(); }
    bouton.addEventListener("click", auClic);
    bouton.hidden = false;

    var io = null;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(function (entrees) {
        visible = entrees[0].isIntersecting;
        appliquer();
      }, { threshold: 0.05 });
      io.observe(hero);
    }
    appliquer();

    return function () {
      bouton.removeEventListener("click", auClic);
      if (io) io.disconnect();
      bouton.hidden = true;
      hero.classList.remove("bq-hero-cadre--pause");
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
