/* Traînée d'images : au survol d'une zone, une image apparaît tous les N pixels parcourus puis
   s'efface. Les éléments sont créés une fois (pool) et recyclés ; chaque apparition est une
   animation Web Animations (transform + opacity), il n'y a donc aucune boucle rAF.
   API : BQ.traine.init(racine?, { seuil, duree, pool, rotation, derive }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var VIDE = { destroy: function () {} };

  function nombre(el, attr, repli) {
    var v = parseFloat(el.getAttribute(attr));
    return isNaN(v) ? repli : v;
  }
  function choisir(a, b) { return a != null ? a : b; }

  function monter(zone, options) {
    var source = zone.querySelector("[data-bq-traine-images]");
    if (!source || !source.children.length) return null;

    var seuil = nombre(zone, "data-bq-traine-seuil", choisir(options.seuil, 90));
    var duree = nombre(zone, "data-bq-traine-duree", choisir(options.duree, 900));
    var taille = Math.round(nombre(zone, "data-bq-traine-pool", choisir(options.pool, 8)));
    var rotation = nombre(zone, "data-bq-traine-rotation", choisir(options.rotation, 8));
    var derive = nombre(zone, "data-bq-traine-derive", choisir(options.derive, 28));
    var n = source.children.length;
    taille = Math.max(taille, n);

    var couche = document.createElement("div");
    couche.className = "bq-traine__couche";
    couche.setAttribute("aria-hidden", "true");
    var pool = [];
    for (var i = 0; i < taille; i++) {
      var boite = document.createElement("div");
      boite.className = "bq-traine__image";
      boite.appendChild(source.children[i % n].cloneNode(true));
      couche.appendChild(boite);
      pool.push({ el: boite, anim: null });
    }
    zone.appendChild(couche);
    zone.classList.add("bq-traine--pret");

    var lx = null, ly = null;
    var index = 0;
    var z = 0;

    function apparaitre(e) {
      var r = zone.getBoundingClientRect();
      var x = e.clientX - r.left;
      var y = e.clientY - r.top;
      var dx = e.clientX - lx;
      var dy = e.clientY - ly;
      var d = Math.sqrt(dx * dx + dy * dy) || 1;
      // L'image continue un peu dans le sens du geste avant de s'effacer.
      var gx = (dx / d) * derive;
      var gy = (dy / d) * derive;
      var rot = ((Math.random() * 2 - 1) * rotation).toFixed(2);

      var it = pool[index % pool.length];
      index++;
      if (it.anim) it.anim.cancel();
      it.el.style.zIndex = ++z;

      function pose(px, py, echelle) {
        return "translate3d(" + px.toFixed(1) + "px," + py.toFixed(1) + "px,0) translate(-50%,-50%) scale(" +
          echelle + ") rotate(" + rot + "deg)";
      }
      it.anim = it.el.animate([
        { opacity: 0, transform: pose(x, y, 0.72), easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
        { opacity: 1, transform: pose(x, y, 1), offset: 0.22, easing: "linear" },
        { opacity: 1, transform: pose(x + gx * 0.5, y + gy * 0.5, 1), offset: 0.62, easing: "cubic-bezier(0.7, 0, 0.84, 0)" },
        { opacity: 0, transform: pose(x + gx, y + gy, 0.94) }
      ], { duration: duree });
    }

    function surMouvement(e) {
      if (e.pointerType === "touch") return;
      if (lx === null) { lx = e.clientX; ly = e.clientY; return; }
      var dx = e.clientX - lx;
      var dy = e.clientY - ly;
      if (dx * dx + dy * dy < seuil * seuil) return;
      apparaitre(e);
      lx = e.clientX;
      ly = e.clientY;
    }
    function surSortie() { lx = ly = null; }

    zone.addEventListener("pointermove", surMouvement, { passive: true });
    zone.addEventListener("pointerleave", surSortie);

    return function demonter() {
      zone.removeEventListener("pointermove", surMouvement, { passive: true });
      zone.removeEventListener("pointerleave", surSortie);
      pool.forEach(function (it) { if (it.anim) it.anim.cancel(); });
      if (couche.parentNode) couche.parentNode.removeChild(couche);
      zone.classList.remove("bq-traine--pret");
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var zones = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-traine]"));
    if (racine.matches && racine.matches("[data-bq-traine]")) zones.unshift(racine);
    if (!zones.length || !window.matchMedia || !window.PointerEvent || !Element.prototype.animate) return VIDE;
    // Mouvement réduit ou tactile : on laisse la bande statique des images sources.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return VIDE;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return VIDE;

    var demontages = zones.map(function (z) { return monter(z, options); }).filter(Boolean);
    return {
      destroy: function () {
        demontages.forEach(function (d) { d(); });
        demontages = [];
      }
    };
  }

  BQ.traine = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
