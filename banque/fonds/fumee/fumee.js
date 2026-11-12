/* Fumée : volutes douces par déformation de domaine (un bruit fractal qui en déforme un autre),
   monochrome teinté, très lent. Shader WebGL rendu en demi-résolution par défaut.
   API : BQ.fumee.init(racine?, { vitesse, taille, intensite, torsion, montee, echelle, dpr,
   instant, fond, teinte }) -> { destroy }
   Les mêmes réglages existent en attributs data-bq-fumee-<nom> et sont relus à chaud. */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var ATTR = "data-bq-fumee";
  var vivants = new WeakMap();

  var VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FRAG = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    "precision highp float;",
    "#else",
    "precision mediump float;",
    "#endif",
    "uniform float u_t,u_k,u_int,u_tors,u_montee;",
    "uniform vec3 u_fond,u_teinte;",
    "float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}",
    "float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);",
    "  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}",
    // bruit fractal : n octaves, chaque octave tournée et resserrée
    "float fbm(vec2 p,int n){float s=0.,a=.5;",
    "  for(int i=0;i<5;i++){if(i>=n)break;s+=a*bruit(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}",
    "  return s;}",
    "void main(){",
    "  vec2 p=gl_FragCoord.xy*u_k;",
    "  p.y-=u_t*.03*u_montee;",
    "  vec2 q=vec2(fbm(p+vec2(0.,u_t*.06),2),fbm(p+vec2(5.2,1.3)-vec2(u_t*.04,0.),2));",
    "  vec2 r=vec2(fbm(p+u_tors*q+vec2(1.7,9.2)+u_t*.05,3),fbm(p+u_tors*q+vec2(8.3,2.8)-u_t*.03,3));",
    "  float f=fbm(p+u_tors*r,5);",
    "  f=smoothstep(.25,.9,f)*(.6+.8*length(r-.45));",
    "  vec3 col=mix(u_fond,u_teinte,clamp(f*u_int,0.,1.));",
    // un demi-niveau de bruit pour casser les bandes du dégradé
    "  col+=(hash(gl_FragCoord.xy)-.5)*.008;",
    "  gl_FragColor=vec4(col,1.);",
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
    toile.className = "bq-fumee__toile";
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
      ["t", "k", "int", "tors", "montee", "fond", "teinte"].forEach(function (n) {
        u[n] = gl.getUniformLocation(prog, "u_" + n);
      });
    }

    if (gl) {
      try { compiler(); } catch (e) {
        if (window.console) console.warn("BQ.fumee : shader refusé, repli CSS.", e);
        gl = null;
      }
    }
    if (!gl) {
      // WebGL indisponible : le fond CSS statique du conteneur reste seul.
      el.classList.add("bq-fumee--repli");
      var repli = { destroy: function () { el.classList.remove("bq-fumee--repli"); vivants.delete(el); } };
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
      o.taille = Math.max(20, nombre(el, options, "taille", 520));
      o.intensite = nombre(el, options, "intensite", 1);
      o.torsion = nombre(el, options, "torsion", 2.6);
      o.montee = nombre(el, options, "montee", 1);
      o.echelle = Math.min(1, Math.max(0.1, nombre(el, options, "echelle", 0.5)));
      o.dpr = nombre(el, options, "dpr", 1.5);
      o.instant = nombre(el, options, "instant", 30);
      o.fond = couleur(el, sonde, options, "fond", "var(--bq-fumee-fond, var(--c-fond, #f3efe6))");
      o.teinte = couleur(el, sonde, options, "teinte", "var(--bq-fumee-teinte, var(--c-trait, #d3cab8))");
    }

    function dessiner() {
      if (perdu) return;
      gl.viewport(0, 0, toile.width, toile.height);
      gl.uniform1f(u.t, mq.matches ? o.instant : t);
      gl.uniform1f(u.k, 1 / (ratio * o.taille));
      gl.uniform1f(u.int, o.intensite);
      gl.uniform1f(u.tors, o.torsion);
      gl.uniform1f(u.montee, o.montee);
      gl.uniform3fv(u.fond, o.fond);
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

  BQ.fumee = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
