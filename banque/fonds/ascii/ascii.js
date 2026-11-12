/* ASCII : une grille de caractères dont la densité suit un bruit simplex lent, ou la luminance
   d'une vraie photo, et s'épaissit autour du curseur. Canvas 2D transparent, police mono du
   thème, quelques images par seconde.
   API : BQ.ascii.init(racine?, { taille, motif, vitesse, cadence, contraste, curseur, opacite,
   rampe, police, dpr, instant, graine, trait, accent }) -> { destroy }
   Mode photo : dès que le conteneur contient une <img> (ou porte data-bq-ascii-image), la densité
   des caractères suit la photo. Options en plus : { image, couleur: "theme"|"photo", ondulation,
   niveaux, inverse }, cadrage par data-bq-point. Si les pixels ne sont pas lisibles (autre
   origine sans CORS, file://), l'image d'origine reste affichée, sans erreur.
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

    // Mode photo : l'<img> reste dans le DOM (texte alternatif, repli), le canvas la remplace à l'œil.
    var img = el.querySelector("img"), creee = false;
    var source = el.getAttribute(ATTR + "-image") || options.image;
    if (!img && source) {
      img = document.createElement("img");
      img.alt = "";
      img.decoding = "async";
      img.src = source;
      el.appendChild(img);
      creee = true;
    }
    var photo = null, echec = false, tour = 0, tampon = null;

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

    function classe(nom, oui) {
      if (el.classList.contains(nom) !== oui) el.classList.toggle(nom, oui);
    }
    // Luminosité d'une couleur CSS quelconque (hex, oklch, color-mix), lue sur un pixel de canvas.
    var pixel = null;
    function luma(css) {
      if (!pixel) {
        var c1 = document.createElement("canvas");
        c1.width = c1.height = 1;
        pixel = c1.getContext("2d", { willReadFrequently: true });
      }
      pixel.fillStyle = "#000";
      pixel.fillStyle = css;
      pixel.fillRect(0, 0, 1, 1);
      var c = pixel.getImageData(0, 0, 1, 1).data;
      return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
    }

    function relire() {
      // Avec une photo, les défauts changent : corps plus petit, champ opaque, encre du texte.
      var ph = !!img && !echec;
      classe("bq-ascii--photo", ph);
      o.taille = Math.max(ph ? 6 : 8, nombre(el, options, "taille", ph ? 10 : 14));
      o.motif = Math.max(40, nombre(el, options, "motif", 260));
      o.vitesse = nombre(el, options, "vitesse", 1);
      o.cadence = Math.min(60, Math.max(1, nombre(el, options, "cadence", 12)));
      o.contraste = Math.max(0.2, nombre(el, options, "contraste", ph ? 1.2 : 1.6));
      o.curseur = Math.max(0, nombre(el, options, "curseur", ph ? 110 : 180));
      o.opacite = nombre(el, options, "opacite", ph ? 1 : 0.45);
      o.ondulation = Math.max(0, nombre(el, options, "ondulation", 0.12));
      o.niveaux = nombre(el, options, "niveaux", 1) > 0;
      o.couleur = (el.getAttribute(ATTR + "-couleur") || options.couleur || "theme") === "photo" ? "photo" : "theme";
      var inv = el.getAttribute(ATTR + "-inverse");
      o.inverse = inv !== null ? inv !== "0" && inv !== "false" : !!options.inverse;
      o.dpr = nombre(el, options, "dpr", 2);
      o.instant = nombre(el, options, "instant", 30);
      o.rampe = el.getAttribute(ATTR + "-rampe") || options.rampe || (ph ? " .:-=+*#%@" : " .:-=+*#%");
      // Une photo demande des caractères gras et des lignes serrées pour tenir ses noirs.
      o.graisse = Math.round(nombre(el, options, "graisse", ph ? 700 : 400));
      o.interligne = Math.max(0.8, nombre(el, options, "interligne", ph ? 1.1 : 1.3));
      var g = nombre(el, options, "graine", 11);
      if (g !== graine) { graine = g; simplex = creerSimplex(g); }
      sonde.style.color = "";
      sonde.style.color = el.getAttribute(ATTR + "-trait") || options.trait || (ph ? "var(--bq-ascii-trait, var(--c-texte, #1f1b16))" : "var(--bq-ascii-trait, var(--c-texte-doux, #5c5348))");
      o.trait = getComputedStyle(sonde).color;
      // Encre sombre sur fond clair : les ombres de la photo portent les caractères pleins.
      // Encre claire sur fond sombre : ce sont les lumières.
      sonde.style.color = "";
      sonde.style.color = "var(--bq-ascii-fond, var(--c-fond, #f3efe6))";
      o.sombreSurClair = luma(o.trait) < luma(getComputedStyle(sonde).color);
      if (img) {
        var point = img.getAttribute("data-bq-point") || el.getAttribute("data-bq-point") || "";
        if (img.style.objectPosition !== point && (point || img.style.objectPosition)) img.style.objectPosition = point;
      }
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
      ctx.font = o.graisse + " " + o.taille + "px " + o.police;
      var chasse = ctx.measureText("M").width || o.taille * 0.6;
      // Photo : case calée au pixel d'écran le plus proche, sans jour entre deux blocs pleins.
      lc = img && !echec ? Math.max(3, Math.round(chasse * ratio) / ratio) : Math.max(4, Math.ceil(chasse));
      hc = Math.round(o.taille * o.interligne);
      cols = Math.ceil(largeur / lc);
      rangs = Math.ceil(hauteur / hc);
      etat = new Int16Array(cols * rangs);
      for (var i = 0; i < etat.length; i++) etat[i] = -1;
      ctx.clearRect(0, 0, largeur, hauteur);
      if (img && !echec) echantillonner();
    }

    // Lit la photo à raison d'un pixel par case, recadrée comme object-fit: cover.
    function echantillonner() {
      photo = null;
      if (!img.complete || !img.naturalWidth || cols < 1 || rangs < 1) { classe("bq-ascii--rendu", false); return; }
      var d;
      try {
        tampon = tampon || document.createElement("canvas");
        tampon.width = cols; tampon.height = rangs;
        var c2 = tampon.getContext("2d", { willReadFrequently: true });
        var nw = img.naturalWidth, nh = img.naturalHeight, bl = cols * lc, bh = rangs * hc;
        var e = Math.max(bl / nw, bh / nh), vw = bl / e, vh = bh / e;
        var p = (img.getAttribute("data-bq-point") || el.getAttribute("data-bq-point") || "50% 50%").trim().split(/\s+/);
        var px = parseFloat(p[0]) / 100, py = parseFloat(p[1] || p[0]) / 100;
        if (!isFinite(px)) px = 0.5;
        if (!isFinite(py)) py = 0.5;
        c2.imageSmoothingQuality = "high";
        c2.fillStyle = "#fff";
        c2.fillRect(0, 0, cols, rangs);
        c2.drawImage(img, (nw - vw) * px, (nh - vh) * py, vw, vh, 0, 0, cols, rangs);
        d = c2.getImageData(0, 0, cols, rangs).data;
      } catch (err) {
        // Pixels illisibles (CORS, file://) : l'image d'origine reste affichée.
        classe("bq-ascii--rendu", false);
        return;
      }
      var n = cols * rangs, lum = new Float32Array(n), histo = new Uint32Array(256), i, k;
      for (i = 0, k = 0; i < n; i++, k += 4) {
        var g = (0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2]) | 0;
        lum[i] = g;
        histo[g]++;
      }
      var bas = 0, haut = 255, gamma = 1, cumul;
      if (o.niveaux) {
        for (cumul = 0, bas = 0; bas < 255 && (cumul += histo[bas]) < n * 0.01; bas++);
        for (cumul = 0, haut = 255; haut > 0 && (cumul += histo[haut]) < n * 0.01; haut--);
        if (haut - bas < 24) { bas = 0; haut = 255; }
        var mediane = 0;
        for (cumul = 0; mediane < 255 && (cumul += histo[mediane]) < n * 0.5; mediane++);
        var m = Math.min(0.95, Math.max(0.05, (mediane - bas) / (haut - bas)));
        gamma = Math.min(1.6, Math.max(0.6, Math.log(0.5) / Math.log(m)));
      }
      for (i = 0; i < n; i++) {
        var ton = Math.min(1, Math.max(0, (lum[i] - bas) / (haut - bas)));
        lum[i] = gamma !== 1 ? Math.pow(ton, gamma) : ton;
      }
      // Mode couleur : la densité dit déjà la luminance, la couleur ne garde que la teinte. On la
      // fonce sur fond clair, on l'éclaircit sur fond sombre, pour que chaque caractère se lise.
      for (i = 0, k = 0; i < n; i++, k += 4) {
        var l = 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2];
        if (o.sombreSurClair) {
          if (l > 105) { var f = 105 / l; d[k] *= f; d[k + 1] *= f; d[k + 2] *= f; }
        } else if (l < 165) {
          var t = (165 - l) / (255 - l);
          d[k] += (255 - d[k]) * t; d[k + 1] += (255 - d[k + 1]) * t; d[k + 2] += (255 - d[k + 2]) * t;
        }
      }
      photo = { lum: lum, rvb: d };
      classe("bq-ascii--rendu", true);
    }

    // Ne redessine que les cases dont le caractère ou la couleur a changé.
    function dessiner() {
      var T = (mq.matches ? o.instant : t) * 0.12;
      var rampe = o.rampe, len = rampe.length, r2 = 2 * o.curseur * o.curseur;
      var encre = "", i, j, k = 0;
      if (img && !echec && !photo) return; // photo attendue : rien à dessiner pour l'instant
      var lum = photo ? photo.lum : null, rvb = photo ? photo.rvb : null;
      var teinte = photo && o.couleur === "photo";
      var sens = o.sombreSurClair !== o.inverse, onde = mq.matches ? 0 : o.ondulation;
      // Sur une photo, le curseur épaissit à peine le champ : il ne doit pas la recouvrir.
      var pousse = lum ? 0.3 : 0.7, seuilAccent = lum ? 0.55 : 0.3;
      ctx.font = o.graisse + " " + o.taille + "px " + o.police;
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      for (j = 0; j < rangs; j++) {
        var cy = (j + 0.5) * hc;
        for (i = 0; i < cols; i++, k++) {
          var cx = (i + 0.5) * lc;
          var v;
          if (lum) {
            v = (lum[k] - 0.5) * o.contraste + 0.5;
            if (sens) v = 1 - v;
            if (onde > 0) v += onde * simplex(cx / o.motif, cy / o.motif, T);
            v = Math.min(1, Math.max(0, v));
          } else {
            v = Math.pow(Math.min(1, Math.max(0, 0.5 + 0.55 * simplex(cx / o.motif, cy / o.motif, T))), o.contraste);
          }
          var halo = 0;
          if (force > 0.01 && r2 > 0) {
            var dx = cx - sx, dy = cy - sy;
            halo = force * Math.exp(-(dx * dx + dy * dy) / r2);
          }
          var rang = Math.min(len - 1, Math.floor(Math.min(0.999, v + halo * pousse) * len));
          var cle = rang * 2 + (halo > seuilAccent ? 1 : 0);
          if (cle === etat[k]) continue;
          etat[k] = cle;
          ctx.clearRect(i * lc, j * hc, lc, hc);
          var signe = rampe.charAt(rang);
          if (signe === " ") continue;
          var couleur = halo > seuilAccent ? o.accent : teinte ? "rgb(" + rvb[k * 4] + "," + rvb[k * 4 + 1] + "," + rvb[k * 4 + 2] + ")" : o.trait;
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
    // Photo : on attend le décodage, on relit les pixels à chaque chargement et sur bq:photos.
    function surErreur() {
      echec = true; photo = null;
      classe("bq-ascii--rendu", false);
      classe("bq-ascii--echec", true);
      relire(); tailler(); // le champ de bruit prend la place de la photo absente
    }
    function attendre() {
      var jeton = ++tour;
      if (!img.complete) return; // l'évènement load rappellera
      if (!img.naturalWidth) { surErreur(); return; }
      if (echec) { echec = false; classe("bq-ascii--echec", false); relire(); }
      var suite = function () { if (jeton === tour && !mort) tailler(); };
      if (img.decode) img.decode().then(suite, suite); else suite();
    }

    relire();
    tailler();
    ro.observe(el);
    io.observe(el);
    mo.observe(el, { attributes: true });
    if (img) {
      mo.observe(img, { attributes: true, attributeFilter: ["data-bq-point"] });
      img.addEventListener("load", attendre);
      img.addEventListener("error", surErreur);
      document.addEventListener("bq:photos", attendre);
      attendre();
    }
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
        if (img) {
          img.removeEventListener("load", attendre);
          img.removeEventListener("error", surErreur);
          document.removeEventListener("bq:photos", attendre);
          img.style.objectPosition = "";
          if (creee) img.remove();
        }
        el.classList.remove("bq-ascii--photo", "bq-ascii--rendu", "bq-ascii--echec");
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
