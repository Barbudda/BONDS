/* Caustiques : lumière d'eau en shader WebGL, un triangle plein cadre.
   API : BQ.caustiques.init(racine?, { vitesse, taille, intensite, finesse, profondeur, echelle,
   dpr, instant, fond, lumiere, teinte }) -> { destroy }
   Sur photo : si le conteneur contient une <img> (ou une <video>), le filet de lumière se pose
   par-dessus en mix-blend-mode. Options en plus : { fusion: "screen"|"soft-light"|"overlay",
   opacite }, cadrage par data-bq-point. Rien ne lit les pixels : aucune contrainte CORS.
   Les mêmes réglages existent en attributs data-bq-caustiques-<nom> et sont relus à chaud. */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var ATTR = "data-bq-caustiques";
  var vivants = new WeakMap();

  var VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FRAG = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    "precision highp float;",
    "#else",
    "precision mediump float;",
    "#endif",
    "uniform float u_t,u_k,u_int,u_fin,u_prof;",
    "uniform vec3 u_fond,u_lum,u_teinte;",
    // bruit simplex 2D, gradients tirés d'un hachage
    "vec2 grad(vec2 p){float a=fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453)*6.2831853;return vec2(cos(a),sin(a));}",
    "float simplex(vec2 p){",
    "  const float F=0.3660254,G=0.2113249;",
    "  vec2 i=floor(p+(p.x+p.y)*F);",
    "  vec2 a=p-i+(i.x+i.y)*G;",
    "  vec2 o=a.x>a.y?vec2(1.,0.):vec2(0.,1.);",
    "  vec2 b=a-o+G;",
    "  vec2 c=a-1.+2.*G;",
    "  vec3 h=max(.5-vec3(dot(a,a),dot(b,b),dot(c,c)),0.);",
    "  h=h*h*h*h;",
    "  return 70.*dot(h,vec3(dot(a,grad(i)),dot(b,grad(i+o)),dot(c,grad(i+1.))));",
    "}",
    "void main(){",
    "  vec2 p=gl_FragCoord.xy*u_k;",
    // l'eau déforme le plan, puis deux familles de crêtes se croisent en filet
    "  vec2 w=vec2(simplex(p*.7+vec2(0.,u_t*.13)),simplex(p*.7+vec2(4.7,-u_t*.11)));",
    "  vec2 q=p+.28*w;",
    "  float a=abs(simplex(q*1.3+vec2(u_t*.09,u_t*.05)));",
    "  float b=abs(simplex(q*1.9-vec2(u_t*.07,-u_t*.06)+9.2));",
    "  float filet=pow(1.-min(a,b),u_fin);",
    "  float nappe=.5+.5*w.x;",
    "  vec3 c=mix(u_fond,u_teinte,u_prof*nappe);",
    "  c=mix(c,u_lum,clamp(filet*u_int*(.55+.45*nappe),0.,1.));",
    "  gl_FragColor=vec4(c,1.);",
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

  function monter(el, options) {
    var ancien = vivants.get(el);
    if (ancien) ancien.destroy();

    var toile = document.createElement("canvas");
    toile.className = "bq-caustiques__toile";
    toile.setAttribute("aria-hidden", "true");
    var gl = null;
    try {
      gl = toile.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
    } catch (e) {}

    // Variante « sur photo » : le média reste un vrai élément du DOM, le canvas se fond dessus.
    var media = el.querySelector("img, video"), echec = false;
    function classe(nom, oui) {
      if (el.classList.contains(nom) !== oui) el.classList.toggle(nom, oui);
    }
    function cadrer() {
      if (!media) return;
      var point = media.getAttribute("data-bq-point") || el.getAttribute("data-bq-point") || "";
      if (media.style.objectPosition !== point && (point || media.style.objectPosition)) media.style.objectPosition = point;
      classe("bq-caustiques--photo", !echec);
      classe("bq-caustiques--echec", echec);
    }
    function surErreur() { echec = true; cadrer(); if (gl && relire) { relire(); tailler(); } }
    function surCharge() { if (!echec) return; echec = false; cadrer(); if (gl && relire) { relire(); tailler(); } }
    if (media) {
      cadrer();
      media.addEventListener("error", surErreur);
      media.addEventListener(media.tagName === "VIDEO" ? "loadeddata" : "load", surCharge);
      if (media.tagName === "IMG" && media.complete && !media.naturalWidth && media.getAttribute("src")) { echec = true; cadrer(); }
    }
    function lacherMedia() {
      if (!media) return;
      media.removeEventListener("error", surErreur);
      media.removeEventListener(media.tagName === "VIDEO" ? "loadeddata" : "load", surCharge);
      media.style.objectPosition = "";
      el.classList.remove("bq-caustiques--photo", "bq-caustiques--echec");
    }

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
      ["t", "k", "int", "fin", "prof", "fond", "lum", "teinte"].forEach(function (n) {
        u[n] = gl.getUniformLocation(prog, "u_" + n);
      });
    }

    if (gl) {
      try { compiler(); } catch (e) {
        if (window.console) console.warn("BQ.caustiques : shader refusé, repli CSS.", e);
        gl = null;
      }
    }
    if (!gl) {
      // WebGL indisponible : le fond CSS statique du conteneur reste seul.
      el.classList.add("bq-caustiques--repli");
      var repli = { destroy: function () { el.classList.remove("bq-caustiques--repli"); lacherMedia(); vivants.delete(el); } };
      vivants.set(el, repli);
      return repli;
    }

    var sonde = document.createElement("i");
    sonde.hidden = true;
    el.appendChild(sonde);
    el.appendChild(toile);

    var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    var o = {}, raf = 0, t = 0, dernier = 0, visible = true, perdu = false;
    var largeur = el.clientWidth, hauteur = el.clientHeight, ratio = 1;

    function relire() {
      o.vitesse = nombre(el, options, "vitesse", 1);
      o.taille = Math.max(20, nombre(el, options, "taille", 320));
      o.intensite = nombre(el, options, "intensite", 0.6);
      o.finesse = nombre(el, options, "finesse", 8);
      o.profondeur = nombre(el, options, "profondeur", 0.2);
      o.echelle = Math.min(1, Math.max(0.1, nombre(el, options, "echelle", 1)));
      o.dpr = nombre(el, options, "dpr", 1.5);
      o.instant = nombre(el, options, "instant", 8);
      cadrer();
      if (media && !echec) {
        // Sur photo, le fond du shader est la couleur neutre de la fusion : noir pour screen
        // (seule la lumière s'ajoute), gris moyen pour soft-light et overlay (les creux foncent
        // un peu la photo, le filet l'éclaire).
        var fusion = el.getAttribute(ATTR + "-fusion") || options.fusion || "screen";
        var additif = fusion === "screen" || fusion === "lighten" || fusion === "plus-lighter" || fusion === "color-dodge";
        o.fond = additif ? [0, 0, 0] : [0.5, 0.5, 0.5];
        o.teinte = additif ? [0, 0, 0] : [0.2, 0.2, 0.2];
        o.lumiere = couleur(el, sonde, options, "lumiere", "var(--bq-caustiques-lumiere, #fff4dc)");
        toile.style.mixBlendMode = fusion;
        toile.style.opacity = Math.min(1, Math.max(0, nombre(el, options, "opacite", 0.45)));
      } else {
        o.fond = couleur(el, sonde, options, "fond", "var(--bq-caustiques-fond, var(--c-surface-2, #e2dac9))");
        o.lumiere = couleur(el, sonde, options, "lumiere", "var(--bq-caustiques-lumiere, var(--c-fond, #f3efe6))");
        o.teinte = couleur(el, sonde, options, "teinte", "var(--bq-caustiques-teinte, var(--c-accent, #b5532c))");
        toile.style.mixBlendMode = "";
        toile.style.opacity = "";
      }
    }

    function dessiner() {
      if (perdu) return;
      gl.viewport(0, 0, toile.width, toile.height);
      gl.uniform1f(u.t, mq.matches ? o.instant : t);
      gl.uniform1f(u.k, 1 / (ratio * o.taille));
      gl.uniform1f(u.int, o.intensite);
      gl.uniform1f(u.fin, o.finesse);
      gl.uniform1f(u.prof, o.profondeur);
      gl.uniform3fv(u.fond, o.fond);
      gl.uniform3fv(u.lum, o.lumiere);
      gl.uniform3fv(u.teinte, o.teinte);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function tailler() {
      ratio = Math.min(window.devicePixelRatio || 1, o.dpr) * o.echelle;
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
    if (media) mo.observe(media, { attributes: true, attributeFilter: ["data-bq-point"] });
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
        lacherMedia();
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

  BQ.caustiques = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
