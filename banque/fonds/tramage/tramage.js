/* Tramage : un dégradé, une forme ou une vraie photo rendus en deux couleurs par une matrice de
   Bayer 8 x 8, façon risographie. Le canvas a un pixel par point de trame, agrandi sans lissage.
   API : BQ.tramage.init(racine?, { forme, point, angle, contraste, biais, relief, vitesse, x, y,
   rayon, instant, papier, encre }) -> { destroy }
   forme : "degrade" (défaut), "soleil" ou "houle", aussi en valeur de data-bq-tramage.
   Mode photo : dès que le conteneur contient une <img> (ou porte data-bq-tramage-image), c'est
   elle qui est tramée. Options : { image, trame: "bayer"|"atkinson", tons: 2|3, seuil, contraste,
   point, niveaux, inverse, papier, encre, milieu }, cadrage par data-bq-point.
   Les réglages existent en attributs data-bq-tramage-<nom> et sont relus à chaud. */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var ATTR = "data-bq-tramage";
  var FORMES = { degrade: 0, soleil: 1, houle: 2 };
  var vivants = new WeakMap();

  var VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FRAG = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    "precision highp float;",
    "#else",
    "precision mediump float;",
    "#endif",
    "uniform vec2 u_res,u_centre;",
    "uniform float u_t,u_forme,u_angle,u_contraste,u_biais,u_relief,u_rayon;",
    "uniform vec3 u_papier,u_encre;",
    "float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}",
    "float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);",
    "  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}",
    // matrice de Bayer 8 x 8 construite par récurrence à partir de la 2 x 2
    "float bayer2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}",
    "float bayer8(vec2 a){return bayer2(.25*a)*.0625+bayer2(.5*a)*.25+bayer2(a);}",
    "void main(){",
    "  vec2 px=gl_FragCoord.xy;",
    "  vec2 uv=px/u_res;",
    "  float asp=u_res.x/u_res.y;",
    "  vec2 p=vec2((uv.x-.5)*asp,uv.y-.5);",
    "  float n=bruit(p*1.6+vec2(u_t*.05,-u_t*.04))-.5;",
    "  float v;",
    "  if(u_forme<.5){",
    "    v=dot(p,vec2(cos(u_angle),sin(u_angle)))+.5+n*u_relief;",
    "  }else if(u_forme<1.5){",
    "    float d=length(p-vec2((u_centre.x-.5)*asp,u_centre.y-.5));",
    "    v=1.-smoothstep(u_rayon*.6,u_rayon*2.4,d+.02*sin(u_t*.3))+n*u_relief;",
    "  }else{",
    "    float bandes=.5+.5*sin((uv.y*6.+.35*sin(p.x*3.+u_t*.3)+n*2.4*u_relief)*3.14159);",
    "    v=mix(bandes,1.-uv.y,.5);",
    "  }",
    "  v=(v-.5)*u_contraste+.5+u_biais;",
    "  float s=step(bayer8(px)+.0078,v);",
    "  gl_FragColor=vec4(mix(u_papier,u_encre,s),1.);",
    "}"
  ].join("\n");

  function nombre(el, options, cle, defaut) {
    var a = el.getAttribute(ATTR + "-" + cle);
    var v = a !== null && a !== "" ? parseFloat(a) : options[cle];
    return typeof v === "number" && isFinite(v) ? v : defaut;
  }

  // N'importe quelle couleur CSS (hex, oklch, color-mix, variable) vers [r, v, b] entre 0 et 1.
  var encre = null;
  function couleur(el, sonde, options, cle, repli) {
    sonde.style.color = "";
    sonde.style.color = el.getAttribute(ATTR + "-" + cle) || options[cle] || repli;
    if (!encre) {
      var c = document.createElement("canvas");
      c.width = c.height = 1;
      encre = c.getContext("2d", { willReadFrequently: true });
    }
    encre.fillStyle = "#000";
    encre.fillStyle = getComputedStyle(sonde).color;
    encre.fillRect(0, 0, 1, 1);
    var d = encre.getImageData(0, 0, 1, 1).data;
    return [d[0] / 255, d[1] / 255, d[2] / 255];
  }

  /* ---- Mode photo -----------------------------------------------------------------------------
     Une <img> enfant (ou data-bq-tramage-image="photo.jpg") est tramée en 2 ou 3 couleurs du
     thème, dans un canvas 2D d'un pixel par point. L'image reste dans le DOM (texte alternatif,
     repli) : elle est seulement rendue transparente une fois la trame dessinée. Si ses pixels ne
     sont pas lisibles (autre origine sans CORS, file://), le canvas se retire et l'image d'origine
     reste affichée telle quelle. */
  var BAYER = (function () {
    var m = [0, 2, 3, 1], n = 2;
    while (n < 8) {
      var g = new Array(4 * n * n);
      for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
        var v = 4 * m[y * n + x];
        g[y * 2 * n + x] = v;
        g[y * 2 * n + x + n] = v + 2;
        g[(y + n) * 2 * n + x] = v + 3;
        g[(y + n) * 2 * n + x + n] = v + 1;
      }
      m = g; n *= 2;
    }
    return m.map(function (v) { return (v + 0.5) / 64; });
  })();

  function imageDe(el) {
    return el.querySelector("img");
  }

  function luma(c) { return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]; }

  function monterPhoto(el, options) {
    var toile = document.createElement("canvas");
    toile.className = "bq-tramage__toile";
    toile.setAttribute("aria-hidden", "true");
    var ctx = toile.getContext && toile.getContext("2d", { willReadFrequently: true });
    var img = imageDe(el), creee = false;
    if (!img) {
      img = document.createElement("img");
      img.alt = "";
      img.decoding = "async";
      img.src = el.getAttribute(ATTR + "-image") || options.image;
      el.appendChild(img);
      creee = true;
    }
    el.classList.add("bq-tramage--photo");

    var sonde = document.createElement("i");
    sonde.hidden = true;
    el.appendChild(sonde);
    if (ctx) el.appendChild(toile);

    var o = {}, raf = 0, tour = 0, mort = false;
    var largeur = el.clientWidth, hauteur = el.clientHeight;

    function classe(nom, oui) {
      if (el.classList.contains(nom) !== oui) el.classList.toggle(nom, oui);
    }

    function relire() {
      o.point = Math.max(1, Math.round(nombre(el, options, "point", 3)));
      o.contraste = nombre(el, options, "contraste", 1.15);
      o.seuil = nombre(el, options, "seuil", 0.5);
      o.tons = nombre(el, options, "tons", 2) >= 3 ? 3 : 2;
      o.niveaux = nombre(el, options, "niveaux", 1) > 0;
      o.trame = (el.getAttribute(ATTR + "-trame") || options.trame || "bayer") === "atkinson" ? "atkinson" : "bayer";
      var inv = el.getAttribute(ATTR + "-inverse");
      o.inverse = inv !== null ? inv !== "0" && inv !== "false" : !!options.inverse;
      var papier = couleur(el, sonde, options, "papier", "var(--bq-tramage-papier, var(--c-fond, #f3efe6))");
      var encreC = couleur(el, sonde, options, "encre", "var(--bq-tramage-encre, var(--c-texte, #1f1b16))");
      var milieu = couleur(el, sonde, options, "milieu", "var(--bq-tramage-milieu, var(--c-accent, #b5532c))");
      // Palette du plus sombre au plus clair : les ombres de la photo prennent la couleur sombre,
      // quel que soit le thème (clair ou nuit).
      var p = o.tons === 3 ? [papier, milieu, encreC] : [papier, encreC];
      p.sort(function (a, b) { return luma(a) - luma(b); });
      if (o.inverse) p.reverse();
      o.palette = p.map(function (c) { return [Math.round(c[0] * 255), Math.round(c[1] * 255), Math.round(c[2] * 255)]; });
      var point = img.getAttribute("data-bq-point") || el.getAttribute("data-bq-point") || "";
      if (img.style.objectPosition !== point && (point || img.style.objectPosition)) img.style.objectPosition = point;
    }

    // Rectangle source montré par un cadre l x h en object-fit: cover, autour du point d'intérêt.
    function cadrage(l, h) {
      var nw = img.naturalWidth, nh = img.naturalHeight;
      var e = Math.max(l / nw, h / nh), vw = l / e, vh = h / e;
      var p = (img.getAttribute("data-bq-point") || el.getAttribute("data-bq-point") || "50% 50%").trim().split(/\s+/);
      var px = parseFloat(p[0]) / 100, py = parseFloat(p[1] || p[0]) / 100;
      if (!isFinite(px)) px = 0.5;
      if (!isFinite(py)) py = 0.5;
      return [(nw - vw) * px, (nh - vh) * py, vw, vh];
    }

    function rendre() {
      raf = 0;
      if (mort || !ctx) return;
      if (!img.complete || !img.naturalWidth) { classe("bq-tramage--rendu", false); return; }
      var l = Math.ceil(largeur / o.point), h = Math.ceil(hauteur / o.point);
      if (l < 1 || h < 1) return;
      var donnees, pixels;
      try {
        if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; }
        var c = cadrage(l, h);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, l, h);
        ctx.drawImage(img, c[0], c[1], c[2], c[3], 0, 0, l, h);
        donnees = ctx.getImageData(0, 0, l, h);
        pixels = donnees.data;
      } catch (e) {
        // Pixels illisibles (CORS, file://) : on laisse l'image d'origine. Le canvas est remis
        // à zéro, sinon il resterait « souillé » pour l'image suivante, même lisible.
        toile.width = toile.height = 0;
        classe("bq-tramage--rendu", false);
        return;
      }
      var n = l * h, v = new Float32Array(n), i, k;
      var histo = new Uint32Array(256);
      for (i = 0, k = 0; i < n; i++, k += 4) {
        var g = (0.299 * pixels[k] + 0.587 * pixels[k + 1] + 0.114 * pixels[k + 2]) | 0;
        v[i] = g;
        histo[g]++;
      }
      // Niveaux automatiques : le 1er et le 99e centile deviennent le noir et le blanc.
      var bas = 0, haut = 255;
      if (o.niveaux) {
        var cumul = 0, borne = n * 0.01;
        for (bas = 0; bas < 255 && (cumul += histo[bas]) < borne; bas++);
        for (cumul = 0, haut = 255; haut > 0 && (cumul += histo[haut]) < borne; haut--);
        if (haut - bas < 24) { bas = 0; haut = 255; }
      }
      var etendue = 1 / (haut - bas), decal = 0.5 - o.seuil, gamma = 1;
      if (o.niveaux) {
        // Photo très sombre ou très claire : on ramène sa médiane vers le gris moyen (correction
        // bornée, pour qu'une scène de nuit reste une scène de nuit).
        var mediane = 0;
        for (cumul = 0; mediane < 255 && (cumul += histo[mediane]) < n * 0.5; mediane++);
        var m = Math.min(0.95, Math.max(0.05, (mediane - bas) * etendue));
        gamma = Math.min(1.6, Math.max(0.6, Math.log(0.5) / Math.log(m)));
      }
      for (i = 0; i < n; i++) {
        var ton = Math.min(1, Math.max(0, (v[i] - bas) * etendue));
        if (gamma !== 1) ton = Math.pow(ton, gamma);
        v[i] = (ton - 0.5) * o.contraste + 0.5 + decal;
      }

      var pal = o.palette, pas = pal.length - 1, x, y, niveau, q;
      if (o.trame === "atkinson") {
        for (y = 0, i = 0; y < h; y++) for (x = 0; x < l; x++, i++) {
          var ancien = v[i];
          niveau = Math.min(pas, Math.max(0, Math.round(ancien * pas)));
          var err = (ancien - niveau / pas) / 8;
          if (x + 1 < l) v[i + 1] += err;
          if (x + 2 < l) v[i + 2] += err;
          if (y + 1 < h) {
            if (x > 0) v[i + l - 1] += err;
            v[i + l] += err;
            if (x + 1 < l) v[i + l + 1] += err;
          }
          if (y + 2 < h) v[i + 2 * l] += err;
          q = pal[niveau]; k = i * 4;
          pixels[k] = q[0]; pixels[k + 1] = q[1]; pixels[k + 2] = q[2]; pixels[k + 3] = 255;
        }
      } else {
        for (y = 0, i = 0; y < h; y++) for (x = 0; x < l; x++, i++) {
          var s = Math.min(0.9999, Math.max(0, v[i])) * pas, base = s | 0;
          niveau = base + (s - base > BAYER[(y & 7) * 8 + (x & 7)] ? 1 : 0);
          q = pal[niveau]; k = i * 4;
          pixels[k] = q[0]; pixels[k + 1] = q[1]; pixels[k + 2] = q[2]; pixels[k + 3] = 255;
        }
      }
      ctx.putImageData(donnees, 0, 0);
      toile.style.width = l * o.point + "px";
      toile.style.height = h * o.point + "px";
      classe("bq-tramage--rendu", true);
    }

    function planifier() { if (!raf && !mort) raf = requestAnimationFrame(rendre); }
    function surErreur() { classe("bq-tramage--rendu", false); classe("bq-tramage--echec", true); }
    // On attend le décodage complet avant de lire les pixels.
    function attendre() {
      var jeton = ++tour;
      classe("bq-tramage--echec", false);
      if (!img.complete) return; // l'évènement load rappellera
      if (!img.naturalWidth) { surErreur(); return; }
      var suite = function () { if (jeton === tour) planifier(); };
      if (img.decode) img.decode().then(suite, suite); else suite();
    }

    var ro = new ResizeObserver(function (entrees) {
      var r = entrees[0].contentRect;
      if (r.width === largeur && r.height === hauteur) return;
      largeur = r.width; hauteur = r.height;
      planifier();
    });
    var mo = new MutationObserver(function () { relire(); planifier(); });

    relire();
    ro.observe(el);
    mo.observe(el, { attributes: true });
    mo.observe(img, { attributes: true, attributeFilter: ["data-bq-point"] });
    img.addEventListener("load", attendre);
    img.addEventListener("error", surErreur);
    document.addEventListener("bq:photos", attendre);
    attendre();

    var instance = {
      destroy: function () {
        mort = true;
        if (raf) cancelAnimationFrame(raf);
        ro.disconnect(); mo.disconnect();
        img.removeEventListener("load", attendre);
        img.removeEventListener("error", surErreur);
        document.removeEventListener("bq:photos", attendre);
        el.classList.remove("bq-tramage--photo", "bq-tramage--rendu", "bq-tramage--echec");
        img.style.objectPosition = "";
        toile.width = toile.height = 0;
        toile.remove();
        sonde.remove();
        if (creee) img.remove();
        vivants.delete(el);
      }
    };
    vivants.set(el, instance);
    return instance;
  }

  function monter(el, options) {
    var ancien = vivants.get(el);
    if (ancien) ancien.destroy();
    if (imageDe(el) || el.getAttribute(ATTR + "-image") || options.image) return monterPhoto(el, options);

    var toile = document.createElement("canvas");
    toile.className = "bq-tramage__toile";
    toile.setAttribute("aria-hidden", "true");
    var gl = null;
    try {
      gl = toile.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
    } catch (e) {}

    var u = {};
    function compiler() {
      function shader(type, source) {
        var s = gl.createShader(type);
        gl.shaderSource(s, source);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
        return s;
      }
      var prog = gl.createProgram();
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || "programme");
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var a = gl.getAttribLocation(prog, "p");
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      ["res", "centre", "t", "forme", "angle", "contraste", "biais", "relief", "rayon", "papier", "encre"].forEach(function (n) {
        u[n] = gl.getUniformLocation(prog, "u_" + n);
      });
    }

    if (gl) {
      try { compiler(); } catch (e) {
        if (window.console) console.warn("BQ.tramage : shader refusé, repli CSS.", e);
        gl = null;
      }
    }
    if (!gl) {
      // WebGL indisponible : la trame CSS statique du conteneur reste seule.
      el.classList.add("bq-tramage--repli");
      var repli = { destroy: function () { el.classList.remove("bq-tramage--repli"); vivants.delete(el); } };
      vivants.set(el, repli);
      return repli;
    }

    var sonde = document.createElement("i");
    sonde.hidden = true;
    el.appendChild(sonde);
    el.appendChild(toile);

    var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    var o = {}, raf = 0, t = 0, dernier = 0, visible = true, perdu = false;
    var largeur = el.clientWidth, hauteur = el.clientHeight;

    function relire() {
      var forme = el.getAttribute(ATTR) || options.forme || "degrade";
      o.forme = FORMES[forme] || 0;
      o.point = Math.max(1, nombre(el, options, "point", 3));
      o.angle = nombre(el, options, "angle", 270) * Math.PI / 180;
      o.contraste = nombre(el, options, "contraste", 1);
      o.biais = nombre(el, options, "biais", -0.3);
      o.relief = nombre(el, options, "relief", 0.35);
      o.vitesse = nombre(el, options, "vitesse", 1);
      o.x = nombre(el, options, "x", 0.7);
      o.y = nombre(el, options, "y", 0.6);
      o.rayon = nombre(el, options, "rayon", 0.3);
      o.instant = nombre(el, options, "instant", 12);
      o.papier = couleur(el, sonde, options, "papier", "var(--bq-tramage-papier, var(--c-fond, #f3efe6))");
      o.encre = couleur(el, sonde, options, "encre", "var(--bq-tramage-encre, var(--c-accent, #b5532c))");
    }

    function dessiner() {
      if (perdu) return;
      gl.viewport(0, 0, toile.width, toile.height);
      gl.uniform2f(u.res, toile.width, toile.height);
      gl.uniform2f(u.centre, o.x, o.y);
      gl.uniform1f(u.t, mq.matches ? o.instant : t);
      gl.uniform1f(u.forme, o.forme);
      gl.uniform1f(u.angle, o.angle);
      gl.uniform1f(u.contraste, o.contraste);
      gl.uniform1f(u.biais, o.biais);
      gl.uniform1f(u.relief, o.relief);
      gl.uniform1f(u.rayon, o.rayon);
      gl.uniform3fv(u.papier, o.papier);
      gl.uniform3fv(u.encre, o.encre);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // Un pixel de canvas par point de trame : la taille CSS est un multiple entier du point.
    function tailler() {
      var l = Math.max(1, Math.ceil(largeur / o.point)), h = Math.max(1, Math.ceil(hauteur / o.point));
      if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; }
      toile.style.width = l * o.point + "px";
      toile.style.height = h * o.point + "px";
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
      if (raf || perdu || mq.matches || !visible || document.hidden) return;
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
    function surPerte(e) { e.preventDefault(); perdu = true; arreter(); }
    function surRetour() {
      try { compiler(); perdu = false; dessiner(); demarrer(); } catch (e) {}
    }

    relire();
    tailler();
    ro.observe(el);
    io.observe(el);
    mo.observe(el, { attributes: true });
    document.addEventListener("visibilitychange", surVisibilite);
    mq.addEventListener("change", surMouvement);
    toile.addEventListener("webglcontextlost", surPerte);
    toile.addEventListener("webglcontextrestored", surRetour);
    demarrer();

    var instance = {
      destroy: function () {
        arreter();
        ro.disconnect(); io.disconnect(); mo.disconnect();
        document.removeEventListener("visibilitychange", surVisibilite);
        mq.removeEventListener("change", surMouvement);
        toile.removeEventListener("webglcontextlost", surPerte);
        toile.removeEventListener("webglcontextrestored", surRetour);
        var perte = gl.getExtension("WEBGL_lose_context");
        if (perte) perte.loseContext();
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

  BQ.tramage = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
