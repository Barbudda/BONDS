/* Particules d'image : une vraie <img> est échantillonnée sur une grille et devient des milliers
   de points. La progression les fait partir d'un nuage dispersé et se rassembler pour former
   l'image, puis l'inverse en sortie.
   Deux rendus, choisis tout seuls :
     « points »   : les couleurs sont lues dans l'image (getImageData), points ronds ou carrés,
                    dessinés directement dans un tampon de pixels ;
     « mosaique » : la lecture des pixels est interdite (image d'une autre origine sans CORS, ou
                    page ouverte en file://) : chaque point est un petit carreau de l'image posé
                    par drawImage. Mêmes trajectoires, couleurs de l'image seulement.
   API : BQ.particules.init(racine?, { pilote, densite, taille, dispersion, couleur, forme, max,
         fondu, debord, plage, tourbillon, flottement, nuage, dpr })
         -> { destroy, progres(p, sortie?), etat() } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var ATTR = "data-bq-particules";
  var vivants = new WeakMap();

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function seg(p, a, b) { return a === b ? (p >= b ? 1 : 0) : clamp((p - a) / (b - a)); }
  function nombres(txt) { return String(txt == null ? "" : txt).trim().split(/[\s,;]+/).map(parseFloat).filter(function (n) { return !isNaN(n); }); }

  // Hasard reproductible : le même nuage à chaque reconstruction (redimensionnement).
  function graine(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // N'importe quelle couleur CSS (hex, oklch, variable) vers [r, v, b] entre 0 et 255.
  var encre = null;
  function couleurCss(sonde, valeur) {
    sonde.style.color = "";
    sonde.style.color = valeur;
    if (!encre) {
      var c = document.createElement("canvas");
      c.width = c.height = 1;
      encre = c.getContext("2d", { willReadFrequently: true });
    }
    if (!encre) return [31, 27, 22];
    encre.clearRect(0, 0, 1, 1);
    encre.fillStyle = "#000";
    encre.fillStyle = getComputedStyle(sonde).color;
    encre.fillRect(0, 0, 1, 1);
    var d = encre.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  }

  function creer(el, o) {
    var img = el.querySelector("img");
    var inerte = { el: el, destroy: function () { delete el.bqPilote; }, progres: function () {}, etat: function () { return { mode: "inerte", points: 0, tourne: false }; } };
    if (!img) return inerte;

    // Mouvement réduit : l'image finale, directement. Aucun canvas.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.classList.add("bq-particules--statique");
      el.bqPilote = { progres: function () {} };
      inerte.destroy = function () { el.classList.remove("bq-particules--statique"); delete el.bqPilote; };
      return inerte;
    }

    var toile = document.createElement("canvas");
    toile.className = "bq-particules__toile";
    toile.setAttribute("aria-hidden", "true");
    var ctx = null;
    try { ctx = toile.getContext("2d"); } catch (e) {}
    if (!ctx) return inerte;
    var ech = document.createElement("canvas"), ectx = ech.getContext("2d", { willReadFrequently: true });
    var sonde = document.createElement("i");
    sonde.hidden = true;
    el.appendChild(sonde);
    el.appendChild(toile);
    el.classList.add("bq-particules--pret");

    var externe = (o.pilote || el.getAttribute("data-bq-pilote")) === "externe" || el.hasAttribute("data-bq-scene-piece");

    function lire(nom, cle, repli) {
      var v = parseFloat(o[cle] != null ? o[cle] : el.getAttribute(ATTR + "-" + nom));
      return isNaN(v) ? repli : v;
    }
    function texte(nom, cle, repli) { return o[cle] != null ? String(o[cle]) : (el.getAttribute(ATTR + "-" + nom) || repli); }

    var R = {};
    function relire() {
      R.densite = Math.max(0.2, lire("densite", "densite", 1));
      R.taille = Math.max(0.1, lire("taille", "taille", 0.72));
      R.dispersion = Math.max(0, lire("dispersion", "dispersion", 1));
      R.couleur = texte("couleur", "couleur", "image");
      R.carre = texte("forme", "forme", "rond") === "carre";
      R.max = lire("max", "max", 0);
      R.debord = Math.max(0, lire("debord", "debord", 0.3));
      R.tourbillon = lire("tourbillon", "tourbillon", 0.9);
      R.flottement = Math.max(0, lire("flottement", "flottement", 1));
      R.nuage = clamp(lire("nuage", "nuage", 0.6));
      R.dpr = Math.max(0.5, lire("dpr", "dpr", 1.5));
      var f = texte("fondu", "fondu", "0.88 1");
      R.fondu = f === "non" ? null : (nombres(f).length >= 2 ? nombres(f) : [0.88, 1]);
      var pl = nombres(texte("plage", "plage", ""));
      R.plage = pl.length >= 4 ? pl : pl.length >= 2 ? [pl[0], pl[1], 2, 3] : [0.1, 0.42, 0.66, 0.95];
    }

    var n = 0, mode = "points", pret = false;
    var TX, TY, OX, OY, DL, PH, RD, CO, AL, SX, SY;
    var cw = 0, ch = 0, dpr = 1, tampon = null, u32 = null, masques = {};
    var cible = 0, valeur = -1, dessinee = -1, opImg = -1, opToile = -1;
    var raf = 0, dernier = 0, aLecran = !("IntersectionObserver" in window), io = null, ro = null, mo = null, attente = 0;

    function point() {
      var src = img.getAttribute("data-bq-point") || el.getAttribute("data-bq-point");
      var p = nombres(src);
      if (src) el.style.setProperty("--bq-photo-point", src);
      return p.length >= 2 ? [clamp(p[0] / 100), clamp(p[1] / 100)] : [0.5, 0.5];
    }

    // L'image, recadrée comme object-fit: cover, réduite à une case par point.
    function echantillonner(cols, rows, pt) {
      ech.width = cols; ech.height = rows;
      var iw = img.naturalWidth, ih = img.naturalHeight;
      var s = Math.max(cols / iw, rows / ih), dw = iw * s, dh = ih * s;
      ectx.clearRect(0, 0, cols, rows);
      try {
        ectx.drawImage(img, (cols - dw) * pt[0], (rows - dh) * pt[1], dw, dh);
        return ectx.getImageData(0, 0, cols, rows).data;
      } catch (e) { return null; }
    }

    function construire() {
      attente = 0;
      relire();
      var W = el.clientWidth, H = el.clientHeight;
      n = 0; pret = false; masques = {};
      if (!W || !H || !img.complete || !img.naturalWidth) { el.classList.remove("bq-particules--charge"); return; }

      var leger = window.innerWidth < 760 || window.matchMedia("(pointer: coarse)").matches;
      var plafond = R.max > 0 ? R.max : (leger ? 6000 : 16000);
      var pt = point();
      var pas, cols, rows, data;
      function grille(limite) {
        pas = 6 / R.densite;
        if ((W / pas) * (H / pas) > limite) pas = Math.sqrt((W * H) / limite);
        cols = Math.max(2, Math.round(W / pas));
        rows = Math.max(2, Math.round(H / pas));
        data = echantillonner(cols, rows, pt);
      }
      grille(plafond);
      mode = data ? "points" : "mosaique";
      // Le rendu en carreaux coûte un drawImage par point : on en garde moins.
      if (!data && cols * rows > Math.min(plafond, 7000)) grille(Math.min(plafond, 7000));

      // Marge autour du cadre pour le nuage. En largeur elle s'arrête au bord de la page :
      // la pièce ne crée jamais de défilement horizontal.
      var r = el.getBoundingClientRect(), pageL = document.documentElement.clientWidth;
      var marge = Math.round(Math.min(R.debord * Math.max(W, H), 480));
      var mx = Math.max(0, Math.min(marge, Math.floor(r.left), Math.floor(pageL - r.right)));
      var my = marge;
      dpr = Math.min(window.devicePixelRatio || 1, R.dpr);
      var surface = (W + 2 * mx) * (H + 2 * my);
      if (surface * dpr * dpr > 4.6e6) dpr = Math.sqrt(4.6e6 / surface);
      cw = Math.max(1, Math.round((W + 2 * mx) * dpr));
      ch = Math.max(1, Math.round((H + 2 * my) * dpr));
      toile.width = cw; toile.height = ch;
      el.style.setProperty("--bq-particules-marge-x", mx + "px");
      el.style.setProperty("--bq-particules-marge-y", my + "px");

      var teinte = null, claire = false;
      if (data && R.couleur !== "image") {
        teinte = couleurCss(sonde, R.couleur === "theme" ? "var(--bq-particules-couleur, var(--c-texte, #1f1b16))" : R.couleur);
        // Encre claire (thème sombre) : ce sont les zones claires de l'image qui portent les points.
        claire = (0.2126 * teinte[0] + 0.7152 * teinte[1] + 0.0722 * teinte[2]) / 255 > 0.5;
      }

      var total = cols * rows;
      TX = new Float32Array(total); TY = new Float32Array(total);
      OX = new Float32Array(total); OY = new Float32Array(total);
      DL = new Float32Array(total); PH = new Float32Array(total); RD = new Float32Array(total);
      CO = new Uint32Array(total); AL = new Uint8Array(total);
      SX = new Uint16Array(total); SY = new Uint16Array(total);

      var hasard = graine(20261113);
      var px = W / cols, py = H / rows, cx = W / 2, cy = H / 2;
      var portee = R.dispersion * Math.min(W, H) * 0.9;
      var diametre = Math.min(px, py) * R.taille * dpr;
      for (var l = 0; l < rows; l++) {
        for (var c = 0; c < cols; c++) {
          var i4 = (l * cols + c) * 4, a = 255, rr = 0, vv = 0, bb = 0, poids = 1;
          if (data) {
            a = data[i4 + 3];
            if (a < 20) continue;
            rr = data[i4]; vv = data[i4 + 1]; bb = data[i4 + 2];
            if (teinte) {
              var lum = (0.2126 * rr + 0.7152 * vv + 0.0722 * bb) / 255;
              poids = (claire ? lum : 1 - lum) * (a / 255);
              if (poids < 0.06) continue;
              rr = teinte[0]; vv = teinte[1]; bb = teinte[2]; a = 255;
            }
          }
          var x = (c + 0.5) * px, y = (l + 0.5) * py;
          // Départ : à mi-chemin entre une direction au hasard et la fuite depuis le centre.
          var ang = Math.atan2(y - cy, x - cx) + (hasard() - 0.5) * 2.6;
          var d = portee * (0.3 + 0.7 * Math.sqrt(hasard()));
          TX[n] = (mx + x) * dpr; TY[n] = (my + y) * dpr;
          OX[n] = Math.cos(ang) * d * dpr; OY[n] = Math.sin(ang) * d * dpr;
          DL[n] = hasard() * 0.42;
          PH[n] = hasard() * 6.2832;
          RD[n] = Math.max(1, diametre * (teinte ? Math.sqrt(poids) : 1));
          CO[n] = (bb << 16) | (vv << 8) | rr;
          AL[n] = a;
          SX[n] = c; SY[n] = l;
          n++;
        }
      }

      tampon = null; u32 = null;
      if (mode === "points") {
        try {
          tampon = ctx.createImageData(cw, ch);
          u32 = new Uint32Array(tampon.data.buffer);
        } catch (e) { mode = "mosaique"; }
      }
      pret = n > 0;
      dessinee = -1;
      el.classList.toggle("bq-particules--charge", pret);
      el.dispatchEvent(new CustomEvent("bq:particules:pret", { bubbles: true, detail: { points: n, mode: mode } }));
      if (valeur < 0) valeur = cible;
      dessiner(performance.now());
      ajuster();
    }

    // Pastille ronde de diamètre d : décalages dans le tampon et couverture (bord adouci).
    function masque(d) {
      var m = masques[d];
      if (m) return m;
      var dec = [], couv = [], r = d / 2;
      for (var y = 0; y < d; y++) for (var x = 0; x < d; x++) {
        var k = r + 0.5 - Math.hypot(x + 0.5 - r, y + 0.5 - r);
        if (k <= 0) continue;
        dec.push(y * cw + x);
        couv.push(k > 1 ? 1 : k);
      }
      m = masques[d] = { dec: new Int32Array(dec), couv: new Float32Array(couv) };
      return m;
    }

    function dessiner(t) {
      if (!pret) return;
      var v = valeur < 0 ? 0 : valeur;
      var fa = R.fondu ? seg(v, R.fondu[0], R.fondu[1]) : 0;
      var ft = R.fondu ? 1 - seg(v, (R.fondu[0] + R.fondu[1]) / 2, R.fondu[1]) : 1;
      if (fa !== opImg) { img.style.opacity = fa.toFixed(3); opImg = fa; }
      if (ft !== opToile) { toile.style.opacity = ft.toFixed(3); toile.style.visibility = ft <= 0 ? "hidden" : ""; opToile = ft; }
      dessinee = v;
      if (ft <= 0) return;

      var points = mode === "points";
      if (points) u32.fill(0);
      else { ctx.clearRect(0, 0, cw, ch); ctx.imageSmoothingEnabled = false; }
      var tour = R.tourbillon, flot = R.flottement * 7 * dpr, nuage = R.nuage, carre = R.carre;
      for (var i = 0; i < n; i++) {
        var k = (v - DL[i]) / 0.58;
        k = k < 0 ? 0 : k > 1 ? 1 : k;
        var q = (1 - k) * (1 - k) * (1 - k);
        var x = TX[i], y = TY[i], al = 1, rd = RD[i];
        if (q > 0.0005) {
          var ph = PH[i];
          var a = q * tour * (ph > 3.1416 ? 1 : -0.6);
          var ca = Math.cos(a), sa = Math.sin(a);
          x += (OX[i] * ca - OY[i] * sa) * q;
          y += (OX[i] * sa + OY[i] * ca) * q;
          if (flot) { x += Math.sin(t * 0.0007 + ph) * flot * q; y += Math.cos(t * 0.0009 + ph * 1.7) * flot * q; }
          al = 1 - q * (1 - nuage);
          rd *= 1 - 0.35 * q;
        }
        if (points) {
          var d = (rd + 0.5) | 0;
          if (d < 1) d = 1;
          var x0 = Math.round(x - d / 2), y0 = Math.round(y - d / 2);
          if (x0 < 0 || y0 < 0 || x0 + d > cw || y0 + d > ch) continue;
          var alpha = al * AL[i], co = CO[i], base = y0 * cw + x0;
          if (carre || d < 3) {
            var pix = (((alpha | 0) << 24) | co) >>> 0;
            for (var yy = 0; yy < d; yy++) { var id = base + yy * cw; for (var xx = 0; xx < d; xx++) u32[id + xx] = pix; }
          } else {
            var m = masque(d), dec = m.dec, couv = m.couv;
            for (var j = 0; j < dec.length; j++) u32[base + dec[j]] = ((((alpha * couv[j]) | 0) << 24) | co) >>> 0;
          }
        } else {
          ctx.globalAlpha = al;
          ctx.drawImage(ech, SX[i], SY[i], 1, 1, x - rd / 2, y - rd / 2, rd, rd);
        }
      }
      if (points) ctx.putImageData(tampon, 0, 0);
      else ctx.globalAlpha = 1;
    }

    // Seule : la pièce suit sa traversée de l'écran. Elle se forme en arrivant, se défait en partant.
    function mesurer() {
      var r = el.getBoundingClientRect(), vh = window.innerHeight;
      var t = clamp((vh - r.top) / (vh + r.height));
      var p = R.plage;
      return seg(t, p[0], p[1]) * (1 - seg(t, p[2], p[3]));
    }

    function image(t) {
      raf = requestAnimationFrame(image);
      var dt = Math.min(64, dernier ? t - dernier : 16.7);
      dernier = t;
      if (!pret) return;
      if (!externe) cible = mesurer();
      if (valeur < 0 || externe) valeur = cible;
      else if (valeur !== cible) {
        valeur += (cible - valeur) * (1 - Math.pow(0.86, dt / 16.7));
        if (Math.abs(cible - valeur) < 0.0004) valeur = cible;
      }
      // Rien n'a bougé et l'image est formée (ou le nuage ne flotte pas) : on ne redessine pas.
      if (valeur === dessinee && (valeur >= 1 || !R.flottement)) return;
      dessiner(t);
    }
    function ajuster() {
      var tourne = aLecran && !document.hidden && pret;
      if (tourne && !raf) { dernier = 0; raf = requestAnimationFrame(image); }
      else if (!tourne && raf) { cancelAnimationFrame(raf); raf = 0; }
    }

    function progres(p, sortie) {
      cible = clamp(+p || 0) * (1 - clamp(+sortie || 0));
      if (!raf && pret) { valeur = cible; dessiner(performance.now()); }
    }
    function replanifier() {
      if (attente) return;
      attente = requestAnimationFrame(construire);
    }
    function surErreur() { n = 0; pret = false; el.classList.remove("bq-particules--charge"); ajuster(); }

    relire();
    img.addEventListener("load", replanifier);
    img.addEventListener("error", surErreur);
    document.addEventListener("bq:photos", replanifier);
    document.addEventListener("visibilitychange", ajuster);
    if ("ResizeObserver" in window) { ro = new ResizeObserver(replanifier); ro.observe(el); }
    else window.addEventListener("resize", replanifier);
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(function (es) { aLecran = es[es.length - 1].isIntersecting; ajuster(); }, { rootMargin: "40% 0px 40% 0px" });
      io.observe(el);
    }
    // Réglage modifié à chaud, ou thème changé (la page touche un attribut) : on reconstruit.
    if ("MutationObserver" in window) {
      mo = new MutationObserver(function (ms) {
        for (var i = 0; i < ms.length; i++) if (ms[i].attributeName !== "style" && ms[i].attributeName !== "class") { replanifier(); return; }
      });
      mo.observe(el, { attributes: true });
    }
    if (!externe) cible = mesurer();
    construire();

    el.bqPilote = { progres: progres };
    return {
      el: el,
      progres: progres,
      etat: function () { return { mode: mode, points: n, tourne: !!raf, valeur: valeur }; },
      destroy: function () {
        if (raf) cancelAnimationFrame(raf);
        if (attente) cancelAnimationFrame(attente);
        raf = 0; attente = 0;
        if (io) io.disconnect();
        if (ro) ro.disconnect(); else window.removeEventListener("resize", replanifier);
        if (mo) mo.disconnect();
        img.removeEventListener("load", replanifier);
        img.removeEventListener("error", surErreur);
        document.removeEventListener("bq:photos", replanifier);
        document.removeEventListener("visibilitychange", ajuster);
        toile.remove();
        sonde.remove();
        img.style.opacity = "";
        el.style.removeProperty("--bq-particules-marge-x");
        el.style.removeProperty("--bq-particules-marge-y");
        el.classList.remove("bq-particules--pret", "bq-particules--charge");
        delete el.bqPilote;
      }
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var els = Array.prototype.slice.call(racine.querySelectorAll("[" + ATTR + "]"));
    if (racine.nodeType === 1 && racine.matches("[" + ATTR + "]")) els.unshift(racine);
    var instances = els.map(function (el) {
      // Une seule instance par élément : une seconde initialisation remplace la première.
      var ancienne = vivants.get(el);
      if (ancienne) ancienne.destroy();
      var instance = creer(el, options);
      vivants.set(el, instance);
      return instance;
    });
    return {
      instances: instances,
      progres: function (p, s) { instances.forEach(function (i) { i.progres(p, s); }); },
      etat: function () { return instances[0] ? instances[0].etat() : null; },
      destroy: function () { instances.forEach(function (i) { i.destroy(); }); instances = []; }
    };
  }

  BQ.particules = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
