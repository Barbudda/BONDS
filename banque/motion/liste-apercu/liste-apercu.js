/* Liste à aperçu : au survol d'une ligne, un aperçu flottant suit le curseur avec inertie et
   change de contenu ; au clavier, il se pose à côté de la ligne qui a le focus.
   API : BQ.apercu.init(racine?, { inertie, decalage, rotation }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var VIDE = { destroy: function () {} };

  function nombre(el, attr, repli) {
    var v = parseFloat(el.getAttribute(attr));
    return isNaN(v) ? repli : v;
  }
  function choisir(a, b) { return a != null ? a : b; }

  function monter(liste, options, reduit) {
    var lignes = Array.prototype.slice.call(liste.querySelectorAll(".bq-apercu__ligne"));
    if (!lignes.length) return null;

    var inertie = Math.min(Math.max(nombre(liste, "data-bq-apercu-inertie", choisir(options.inertie, 0.14)), 0.02), 1);
    var decalage = nombre(liste, "data-bq-apercu-decalage", choisir(options.decalage, 24));
    var rotMax = nombre(liste, "data-bq-apercu-rotation", choisir(options.rotation, 4));

    var flottant = document.createElement("div");
    flottant.className = "bq-apercu__flottant";
    flottant.setAttribute("aria-hidden", "true");
    var cadre = document.createElement("div");
    cadre.className = "bq-apercu__cadre";
    flottant.appendChild(cadre);
    var vues = lignes.map(function (ligne) {
      var vue = document.createElement("div");
      vue.className = "bq-apercu__vue";
      var visuel = ligne.querySelector(".bq-apercu__visuel");
      if (visuel) {
        Array.prototype.forEach.call(visuel.childNodes, function (n) { vue.appendChild(n.cloneNode(true)); });
      }
      cadre.appendChild(vue);
      return vue;
    });
    document.body.appendChild(flottant);
    liste.classList.add("bq-apercu--pret");

    var x = 0, y = 0, tx = 0, ty = 0;
    var larg = 0, haut = 0;
    var visible = false;
    var mode = "";          // "pointeur" ou "pose" (clavier, mouvement réduit)
    var actif = -1;
    var lignePosee = null;
    var raf = 0;
    var dernier = 0;

    function mesurer() {
      larg = flottant.offsetWidth;
      haut = flottant.offsetHeight;
    }

    function ecrire(rot) {
      flottant.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)" +
        (rot ? " rotate(" + rot.toFixed(2) + "deg)" : "");
    }

    function boucle(t) {
      var dt = Math.max(0, Math.min((t - dernier) / 1000, 0.05));
      dernier = t;
      var k = 1 - Math.pow(1 - inertie, dt * 60);
      var ecart = tx - x;
      x += ecart * k;
      y += (ty - y) * k;
      var arrive = Math.abs(tx - x) < 0.2 && Math.abs(ty - y) < 0.2;
      if (arrive) { x = tx; y = ty; }
      // Légère inclinaison dans le sens du déplacement, nulle à l'arrêt.
      var rot = arrive ? 0 : Math.max(-rotMax, Math.min(rotMax, ecart * 0.05));
      ecrire(rot);
      raf = arrive || !visible ? 0 : requestAnimationFrame(boucle);
    }
    function lancer() {
      if (raf) return;
      dernier = performance.now();
      raf = requestAnimationFrame(boucle);
    }

    function activer(i) {
      if (i === actif) return;
      if (actif > -1) vues[actif].classList.remove("bq-apercu__vue--active");
      actif = i;
      if (actif > -1) vues[actif].classList.add("bq-apercu__vue--active");
    }

    function montrer() {
      if (visible) return;
      visible = true;
      flottant.classList.add("bq-apercu__flottant--visible");
    }
    function cacher() {
      visible = false;
      mode = "";
      lignePosee = null;
      flottant.classList.remove("bq-apercu__flottant--visible");
    }

    function viserPointeur(e) {
      var cx = e.clientX + decalage;
      // Pas de débordement à droite : l'aperçu passe de l'autre côté du curseur.
      if (cx + larg > window.innerWidth - 8) cx = e.clientX - decalage - larg;
      tx = cx;
      ty = Math.max(8, Math.min(e.clientY - haut / 2, window.innerHeight - haut - 8));
    }

    // Aperçu posé à côté de la ligne, sans suivi : clavier et mouvement réduit.
    function poser(ligne) {
      var r = ligne.getBoundingClientRect();
      x = tx = Math.max(8, Math.min(r.left + r.width * 0.6, window.innerWidth - larg - 8));
      y = ty = Math.max(8, Math.min(r.top + r.height / 2 - haut / 2, window.innerHeight - haut - 8));
      ecrire(0);
    }

    function ligneDe(cible) {
      var l = cible && cible.closest ? cible.closest(".bq-apercu__ligne") : null;
      return l && liste.contains(l) ? l : null;
    }

    function surSurvol(e) {
      if (e.pointerType === "touch") return;
      var ligne = ligneDe(e.target);
      if (!ligne) return;
      if (!visible) mesurer();
      activer(lignes.indexOf(ligne));
      if (reduit) {
        mode = "pose";
        lignePosee = ligne;
        poser(ligne);
        montrer();
        return;
      }
      viserPointeur(e);
      if (!visible || mode !== "pointeur") { x = tx; y = ty; ecrire(0); }
      mode = "pointeur";
      montrer();
      lancer();
    }
    function surMouvement(e) {
      if (e.pointerType === "touch" || mode !== "pointeur") return;
      viserPointeur(e);
      lancer();
    }
    function surSortie() { cacher(); }

    function surFocus(e) {
      var ligne = ligneDe(e.target);
      if (!ligne) return;
      var auClavier = true;
      try { auClavier = ligne.matches(":focus-visible"); } catch (err) {}
      if (!auClavier) return;
      mesurer();
      activer(lignes.indexOf(ligne));
      mode = "pose";
      lignePosee = ligne;
      poser(ligne);
      montrer();
    }
    function surFocusPerdu() { if (mode === "pose") cacher(); }
    function surScroll() { if (visible && mode === "pose" && lignePosee) poser(lignePosee); }
    function surResize() { if (visible) mesurer(); }

    liste.addEventListener("pointerover", surSurvol, { passive: true });
    liste.addEventListener("pointermove", surMouvement, { passive: true });
    liste.addEventListener("pointerleave", surSortie);
    liste.addEventListener("focusin", surFocus);
    liste.addEventListener("focusout", surFocusPerdu);
    window.addEventListener("scroll", surScroll, { passive: true });
    window.addEventListener("resize", surResize);

    return function demonter() {
      liste.removeEventListener("pointerover", surSurvol, { passive: true });
      liste.removeEventListener("pointermove", surMouvement, { passive: true });
      liste.removeEventListener("pointerleave", surSortie);
      liste.removeEventListener("focusin", surFocus);
      liste.removeEventListener("focusout", surFocusPerdu);
      window.removeEventListener("scroll", surScroll, { passive: true });
      window.removeEventListener("resize", surResize);
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (flottant.parentNode) flottant.parentNode.removeChild(flottant);
      liste.classList.remove("bq-apercu--pret");
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var listes = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-apercu]"));
    if (racine.matches && racine.matches("[data-bq-apercu]")) listes.unshift(racine);
    if (!listes.length || !window.matchMedia || !window.PointerEvent) return VIDE;
    // Au tactile, les vignettes restent dans les lignes.
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return VIDE;
    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var demontages = listes.map(function (l) { return monter(l, options, reduit); }).filter(Boolean);
    return {
      destroy: function () {
        demontages.forEach(function (d) { d(); });
        demontages = [];
      }
    };
  }

  BQ.apercu = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
