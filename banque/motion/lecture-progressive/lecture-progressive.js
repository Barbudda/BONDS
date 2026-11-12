/* Lecture progressive : le texte s'allume caractère par caractère (ou mot par mot) selon le
   scroll du paragraphe. Chaque caractère est posé deux fois : un fantôme pâle qui réserve la
   place, et un caractère vif par-dessus dont seule l'opacité change. Rien ne bouge.
   API : BQ.lecture.init(racine?, { par, debut, fin, pilote }) -> { destroy, progres(p) } */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function nombre(v, repli) { v = parseFloat(v); return isNaN(v) ? repli : v; }

  function creer(el, o) {
    var externe = (o.pilote || el.getAttribute("data-bq-pilote")) === "externe" || el.hasAttribute("data-bq-scene-piece");
    var parMot = (o.par || el.getAttribute("data-bq-lecture")) === "mot";
    var debut = nombre(o.debut != null ? o.debut : el.getAttribute("data-bq-lecture-debut"), 0.8);
    var fin = nombre(o.fin != null ? o.fin : el.getAttribute("data-bq-lecture-fin"), 0.2);
    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var inerte = { el: el, destroy: function () { delete el.bqPilote; }, progres: function () {} };

    // Mouvement réduit : texte entièrement allumé, pas de découpe.
    if (reduit) { el.bqPilote = { progres: function () {} }; return inerte; }
    if (el.querySelector(".bq-lecture__vue")) return inerte;

    var origine = el.innerHTML;
    var texte = el.textContent.replace(/\s+/g, " ").trim();
    var vue = document.createElement("span");
    vue.className = "bq-lecture__vue";
    vue.setAttribute("aria-hidden", "true");
    while (el.firstChild) vue.appendChild(el.firstChild);

    var vifs = [];
    function unite(txt) {
      var u = document.createElement("span");
      u.className = "bq-lecture__car";
      var fantome = document.createElement("span");
      fantome.className = "bq-lecture__fantome";
      fantome.textContent = txt;
      var vif = document.createElement("span");
      vif.className = "bq-lecture__vif";
      vif.textContent = txt;
      u.appendChild(fantome);
      u.appendChild(vif);
      vifs.push(vif);
      return u;
    }
    (function decouper(noeud) {
      Array.prototype.slice.call(noeud.childNodes).forEach(function (n) {
        if (n.nodeType === 1) { decouper(n); return; }
        if (n.nodeType !== 3) return;
        var frag = document.createDocumentFragment();
        n.nodeValue.split(/(\s+)/).forEach(function (bout) {
          if (!bout) return;
          if (/^\s+$/.test(bout)) { frag.appendChild(document.createTextNode(" ")); return; }
          if (parMot) { frag.appendChild(unite(bout)); return; }
          // Un mot reste insécable : ses caractères vivent dans une boîte en ligne.
          var mot = document.createElement("span");
          mot.className = "bq-lecture__mot";
          Array.from(bout).forEach(function (c) { mot.appendChild(unite(c)); });
          frag.appendChild(mot);
        });
        n.parentNode.replaceChild(frag, n);
      });
    })(vue);
    Array.prototype.forEach.call(vue.querySelectorAll("a, button"), function (a) { a.setAttribute("tabindex", "-1"); });

    var lu = document.createElement("span");
    lu.className = "bq-lecture__lu";
    lu.textContent = texte;
    el.appendChild(lu);
    el.appendChild(vue);
    el.classList.add("bq-lecture--pret");

    var n = vifs.length, etat = new Float32Array(n), courant = -1;

    // L'unité i s'allume sur la plage [i/n, (i+1)/n] : seules celles situées entre l'ancienne
    // et la nouvelle position sont réécrites.
    function rendre(p) {
      p = clamp(+p || 0);
      if (p === courant) return;
      var premier = courant < 0;
      var x = p * n, x0 = (premier ? 0 : courant) * n;
      var a = premier ? 0 : Math.max(0, Math.floor(Math.min(x, x0)) - 1);
      var b = premier ? n - 1 : Math.min(n - 1, Math.ceil(Math.max(x, x0)));
      for (var i = a; i <= b; i++) {
        var k = clamp(x - i);
        if (premier || etat[i] !== k) { etat[i] = k; vifs[i].style.opacity = k.toFixed(3); }
      }
      courant = p;
    }

    var raf = 0, io = null, aLecran = false;
    function image() {
      raf = requestAnimationFrame(image);
      var r = el.getBoundingClientRect(), vh = window.innerHeight;
      // 0 quand le haut du texte est à « debut » de l'écran, 1 quand son bas est à « fin ».
      var course = r.height + (debut - fin) * vh;
      rendre(course > 0 ? (debut * vh - r.top) / course : 1);
    }
    function ajuster() {
      var tourne = aLecran && !document.hidden;
      if (tourne && !raf) raf = requestAnimationFrame(image);
      else if (!tourne && raf) { cancelAnimationFrame(raf); raf = 0; }
    }

    rendre(0);
    if (!externe) {
      document.addEventListener("visibilitychange", ajuster);
      if ("IntersectionObserver" in window) {
        io = new IntersectionObserver(function (es) { aLecran = es[es.length - 1].isIntersecting; ajuster(); });
        io.observe(el);
      } else { aLecran = true; ajuster(); }
    }

    el.bqPilote = { progres: rendre };
    return {
      el: el,
      progres: rendre,
      destroy: function () {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        if (io) io.disconnect();
        document.removeEventListener("visibilitychange", ajuster);
        el.innerHTML = origine;
        el.classList.remove("bq-lecture--pret");
        delete el.bqPilote;
      }
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var els = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-lecture]"));
    if (racine.nodeType === 1 && racine.matches("[data-bq-lecture]")) els.unshift(racine);
    var instances = els.map(function (el) { return creer(el, options); });
    return {
      instances: instances,
      progres: function (p) { instances.forEach(function (i) { i.progres(p); }); },
      destroy: function () { instances.forEach(function (i) { i.destroy(); }); instances = []; }
    };
  }

  BQ.lecture = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
