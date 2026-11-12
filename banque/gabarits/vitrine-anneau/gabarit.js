/* Gabarit « vitrine en anneau » : colle de page, rien d'autre.
   1. Cale l'en-tête fixe sous la barre des démos (inutile sur un vrai site).
   2. Relie l'anneau au panneau : à chaque `bq:anneau:change`, la première ligne du panneau
      (la planche) prend le nom, le prix, les tailles et la photo de la planche de devant, puis
      `BQ.look` relit ses lignes. Les pièces ne se connaissent pas : tout passe par l'évènement
      de l'une et l'API publique de l'autre. Les données de chaque planche sont écrites sur sa
      figure (`data-vitrine-id`, `data-vitrine-prix`, `data-vitrine-tailles`). */
(function () {
  "use strict";

  function calerEntete() {
    var barre = document.querySelector(".demo-barre");
    var haut = barre ? barre.offsetHeight : 0;
    document.documentElement.style.setProperty("--vitrine-barre", haut + "px");
    var entete = document.querySelector(".bq-entete");
    if (entete) entete.style.setProperty("--bq-entete-haut", haut + "px");
  }

  function relier(anneau, look) {
    var ligne = look.querySelector("[data-vitrine-ligne]");
    if (!ligne) return;
    var nomEl = ligne.querySelector(".bq-look__nom");
    var prixEl = ligne.querySelector(".bq-look__prix");
    var vignette = ligne.querySelector(".bq-look__vignette img");
    var courant = ligne.getAttribute("data-bq-look-id");

    // L'anneau clone ses figures pour se remplir : on ne garde que la première de chaque planche.
    function figures() {
      var vues = {}, liste = [];
      anneau.querySelectorAll(".bq-anneau__corps[data-vitrine-id]").forEach(function (f) {
        var id = f.getAttribute("data-vitrine-id");
        if (!vues[id]) { vues[id] = true; liste.push(f); }
      });
      return liste;
    }
    function photo(f) {
      var img = f && f.querySelector("img");
      if (img && vignette) vignette.src = img.currentSrc || img.src;
    }
    function figureCourante() {
      return figures().filter(function (f) { return f.getAttribute("data-vitrine-id") === courant; })[0];
    }

    anneau.addEventListener("bq:anneau:change", function (e) {
      var f = figures()[e.detail.index];
      if (!f || f.getAttribute("data-vitrine-id") === courant) return;
      courant = f.getAttribute("data-vitrine-id");
      ligne.setAttribute("data-bq-look-id", courant);
      ligne.setAttribute("data-bq-look-prix", f.getAttribute("data-vitrine-prix"));
      ligne.setAttribute("data-bq-look-options", f.getAttribute("data-vitrine-tailles") || "[]");
      if (nomEl) nomEl.textContent = e.detail.nom || f.getAttribute("data-bq-anneau-nom");
      if (prixEl) prixEl.textContent = ""; // vide : la pièce l'écrit au format de la langue
      photo(f);
      if (typeof BQ !== "undefined" && BQ.look) BQ.look.init(look).rafraichir();
    });

    // « Mes photos » : la vignette de la planche suit la photo posée sur l'anneau.
    document.addEventListener("bq:photos", function () {
      setTimeout(function () { photo(figureCourante()); }, 0);
    });
  }

  function demarrer() {
    calerEntete();
    window.addEventListener("resize", calerEntete);
    var barre = document.querySelector(".demo-barre");
    if (barre && window.ResizeObserver) new ResizeObserver(calerEntete).observe(barre);
    var anneau = document.getElementById("ratelier"), look = document.getElementById("look");
    if (anneau && look) relier(anneau, look);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer);
  else demarrer();
})();
