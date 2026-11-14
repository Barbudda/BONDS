/* Verre irisé : des nappes de verre nacré qui ondulent et se chevauchent. Shader WebGL (un
   triangle plein cadre) : chaque nappe est une feuille cintrée, translucide, dont la tranche
   s'irisation (interférence en couche mince approximée par un cosinus déphasé par canal).
   Repli canvas 2D, puis dégradé CSS.
   API : BQ.verreIrise.init(racine?, options) -> { destroy, progres(p), instances }
   Options = réglages data-bq-verre-<nom>, relus à chaud : teinte, fond, x, y, echelle, direction,
   nappes, amplitude, irisation, epaisseur, opacite, ombre, vitesse, instant, course, suivi, qualite,
   dpr, rendu, pilote.
   Couleurs lues dans le contrat : --c-fond (fond), avec --bq-verre-teinte / -fond.
   La boucle s'arrête hors écran, onglet caché, sous pilote externe et en mouvement réduit. */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var ATTR = "data-bq-verre-irise";
  var PREF = "data-bq-verre-";
  var CLASSE = "bq-verre-irise";
  var vivants = new WeakMap();

  // Réglages chiffrés : nom -> [défaut, min, max]. Attribut data-bq-verre-<nom>, option <nom>,
  // et uniform u_<nom> quand le shader s'en sert.
  var NOMBRES = {
    x: [0, -2, 2],
    y: [0, -2, 2],
    echelle: [1, 0.05, 20],
    direction: [-14, -3600, 3600],
    nappes: [4, 1, 6],
    amplitude: [1, 0, 4],
    irisation: [1, 0, 2],
    epaisseur: [1.6, 0, 8],
    opacite: [0.4, 0, 1],
    ombre: [0.03, 0, 1],
    vitesse: [1, 0, 10],
    instant: [9, -100000, 100000],
    course: [6, -1000, 1000],
    suivi: [0, 0, 1],
    qualite: [1, 0.1, 1],
    dpr: [1.5, 0.5, 3]
  };
  // Couleurs : nom -> repli CSS. N'importe quelle couleur CSS ; « transparent » laisse voir la page.
  var COULEURS = {
    teinte: "var(--bq-verre-teinte, #ffffff)",
    fond: "var(--bq-verre-fond, var(--c-fond, #f3efe6))"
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
    "uniform float u_x,u_y,u_echelle,u_direction,u_nappes,u_amplitude,u_irisation,u_epaisseur,u_opacite,u_ombre;",
    "uniform vec4 u_teinte,u_fond;",
    "void main(){",
    "  float m=min(u_res.x,u_res.y),t=u_t;",
    "  vec2 uv=(gl_FragCoord.xy-.5*u_res)/m-vec2(u_x*u_res.x,-u_y*u_res.y)/m;",
    "  float a=radians(u_direction),ca=cos(a),sa=sin(a);",
    "  vec2 q=vec2(ca*uv.x+sa*uv.y,-sa*uv.x+ca*uv.y)/u_echelle;",
    "  float px=1.5/(m*u_echelle);",
    "  vec3 col=u_fond.rgb*u_fond.a;",
    "  float al=u_fond.a;",
    "  // Chaque nappe : une feuille de longueur finie, cintrée (ligne médiane en sinus), dont la",
    "  // largeur se pince quand elle vrille. Posées du fond vers le devant.",
    "  for(int i=0;i<6;i++){",
    "    float fi=float(i);",
    "    if(fi>=u_nappes)break;",
    "    float r1=h1(fi+1.),r2=h1(fi+7.3),r3=h1(fi+13.7),ph=r2*6.2832;",
    "    vec2 o=vec2((r3-.5)*.42,((fi+.5)/u_nappes-.5)*.46+(r1-.5)*.1);",
    "    o+=.05*vec2(sin(t*.13+ph),cos(t*.11+ph*1.3));",
    "    float an=(r2-.5)*.62+.12*sin(t*.09+ph);",
    "    float c2=cos(an),s2=sin(an);",
    "    vec2 l=q-o-u_souris*.05*(fi+1.);",
    "    l=vec2(c2*l.x+s2*l.y,-s2*l.x+c2*l.y);",
    "    float x=l.x;",
    "    float onde=u_amplitude*(.09*sin(x*(2.2+1.5*r1)+t*(.21+.1*r3)+ph)+.035*sin(x*(5.+2.*r2)-t*(.3+.1*r1)+ph*1.7));",
    "    float th=x*(1.5+1.5*r3)+t*(.17+.12*r2)+ph*2.3;",
    "    float w=(.15+.09*r1)*(.4+.6*sqrt(cos(th)*cos(th)+.06));",
    "    float lon=.4+.24*r2;",
    "    float s=(l.y-onde)/w;",
    "    float bord=min((1.-abs(s))*w,lon-abs(x));",
    "    float dedans=ss(0.,px,bord);",
    "    // Ombre portée, décalée vers le bas, sur ce qui est dessous.",
    "    float bo=min((1.-abs((l.y+.05-onde)/w))*w,lon-abs(x));",
    "    float om=u_ombre*ss(-.05,.03,bo);",
    "    col*=1.-om;",
    "    al+=(1.-al)*om;",
    "    if(dedans>0.){",
    "      // Inclinaison de la surface en travers : elle porte le fresnel, le reflet et la nacre.",
    "      float tau=s*1.25+.9*sin(th);",
    "      float cosv=inversesqrt(1.+tau*tau);",
    "      float fres=1.-cosv;",
    "      vec3 ir=mix(vec3(1.),iris(u_epaisseur*(.7+cosv)+x*.8+fi*.37+t*.04),.45);",
    "      float reflet=exp(-(tau-.75)*(tau-.75)*6.76)+.6*exp(-(tau+1.1)*(tau+1.1)*10.24);",
    "      vec3 corps=mix(u_teinte.rgb,u_teinte.rgb*ir,clamp(u_irisation*(.08+.5*fres),0.,1.));",
    "      corps=mix(corps,vec3(1.),.5*reflet);",
    "      float ac=dedans*clamp(u_opacite*(.25+1.2*fres)+.22*reflet,0.,1.);",
    "      col=mix(col,corps,ac);",
    "      al+=(1.-al)*ac;",
    "      // Tranche du verre : une frange en couche mince dont la teinte tourne avec la pente de la",
    "      // surface et le long du bord, puis un filet clair sur le chant.",
    "      vec3 arc=iris(u_epaisseur*1.3*cosv+bord*30.+x*1.7+fi*.61-t*.05);",
    "      float halo=1.-ss(.0015,.011,bord);",
    "      vec3 frange=u_teinte.rgb*mix(vec3(.9),mix(vec3(.96),arc,.42),clamp(u_irisation,0.,1.));",
    "      float ah=dedans*halo*.6;",
    "      col=mix(col,frange,ah);",
    "      al+=(1.-al)*ah;",
    "      float filet=1.-ss(.0,.002+px,bord);",
    "      float af=dedans*filet*.75;",
    "      col=mix(col,mix(vec3(1.),arc,.18*clamp(u_irisation,0.,1.)),af);",
    "      al+=(1.-al)*af;",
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

  /* Repli 2D : les mêmes nappes en feuilles translucides, avec un liseré en dégradé pastel.
     Même géométrie que le shader : garder les deux en accord. */
  function peindre2D(ctx, L, H, temps, o) {
    var m = Math.min(L, H), t = temps, i, k;
    function h1(n) { var v = Math.sin(n * 12.9898) * 43.758; return v - Math.floor(v); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, L, H);
    if (o.fond[3] > 0) { ctx.fillStyle = css(o.fond); ctx.fillRect(0, 0, L, H); }
    var verre = [o.teinte[0], o.teinte[1], o.teinte[2]], n = Math.round(o.nappes);
    for (i = 0; i < n; i++) {
      var r1 = h1(i + 1), r2 = h1(i + 7.3), r3 = h1(i + 13.7), ph = r2 * 6.2832, lon = 0.4 + 0.24 * r2;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.translate(L / 2 + o.x * L, H / 2 + o.y * H);
      ctx.rotate(-o.direction * Math.PI / 180);
      ctx.scale(m * o.echelle, -m * o.echelle);
      ctx.translate((r3 - 0.5) * 0.42 + 0.05 * Math.sin(t * 0.13 + ph), ((i + 0.5) / n - 0.5) * 0.46 + (r1 - 0.5) * 0.1 + 0.05 * Math.cos(t * 0.11 + ph * 1.3));
      ctx.rotate((r2 - 0.5) * 0.62 + 0.12 * Math.sin(t * 0.09 + ph));
      var haut = [], bas = [], pas = lon / 24;
      for (var x = -lon; x <= lon + pas / 2; x += pas) {
        var onde = o.amplitude * (0.09 * Math.sin(x * (2.2 + 1.5 * r1) + t * (0.21 + 0.1 * r3) + ph) + 0.035 * Math.sin(x * (5 + 2 * r2) - t * (0.3 + 0.1 * r1) + ph * 1.7));
        var cs = Math.cos(x * (1.5 + 1.5 * r3) + t * (0.17 + 0.12 * r2) + ph * 2.3), w = (0.15 + 0.09 * r1) * (0.4 + 0.6 * Math.sqrt(cs * cs + 0.06));
        haut.push([x, onde + w]);
        bas.push([x, onde - w]);
      }
      ctx.beginPath();
      haut.forEach(function (pt, j) { if (j) ctx.lineTo(pt[0], pt[1]); else ctx.moveTo(pt[0], pt[1]); });
      for (k = bas.length - 1; k >= 0; k--) ctx.lineTo(bas[k][0], bas[k][1]);
      ctx.closePath();
      var corps = ctx.createLinearGradient(-lon, 0, lon, 0), lisere = ctx.createLinearGradient(-lon, 0, lon, 0);
      for (k = 0; k <= 4; k++) {
        corps.addColorStop(k / 4, css(verre.concat(o.opacite * (k % 2 ? 0.7 : 0.3))));
        lisere.addColorStop(k / 4, "hsl(" + Math.round((i * 70 + k * 80 + t * 4) % 360) + " " + Math.round(55 * Math.min(1, o.irisation)) + "% 84%)");
      }
      ctx.shadowColor = "rgb(0 0 0 / " + o.ombre + ")";
      ctx.shadowBlur = 0.04 * m;
      ctx.shadowOffsetY = 0.02 * m;
      ctx.fillStyle = corps;
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.lineWidth = 0.004;
      ctx.strokeStyle = lisere;
      ctx.stroke();
    }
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
          if (window.console) console.warn("BQ.verreIrise : shader refusé, repli canvas 2D.", e);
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

  BQ.verreIrise = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
