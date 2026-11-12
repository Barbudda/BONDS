/* Galerie : visionneuse plein écran dans un <dialog> modal.
   Flèches gauche/droite, Début/Fin, Échap, focus retenu dans la visionneuse, focus rendu à la
   vignette affichée en dernier. Sans JS, chaque vignette reste un lien vers la grande image.
   API : BQ.galerie.init(racine?, { boucle, textes }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var FLECHE_G = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg>';
  var FLECHE_D = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5"/></svg>';

  function monter(galerie, options) {
    if (!window.HTMLDialogElement) return function () {};
    var t = options.textes || {};
    var boucle = options.boucle != null ? options.boucle : galerie.getAttribute("data-bq-galerie-boucle") !== "non";
    var liens = [];
    var index = 0;

    var vue = document.createElement("dialog");
    vue.className = "bq-galerie-vue";
    vue.setAttribute("aria-label", galerie.getAttribute("data-bq-galerie-titre") || t.titre || "Visionneuse de la galerie");
    vue.innerHTML =
      '<div class="bq-galerie-vue__barre">' +
        '<p class="bq-galerie-vue__compteur" aria-live="polite"></p>' +
        '<button type="button" class="bq-galerie-vue__bouton" data-role="fermer">' + (t.fermer || "Fermer") + '</button>' +
      '</div>' +
      '<figure class="bq-galerie-vue__scene"></figure>' +
      '<div class="bq-galerie-vue__pied">' +
        '<p class="bq-galerie-vue__legende"></p>' +
        '<div class="bq-galerie-vue__nav">' +
          '<button type="button" class="bq-galerie-vue__bouton" data-role="precedent">' + FLECHE_G + '<span>' + (t.precedent || "Précédente") + '</span></button>' +
          '<button type="button" class="bq-galerie-vue__bouton" data-role="suivant"><span>' + (t.suivant || "Suivante") + '</span>' + FLECHE_D + '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(vue);

    var scene = vue.querySelector(".bq-galerie-vue__scene");
    var compteur = vue.querySelector(".bq-galerie-vue__compteur");
    var legende = vue.querySelector(".bq-galerie-vue__legende");
    var bPrec = vue.querySelector('[data-role="precedent"]');
    var bSuiv = vue.querySelector('[data-role="suivant"]');
    var bFermer = vue.querySelector('[data-role="fermer"]');

    function relever() { liens = Array.prototype.slice.call(galerie.querySelectorAll(".bq-galerie__lien")); }

    function afficher(i) {
      var n = liens.length;
      if (!n) return;
      index = boucle ? (i + n) % n : Math.min(n - 1, Math.max(0, i));
      var lien = liens[index];
      var vignette = lien.firstElementChild;
      var href = lien.getAttribute("href");
      var grand;
      if (href && href.charAt(0) !== "#") {
        grand = document.createElement("img");
        grand.src = href;
        grand.alt = (vignette && vignette.getAttribute("alt")) || "";
      } else if (vignette) {
        // Pas de grand format : on montre la vignette elle-même (cas des démos en SVG).
        grand = vignette.cloneNode(true);
      }
      scene.textContent = "";
      if (grand) scene.appendChild(grand);

      var item = lien.closest(".bq-galerie__item");
      var source = item && item.querySelector(".bq-galerie__legende");
      legende.innerHTML = source ? source.innerHTML : "";
      compteur.textContent = (index + 1) + " / " + n;
      bPrec.disabled = !boucle && index === 0;
      bSuiv.disabled = !boucle && index === n - 1;
    }

    function ouvrir(i) {
      relever();
      afficher(i);
      if (!vue.open) vue.showModal();
      bFermer.focus();
    }

    function auClicGalerie(e) {
      var lien = e.target.closest(".bq-galerie__lien");
      if (!lien || !galerie.contains(lien)) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return; // ouverture dans un onglet
      e.preventDefault();
      relever();
      ouvrir(liens.indexOf(lien));
    }

    function auClicVue(e) {
      var b = e.target.closest("[data-role]");
      if (!b) return;
      var role = b.getAttribute("data-role");
      if (role === "fermer") vue.close();
      else afficher(index + (role === "suivant" ? 1 : -1));
    }

    function auClavier(e) {
      if (e.key === "ArrowRight") { e.preventDefault(); afficher(index + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); afficher(index - 1); }
      else if (e.key === "Home") { e.preventDefault(); afficher(0); }
      else if (e.key === "End") { e.preventDefault(); afficher(liens.length - 1); }
      else if (e.key === "Tab") {
        // Le dialog modal retient déjà le focus ; cette boucle évite la sortie vers la barre du navigateur.
        var actifs = Array.prototype.filter.call(vue.querySelectorAll("button"), function (b) { return !b.disabled; });
        var premier = actifs[0], dernier = actifs[actifs.length - 1];
        if (e.shiftKey && document.activeElement === premier) { e.preventDefault(); dernier.focus(); }
        else if (!e.shiftKey && document.activeElement === dernier) { e.preventDefault(); premier.focus(); }
      }
    }

    function aLaFermeture() {
      scene.textContent = "";
      var lien = liens[index];
      if (lien) lien.focus();
    }

    galerie.addEventListener("click", auClicGalerie);
    vue.addEventListener("click", auClicVue);
    vue.addEventListener("keydown", auClavier);
    vue.addEventListener("close", aLaFermeture);

    return function () {
      galerie.removeEventListener("click", auClicGalerie);
      if (vue.open) vue.close();
      vue.remove();
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var galeries = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-galerie]"));
    if (racine.matches && racine.matches("[data-bq-galerie]")) galeries.unshift(racine);
    var nettoyages = galeries.map(function (g) { return monter(g, options); });
    return { destroy: function () { nettoyages.forEach(function (n) { n(); }); } };
  }

  BQ.galerie = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
