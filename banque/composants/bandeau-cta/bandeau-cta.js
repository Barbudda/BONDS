/* Bandeau d'appel à l'action : aide photo, facultative. Sans ce script la pièce marche déjà (photo cadrée au
   centre, ratio réservé, teinte d'attente). Avec lui : point d'intérêt lu dans data-bq-point,
   fondu une fois la photo chargée, teinte gardée si le fichier manque (jamais d'icône cassée), et, si la pièce « photo » est chargée
   (BQ.photo.mesurer), ton de la photo posé en data-bq-ton="clair|sombre" pour alléger le voile.
   API : BQ.cta.init(racine?, options?) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var RACINE = "[data-bq-cta], .bq-cta";
  var CADRE = ".bq-cta__fond";

  /* Suit une photo dans son cadre : data-bq-etat="attente|charge|echec" sur le cadre. */
  function suivre(cadre, apres) {
    var media = cadre.querySelector("img, video");
    if (!media) return null;
    var video = media.tagName === "VIDEO";
    var point = media.getAttribute("data-bq-point") || cadre.getAttribute("data-bq-point");
    if (point) media.style.objectPosition = point;

    function charge() { cadre.setAttribute("data-bq-etat", "charge"); if (apres) apres(media); }
    function echec() { cadre.setAttribute("data-bq-etat", "echec"); }
    var evt = video ? "loadeddata" : "load";
    media.addEventListener(evt, charge);
    media.addEventListener("error", echec);
    if (video || (media.complete && media.naturalWidth)) charge();
    else if (media.complete && media.getAttribute("src")) echec();
    else cadre.setAttribute("data-bq-etat", "attente");

    return function () {
      media.removeEventListener(evt, charge);
      media.removeEventListener("error", echec);
      cadre.removeAttribute("data-bq-etat");
      if (point) media.style.objectPosition = "";
    };
  }

  /* Ton de la photo sous le texte : seulement si BQ.photo est là et si les pixels sont lisibles
     (même origine ou CORS). Sinon l'attribut est retiré et le voile par défaut reste. */
  function mesurerTon(bloc, media, zone) {
    var m = media.tagName === "IMG" && window.BQ.photo && window.BQ.photo.mesurer ? window.BQ.photo.mesurer(media, zone) : null;
    if (m) bloc.setAttribute("data-bq-ton", m.ton); else bloc.removeAttribute("data-bq-ton");
  }

  function monter(bloc, options) {
    var cadres = Array.prototype.slice.call(bloc.querySelectorAll(CADRE));
    var zone = options.zone || bloc.getAttribute("data-bq-cta-zone") || "tout";
    var medias = [];
    var nettoyages = cadres.map(function (c) {
      return suivre(c, options.ton === false ? null : function (media) {
        if (medias.indexOf(media) < 0) medias.push(media);
        mesurerTon(bloc, media, zone);
      });
    }).filter(Boolean);
    // Le recadrage change avec la largeur : on remesure, sans se presser.
    var minuteur = 0;
    function remesurer() {
      clearTimeout(minuteur);
      minuteur = setTimeout(function () { medias.forEach(function (m) { mesurerTon(bloc, m, zone); }); }, 200);
    }
    window.addEventListener("resize", remesurer);
    document.addEventListener("bq:photos", remesurer);
    return function () {
      clearTimeout(minuteur);
      window.removeEventListener("resize", remesurer);
      document.removeEventListener("bq:photos", remesurer);
      nettoyages.forEach(function (n) { n(); });
      bloc.removeAttribute("data-bq-ton");
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var blocs = Array.prototype.slice.call(racine.querySelectorAll(RACINE));
    if (racine.matches && racine.matches(RACINE)) blocs.unshift(racine);
    var nettoyages = blocs.map(function (b) { return monter(b, options); });
    return { destroy: function () { nettoyages.forEach(function (n) { n(); }); } };
  }

  BQ.cta = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
