/* Voile chrome : un voile de métal poli qui se plie et se déplie comme une soie lourde. Shader
   WebGL (un triangle plein cadre) : champ de plis animé, normales par différences finies, reflet
   d'un studio procédural, fresnel. Repli canvas 2D, puis dégradé CSS.
   API : BQ.voileChrome.init(racine?, options) -> { destroy, progres(p), instances }
   Options = réglages data-bq-voile-<nom>, relus à chaud : teinte, fond, ambiance, x, y, echelle,
   rotation, largeur, plis, amplitude, contraste, irisation, ombre, vitesse, instant, course, suivi,
   qualite, dpr, rendu, pilote.
   Couleurs lues dans le contrat : --c-fond (fond), avec --bq-voile-teinte / -fond / -ambiance.
   La boucle s'arrête hors écran, onglet caché, sous pilote externe et en mouvement réduit. */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var ATTR = "data-bq-voile-chrome";
  var PREF = "data-bq-voile-";
  var CLASSE = "bq-voile-chrome";
  var vivants = new WeakMap();

  // Réglages chiffrés : nom -> [défaut, min, max]. Attribut data-bq-voile-<nom>, option <nom>,
  // et uniform u_<nom> quand le shader s'en sert.
  var NOMBRES = {
    x: [0, -2, 2],
    y: [0, -2, 2],
    echelle: [1, 0.05, 20],
    rotation: [-24, -3600, 3600],
    largeur: [1, 0.1, 10],
    plis: [4, 1, 16],
    amplitude: [1, 0, 4],
    contraste: [1, 0, 3],
    irisation: [0, 0, 1],
    ombre: [0.22, 0, 1],
    vitesse: [1, 0, 10],
    instant: [14, -100000, 100000],
    course: [6, -1000, 1000],
    suivi: [0, 0, 1],
    qualite: [1, 0.1, 1],
    dpr: [1.5, 0.5, 3]
  };
  // Couleurs : nom -> repli CSS. N'importe quelle couleur CSS ; « transparent » laisse voir la page.
  var COULEURS = {
    teinte: "var(--bq-voile-teinte, #e6e8ec)",
    fond: "var(--bq-voile-fond, var(--c-fond, #dfe1e6))",
    ambiance: "var(--bq-voile-ambiance, transparent)"
  };

  var VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FRAG = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    "precision highp float;",
    "#else",
    "precision mediump float;",
    "#endif",
    "uniform vec2 u_res,u_souris;",
    "uniform float u_t;",
    "float ss(float a,float b,float x){float k=clamp((x-a)/(b-a),0.,1.);return k*k*(3.-2.*k);}",
    "// Hasard à petits nombres : le même résultat sur le GPU (flottants 32 bits) et dans le repli 2D.",
    "float h1(float n){return fract(sin(n*12.9898)*43.758);}",
    "vec3 iris(float f){return .5+.5*cos(6.2832*(f+vec3(0.,.33,.67)));}",
    "uniform float u_x,u_y,u_echelle,u_rotation,u_largeur,u_plis,u_amplitude,u_contraste,u_irisation,u_ombre;",
    "uniform vec4 u_teinte,u_fond,u_ambiance;",
    "// Studio procédural : murs en dégradé, sol clair vers la ligne de fuite et sombre sous la pièce,",
    "// filet noir à la ligne de fuite, grande source douce en haut à gauche, bande étroite à droite,",
    "// plafond lumineux, rampe basse. r : direction du reflet, y vers le haut.",
    "vec3 studio(vec3 r,vec3 amb){",
    "  float y=r.y;",
    "  float mur=mix(.46,.86,ss(-.05,.9,y));",
    "  float sol=mix(.2,.68,ss(-1.,-.1,y));",
    "  float v=mix(sol,mur,ss(-.06,.03,y));",
    "  v*=1.-.5*ss(.12,0.,abs(y+.02));",
    "  vec3 c=amb*v*1.1+.02;",
    "  float cle=ss(.16,.34,y)*ss(.88,.66,y)*ss(-.92,-.66,r.x)*ss(.22,-.02,r.x);",
    "  float bande=ss(.5,.6,r.x)*ss(.86,.76,r.x)*ss(-.5,-.3,y)*ss(.75,.5,y);",
    "  float rampe=ss(-.64,-.55,y)*ss(-.4,-.49,y)*ss(-.85,-.5,r.x)*ss(.65,.3,r.x);",
    "  float plafond=ss(.84,.98,y);",
    "  c+=vec3(1.04,1.03,1.)*cle*.62+vec3(.95,.97,1.)*bande*.55+plafond*.3+rampe*.28;",
    "  c=(c-.45)*u_contraste+.45;",
    "  return max(c,0.);",
    "}",
    "// Champ de plis : x le long du voile, s en travers (-1 à 1 entre les deux bords). Des crêtes",
    "// parallèles aux bords, qui dérivent, se creusent et se défont, sur un grand drapé lent.",
    "float champ(float x,float s,float t){",
    "  float w=s*u_plis*3.1416*(1.+.22*sin(x*1.3+t*.11));",
    "  float d=1.3*sin(x*2.1+t*.23)+.9*sin(x*1.1-t*.17+1.7);",
    "  float vie=.6+.4*sin(x*1.4-t*.29+s*1.3);",
    "  float h=sin(w+d+.5*sin(x*3.3+t*.31));",
    "  h+=.34*sin(w*1.93-d*1.3+t*.19+2.);",
    "  h+=.05*sin(w*3.7+d*2.1-t*.27+x*2.4);",
    "  h*=vie;",
    "  h+=.9*sin(x*1.6+s*1.2+t*.21)+.5*sin(x*.7-s*2.-t*.13);",
    "  return h;",
    "}",
    "void main(){",
    "  float m=min(u_res.x,u_res.y),t=u_t;",
    "  vec2 uv=(gl_FragCoord.xy-.5*u_res)/m-vec2(u_x*u_res.x,-u_y*u_res.y)/m;",
    "  float a=radians(u_rotation),ca=cos(a),sa=sin(a);",
    "  vec2 q=vec2(ca*uv.x+sa*uv.y,-sa*uv.x+ca*uv.y)/u_echelle;",
    "  float centre=.07*sin(q.x*1.9+t*.21)+.04*sin(q.x*4.1-t*.16+1.3);",
    "  float demi=u_largeur*.3*(1.+.14*sin(q.x*2.3-t*.19+.7)+.07*sin(q.x*5.3+t*.23));",
    "  float s=(q.y-centre)/demi;",
    "  float px=1.5/(m*u_echelle*demi);",
    "  float masque=1.-ss(1.-px,1.,abs(s));",
    "  // Ombre portée : le voile décalé vers le bas, très adouci.",
    "  float s2=(q.y+ca*.09-centre)/demi;",
    "  float om=u_ombre*(1.-ss(.55,1.45,abs(s2)));",
    "  vec3 col=u_fond.rgb*u_fond.a*(1.-om);",
    "  float al=u_fond.a+(1.-u_fond.a)*om;",
    "  if(masque>0.){",
    "    float e=.004;",
    "    float h=champ(q.x,s,t);",
    "    float hx=(champ(q.x+e,s,t)-champ(q.x-e,s,t))/(2.*e);",
    "    float hs=(champ(q.x,s+e,t)-champ(q.x,s-e,t))/(2.*e);",
    "    float k=u_amplitude*.085/u_plis;",
    "    vec2 g=vec2(hx*k*2.4,hs*k/.3);",
    "    // Ourlet : le bord se roule vers le fond.",
    "    g.y+=sign(s)*pow(abs(s),7.)*3.5;",
    "    vec3 n=normalize(vec3(-g,1.));",
    "    n.xy=vec2(ca*n.x-sa*n.y,sa*n.x+ca*n.y);",
    "    vec3 r=vec3(2.*n.z*n.xy,2.*n.z*n.z-1.);",
    "    r.xy+=u_souris*.6;r.y+=.22;",
    "    vec3 amb=u_ambiance.a>.01?u_ambiance.rgb:(u_fond.a>.5?u_fond.rgb:vec3(.84,.86,.9));",
    "    vec3 f0=u_teinte.rgb;",
    "    vec3 metal=studio(r,amb)*(f0+(1.-f0)*pow(1.-n.z,5.));",
    "    metal*=mix(.68,1.,ss(-2.2,1.4,h));",
    "    metal*=mix(vec3(1.),.62+.6*iris(n.z*1.6+h*.12+q.x*.2),u_irisation);",
    "    col=mix(col,metal,masque);",
    "    al=mix(al,1.,masque);",
    "  }",
    "  gl_FragColor=vec4(col,al);",
    "}"
  ].join("\n");

  // N'importe quelle couleur CSS (hex, oklch, color-mix, variable) vers [r, v, b, alpha] entre 0 et 1.
  var encre = null;
  function lireCouleur(sonde, voulue, repli) {
    sonde.style.color = "";
    if (voulue) sonde.style.color = voulue;
    if (!sonde.style.color) sonde.style.color = repli;
    if (!encre) {
      var c = document.createElement("canvas");
      c.width = c.height = 1;
      encre = c.getContext("2d", { willReadFrequently: true });
    }
    if (!encre) return [0.5, 0.5, 0.5, 1];
    encre.clearRect(0, 0, 1, 1);
    encre.fillStyle = "#000";
    encre.fillStyle = getComputedStyle(sonde).color;
    encre.fillRect(0, 0, 1, 1);
    var d = encre.getImageData(0, 0, 1, 1).data;
    return [d[0] / 255, d[1] / 255, d[2] / 255, d[3] / 255];
  }
  function css(c, k) {
    k = k == null ? 1 : k;
    return "rgb(" + Math.round(Math.min(1, c[0] * k) * 255) + " " + Math.round(Math.min(1, c[1] * k) * 255) + " " + Math.round(Math.min(1, c[2] * k) * 255) + " / " + (c.length > 3 ? c[3] : 1) + ")";
  }

  /* Repli 2D : le voile en bande pleine, ses plis rendus par un dégradé en travers qui respire.
     Mêmes bords que le shader : garder les deux en accord. */
  function peindre2D(ctx, L, H, temps, o) {
    var m = Math.min(L, H), i;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, L, H);
    if (o.fond[3] > 0) { ctx.fillStyle = css(o.fond); ctx.fillRect(0, 0, L, H); }
    ctx.translate(L / 2 + o.x * L, H / 2 + o.y * H);
    ctx.rotate(-o.rotation * Math.PI / 180);
    ctx.scale(m * o.echelle, -m * o.echelle);
    var portee = Math.hypot(L, H) / (m * o.echelle), pas = portee / 48, haut = [], bas = [];
    for (var x = -portee; x <= portee + pas / 2; x += pas) {
      var c = 0.07 * Math.sin(x * 1.9 + temps * 0.21) + 0.04 * Math.sin(x * 4.1 - temps * 0.16 + 1.3);
      var d = o.largeur * 0.3 * (1 + 0.14 * Math.sin(x * 2.3 - temps * 0.19 + 0.7) + 0.07 * Math.sin(x * 5.3 + temps * 0.23));
      haut.push([x, c + d]);
      bas.push([x, c - d]);
    }
    var g = ctx.createLinearGradient(0, -0.36 * o.largeur, 0, 0.36 * o.largeur), n = Math.round(o.plis) * 2 + 1;
    var metal = [o.teinte[0], o.teinte[1], o.teinte[2], 1];
    for (i = 0; i <= n; i++) {
      var f = Math.min(1, Math.max(0, (i + 0.45 * Math.sin(temps * 0.2 + i * 1.7)) / n));
      g.addColorStop(f, css(metal, i % 2 ? 0.34 + 0.1 * Math.sin(i * 2.3) : 1.08));
    }
    ctx.beginPath();
    haut.forEach(function (pt, j) { if (j) ctx.lineTo(pt[0], pt[1]); else ctx.moveTo(pt[0], pt[1]); });
    for (i = bas.length - 1; i >= 0; i--) ctx.lineTo(bas[i][0], bas[i][1]);
    ctx.closePath();
    ctx.shadowColor = "rgb(0 0 0 / " + 0.6 * o.ombre + ")";
    ctx.shadowBlur = 0.05 * m;
    ctx.shadowOffsetY = 0.03 * m;
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowColor = "transparent";
  }

  function monter(el, options) {
    var ancien = vivants.get(el);
    if (ancien) ancien.destroy();

    var voulu = el.getAttribute(PREF + "rendu") || options.rendu || "auto";
    function nouvelleToile() {
      var c = document.createElement("canvas");
      c.className = CLASSE + "__toile";
      c.setAttribute("aria-hidden", "true");
      return c;
    }
    var toile = nouvelleToile();
    var noms = ["res", "t", "souris"].concat(Object.keys(NOMBRES), Object.keys(COULEURS));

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
      noms.forEach(function (n) { u[n] = gl.getUniformLocation(prog, "u_" + n); });
    }

    if (voulu === "auto" || voulu === "webgl") {
      try {
        // Canvas à fond transparent (alpha prémultiplié) : la pièce peut se poser sur la page.
        gl = toile.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
      } catch (e) {}
      if (gl) {
        try { compiler(); } catch (e) {
          if (window.console) console.warn("BQ.voileChrome : shader refusé, repli canvas 2D.", e);
          gl = null;
          // Un canvas qui a déjà un contexte WebGL ne peut plus en donner un 2D : on en change.
          toile = nouvelleToile();
        }
      }
    }
    if (!gl && voulu !== "css") {
      try { ctx = toile.getContext("2d"); } catch (e) {}
    }
    if (!gl && !ctx) {
      // Ni WebGL ni canvas : le dégradé CSS du conteneur reste seul.
      el.classList.add(CLASSE + "--repli");
      var repli = {
        el: el, rendu: "css",
        etat: function () { return { rendu: "css", tourne: false, temps: 0 }; },
        progres: function () {},
        destroy: function () { el.classList.remove(CLASSE + "--repli"); delete el.bqPilote; vivants.delete(el); }
      };
      el.bqPilote = { progres: repli.progres };
      vivants.set(el, repli);
      return repli;
    }

    var sonde = document.createElement("i");
    sonde.hidden = true;
    el.appendChild(sonde);
    el.appendChild(toile);

    var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    var o = {}, raf = 0, t = 0, p = 0, dernier = 0, perdu = false, externe = false;
    var visible = !("IntersectionObserver" in window);
    var largeur = el.clientWidth, hauteur = el.clientHeight;
    var cible = [0, 0], souris = [0, 0];

    function relire() {
      Object.keys(NOMBRES).forEach(function (k) {
        var d = NOMBRES[k], a = el.getAttribute(PREF + k);
        var v = a !== null && a !== "" ? parseFloat(a) : options[k];
        if (typeof v !== "number" || !isFinite(v)) v = d[0];
        o[k] = Math.min(d[2], Math.max(d[1], v));
      });
      Object.keys(COULEURS).forEach(function (k) {
        o[k] = lireCouleur(sonde, el.getAttribute(PREF + k) || options[k], COULEURS[k]);
      });
      // Pilote externe : la pièce ne tourne plus seule, progres(p) choisit l'instant affiché.
      externe = (el.getAttribute("data-bq-pilote") || options.pilote) === "externe" || el.hasAttribute("data-bq-scene-piece");
    }

    function instantAffiche() {
      if (mq.matches) return o.instant;
      return (externe ? o.instant : t) + p * o.course;
    }

    function dessiner() {
      if (perdu) return;
      var temps = instantAffiche();
      if (!gl) { peindre2D(ctx, toile.width, toile.height, temps, o); return; }
      gl.viewport(0, 0, toile.width, toile.height);
      gl.uniform2f(u.res, toile.width, toile.height);
      gl.uniform1f(u.t, temps);
      gl.uniform2f(u.souris, souris[0], souris[1]);
      Object.keys(NOMBRES).forEach(function (k) { if (u[k]) gl.uniform1f(u[k], o[k]); });
      Object.keys(COULEURS).forEach(function (k) { if (u[k]) gl.uniform4fv(u[k], o[k]); });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function tailler() {
      var ratio = Math.min(window.devicePixelRatio || 1, o.dpr) * o.qualite;
      var l = Math.max(1, Math.round(largeur * ratio)), h = Math.max(1, Math.round(hauteur * ratio));
      if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; }
      dessiner();
    }

    function image(maintenant) {
      var dt = Math.min((maintenant - dernier) / 1000, 0.1);
      dernier = maintenant;
      t += dt * o.vitesse;
      var k = Math.min(1, dt * 3);
      souris[0] += (cible[0] * o.suivi - souris[0]) * k;
      souris[1] += (cible[1] * o.suivi - souris[1]) * k;
      dessiner();
      raf = requestAnimationFrame(image);
    }
    function arreter() { if (raf) cancelAnimationFrame(raf); raf = 0; }
    function demarrer() {
      if (raf || perdu || mq.matches || externe || !visible || document.hidden) return;
      dernier = performance.now();
      raf = requestAnimationFrame(image);
    }

    function progres(v) {
      v = +v;
      p = isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
      if (!raf) dessiner();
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
    function surReglage() { relire(); tailler(); if (externe) arreter(); else demarrer(); }
    if ("MutationObserver" in window) {
      mo = new MutationObserver(surReglage);
      mo.observe(el, { attributes: true });
    }
    function surVisibilite() { if (document.hidden) arreter(); else demarrer(); }
    function surMouvement() { arreter(); dessiner(); demarrer(); }
    // Le conteneur ne capte pas les clics : le pointeur est suivi sur la fenêtre, sans mise en page
    // dans la boucle (le rectangle n'est lu qu'à l'évènement).
    function surPointeur(e) {
      if (!o.suivi || e.pointerType === "touch") return;
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      cible[0] = Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5));
      cible[1] = -Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5));
    }
    function surPerte(e) { e.preventDefault(); perdu = true; arreter(); }
    function surRetour() {
      try { compiler(); perdu = false; dessiner(); demarrer(); } catch (e) {}
    }

    relire();
    t = o.instant;
    tailler();
    document.addEventListener("visibilitychange", surVisibilite);
    // Feuilles de style arrivées après le script (thème chargé tard) : les couleurs sont relues.
    if (document.readyState !== "complete") window.addEventListener("load", surReglage);
    if (mq.addEventListener) mq.addEventListener("change", surMouvement);
    window.addEventListener("pointermove", surPointeur, { passive: true });
    if (gl) {
      toile.addEventListener("webglcontextlost", surPerte);
      toile.addEventListener("webglcontextrestored", surRetour);
    }
    el.classList.add(CLASSE + "--pret");
    demarrer();

    var instance = {
      el: el,
      rendu: gl ? "webgl" : "2d",
      etat: function () { return { rendu: gl ? "webgl" : "2d", tourne: !!raf, temps: instantAffiche(), externe: externe }; },
      progres: progres,
      destroy: function () {
        arreter();
        if (ro) ro.disconnect(); else window.removeEventListener("resize", surTaille);
        if (io) io.disconnect();
        if (mo) mo.disconnect();
        document.removeEventListener("visibilitychange", surVisibilite);
        window.removeEventListener("load", surReglage);
        window.removeEventListener("pointermove", surPointeur);
        if (mq.removeEventListener) mq.removeEventListener("change", surMouvement);
        if (gl) {
          toile.removeEventListener("webglcontextlost", surPerte);
          toile.removeEventListener("webglcontextrestored", surRetour);
          var perte = gl.getExtension("WEBGL_lose_context");
          if (perte) perte.loseContext();
        }
        toile.remove();
        sonde.remove();
        el.classList.remove(CLASSE + "--pret");
        if (el.bqPilote && el.bqPilote.progres === progres) delete el.bqPilote;
        vivants.delete(el);
      }
    };
    el.bqPilote = { progres: progres };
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
      progres: function (p) { instances.forEach(function (i) { i.progres(p); }); },
      destroy: function () { instances.forEach(function (i) { i.destroy(); }); instances = []; }
    };
  }

  BQ.voileChrome = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
