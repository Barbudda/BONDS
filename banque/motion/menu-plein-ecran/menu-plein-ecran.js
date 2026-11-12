/* Menu plein écran : bouton burger -> panneau plein écran, liens révélés en masque décalé.
   Gère aria-expanded, le piège à focus, Échap, le blocage du scroll et le retour du focus.
   Le bouton est relié au panneau par aria-controls="<id du panneau>".
   API : BQ.menu.init(racine?, { fermerAuClic }) -> { destroy, ouvrir, fermer } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var VIDE = { destroy: function () {}, ouvrir: function () {}, fermer: function () {} };
  var FOCUSABLES = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";
  var instances = 0;

  function monter(panneau, options) {
    var html = document.documentElement;
    var bouton = panneau.id ? document.querySelector('[aria-controls="' + panneau.id + '"]') : null;
    if (!bouton) return null;

    var libelle = bouton.querySelector("[data-bq-menu-libelle]");
    var texteOuvrir = libelle ? libelle.textContent : "";
    var texteFermer = bouton.getAttribute("data-bq-menu-fermer") || "Fermer";
    var fermerAuClic = panneau.getAttribute("data-bq-menu-clic") !== "garde" && options.fermerAuClic !== false;
    var ouvert = false;
    var ancienOverflow = "", ancienPadding = "";

    Array.prototype.forEach.call(panneau.querySelectorAll(".bq-menu__lien"), function (lien, i) {
      lien.style.setProperty("--bq-menu-i", i);
    });
    bouton.setAttribute("aria-expanded", "false");

    function focusables() {
      var dans = Array.prototype.filter.call(panneau.querySelectorAll(FOCUSABLES), function (el) {
        return el.offsetWidth > 0 || el.offsetHeight > 0;
      });
      // Le bouton reste au-dessus du panneau : il fait partie de la boucle de tabulation.
      return [bouton].concat(dans);
    }

    function verrouiller() {
      // Compense la disparition de la barre de défilement pour que la page ne saute pas.
      var barre = window.innerWidth - html.clientWidth;
      ancienOverflow = html.style.overflow;
      ancienPadding = html.style.paddingRight;
      if (barre > 0) html.style.paddingRight = barre + "px";
      html.classList.add("bq-menu-verrou");
    }
    function deverrouiller() {
      html.classList.remove("bq-menu-verrou");
      html.style.overflow = ancienOverflow;
      html.style.paddingRight = ancienPadding;
    }

    function surTouche(e) {
      if (e.key === "Escape" || e.key === "Esc") {
        e.preventDefault();
        fermer(true);
        return;
      }
      if (e.key !== "Tab") return;
      var liste = focusables();
      var premier = liste[0];
      var dernier = liste[liste.length - 1];
      var courant = document.activeElement;
      if (liste.indexOf(courant) === -1) {
        e.preventDefault();
        premier.focus();
      } else if (e.shiftKey && courant === premier) {
        e.preventDefault();
        dernier.focus();
      } else if (!e.shiftKey && courant === dernier) {
        e.preventDefault();
        premier.focus();
      }
    }

    function ouvrir() {
      if (ouvert) return;
      ouvert = true;
      panneau.scrollTop = 0;
      panneau.classList.add("bq-menu--ouvert");
      bouton.setAttribute("aria-expanded", "true");
      if (libelle) libelle.textContent = texteFermer;
      verrouiller();
      document.addEventListener("keydown", surTouche);
    }
    function fermer(rendreFocus) {
      if (!ouvert) return;
      ouvert = false;
      panneau.classList.remove("bq-menu--ouvert");
      bouton.setAttribute("aria-expanded", "false");
      if (libelle) libelle.textContent = texteOuvrir;
      deverrouiller();
      document.removeEventListener("keydown", surTouche);
      if (rendreFocus) bouton.focus();
    }

    function surBouton() { if (ouvert) fermer(true); else ouvrir(); }
    function surClicPanneau(e) {
      if (!fermerAuClic) return;
      var lien = e.target.closest ? e.target.closest("a[href]") : null;
      // Un lien suivi ferme le menu : indispensable pour les ancres et les routeurs côté client.
      if (lien && panneau.contains(lien)) fermer(false);
    }

    bouton.addEventListener("click", surBouton);
    panneau.addEventListener("click", surClicPanneau);

    return {
      ouvrir: ouvrir,
      fermer: function () { fermer(false); },
      demonter: function () {
        fermer(false);
        bouton.removeEventListener("click", surBouton);
        panneau.removeEventListener("click", surClicPanneau);
        bouton.removeAttribute("aria-expanded");
      }
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var panneaux = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-menu]"));
    if (racine.matches && racine.matches("[data-bq-menu]")) panneaux.unshift(racine);
    var menus = panneaux.map(function (p) { return monter(p, options); }).filter(Boolean);
    if (!menus.length) return VIDE;

    instances++;
    document.documentElement.classList.add("bq-menu-pret");

    return {
      ouvrir: function () { menus[0].ouvrir(); },
      fermer: function () { menus.forEach(function (m) { m.fermer(); }); },
      destroy: function () {
        menus.forEach(function (m) { m.demonter(); });
        menus = [];
        instances = Math.max(0, instances - 1);
        if (!instances) document.documentElement.classList.remove("bq-menu-pret");
      }
    };
  }

  BQ.menu = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
