/* ASCII : une grille de caractères dont la densité suit un bruit simplex lent et s'épaissit
   autour du curseur. Canvas 2D transparent, police mono du thème, quelques images par seconde.
   API : BQ.ascii.init(racine?, { taille, motif, vitesse, cadence, contraste, curseur, opacite,
   rampe, police, dpr, instant, graine, trait, accent }) -> { destroy }
   Les mêmes réglages existent en attributs data-bq-ascii-<nom> et sont relus à chaud. */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var ATTR = "data-bq-ascii";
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
    toile.className = "bq-ascii__toile";
    toile.setAttribute("aria-hidden", "true");
    var ctx = toile.getContext && toile.getContext("2d");
    if (!ctx) return { destroy: function () {} };

    var sonde = document.createElement("i");
    sonde.hidden = true;
    el.appendChild(sonde);
    el.appendChild(toile);

    var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    var o = {}, raf = 0, t = 0, dernier = 0, visible = true, mort = false;
    var largeur = el.clientWidth, hauteur = el.clientHeight, ratio = 1;
    var simplex = null, graine = null;
    var cols = 0, rangs = 0, lc = 8, hc = 18, etat = new Int16Array(0);
    // curseur : position visée (fenêtre), position lissée (bloc), force entre 0 et 1
    var visee = null, sx = 0, sy = 0, force = 0;

    function relire() {
      o.taille = Math.max(8, nombre(el, options, "taille", 14));
      o.motif = Math.max(40, nombre(el, options, "motif", 260));
      o.vitesse = nombre(el, options, "vitesse", 1);
      o.cadence = Math.min(60, Math.max(1, nombre(el, options, "cadence", 12)));
      o.contraste = Math.max(0.2, nombre(el, options, "contraste", 1.6));
      o.curseur = Math.max(0, nombre(el, options, "curseur", 180));
      o.opacite = nombre(el, options, "opacite", 0.45);
      o.dpr = nombre(el, options, "dpr", 2);
      o.instant = nombre(el, options, "instant", 30);
      o.rampe = el.getAttribute(ATTR + "-rampe") || options.rampe || " .:-=+*#%";
      var g = nombre(el, options, "graine", 11);
      if (g !== graine) { graine = g; simplex = creerSimplex(g); }
      sonde.style.color = "";
      sonde.style.color = el.getAttribute(ATTR + "-trait") || options.trait || "var(--bq-ascii-trait, var(--c-texte-doux, #5c5348))";
      o.trait = getComputedStyle(sonde).color;
      sonde.style.color = "";
      sonde.style.color = el.getAttribute(ATTR + "-accent") || options.accent || "var(--bq-ascii-accent, var(--c-accent, #b5532c))";
      o.accent = getComputedStyle(sonde).color;
      sonde.style.fontFamily = "";
      sonde.style.fontFamily = el.getAttribute(ATTR + "-police") || options.police || "var(--bq-ascii-police, var(--f-mono, ui-monospace, monospace))";
      o.police = getComputedStyle(sonde).fontFamily || "monospace";
      toile.style.opacity = o.opacite;
    }

    function mesurer() {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.font = o.taille + "px " + o.police;
      lc = Math.max(4, Math.ceil(ctx.measureText("M").width || o.taille * 0.6));
      hc = Math.round(o.taille * 1.3);
      cols = Math.ceil(largeur / lc);
      rangs = Math.ceil(hauteur / hc);
      etat = new Int16Array(cols * rangs);
      for (var i = 0; i < etat.length; i++) etat[i] = -1;
      ctx.clearRect(0, 0, largeur, hauteur);
    }

    // Ne redessine que les cases dont le caractère ou la couleur a changé.
    function dessiner() {
      var T = (mq.matches ? o.instant : t) * 0.12;
      var rampe = o.rampe, len = rampe.length, r2 = 2 * o.curseur * o.curseur;
      var encre = "", i, j, k = 0;
      ctx.font = o.taille + "px " + o.police;
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      for (j = 0; j < rangs; j++) {
        var cy = (j + 0.5) * hc;
        for (i = 0; i < cols; i++, k++) {
          var cx = (i + 0.5) * lc;
          var v = Math.pow(Math.min(1, Math.max(0, 0.5 + 0.55 * simplex(cx / o.motif, cy / o.motif, T))), o.contraste);
          var halo = 0;
          if (force > 0.01 && r2 > 0) {
            var dx = cx - sx, dy = cy - sy;
            halo = force * Math.exp(-(dx * dx + dy * dy) / r2);
          }
          var rang = Math.min(len - 1, Math.floor(Math.min(0.999, v + halo * 0.7) * len));
          var cle = rang * 2 + (halo > 0.3 ? 1 : 0);
          if (cle === etat[k]) continue;
          etat[k] = cle;
          ctx.clearRect(i * lc, j * hc, lc, hc);
          var signe = rampe.charAt(rang);
          if (signe === " ") continue;
          var couleur = halo > 0.3 ? o.accent : o.trait;
          if (couleur !== encre) { ctx.fillStyle = couleur; encre = couleur; }
          ctx.fillText(signe, cx, cy);
        }
      }
    }

    function tailler() {
      ratio = Math.min(window.devicePixelRatio || 1, o.dpr);
      var l = Math.max(1, Math.round(largeur * ratio)), h = Math.max(1, Math.round(hauteur * ratio));
      if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; }
      mesurer();
      dessiner();
    }

    function suivreCurseur() {
      var dedans = false;
      if (visee && o.curseur > 0) {
        var r = el.getBoundingClientRect();
        var x = visee.x - r.left, y = visee.y - r.top;
        dedans = x >= 0 && y >= 0 && x <= r.width && y <= r.height;
        if (dedans) {
          if (force < 0.02) { sx = x; sy = y; }
          sx += (x - sx) * 0.45;
          sy += (y - sy) * 0.45;
        }
      }
      force += ((dedans ? 1 : 0) - force) * 0.3;
    }

    function image(maintenant) {
      raf = requestAnimationFrame(image);
      var ecart = maintenant - dernier;
      if (ecart < 1000 / o.cadence) return;
      dernier = maintenant;
      t += Math.min(ecart / 1000, 0.25) * o.vitesse;
      suivreCurseur();
      dessiner();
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
    function surMouvement() { arreter(); force = 0; tailler(); demarrer(); }
    // Souris et stylet seulement : au doigt, le fond ne réagit pas.
    function surPointeur(e) {
      if (e.pointerType === "touch") return;
      visee = { x: e.clientX, y: e.clientY };
    }
    function surSortie() { visee = null; }

    relire();
    tailler();
    ro.observe(el);
    io.observe(el);
    mo.observe(el, { attributes: true });
    document.addEventListener("visibilitychange", surVisibilite);
    mq.addEventListener("change", surMouvement);
    window.addEventListener("pointermove", surPointeur, { passive: true });
    document.documentElement.addEventListener("pointerleave", surSortie);
    // La police du thème peut arriver après le premier dessin : on remesure la grille.
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { if (!mort) { relire(); tailler(); } });
    }
    demarrer();

    var instance = {
      destroy: function () {
        mort = true;
        arreter();
        ro.disconnect(); io.disconnect(); mo.disconnect();
        document.removeEventListener("visibilitychange", surVisibilite);
        mq.removeEventListener("change", surMouvement);
        window.removeEventListener("pointermove", surPointeur);
        document.documentElement.removeEventListener("pointerleave", surSortie);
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

  BQ.ascii = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
