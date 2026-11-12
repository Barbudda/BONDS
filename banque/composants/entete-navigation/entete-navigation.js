/* En-tête de navigation : se cache en descendant, revient en remontant, transparent sur le
   hero, menu mobile (aria-expanded, Échap, clic dehors), lien actif.
   Le sens du défilement ne se déduit pas d'un observer : un seul écouteur scroll passif, regroupé
   par requestAnimationFrame, qui ne lit que window.scrollY.
   API : BQ.entete.init(racine?, { seuil, hero }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  function monter(entete, options) {
    var bascule = entete.querySelector(".bq-entete__bascule");
    var nav = entete.querySelector(".bq-entete__nav");
    var libelle = bascule && bascule.querySelector(".bq-entete__bascule-texte");
    var texteOuvrir = libelle ? libelle.textContent : "Menu";
    var texteFermer = entete.getAttribute("data-bq-entete-fermer") || "Fermer";
    var seuil = Number(options.seuil || entete.getAttribute("data-bq-entete-seuil")) || 8;
    var hauteur = entete.offsetHeight;
    var dernierY = Math.max(0, window.scrollY);
    var attente = false, raf = 0, ouvert = false;

    entete.classList.add("bq-entete--pret");
    if (bascule) { bascule.hidden = false; bascule.setAttribute("aria-expanded", "false"); }

    function cacher(etat) { entete.classList.toggle("bq-entete--cache", etat); }

    function ouvrir(etat, rendreFocus) {
      if (!bascule || ouvert === etat) return;
      ouvert = etat;
      entete.classList.toggle("bq-entete--ouvert", etat);
      bascule.setAttribute("aria-expanded", String(etat));
      if (libelle) libelle.textContent = etat ? texteFermer : texteOuvrir;
      if (!etat && rendreFocus) bascule.focus();
    }

    function maj() {
      attente = false;
      var y = Math.max(0, window.scrollY);
      var ecart = y - dernierY;
      if (Math.abs(ecart) < seuil) return;
      if (ecart > 0 && y > hauteur && !ouvert && !entete.contains(document.activeElement)) cacher(true);
      else if (ecart < 0 || y <= hauteur) cacher(false);
      dernierY = y;
    }
    function auScroll() { if (!attente) { attente = true; raf = requestAnimationFrame(maj); } }
    function auFocus() { cacher(false); }
    function auClicBascule() { ouvrir(!ouvert, false); }
    function auClavier(e) { if (e.key === "Escape" && ouvert) ouvrir(false, true); }
    function auClicDocument(e) {
      if (!ouvert) return;
      if (!entete.contains(e.target)) ouvrir(false, false);
      else if (nav && nav.contains(e.target) && e.target.closest("a")) ouvrir(false, false);
    }
    function auResize() {
      hauteur = entete.offsetHeight;
      // Passage en grand écran : le bouton n'est plus affiché, le panneau n'a plus lieu d'être.
      if (ouvert && bascule && bascule.offsetParent === null) ouvrir(false, false);
    }

    window.addEventListener("scroll", auScroll, { passive: true });
    window.addEventListener("resize", auResize);
    entete.addEventListener("focusin", auFocus);
    document.addEventListener("keydown", auClavier);
    document.addEventListener("click", auClicDocument);
    if (bascule) bascule.addEventListener("click", auClicBascule);

    // Transparent tant que le hero passe sous la barre.
    var io = null;
    var selecteur = options.hero || entete.getAttribute("data-bq-entete-hero");
    var hero = selecteur ? document.querySelector(selecteur) : null;
    if (hero && "IntersectionObserver" in window) {
      io = new IntersectionObserver(function (entrees) {
        entete.classList.toggle("bq-entete--sur-hero", entrees[0].isIntersecting);
      }, { rootMargin: "-" + (hauteur + entete.offsetTop) + "px 0px 0px 0px", threshold: 0 });
      io.observe(hero);
    }

    // Lien actif : si le serveur n'a posé aucun aria-current, on le déduit de l'adresse.
    var marqueAuto = null;
    if (nav && !nav.querySelector("[aria-current]")) {
      var ici = location.pathname.replace(/\/index\.html?$/, "/");
      Array.prototype.some.call(nav.querySelectorAll("a[href]"), function (a) {
        var href = a.getAttribute("href");
        if (!href || href.charAt(0) === "#" || a.origin !== location.origin) return false;
        if (a.pathname.replace(/\/index\.html?$/, "/") !== ici) return false;
        a.setAttribute("aria-current", "page");
        marqueAuto = a;
        return true;
      });
    }

    return function () {
      window.removeEventListener("scroll", auScroll);
      window.removeEventListener("resize", auResize);
      entete.removeEventListener("focusin", auFocus);
      document.removeEventListener("keydown", auClavier);
      document.removeEventListener("click", auClicDocument);
      if (bascule) bascule.removeEventListener("click", auClicBascule);
      if (raf) cancelAnimationFrame(raf);
      if (io) io.disconnect();
      ouvrir(false, false);
      if (marqueAuto) marqueAuto.removeAttribute("aria-current");
      if (bascule) bascule.hidden = true;
      entete.classList.remove("bq-entete--pret", "bq-entete--cache", "bq-entete--sur-hero");
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var entetes = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-entete]"));
    if (racine.matches && racine.matches("[data-bq-entete]")) entetes.unshift(racine);
    var nettoyages = entetes.map(function (e) { return monter(e, options); });
    return { destroy: function () { nettoyages.forEach(function (n) { n(); }); } };
  }

  BQ.entete = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
