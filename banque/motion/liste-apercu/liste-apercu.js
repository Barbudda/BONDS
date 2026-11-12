/* Liste à aperçu : au survol d'une ligne, un aperçu flottant suit le curseur avec inertie et
   change de contenu ; au clavier, il se pose à côté de la ligne qui a le focus.
   Photos : une photo par ligne (.bq-apercu__visuel). Les grandes versions de l'aperçu ne sont
   demandées qu'au premier survol (ou focus) de la liste, à la largeur de l'aperçu (sizes), puis
   décodées. La bascule d'une ligne à l'autre attend que la photo visée soit décodée : l'ancienne
   reste affichée entre-temps, il n'y a ni flash ni cadre vide.
   API : BQ.apercu.init(racine?, { inertie, decalage, rotation }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var VIDE = { destroy: function () {} };

  function nombre(el, attr, repli) {
    var v = parseFloat(el.getAttribute(attr));
    return isNaN(v) ? repli : v;
  }
  function choisir(a, b) { return a != null ? a : b; }
  function imageDe(el) { return el && (el.tagName === "IMG" ? el : el.querySelector("img")); }

  /* Vignettes des lignes (tous les modes) : point d'intérêt et échec propre. */
  function habiller(liste) {
    var imgs = Array.prototype.slice.call(liste.querySelectorAll(".bq-apercu__visuel img"));
    function ok(e) { e.target.classList.remove("bq-apercu--echec"); }
    function ko(e) { e.target.classList.add("bq-apercu--echec"); }
    imgs.forEach(function (img) {
      var point = img.getAttribute("data-bq-point");
      if (point) img.style.objectPosition = point;
      img.addEventListener("load", ok);
      img.addEventListener("error", ko);
      if (img.complete && !img.naturalWidth && img.getAttribute("src")) img.classList.add("bq-apercu--echec");
    });
    return function () {
      imgs.forEach(function (img) {
        img.removeEventListener("load", ok);
        img.removeEventListener("error", ko);
        img.classList.remove("bq-apercu--echec");
      });
    };
  }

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
    // Une vue par ligne, vide au départ : les photos n'y sont copiées qu'au premier survol.
    var vues = lignes.map(function (ligne) {
      var el = document.createElement("div");
      el.className = "bq-apercu__vue";
      cadre.appendChild(el);
      return { el: el, visuel: ligne.querySelector(".bq-apercu__visuel"), img: null, origine: null, pret: false, jeton: 0 };
    });
    document.body.appendChild(flottant);
    liste.classList.add("bq-apercu--pret");
    var charge = false;
    var voulu = -1;

    /* Une vue est prête quand sa photo est chargée et décodée (ou a échoué : la teinte reste). */
    function attendre(vue) {
      var img = vue.img;
      if (!img) { vue.pret = true; return; }
      vue.pret = false;
      var jeton = ++vue.jeton;
      function fini(echec) {
        if (jeton !== vue.jeton) return;
        vue.el.classList.toggle("bq-apercu__vue--echec", !!echec);
        vue.pret = true;
        if (vues[voulu] === vue) basculer();
      }
      if (img.decode) img.decode().then(function () { fini(false); }, function () { fini(!(img.complete && img.naturalWidth)); });
      else if (img.complete) fini(!img.naturalWidth);
      else {
        img.addEventListener("load", function () { fini(false); }, { once: true });
        img.addEventListener("error", function () { fini(true); }, { once: true });
      }
    }

    /* Premier survol ou focus de la liste : on copie les visuels dans l'aperçu, à sa taille. */
    function charger() {
      if (charge) return;
      charge = true;
      mesurer();
      vues.forEach(function (vue) {
        if (vue.visuel) {
          Array.prototype.forEach.call(vue.visuel.childNodes, function (n) { vue.el.appendChild(n.cloneNode(true)); });
        }
        var img = imageDe(vue.el);
        vue.img = img;
        vue.origine = imageDe(vue.visuel);
        if (img) {
          img.classList.remove("bq-apercu--echec");
          if (img.hasAttribute("srcset")) img.sizes = larg + "px";
          Array.prototype.forEach.call(vue.el.querySelectorAll("source[srcset]"), function (s) { s.sizes = larg + "px"; });
          img.decoding = "async";
          img.loading = "eager";
        }
        attendre(vue);
      });
    }

    /* Les photos des lignes ont changé (bq:photos) : les copies suivent. */
    function resynchroniser() {
      if (!charge) return;
      vues.forEach(function (vue) {
        var o = vue.origine;
        if (!o || !vue.img) return;
        var src = o.getAttribute("src"), srcset = o.getAttribute("srcset");
        if (vue.img.getAttribute("src") === src && vue.img.getAttribute("srcset") === srcset) return;
        if (srcset) vue.img.setAttribute("srcset", srcset); else vue.img.removeAttribute("srcset");
        if (src) vue.img.setAttribute("src", src);
        attendre(vue);
      });
    }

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

    // On vise la ligne i ; la bascule n'a lieu que si sa photo est décodée, sinon à son arrivée.
    function activer(i) {
      voulu = i;
      charger();
      basculer();
    }
    function basculer() {
      if (voulu === actif || voulu < 0 || !vues[voulu].pret) return;
      if (actif > -1) vues[actif].el.classList.remove("bq-apercu__vue--active");
      actif = voulu;
      vues[actif].el.classList.add("bq-apercu__vue--active");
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
    function surEntree(e) { if (e.pointerType !== "touch") charger(); }

    liste.addEventListener("pointerenter", surEntree);
    document.addEventListener("bq:photos", resynchroniser);
    liste.addEventListener("pointerover", surSurvol, { passive: true });
    liste.addEventListener("pointermove", surMouvement, { passive: true });
    liste.addEventListener("pointerleave", surSortie);
    liste.addEventListener("focusin", surFocus);
    liste.addEventListener("focusout", surFocusPerdu);
    window.addEventListener("scroll", surScroll, { passive: true });
    window.addEventListener("resize", surResize);

    return function demonter() {
      liste.removeEventListener("pointerenter", surEntree);
      document.removeEventListener("bq:photos", resynchroniser);
      vues.forEach(function (vue) { vue.jeton++; });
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
    if (!listes.length) return VIDE;
    var demontages = listes.map(habiller);
    var retour = {
      destroy: function () {
        demontages.forEach(function (d) { d(); });
        demontages = [];
      }
    };
    if (!window.matchMedia || !window.PointerEvent) return retour;
    // Au tactile, les vignettes restent dans les lignes.
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return retour;
    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    demontages = demontages.concat(listes.map(function (l) { return monter(l, options, reduit); }).filter(Boolean));
    return retour;
  }

  BQ.apercu = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
