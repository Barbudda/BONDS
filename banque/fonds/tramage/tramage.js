/* Tramage : un dégradé ou une forme rendus en deux couleurs par une matrice de Bayer 8 x 8,
   façon risographie. Le canvas a un pixel par point de trame, puis il est agrandi sans lissage.
   API : BQ.tramage.init(racine?, { forme, point, angle, contraste, biais, relief, vitesse, x, y,
   rayon, instant, papier, encre }) -> { destroy }
   forme : "degrade" (défaut), "soleil" ou "houle", aussi en valeur de data-bq-tramage.
   Les autres réglages existent en attributs data-bq-tramage-<nom> et sont relus à chaud. */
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

  function monter(el, options) {
    var ancien = vivants.get(el);
    if (ancien) ancien.destroy();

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
