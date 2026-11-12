/* Traînée d'images : au survol d'une zone, une photo apparaît tous les N pixels parcourus puis
   s'efface. Les éléments sont créés une fois (pool) et recyclés ; chaque apparition est une
   animation Web Animations (transform + opacity), il n'y a donc aucune boucle rAF.
   Photos : les sources sont les enfants de [data-bq-traine-images] (une liste visible en repli,
   ou un <template>). Le pool est monté quand la zone approche de l'écran ; chaque copie est
   chargée à la taille de la vignette (sizes) et décodée avant de pouvoir apparaître : jamais de
   cadre vide sous le curseur. Une photo qui échoue est simplement sautée.
   API : BQ.traine.init(racine?, { seuil, duree, pool, rotation, derive }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var VIDE = { destroy: function () {} };

  function nombre(el, attr, repli) {
    var v = parseFloat(el.getAttribute(attr));
    return isNaN(v) ? repli : v;
  }
  function choisir(a, b) { return a != null ? a : b; }
  function imageDe(el) { return el.tagName === "IMG" ? el : el.querySelector("img"); }
  function sourceDe(zone) { return zone.querySelector("[data-bq-traine-images]"); }
  function modelesDe(source) { return source ? (source.content ? source.content.children : source.children) : []; }

  /* Bande statique (tous les modes) : point d'intérêt et échec propre. */
  function habiller(zone) {
    var source = sourceDe(zone);
    if (!source || source.content) return function () {};
    var imgs = Array.prototype.slice.call(source.querySelectorAll("img"));
    function ok(e) { e.target.classList.remove("bq-traine--echec"); }
    function ko(e) { e.target.classList.add("bq-traine--echec"); }
    imgs.forEach(function (img) {
      var point = img.getAttribute("data-bq-point");
      if (point) img.style.objectPosition = point;
      img.addEventListener("load", ok);
      img.addEventListener("error", ko);
      if (img.complete && !img.naturalWidth && img.getAttribute("src")) img.classList.add("bq-traine--echec");
    });
    return function () {
      imgs.forEach(function (img) {
        img.removeEventListener("load", ok);
        img.removeEventListener("error", ko);
        img.classList.remove("bq-traine--echec");
      });
    };
  }

  function monter(zone, options) {
    var source = sourceDe(zone);
    var modeles = modelesDe(source);
    var n = modeles.length;
    if (!n) return null;
    var gabarit = !!source.content;

    var seuil = nombre(zone, "data-bq-traine-seuil", choisir(options.seuil, 90));
    var duree = nombre(zone, "data-bq-traine-duree", choisir(options.duree, 900));
    var taille = Math.round(nombre(zone, "data-bq-traine-pool", choisir(options.pool, 8)));
    var rotation = nombre(zone, "data-bq-traine-rotation", choisir(options.rotation, 8));
    var derive = nombre(zone, "data-bq-traine-derive", choisir(options.derive, 28));
    taille = Math.max(taille, n);

    var couche = null;
    var pool = [];
    var monte = false;
    zone.classList.add("bq-traine--pret");

    /* Une copie n'est « prête » qu'une fois sa photo chargée et décodée. */
    function attendre(it) {
      var img = it.img;
      if (!img) { it.pret = true; return; }
      it.pret = false;
      var jeton = ++it.jeton;
      function ok() { if (jeton === it.jeton) it.pret = true; }
      function ko() { if (jeton === it.jeton && img.complete && img.naturalWidth) it.pret = true; }
      if (img.decode) img.decode().then(ok, ko);
      else if (img.complete && img.naturalWidth) ok();
      else img.addEventListener("load", ok, { once: true });
    }

    /* Montage du pool : appelé quand la zone approche de l'écran (ou au premier mouvement). */
    function preparer() {
      if (monte) return;
      monte = true;
      couche = document.createElement("div");
      couche.className = "bq-traine__couche";
      couche.setAttribute("aria-hidden", "true");
      var temoin = document.createElement("div");
      temoin.className = "bq-traine__image";
      couche.appendChild(temoin);
      zone.appendChild(couche);
      // Largeur réelle d'une vignette : le navigateur choisit le bon fichier du srcset.
      var largeur = Math.ceil(temoin.offsetWidth) || 180;
      couche.removeChild(temoin);

      for (var i = 0; i < taille; i++) {
        var modele = modeles[i % n];
        var boite = document.createElement("div");
        boite.className = "bq-traine__image";
        var copie = modele.cloneNode(true);
        var img = imageDe(copie);
        if (img) {
          img.loading = "eager";
          img.decoding = "async";
          img.alt = "";
          img.classList.remove("bq-traine--echec");
          var point = img.getAttribute("data-bq-point");
          if (point) img.style.objectPosition = point;
          if (img.hasAttribute("srcset")) img.sizes = largeur + "px";
          Array.prototype.forEach.call(copie.querySelectorAll ? copie.querySelectorAll("source[srcset]") : [], function (s) {
            s.sizes = largeur + "px";
          });
        }
        boite.appendChild(copie);
        couche.appendChild(boite);
        var it = { el: boite, anim: null, img: img, origine: gabarit ? null : imageDe(modele), pret: false, jeton: 0 };
        pool.push(it);
        attendre(it);
      }
    }

    /* Les photos sources ont changé (bq:photos) : les copies suivent et sont redécodées. */
    function resynchroniser() {
      pool.forEach(function (it) {
        var o = it.origine;
        if (!o || !it.img) return;
        var src = o.getAttribute("src"), srcset = o.getAttribute("srcset");
        if (it.img.getAttribute("src") === src && it.img.getAttribute("srcset") === srcset) return;
        if (srcset) it.img.setAttribute("srcset", srcset); else it.img.removeAttribute("srcset");
        if (src) it.img.setAttribute("src", src);
        attendre(it);
      });
    }

    var lx = null, ly = null;
    var index = 0;
    var z = 0;

    function apparaitre(e) {
      // Prochaine copie décodée ; s'il n'y en a aucune, on n'affiche rien plutôt qu'un cadre vide.
      var it = null;
      for (var k = 0; k < pool.length; k++) {
        var c = pool[(index + k) % pool.length];
        if (c.pret) { it = c; index = (index + k + 1) % pool.length; break; }
      }
      if (!it) return;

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
      if (!monte) preparer();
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
    document.addEventListener("bq:photos", resynchroniser);

    var io = null;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(function (entrees) {
        if (!entrees.some(function (e) { return e.isIntersecting; })) return;
        io.disconnect();
        preparer();
      }, { rootMargin: "50% 0px 50% 0px" });
      io.observe(zone);
    } else {
      preparer();
    }

    return function demonter() {
      if (io) io.disconnect();
      zone.removeEventListener("pointermove", surMouvement, { passive: true });
      zone.removeEventListener("pointerleave", surSortie);
      document.removeEventListener("bq:photos", resynchroniser);
      pool.forEach(function (it) { it.jeton++; if (it.anim) it.anim.cancel(); });
      if (couche && couche.parentNode) couche.parentNode.removeChild(couche);
      zone.classList.remove("bq-traine--pret");
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var zones = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-traine]"));
    if (racine.matches && racine.matches("[data-bq-traine]")) zones.unshift(racine);
    if (!zones.length) return VIDE;
    var demontages = zones.map(habiller);
    var statique = { destroy: function () { demontages.forEach(function (d) { d(); }); demontages = []; } };
    if (!window.matchMedia || !window.PointerEvent || !Element.prototype.animate) return statique;
    // Mouvement réduit ou tactile : on laisse la bande statique des photos sources.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return statique;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return statique;

    demontages = demontages.concat(zones.map(function (z) { return monter(z, options); }).filter(Boolean));
    return statique;
  }

  BQ.traine = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
