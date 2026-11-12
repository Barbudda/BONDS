/* Brouillage de texte : les caractères défilent puis se fixent de gauche à droite, au survol,
   au focus ou à l'entrée dans l'écran. Le vrai texte reste disponible aux lecteurs d'écran
   (aria-label sur les liens, boutons et titres ; texte masqué visuellement ailleurs).
   API : BQ.brouillage.init(racine?, { duree, pas, jeu }) -> { destroy }
         l'élément reçoit aussi une méthode : el.bqBrouillage.jouer() */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var VIDE = { destroy: function () {} };
  var JEU = "ABCDEFGHJKLMNPRSTUVXYZ0123456789/+#";
  var NOMMABLES = "a, button, summary, h1, h2, h3, h4, h5, h6, [role]";

  function nombre(el, attr, repli) {
    var v = parseFloat(el.getAttribute(attr));
    return isNaN(v) ? repli : v;
  }
  function choisir(a, b) { return a != null ? a : b; }

  function monter(el, options) {
    // On ne brouille que du texte simple : un élément avec des balises internes est laissé tel quel.
    if (el.children.length) return null;
    var texte = el.textContent.replace(/\s+/g, " ").trim();
    if (!texte) return null;

    var mode = el.getAttribute("data-bq-brouillage") || "survol";
    var duree = nombre(el, "data-bq-brouillage-duree", choisir(options.duree, 700));
    var pas = nombre(el, "data-bq-brouillage-pas", choisir(options.pas, 40));
    var jeu = el.getAttribute("data-bq-brouillage-jeu") || options.jeu || JEU;
    var origine = el.textContent;
    var caracteres = Array.from ? Array.from(texte) : texte.split("");

    var labelPose = false;
    var vue = document.createElement("span");
    vue.className = "bq-brouillage__vue";
    vue.setAttribute("aria-hidden", "true");
    var fixe = document.createTextNode(texte);
    var attente = document.createElement("span");
    attente.className = "bq-brouillage__attente";
    vue.appendChild(fixe);
    vue.appendChild(attente);

    el.textContent = "";
    if (el.matches(NOMMABLES)) {
      if (!el.hasAttribute("aria-label") && !el.hasAttribute("aria-labelledby")) {
        el.setAttribute("aria-label", texte);
        labelPose = true;
      }
    } else {
      var lecture = document.createElement("span");
      lecture.className = "bq-brouillage__lecture";
      lecture.textContent = texte;
      el.appendChild(lecture);
    }
    el.appendChild(vue);

    var raf = 0, debut = 0, dernierPas = 0;

    function hasard(c) {
      if (c === " " || c === " ") return c;
      var r = jeu.charAt(Math.floor(Math.random() * jeu.length));
      // Respecte la casse du caractère d'origine pour ne pas faire sauter la hauteur d'x.
      return c === c.toLowerCase() && c !== c.toUpperCase() ? r.toLowerCase() : r;
    }

    function finir() {
      fixe.data = texte;
      attente.textContent = "";
      raf = 0;
    }

    function boucle(t) {
      var p = (t - debut) / duree;
      if (p >= 1) { finir(); return; }
      if (t - dernierPas >= pas) {
        dernierPas = t;
        var acquis = Math.floor(Math.max(0, p) * caracteres.length);
        var reste = "";
        for (var i = acquis; i < caracteres.length; i++) reste += hasard(caracteres[i]);
        fixe.data = caracteres.slice(0, acquis).join("");
        attente.textContent = reste;
      }
      raf = requestAnimationFrame(boucle);
    }

    function jouer() {
      if (raf) cancelAnimationFrame(raf);
      debut = performance.now();
      dernierPas = 0;
      raf = requestAnimationFrame(boucle);
    }

    // Survoler le lien ou le bouton parent suffit, pas besoin de viser le texte.
    var cible = el.closest("a, button, summary") || el;
    var io = null;

    function surEntree(e) { if (e.pointerType !== "touch") jouer(); }
    function surFocus() {
      var auClavier = true;
      try { auClavier = cible.matches(":focus-visible"); } catch (err) {}
      if (auClavier) jouer();
    }

    if (mode === "survol" || mode === "les-deux") {
      cible.addEventListener("pointerenter", surEntree);
      cible.addEventListener("focus", surFocus);
    }
    if ((mode === "entree" || mode === "les-deux") && "IntersectionObserver" in window) {
      io = new IntersectionObserver(function (entrees) {
        entrees.forEach(function (e) {
          if (!e.isIntersecting) return;
          jouer();
          io.unobserve(el);
        });
      }, { threshold: 0.6 });
      io.observe(el);
    }
    el.bqBrouillage = { jouer: jouer };

    return function demonter() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (io) io.disconnect();
      cible.removeEventListener("pointerenter", surEntree);
      cible.removeEventListener("focus", surFocus);
      if (labelPose) el.removeAttribute("aria-label");
      el.textContent = origine;
      delete el.bqBrouillage;
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var els = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-brouillage]"));
    if (racine.matches && racine.matches("[data-bq-brouillage]")) els.unshift(racine);
    if (!els.length) return VIDE;
    // Mouvement réduit : le texte reste tel quel, on ne touche pas au DOM.
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return VIDE;

    var demontages = els.map(function (el) { return monter(el, options); }).filter(Boolean);
    return {
      destroy: function () {
        demontages.forEach(function (d) { d(); });
        demontages = [];
      }
    };
  }

  BQ.brouillage = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
