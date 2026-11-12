/* Brume : script facultatif du banc de brouillard. Il fabrique les trois couches si elles
   manquent, met la dérive en pause hors écran, fait entrer le banc quand il arrive à l'écran,
   et le rend pilotable : progres(k) fait glisser le banc depuis son côté.
   API : BQ.brume.init(racine?, { pilote, couleur, couleur2 }) -> { destroy, progres(k) } */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function creer(el, o) {
    var externe = (o.pilote || el.getAttribute("data-bq-pilote")) === "externe" || el.hasAttribute("data-bq-scene-piece");
    // Posée dans une scène épinglée avec une plage, elle lit --bq-k en CSS : pas d'entrée propre.
    var dansScene = el.hasAttribute("data-bq-scene") && !externe;
    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var crees = [];
    var avaitAria = el.hasAttribute("aria-hidden");

    el.classList.add("bq-brume");
    if (!avaitAria) el.setAttribute("aria-hidden", "true");
    [["nappe", "bq-brume__nappe"], ["voile--1", "bq-brume__voile bq-brume__voile--1"], ["voile--2", "bq-brume__voile bq-brume__voile--2"]].forEach(function (c) {
      if (el.querySelector(".bq-brume__" + c[0])) return;
      var s = document.createElement("span");
      s.className = c[1];
      el.appendChild(s);
      crees.push(s);
    });
    var couleur = o.couleur || el.getAttribute("data-bq-brume-couleur");
    var couleur2 = o.couleur2 || el.getAttribute("data-bq-brume-couleur-2");
    if (couleur) el.style.setProperty("--bq-brume-couleur", couleur);
    if (couleur2) el.style.setProperty("--bq-brume-couleur-2", couleur2);

    var io = null, aLecran = false, vu = false;

    function progres(k) {
      if (reduit) return;
      el.style.setProperty("--bq-brume-k", clamp(+k || 0).toFixed(4));
    }
    function ajuster() {
      var visible = aLecran && !document.hidden;
      el.classList.toggle("bq-brume--repos", !visible);
      if (visible && !vu && !externe && !dansScene && !reduit) {
        vu = true;
        el.classList.remove("bq-brume--attente");
      }
    }

    if (!reduit) {
      if (externe) progres(0);
      else if (!dansScene && "IntersectionObserver" in window) el.classList.add("bq-brume--seule", "bq-brume--attente");
    }
    document.addEventListener("visibilitychange", ajuster);
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(function (es) { aLecran = es[es.length - 1].isIntersecting; ajuster(); }, { rootMargin: "0px 0px -12% 0px" });
      io.observe(el.parentElement || el);
    } else { aLecran = true; ajuster(); }

    el.bqPilote = { progres: progres };
    return {
      el: el,
      progres: progres,
      destroy: function () {
        if (io) io.disconnect();
        document.removeEventListener("visibilitychange", ajuster);
        crees.forEach(function (s) { if (s.parentNode) s.parentNode.removeChild(s); });
        el.classList.remove("bq-brume--seule", "bq-brume--attente", "bq-brume--repos");
        ["--bq-brume-k", "--bq-brume-couleur", "--bq-brume-couleur-2"].forEach(function (v) { el.style.removeProperty(v); });
        if (!avaitAria) el.removeAttribute("aria-hidden");
        delete el.bqPilote;
      }
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var els = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-brume]"));
    if (racine.nodeType === 1 && racine.matches("[data-bq-brume]")) els.unshift(racine);
    var instances = els.map(function (el) { return creer(el, options); });
    return {
      instances: instances,
      progres: function (k) { instances.forEach(function (i) { i.progres(k); }); },
      destroy: function () { instances.forEach(function (i) { i.destroy(); }); instances = []; }
    };
  }

  BQ.brume = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
