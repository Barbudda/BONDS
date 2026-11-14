/* Révélé à l'encre : deux images superposées. Le pointeur laisse une traînée de taches d'encre
   qui grandissent, se rejoignent et s'effacent lentement ; dans les taches, on voit la seconde
   image. Au tactile, la tache part d'un point et gagne tout le cadre avec le scroll (et un appui
   pose une tache). Un bouton bascule l'image entière, pour le clavier.
   Le masque est fabriqué ici : un petit champ (taches douces additionnées, modulées par un bruit
   fixe) passé par un seuil, ce qui donne des bords organiques qui fusionnent. Seul ce petit canvas
   est lu en pixels : les images, elles, sont seulement dessinées, donc tout marche en file://.
   API : BQ.encre.init(racine?, { pilote, mode, taille, duree, origine, lisere, libelle })
         -> { destroy, progres(p), basculer(ouvert?), etat() } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var ATTR = "data-bq-encre";
  var vivants = new WeakMap();

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function seg(p, a, b) { return a === b ? (p >= b ? 1 : 0) : clamp((p - a) / (b - a)); }
  function lisse(t) { return t * t * (3 - 2 * t); }
  function nombres(txt) { return String(txt == null ? "" : txt).trim().split(/[\s,;]+/).map(parseFloat).filter(function (n) { return !isNaN(n); }); }
  function graine(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Tache douce (pour la traînée) et tache à bord franc (pour la grande tache qui gagne le cadre).
  var taches = null;
  function fabriquerTaches() {
    if (taches) return taches;
    function une(profil) {
      var c = document.createElement("canvas");
      c.width = c.height = 64;
      var x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      for (var i = 0; i <= 16; i++) g.addColorStop(i / 16, "rgb(255 255 255 / " + profil(i / 16).toFixed(3) + ")");
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
      return c;
    }
    taches = {
      douce: une(function (r) { var k = 1 - r * r; return k * k; }),
      franche: une(function (r) { return 1 - lisse(seg(r, 0.72, 1)); })
    };
    return taches;
  }

  var encrier = null;
  function couleurCss(sonde, valeur) {
    sonde.style.color = "";
    sonde.style.color = valeur;
    if (!encrier) {
      var c = document.createElement("canvas");
      c.width = c.height = 1;
      encrier = c.getContext("2d", { willReadFrequently: true });
    }
    if (!encrier) return [31, 27, 22];
    encrier.clearRect(0, 0, 1, 1);
    encrier.fillStyle = "#000";
    encrier.fillStyle = getComputedStyle(sonde).color;
    encrier.fillRect(0, 0, 1, 1);
    var d = encrier.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  }

  function creer(el, o) {
    var cadre = el.querySelector(".bq-encre__cadre") || el;
    function imageDe(n) { return n && n.tagName === "PICTURE" ? n.querySelector("img") : n; }
    var toutes = cadre.querySelectorAll("img");
    var dessus = imageDe(cadre.querySelector(".bq-encre__dessus")) || toutes[1];
    var inerte = { el: el, destroy: function () { delete el.bqPilote; }, progres: function () {}, basculer: function () {}, etat: function () { return { mode: "inerte", ouvert: false }; } };
    if (!dessus) return inerte;
    if (!cadre.querySelector(".bq-encre__dessus")) dessus.classList.add("bq-encre__dessus");

    function texte(nom, cle, repli) { return o[cle] != null ? String(o[cle]) : (el.getAttribute(ATTR + "-" + nom) || repli); }
    function lire(nom, cle, repli) { var v = parseFloat(texte(nom, cle, "")); return isNaN(v) ? repli : v; }

    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var externe = (o.pilote || el.getAttribute("data-bq-pilote")) === "externe" || el.hasAttribute("data-bq-scene-piece");
    var tactile = window.matchMedia("(hover: none), (pointer: coarse)").matches;
    var ouvert = false;

    // Le bouton : celui du balisage, sinon il est créé. Il bascule l'image entière.
    var bouton = el.querySelector(".bq-encre__bascule"), boutonCree = false;
    if (!bouton) {
      bouton = document.createElement("button");
      bouton.type = "button";
      bouton.className = "bq-encre__bascule";
      bouton.textContent = texte("libelle", "libelle", "Voir l'autre image");
      cadre.appendChild(bouton);
      boutonCree = true;
    }
    bouton.hidden = false;
    bouton.setAttribute("aria-pressed", "false");

    function annoncer() {
      bouton.setAttribute("aria-pressed", ouvert ? "true" : "false");
      el.classList.toggle("bq-encre--ouvert", ouvert);
      el.dispatchEvent(new CustomEvent("bq:encre:bascule", { bubbles: true, detail: { ouvert: ouvert } }));
    }

    var toile = null, ctx = null;
    if (!reduit) {
      toile = document.createElement("canvas");
      toile.className = "bq-encre__toile";
      toile.setAttribute("aria-hidden", "true");
      try { ctx = toile.getContext("2d"); } catch (e) {}
    }

    // Mouvement réduit (ou pas de canvas) : un fondu simple entre les deux images, en CSS.
    if (!ctx) {
      el.classList.add("bq-encre--statique");
      var clicSimple = function () { ouvert = !ouvert; annoncer(); };
      bouton.addEventListener("click", clicSimple);
      el.bqPilote = { progres: function () {} };
      return {
        el: el,
        progres: function () {},
        basculer: function (v) { ouvert = v == null ? !ouvert : !!v; annoncer(); },
        etat: function () { return { mode: "fondu", ouvert: ouvert }; },
        destroy: function () {
          bouton.removeEventListener("click", clicSimple);
          if (boutonCree) bouton.remove(); else bouton.removeAttribute("aria-pressed");
          el.classList.remove("bq-encre--statique", "bq-encre--ouvert");
          delete el.bqPilote;
        }
      };
    }

    var T = fabriquerTaches();
    var sonde = document.createElement("i");
    sonde.hidden = true;
    el.appendChild(sonde);
    cadre.appendChild(toile);
    el.classList.add("bq-encre--pret");

    var champ = document.createElement("canvas"), fctx = champ.getContext("2d", { willReadFrequently: true });
    var m1c = document.createElement("canvas"), m1x = m1c.getContext("2d");
    var m2c = document.createElement("canvas"), m2x = m2c.getContext("2d");
    var couche = document.createElement("canvas"), cx = couche.getContext("2d");
    var plan = document.createElement("canvas"), px = plan.getContext("2d");

    var R = {};
    function relire() {
      R.taille = Math.max(10, lire("taille", "taille", 130));
      R.duree = Math.max(300, lire("duree", "duree", 2600));
      R.lisere = texte("lisere", "lisere", "oui") !== "non";
      var or = nombres(texte("origine", "origine", ""));
      R.origine = or.length >= 2 ? [or[0] / 100, or[1] / 100] : [0.5, 0.55];
      var m = texte("mode", "mode", "auto");
      R.scroll = !externe && (m === "scroll" || (m === "auto" && tactile));
      R.encre = couleurCss(sonde, "var(--bq-encre-couleur, var(--c-texte, #1f1b16))");
    }

    var W = 0, H = 0, cw = 0, ch = 0, fw = 0, fh = 0, ech = 4, planPret = false;
    var bruit = null, gouttes = null, M1 = null, M2 = null;
    var liste = [], hasard = graine(7);
    var dedans = false, sx = 0, sy = 0, dx = 0, dy = 0, dernierePose = 0;
    var tScroll = 0, tPilote = 0, tBouton = 0, tDessine = -1, vide = true;
    var raf = 0, aLecran = !("IntersectionObserver" in window), io = null, ro = null, mo = null, dernier = 0;

    function fabriquerBruit() {
      // Bruit de valeur à deux échelles, fixe dans l'espace : il donne leur découpe aux taches.
      var h = graine(31);
      function grille(pas) {
        var gw = Math.ceil(fw / pas) + 2, gh = Math.ceil(fh / pas) + 2, g = new Float32Array(gw * gh);
        for (var i = 0; i < g.length; i++) g[i] = h();
        return function (x, y) {
          var u = x / pas, v = y / pas, i0 = u | 0, j0 = v | 0, a = lisse(u - i0), b = lisse(v - j0), k = j0 * gw + i0;
          return (g[k] * (1 - a) + g[k + 1] * a) * (1 - b) + (g[k + gw] * (1 - a) + g[k + gw + 1] * a) * b;
        };
      }
      var large = grille(15), fin = grille(4.5);
      bruit = new Float32Array(fw * fh);
      for (var y = 0; y < fh; y++) for (var x = 0; x < fw; x++) bruit[y * fw + x] = 0.62 + 0.76 * (0.66 * large(x, y) + 0.34 * fin(x, y));
      // Gouttelettes : de petits points qui apparaissent juste au bord des taches.
      gouttes = new Float32Array(fw * fh);
      var nb = Math.round((fw * fh) / 260);
      for (var n = 0; n < nb; n++) {
        var gx = (h() * fw) | 0, gy = (h() * fh) | 0, gros = h() > 0.7;
        gouttes[gy * fw + gx] = 0.36;
        if (gros && gx + 1 < fw && gy + 1 < fh) { gouttes[gy * fw + gx + 1] = 0.3; gouttes[(gy + 1) * fw + gx] = 0.3; }
      }
    }

    function point(img) {
      var n = nombres(img.getAttribute("data-bq-point") || el.getAttribute("data-bq-point"));
      return n.length >= 2 ? [clamp(n[0] / 100), clamp(n[1] / 100)] : [0.5, 0.5];
    }
    // La seconde image, recadrée une fois pour toutes à la taille du canvas.
    function preparerPlan() {
      planPret = false;
      if (!cw || !dessus.complete || !dessus.naturalWidth) return;
      var iw = dessus.naturalWidth, ih = dessus.naturalHeight, s = Math.max(cw / iw, ch / ih), pt = point(dessus);
      plan.width = cw; plan.height = ch;
      try {
        px.drawImage(dessus, (cw - iw * s) * pt[0], (ch - ih * s) * pt[1], iw * s, ih * s);
        planPret = true;
      } catch (e) {}
      tDessine = -1;
    }

    function tailler() {
      relire();
      W = cadre.clientWidth; H = cadre.clientHeight;
      if (!W || !H) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      cw = Math.round(W * dpr); ch = Math.round(H * dpr);
      toile.width = couche.width = cw; toile.height = couche.height = ch;
      ech = Math.max(4, Math.sqrt((W * H) / 80000));
      fw = Math.max(8, Math.round(W / ech)); fh = Math.max(8, Math.round(H / ech));
      champ.width = m1c.width = m2c.width = fw;
      champ.height = m1c.height = m2c.height = fh;
      M1 = m1x.createImageData(fw, fh);
      M2 = m2x.createImageData(fw, fh);
      var d = M2.data, e = R.encre;
      for (var i = 0; i < d.length; i += 4) { d[i] = e[0]; d[i + 1] = e[1]; d[i + 2] = e[2]; }
      fabriquerBruit();
      preparerPlan();
      tDessine = -1;
      reveiller();
    }

    function poser(x, y, echelle, vie) {
      if (liste.length > 110) liste.shift();
      var r = Math.min(R.taille, Math.min(W, H) * 0.34) * (0.72 + 0.5 * hasard()) * (echelle || 1);
      liste.push({
        x: x + (hasard() - 0.5) * r * 0.3, y: y + (hasard() - 0.5) * r * 0.3,
        r: r, t: performance.now(), pousse: 380 + 320 * hasard(), vie: R.duree * (0.85 + 0.3 * hasard()) * (vie || 1)
      });
      dernierePose = performance.now();
      reveiller();
    }

    function rendre(t) {
      var total = Math.max(tScroll, tPilote, lisse(tBouton));
      if (!liste.length && total === tDessine) return;
      tDessine = total;
      fctx.globalCompositeOperation = "source-over";
      fctx.globalAlpha = 1;
      fctx.clearRect(0, 0, fw, fh);
      fctx.globalCompositeOperation = "lighter";
      for (var i = liste.length - 1; i >= 0; i--) {
        var s = liste[i], age = t - s.t;
        if (age >= s.vie) { liste.splice(i, 1); continue; }
        var g = 1 - Math.pow(1 - Math.min(1, age / s.pousse), 3);
        var rad = (s.r * (0.3 + 0.7 * g)) / ech * 1.6;
        fctx.globalAlpha = 1 - lisse(seg(age, s.vie * 0.45, s.vie));
        fctx.drawImage(T.douce, s.x / ech - rad, s.y / ech - rad, rad * 2, rad * 2);
      }
      if (total > 0) {
        fctx.globalAlpha = 1;
        if (total >= 0.999) { fctx.fillStyle = "#fff"; fctx.fillRect(0, 0, fw, fh); }
        else {
          var ox = R.origine[0] * fw, oy = R.origine[1] * fh;
          var loin = Math.hypot(Math.max(ox, fw - ox), Math.max(oy, fh - oy));
          var gr = total * loin * 1.5;
          fctx.drawImage(T.franche, ox - gr, oy - gr, gr * 2, gr * 2);
        }
      }

      var src = fctx.getImageData(0, 0, fw, fh).data, a1 = M1.data, a2 = M2.data, nb = fw * fh, plein = 0;
      for (var k = 0, j = 3; k < nb; k++, j += 4) {
        var a = src[j];
        if (!a) { a1[j] = 0; a2[j] = 0; continue; }
        var f = (a / 255) * bruit[k];
        if (a > 30) f += gouttes[k];
        var v1 = (f - 0.47) * 12.5, v2 = (f - 0.4) * 12.5;
        a1[j] = v1 <= 0 ? 0 : v1 >= 1 ? 255 : v1 * 255;
        a2[j] = v2 <= 0 ? 0 : v2 >= 1 ? 255 : v2 * 255;
        if (v2 > 0) plein++;
      }
      vide = !plein;
      ctx.clearRect(0, 0, cw, ch);
      if (vide || !planPret) return;
      m1x.putImageData(M1, 0, 0);
      cx.globalCompositeOperation = "source-over";
      cx.clearRect(0, 0, cw, ch);
      cx.imageSmoothingEnabled = true;
      cx.imageSmoothingQuality = "high";
      cx.drawImage(m1c, 0, 0, cw, ch);
      cx.globalCompositeOperation = "source-in";
      cx.drawImage(plan, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      if (R.lisere) {
        m2x.putImageData(M2, 0, 0);
        ctx.globalAlpha = 0.86;
        ctx.drawImage(m2c, 0, 0, cw, ch);
        ctx.globalAlpha = 1;
      }
      ctx.drawImage(couche, 0, 0);
    }

    function image(t) {
      raf = requestAnimationFrame(image);
      var dt = Math.min(64, dernier ? t - dernier : 16.7);
      dernier = t;
      if (R.scroll) {
        var r = cadre.getBoundingClientRect(), vh = window.innerHeight;
        tScroll = lisse(seg((vh - r.top) / (vh + r.height), 0.3, 0.62));
      }
      // Bouton : l'encre gagne (ou quitte) tout le cadre en un peu plus d'une seconde.
      var visee = ouvert ? 1 : 0;
      if (tBouton !== visee) {
        tBouton += (visee > tBouton ? 1 : -1) * dt / 1150;
        tBouton = clamp(tBouton);
      }
      // Pointeur immobile dans le cadre : la fenêtre reste ouverte sous lui.
      if (dedans && t - dernierePose > 320) poser(sx, sy, 0.9);
      rendre(t);
      // Plus rien ne bouge : la boucle s'arrête jusqu'au prochain évènement.
      if (!liste.length && tBouton === visee && !dedans && !R.scroll) { cancelAnimationFrame(raf); raf = 0; }
    }
    function reveiller() {
      if (raf || !aLecran || document.hidden || !W) return;
      dernier = 0;
      raf = requestAnimationFrame(image);
    }
    function ajuster() {
      if (aLecran && !document.hidden) reveiller();
      else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }

    function position(e) {
      var r = cadre.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    }
    function surEntree(e) {
      if (e.pointerType === "touch") return;
      var p = position(e);
      dedans = true; sx = dx = p[0]; sy = dy = p[1];
      poser(sx, sy);
    }
    function surMouvement(e) {
      var p = position(e);
      if (e.pointerType !== "touch") dedans = true;
      sx = p[0]; sy = p[1];
      var pas = Math.max(14, R.taille * 0.3), d = Math.hypot(sx - dx, sy - dy);
      if (d < pas) return;
      // Geste rapide : on comble l'écart pour que la traînée reste continue.
      var n = Math.min(6, Math.floor(d / pas));
      for (var i = 1; i <= n; i++) poser(dx + ((sx - dx) * i) / n, dy + ((sy - dy) * i) / n);
      dx = sx; dy = sy;
    }
    function surSortie() { dedans = false; }
    function surAppui(e) {
      if (e.pointerType !== "touch") return;
      var p = position(e);
      dx = p[0]; dy = p[1];
      poser(p[0], p[1], 1.5, 1.5);
    }
    function surClic() { basculer(); }
    function basculer(v) {
      ouvert = v == null ? !ouvert : !!v;
      annoncer();
      reveiller();
    }
    function progres(p) {
      tPilote = clamp(+p || 0);
      if (tPilote !== tDessine) reveiller();
      if (!raf && W) rendre(performance.now());
    }
    function surImage() { preparerPlan(); reveiller(); if (!raf && W) rendre(performance.now()); }
    function surPhotos() { setTimeout(surImage, 0); }

    cadre.addEventListener("pointerenter", surEntree, { passive: true });
    cadre.addEventListener("pointermove", surMouvement, { passive: true });
    cadre.addEventListener("pointerleave", surSortie, { passive: true });
    cadre.addEventListener("pointerdown", surAppui, { passive: true });
    bouton.addEventListener("click", surClic);
    dessus.addEventListener("load", surImage);
    document.addEventListener("bq:photos", surPhotos);
    document.addEventListener("visibilitychange", ajuster);
    if ("ResizeObserver" in window) { ro = new ResizeObserver(tailler); ro.observe(cadre); }
    else window.addEventListener("resize", tailler);
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(function (es) { aLecran = es[es.length - 1].isIntersecting; ajuster(); });
      io.observe(cadre);
    }
    // Réglage modifié à chaud, ou thème changé (la page touche un attribut) : on relit tout.
    if ("MutationObserver" in window) {
      mo = new MutationObserver(function (ms) {
        for (var i = 0; i < ms.length; i++) if (ms[i].attributeName !== "style" && ms[i].attributeName !== "class") { tailler(); return; }
      });
      mo.observe(el, { attributes: true });
    }
    tailler();

    el.bqPilote = { progres: progres };
    return {
      el: el,
      progres: progres,
      basculer: basculer,
      etat: function () { return { mode: R.scroll ? "scroll" : "survol", ouvert: ouvert, taches: liste.length, tourne: !!raf, vide: vide }; },
      destroy: function () {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        if (io) io.disconnect();
        if (ro) ro.disconnect(); else window.removeEventListener("resize", tailler);
        if (mo) mo.disconnect();
        cadre.removeEventListener("pointerenter", surEntree);
        cadre.removeEventListener("pointermove", surMouvement);
        cadre.removeEventListener("pointerleave", surSortie);
        cadre.removeEventListener("pointerdown", surAppui);
        bouton.removeEventListener("click", surClic);
        dessus.removeEventListener("load", surImage);
        document.removeEventListener("bq:photos", surPhotos);
        document.removeEventListener("visibilitychange", ajuster);
        if (boutonCree) bouton.remove(); else bouton.removeAttribute("aria-pressed");
        toile.remove();
        sonde.remove();
        el.classList.remove("bq-encre--pret", "bq-encre--ouvert");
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
      var ancienne = vivants.get(el);
      if (ancienne) ancienne.destroy();
      var instance = creer(el, options);
      vivants.set(el, instance);
      return instance;
    });
    return {
      instances: instances,
      progres: function (p) { instances.forEach(function (i) { i.progres(p); }); },
      basculer: function (v) { instances.forEach(function (i) { i.basculer(v); }); },
      etat: function () { return instances[0] ? instances[0].etat() : null; },
      destroy: function () { instances.forEach(function (i) { i.destroy(); }); instances = []; }
    };
  }

  BQ.encre = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
