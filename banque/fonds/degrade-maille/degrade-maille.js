/* Dégradé maille : quatre couleurs du thème qui dérivent lentement, en shader WebGL, avec un
   grain intégré contre le banding.
   API : BQ.maille.init(racine?, { vitesse, douceur, deformation, accent, grain, echelle, dpr,
   instant, c1, c2, c3, c4 }) -> { destroy }
   Les mêmes réglages existent en attributs data-bq-maille-<nom> et sont relus à chaud. */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var ATTR = "data-bq-maille";
  var vivants = new WeakMap();

  var VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FRAG = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    "precision highp float;",
    "#else",
    "precision mediump float;",
    "#endif",
    "uniform vec2 u_res;",
    "uniform float u_t,u_douceur,u_def,u_accent,u_grain,u_graine;",
    "uniform vec3 u_c1,u_c2,u_c3,u_c4;",
    // bruit de valeur 2D
    "float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}",
    "float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);",
    "  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}",
    "void main(){",
    "  vec2 uv=gl_FragCoord.xy/u_res;",
    "  float asp=u_res.x/u_res.y;",
    "  vec2 p=vec2(uv.x*asp,uv.y);",
    "  p+=u_def*(vec2(bruit(p*1.2+u_t*.05),bruit(p*1.2+7.3-u_t*.04))-.5);",
    // quatre foyers de couleur sur des orbites lentes, pondérés par l'inverse de la distance
    "  vec2 a=vec2(asp*(.22+.12*sin(u_t*.11)),.80+.10*cos(u_t*.13));",
    "  vec2 b=vec2(asp*(.78+.12*cos(u_t*.09)),.72+.14*sin(u_t*.12+1.7));",
    "  vec2 c=vec2(asp*(.30+.16*sin(u_t*.07+2.1)),.18+.10*sin(u_t*.10));",
    "  vec2 d=vec2(asp*(.80+.10*sin(u_t*.08+4.)),.22+.12*cos(u_t*.06));",
    "  vec4 w=vec4(dot(p-a,p-a),dot(p-b,p-b),dot(p-c,p-c),dot(p-d,p-d));",
    "  w=1./pow(w+.02,vec4(u_douceur));",
    "  w.w*=u_accent;",
    "  vec3 col=(u_c1*w.x+u_c2*w.y+u_c3*w.z+u_c4*w.w)/(w.x+w.y+w.z+w.w);",
    "  col+=(hash(gl_FragCoord.xy+u_graine*17.)-.5)*u_grain;",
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
    toile.className = "bq-maille__toile";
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
      ["res", "t", "douceur", "def", "accent", "grain", "graine", "c1", "c2", "c3", "c4"].forEach(function (n) {
        u[n] = gl.getUniformLocation(prog, "u_" + n);
      });
    }

    if (gl) {
      try { compiler(); } catch (e) {
        if (window.console) console.warn("BQ.maille : shader refusé, repli CSS.", e);
        gl = null;
      }
    }
    if (!gl) {
      // WebGL indisponible : le dégradé CSS statique du conteneur reste seul.
      el.classList.add("bq-maille--repli");
      var repli = { destroy: function () { el.classList.remove("bq-maille--repli"); vivants.delete(el); } };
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
      o.vitesse = nombre(el, options, "vitesse", 1);
      o.douceur = nombre(el, options, "douceur", 1.3);
      o.deformation = nombre(el, options, "deformation", 0.35);
      o.accent = nombre(el, options, "accent", 0.22);
      o.grain = nombre(el, options, "grain", 0.035);
      o.echelle = Math.min(1, Math.max(0.1, nombre(el, options, "echelle", 1)));
      o.dpr = nombre(el, options, "dpr", 1.5);
      o.instant = nombre(el, options, "instant", 20);
      o.c1 = couleur(el, sonde, options, "c1", "var(--bq-maille-c1, var(--c-fond, #f3efe6))");
      o.c2 = couleur(el, sonde, options, "c2", "var(--bq-maille-c2, var(--c-surface-2, #e2dac9))");
      o.c3 = couleur(el, sonde, options, "c3", "var(--bq-maille-c3, var(--c-accent-doux, #efd9cc))");
      o.c4 = couleur(el, sonde, options, "c4", "var(--bq-maille-c4, var(--c-accent, #b5532c))");
    }

    function dessiner() {
      if (perdu) return;
      gl.viewport(0, 0, toile.width, toile.height);
      gl.uniform2f(u.res, toile.width, toile.height);
      gl.uniform1f(u.t, mq.matches ? o.instant : t);
      gl.uniform1f(u.douceur, o.douceur);
      gl.uniform1f(u.def, o.deformation);
      gl.uniform1f(u.accent, o.accent);
      gl.uniform1f(u.grain, o.grain);
      // le grain change une dizaine de fois par seconde, et reste fixe si le mouvement est réduit
      gl.uniform1f(u.graine, mq.matches ? 0 : Math.floor(performance.now() / 90) % 64);
      gl.uniform3fv(u.c1, o.c1);
      gl.uniform3fv(u.c2, o.c2);
      gl.uniform3fv(u.c3, o.c3);
      gl.uniform3fv(u.c4, o.c4);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function tailler() {
      var ratio = Math.min(window.devicePixelRatio || 1, o.dpr) * o.echelle;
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

  BQ.maille = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
