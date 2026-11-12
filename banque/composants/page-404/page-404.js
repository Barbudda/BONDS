/* Page 404 : deux aides facultatives. Affiche l'adresse demandée dans le texte, et montre le
   bouton « page précédente » seulement s'il y a une page du même site où revenir.
   Sans JS, la page reste complète (accueil, recherche, liens).
   API : BQ.erreur.init(racine?) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  function monter(bloc) {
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
      if (chemin) chemin.textContent = texteInitial;
      if (retour) { retour.removeEventListener("click", reculer); retour.hidden = true; }
    };
  }

  function init(racine) {
    racine = racine || document;
    var blocs = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-erreur]"));
    if (racine.matches && racine.matches("[data-bq-erreur]")) blocs.unshift(racine);
    var nettoyages = blocs.map(monter);
    return { destroy: function () { nettoyages.forEach(function (n) { n(); }); } };
  }

  BQ.erreur = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
