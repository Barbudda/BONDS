/* Rangées au scroll : chaque rangée glisse horizontalement selon la traversée de la section dans
   l'écran. Décalage = (scrollY - haut de section + hauteur d'écran) x vitesse, comme une
   translation (décalage - 200 px) vers la droite ou la gauche. La piste est dupliquée autant
   que nécessaire et la translation repliée sur la longueur d'une piste : jamais de trou.
   Les doublons sont aria-hidden, hors tabulation, et suivent les photos de l'original.
   API : BQ.rangees.init(racine?, { pilote, vitesse, decalage }) -> { destroy, progres(p) }
   p = 0 quand le haut de la section entre en bas de l'écran, 1 quand son bas sort en haut. */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var FOCUSABLES = "a[href], button, input, select, textarea, [tabindex]";

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function nombre(v, repli) { var n = parseFloat(v); return isNaN(n) ? repli : n; }
  function reduit() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }

  function suivreChargement(racine, ecouteurs) {
    Array.prototype.forEach.call(racine.querySelectorAll(".bq-rangees__tuile"), function (t) {
      var img = t.querySelector("img");
      if (!img) { t.classList.add("bq-rangees__tuile--charge"); return; }
      function ok() { t.classList.add("bq-rangees__tuile--charge"); t.classList.remove("bq-rangees__tuile--echec"); }
      function ko() { t.classList.add("bq-rangees__tuile--echec", "bq-rangees__tuile--charge"); }
      img.addEventListener("load", ok);
      img.addEventListener("error", ko);
      ecouteurs.push([img, "load", ok], [img, "error", ko]);
      if (img.complete && img.naturalWidth) ok();
      else if (img.complete && img.getAttribute("src")) ko();
    });
  }

  function monter(sec, options) {
    var rangees = Array.prototype.slice.call(sec.querySelectorAll(".bq-rangees__rangee"));
    if (!rangees.length) return null;
    var ecouteurs = [];

    // Mouvement réduit : rangées défilables à la main (et au clavier), rien ne bouge seul.
    if (reduit()) {
      rangees.forEach(function (r, i) {
        if (!r.hasAttribute("tabindex")) { r.setAttribute("tabindex", "0"); r.setAttribute("data-bq-rangees-tab", ""); }
        if (!r.hasAttribute("role")) { r.setAttribute("role", "region"); r.setAttribute("data-bq-rangees-role", ""); }
        if (!r.hasAttribute("aria-label")) { r.setAttribute("aria-label", "Photos, rangée " + (i + 1)); r.setAttribute("data-bq-rangees-label", ""); }
      });
      return {
        progres: function () {},
        destroy: function () {
          rangees.forEach(function (r) {
            if (r.hasAttribute("data-bq-rangees-tab")) r.removeAttribute("tabindex");
            if (r.hasAttribute("data-bq-rangees-role")) r.removeAttribute("role");
            if (r.hasAttribute("data-bq-rangees-label")) r.removeAttribute("aria-label");
            r.removeAttribute("data-bq-rangees-tab"); r.removeAttribute("data-bq-rangees-role"); r.removeAttribute("data-bq-rangees-label");
          });
        }
      };
    }

    var externe = options.pilote === "externe" || sec.getAttribute("data-bq-pilote") === "externe";
    var vitesseDef = nombre(sec.getAttribute("data-bq-rangees-vitesse"), options.vitesse != null ? options.vitesse : 0.3);
    var decalageDef = nombre(sec.getAttribute("data-bq-rangees-decalage"), options.decalage != null ? options.decalage : 200);

    sec.classList.add("bq-rangees--anime");
    var lignes = rangees.map(function (r, i) {
      var piste = r.querySelector(".bq-rangees__piste");
      if (!piste) return null;
      var defile = document.createElement("div");
      defile.className = "bq-rangees__defile";
      r.insertBefore(defile, piste);
      defile.appendChild(piste);
      var s = r.getAttribute("data-bq-rangees-sens");
      return {
        rangee: r, piste: piste, defile: defile, copies: [], L: 0,
        // Par défaut, une rangée sur deux part dans l'autre sens.
        sens: s === "gauche" ? -1 : s === "droite" ? 1 : i % 2 ? -1 : 1,
        vitesse: nombre(r.getAttribute("data-bq-rangees-vitesse"), vitesseDef),
        decalage: nombre(r.getAttribute("data-bq-rangees-decalage"), decalageDef)
      };
    }).filter(Boolean);

    function copier(l) {
      var c = l.piste.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      c.removeAttribute("id");
      Array.prototype.forEach.call(c.querySelectorAll("[id]"), function (n) { n.removeAttribute("id"); });
      Array.prototype.forEach.call(c.querySelectorAll(FOCUSABLES), function (f) { f.setAttribute("tabindex", "-1"); });
      Array.prototype.forEach.call(c.querySelectorAll("img"), function (im) {
        im.setAttribute("alt", "");
        // Les doublons suivent l'original : ils ne sont pas des emplacements de photo à part.
        im.removeAttribute("data-demo-photo");
      });
      Array.prototype.forEach.call(c.querySelectorAll(".bq-rangees__tuile"), function (t) {
        t.classList.remove("bq-rangees__tuile--charge", "bq-rangees__tuile--echec");
      });
      l.defile.appendChild(c);
      l.copies.push(c);
      suivreChargement(c, ecouteurs);
    }

    // Recopie les photos de l'original dans les doublons (après « Mes photos », par exemple).
    function synchroniser() {
      lignes.forEach(function (l) {
        var src = l.piste.querySelectorAll("img");
        l.copies.forEach(function (c) {
          var dst = c.querySelectorAll("img");
          for (var i = 0; i < src.length && i < dst.length; i++) {
            ["srcset", "sizes"].forEach(function (a) {
              var v = src[i].getAttribute(a);
              if (v == null) dst[i].removeAttribute(a); else if (dst[i].getAttribute(a) !== v) dst[i].setAttribute(a, v);
            });
            var s = src[i].getAttribute("src");
            if (s && dst[i].getAttribute("src") !== s) dst[i].setAttribute("src", s);
          }
        });
      });
    }

    var etendue = 1, p = 0;
    function mesurer() {
      var vh = window.innerHeight;
      etendue = vh + sec.offsetHeight;
      lignes.forEach(function (l) {
        var ecart = parseFloat(getComputedStyle(l.defile).columnGap) || 0;
        l.L = l.piste.getBoundingClientRect().width + ecart;
        var largeur = l.rangee.clientWidth;
        var voulu = l.L > 0 ? Math.ceil(largeur / l.L) + 1 : 2;
        while (l.copies.length < voulu - 1) copier(l);
      });
      ecrire();
    }

    function ecrire() {
      lignes.forEach(function (l) {
        if (!l.L) return;
        var d = l.sens * (p * etendue * l.vitesse - l.decalage);
        var tx = (((d % l.L) + l.L) % l.L) - l.L;
        l.defile.style.transform = "translate3d(" + tx.toFixed(2) + "px,0,0)";
      });
    }

    function progres(v) { p = clamp(+v || 0); ecrire(); }

    // ---- Seule : suit le scroll tant que la section est à l'écran ----
    var io = null, raf = 0, actif = false;
    function lire() {
      raf = 0;
      var r = sec.getBoundingClientRect();
      progres((window.innerHeight - r.top) / (window.innerHeight + r.height));
    }
    function surScroll() { if (actif && !raf) raf = requestAnimationFrame(lire); }
    if (!externe) {
      if ("IntersectionObserver" in window) {
        io = new IntersectionObserver(function (e) {
          actif = e[0].isIntersecting;
          if (actif) surScroll();
        }, { rootMargin: "100px 0px" });
        io.observe(sec);
      } else actif = true;
      window.addEventListener("scroll", surScroll, { passive: true });
    }

    var minuteur = 0;
    function surRedim() {
      clearTimeout(minuteur);
      minuteur = setTimeout(function () { mesurer(); if (!externe) lire(); }, 120);
    }
    function surPhotos() { synchroniser(); surRedim(); }
    window.addEventListener("resize", surRedim);
    document.addEventListener("bq:photos", surPhotos);
    var ro = "ResizeObserver" in window ? new ResizeObserver(surRedim) : null;
    if (ro) lignes.forEach(function (l) { ro.observe(l.piste); });

    suivreChargement(sec, ecouteurs);
    mesurer();
    if (!externe) lire(); else progres(0);

    var pilote = { progres: progres };
    sec.bqPilote = pilote;
    var inst = {
      progres: progres,
      mesurer: mesurer,
      destroy: function () {
        cancelAnimationFrame(raf);
        clearTimeout(minuteur);
        if (io) io.disconnect();
        if (ro) ro.disconnect();
        window.removeEventListener("scroll", surScroll);
        window.removeEventListener("resize", surRedim);
        document.removeEventListener("bq:photos", surPhotos);
        ecouteurs.forEach(function (e) { e[0].removeEventListener(e[1], e[2]); });
        lignes.forEach(function (l) {
          l.copies.forEach(function (c) { c.remove(); });
          l.rangee.insertBefore(l.piste, l.defile);
          l.defile.remove();
        });
        Array.prototype.forEach.call(sec.querySelectorAll(".bq-rangees__tuile"), function (t) {
          t.classList.remove("bq-rangees__tuile--charge", "bq-rangees__tuile--echec");
        });
        sec.classList.remove("bq-rangees--anime");
        if (sec.bqPilote === pilote) delete sec.bqPilote;
        if (sec._bqRangees === inst) delete sec._bqRangees;
      }
    };
    sec._bqRangees = inst;
    return inst;
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var els = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-rangees]"));
    if (racine.matches && racine.matches("[data-bq-rangees]")) els.unshift(racine);
    var instances = els.map(function (el) {
      if (el._bqRangees) el._bqRangees.destroy();
      return monter(el, options);
    }).filter(Boolean);
    return {
      progres: function (v) { instances.forEach(function (i) { i.progres(v); }); },
      destroy: function () { instances.forEach(function (i) { i.destroy(); }); }
    };
  }

  BQ.rangees = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
