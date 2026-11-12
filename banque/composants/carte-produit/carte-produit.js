/* Carte produit : choix de couleur (nom affiché, image ou teinte du visuel mise à jour) et
   bouton d'ajout avec ses états (en cours, ajouté, échec). Le panier lui-même n'est pas ici :
   brancher options.ajouter(detail) -> Promise, ou écouter l'événement bq:produit:ajout.
   API : BQ.produit.init(racine?, { ajouter, dureeConfirmation, textes }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  function monter(carte, options) {
    var t = options.textes || {};
    var visuel = carte.querySelector(".bq-produit__visuel");
    var image = visuel && visuel.querySelector("img");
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

    function appliquerCouleur() {
      var radio = radioCoche();
      if (!radio) return;
      if (choisie) choisie.textContent = nomCouleur(radio);
      var src = radio.getAttribute("data-bq-produit-image");
      if (src && image) image.src = src;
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
