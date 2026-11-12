/* Page 404 : deux aides facultatives. Affiche l'adresse demandée dans le texte, et montre le
   bouton « page précédente » seulement s'il y a une page du même site où revenir.
   Sans JS, la page reste complète (accueil, recherche, liens).
   Variante avec photo (.bq-erreur__photo) : point d'intérêt lu dans data-bq-point, fondu au
   chargement, teinte gardée si le fichier manque ; si la pièce « photo » est chargée
   (BQ.photo.mesurer), le ton sous le code est posé en data-bq-ton pour alléger le voile.
   API : BQ.erreur.init(racine?, { ton, zone }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  /* Suit une photo dans son cadre : data-bq-etat="attente|charge|echec" sur le cadre, point
     d'intérêt lu dans data-bq-point. Renvoie la fonction de nettoyage. */
  function suivre(cadre, apres) {
    var media = cadre.querySelector("img, video");
    if (!media) return null;
    var video = media.tagName === "VIDEO";
    var point = media.getAttribute("data-bq-point") || cadre.getAttribute("data-bq-point");
    if (point) media.style.objectPosition = point;
    function charge() { cadre.setAttribute("data-bq-etat", "charge"); if (apres) apres(media); }
    function echec() { cadre.setAttribute("data-bq-etat", "echec"); if (apres) apres(null); }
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
    options = options || {};
    var zone = options.zone || bloc.getAttribute("data-bq-erreur-zone") || "bas-gauche";
    var photo = null, minuteur = 0;
    function poserTon(media) {
      photo = media;
      var outil = options.ton !== false && window.BQ.photo && window.BQ.photo.mesurer;
      var m = outil && media && media.tagName === "IMG" ? outil(media, zone) : null;
      if (m) bloc.setAttribute("data-bq-ton", m.ton); else bloc.removeAttribute("data-bq-ton");
    }
    function remesurer() { clearTimeout(minuteur); minuteur = setTimeout(function () { if (photo) poserTon(photo); }, 200); }
    var cadre = bloc.querySelector(".bq-erreur__photo");
    var finPhoto = cadre ? suivre(cadre, poserTon) : null;
    if (finPhoto) { window.addEventListener("resize", remesurer); document.addEventListener("bq:photos", remesurer); }

    var chemin = bloc.querySelector("[data-bq-erreur-chemin]");
    var retour = bloc.querySelector("[data-bq-erreur-retour]");
    var texteInitial = chemin ? chemin.textContent : "";

    // En file:// le chemin est celui du disque : on garde le texte du HTML.
    if (chemin && /^https?:$/.test(location.protocol)) {
      var adresse = "";
      try { adresse = decodeURIComponent(location.pathname); } catch (e) { adresse = location.pathname; }
      // textContent : l'adresse vient du visiteur, elle n'est jamais interprétée comme du HTML.
      if (adresse && adresse !== "/") chemin.textContent = adresse.length > 80 ? adresse.slice(0, 77) + "…" : adresse;
    }

    var memeSite = false;
    try { memeSite = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) {}
    function reculer() { history.back(); }
    if (retour && memeSite && history.length > 1) {
      retour.hidden = false;
      retour.addEventListener("click", reculer);
    }

    return function () {
      clearTimeout(minuteur);
      if (finPhoto) {
        window.removeEventListener("resize", remesurer);
        document.removeEventListener("bq:photos", remesurer);
        finPhoto();
        bloc.removeAttribute("data-bq-ton");
      }
      if (chemin) chemin.textContent = texteInitial;
      if (retour) { retour.removeEventListener("click", reculer); retour.hidden = true; }
    };
  }

  function init(racine, options) {
    racine = racine || document;
    var blocs = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-erreur]"));
    if (racine.matches && racine.matches("[data-bq-erreur]")) blocs.unshift(racine);
    var nettoyages = blocs.map(function (b) { return monter(b, options); });
    return { destroy: function () { nettoyages.forEach(function (n) { n(); }); } };
  }

  BQ.erreur = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
