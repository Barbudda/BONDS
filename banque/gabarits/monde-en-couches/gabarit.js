/* Gabarit « monde en couches » : colle de page, rien d'autre.
   1. Cale l'en-tête fixe sous la barre des démos (inutile sur un vrai site).
   2. Médias facultatifs : une image marquée data-gabarit-media="chemin" n'a pas de src dans le
      HTML, parce que le fichier n'existe peut-être pas encore dans banque/media/. Le chemin est
      essayé ici. S'il manque, composants/photo garde la teinte d'attente de la couche : ciel en
      dégradé, montagnes en silhouette, rien pour le feuillage. Sur un vrai site, on écrit le src
      directement dans le HTML et on supprime ce bloc. */
(function () {
  "use strict";

  function calerEntete() {
    var barre = document.querySelector(".demo-barre");
    var entete = document.querySelector(".bq-entete");
    if (entete) entete.style.setProperty("--bq-entete-haut", (barre ? barre.offsetHeight : 0) + "px");
  }

  function brancherMedias() {
    document.querySelectorAll("img[data-gabarit-media]").forEach(function (img) {
      var chemin = img.getAttribute("data-gabarit-media");
      if (chemin && !img.getAttribute("src")) img.src = chemin;
    });
  }

  function demarrer() {
    calerEntete();
    window.addEventListener("resize", calerEntete);
    // La barre des démos change de hauteur (passage à la ligne sur mobile).
    var barre = document.querySelector(".demo-barre");
    if (barre && window.ResizeObserver) new ResizeObserver(calerEntete).observe(barre);
    brancherMedias();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer);
  else demarrer();
})();
