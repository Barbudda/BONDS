/* Orbe de verre : une bille de verre posée sur une image. Elle réfracte et grossit ce qu'il y a
   derrière, avec un reflet, un liseré clair et un léger chromatisme. Elle suit doucement le
   pointeur, ou se déplace d'un point à un autre avec progres(p).
   Rendu WebGL : seul le carré de la bille est dessiné (un petit canvas déplacé par transform),
   l'image de fond reste une vraie <img> nette.
   Repli (pas de WebGL, ou image illisible : autre origine sans CORS, page ouverte en file://) :
   un cercle en CSS, avec backdrop-filter, dégradés, et une copie grossie de l'image dedans.
   API : BQ.orbe.init(racine?, { pilote, rayon, grossi, indice, chroma, reflet, ombre, suivi,
         position, depart, arrivee, flottement, rendu, mode, image, dpr })
         -> { destroy, progres(p), etat() } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var ATTR = "data-bq-orbe";
  var vivants = new WeakMap();

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function nombres(txt) { return String(txt == null ? "" : txt).trim().split(/[\s,;]+/).map(parseFloat).filter(function (n) { return !isNaN(n); }); }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  var VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  /* pc : position dans la bille, en pixels CSS depuis son centre (y vers le bas).
     La réfraction déplace le point lu dans l'image vers le centre : au milieu l'image est
     grossie, au bord le déplacement retombe à zéro, donc aucune couture avec le fond.
     Trois indices légèrement différents pour le rouge, le vert et le bleu : le chromatisme. */
  var FRAG = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    "precision highp float;",
    "#else",
    "precision mediump float;",
    "#endif",
    "uniform sampler2D u_tex;",
    "uniform vec2 u_res,u_centre,u_lum;",
    "uniform vec4 u_couvre;",
    "uniform float u_rayon,u_dpr,u_indice,u_force,u_chroma,u_reflet,u_ombre;",
    "vec2 lire(vec3 n,float z,vec2 pc,float ior){",
    "  vec3 rf=refract(vec3(0.,0.,-1.),n,1./ior);",
    "  vec2 pos=u_centre+pc+rf.xy*z*u_rayon*u_force;",
    "  return clamp((pos-u_couvre.xy)/u_couvre.zw,0.,1.);",
    "}",
    "void main(){",
    "  vec2 pc=(gl_FragCoord.xy-.5*u_res)/u_dpr;",
    "  pc.y=-pc.y;",
    "  float r=length(pc)/u_rayon;",
    "  vec2 po=(pc-vec2(u_lum.x*-.12,.14)*u_rayon)/u_rayon;",
    "  float ombre=(1.-smoothstep(.72,1.24,length(po*vec2(1.,1.08))))*.34*u_ombre;",
    "  float bord=1.5/(u_rayon*u_dpr);",
    "  float a=1.-smoothstep(1.-bord,1.+bord,r);",
    "  vec3 col=vec3(0.);",
    "  if(r<1.+bord){",
    "    float rr=min(r,.9995);",
    "    float z=sqrt(1.-rr*rr);",
    "    vec3 n=vec3(pc/u_rayon/max(r,.0001)*rr,z);",
    "    col.r=texture2D(u_tex,lire(n,z,pc,u_indice-u_chroma)).r;",
    "    col.g=texture2D(u_tex,lire(n,z,pc,u_indice)).g;",
    "    col.b=texture2D(u_tex,lire(n,z,pc,u_indice+u_chroma)).b;",
    "    float fres=pow(1.-z,3.);",
    "    col*=1.-.42*pow(rr,7.);",
    "    col+=fres*.3;",
    "    vec3 L=normalize(vec3(u_lum,.8));",
    "    vec3 H=normalize(L+vec3(0.,0.,1.));",
    "    float s=max(dot(n,H),0.);",
    "    col+=(pow(s,260.)*.95+pow(s,40.)*.16+pow(s,7.)*.06)*u_reflet;",
    "    float bas=max(dot(n,normalize(vec3(-L.xy,.35))),0.);",
    "    col+=col*pow(bas,5.)*.5*u_reflet;",
    "  }",
    "  gl_FragColor=vec4(col*a,a+ombre*(1.-a));",
    "}"
  ].join("\n");

  function creer(el, o) {
    var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    var reduit = mq.matches;
    var externe = (o.pilote || el.getAttribute("data-bq-pilote")) === "externe" || el.hasAttribute("data-bq-scene-piece");
    var tactile = window.matchMedia("(hover: none), (pointer: coarse)").matches;

    function lire(nom, cle, repli) {
      var v = parseFloat(o[cle] != null ? o[cle] : el.getAttribute(ATTR + "-" + nom));
      return isNaN(v) ? repli : v;
    }
    function texte(nom, cle, repli) { return o[cle] != null ? String(o[cle]) : (el.getAttribute(ATTR + "-" + nom) || repli); }
    function couple(nom, cle, repli) {
      var n = nombres(texte(nom, cle, ""));
      return n.length >= 2 ? [n[0] / 100, n[1] / 100] : repli;
    }

    // L'image de fond : l'enfant <img>, ou une image créée depuis data-bq-orbe-image.
    var img = el.querySelector("img:not(.bq-orbe__loupe)"), creee = false;
    var chemin = o.image || el.getAttribute(ATTR + "-image");
    if (!img && chemin) {
      img = document.createElement("img");
      img.className = "bq-orbe__fond";
      img.alt = "";
      img.decoding = "async";
      img.src = chemin;
      el.insertBefore(img, el.firstChild);
      creee = true;
    }

    var R = {};
    function relire() {
      R.rayon = Math.max(0.02, lire("rayon", "rayon", 0.24));
      R.grossi = Math.max(1, lire("grossi", "grossi", 1.7));
      R.indice = Math.max(1.05, lire("indice", "indice", 1.5));
      R.chroma = Math.max(0, lire("chroma", "chroma", 0.03));
      R.reflet = Math.max(0, lire("reflet", "reflet", 1));
      R.ombre = Math.max(0, lire("ombre", "ombre", 1));
      R.suivi = clamp(lire("suivi", "suivi", 0.08));
      R.flottement = reduit ? 0 : Math.max(0, lire("flottement", "flottement", 1));
      R.dpr = Math.max(0.5, lire("dpr", "dpr", 2));
      R.position = couple("position", "position", [0.5, 0.5]);
      R.depart = couple("depart", "depart", [0.22, 0.3]);
      R.arrivee = couple("arrivee", "arrivee", [0.76, 0.66]);
      var m = texte("mode", "mode", "auto");
      // Seule et à la souris : le pointeur. Pilotée, ou au tactile : le trajet départ-arrivée.
      // En mouvement réduit : immobile, à sa position de repos.
      R.trajet = !reduit && (m === "trajet" || (m !== "pointeur" && (externe || tactile)));
    }
    relire();

    var voulu = texte("rendu", "rendu", "auto");
    var toile = null, gl = null, u = {}, tex = null, texPrete = false, perdu = false;
    var bille = null, loupe = null;
    var W = 0, H = 0, rayon = 0, dpr = 1, cote = 0;
    var cx = -1, cy = -1, vx = 0, vy = 0, px = 0, py = 0, dedans = false, p = 0;
    var raf = 0, dernier = 0, temps = 0, aLecran = !("IntersectionObserver" in window), io = null, ro = null, mo = null;
    var dessineX = NaN, dessineY = NaN, aRedessiner = true;
    var couvre = [0, 0, 1, 1], point = [0.5, 0.5];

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
      ["tex", "res", "centre", "lum", "couvre", "rayon", "dpr", "indice", "force", "chroma", "reflet", "ombre"].forEach(function (n) {
        u[n] = gl.getUniformLocation(prog, "u_" + n);
      });
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.uniform1i(u.tex, 0);
    }

    function monterGL() {
      if (voulu === "css" || !img) return false;
      toile = document.createElement("canvas");
      toile.className = "bq-orbe__toile";
      toile.setAttribute("aria-hidden", "true");
      try {
        gl = toile.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
      } catch (e) { gl = null; }
      if (gl) {
        try { compiler(); } catch (e) {
          if (window.console) console.warn("BQ.orbe : shader refusé, repli CSS.", e);
          gl = null;
        }
      }
      if (!gl) { toile = null; return false; }
      toile.addEventListener("webglcontextlost", surPerte);
      toile.addEventListener("webglcontextrestored", surRetour);
      el.appendChild(toile);
      return true;
    }
    function demonterGL() {
      if (!toile) return;
      toile.removeEventListener("webglcontextlost", surPerte);
      toile.removeEventListener("webglcontextrestored", surRetour);
      if (gl) { var perte = gl.getExtension("WEBGL_lose_context"); if (perte) perte.loseContext(); }
      toile.remove();
      toile = null; gl = null; texPrete = false;
    }

    // L'image passe par un canvas réduit (2048 px au plus) avant de devenir une texture.
    function chargerTexture() {
      texPrete = false;
      if (!gl || !img || !img.complete || !img.naturalWidth) return;
      try {
        var iw = img.naturalWidth, ih = img.naturalHeight, k = Math.min(1, 2048 / Math.max(iw, ih));
        var c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(iw * k)); c.height = Math.max(1, Math.round(ih * k));
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
        texPrete = true;
      } catch (e) {
        // Image illisible pour WebGL (autre origine sans CORS, file://) : la bille CSS prend le relais.
        demonterGL();
        monterRepli();
      }
    }

    function monterRepli() {
      if (bille) return;
      bille = document.createElement("div");
      bille.className = "bq-orbe__bille";
      bille.setAttribute("aria-hidden", "true");
      if (img) {
        loupe = img.cloneNode(false);
        loupe.className = "bq-orbe__loupe";
        loupe.alt = "";
        loupe.removeAttribute("id");
        loupe.removeAttribute("data-demo-photo");
        loupe.removeAttribute("data-gabarit-media");
        loupe.removeAttribute("loading");
        bille.appendChild(loupe);
      }
      el.appendChild(bille);
      el.classList.add("bq-orbe--repli");
    }
    function synchroniserLoupe() {
      if (!loupe || !img) return;
      var src = img.currentSrc || img.getAttribute("src");
      if (src && loupe.getAttribute("src") !== src) { loupe.removeAttribute("srcset"); loupe.src = src; }
    }

    function mesurer() {
      W = el.clientWidth; H = el.clientHeight;
      rayon = Math.max(12, R.rayon * Math.min(W, H));
      dpr = Math.min(window.devicePixelRatio || 1, R.dpr);
      cote = Math.ceil(rayon * 2.7);
      var n = nombres((img && img.getAttribute("data-bq-point")) || el.getAttribute("data-bq-point"));
      point = n.length >= 2 ? [clamp(n[0] / 100), clamp(n[1] / 100)] : [0.5, 0.5];
      if (n.length >= 2) el.style.setProperty("--bq-photo-point", n[0] + "% " + n[1] + "%");
      if (img && img.naturalWidth) {
        // Même recadrage que object-fit: cover : où l'image tombe dans le cadre, en px CSS.
        var s = Math.max(W / img.naturalWidth, H / img.naturalHeight), dw = img.naturalWidth * s, dh = img.naturalHeight * s;
        couvre = [(W - dw) * point[0], (H - dh) * point[1], dw, dh];
      }
      el.style.setProperty("--bq-orbe-cote", cote + "px");
      el.style.setProperty("--bq-orbe-diametre", (rayon * 2).toFixed(1) + "px");
      if (toile) {
        var t = Math.max(2, Math.round(cote * dpr));
        if (toile.width !== t) { toile.width = t; toile.height = t; }
      }
      if (loupe) { loupe.style.width = W + "px"; loupe.style.height = H + "px"; }
      aRedessiner = true;
    }

    function cibleVoulue() {
      if (R.trajet) {
        var k = ease(p), a = R.depart, b = R.arrivee;
        // Un trajet légèrement courbe plutôt qu'une ligne droite.
        var arc = Math.sin(k * Math.PI) * 0.06;
        return [(a[0] + (b[0] - a[0]) * k + arc * (b[1] - a[1])) * W, (a[1] + (b[1] - a[1]) * k - arc * (b[0] - a[0])) * H];
      }
      if (dedans) return [px, py];
      return [R.position[0] * W, R.position[1] * H];
    }

    function placer(x, y) {
      if (x === dessineX && y === dessineY && !aRedessiner) return;
      dessineX = x; dessineY = y; aRedessiner = false;
      if (gl && !perdu) {
        // Le canvas est calé sur un pixel entier ; le reste du décalage passe dans le shader.
        var ox = Math.round((x - cote / 2) * dpr) / dpr, oy = Math.round((y - cote / 2) * dpr) / dpr;
        toile.style.transform = "translate3d(" + ox + "px," + oy + "px,0)";
        if (!texPrete) { toile.style.opacity = "0"; return; }
        toile.style.opacity = "1";
        var lx = -0.42 + (x / W - 0.5) * -0.3, ly = -0.55 + (y / H - 0.5) * -0.2;
        gl.viewport(0, 0, toile.width, toile.height);
        gl.uniform2f(u.res, toile.width, toile.height);
        gl.uniform2f(u.centre, ox + cote / 2, oy + cote / 2);
        gl.uniform2f(u.lum, lx, ly);
        gl.uniform4f(u.couvre, couvre[0], couvre[1], couvre[2], couvre[3]);
        gl.uniform1f(u.rayon, rayon);
        gl.uniform1f(u.dpr, toile.width / cote);
        gl.uniform1f(u.indice, R.indice);
        // Au centre, l'image est grossie de « grossi » : force = (1 - 1/grossi) / (1 - 1/indice).
        gl.uniform1f(u.force, (1 - 1 / R.grossi) / (1 - 1 / R.indice));
        gl.uniform1f(u.chroma, R.chroma);
        gl.uniform1f(u.reflet, R.reflet);
        gl.uniform1f(u.ombre, R.ombre);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      } else if (bille) {
        var bx = x - rayon, by = y - rayon;
        bille.style.transform = "translate3d(" + bx.toFixed(2) + "px," + by.toFixed(2) + "px,0)";
        if (loupe) {
          loupe.style.transformOrigin = x.toFixed(2) + "px " + y.toFixed(2) + "px";
          loupe.style.transform = "translate3d(" + (-bx).toFixed(2) + "px," + (-by).toFixed(2) + "px,0) scale(" + R.grossi + ")";
        }
      }
    }

    function image(t) {
      raf = requestAnimationFrame(image);
      var dt = Math.min(64, dernier ? t - dernier : 16.7);
      dernier = t;
      temps += dt;
      var c = cibleVoulue();
      if (cx < 0) { cx = c[0]; cy = c[1]; }
      else {
        var f = R.trajet && externe ? 1 : 1 - Math.pow(1 - R.suivi, dt / 16.7);
        cx += (c[0] - cx) * f; cy += (c[1] - cy) * f;
        if (Math.abs(c[0] - cx) < 0.05) cx = c[0];
        if (Math.abs(c[1] - cy) < 0.05) cy = c[1];
      }
      // Un flottement lent, quelques pixels : la bille n'est jamais tout à fait posée.
      var fl = R.flottement * rayon * 0.035;
      placer(cx + Math.sin(temps * 0.0011) * fl, cy + Math.cos(temps * 0.0008) * fl * 1.4);
    }
    function ajuster() {
      var tourne = aLecran && !document.hidden && !reduit;
      if (tourne && !raf) { dernier = 0; raf = requestAnimationFrame(image); }
      else if (!tourne && raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    function fixe() {
      var c = cibleVoulue();
      cx = c[0]; cy = c[1];
      aRedessiner = true;
      placer(cx, cy);
    }

    // Seule, au tactile : la bille suit la traversée de l'écran par la pièce.
    function surScroll() {
      if (externe || !R.trajet) return;
      var r = el.getBoundingClientRect(), vh = window.innerHeight;
      p = clamp((vh - r.top) / (vh + r.height));
      if (reduit) fixe();
    }
    function surPointeur(e) {
      if (e.pointerType === "touch") return;
      var r = el.getBoundingClientRect();
      px = e.clientX - r.left; py = e.clientY - r.top;
      dedans = true;
    }
    function surSortie() { dedans = false; }
    function surTaille() { mesurer(); if (reduit || !raf) fixe(); }
    function surImage() {
      mesurer();
      synchroniserLoupe();
      if (gl) chargerTexture();
      // Nouvelle image (« Mes photos », src posé plus tard) : WebGL retente sa chance.
      else if (bille && voulu !== "css") retenterGL();
      aRedessiner = true;
      if (reduit || !raf) fixe();
    }
    function retenterGL() {
      if (!monterGL()) return;
      chargerTexture();
      if (gl && texPrete && bille) { bille.remove(); bille = null; loupe = null; el.classList.remove("bq-orbe--repli"); }
      mesurer();
    }
    function surPhotos() { setTimeout(surImage, 0); }
    function surPerte(e) { e.preventDefault(); perdu = true; }
    function surRetour() { try { compiler(); perdu = false; chargerTexture(); aRedessiner = true; } catch (e) {} }

    if (!monterGL()) monterRepli();
    el.classList.add("bq-orbe--pret");
    mesurer();
    if (gl) chargerTexture();
    synchroniserLoupe();
    mesurer();

    if (img) { img.addEventListener("load", surImage); }
    document.addEventListener("bq:photos", surPhotos);
    document.addEventListener("visibilitychange", ajuster);
    window.addEventListener("scroll", surScroll, { passive: true });
    if (!tactile && !reduit) {
      el.addEventListener("pointermove", surPointeur, { passive: true });
      el.addEventListener("pointerleave", surSortie, { passive: true });
    }
    if ("ResizeObserver" in window) { ro = new ResizeObserver(surTaille); ro.observe(el); }
    else window.addEventListener("resize", surTaille);
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(function (es) { aLecran = es[es.length - 1].isIntersecting; ajuster(); });
      io.observe(el);
    }
    if ("MutationObserver" in window) {
      mo = new MutationObserver(function (ms) {
        for (var i = 0; i < ms.length; i++) if (ms[i].attributeName !== "style" && ms[i].attributeName !== "class") { relire(); mesurer(); if (reduit || !raf) fixe(); return; }
      });
      mo.observe(el, { attributes: true });
    }
    surScroll();
    fixe();
    ajuster();

    function progres(v) {
      if (reduit) return;
      p = clamp(+v || 0);
      if (!raf) fixe();
    }
    el.bqPilote = { progres: progres };

    return {
      el: el,
      progres: progres,
      etat: function () { return { rendu: gl ? "webgl" : "css", tourne: !!raf, texture: texPrete, x: cx, y: cy, rayon: rayon }; },
      destroy: function () {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        if (io) io.disconnect();
        if (ro) ro.disconnect(); else window.removeEventListener("resize", surTaille);
        if (mo) mo.disconnect();
        if (img) img.removeEventListener("load", surImage);
        document.removeEventListener("bq:photos", surPhotos);
        document.removeEventListener("visibilitychange", ajuster);
        window.removeEventListener("scroll", surScroll);
        el.removeEventListener("pointermove", surPointeur);
        el.removeEventListener("pointerleave", surSortie);
        demonterGL();
        if (bille) bille.remove();
        if (creee && img) img.remove();
        el.style.removeProperty("--bq-orbe-cote");
        el.style.removeProperty("--bq-orbe-diametre");
        el.classList.remove("bq-orbe--pret", "bq-orbe--repli");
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
      etat: function () { return instances[0] ? instances[0].etat() : null; },
      destroy: function () { instances.forEach(function (i) { i.destroy(); }); instances = []; }
    };
  }

  BQ.orbe = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
