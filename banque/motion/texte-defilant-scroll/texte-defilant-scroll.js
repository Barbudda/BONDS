/* Texte défilant au scroll : une grande ligne de texte qui glisse horizontalement avec la page.
   Deux composantes : une dérive liée à la position (elle avance tant qu'on scrolle) et un élan
   lié à la vitesse (elle pousse plus loin quand on scrolle vite, puis revient, amortie).
   API : BQ.defilant.init(racine?, { derive, elan, amorti }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  function nombre(attr, defaut) {
    var n = parseFloat(attr);
    return isNaN(n) ? defaut : n;
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var vide = { destroy: function () {} };
    var elements = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-defilant]"));
    if (racine.matches && racine.matches("[data-bq-defilant]")) elements.unshift(racine);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return vide;
    if (!("IntersectionObserver" in window)) return vide;

    var items = [];
    elements.forEach(function (el) {
      var piste = el.querySelector(".bq-defilant__piste");
      if (!piste || el.classList.contains("bq-defilant--actif")) return;
      var html = piste.innerHTML;
      var copies = Math.max(1, Math.round(nombre(el.getAttribute("data-bq-defilant-repete"), 3)));
      // Le texte d'origine reste seul lisible ; les copies sont décoratives.
      var bloc = document.createElement("span");
      bloc.className = "bq-defilant__bloc";
      bloc.innerHTML = html;
      piste.textContent = "";
      piste.appendChild(bloc);
      for (var c = 1; c < copies; c++) {
        var copie = bloc.cloneNode(true);
        copie.setAttribute("aria-hidden", "true");
        piste.appendChild(copie);
      }
      el.classList.add("bq-defilant--actif");
      items.push({
        el: el, piste: piste, html: html,
        sens: nombre(el.getAttribute("data-bq-defilant-sens"), -1) < 0 ? -1 : 1,
        derive: nombre(el.getAttribute("data-bq-defilant-derive"), options.derive != null ? options.derive : 0.15),
        elan: nombre(el.getAttribute("data-bq-defilant-elan"), options.elan != null ? options.elan : 70),
        amorti: Math.max(1, nombre(el.getAttribute("data-bq-defilant-amorti"), options.amorti != null ? options.amorti : 260)),
        incline: nombre(el.getAttribute("data-bq-defilant-incline"), 0),
        haut: 0, h: 0, libre: 0, large: 0, x: null, ecrit: "", visible: false
      });
    });
    if (!items.length) return vide;

    var vh = 0;
    var raf = 0;
    var attente = 0;
    var visibles = 0;
    var dernierY = window.pageYOffset;
    var dernierT = 0;
    var vitesse = 0; // px par ms, lissée
    var detruit = false;

    function cible(it, sy) {
      var centre = it.haut + it.h / 2 - sy - vh / 2;
      var pousse = vitesse * it.elan;
      var limite = it.large / 3;
      pousse = pousse > limite ? limite : pousse < -limite ? -limite : pousse;
      var x = -it.libre / 2 - it.sens * centre * it.derive + it.sens * pousse;
      // Jamais de trou : la piste couvre toujours la largeur.
      return x > 0 ? 0 : x < -it.libre ? -it.libre : x;
    }

    function dessiner(dt) {
      var sy = window.pageYOffset;
      if (dt > 0) {
        var brute = (sy - dernierY) / dt;
        vitesse += (brute - vitesse) * (1 - Math.exp(-dt / 90));
        if (Math.abs(vitesse) < 0.001) vitesse = 0;
      }
      dernierY = sy;
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (!it.visible) continue;
        var c = cible(it, sy);
        // Premier affichage ou après une mesure : on se pose directement, sans glissade.
        if (it.x === null || dt <= 0) it.x = c;
        else it.x += (c - it.x) * (1 - Math.exp(-dt / it.amorti));
        var t = "translate3d(" + it.x.toFixed(1) + "px,0,0)";
        if (it.incline) {
          var k = vitesse / 3;
          k = k > 1 ? 1 : k < -1 ? -1 : k;
          t += " skewX(" + (it.sens * k * it.incline).toFixed(2) + "deg)";
        }
        if (t !== it.ecrit) {
          it.ecrit = t;
          it.piste.style.transform = t;
        }
      }
    }

    function mesurer() {
      attente = 0;
      vh = window.innerHeight;
      var sy = window.pageYOffset;
      items.forEach(function (it) {
        var r = it.el.getBoundingClientRect();
        it.haut = r.top + sy;
        it.h = r.height;
        it.large = it.el.clientWidth;
        it.libre = Math.max(0, it.piste.offsetWidth - it.large);
        it.x = null;
      });
      dessiner(0);
    }
    function planifier() {
      if (!detruit && !attente) attente = requestAnimationFrame(mesurer);
    }

    function boucle(maintenant) {
      raf = 0;
      if (!visibles || document.hidden) return;
      var dt = dernierT ? Math.min(maintenant - dernierT, 50) : 0;
      dernierT = maintenant;
      dessiner(dt);
      raf = requestAnimationFrame(boucle);
    }
    function lancer() {
      if (raf || !visibles || document.hidden) return;
      // Reprise : on oublie le temps et la distance écoulés hors écran.
      dernierT = 0;
      dernierY = window.pageYOffset;
      vitesse = 0;
      raf = requestAnimationFrame(boucle);
    }

    var io = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        for (var i = 0; i < items.length; i++) {
          if (items[i].el !== e.target) continue;
          items[i].visible = e.isIntersecting;
          if (e.isIntersecting) items[i].x = null;
        }
      });
      visibles = items.filter(function (it) { return it.visible; }).length;
      lancer();
    }, { rootMargin: "10% 0px 10% 0px" });
    items.forEach(function (it) { io.observe(it.el); });

    var ro = "ResizeObserver" in window ? new ResizeObserver(planifier) : null;
    if (ro) ro.observe(document.body);
    window.addEventListener("resize", planifier);
    window.addEventListener("load", planifier);
    document.addEventListener("visibilitychange", lancer);
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) document.fonts.ready.then(planifier);
    mesurer();

    return {
      destroy: function () {
        cancelAnimationFrame(raf);
        cancelAnimationFrame(attente);
        visibles = 0;
        detruit = true;
        io.disconnect();
        if (ro) ro.disconnect();
        window.removeEventListener("resize", planifier);
        window.removeEventListener("load", planifier);
        document.removeEventListener("visibilitychange", lancer);
        items.forEach(function (it) {
          it.el.classList.remove("bq-defilant--actif");
          it.piste.style.transform = "";
          it.piste.innerHTML = it.html;
        });
      }
    };
  }

  BQ.defilant = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
