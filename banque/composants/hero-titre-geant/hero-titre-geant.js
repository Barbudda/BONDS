/* Hero à titre géant.
   1. Ajustement : la taille du titre est calculée à partir de la mesure du texte pour que la
      ligne occupe exactement la largeur disponible ; refait après document.fonts.ready, quand
      une police finit de charger et quand la largeur change (ResizeObserver).
   2. Aimant (facultatif) sur le détouré : actif quand le curseur est à moins de `rayon` px de ses
      bords ; translation (curseur - centre) / force ; coupé au tactile et en mouvement réduit.
   3. Entrée décalée (titre, phrase, bouton, détouré), pilotable par progres(p).
   API : BQ.heroGeant.init(racine?, { pilote, aimant, rayon, force, min, max })
         -> { destroy, progres(p), ajuster() } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  // Entrées : délai et durée en secondes, sur une frise de 1,3 s.
  var ENTREES = [["titre", 0.15], ["phrase", 0.35], ["bouton", 0.5], ["detoure", 0.6]];
  var DUREE = 0.7, FRISE = 1.3;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function nombre(v, repli) { var n = parseFloat(v); return isNaN(n) ? repli : n; }
  function reduit() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }

  // cubic-bezier(.25,.1,.25,1) résolue par Newton, puis bissection si besoin.
  function bezier(x1, y1, x2, y2) {
    function a(p1, p2) { return 1 - 3 * p2 + 3 * p1; }
    function b(p1, p2) { return 3 * p2 - 6 * p1; }
    function c(p1) { return 3 * p1; }
    function courbe(t, p1, p2) { return ((a(p1, p2) * t + b(p1, p2)) * t + c(p1)) * t; }
    function pente(t, p1, p2) { return 3 * a(p1, p2) * t * t + 2 * b(p1, p2) * t + c(p1); }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var t = x;
      for (var i = 0; i < 6; i++) {
        var d = pente(t, x1, x2);
        if (Math.abs(d) < 1e-6) break;
        t -= (courbe(t, x1, x2) - x) / d;
      }
      if (t < 0 || t > 1 || Math.abs(courbe(t, x1, x2) - x) > 1e-4) {
        var lo = 0, hi = 1; t = x;
        for (var j = 0; j < 20; j++) { var v = courbe(t, x1, x2); if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
      }
      return courbe(t, y1, y2);
    };
  }
  var douce = bezier(0.25, 0.1, 0.25, 1);

  function monter(hero, options) {
    var titre = hero.querySelector(".bq-hero-geant__titre");
    if (!titre) return null;
    var ligne = titre.querySelector(".bq-hero-geant__ligne");
    var ligneCreee = false;
    if (!ligne) {
      ligne = document.createElement("span");
      ligne.className = "bq-hero-geant__ligne";
      while (titre.firstChild) ligne.appendChild(titre.firstChild);
      titre.appendChild(ligne);
      ligneCreee = true;
    }
    var figure = hero.querySelector(".bq-hero-geant__detoure");
    var img = figure ? figure.querySelector("img") : null;

    var externe = options.pilote === "externe" || hero.getAttribute("data-bq-pilote") === "externe";
    var tMin = nombre(hero.getAttribute("data-bq-hero-geant-min"), options.min != null ? options.min : 0);
    var tMax = nombre(hero.getAttribute("data-bq-hero-geant-max"), options.max != null ? options.max : Infinity);
    var rayon = nombre(hero.getAttribute("data-bq-hero-geant-rayon"), options.rayon != null ? options.rayon : 150);
    var force = nombre(hero.getAttribute("data-bq-hero-geant-force"), options.force != null ? options.force : 3) || 3;
    var aimantVoulu = hero.getAttribute("data-bq-hero-geant-aimant") !== "non" && options.aimant !== false;

    hero.classList.add("bq-hero-geant--pret");
    var detruit = false;

    /* ---- 1. Ajustement exact de la taille du titre ---- */
    var derniereLargeur = -1;
    function ajuster(force2) {
      if (detruit) return;
      var cs = getComputedStyle(titre);
      var dispo = titre.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (dispo <= 0) return;
      if (!force2 && Math.abs(dispo - derniereLargeur) < 0.5) return;
      derniereLargeur = dispo;
      hero.classList.add("bq-hero-geant--ajuste");
      var taille = 100;
      titre.style.fontSize = taille + "px";
      // Deux passes proportionnelles (l'approche en em suit la taille), puis on rogne l'excès
      // dû aux arrondis de crénage : la ligne ne déborde jamais.
      for (var i = 0; i < 2; i++) {
        var l = ligne.getBoundingClientRect().width;
        if (!l) return;
        taille = taille * dispo / l;
        titre.style.fontSize = taille.toFixed(3) + "px";
      }
      for (var n = 0; n < 8 && ligne.getBoundingClientRect().width > dispo + 0.25; n++) {
        taille *= 0.997;
        titre.style.fontSize = taille.toFixed(3) + "px";
      }
      var borne = Math.max(tMin, Math.min(tMax, taille));
      if (borne !== taille) titre.style.fontSize = borne.toFixed(3) + "px";
      hero.style.setProperty("--bq-hero-geant-taille-titre", (borne || taille).toFixed(2) + "px");
      hero.dispatchEvent(new CustomEvent("bq:heroGeant:ajuste", { bubbles: true, detail: { taille: borne, largeur: dispo } }));
    }
    function reajuster() { ajuster(true); }
    var ro = "ResizeObserver" in window ? new ResizeObserver(function () { ajuster(false); }) : null;
    if (ro) ro.observe(titre);
    window.addEventListener("resize", reajuster);
    ajuster(true);
    if (document.fonts) {
      if (document.fonts.ready) document.fonts.ready.then(reajuster);
      if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", reajuster);
    }

    /* ---- Chargement du détouré ---- */
    function charge() { figure.classList.add("bq-hero-geant__detoure--charge"); figure.classList.remove("bq-hero-geant__detoure--echec"); }
    function echec() { figure.classList.add("bq-hero-geant__detoure--echec", "bq-hero-geant__detoure--charge"); }
    if (img) {
      img.addEventListener("load", charge);
      img.addEventListener("error", echec);
      if (img.complete && img.naturalWidth) charge();
      else if (img.complete && img.getAttribute("src")) echec();
    }

    /* ---- 2. Aimant ---- */
    var fin = window.matchMedia("(hover: hover) and (pointer: fine)");
    var aimantActif = false, raf = 0, mx = 0, my = 0, dedans = false, visible = true, ioA = null;
    function poserAimant() {
      raf = 0;
      if (!img) return;
      var r = figure.getBoundingClientRect();
      // La boîte de l'image (contain) peut être plus large que le dessin : on vise l'image visible.
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var pres = mx > r.left - rayon && mx < r.right + rayon && my > r.top - rayon && my < r.bottom + rayon;
      if (pres) {
        if (!dedans) { dedans = true; hero.classList.add("bq-hero-geant--aimante"); }
        img.style.transform = "translate3d(" + ((mx - cx) / force).toFixed(1) + "px," + ((my - cy) / force).toFixed(1) + "px,0)";
      } else if (dedans) relacher();
    }
    function relacher() {
      dedans = false;
      hero.classList.remove("bq-hero-geant--aimante");
      if (img) img.style.transform = "translate3d(0,0,0)";
    }
    function surPointeur(e) {
      if (e.pointerType === "touch" || !visible) return;
      mx = e.clientX; my = e.clientY;
      if (!raf) raf = requestAnimationFrame(poserAimant);
    }
    function surSortie() { if (dedans) relacher(); }
    function brancherAimant() {
      var doit = aimantVoulu && !!img && fin.matches && !reduit();
      if (doit === aimantActif) return;
      aimantActif = doit;
      if (doit) {
        window.addEventListener("pointermove", surPointeur, { passive: true });
        document.documentElement.addEventListener("pointerleave", surSortie);
        if ("IntersectionObserver" in window) {
          ioA = new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (!visible && dedans) relacher(); });
          ioA.observe(hero);
        }
      } else {
        window.removeEventListener("pointermove", surPointeur);
        document.documentElement.removeEventListener("pointerleave", surSortie);
        if (ioA) { ioA.disconnect(); ioA = null; }
        cancelAnimationFrame(raf); raf = 0;
        relacher();
        if (img) img.style.transform = "";
      }
    }
    brancherAimant();
    if (fin.addEventListener) fin.addEventListener("change", brancherAimant);

    /* ---- 3. Entrée décalée : progres(p) ---- */
    function progres(p) {
      if (reduit()) p = 1;
      var t = clamp(+p || 0) * FRISE;
      ENTREES.forEach(function (e) {
        hero.style.setProperty("--bq-hero-geant-k-" + e[0], douce(clamp((t - e[1]) / DUREE)).toFixed(4));
      });
    }
    var io = null, rafE = 0;
    function jouer() {
      var debut = 0;
      cancelAnimationFrame(rafE);
      rafE = requestAnimationFrame(function image(now) {
        if (!debut) debut = now;
        var p = (now - debut) / (FRISE * 1000);
        progres(p);
        rafE = p < 1 ? requestAnimationFrame(image) : 0;
      });
    }
    if (reduit()) progres(1);
    else if (externe) progres(0);
    else if ("IntersectionObserver" in window) {
      progres(0);
      io = new IntersectionObserver(function (entrees) {
        if (!entrees.some(function (e) { return e.isIntersecting; })) return;
        io.disconnect(); io = null;
        jouer();
      }, { rootMargin: "50px 0px" });
      io.observe(hero);
    } else progres(1);

    var pilote = { progres: progres };
    hero.bqPilote = pilote;
    var inst = {
      progres: progres,
      ajuster: reajuster,
      destroy: function () {
        detruit = true;
        aimantVoulu = false;
        brancherAimant();
        if (fin.removeEventListener) fin.removeEventListener("change", brancherAimant);
        cancelAnimationFrame(rafE);
        if (io) io.disconnect();
        if (ro) ro.disconnect();
        window.removeEventListener("resize", reajuster);
        if (document.fonts && document.fonts.removeEventListener) document.fonts.removeEventListener("loadingdone", reajuster);
        if (img) { img.removeEventListener("load", charge); img.removeEventListener("error", echec); }
        titre.style.fontSize = "";
        if (ligneCreee) { while (ligne.firstChild) titre.insertBefore(ligne.firstChild, ligne); ligne.remove(); }
        ENTREES.forEach(function (e) { hero.style.removeProperty("--bq-hero-geant-k-" + e[0]); });
        hero.style.removeProperty("--bq-hero-geant-taille-titre");
        hero.classList.remove("bq-hero-geant--pret", "bq-hero-geant--ajuste", "bq-hero-geant--aimante");
        if (hero.bqPilote === pilote) delete hero.bqPilote;
        if (hero._bqHeroGeant === inst) delete hero._bqHeroGeant;
      }
    };
    hero._bqHeroGeant = inst;
    return inst;
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var els = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-hero-geant]"));
    if (racine.matches && racine.matches("[data-bq-hero-geant]")) els.unshift(racine);
    var instances = els.map(function (el) {
      if (el._bqHeroGeant) el._bqHeroGeant.destroy();
      return monter(el, options);
    }).filter(Boolean);
    return {
      progres: function (p) { instances.forEach(function (i) { i.progres(p); }); },
      ajuster: function () { instances.forEach(function (i) { i.ajuster(); }); },
      destroy: function () { instances.forEach(function (i) { i.destroy(); }); }
    };
  }

  BQ.heroGeant = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
