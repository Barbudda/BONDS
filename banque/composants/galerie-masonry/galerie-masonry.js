/* Galerie : visionneuse plein écran dans un <dialog> modal.
   Flèches gauche/droite, Début/Fin, Échap, focus retenu dans la visionneuse, focus rendu à la
   vignette affichée en dernier. Sans JS, chaque vignette reste un lien vers la grande image.
   Grande image, par ordre de priorité : data-bq-grande (sur le lien ou l'image), le href du lien,
   le plus grand candidat du srcset de la vignette, puis la vignette elle-même. La vignette est
   montrée tout de suite, la grande la remplace une fois chargée ; la suivante est préchargée.
   Vignettes : fondu au chargement, teinte gardée si un fichier manque (jamais d'icône cassée).
   API : BQ.galerie.init(racine?, { boucle, textes }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var FLECHE_G = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg>';
  var FLECHE_D = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5"/></svg>';

  /* Plus grand candidat d'un srcset (« a.jpg 640w, b.jpg 1920w » ou « a.jpg 1x, b.jpg 2x »). */
  function plusGrand(srcset) {
    var mieux = "", max = -1;
    (srcset || "").split(",").forEach(function (c) {
      var p = c.trim().split(/\s+/);
      var d = p[1] ? parseFloat(p[1]) : 1;
      if (p[0] && d > max) { max = d; mieux = p[0]; }
    });
    return mieux;
  }

  /* Adresse de la plus grande version disponible pour une vignette. */
  function grandeDe(lien, vignette) {
    var img = vignette && vignette.tagName === "IMG" ? vignette : null;
    var href = lien.getAttribute("href");
    var url = lien.getAttribute("data-bq-grande") || (img && img.getAttribute("data-bq-grande")) || (href && href.charAt(0) !== "#" ? href : "");
    if (url || !img) return url;
    var srcset = img.getAttribute("srcset");
    // <picture> : on prend le <source> que le navigateur a retenu (bon format), dans sa plus grande taille.
    if (img.parentNode && img.parentNode.tagName === "PICTURE" && img.currentSrc) {
      Array.prototype.forEach.call(img.parentNode.querySelectorAll("source"), function (s) {
        var set = s.getAttribute("srcset") || "";
        if (set.indexOf(img.currentSrc.split("/").pop()) > -1) srcset = set;
      });
    }
    return plusGrand(srcset) || img.currentSrc || img.getAttribute("src") || "";
  }

  /* Suit le chargement d'une vignette : data-bq-etat="attente|charge|echec" sur son lien. */
  function suivre(lien) {
    var img = lien.querySelector("img");
    if (!img) return null;
    var point = img.getAttribute("data-bq-point") || lien.getAttribute("data-bq-point");
    if (point) img.style.objectPosition = point;
    function charge() { lien.setAttribute("data-bq-etat", "charge"); }
    function echec() { lien.setAttribute("data-bq-etat", "echec"); }
    img.addEventListener("load", charge);
    img.addEventListener("error", echec);
    if (img.complete && img.naturalWidth) charge();
    else if (img.complete && img.getAttribute("src")) echec();
    else lien.setAttribute("data-bq-etat", "attente");
    return function () {
      img.removeEventListener("load", charge);
      img.removeEventListener("error", echec);
      lien.removeAttribute("data-bq-etat");
      if (point) img.style.objectPosition = "";
    };
  }

  function monter(galerie, options) {
    var suivis = Array.prototype.map.call(galerie.querySelectorAll(".bq-galerie__lien"), suivre).filter(Boolean);
    function finSuivi() { suivis.forEach(function (n) { n(); }); }
    if (!window.HTMLDialogElement) return finSuivi;
    var t = options.textes || {};
    var boucle = options.boucle != null ? options.boucle : galerie.getAttribute("data-bq-galerie-boucle") !== "non";
    var liens = [];
    var index = 0;
    var prechargee = null;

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
      var vignette = lien.querySelector("img") || lien.firstElementChild;
      var url = grandeDe(lien, vignette);
      var grand;
      scene.textContent = "";
      scene.removeAttribute("data-bq-etat");
      if (url) {
        grand = document.createElement("img");
        grand.alt = (vignette && vignette.getAttribute("alt")) || "";
        grand.decoding = "async";
        grand.addEventListener("load", function () { if (grand.parentNode === scene) scene.setAttribute("data-bq-etat", "charge"); });
        grand.addEventListener("error", function () { if (grand.parentNode === scene) scene.setAttribute("data-bq-etat", "echec"); });
        var petite = vignette && vignette.tagName === "IMG" && vignette.naturalWidth ? (vignette.currentSrc || vignette.src) : "";
        if (petite && petite !== url) {
          // La vignette, déjà en cache, s'affiche tout de suite ; la grande la remplace une fois arrivée.
          grand.src = petite;
          var pre = new Image();
          pre.onload = function () { if (grand.parentNode === scene) grand.src = url; };
          pre.src = url;
        } else {
          scene.setAttribute("data-bq-etat", "attente");
          grand.src = url;
        }
      } else if (vignette) {
        // Ni image ni grand format : on montre une copie de la vignette (dessin SVG, par exemple).
        grand = vignette.cloneNode(true);
      }
      if (grand) scene.appendChild(grand);
      // La suivante est préchargée : la flèche droite ne montre pas de blanc.
      var suivant = liens[(index + 1) % n];
      var urlSuivante = n > 1 && suivant ? grandeDe(suivant, suivant.querySelector("img")) : "";
      if (urlSuivante) { prechargee = new Image(); prechargee.src = urlSuivante; }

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
      prechargee = null;
      finSuivi();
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
