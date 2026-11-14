/* Gabarit « atelier cosmique » : colle de page, rien d'autre.
   1. Cale l'en-tête fixe sous la barre des démos (inutile sur un vrai site).
   2. Médias facultatifs : un élément marqué data-gabarit-media="chemin" désigne un fichier de
      banque/media/ qui n'existe peut-être pas encore. Le chemin est essayé ici, hors de la page.
      - Image : elle a déjà un src de secours (un visuel dessiné pour le gabarit). Si le média
        charge, il remplace le secours ; la pièce qui porte l'image se reconstruit toute seule
        (toutes écoutent l'évènement load de leur image). S'il manque, rien ne change.
      - Vidéo du hero : pas de src dans le HTML. Si le fichier charge, la boucle vient se fondre
        sur la soie et un bouton pause apparaît ; sinon la soie reste seule.
      Sur un vrai site, on écrit le src directement dans le HTML et on supprime ce bloc.
   3. Bouton pause de la boucle du hero ; elle s'arrête aussi hors écran et onglet caché.
   4. Changement de thème dans la barre des démos : les pièces qui lisent des couleurs en
      JavaScript (soie, particules, encre, méduse) sont prévenues en touchant un attribut. */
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
      if (!chemin) return;
      if (el.tagName === "VIDEO") {
        // Mouvement réduit : pas de boucle, donc pas de vidéo à télécharger.
        if (!reduit) brancherBoucle(el, chemin);
        return;
      }
      var essai = new Image();
      essai.onload = function () {
        if (!essai.naturalWidth) return;
        el.removeAttribute("srcset");
        el.src = chemin;
        el.setAttribute("data-gabarit-charge", "");
      };
      essai.src = chemin;
    });
  }

  function brancherBoucle(video, chemin) {
    var hero = video.closest(".cosmos-hero");
    var bouton = hero && hero.querySelector(".cosmos-hero__pause");
    var enPause = false, aLecran = true;
    function ajuster() {
      if (!video.getAttribute("src")) return;
      if (!enPause && aLecran && !document.hidden) { var l = video.play(); if (l && l.catch) l.catch(function () {}); }
      else video.pause();
    }
    video.addEventListener("loadeddata", function () {
      if (hero) hero.classList.add("cosmos-hero--film");
      if (bouton) bouton.hidden = false;
      ajuster();
    });
    video.addEventListener("error", function () {
      video.removeAttribute("src");
      if (hero) hero.classList.remove("cosmos-hero--film");
      if (bouton) bouton.hidden = true;
    });
    if (bouton) bouton.addEventListener("click", function () {
      enPause = !enPause;
      bouton.setAttribute("aria-pressed", enPause ? "true" : "false");
      bouton.textContent = enPause ? "Relancer le fond" : "Mettre le fond en pause";
      ajuster();
    });
    document.addEventListener("visibilitychange", ajuster);
    if ("IntersectionObserver" in window && hero) {
      new IntersectionObserver(function (es) { aLecran = es[es.length - 1].isIntersecting; ajuster(); }).observe(hero);
    }
    video.preload = "auto";
    video.src = chemin;
  }

  function relayerTheme() {
    document.addEventListener("change", function (e) {
      if (!e.target.closest || !e.target.closest(".demo-barre")) return;
      setTimeout(function () {
        document.querySelectorAll("[data-bq-soie], [data-bq-particules], [data-bq-encre], [data-bq-meduse]").forEach(function (el) {
          el.setAttribute("data-gabarit-theme", String(Date.now()));
        });
      }, 600);
    });
  }

  function demarrer() {
    calerEntete();
    window.addEventListener("resize", calerEntete);
    // La barre des démos change de hauteur (passage à la ligne sur mobile).
    var barre = document.querySelector(".demo-barre");
    if (barre && window.ResizeObserver) new ResizeObserver(calerEntete).observe(barre);
    brancherMedias();
    relayerTheme();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer);
  else demarrer();
})();
