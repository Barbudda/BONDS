/* Ondes océan : lignes de houle au trait, en canvas 2D. Deux vues : "haut" (les lignes de crête
   descendent vers le rivage, vues de la falaise) et "profil" (quelques vagues en coupe).
   API : BQ.ondes.init(racine?, { vue, lignes, amplitude, longueur, vitesse, epaisseur, opacite,
   dpr, instant, trait }) -> { destroy }
   vue se règle aussi par la valeur de data-bq-ondes, le reste par data-bq-ondes-<nom>. */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var ATTR = "data-bq-ondes";
  var vivants = new WeakMap();

  function nombre(el, options, cle, defaut) {
    var a = el.getAttribute(ATTR + "-" + cle);
    var v = a !== null && a !== "" ? parseFloat(a) : options[cle];
    return typeof v === "number" && isFinite(v) ? v : defaut;
  }

  // bruit de valeur 2D, entre 0 et 1
  function hash(x, y) {
    var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }
  function bruit(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    var a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }

  function monter(el, options) {
    var ancien = vivants.get(el);
    if (ancien) ancien.destroy();

    var toile = document.createElement("canvas");
    toile.className = "bq-ondes__toile";
    toile.setAttribute("aria-hidden", "true");
    var ctx = toile.getContext && toile.getContext("2d");
    if (!ctx) return { destroy: function () {} };

    var sonde = document.createElement("i");
    sonde.hidden = true;
    el.appendChild(sonde);
    el.appendChild(toile);

    var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    var o = {}, raf = 0, t = 0, dernier = 0, visible = true;
    var largeur = el.clientWidth, hauteur = el.clientHeight, ratio = 1;

    function relire() {
      o.vue = (el.getAttribute(ATTR) || options.vue) === "profil" ? "profil" : "haut";
      o.lignes = Math.max(1, Math.round(nombre(el, options, "lignes", o.vue === "profil" ? 5 : 22)));
      o.amplitude = nombre(el, options, "amplitude", 1);
      o.longueur = Math.max(40, nombre(el, options, "longueur", 520));
      o.vitesse = nombre(el, options, "vitesse", 1);
      o.epaisseur = nombre(el, options, "epaisseur", 1);
      o.opacite = nombre(el, options, "opacite", 0.3);
      o.dpr = nombre(el, options, "dpr", 1.5);
      o.instant = nombre(el, options, "instant", 10);
      sonde.style.color = "";
      sonde.style.color = el.getAttribute(ATTR + "-trait") || options.trait || "var(--bq-ondes-trait, var(--c-texte, #1f1b16))";
      o.trait = getComputedStyle(sonde).color;
    }

    // Vue de haut : chaque ligne est une crête qui descend, courbée par un champ de bruit commun.
    function vueHaut(T) {
      var n = o.lignes, pas = 8, i, x;
      for (i = 0; i < n; i++) {
        var f = ((i + T * 0.12) % n) / n;
        var y0 = hauteur * Math.pow(f, 1.5);
        var amp = o.amplitude * (10 + 44 * f);
        var v = y0 / o.longueur;
        ctx.globalAlpha = o.opacite * Math.min(1, f * 4) * Math.min(1, (1 - f) * 6);
        ctx.beginPath();
        for (x = -pas; x <= largeur + pas; x += pas) {
          var u = x / o.longueur;
          ctx.lineTo(x, y0 +
            amp * 2 * (bruit(u * 1.3 + 3.1, v * 2.2 - T * 0.04) - 0.5) +
            amp * 0.6 * (bruit(u * 4.1, v * 5 + T * 0.1) - 0.5));
        }
        ctx.stroke();
      }
    }

    // Vue de profil : vagues de Gerstner, crêtes resserrées, les plus proches plus grandes.
    function vueProfil(T) {
      var n = o.lignes, pas = 6, j, u;
      for (j = 0; j < n; j++) {
        var g = n > 1 ? j / (n - 1) : 1;
        var base = hauteur * (0.42 + 0.5 * g);
        var lambda = o.longueur * (0.55 + 0.45 * g);
        var A = o.amplitude * lambda * 0.045;
        var k = 6.2832 / lambda, w = T * (0.5 + 0.5 * g), phi = j * 1.9;
        ctx.globalAlpha = o.opacite * (0.35 + 0.65 * g);
        ctx.beginPath();
        for (u = -lambda; u <= largeur + lambda; u += pas) {
          var th = k * u - w + phi;
          var m = 0.65 + 0.35 * bruit(u / (lambda * 2.5) + j * 7.3, T * 0.03);
          ctx.lineTo(u - (0.7 / k) * m * Math.sin(th), base - A * m * Math.cos(th));
        }
        ctx.stroke();
      }
    }

    function dessiner() {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, largeur, hauteur);
      ctx.strokeStyle = o.trait;
      ctx.lineWidth = o.epaisseur;
      ctx.lineJoin = "round";
      if (o.vue === "profil") vueProfil(mq.matches ? o.instant : t);
      else vueHaut(mq.matches ? o.instant : t);
    }

    function tailler() {
      ratio = Math.min(window.devicePixelRatio || 1, o.dpr);
      var l = Math.max(1, Math.round(largeur * ratio)), h = Math.max(1, Math.round(hauteur * ratio));
      if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; }
      dessiner();
    }

    function image(maintenant) {
      t += Math.min((maintenant - dernier) / 1000, 0.1) * o.vitesse;
      dernier = maintenant;
      dessiner();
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

  BQ.ondes = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
