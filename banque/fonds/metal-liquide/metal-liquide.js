/* Métal liquide : une goutte de métal poli qui se déforme lentement. Shader WebGL (un triangle
   plein cadre) : raymarching d'un champ de distance signé (un noyau, des lobes en orbite, union
   lissée), normale par tétraèdre, reflet d'un studio procédural, fresnel.
   Repli canvas 2D, puis dégradé CSS.
   API : BQ.metalLiquide.init(racine?, options) -> { destroy, progres(p), instances }
   Options = réglages data-bq-metal-<nom>, relus à chaud : couleur, fond, ambiance, x, y, taille,
   lobes, viscosite, ondes, contraste, irisation, ombre, vitesse, instant, course, suivi, qualite,
   dpr, rendu, pilote.
   Couleurs lues dans le contrat : --c-fond (fond), avec --bq-metal-couleur / -fond / -ambiance.
   La boucle s'arrête hors écran, onglet caché, sous pilote externe et en mouvement réduit. */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var ATTR = "data-bq-metal-liquide";
  var PREF = "data-bq-metal-";
  var CLASSE = "bq-metal-liquide";
  var vivants = new WeakMap();

  // Réglages chiffrés : nom -> [défaut, min, max]. Attribut data-bq-metal-<nom>, option <nom>,
  // et uniform u_<nom> quand le shader s'en sert.
  var NOMBRES = {
    x: [0, -2, 2],
    y: [-0.04, -2, 2],
    taille: [1, 0.05, 10],
    lobes: [4, 0, 6],
    viscosite: [0.55, 0.05, 1.5],
    ondes: [1, 0, 3],
    contraste: [1, 0, 3],
    irisation: [0, 0, 1],
    ombre: [0.3, 0, 1],
    vitesse: [1, 0, 10],
    instant: [5, -100000, 100000],
    course: [6, -1000, 1000],
    suivi: [0, 0, 1],
    qualite: [1, 0.1, 1],
    dpr: [1.5, 0.5, 3]
  };
  // Couleurs : nom -> repli CSS. N'importe quelle couleur CSS ; « transparent » laisse voir la page.
  var COULEURS = {
    couleur: "var(--bq-metal-couleur, #e6e8ec)",
    fond: "var(--bq-metal-fond, var(--c-fond, #c9cdd2))",
    ambiance: "var(--bq-metal-ambiance, transparent)"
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
    "uniform float u_x,u_y,u_taille,u_lobes,u_viscosite,u_ondes,u_contraste,u_irisation,u_ombre;",
    "uniform vec4 u_couleur,u_fond,u_ambiance;",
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
    "float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}",
    "// Distance signée : un noyau et des lobes qui orbitent, fondus entre eux (viscosité), plus une",
    "// houle fine. Le lobe du pointeur reste dans le noyau tant que le suivi vaut 0.",
    "float carte(vec3 p){",
    "  float t=u_t;",
    "  float d=length(p)-.5;",
    "  for(int i=0;i<6;i++){",
    "    float fi=float(i);",
    "    if(fi>=u_lobes)break;",
    "    vec3 c=.55*vec3(sin(t*(.31+.07*fi)+fi*2.4),sin(t*(.27+.05*fi)+fi*1.3+1.),.6*sin(t*(.23+.06*fi)+fi*3.7));",
    "    d=smin(d,length(p-c)-(.3+.1*h1(fi+3.)),u_viscosite);",
    "  }",
    "  d=smin(d,length(p-vec3(u_souris*1.7,.2))-.3,u_viscosite);",
    "  d+=u_ondes*.03*sin(p.x*4.+t*.7)*sin(p.y*4.3-t*.6)*sin(p.z*3.7+t*.5);",
    "  return d;",
    "}",
    "void main(){",
    "  float m=min(u_res.x,u_res.y);",
    "  float ech=u_taille*.3;",
    "  vec2 uv=((gl_FragCoord.xy-.5*u_res)/m-vec2(u_x*u_res.x,-u_y*u_res.y)/m)/ech;",
    "  // Ombre au sol : une ellipse douce sous la goutte.",
    "  float om=u_ombre*exp(-(uv.x*uv.x/1.1+(uv.y+1.42)*(uv.y+1.42)*59.17));",
    "  vec3 col=u_fond.rgb*u_fond.a*(1.-om);",
    "  float al=u_fond.a+(1.-u_fond.a)*om;",
    "  vec3 ro=vec3(0.,0.,4.),rd=normalize(vec3(uv,-4.));",
    "  float b=dot(ro,rd),disc=b*b-(16.-2.1);",
    "  if(disc>0.){",
    "    float sq=sqrt(disc),tt=-b-sq,fin=-b+sq,dmin=1e3,tmin=tt;",
    "    for(int i=0;i<90;i++){",
    "      float d=carte(ro+rd*tt);",
    "      if(d<dmin){dmin=d;tmin=tt;}",
    "      if(d<.002||tt>fin)break;",
    "      tt+=d;",
    "    }",
    "    // Bord adouci : un rayon qui passe au ras de la surface compte pour une fraction de pixel.",
    "    float couv=1.-ss(.002,.002+1.6/(m*ech),dmin);",
    "    if(couv>0.){",
    "      vec3 p=ro+rd*tmin;",
    "      vec2 e=vec2(.004,-.004);",
    "      vec3 n=normalize(e.xyy*carte(p+e.xyy)+e.yyx*carte(p+e.yyx)+e.yxy*carte(p+e.yxy)+e.xxx*carte(p+e.xxx));",
    "      vec3 r=reflect(rd,n);",
    "      float cv=max(dot(n,-rd),0.);",
    "      vec3 amb=u_ambiance.a>.01?u_ambiance.rgb:(u_fond.a>.5?u_fond.rgb:vec3(.8,.82,.85));",
    "      vec3 f0=u_couleur.rgb;",
    "      vec3 metal=studio(r,amb)*(f0+(1.-f0)*pow(1.-cv,5.));",
    "      metal*=mix(vec3(1.),.62+.6*iris(cv*1.4+p.y*.3+p.x*.15),u_irisation);",
    "      col=mix(col,metal,couv);",
    "      al=mix(al,1.,couv);",
    "    }",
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

  /* Repli 2D : le noyau et ses lobes en disques à dégradé radial (pas de fusion entre eux),
     avec l'ombre au sol. Mêmes orbites que le shader. */
  function peindre2D(ctx, L, H, temps, o) {
    var m = Math.min(L, H), t = temps, R = m * o.taille * 0.3, cx = L / 2 + o.x * L, cy = H / 2 + o.y * H, i;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, L, H);
    if (o.fond[3] > 0) { ctx.fillStyle = css(o.fond); ctx.fillRect(0, 0, L, H); }
    ctx.translate(cx, cy + 1.42 * R);
    ctx.scale(1.5, 0.2);
    var sol = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    sol.addColorStop(0, "rgb(0 0 0 / " + 0.8 * o.ombre + ")");
    sol.addColorStop(1, "rgb(0 0 0 / 0)");
    ctx.fillStyle = sol;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, 6.2832);
    ctx.fill();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    var metal = [o.couleur[0], o.couleur[1], o.couleur[2], 1], boules = [[0, 0, 0.56]];
    for (i = 0; i < Math.round(o.lobes); i++) {
      boules.push([0.55 * Math.sin(t * (0.31 + 0.07 * i) + i * 2.4), 0.55 * Math.sin(t * (0.27 + 0.05 * i) + i * 1.3 + 1), 0.36]);
    }
    boules.forEach(function (b) {
      var x = cx + b[0] * R, y = cy - b[1] * R, r = b[2] * R;
      var g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
      g.addColorStop(0, css(metal, 1.25));
      g.addColorStop(0.45, css(metal, 0.8));
      g.addColorStop(0.82, css(metal, 0.3));
      g.addColorStop(1, css(metal, 0.62));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 6.2832);
      ctx.fill();
    });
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
          if (window.console) console.warn("BQ.metalLiquide : shader refusé, repli canvas 2D.", e);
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

  BQ.metalLiquide = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
