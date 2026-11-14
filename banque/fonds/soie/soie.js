/* Soie : rubans de soie irisés qui ondulent lentement. Shader WebGL (un triangle plein cadre),
   repli canvas 2D si WebGL manque, repli CSS (dégradé statique du conteneur) si rien ne marche.
   API : BQ.soie.init(racine?, { densite, vitesse, largeur, amplitude, torsion, angle, echelle,
   dpr, instant, rendu, fond, couleur1, couleur2, irise }) -> { destroy }
   Les mêmes réglages existent en attributs data-bq-soie-<nom> et sont relus à chaud.
   Couleurs lues dans le contrat : --c-fond, --c-accent-doux, --c-accent, --c-focus.
   La boucle s'arrête hors écran, onglet caché, et en mouvement réduit (image fixe). */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var ATTR = "data-bq-soie";
  var MAX = 8;
  var vivants = new WeakMap();

  var VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  /* Chaque ruban : une ligne médiane qui ondule (deux sinus), une largeur qui se pince quand le
     ruban vrille (cos de la torsion), un reflet et une teinte qui glissent en travers. La géométrie
     est la même que dans le repli 2D plus bas : garder les deux en accord. */
  var FRAG = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    "precision highp float;",
    "#else",
    "precision mediump float;",
    "#endif",
    "uniform vec2 u_res;",
    "uniform float u_t,u_n,u_larg,u_amp,u_tors,u_angle;",
    "uniform vec3 u_fond,u_c1,u_c2,u_c3;",
    "float h(float n){return fract(sin(n*127.1)*43758.5453);}",
    "void main(){",
    "  float m=min(u_res.x,u_res.y);",
    "  vec2 uv=(gl_FragCoord.xy-.5*u_res)/m;",
    "  float ca=cos(u_angle),sa=sin(u_angle);",
    "  vec2 q=vec2(ca*uv.x+sa*uv.y,-sa*uv.x+ca*uv.y);",
    "  float ext=.5*u_res.y/m;",
    "  float px=1.5/m;",
    "  vec3 col=mix(u_fond,u_c1,.16*(1.-smoothstep(0.,1.3,length(uv-vec2(-.35,.3)))));",
    "  for(int i=0;i<" + MAX + ";i++){",
    "    float fi=float(i);",
    "    if(fi>=u_n)break;",
    "    float r1=h(fi+1.),r2=h(fi+7.3),r3=h(fi+13.7);",
    "    float ph=r2*6.2832;",
    "    float base=((fi+.5)/u_n-.5)*1.8*ext+(r1-.5)*.12;",
    "    float c=base+u_amp*(.11*sin(q.x*(1.3+r1)+u_t*(.21+.1*r3)+ph)+.05*sin(q.x*(3.1+2.*r2)-u_t*(.33+.12*r1)+ph*1.7));",
    "    float th=q.x*(1.1+1.4*r3)*u_tors+u_t*(.17+.15*r2)+ph*2.3;",
    "    float ct=cos(th);",
    "    float w=u_larg*(.05+.05*r1)*(.22+.78*abs(ct));",
    "    float d=(q.y-c)/w;",
    "    float a=1.-smoothstep(1.-min(.5,px/w),1.,abs(d));",
    "    col*=1.-.1*(1.-smoothstep(.5,1.9,abs(d+.3)));",
    "    float bord=sqrt(max(0.,1.-d*d));",
    "    float iri=.5+.5*sin(d*1.8+th*.7+q.x*.9+fi*1.3+u_t*.08);",
    "    vec3 s=mix(u_c1,u_c2,smoothstep(.15,.85,iri));",
    "    s=mix(s,u_c3,.6*smoothstep(.55,1.,.5+.5*sin(th*1.3-d*2.+fi*2.1)));",
    "    s=mix(s*.84,s,step(0.,ct));",
    "    s*=.78+.22*bord;",
    "    float lum=.5+.5*cos(d*2.4+th+fi);",
    "    s+=(vec3(1.)-s)*pow(lum,6.)*.4*bord;",
    "    s*=1.+.012*sin(d*34.);",
    "    s*=.86+.14*smoothstep(0.,.35,abs(ct));",
    "    col=mix(col,s,a*.94);",
    "  }",
    "  gl_FragColor=vec4(col,1.);",
    "}"
  ].join("\n");

  function hasard(n) { var v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); }

  function nombre(el, options, cle, defaut) {
    var a = el.getAttribute(ATTR + "-" + cle);
    var v = a !== null && a !== "" ? parseFloat(a) : options[cle];
    return typeof v === "number" && isFinite(v) ? v : defaut;
  }

  // N'importe quelle couleur CSS (hex, oklch, color-mix, variable) vers [r, v, b] entre 0 et 1.
  var encre = null;
  function couleur(el, sonde, options, attribut, cle, repli) {
    sonde.style.color = "";
    sonde.style.color = el.getAttribute(ATTR + "-" + attribut) || options[cle] || repli;
    if (!encre) {
      var c = document.createElement("canvas");
      c.width = c.height = 1;
      encre = c.getContext("2d", { willReadFrequently: true });
    }
    if (!encre) return [0.5, 0.5, 0.5];
    encre.fillStyle = "#000";
    encre.fillStyle = getComputedStyle(sonde).color;
    encre.fillRect(0, 0, 1, 1);
    var d = encre.getImageData(0, 0, 1, 1).data;
    return [d[0] / 255, d[1] / 255, d[2] / 255];
  }
  function css(c, alpha) {
    return "rgb(" + Math.round(c[0] * 255) + " " + Math.round(c[1] * 255) + " " + Math.round(c[2] * 255) + (alpha != null ? " / " + alpha : "") + ")";
  }

  function monter(el, options) {
    var ancien = vivants.get(el);
    if (ancien) ancien.destroy();

    var voulu = el.getAttribute(ATTR + "-rendu") || options.rendu || "auto";
    var toile = document.createElement("canvas");
    toile.className = "bq-soie__toile";
    toile.setAttribute("aria-hidden", "true");

    var gl = null, ctx = null, u = {};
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
      ["res", "t", "n", "larg", "amp", "tors", "angle", "fond", "c1", "c2", "c3"].forEach(function (n) {
        u[n] = gl.getUniformLocation(prog, "u_" + n);
      });
    }

    if (voulu === "auto" || voulu === "webgl") {
      try {
        gl = toile.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
      } catch (e) {}
      if (gl) {
        try { compiler(); } catch (e) {
          if (window.console) console.warn("BQ.soie : shader refusé, repli canvas 2D.", e);
          gl = null;
          // Un canvas qui a déjà un contexte WebGL ne peut plus en donner un 2D : on en change.
          toile = document.createElement("canvas");
          toile.className = "bq-soie__toile";
          toile.setAttribute("aria-hidden", "true");
        }
      }
    }
    if (!gl && voulu !== "css") {
      try { ctx = toile.getContext("2d", { alpha: false }); } catch (e) {}
    }
    if (!gl && !ctx) {
      // Ni WebGL ni canvas : le dégradé CSS du conteneur reste seul.
      el.classList.add("bq-soie--repli");
      var repli = { destroy: function () { el.classList.remove("bq-soie--repli"); vivants.delete(el); } };
      vivants.set(el, repli);
      return repli;
    }
    el.classList.toggle("bq-soie--2d", !gl);

    var sonde = document.createElement("i");
    sonde.hidden = true;
    el.appendChild(sonde);
    el.appendChild(toile);

    var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    var o = {}, raf = 0, t = 0, dernier = 0, visible = !("IntersectionObserver" in window), perdu = false;
    var largeur = el.clientWidth, hauteur = el.clientHeight, ratio = 1;

    function relire() {
      o.densite = Math.min(MAX, Math.max(1, Math.round(nombre(el, options, "densite", 5))));
      o.vitesse = nombre(el, options, "vitesse", 1);
      o.largeur = Math.max(0.1, nombre(el, options, "largeur", 1));
      o.amplitude = nombre(el, options, "amplitude", 1);
      o.torsion = nombre(el, options, "torsion", 1);
      o.angle = nombre(el, options, "angle", -12) * Math.PI / 180;
      o.echelle = Math.min(1, Math.max(0.1, nombre(el, options, "echelle", 1)));
      o.dpr = nombre(el, options, "dpr", 1.5);
      o.instant = nombre(el, options, "instant", 14);
      o.fond = couleur(el, sonde, options, "fond", "fond", "var(--bq-soie-fond, var(--c-fond, #f3efe6))");
      o.c1 = couleur(el, sonde, options, "couleur-1", "couleur1", "var(--bq-soie-couleur-1, var(--c-accent-doux, #efd9cc))");
      o.c2 = couleur(el, sonde, options, "couleur-2", "couleur2", "var(--bq-soie-couleur-2, var(--c-accent, #b5532c))");
      o.c3 = couleur(el, sonde, options, "irise", "irise", "var(--bq-soie-irise, color-mix(in oklab, var(--c-focus, #1f5f8b) 55%, var(--c-fond, #f3efe6)))");
    }

    function dessinerGL(temps) {
      gl.viewport(0, 0, toile.width, toile.height);
      gl.uniform2f(u.res, toile.width, toile.height);
      gl.uniform1f(u.t, temps);
      gl.uniform1f(u.n, o.densite);
      gl.uniform1f(u.larg, o.largeur);
      gl.uniform1f(u.amp, o.amplitude);
      gl.uniform1f(u.tors, o.torsion);
      gl.uniform1f(u.angle, o.angle);
      gl.uniform3fv(u.fond, o.fond);
      gl.uniform3fv(u.c1, o.c1);
      gl.uniform3fv(u.c2, o.c2);
      gl.uniform3fv(u.c3, o.c3);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    /* Repli 2D : mêmes rubans, dessinés en bandes pleines avec un dégradé le long du ruban et un
       filet de reflet. Moins fin que le shader (pas de reflet en travers), mais vivant. */
    function dessiner2D(temps) {
      var L = toile.width, H = toile.height, m = Math.min(L, H);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = css(o.fond);
      ctx.fillRect(0, 0, L, H);
      ctx.translate(L / 2, H / 2);
      ctx.rotate(-o.angle);
      ctx.scale(m, -m);
      var ext = 0.5 * H / m, demi = 0.5 * Math.hypot(L, H) / m, pas = (2 * demi) / 56;
      for (var i = 0; i < o.densite; i++) {
        var r1 = hasard(i + 1), r2 = hasard(i + 7.3), r3 = hasard(i + 13.7), ph = r2 * 6.2832;
        var base = ((i + 0.5) / o.densite - 0.5) * 1.8 * ext + (r1 - 0.5) * 0.12;
        var haut = [], bas = [], milieu = [];
        for (var x = -demi; x <= demi + pas / 2; x += pas) {
          var c = base + o.amplitude * (0.11 * Math.sin(x * (1.3 + r1) + temps * (0.21 + 0.1 * r3) + ph) + 0.05 * Math.sin(x * (3.1 + 2 * r2) - temps * (0.33 + 0.12 * r1) + ph * 1.7));
          var th = x * (1.1 + 1.4 * r3) * o.torsion + temps * (0.17 + 0.15 * r2) + ph * 2.3;
          var w = o.largeur * (0.05 + 0.05 * r1) * (0.22 + 0.78 * Math.abs(Math.cos(th)));
          haut.push([x, c + w]); bas.push([x, c - w]); milieu.push([x, c + w * 0.35]);
        }
        var g = ctx.createLinearGradient(-demi, 0, demi, 0);
        var decal = (temps * 0.02 + r3) % 1;
        var teintes = [o.c1, o.c2, o.c3, o.c1, o.c2, o.c1];
        for (var k = 0; k < teintes.length; k++) g.addColorStop(Math.min(1, Math.max(0, (k + decal) / teintes.length)), css(teintes[k]));
        ctx.beginPath();
        haut.forEach(function (p, j) { if (j) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
        for (var j = bas.length - 1; j >= 0; j--) ctx.lineTo(bas[j][0], bas[j][1]);
        ctx.closePath();
        ctx.shadowColor = "rgb(0 0 0 / 0.12)";
        ctx.shadowBlur = 0.02 * m;
        ctx.shadowOffsetY = 0.008 * m;
        ctx.fillStyle = g;
        ctx.fill();
        ctx.shadowColor = "transparent";
        ctx.beginPath();
        milieu.forEach(function (p, j) { if (j) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
        ctx.lineWidth = o.largeur * 0.012;
        ctx.strokeStyle = "rgb(255 255 255 / 0.28)";
        ctx.stroke();
      }
    }

    function dessiner() {
      if (perdu) return;
      var temps = mq.matches ? o.instant : t;
      if (gl) dessinerGL(temps); else dessiner2D(temps);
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

    var ro = null, io = null, mo = null;
    function surTaille() { largeur = el.clientWidth; hauteur = el.clientHeight; tailler(); }
    if ("ResizeObserver" in window) { ro = new ResizeObserver(surTaille); ro.observe(el); }
    else window.addEventListener("resize", surTaille);
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(function (entrees) {
        visible = entrees[entrees.length - 1].isIntersecting;
        if (visible) demarrer(); else arreter();
      });
      io.observe(el);
    }
    // Attribut modifié (réglage, changement de thème signalé par la page) : on relit tout.
    if ("MutationObserver" in window) {
      mo = new MutationObserver(function () { relire(); tailler(); });
      mo.observe(el, { attributes: true });
    }
    function surVisibilite() { if (document.hidden) arreter(); else demarrer(); }
    // Feuilles de style arrivées après le script (thème chargé tard) : les couleurs sont relues.
    function surChargement() { relire(); tailler(); }
    function surMouvement() { arreter(); dessiner(); demarrer(); }
    function surPerte(e) { e.preventDefault(); perdu = true; arreter(); }
    function surRetour() {
      try { compiler(); perdu = false; dessiner(); demarrer(); } catch (e) {}
    }

    // Un décalage de départ : la première image montre déjà des rubans bien déployés.
    relire();
    t = o.instant;
    tailler();
    document.addEventListener("visibilitychange", surVisibilite);
    if (document.readyState !== "complete") window.addEventListener("load", surChargement);
    if (mq.addEventListener) mq.addEventListener("change", surMouvement);
    if (gl) {
      toile.addEventListener("webglcontextlost", surPerte);
      toile.addEventListener("webglcontextrestored", surRetour);
    }
    el.classList.add("bq-soie--pret");
    demarrer();

    var instance = {
      rendu: gl ? "webgl" : "2d",
      etat: function () { return { rendu: gl ? "webgl" : "2d", tourne: !!raf, rubans: o.densite }; },
      destroy: function () {
        arreter();
        if (ro) ro.disconnect(); else window.removeEventListener("resize", surTaille);
        if (io) io.disconnect();
        if (mo) mo.disconnect();
        document.removeEventListener("visibilitychange", surVisibilite);
        window.removeEventListener("load", surChargement);
        if (mq.removeEventListener) mq.removeEventListener("change", surMouvement);
        if (gl) {
          toile.removeEventListener("webglcontextlost", surPerte);
          toile.removeEventListener("webglcontextrestored", surRetour);
          var perte = gl.getExtension("WEBGL_lose_context");
          if (perte) perte.loseContext();
        }
        toile.remove();
        sonde.remove();
        el.classList.remove("bq-soie--pret", "bq-soie--2d");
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
    return {
      instances: instances,
      destroy: function () { instances.forEach(function (i) { i.destroy(); }); instances = []; }
    };
  }

  BQ.soie = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
