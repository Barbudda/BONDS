/* Courbes de niveau : un relief de bruit simplex qui évolue très lentement, tracé en lignes
   topographiques par marching squares sur un canvas 2D transparent.
   API : BQ.niveaux.init(racine?, { maille, niveaux, taille, vitesse, epaisseur, maitresse,
   opacite, dpr, instant, graine, trait }) -> { destroy }
   Les mêmes réglages existent en attributs data-bq-niveaux-<nom> et sont relus à chaud. */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var ATTR = "data-bq-niveaux";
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

  // Marching squares : pour chaque combinaison de coins au-dessus du niveau, les paires d'arêtes
  // à relier. Arêtes : 0 haut, 1 droite, 2 bas, 3 gauche. Les cas 5 et 10 (selle) sont à part.
  var SEG = [[], [3, 2], [2, 1], [3, 1], [0, 1], null, [0, 2], [0, 3], [0, 3], [0, 2], null, [0, 1], [3, 1], [2, 1], [3, 2], []];
  var SELLE_A = [0, 3, 1, 2], SELLE_B = [0, 1, 3, 2];

  function monter(el, options) {
    var ancien = vivants.get(el);
    if (ancien) ancien.destroy();

    var toile = document.createElement("canvas");
    toile.className = "bq-niveaux__toile";
    toile.setAttribute("aria-hidden", "true");
    var ctx = toile.getContext && toile.getContext("2d");
    if (!ctx || !window.Path2D) return { destroy: function () {} };

    var sonde = document.createElement("i");
    sonde.hidden = true;
    el.appendChild(sonde);
    el.appendChild(toile);

    var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    var o = {}, raf = 0, t = 0, dernier = 0, visible = true, pair = false;
    var largeur = el.clientWidth, hauteur = el.clientHeight, ratio = 1;
    var simplex = null, graine = null, grille = new Float32Array(0);

    function relire() {
      o.maille = Math.max(4, nombre(el, options, "maille", 14));
      o.niveaux = Math.max(1, nombre(el, options, "niveaux", 10));
      o.taille = Math.max(40, nombre(el, options, "taille", 460));
      o.vitesse = nombre(el, options, "vitesse", 1);
      o.epaisseur = nombre(el, options, "epaisseur", 1);
      o.maitresse = Math.round(nombre(el, options, "maitresse", 5));
      o.opacite = nombre(el, options, "opacite", 1);
      o.dpr = nombre(el, options, "dpr", 1.5);
      o.instant = nombre(el, options, "instant", 40);
      var g = nombre(el, options, "graine", 7);
      if (g !== graine) { graine = g; simplex = creerSimplex(g); }
      sonde.style.color = "";
      sonde.style.color = el.getAttribute(ATTR + "-trait") || options.trait || "var(--bq-niveaux-trait, var(--c-trait, #d3cab8))";
      o.trait = getComputedStyle(sonde).color;
    }

    function dessiner() {
      var T = (mq.matches ? o.instant : t) * 0.03;
      var m = o.maille, f = 1 / o.taille, k = o.niveaux / 2;
      var cols = Math.ceil(largeur / m) + 1, rangs = Math.ceil(hauteur / m) + 1;
      if (grille.length < cols * rangs) grille = new Float32Array(cols * rangs);
      var i, j, x, y;
      for (j = 0; j < rangs; j++) {
        for (i = 0; i < cols; i++) {
          x = i * m * f; y = j * m * f;
          grille[j * cols + i] = (simplex(x, y, T) + 0.5 * simplex(x * 2 + 11, y * 2 + 7, T * 1.4 + 5)) * k;
        }
      }

      var fin = new Path2D(), fort = new Path2D();
      var a, b, c, d, x0, y0, px = 0, py = 0;
      // point où le niveau N coupe l'arête donnée de la case courante
      function couper(arete, N) {
        if (arete === 0) { px = x0 + m * (N - a) / (b - a); py = y0; }
        else if (arete === 1) { px = x0 + m; py = y0 + m * (N - b) / (c - b); }
        else if (arete === 2) { px = x0 + m * (N - d) / (c - d); py = y0 + m; }
        else { px = x0; py = y0 + m * (N - a) / (d - a); }
      }
      for (j = 0; j < rangs - 1; j++) {
        for (i = 0; i < cols - 1; i++) {
          a = grille[j * cols + i]; b = grille[j * cols + i + 1];
          d = grille[(j + 1) * cols + i]; c = grille[(j + 1) * cols + i + 1];
          var bas = Math.min(a, b, c, d), haut = Math.max(a, b, c, d);
          x0 = i * m; y0 = j * m;
          for (var N = Math.ceil(bas); N <= haut; N++) {
            var cas = (a > N ? 8 : 0) | (b > N ? 4 : 0) | (c > N ? 2 : 0) | (d > N ? 1 : 0);
            if (cas === 0 || cas === 15) continue;
            var seg = SEG[cas];
            if (!seg) {
              var dessus = (a + b + c + d) / 4 > N;
              seg = (cas === 5) === dessus ? SELLE_A : SELLE_B;
            }
            var chemin = o.maitresse > 0 && ((N % o.maitresse) + o.maitresse) % o.maitresse === 0 ? fort : fin;
            for (var s = 0; s < seg.length; s += 2) {
              couper(seg[s], N); chemin.moveTo(px, py);
              couper(seg[s + 1], N); chemin.lineTo(px, py);
            }
          }
        }
      }

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, largeur, hauteur);
      ctx.strokeStyle = o.trait;
      ctx.globalAlpha = o.opacite;
      ctx.lineCap = "round";
      ctx.lineWidth = o.epaisseur;
      ctx.stroke(fin);
      ctx.lineWidth = o.epaisseur * 1.8;
      ctx.stroke(fort);
    }

    function tailler() {
      ratio = Math.min(window.devicePixelRatio || 1, o.dpr);
      var l = Math.max(1, Math.round(largeur * ratio)), h = Math.max(1, Math.round(hauteur * ratio));
      if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; }
      dessiner();
    }

    // Le relief bouge très lentement : une image sur deux suffit (30 par seconde).
    function image(maintenant) {
      t += Math.min((maintenant - dernier) / 1000, 0.1) * o.vitesse;
      dernier = maintenant;
      pair = !pair;
      if (pair) dessiner();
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
    function surMouvement() { arreter(); dessiner(); demarrer(); }

    relire();
    tailler();
    ro.observe(el);
    io.observe(el);
    mo.observe(el, { attributes: true });
    document.addEventListener("visibilitychange", surVisibilite);
    mq.addEventListener("change", surMouvement);
    demarrer();

    var instance = {
      destroy: function () {
        arreter();
        ro.disconnect(); io.disconnect(); mo.disconnect();
        document.removeEventListener("visibilitychange", surVisibilite);
        mq.removeEventListener("change", surMouvement);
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

  BQ.niveaux = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
