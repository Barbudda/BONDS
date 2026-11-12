/* Révélation au scroll : un IntersectionObserver par appel, aucun écouteur de scroll.
   API : BQ.reveal.init(racine?, { seuil, marge, unique }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var elements = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-reveal]"));
    if (racine.matches && racine.matches("[data-bq-reveal]")) elements.unshift(racine);
    if (!elements.length) return { destroy: function () {} };

    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduit || !("IntersectionObserver" in window)) {
      elements.forEach(function (el) { el.classList.add("bq-reveal--vu"); });
      return { destroy: function () {} };
    }

    document.documentElement.classList.add("bq-reveal-pret");

    elements.forEach(function (el) {
      // Un élément sans enfant (une image, un titre seul) se révèle lui-même.
      if (!el.children.length || el.hasAttribute("data-bq-reveal-seul")) el.classList.add("bq-reveal--seul");
      Array.prototype.forEach.call(el.children, function (enfant, i) {
        enfant.style.setProperty("--bq-reveal-i", i);
      });
      var dec = el.getAttribute("data-bq-reveal-decalage");
      if (dec) el.style.setProperty("--bq-reveal-decalage", dec);
    });

    var unique = options.unique !== false;
    var io = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("bq-reveal--vu");
          if (unique) io.unobserve(e.target);
        } else if (!unique) {
          e.target.classList.remove("bq-reveal--vu");
        }
      });
    }, {
      threshold: options.seuil != null ? options.seuil : 0.15,
      rootMargin: options.marge || "0px 0px -8% 0px"
    });
    elements.forEach(function (el) { io.observe(el); });

    return {
      destroy: function () {
        io.disconnect();
        elements.forEach(function (el) { el.classList.add("bq-reveal--vu"); });
      }
    };
  }

  BQ.reveal = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
