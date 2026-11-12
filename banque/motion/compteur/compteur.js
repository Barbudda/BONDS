/* Compteur : compte jusqu'à la valeur écrite dans le HTML quand l'élément arrive à l'écran.
   Le texte du HTML est la vérité : on y lit la valeur, les décimales, le préfixe et le suffixe,
   et on le remet tel quel à la fin. Format des nombres : fr-FR par défaut.
   API : BQ.compteur.init(racine?, { duree, marge, locale }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  // préfixe, nombre (espaces fines ou insécables, virgule ou point décimal), suffixe
  var MOTIF = /^(\D*)(\d[\d   .,]*\d|\d)([\s\S]*)$/;

  function nombre(attr, defaut) {
    var n = parseFloat(attr);
    return isNaN(n) ? defaut : n;
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var vide = { destroy: function () {} };
    var elements = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-compteur]"));
    if (racine.matches && racine.matches("[data-bq-compteur]")) elements.unshift(racine);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return vide;
    if (!("IntersectionObserver" in window)) return vide;

    var items = [];
    elements.forEach(function (el) {
      if (el.querySelector(".bq-compteur__valeur")) return;
      var texte = el.textContent.replace(/^\s+|\s+$/g, "");
      var m = texte.match(MOTIF);
      var brut = m ? m[2].replace(/[   ]/g, "").replace(",", ".") : "";
      var valeur = nombre(el.getAttribute("data-bq-compteur"), parseFloat(brut));
      if (isNaN(valeur)) return;
      var point = brut.indexOf(".");
      var decimales = nombre(el.getAttribute("data-bq-compteur-decimales"), point < 0 ? 0 : brut.length - point - 1);
      var prefixe = el.getAttribute("data-bq-compteur-prefixe");
      var suffixe = el.getAttribute("data-bq-compteur-suffixe");
      var format;
      try {
        format = new Intl.NumberFormat(el.getAttribute("data-bq-compteur-locale") || options.locale || "fr-FR", {
          minimumFractionDigits: decimales, maximumFractionDigits: decimales
        });
      } catch (err) {
        format = { format: function (n) { return n.toFixed(decimales); } };
      }

      var it = {
        el: el, texte: texte, html: el.innerHTML,
        valeur: valeur,
        depuis: nombre(el.getAttribute("data-bq-compteur-depuis"), 0),
        duree: nombre(el.getAttribute("data-bq-compteur-duree"), options.duree != null ? options.duree : 1400),
        delai: nombre(el.getAttribute("data-bq-compteur-delai"), 0),
        prefixe: prefixe != null ? prefixe : (m ? m[1] : ""),
        suffixe: suffixe != null ? suffixe : (m ? m[3] : ""),
        format: format, raf: 0, debut: 0, affiche: ""
      };

      // Texte final pour les lecteurs d'écran, valeur animée à côté.
      var sr = document.createElement("span");
      sr.className = "bq-compteur__sr";
      sr.textContent = texte;
      var vue = document.createElement("span");
      vue.className = "bq-compteur__valeur";
      vue.setAttribute("aria-hidden", "true");
      vue.textContent = texte;
      el.textContent = "";
      el.appendChild(sr);
      el.appendChild(vue);
      it.vue = vue;
      items.push(it);
    });
    if (!items.length) return vide;

    // Deux passes (lecture puis écriture) pour ne pas forcer une mise en page par compteur.
    var largeurs = items.map(function (it) {
      var taille = parseFloat(getComputedStyle(it.vue).fontSize) || 16;
      return it.vue.getBoundingClientRect().width / taille;
    });
    items.forEach(function (it, i) {
      it.vue.style.minWidth = largeurs[i].toFixed(3) + "em";
      ecrire(it, it.depuis);
    });

    function ecrire(it, n) {
      var s = it.prefixe + it.format.format(n) + it.suffixe;
      if (s !== it.affiche) {
        it.affiche = s;
        it.vue.textContent = s;
      }
    }

    function compter(it) {
      function image(maintenant) {
        if (!it.debut) it.debut = maintenant;
        var k = (maintenant - it.debut - it.delai) / it.duree;
        if (k >= 1) {
          it.raf = 0;
          it.affiche = it.texte;
          it.vue.textContent = it.texte;
          return;
        }
        if (k > 0) {
          // décélération franche : le nombre ralentit en arrivant sur sa valeur
          var e = 1 - Math.pow(1 - k, 4);
          ecrire(it, it.depuis + (it.valeur - it.depuis) * e);
        }
        it.raf = requestAnimationFrame(image);
      }
      it.raf = requestAnimationFrame(image);
    }

    var io = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        for (var i = 0; i < items.length; i++) {
          if (items[i].el === e.target) { compter(items[i]); break; }
        }
      });
    }, { rootMargin: options.marge || "0px 0px -12% 0px" });
    items.forEach(function (it) { io.observe(it.el); });

    return {
      destroy: function () {
        io.disconnect();
        items.forEach(function (it) {
          cancelAnimationFrame(it.raf);
          it.el.innerHTML = it.html;
        });
      }
    };
  }

  BQ.compteur = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
