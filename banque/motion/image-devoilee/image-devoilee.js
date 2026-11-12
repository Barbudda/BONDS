/* Image dévoilée : le cadre s'ouvre par clip-path (rideau, iris, diagonale) pendant que l'image
   revient d'un léger zoom. Mode « entree » (défaut) : joué une fois à l'arrivée à l'écran.
   Mode « lie » : la progression suit le scroll, dans les deux sens.
   API : BQ.devoile.init(racine?, { seuil, marge, debut, fin }) -> { destroy } */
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
    var elements = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-devoile]"));
    if (racine.matches && racine.matches("[data-bq-devoile]")) elements.unshift(racine);
    elements = elements.filter(function (el) { return !el.classList.contains("bq-devoile--pret"); });
    if (!elements.length) return vide;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return vide;
    if (!("IntersectionObserver" in window)) return vide;

    var items = elements.map(function (el) {
      el.classList.add("bq-devoile--pret");
      return {
        el: el,
        lie: el.getAttribute("data-bq-devoile-mode") === "lie",
        debut: nombre(el.getAttribute("data-bq-devoile-debut"), options.debut != null ? options.debut : 0.95),
        fin: nombre(el.getAttribute("data-bq-devoile-fin"), options.fin != null ? options.fin : 0.4),
        haut: 0, visible: false, p: -1
      };
    });
    var lies = items.filter(function (it) { return it.lie; });

    var vh = 0;
    var raf = 0;
    var attente = 0;
    var visibles = 0;

    function dessiner() {
      var sy = window.pageYOffset;
      for (var i = 0; i < lies.length; i++) {
        var it = lies[i];
        if (!it.visible) continue;
        // 0 quand le haut du cadre passe la ligne « debut », 1 quand il atteint la ligne « fin ».
        var etendue = vh * (it.debut - it.fin);
        var p = etendue > 0 ? (vh * it.debut - (it.haut - sy)) / etendue : 1;
        p = Math.round((p < 0 ? 0 : p > 1 ? 1 : p) * 1000) / 1000;
        if (p !== it.p) {
          it.p = p;
          it.el.style.setProperty("--bq-devoile-p", p);
        }
      }
    }

    function mesurer() {
      attente = 0;
      vh = window.innerHeight;
      var sy = window.pageYOffset;
      lies.forEach(function (it) { it.haut = it.el.getBoundingClientRect().top + sy; });
      dessiner();
    }
    function planifier() {
      if (!attente) attente = requestAnimationFrame(mesurer);
    }

    function boucle() {
      raf = 0;
      if (!visibles || document.hidden) return;
      dessiner();
      raf = requestAnimationFrame(boucle);
    }
    function lancer() {
      if (!raf && visibles && !document.hidden) raf = requestAnimationFrame(boucle);
    }

    function trouver(cible) {
      for (var i = 0; i < items.length; i++) if (items[i].el === cible) return items[i];
      return null;
    }

    // Mode lie : l'observer ne sert qu'à savoir quand faire tourner la boucle.
    var io = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        var it = trouver(e.target);
        if (it) it.visible = e.isIntersecting;
      });
      visibles = lies.filter(function (it) { return it.visible; }).length;
      lancer();
    }, { rootMargin: "10% 0px 10% 0px" });

    // Mode entree : une classe, une transition CSS, puis on se débranche.
    var ioEntree = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (!e.isIntersecting) return;
        ioEntree.unobserve(e.target);
        e.target.classList.add("bq-devoile--vu");
      });
    }, {
      threshold: options.seuil != null ? options.seuil : 0.25,
      rootMargin: options.marge || "0px 0px -8% 0px"
    });

    items.forEach(function (it) { (it.lie ? io : ioEntree).observe(it.el); });

    var ro = null;
    if (lies.length) {
      ro = "ResizeObserver" in window ? new ResizeObserver(planifier) : null;
      if (ro) ro.observe(document.body);
      window.addEventListener("resize", planifier);
      window.addEventListener("load", planifier);
      document.addEventListener("visibilitychange", lancer);
      mesurer();
    }

    return {
      destroy: function () {
        cancelAnimationFrame(raf);
        cancelAnimationFrame(attente);
        visibles = 0;
        io.disconnect();
        ioEntree.disconnect();
        if (ro) ro.disconnect();
        window.removeEventListener("resize", planifier);
        window.removeEventListener("load", planifier);
        document.removeEventListener("visibilitychange", lancer);
        items.forEach(function (it) {
          it.el.classList.remove("bq-devoile--pret", "bq-devoile--vu");
          it.el.style.removeProperty("--bq-devoile-p");
        });
      }
    };
  }

  BQ.devoile = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
