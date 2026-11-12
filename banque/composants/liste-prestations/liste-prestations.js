/* Liste de prestations : aide photo, facultative. Sans ce script la pièce marche déjà (photo cadrée au
   centre, ratio réservé, teinte d'attente). Avec lui : point d'intérêt lu dans data-bq-point,
   fondu une fois la photo chargée, teinte gardée si le fichier manque (jamais d'icône cassée).
   API : BQ.prestations.init(racine?, options?) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var RACINE = "[data-bq-prestations], .bq-prestations";
  var CADRE = ".bq-prestations__photo";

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

  function monter(bloc, options) {
    var cadres = Array.prototype.slice.call(bloc.querySelectorAll(CADRE));
    var nettoyages = cadres.map(function (c) { return suivre(c); }).filter(Boolean);
    return function () { nettoyages.forEach(function (n) { n(); }); };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var blocs = Array.prototype.slice.call(racine.querySelectorAll(RACINE));
    if (racine.matches && racine.matches(RACINE)) blocs.unshift(racine);
    var nettoyages = blocs.map(function (b) { return monter(b, options); });
    return { destroy: function () { nettoyages.forEach(function (n) { n(); }); } };
  }

  BQ.prestations = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
