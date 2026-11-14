/* Méduse au scroll : un objet détouré (une vraie <img>, PNG transparent ou SVG) descend le long
   d'une section épinglée. Il pulse comme une méduse (il s'étire pendant qu'il se resserre), ondule
   de gauche à droite, et laisse derrière lui une traîne de particules lumineuses.
   La descente suit la progression ; la pulsation et la traîne vivent dans le temps, donc l'objet
   ne se fige jamais quand le scroll s'arrête.
   API : BQ.meduse.init(racine?, { pilote, depart, arrivee, ondulation, vagues, pulsation, rythme,
         particules, inclinaison, lissage }) -> { destroy, progres(p), etat() } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var ATTR = "data-bq-meduse";
  var vivants = new WeakMap();
  var TAU = 6.2832;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function nombres(txt) { return String(txt == null ? "" : txt).trim().split(/[\s,;]+/).map(parseFloat).filter(function (n) { return !isNaN(n); }); }

  var encrier = null;
  function couleurCss(sonde, valeur) {
    sonde.style.color = "";
    sonde.style.color = valeur;
    if (!encrier) {
      var c = document.createElement("canvas");
      c.width = c.height = 1;
      encrier = c.getContext("2d", { willReadFrequently: true });
    }
    if (!encrier) return [157, 184, 255];
    encrier.clearRect(0, 0, 1, 1);
    encrier.fillStyle = "#000";
    encrier.fillStyle = getComputedStyle(sonde).color;
    encrier.fillRect(0, 0, 1, 1);
    var d = encrier.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  }

  function creer(el, o) {
    var cadre = el.querySelector(".bq-meduse__cadre") || el;
    var objet = el.querySelector(".bq-meduse__objet") || cadre.querySelector("img");
    var inerte = { el: el, destroy: function () { delete el.bqPilote; }, progres: function () {}, etat: function () { return { mode: "inerte", tourne: false, particules: 0 }; } };
    if (!objet) return inerte;
    objet.classList.add("bq-meduse__objet");

    // Mouvement réduit : l'objet posé au milieu de son cadre, sans épinglage ni traîne.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.classList.add("bq-meduse--statique");
      el.bqPilote = { progres: function () {} };
      inerte.destroy = function () { el.classList.remove("bq-meduse--statique"); delete el.bqPilote; };
      return inerte;
    }

    var externe = (o.pilote || el.getAttribute("data-bq-pilote")) === "externe" || el.hasAttribute("data-bq-scene-piece");
    function texte(nom, cle, repli) { return o[cle] != null ? String(o[cle]) : (el.getAttribute(ATTR + "-" + nom) || repli); }
    function lire(nom, cle, repli) { var v = parseFloat(texte(nom, cle, "")); return isNaN(v) ? repli : v; }
    function couple(nom, cle, repli) { var n = nombres(texte(nom, cle, "")); return n.length >= 2 ? [n[0] / 100, n[1] / 100] : repli; }

    var toile = document.createElement("canvas");
    toile.className = "bq-meduse__toile";
    toile.setAttribute("aria-hidden", "true");
    var ctx = null;
    try { ctx = toile.getContext("2d"); } catch (e) {}
    var sonde = document.createElement("i");
    sonde.hidden = true;
    el.appendChild(sonde);
    if (ctx) cadre.insertBefore(toile, cadre.firstChild);
    el.classList.add("bq-meduse--pret");
    if (externe) el.classList.add("bq-meduse--calque");

    var R = {}, grain = null;
    function relire() {
      R.depart = couple("depart", "depart", [0.5, 0.14]);
      R.arrivee = couple("arrivee", "arrivee", [0.5, 0.82]);
      R.ondulation = lire("ondulation", "ondulation", 0.06);
      R.vagues = lire("vagues", "vagues", 2);
      R.pulsation = Math.max(0, lire("pulsation", "pulsation", 0.07));
      R.rythme = Math.max(0, lire("rythme", "rythme", 0.42));
      R.particules = Math.max(0, lire("particules", "particules", 1));
      R.inclinaison = lire("inclinaison", "inclinaison", 7);
      R.lissage = clamp(lire("lissage", "lissage", 0.86));
      // La lueur des particules : un point clair au centre, la couleur autour, puis rien.
      var c = couleurCss(sonde, "var(--bq-meduse-lueur, var(--c-accent, #b5532c))");
      grain = document.createElement("canvas");
      grain.width = grain.height = 32;
      var g = grain.getContext("2d"), d = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      var clair = [Math.round(c[0] + (255 - c[0]) * 0.7), Math.round(c[1] + (255 - c[1]) * 0.7), Math.round(c[2] + (255 - c[2]) * 0.7)];
      d.addColorStop(0, "rgb(" + clair.join(" ") + " / 1)");
      d.addColorStop(0.22, "rgb(" + c.join(" ") + " / 0.7)");
      d.addColorStop(0.55, "rgb(" + c.join(" ") + " / 0.16)");
      d.addColorStop(1, "rgb(" + c.join(" ") + " / 0)");
      g.fillStyle = d;
      g.fillRect(0, 0, 32, 32);
    }

    var W = 0, H = 0, ow = 0, oh = 0, dpr = 1;
    var p = 0, sp = -1, raf = 0, dernier = 0, phase = 0, aLecran = !("IntersectionObserver" in window), io = null, ro = null, mo = null;
    var points = [], reste = 0, ax = NaN, ay = NaN;

    function mesurer() {
      W = cadre.clientWidth; H = cadre.clientHeight;
      ow = objet.offsetWidth; oh = objet.offsetHeight;
      if (ctx && W && H) {
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        toile.width = Math.round(W * dpr); toile.height = Math.round(H * dpr);
      }
    }
    function mesurerProgres() {
      var r = el.getBoundingClientRect(), vh = window.innerHeight;
      // Section plus haute que l'écran : elle est épinglée, on suit sa course. Sinon sa traversée.
      return r.height > vh * 1.05 ? clamp(-r.top / (r.height - vh)) : clamp((vh - r.top) / (vh + r.height));
    }

    function image(t) {
      raf = requestAnimationFrame(image);
      var dt = Math.min(64, dernier ? t - dernier : 16.7);
      dernier = t;
      if (!W || !ow) { mesurer(); if (!W || !ow) return; }
      if (!externe) p = mesurerProgres();
      var avant = sp;
      if (sp < 0 || externe) sp = p;
      else {
        sp += (p - sp) * (1 - Math.pow(R.lissage, dt / 16.7));
        if (Math.abs(p - sp) < 0.0002) sp = p;
      }
      var allure = avant < 0 ? 0 : Math.abs(sp - avant) / dt * 1000;

      // La pulsation bat dans le temps, et un peu plus vite quand on défile.
      phase += dt / 1000 * TAU * R.rythme * (1 + Math.min(2.5, allure * 5));
      var battement = Math.sin(phase), a = R.pulsation;
      var onde = sp * R.vagues * TAU;
      var x = (R.depart[0] + (R.arrivee[0] - R.depart[0]) * sp) * W + Math.sin(onde) * R.ondulation * W;
      var y = (R.depart[1] + (R.arrivee[1] - R.depart[1]) * sp) * H - Math.sin(phase - 1.1) * a * oh * 0.22;
      var angle = Math.cos(onde) * R.inclinaison * (R.ondulation ? 1 : 0) + Math.sin(phase * 0.5) * 1.2;
      objet.style.transform =
        "translate3d(" + (x - ow / 2).toFixed(2) + "px," + (y - oh / 2).toFixed(2) + "px,0) rotate(" + angle.toFixed(2) + "deg) scale(" +
        (1 - a * 0.7 * battement).toFixed(4) + "," + (1 + a * battement).toFixed(4) + ")";

      if (!ctx) return;
      // Traîne : les particules naissent sous la cloche, restent en arrière et remontent doucement.
      var vy = isNaN(ay) ? 0 : (y - ay) / dt * 1000, vx = isNaN(ax) ? 0 : (x - ax) / dt * 1000;
      ax = x; ay = y;
      reste += dt / 1000 * R.particules * (10 + Math.min(60, Math.abs(vy) * 0.12) + Math.max(0, -Math.cos(phase)) * 14);
      while (reste >= 1) {
        reste -= 1;
        if (points.length > 240) points.shift();
        points.push({
          x: x + (Math.random() - 0.5) * ow * 0.62,
          y: y + oh * (0.02 + Math.random() * 0.36),
          vx: (Math.random() - 0.5) * 16 - vx * 0.04,
          vy: -(6 + Math.random() * 22),
          r: 0.8 + Math.random() * Math.random() * 3.2,
          age: 0,
          vie: 1300 + Math.random() * 2200,
          ph: Math.random() * TAU
        });
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      for (var i = points.length - 1; i >= 0; i--) {
        var q = points[i];
        q.age += dt;
        if (q.age >= q.vie) { points.splice(i, 1); continue; }
        var k = q.age / q.vie;
        q.x += (q.vx + Math.sin(q.ph + q.age * 0.002) * 9) * dt / 1000;
        q.y += q.vy * dt / 1000;
        ctx.globalAlpha = Math.sin(Math.PI * Math.pow(k, 0.6)) * 0.9;
        var d = q.r * (5 + 2 * Math.sin(q.ph + q.age * 0.006));
        ctx.drawImage(grain, q.x - d, q.y - d, d * 2, d * 2);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }
    function ajuster() {
      var tourne = aLecran && !document.hidden;
      if (tourne && !raf) { dernier = 0; ax = ay = NaN; raf = requestAnimationFrame(image); }
      else if (!tourne && raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    function progres(v) { p = clamp(+v || 0); }
    function surTaille() { mesurer(); }

    relire();
    mesurer();
    objet.addEventListener("load", surTaille);
    document.addEventListener("bq:photos", surTaille);
    document.addEventListener("visibilitychange", ajuster);
    if ("ResizeObserver" in window) { ro = new ResizeObserver(surTaille); ro.observe(cadre); ro.observe(objet); }
    else window.addEventListener("resize", surTaille);
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(function (es) { aLecran = es[es.length - 1].isIntersecting; ajuster(); });
      io.observe(el);
    }
    if ("MutationObserver" in window) {
      mo = new MutationObserver(function (ms) {
        for (var i = 0; i < ms.length; i++) if (ms[i].attributeName !== "style" && ms[i].attributeName !== "class") { relire(); return; }
      });
      mo.observe(el, { attributes: true });
    }
    ajuster();

    el.bqPilote = { progres: progres };
    return {
      el: el,
      progres: progres,
      etat: function () { return { mode: externe ? "pilotee" : "seule", tourne: !!raf, particules: points.length, p: sp }; },
      destroy: function () {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        if (io) io.disconnect();
        if (ro) ro.disconnect(); else window.removeEventListener("resize", surTaille);
        if (mo) mo.disconnect();
        objet.removeEventListener("load", surTaille);
        document.removeEventListener("bq:photos", surTaille);
        document.removeEventListener("visibilitychange", ajuster);
        toile.remove();
        sonde.remove();
        objet.style.transform = "";
        el.classList.remove("bq-meduse--pret", "bq-meduse--calque");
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

  BQ.meduse = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
