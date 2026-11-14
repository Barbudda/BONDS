/* Gabarit « planète vivante » : colle de page, rien d'autre.
   1. Cale l'en-tête fixe sous la barre des démos (inutile sur un vrai site).
   2. Médias facultatifs : un élément marqué data-gabarit-media="chemin" n'a pas de src dans le
      HTML, parce que le fichier n'existe peut-être pas encore dans banque/media/. Le chemin est
      essayé ici. Image absente : composants/photo garde sa teinte d'attente (le dégradé de ciel).
      Vidéo de rotation absente : l'île PNG qui pivote reste en place. Sur un vrai site, on écrit
      le src directement dans le HTML et on supprime ce bloc.
   3. Quand la vidéo de rotation a chargé, elle remplace l'île PNG (classe --film sur le socle). */
(function () {
  "use strict";

  function calerEntete() {
    var barre = document.querySelector(".demo-barre");
    var entete = document.querySelector(".bq-entete");
    if (entete) entete.style.setProperty("--bq-entete-haut", (barre ? barre.offsetHeight : 0) + "px");
  }

  function brancherMedias() {
    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.querySelectorAll("[data-gabarit-media]").forEach(function (el) {
      var chemin = el.getAttribute("data-gabarit-media");
      if (!chemin || el.getAttribute("src")) return;
      if (el.tagName === "VIDEO") {
        // Mouvement réduit : pas de rotation, donc pas de vidéo à télécharger.
        if (reduit) return;
        var socle = el.closest(".planete-vitrine__socle");
        el.addEventListener("loadeddata", function () { if (socle) socle.classList.add("planete-vitrine__socle--film"); });
        el.addEventListener("error", function () { if (socle) socle.classList.remove("planete-vitrine__socle--film"); });
        el.preload = "auto";
      }
      el.src = chemin;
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
