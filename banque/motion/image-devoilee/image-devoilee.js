/* Image dévoilée : le cadre s'ouvre par clip-path (rideau, iris, diagonale) pendant que la photo
   revient d'un léger zoom. Mode « entree » (défaut) : joué une fois, quand le cadre est à l'écran
   ET que la photo est décodée (le masque ne s'ouvre jamais sur un cadre vide).
   Mode « lie » : la progression suit le scroll, dans les deux sens ; la photo fond sur la teinte
   du cadre si elle arrive après.
   Contrat photo : data-bq-point (sur l'image ou le cadre) devient object-position, une image qui
   échoue laisse la teinte.
   API : BQ.devoile.init(racine?, { seuil, marge, debut, fin, attente }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  function nombre(attr, defaut) {
    var n = parseFloat(attr);
    return isNaN(n) ? defaut : n;
  }

  /* Le média du cadre : <img>, <video>, ou l'<img> d'un <picture>. */
  function mediaDe(cadre) {
    return cadre.querySelector("img.bq-devoile__image, video.bq-devoile__image, .bq-devoile__image img, img, video");
  }
  function estPret(m) {
    return m.tagName === "VIDEO" ? m.readyState >= 2 || !!m.poster : m.complete && m.naturalWidth > 0;
  }

  /* Point d'intérêt et échec propre : posés même en mouvement réduit. */
  function cadrer(cadre) {
    var m = mediaDe(cadre);
    var point = (m && m.getAttribute("data-bq-point")) || cadre.getAttribute("data-bq-point");
    if (point) cadre.style.setProperty("--bq-devoile-point", point);
    if (!m) return null;
    function ok() { cadre.classList.remove("bq-devoile--echec"); }
    function ko() { cadre.classList.add("bq-devoile--echec"); }
    var evt = m.tagName === "VIDEO" ? "loadeddata" : "load";
    m.addEventListener(evt, ok);
    m.addEventListener("error", ko);
    if (m.tagName === "IMG" && m.complete && !m.naturalWidth && m.getAttribute("src")) ko();
    return { m: m, evt: evt, retirer: function () { m.removeEventListener(evt, ok); m.removeEventListener("error", ko); } };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var vide = { destroy: function () {} };
    var elements = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-devoile]"));
    if (racine.matches && racine.matches("[data-bq-devoile]")) elements.unshift(racine);
    elements = elements.filter(function (el) { return !el.classList.contains("bq-devoile--pret"); });
    if (!elements.length) return vide;

    var cadrages = elements.map(cadrer);
    function decadrer() { cadrages.forEach(function (c) { if (c) c.retirer(); }); }
    var statique = { destroy: decadrer };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return statique;
    if (!("IntersectionObserver" in window)) return statique;

    var attenteMax = options.attente != null ? options.attente : 6000;
    var items = elements.map(function (el, i) {
      el.classList.add("bq-devoile--pret");
      return {
        el: el,
        media: cadrages[i] && cadrages[i].m,
        evt: cadrages[i] && cadrages[i].evt,
        lie: el.getAttribute("data-bq-devoile-mode") === "lie",
        debut: nombre(el.getAttribute("data-bq-devoile-debut"), options.debut != null ? options.debut : 0.95),
        fin: nombre(el.getAttribute("data-bq-devoile-fin"), options.fin != null ? options.fin : 0.4),
        haut: 0, visible: false, vu: false, p: -1, minuteur: 0, surCharge: null, surErreur: null
      };
    });
    var lies = items.filter(function (it) { return it.lie; });

    /* Photo décodée : on montre l'image, et en mode entree on ouvre si le cadre est déjà vu. */
    function charge(it) {
      it.el.classList.add("bq-devoile--charge");
      if (!it.lie && it.vu) ouvrir(it);
    }
    /* Mode entree : on ferme le masque (--arme), on laisse le navigateur l'enregistrer, puis on
       l'ouvre (--vu). Jusque-là le cadre était transparent mais pas masqué, pour rester
       observable. */
    function ouvrir(it) {
      if (it.ouvert) return;
      it.ouvert = true;
      clearTimeout(it.minuteur);
      it.el.classList.add("bq-devoile--arme");
      void it.el.offsetWidth;
      it.el.classList.add("bq-devoile--vu");
    }
    function surveiller(it) {
      var m = it.media;
      if (!m) { charge(it); return; }
      it.surCharge = function () {
        if (m.tagName === "IMG" && m.decode) m.decode().then(function () { charge(it); }, function () { charge(it); });
        else charge(it);
      };
      it.surErreur = function () { charge(it); }; // la teinte se dévoile, sans image cassée
      m.addEventListener(it.evt, it.surCharge);
      m.addEventListener("error", it.surErreur);
      if (estPret(m)) it.surCharge();
      else if (m.tagName === "IMG" && m.complete && m.getAttribute("src")) charge(it);
    }
    items.forEach(surveiller);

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

    // Mode entree : le cadre est vu ; on ouvre tout de suite si la photo est prête, sinon à son
    // arrivée (ou après « attente » ms, sur la teinte, pour ne pas laisser un trou dans la page).
    var ioEntree = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (!e.isIntersecting) return;
        ioEntree.unobserve(e.target);
        var it = trouver(e.target);
        if (!it) return;
        it.vu = true;
        if (it.el.classList.contains("bq-devoile--charge")) ouvrir(it);
        else if (attenteMax > 0) it.minuteur = setTimeout(function () { ouvrir(it); }, attenteMax);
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
      document.addEventListener("bq:photos", planifier);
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
        document.removeEventListener("bq:photos", planifier);
        document.removeEventListener("visibilitychange", lancer);
        decadrer();
        items.forEach(function (it) {
          clearTimeout(it.minuteur);
          if (it.media && it.surCharge) {
            it.media.removeEventListener(it.evt, it.surCharge);
            it.media.removeEventListener("error", it.surErreur);
          }
          it.el.classList.remove("bq-devoile--pret", "bq-devoile--arme", "bq-devoile--vu", "bq-devoile--charge");
          it.el.style.removeProperty("--bq-devoile-p");
        });
      }
    };
  }

  BQ.devoile = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
