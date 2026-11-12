/* Bouton magnétique : le bouton est attiré par le curseur dans un rayon, puis revient en ressort.
   Un seul écouteur pointermove, une boucle rAF qui s'arrête dès que tout est au repos.
   API : BQ.magnetique.init(racine?, { rayon, force, raideur, amorti }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var VIDE = { destroy: function () {} };

  function nombre(el, attr, defaut) {
    var v = parseFloat(el.getAttribute(attr));
    return isNaN(v) ? defaut : v;
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var els = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-magnetique]"));
    if (racine.matches && racine.matches("[data-bq-magnetique]")) els.unshift(racine);
    if (!els.length || !window.matchMedia || !window.PointerEvent) return VIDE;
    // Ni au tactile, ni quand l'utilisateur a demandé moins de mouvement.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return VIDE;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return VIDE;

    var raideur = options.raideur != null ? options.raideur : 180;
    var amorti = options.amorti != null ? options.amorti : 14;

    var items = els.map(function (el) {
      return {
        el: el,
        interieur: el.querySelector("[data-bq-magnetique-interieur]"),
        rayon: nombre(el, "data-bq-magnetique-rayon", options.rayon != null ? options.rayon : 90),
        force: nombre(el, "data-bq-magnetique-force", options.force != null ? options.force : 0.35),
        x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0,
        cx: 0, cy: 0, dl: 0, dh: 0, repos: true
      };
    });

    var sale = true;
    var raf = 0;
    var dernier = 0;

    // Centres au repos : on retire le décalage en cours pour ne pas mesurer le bouton déplacé.
    function mesurer() {
      items.forEach(function (it) {
        var r = it.el.getBoundingClientRect();
        it.cx = r.left + r.width / 2 - it.x;
        it.cy = r.top + r.height / 2 - it.y;
        it.dl = r.width / 2;
        it.dh = r.height / 2;
      });
      sale = false;
    }

    function poser(it) {
      var auRepos = !it.x && !it.y;
      it.el.style.transform = auRepos ? "" : "translate3d(" + it.x.toFixed(2) + "px," + it.y.toFixed(2) + "px,0)";
      if (it.interieur) {
        it.interieur.style.transform = auRepos ? "" :
          "translate3d(" + (it.x * 0.35).toFixed(2) + "px," + (it.y * 0.35).toFixed(2) + "px,0)";
      }
    }

    function boucle(t) {
      var dt = Math.max(0, Math.min((t - dernier) / 1000, 0.032));
      dernier = t;
      var bouge = false;
      items.forEach(function (it) {
        if (it.repos) return;
        it.vx += (raideur * (it.tx - it.x) - amorti * it.vx) * dt;
        it.vy += (raideur * (it.ty - it.y) - amorti * it.vy) * dt;
        it.x += it.vx * dt;
        it.y += it.vy * dt;
        var fini = Math.abs(it.tx - it.x) < 0.05 && Math.abs(it.ty - it.y) < 0.05 &&
          Math.abs(it.vx) < 0.5 && Math.abs(it.vy) < 0.5;
        if (fini) { it.x = it.tx; it.y = it.ty; it.vx = it.vy = 0; it.repos = true; }
        else bouge = true;
        poser(it);
      });
      raf = bouge ? requestAnimationFrame(boucle) : 0;
    }

    function lancer() {
      if (raf) return;
      dernier = performance.now();
      raf = requestAnimationFrame(boucle);
    }

    function viser(it, tx, ty) {
      if (it.tx === tx && it.ty === ty) return;
      it.tx = tx; it.ty = ty; it.repos = false;
      lancer();
    }

    function surMouvement(e) {
      if (e.pointerType === "touch") return;
      if (sale) mesurer();
      items.forEach(function (it) {
        var ex = e.clientX - it.cx;
        var ey = e.clientY - it.cy;
        // Distance au bord du bouton (0 quand le curseur est dessus).
        var dx = Math.max(Math.abs(ex) - it.dl, 0);
        var dy = Math.max(Math.abs(ey) - it.dh, 0);
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist >= it.rayon) { viser(it, 0, 0); return; }
        var prise = it.force * (1 - dist / it.rayon);
        viser(it, ex * prise, ey * prise);
      });
    }

    function relacher() {
      items.forEach(function (it) { viser(it, 0, 0); });
    }

    function salir() { sale = true; }

    window.addEventListener("pointermove", surMouvement, { passive: true });
    document.documentElement.addEventListener("pointerleave", relacher);
    window.addEventListener("blur", relacher);
    window.addEventListener("scroll", salir, { passive: true, capture: true });
    window.addEventListener("resize", salir);

    return {
      destroy: function () {
        window.removeEventListener("pointermove", surMouvement, { passive: true });
        document.documentElement.removeEventListener("pointerleave", relacher);
        window.removeEventListener("blur", relacher);
        window.removeEventListener("scroll", salir, { passive: true, capture: true });
        window.removeEventListener("resize", salir);
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        items.forEach(function (it) {
          it.el.style.transform = "";
          if (it.interieur) it.interieur.style.transform = "";
        });
      }
    };
  }

  BQ.magnetique = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
