/* Marquee, partie facultative. Le bandeau défile déjà en CSS pur ; ce script ajoute :
   - la duplication de la piste si le HTML n'en contient qu'une (copie aria-hidden, hors tabulation) ;
   - une vitesse en px/s, constante quelle que soit la longueur du contenu ;
   - la variante liée au scroll (data-bq-marquee-scroll) ;
   - un bouton de pause (data-bq-marquee-bouton="id du bandeau") ;
   - pour un bandeau de photos (.bq-marquee--photos) : copie décorative (alt vide), photos de la
     copie tenues identiques à celles de la piste (sinon le raccord saute), chargement de toutes
     les photos dès que le bandeau approche de l'écran, point d'intérêt et échec propre.
   API : BQ.marquee.init(racine?, { vitesse, scroll }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var VIDE = { destroy: function () {} };
  var FOCUSABLES = "a[href], button, input, select, textarea, [tabindex]";

  function nombre(el, attr, repli) {
    var v = parseFloat(el.getAttribute(attr));
    return isNaN(v) ? repli : v;
  }

  function monter(el, options, reduit) {
    var pistes = Array.prototype.slice.call(el.querySelectorAll(".bq-marquee__piste"));
    if (!pistes.length) return null;
    var copieCreee = null;
    if (pistes.length === 1) {
      copieCreee = pistes[0].cloneNode(true);
      copieCreee.setAttribute("aria-hidden", "true");
      copieCreee.removeAttribute("id");
      el.appendChild(copieCreee);
      pistes.push(copieCreee);
    }
    // Les doublons ne doivent être ni lus ni atteints au clavier.
    pistes.forEach(function (p) {
      if (p.getAttribute("aria-hidden") !== "true") return;
      Array.prototype.forEach.call(p.querySelectorAll(FOCUSABLES), function (f) { f.setAttribute("tabindex", "-1"); });
    });

    /* ---- Photos ---- */
    var imgsPiste = Array.prototype.slice.call(pistes[0].querySelectorAll("img"));
    var ioPhotos = null;
    function cadreDe(img) { return img.closest ? img.closest(".bq-marquee__photo") : null; }
    // La copie montre exactement les mêmes fichiers que la piste, sans texte alternatif.
    function synchroniser() {
      for (var p = 1; p < pistes.length; p++) {
        var imgs = pistes[p].querySelectorAll("img");
        if (imgs.length !== imgsPiste.length) continue;
        for (var i = 0; i < imgs.length; i++) {
          var o = imgsPiste[i], c = imgs[i];
          var src = o.getAttribute("src"), srcset = o.getAttribute("srcset");
          if (c.getAttribute("srcset") !== srcset) { if (srcset) c.setAttribute("srcset", srcset); else c.removeAttribute("srcset"); }
          if (src && c.getAttribute("src") !== src) c.setAttribute("src", src);
          if (pistes[p].getAttribute("aria-hidden") === "true") c.alt = "";
        }
      }
    }
    function surImage(e) {
      var img = e.target;
      if (!img || img.tagName !== "IMG") return;
      var cadre = cadreDe(img);
      if (cadre) cadre.classList.toggle("bq-marquee__photo--echec", e.type === "error");
      if (e.type === "load" && !reduit) mesurer();
    }
    function toutCharger() {
      Array.prototype.forEach.call(el.querySelectorAll("img[loading=lazy]"), function (img) { img.loading = "eager"; });
    }
    if (imgsPiste.length) {
      Array.prototype.forEach.call(el.querySelectorAll("img"), function (img) {
        var cadre = cadreDe(img);
        var point = img.getAttribute("data-bq-point") || (cadre && cadre.getAttribute("data-bq-point"));
        if (point) img.style.objectPosition = point;
        if (cadre && img.complete && !img.naturalWidth && img.getAttribute("src")) cadre.classList.add("bq-marquee__photo--echec");
      });
      synchroniser();
      // load et error ne remontent pas : on les prend en phase de capture sur le bandeau.
      el.addEventListener("load", surImage, true);
      el.addEventListener("error", surImage, true);
      document.addEventListener("bq:photos", synchroniser);
      if (reduit) {
        // À l'arrêt, les photos restent en chargement différé ordinaire.
      } else if ("IntersectionObserver" in window) {
        ioPhotos = new IntersectionObserver(function (entrees) {
          if (!entrees.some(function (e) { return e.isIntersecting; })) return;
          ioPhotos.disconnect();
          toutCharger();
        }, { rootMargin: "100% 0px 100% 0px" });
        ioPhotos.observe(el);
      } else {
        toutCharger();
      }
    }

    var vitesse = nombre(el, "data-bq-marquee-vitesse", options.vitesse != null ? options.vitesse : 60);
    var lie = el.hasAttribute("data-bq-marquee-scroll") || options.scroll != null;
    var facteur = nombre(el, "data-bq-marquee-scroll", options.scroll != null ? options.scroll : 0.6);
    var sens = el.getAttribute("data-bq-marquee-sens") === "droite" ? -1 : 1;

    var longueur = 0;      // largeur d'une piste + écart = distance d'un tour
    var ro = null, io = null;
    var raf = 0, dernier = 0, decalage = 0, dernierScroll = 0;
    var aLecran = false, survole = false, focalise = false;
    var bouton = el.id ? document.querySelector('[data-bq-marquee-bouton="' + el.id + '"]') : null;

    function mesurer() {
      var ecart = parseFloat(getComputedStyle(el).columnGap) || 0;
      longueur = pistes[0].offsetWidth + ecart;
      if (longueur > 0 && vitesse > 0) {
        el.style.setProperty("--bq-marquee-duree", (longueur / vitesse).toFixed(2) + "s");
      }
    }

    function enPause() {
      return el.classList.contains("bq-marquee--pause") || focalise ||
        (survole && el.getAttribute("data-bq-marquee-survol") !== "continue");
    }

    function boucle(t) {
      var dt = Math.max(0, Math.min((t - dernier) / 1000, 0.05));
      dernier = t;
      var s = window.pageYOffset;
      decalage += sens * (vitesse * dt + (s - dernierScroll) * facteur);
      dernierScroll = s;
      if (longueur > 0) decalage = ((decalage % longueur) + longueur) % longueur;
      var tr = "translate3d(" + (-decalage).toFixed(2) + "px,0,0)";
      for (var i = 0; i < pistes.length; i++) pistes[i].style.transform = tr;
      raf = requestAnimationFrame(boucle);
    }
    function ajuster() {
      var doitTourner = lie && !reduit && aLecran && !enPause() && !document.hidden;
      if (doitTourner && !raf) {
        dernier = performance.now();
        dernierScroll = window.pageYOffset;
        raf = requestAnimationFrame(boucle);
      } else if (!doitTourner && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }

    function surEntree(e) { if (e.pointerType !== "touch") { survole = true; ajuster(); } }
    function surSortie() { survole = false; ajuster(); }
    function surFocus() { focalise = true; ajuster(); }
    function surFocusPerdu(e) { if (!el.contains(e.relatedTarget)) { focalise = false; ajuster(); } }
    function surBouton() {
      var pause = el.classList.toggle("bq-marquee--pause");
      bouton.setAttribute("aria-pressed", pause ? "true" : "false");
      ajuster();
    }

    if (!reduit) {
      mesurer();
      if ("ResizeObserver" in window) {
        ro = new ResizeObserver(mesurer);
        ro.observe(pistes[0]);
      }
    }
    if (lie && !reduit) {
      el.classList.add("bq-marquee--pilote");
      el.addEventListener("pointerenter", surEntree);
      el.addEventListener("pointerleave", surSortie);
      el.addEventListener("focusin", surFocus);
      el.addEventListener("focusout", surFocusPerdu);
      document.addEventListener("visibilitychange", ajuster);
      if ("IntersectionObserver" in window) {
        io = new IntersectionObserver(function (entrees) {
          aLecran = entrees[entrees.length - 1].isIntersecting;
          ajuster();
        });
        io.observe(el);
      } else {
        aLecran = true;
        ajuster();
      }
    }
    if (bouton) {
      bouton.setAttribute("aria-pressed", "false");
      bouton.addEventListener("click", surBouton);
    }

    return function demonter() {
      if (ro) ro.disconnect();
      if (io) io.disconnect();
      if (ioPhotos) ioPhotos.disconnect();
      el.removeEventListener("load", surImage, true);
      el.removeEventListener("error", surImage, true);
      document.removeEventListener("bq:photos", synchroniser);
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      el.removeEventListener("pointerenter", surEntree);
      el.removeEventListener("pointerleave", surSortie);
      el.removeEventListener("focusin", surFocus);
      el.removeEventListener("focusout", surFocusPerdu);
      document.removeEventListener("visibilitychange", ajuster);
      if (bouton) bouton.removeEventListener("click", surBouton);
      el.classList.remove("bq-marquee--pilote", "bq-marquee--pause");
      el.style.removeProperty("--bq-marquee-duree");
      pistes.forEach(function (p) { p.style.transform = ""; });
      if (copieCreee && copieCreee.parentNode) copieCreee.parentNode.removeChild(copieCreee);
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var els = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-marquee]"));
    if (racine.matches && racine.matches("[data-bq-marquee]")) els.unshift(racine);
    if (!els.length) return VIDE;
    var reduit = !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var demontages = els.map(function (el) { return monter(el, options, reduit); }).filter(Boolean);
    return {
      destroy: function () {
        demontages.forEach(function (d) { d(); });
        demontages = [];
      }
    };
  }

  BQ.marquee = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
