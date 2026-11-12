/* Curseur suiveur : point exact + anneau en retard (lerp), états sur liens et médias.
   Activé par un attribut data-bq-curseur sans valeur (en général sur <body>) ; les éléments qui
   portent data-bq-curseur="voir" (ou un autre mot) changent l'état.
   API : BQ.curseur.init(racine?, { lissage }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var VIDE = { destroy: function () {} };
  var NATIF = "input, textarea, select, iframe, [contenteditable], [data-bq-curseur='natif']";
  var CLIQUABLE = "a[href], button, summary, label, [role='button'], [role='link'], [role='tab']";
  var ETATS = "[data-bq-curseur]:not([data-bq-curseur='']):not([data-bq-curseur='natif'])";

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var hote = racine.matches && racine.matches("[data-bq-curseur='']") ? racine :
      racine.querySelector("[data-bq-curseur='']");
    if (!hote || !window.matchMedia || !window.PointerEvent) return VIDE;
    // Jamais au tactile, jamais en mouvement réduit : le curseur natif fait le travail.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return VIDE;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return VIDE;

    var html = document.documentElement;
    var lissage = parseFloat(hote.getAttribute("data-bq-curseur-lissage"));
    if (isNaN(lissage)) lissage = options.lissage != null ? options.lissage : 0.18;
    lissage = Math.min(Math.max(lissage, 0.02), 1);
    var gardeNatif = hote.getAttribute("data-bq-curseur-natif") === "garde";

    var el = document.createElement("div");
    el.className = "bq-curseur";
    el.setAttribute("aria-hidden", "true");
    el.innerHTML =
      '<div class="bq-curseur__anneau"><i></i><span class="bq-curseur__texte"></span></div>' +
      '<div class="bq-curseur__point"><i></i></div>';
    if (hote.hasAttribute("data-bq-curseur-fusion")) el.classList.add("bq-curseur--fusion");
    if (gardeNatif) el.classList.add("bq-curseur--sans-point");
    document.body.appendChild(el);
    var anneau = el.firstChild;
    var texte = anneau.lastChild;
    var point = el.lastChild;

    var px = 0, py = 0, ax = 0, ay = 0;
    var visible = false;
    var etat = "";
    var raf = 0;
    var dernier = 0;

    function boucle(t) {
      var dt = Math.max(0, Math.min((t - dernier) / 1000, 0.05));
      dernier = t;
      // Lissage indépendant de la fréquence d'affichage.
      var k = 1 - Math.pow(1 - lissage, dt * 60);
      ax += (px - ax) * k;
      ay += (py - ay) * k;
      var arrive = Math.abs(px - ax) < 0.1 && Math.abs(py - ay) < 0.1;
      if (arrive) { ax = px; ay = py; }
      point.style.transform = "translate3d(" + px + "px," + py + "px,0)";
      anneau.style.transform = "translate3d(" + ax.toFixed(2) + "px," + ay.toFixed(2) + "px,0)";
      raf = arrive ? 0 : requestAnimationFrame(boucle);
    }

    function lancer() {
      if (raf) return;
      dernier = performance.now();
      raf = requestAnimationFrame(boucle);
    }

    function montrer(oui) {
      if (visible === oui) return;
      visible = oui;
      el.classList.toggle("bq-curseur--visible", oui);
      if (!gardeNatif) html.classList.toggle("bq-curseur-masque", oui);
    }

    function lireEtat(cible) {
      if (!cible || !cible.closest) return { nom: "", texte: "" };
      if (cible.closest(NATIF)) return { nom: "natif", texte: "" };
      var m = cible.closest(ETATS);
      if (m && hote.contains(m)) {
        var nom = m.getAttribute("data-bq-curseur").replace(/[^a-z0-9_-]/gi, "");
        var libelle = m.getAttribute("data-bq-curseur-texte");
        if (libelle == null) libelle = nom === "voir" ? "Voir" : "";
        return { nom: nom, texte: libelle };
      }
      if (cible.closest(CLIQUABLE)) return { nom: "lien", texte: "" };
      return { nom: "", texte: "" };
    }

    function appliquerEtat(e) {
      if (etat) el.classList.remove("bq-curseur--" + etat);
      etat = e.nom;
      if (etat) el.classList.add("bq-curseur--" + etat);
      el.classList.toggle("bq-curseur--etiquette", !!e.texte);
      if (e.texte) texte.textContent = e.texte;
    }

    function surMouvement(e) {
      if (e.pointerType !== "mouse") { montrer(false); return; }
      if (!hote.contains(e.target)) { montrer(false); return; }
      px = e.clientX;
      py = e.clientY;
      if (!visible) { ax = px; ay = py; appliquerEtat(lireEtat(e.target)); montrer(true); }
      lancer();
    }
    function surSurvol(e) {
      if (e.pointerType !== "mouse") return;
      appliquerEtat(lireEtat(e.target));
    }
    function surAppui(e) { if (e.pointerType === "mouse") el.classList.add("bq-curseur--presse"); }
    function surRelache() { el.classList.remove("bq-curseur--presse"); }
    function surSortie() { montrer(false); }

    document.addEventListener("pointermove", surMouvement, { passive: true });
    document.addEventListener("pointerover", surSurvol, { passive: true });
    document.addEventListener("pointerdown", surAppui, { passive: true });
    document.addEventListener("pointerup", surRelache, { passive: true });
    document.addEventListener("pointercancel", surRelache, { passive: true });
    html.addEventListener("pointerleave", surSortie);
    window.addEventListener("blur", surSortie);

    return {
      destroy: function () {
        document.removeEventListener("pointermove", surMouvement, { passive: true });
        document.removeEventListener("pointerover", surSurvol, { passive: true });
        document.removeEventListener("pointerdown", surAppui, { passive: true });
        document.removeEventListener("pointerup", surRelache, { passive: true });
        document.removeEventListener("pointercancel", surRelache, { passive: true });
        html.removeEventListener("pointerleave", surSortie);
        window.removeEventListener("blur", surSortie);
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        html.classList.remove("bq-curseur-masque");
        if (el.parentNode) el.parentNode.removeChild(el);
      }
    };
  }

  BQ.curseur = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
