/* Champ de flux : des particules suivent un champ de bruit simplex et laissent des traces qui
   s'estompent, sur un canvas 2D transparent. Le nombre de particules suit la surface et il est
   divisé par deux sur mobile.
   API : BQ.flux.init(racine?, { densite, vitesse, taille, estompe, epaisseur, opacite, accent,
   evolution, max, dpr, graine, trait, couleurAccent }) -> { destroy }
   Les mêmes réglages existent en attributs data-bq-flux-<nom> et sont relus à chaud. */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var ATTR = "data-bq-flux";
  var vivants = new WeakMap();

  function nombre(el, options, cle, defaut) {
    var a = el.getAttribute(ATTR + "-" + cle);
    var v = a !== null && a !== "" ? parseFloat(a) : options[cle];
    return typeof v === "number" && isFinite(v) ? v : defaut;
  }

  // Bruit simplex 3D (x, y, temps), valeurs entre -1 et 1 environ.
  function creerSimplex(graine) {
    var perm = new Uint8Array(512), p = new Uint8Array(256), i, j, tmp;
    var s = Math.max(1, Math.floor(graine) || 1);
    for (i = 0; i < 256; i++) p[i] = i;
    for (i = 255; i > 0; i--) {
      s = (s * 16807) % 2147483647;
      j = s % (i + 1);
      tmp = p[i]; p[i] = p[j]; p[j] = tmp;
    }
    for (i = 0; i < 512; i++) perm[i] = p[i & 255];
    var G = [1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1];
    function coin(g, x, y, z) {
      var a = 0.6 - x * x - y * y - z * z;
      if (a < 0) return 0;
      a *= a;
      g *= 3;
      return a * a * (G[g] * x + G[g + 1] * y + G[g + 2] * z);
    }
    return function (x, y, z) {
      var d = (x + y + z) / 3;
      var i = Math.floor(x + d), j = Math.floor(y + d), k = Math.floor(z + d);
      var e = (i + j + k) / 6;
      var x0 = x - i + e, y0 = y - j + e, z0 = z - k + e;
      var i1, j1, k1, i2, j2, k2;
      if (x0 >= y0) {
        if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
        else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
        else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
      } else {
        if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
        else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
        else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
      }
      var ii = i & 255, jj = j & 255, kk = k & 255;
      return 32 * (
        coin(perm[ii + perm[jj + perm[kk]]] % 12, x0, y0, z0) +
        coin(perm[ii + i1 + perm[jj + j1 + perm[kk + k1]]] % 12, x0 - i1 + 1 / 6, y0 - j1 + 1 / 6, z0 - k1 + 1 / 6) +
        coin(perm[ii + i2 + perm[jj + j2 + perm[kk + k2]]] % 12, x0 - i2 + 1 / 3, y0 - j2 + 1 / 3, z0 - k2 + 1 / 3) +
        coin(perm[ii + 1 + perm[jj + 1 + perm[kk + 1]]] % 12, x0 - 0.5, y0 - 0.5, z0 - 0.5));
    };
  }

  function monter(el, options) {
    var ancien = vivants.get(el);
    if (ancien) ancien.destroy();

    var toile = document.createElement("canvas");
    toile.className = "bq-flux__toile";
    toile.setAttribute("aria-hidden", "true");
    var ctx = toile.getContext && toile.getContext("2d");
    if (!ctx) return { destroy: function () {} };

    var sonde = document.createElement("i");
    sonde.hidden = true;
    el.appendChild(sonde);
    el.appendChild(toile);

    var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    var petit = window.matchMedia("(max-width: 700px), (pointer: coarse)");
    var o = {}, raf = 0, t = 0, dernier = 0, visible = true;
    var largeur = el.clientWidth, hauteur = el.clientHeight, ratio = 1;
    var simplex = null, graine = null;
    var n = 0, nAccent = 0, X = new Float32Array(0), Y = new Float32Array(0), V = new Float32Array(0);

    function teinte(cle, option, repli) {
      sonde.style.color = "";
      sonde.style.color = el.getAttribute(ATTR + "-" + cle) || options[option] || repli;
      return getComputedStyle(sonde).color;
    }

    function relire() {
      o.densite = Math.max(0, nombre(el, options, "densite", 6));
      o.vitesse = nombre(el, options, "vitesse", 1);
      o.taille = Math.max(40, nombre(el, options, "taille", 380));
      o.estompe = Math.min(1, Math.max(0.005, nombre(el, options, "estompe", 0.03)));
      o.epaisseur = nombre(el, options, "epaisseur", 1);
      o.opacite = nombre(el, options, "opacite", 0.5);
      o.accent = Math.min(1, Math.max(0, nombre(el, options, "accent", 0.12)));
      o.evolution = nombre(el, options, "evolution", 1);
      o.max = nombre(el, options, "max", 1400);
      o.dpr = nombre(el, options, "dpr", 1.5);
      var g = nombre(el, options, "graine", 3);
      if (g !== graine) { graine = g; simplex = creerSimplex(g); }
      o.trait = teinte("trait", "trait", "var(--bq-flux-trait, var(--c-texte-doux, #5c5348))");
      o.couleurAccent = teinte("couleur-accent", "couleurAccent", "var(--bq-flux-accent, var(--c-accent, #b5532c))");
    }

    function naitre(i) {
      X[i] = Math.random() * largeur;
      Y[i] = Math.random() * hauteur;
      V[i] = 1 + Math.random() * 2.5;
    }

    // Nombre de particules : densité pour 10 000 px², moitié moins sur petit écran ou tactile.
    function semer() {
      var voulu = Math.round(largeur * hauteur / 10000 * o.densite * (petit.matches ? 0.5 : 1));
      voulu = Math.max(0, Math.min(o.max, voulu));
      if (voulu !== n) {
        n = voulu;
        X = new Float32Array(n); Y = new Float32Array(n); V = new Float32Array(n);
        for (var i = 0; i < n; i++) naitre(i);
      }
      nAccent = Math.round(n * o.accent);
    }

    function angle(x, y, z) {
      return simplex(x / o.taille, y / o.taille, z) * Math.PI * 2;
    }

    function avancer(dt) {
      var pas = 70 * o.vitesse * dt, z = t * 0.04 * o.evolution, i, a, x, y;
      // estompage des traces déjà dessinées, indépendant de la cadence
      ctx.globalCompositeOperation = "destination-out";
      ctx.globalAlpha = 1 - Math.pow(1 - o.estompe, dt * 60);
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, largeur, hauteur);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = o.opacite;
      ctx.lineWidth = o.epaisseur;
      ctx.lineCap = "round";
      for (var groupe = 0; groupe < 2; groupe++) {
        var debut = groupe ? nAccent : 0, fin = groupe ? n : nAccent;
        if (fin <= debut) continue;
        ctx.strokeStyle = groupe ? o.trait : o.couleurAccent;
        ctx.beginPath();
        for (i = debut; i < fin; i++) {
          x = X[i]; y = Y[i];
          a = angle(x, y, z);
          X[i] = x + Math.cos(a) * pas;
          Y[i] = y + Math.sin(a) * pas;
          ctx.moveTo(x, y);
          ctx.lineTo(X[i], Y[i]);
          V[i] -= dt;
          if (V[i] < 0 || X[i] < -4 || X[i] > largeur + 4 || Y[i] < -4 || Y[i] > hauteur + 4) naitre(i);
        }
        ctx.stroke();
      }
    }

    // Mouvement réduit : le champ est dessiné une fois, en lignes de courant immobiles.
    function figer() {
      var i, k, x, y, a;
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, largeur, hauteur);
      ctx.globalAlpha = o.opacite * 0.6;
      ctx.lineWidth = o.epaisseur;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (var groupe = 0; groupe < 2; groupe++) {
        var debut = groupe ? nAccent : 0, fin = groupe ? n : nAccent;
        if (fin <= debut) continue;
        ctx.strokeStyle = groupe ? o.trait : o.couleurAccent;
        ctx.beginPath();
        for (i = debut; i < fin; i++) {
          x = X[i]; y = Y[i];
          ctx.moveTo(x, y);
          for (k = 0; k < 40; k++) {
            a = angle(x, y, 0);
            x += Math.cos(a) * 3; y += Math.sin(a) * 3;
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }
    }

    function tailler() {
      ratio = Math.min(window.devicePixelRatio || 1, o.dpr);
      var l = Math.max(1, Math.round(largeur * ratio)), h = Math.max(1, Math.round(hauteur * ratio));
      if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      semer();
      if (mq.matches) figer();
    }

    function image(maintenant) {
      var dt = Math.min((maintenant - dernier) / 1000, 0.05);
      dernier = maintenant;
      t += dt;
      avancer(dt);
      raf = requestAnimationFrame(image);
    }
    function arreter() { if (raf) cancelAnimationFrame(raf); raf = 0; }
    function demarrer() {
      if (raf || mq.matches || !visible || document.hidden) return;
      dernier = performance.now();
      raf = requestAnimationFrame(image);
    }

    var ro = new ResizeObserver(function (entrees) {
      var r = entrees[0].contentRect;
      largeur = r.width; hauteur = r.height;
      tailler();
    });
    var io = new IntersectionObserver(function (entrees) {
      visible = entrees[entrees.length - 1].isIntersecting;
      if (visible) demarrer(); else arreter();
    });
    var mo = new MutationObserver(function () { relire(); tailler(); });
    function surVisibilite() { if (document.hidden) arreter(); else demarrer(); }
    function surMouvement() {
      arreter();
      if (mq.matches) figer(); else ctx.clearRect(0, 0, largeur, hauteur);
      demarrer();
    }
    function surEcran() { tailler(); }

    relire();
    tailler();
    ro.observe(el);
    io.observe(el);
    mo.observe(el, { attributes: true });
    document.addEventListener("visibilitychange", surVisibilite);
    mq.addEventListener("change", surMouvement);
    petit.addEventListener("change", surEcran);
    demarrer();

    var instance = {
      destroy: function () {
        arreter();
        ro.disconnect(); io.disconnect(); mo.disconnect();
        document.removeEventListener("visibilitychange", surVisibilite);
        mq.removeEventListener("change", surMouvement);
        petit.removeEventListener("change", surEcran);
        toile.width = toile.height = 0;
        toile.remove();
        sonde.remove();
        vivants.delete(el);
      }
    };
    vivants.set(el, instance);
    return instance;
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var elements = Array.prototype.slice.call(racine.querySelectorAll("[" + ATTR + "]"));
    if (racine.matches && racine.matches("[" + ATTR + "]")) elements.unshift(racine);
    var instances = elements.map(function (el) { return monter(el, options); });
    return { destroy: function () { instances.forEach(function (i) { i.destroy(); }); } };
  }

  BQ.flux = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
