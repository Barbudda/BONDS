/* Carte produit : choix de couleur (nom affiché, photo ou teinte du visuel mise à jour) et
   bouton d'ajout avec ses états (en cours, ajouté, échec). Le panier lui-même n'est pas ici :
   brancher options.ajouter(detail) -> Promise, ou écouter l'événement bq:produit:ajout.
   Photos : une photo par couleur (data-bq-produit-image sur le radio, -srcset, -alt et
   -image-survol en option). Elles sont préchargées à la première approche de la carte, et la
   photo en place ne cède la sienne qu'une fois la nouvelle arrivée : jamais de blanc. Point
   d'intérêt lu dans data-bq-point, fondu au chargement, fond gardé si un fichier manque.
   API : BQ.produit.init(racine?, { ajouter, dureeConfirmation, textes, precharge }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  function monter(carte, options) {
    var t = options.textes || {};
    var visuel = carte.querySelector(".bq-produit__visuel");
    var image = visuel && visuel.querySelector("img:not(.bq-produit__survol)");
    var survol = visuel && visuel.querySelector("img.bq-produit__survol");
    var gardees = [], jeton = 0, prechargeFaite = false, io = null;
    var precharge = options.precharge || carte.getAttribute("data-bq-produit-precharge") || "approche";
    var choisie = carte.querySelector(".bq-produit__couleur-choisie");
    var bouton = carte.querySelector(".bq-produit__ajout");
    var etat = carte.querySelector(".bq-produit__etat");
    var nomEl = carte.querySelector(".bq-produit__nom");
    var nom = nomEl ? nomEl.textContent.trim() : "";
    var libelleInitial = bouton ? bouton.textContent : "";
    var minuteur = 0, enCours = false, detruit = false;

    function radioCoche() { return carte.querySelector(".bq-produit__couleur input:checked"); }
    function nomCouleur(radio) {
      if (!radio) return "";
      var n = radio.parentNode.querySelector(".bq-produit__couleur-nom");
      return n ? n.textContent.trim() : radio.value;
    }

    /* ---- Photos ---------------------------------------------------------------------------- */
    var point = image && (image.getAttribute("data-bq-point") || visuel.getAttribute("data-bq-point"));
    if (point) { image.style.objectPosition = point; if (survol) survol.style.objectPosition = point; }
    function charge() { visuel.setAttribute("data-bq-etat", "charge"); }
    function echec() { visuel.setAttribute("data-bq-etat", "echec"); }
    function echecSurvol() { survol.style.display = "none"; }
    function chargeSurvol() { survol.style.display = ""; }
    if (image) {
      image.addEventListener("load", charge);
      image.addEventListener("error", echec);
      if (image.complete && image.naturalWidth) charge();
      else if (image.complete && image.getAttribute("src")) echec();
      else visuel.setAttribute("data-bq-etat", "attente");
    }
    if (survol) {
      survol.addEventListener("error", echecSurvol);
      survol.addEventListener("load", chargeSurvol);
      if (survol.complete && !survol.naturalWidth && survol.getAttribute("src")) echecSurvol();
    }

    function neuve(src, srcset) {
      var i = new Image();
      if (srcset) { i.sizes = (image && image.getAttribute("sizes")) || ""; i.srcset = srcset; }
      i.src = src;
      return i;
    }
    /* Remplace la source d'une image. Un srcset ou des <source> restés en place l'emporteraient
       sur src : on les met à jour ou on les retire. */
    function poser(img, src, srcset) {
      if (!img || !src || (img.getAttribute("src") === src && (img.getAttribute("srcset") || "") === (srcset || ""))) return;
      var pic = img.parentNode && img.parentNode.tagName === "PICTURE" ? img.parentNode : null;
      if (pic) Array.prototype.forEach.call(pic.querySelectorAll("source"), function (s) { s.parentNode.removeChild(s); });
      if (srcset) img.setAttribute("srcset", srcset); else img.removeAttribute("srcset");
      img.setAttribute("src", src);
    }
    function changerPhoto(radio) {
      var src = radio.getAttribute("data-bq-produit-image");
      var alt = radio.getAttribute("data-bq-produit-alt");
      var srcSurvol = radio.getAttribute("data-bq-produit-image-survol");
      if (survol && srcSurvol) poser(survol, srcSurvol, "");
      if (!src || !image) return;
      var srcset = radio.getAttribute("data-bq-produit-srcset") || "";
      var j = ++jeton;
      var pre = neuve(src, srcset);
      function fin() {
        if (j !== jeton || detruit) return;
        poser(image, src, srcset);
        if (alt != null) image.setAttribute("alt", alt);
      }
      if (pre.complete) fin(); else { pre.onload = fin; pre.onerror = fin; }
    }
    /* Précharge les photos des autres couleurs (et la seconde photo) avant le premier clic. */
    function precharger() {
      if (prechargeFaite) return;
      prechargeFaite = true;
      Array.prototype.forEach.call(carte.querySelectorAll(".bq-produit__couleur input"), function (r) {
        var s = r.getAttribute("data-bq-produit-image"), v = r.getAttribute("data-bq-produit-image-survol");
        if (s && !r.checked) gardees.push(neuve(s, r.getAttribute("data-bq-produit-srcset") || ""));
        if (v && survol) gardees.push(neuve(v, ""));
      });
    }
    if (precharge === "vue" && "IntersectionObserver" in window) {
      io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { precharger(); io.disconnect(); } }, { rootMargin: "200px" });
      io.observe(carte);
    } else if (precharge !== "non") {
      carte.addEventListener("pointerenter", precharger);
      carte.addEventListener("focusin", precharger);
    }

    function appliquerCouleur() {
      var radio = radioCoche();
      if (!radio) return;
      if (choisie) choisie.textContent = nomCouleur(radio);
      changerPhoto(radio);
      // Sans photo par couleur (ou pour un visuel SVG) : la teinte est exposée au CSS du visuel.
      var pastille = radio.parentNode.querySelector(".bq-produit__pastille");
      var teinte = pastille && pastille.style.getPropertyValue("--bq-produit-teinte");
      if (teinte && visuel) visuel.style.setProperty("--bq-produit-teinte-active", teinte);
    }

    function auChangement(e) { if (e.target.closest(".bq-produit__couleur")) appliquerCouleur(); }

    function dire(texte) { if (etat) etat.textContent = texte; }
    function remettre() {
      carte.classList.remove("bq-produit--ajoute");
      if (bouton) bouton.textContent = libelleInitial;
    }

    function auClic(e) {
      if (!bouton || !e.target.closest(".bq-produit__ajout") || enCours || bouton.disabled) return;
      var radio = radioCoche();
      var detail = { id: carte.getAttribute("data-bq-produit") || "", nom: nom, couleur: radio ? radio.value : "" };
      clearTimeout(minuteur);
      remettre();
      enCours = true;
      bouton.setAttribute("aria-busy", "true");
      bouton.textContent = t.enCours || "Ajout en cours…";

      var promesse;
      // Avec l'auto-initialisation, le branchement se fait par BQ.produit.ajouter = function (detail) { … }.
      var ajouter = options.ajouter || BQ.produit.ajouter;
      try { promesse = typeof ajouter === "function" ? Promise.resolve(ajouter(detail, carte)) : Promise.resolve(); }
      catch (err) { promesse = Promise.reject(err); }

      promesse.then(function () {
        if (detruit) return;
        enCours = false;
        bouton.removeAttribute("aria-busy");
        carte.classList.add("bq-produit--ajoute");
        bouton.textContent = t.ajoute || "Ajouté au panier";
        var precision = radio ? " (" + nomCouleur(radio) + ")" : "";
        dire(nom + precision + " : ajouté au panier.");
        carte.dispatchEvent(new CustomEvent("bq:produit:ajout", { bubbles: true, detail: detail }));
        minuteur = setTimeout(remettre, options.dureeConfirmation || 2200);
      }, function () {
        if (detruit) return;
        enCours = false;
        bouton.removeAttribute("aria-busy");
        bouton.textContent = t.echec || "Réessayer l'ajout";
        dire("L'ajout de " + nom + " n'a pas abouti. Réessayez.");
      });
    }

    carte.addEventListener("change", auChangement);
    carte.addEventListener("click", auClic);
    appliquerCouleur();

    return function () {
      detruit = true;
      clearTimeout(minuteur);
      carte.removeEventListener("change", auChangement);
      carte.removeEventListener("click", auClic);
      carte.removeEventListener("pointerenter", precharger);
      carte.removeEventListener("focusin", precharger);
      if (io) io.disconnect();
      gardees = [];
      if (image) { image.removeEventListener("load", charge); image.removeEventListener("error", echec); if (point) image.style.objectPosition = ""; }
      if (survol) { survol.removeEventListener("error", echecSurvol); survol.removeEventListener("load", chargeSurvol); survol.style.display = ""; if (point) survol.style.objectPosition = ""; }
      if (visuel) visuel.removeAttribute("data-bq-etat");
      if (bouton) bouton.removeAttribute("aria-busy");
      remettre();
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var cartes = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-produit]"));
    if (racine.matches && racine.matches("[data-bq-produit]")) cartes.unshift(racine);
    var nettoyages = cartes.map(function (c) { return monter(c, options); });
    return { destroy: function () { nettoyages.forEach(function (n) { n(); }); } };
  }

  BQ.produit = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
