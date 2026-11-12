/* Flottants : des objets détourés flottent sur place, puis passent devant la caméra en
   grossissant et en se floutant à mesure que la progression avance.
   Le script ne pose que des variables (--bq-flottant-p par objet) ; le déplacement lui-même est
   écrit en CSS, et lit --bq-sx / --bq-sy quand une scène épinglée les fournit.
   API : BQ.flottants.init(racine?, { pilote, course, planche }) -> { destroy, progres(p) } */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function seg(p, a, b) { return a === b ? (p >= b ? 1 : 0) : clamp((p - a) / (b - a)); }
  function nombres(txt) { return (txt || "").trim().split(/[\s,;]+/).map(parseFloat).filter(function (n) { return !isNaN(n); }); }
  function nombre(v, repli) { v = parseFloat(v); return isNaN(v) ? repli : v; }

  function creer(el, o) {
    var externe = (o.pilote || el.getAttribute("data-bq-pilote")) === "externe" || el.hasAttribute("data-bq-scene-piece");
    var course = nombre(o.course != null ? o.course : el.getAttribute("data-bq-flottants-course"), 0.8);
    var planche = nombres(o.planche || el.getAttribute("data-bq-flottants-planche"));
    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var ecoutes = [];

    var objets = Array.prototype.map.call(el.querySelectorAll(".bq-flottants__objet"), function (n, i) {
      var dir = nombres(n.getAttribute("data-bq-flottant-dir"));
      var plage = nombres(n.getAttribute("data-bq-flottant-plage"));
      var st = n.style;
      st.setProperty("--bq-flottant-x", dir.length ? dir[0] : (i % 2 ? 1 : -1));
      st.setProperty("--bq-flottant-y", dir.length > 1 ? dir[1] : -0.3);
      st.setProperty("--bq-flottant-d", nombre(n.getAttribute("data-bq-flottant-profondeur"), 1));
      var duree = n.getAttribute("data-bq-flottant-duree");
      if (duree) st.setProperty("--bq-flottant-duree", parseFloat(duree) + "s");
      var delai = n.getAttribute("data-bq-flottant-delai");
      // Sans délai donné, chaque objet part à un moment différent de son cycle.
      st.setProperty("--bq-flottant-delai", (delai != null ? parseFloat(delai) : -(i * 1.7)) + "s");

      // Recadrage dans une planche de sprites : data-bq-sprite="x y l h" (pixels de la planche).
      var sprite = nombres(n.getAttribute("data-bq-sprite"));
      var img = n.querySelector("img");
      if (sprite.length === 4 && img) {
        n.classList.add("bq-flottants__objet--sprite");
        st.setProperty("--bq-flottant-ratio", sprite[2] + " / " + sprite[3]);
        var poser = function () {
          var largeur = planche[0] || img.naturalWidth;
          if (!largeur) return;
          img.style.width = (largeur / sprite[2]) * 100 + "%";
          img.style.left = (-sprite[0] / sprite[2]) * 100 + "%";
          img.style.top = (-sprite[1] / sprite[3]) * 100 + "%";
        };
        poser();
        if (!planche[0]) { img.addEventListener("load", poser); ecoutes.push([img, poser]); }
      }
      return { el: n, plage: plage.length >= 2 ? plage : null, p: -1 };
    });

    function nettoyer() {
      ecoutes.forEach(function (e) { e[0].removeEventListener("load", e[1]); });
      objets.forEach(function (ob) {
        ["--bq-flottant-p", "--bq-flottant-x", "--bq-flottant-y", "--bq-flottant-d", "--bq-flottant-duree", "--bq-flottant-delai", "--bq-flottant-ratio"]
          .forEach(function (v) { ob.el.style.removeProperty(v); });
        ob.el.style.visibility = "";
        ob.el.classList.remove("bq-flottants__objet--sprite");
        var img = ob.el.querySelector("img");
        if (img) { img.style.width = ""; img.style.left = ""; img.style.top = ""; }
      });
      el.classList.remove("bq-flottants--pret", "bq-flottants--repos");
      delete el.bqPilote;
    }

    // Mouvement réduit : les objets restent posés à leur place, nets, immobiles.
    if (reduit) {
      el.bqPilote = { progres: function () {} };
      return { el: el, destroy: nettoyer, progres: function () {} };
    }

    el.classList.add("bq-flottants--pret");

    function rendre(p) {
      p = clamp(+p || 0);
      for (var i = 0; i < objets.length; i++) {
        var ob = objets[i];
        var fp = ob.plage ? seg(p, ob.plage[0], ob.plage[1]) : p;
        if (fp === ob.p) continue;
        ob.el.style.setProperty("--bq-flottant-p", fp.toFixed(4));
        // Objet sorti du champ : on le cache, et son flottement s'arrête avec lui.
        if ((fp >= 1) !== (ob.p >= 1) || ob.p < 0) ob.el.style.visibility = fp >= 1 ? "hidden" : "";
        ob.p = fp;
      }
    }

    // Seule : la progression est la part de la racine déjà sortie par le haut de l'écran.
    var raf = 0, io = null, aLecran = false, lisse = -1, dernier = 0;
    function image(t) {
      raf = requestAnimationFrame(image);
      var dt = Math.min(64, dernier ? t - dernier : 16.7);
      dernier = t;
      var r = el.getBoundingClientRect();
      var cible = r.height > 0 ? clamp(-r.top / (r.height * course)) : 0;
      if (lisse < 0) lisse = cible;
      else {
        lisse += (cible - lisse) * (1 - Math.pow(0.86, dt / 16.7));
        if (Math.abs(cible - lisse) < 0.0002) lisse = cible;
      }
      rendre(lisse);
    }
    function ajuster() {
      var visible = aLecran && !document.hidden;
      // Hors écran ou onglet caché : le flottement CSS est mis en pause lui aussi.
      el.classList.toggle("bq-flottants--repos", !visible);
      if (externe) return;
      if (visible && !raf) { dernier = 0; raf = requestAnimationFrame(image); }
      else if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; }
    }

    rendre(0);
    document.addEventListener("visibilitychange", ajuster);
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(function (es) { aLecran = es[es.length - 1].isIntersecting; ajuster(); });
      io.observe(el);
    } else { aLecran = true; ajuster(); }

    el.bqPilote = { progres: rendre };
    return {
      el: el,
      progres: rendre,
      destroy: function () {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        if (io) io.disconnect();
        document.removeEventListener("visibilitychange", ajuster);
        nettoyer();
      }
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var els = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-flottants]"));
    if (racine.nodeType === 1 && racine.matches("[data-bq-flottants]")) els.unshift(racine);
    var instances = els.map(function (el) { return creer(el, options); });
    return {
      instances: instances,
      progres: function (p) { instances.forEach(function (i) { i.progres(p); }); },
      destroy: function () { instances.forEach(function (i) { i.destroy(); }); instances = []; }
    };
  }

  BQ.flottants = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
