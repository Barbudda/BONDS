/* Reflet qui balaie : une bande de lumière en soft-light traverse l'élément.
   Déclencheurs (data-bq-reflet="…") : « survol » (défaut : survol ou focus clavier), « entree »
   (une fois, à l'arrivée à l'écran), « manuel » (seulement par le code). En plus, au choix :
   data-bq-reflet-evenement="bq:points:actif" (rejoue à chaque évènement, écouté sur l'élément,
   ou sur data-bq-reflet-source="document" / un sélecteur) et data-bq-reflet-intervalle="8000"
   (rejoue toutes les 8 s tant que l'élément est à l'écran).
   API : BQ.reflet.init(racine?, { declencheur, evenement, source, intervalle, pilote })
           -> { destroy, progres(p) }
         BQ.reflet.jouer(el) -> Promise (résolue à la fin du passage)
   Évènement : « bq:reflet:fin » sur l'élément à la fin de chaque passage. */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  function reduit() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function duree(v, repli) {
    v = String(v || "").trim();
    if (!v) return repli;
    var n = parseFloat(v);
    if (isNaN(n)) return repli;
    return /ms$/.test(v) ? n : /s$/.test(v) ? n * 1000 : n;
  }

  function monter(el, options) {
    var externe = options.pilote === "externe" || el.getAttribute("data-bq-pilote") === "externe";
    var declencheur = el.getAttribute("data-bq-reflet") || options.declencheur || "survol";
    var evenement = el.getAttribute("data-bq-reflet-evenement") || options.evenement;
    var sourceSel = el.getAttribute("data-bq-reflet-source") || options.source;
    var intervalle = duree(el.getAttribute("data-bq-reflet-intervalle"), options.intervalle || 0);

    el.classList.add("bq-reflet");
    var bande = document.createElement("span");
    bande.className = "bq-reflet__bande";
    bande.setAttribute("aria-hidden", "true");
    el.appendChild(bande);

    var anim = null, debut = 0, fin = 0;
    function mesurer() {
      var bw = bande.offsetWidth || el.offsetWidth * 0.45;
      debut = -1.25 * bw;
      fin = el.offsetWidth + 0.25 * bw;
    }
    function transformer(x) { return "translate3d(" + x.toFixed(1) + "px,0,0) skewX(-14deg)"; }

    function jouer() {
      if (reduit() || !bande.animate) return Promise.resolve();
      if (anim && anim.playState === "running") return anim.finished.catch(function () {});
      mesurer();
      var cs = getComputedStyle(el);
      var d = duree(cs.getPropertyValue("--bq-reflet-duree"), 1500);
      var courbe = cs.getPropertyValue("--bq-reflet-courbe").trim() || "cubic-bezier(0.65, 0, 0.35, 1)";
      anim = bande.animate(
        [{ transform: transformer(debut), opacity: 1 }, { transform: transformer(fin), opacity: 1 }],
        { duration: d, easing: courbe }
      );
      return anim.finished.then(function () {
        el.dispatchEvent(new CustomEvent("bq:reflet:fin", { bubbles: true }));
      }, function () {});
    }

    // Pilotage : la bande est posée à la position p (0 à gauche hors champ, 1 à droite).
    function progres(p) {
      if (reduit()) return;
      p = +p || 0;
      if (anim) { anim.cancel(); anim = null; }
      if (!fin) mesurer();
      bande.style.opacity = p > 0 && p < 1 ? "1" : "0";
      bande.style.transform = transformer(debut + (fin - debut) * Math.max(0, Math.min(1, p)));
    }

    var ecouteurs = [];
    function sur(cible, type, fn, opt) { cible.addEventListener(type, fn, opt); ecouteurs.push([cible, type, fn, opt]); }

    if (!externe) {
      if (declencheur === "survol") {
        sur(el, "pointerenter", function (e) { if (e.pointerType !== "touch") jouer(); });
        sur(el, "focusin", function (e) {
          var clavier = true;
          try { clavier = e.target.matches(":focus-visible"); } catch (err) {}
          if (clavier) jouer();
        });
      }
      if (evenement) {
        var source = sourceSel === "document" ? document : sourceSel === "window" ? window : sourceSel ? document.querySelector(sourceSel) : el;
        if (source) sur(source, evenement, function () { jouer(); });
      }
    }

    var io = null, minuteur = 0, visible = false;
    function cadence() {
      clearInterval(minuteur); minuteur = 0;
      if (intervalle > 0 && visible && !document.hidden) minuteur = setInterval(jouer, intervalle);
    }
    if (!externe && (declencheur === "entree" || intervalle > 0) && "IntersectionObserver" in window) {
      var dejaEntre = false;
      io = new IntersectionObserver(function (e) {
        visible = e[0].isIntersecting;
        if (visible && declencheur === "entree" && !dejaEntre) { dejaEntre = true; jouer(); }
        cadence();
      }, { threshold: 0.5 });
      io.observe(el);
      if (intervalle > 0) sur(document, "visibilitychange", cadence);
    }

    var ro = "ResizeObserver" in window ? new ResizeObserver(function () { fin = 0; }) : null;
    if (ro) ro.observe(el);

    var pilote = { progres: progres };
    el.bqPilote = el.bqPilote || pilote;
    var inst = {
      jouer: jouer,
      progres: progres,
      destroy: function () {
        if (anim) anim.cancel();
        if (io) io.disconnect();
        if (ro) ro.disconnect();
        clearInterval(minuteur);
        ecouteurs.forEach(function (e) { e[0].removeEventListener(e[1], e[2], e[3]); });
        bande.remove();
        el.classList.remove("bq-reflet");
        if (el.bqPilote === pilote) delete el.bqPilote;
        if (el._bqReflet === inst) delete el._bqReflet;
      }
    };
    el._bqReflet = inst;
    return inst;
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var els = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-reflet]"));
    if (racine.matches && racine.matches("[data-bq-reflet]")) els.unshift(racine);
    var instances = els.map(function (el) {
      if (el._bqReflet) el._bqReflet.destroy();
      return monter(el, options);
    });
    return {
      progres: function (p) { instances.forEach(function (i) { i.progres(p); }); },
      destroy: function () { instances.forEach(function (i) { i.destroy(); }); }
    };
  }

  // Joue le reflet sur n'importe quel élément ; le prépare au passage s'il ne l'est pas encore.
  function jouerSur(el) {
    if (!el) return Promise.resolve();
    if (!el._bqReflet) monter(el, { declencheur: "manuel" });
    return el._bqReflet.jouer();
  }

  BQ.reflet = { init: init, jouer: jouerSur };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
