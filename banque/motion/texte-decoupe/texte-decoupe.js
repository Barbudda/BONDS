/* Texte découpé : coupe un texte en lignes, mots ou lettres et le fait monter sous un masque.
   Le texte d'origine reste lisible par les lecteurs d'écran, les morceaux sont aria-hidden.
   API : BQ.decoupe.init(racine?, { seuil, marge }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  function creer(classe) {
    var e = document.createElement("span");
    if (classe) e.className = classe;
    return e;
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var vide = { destroy: function () {} };
    var elements = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-decoupe]"));
    if (racine.matches && racine.matches("[data-bq-decoupe]")) elements.unshift(racine);
    elements = elements.filter(function (el) { return !el.classList.contains("bq-decoupe--pret"); });
    if (!elements.length) return vide;
    // Mouvement réduit : on ne touche pas au texte.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return vide;

    var detruit = false;
    var items = elements.map(function (el) {
      var mode = el.getAttribute("data-bq-decoupe");
      if (mode !== "mots" && mode !== "lettres") mode = "lignes";
      return {
        el: el,
        html: el.innerHTML,
        // Les espaces insécables (devant « : », « ? ») sont gardées : elles ne coupent pas.
        texte: el.textContent.replace(/[ \t\r\n]+/g, " ").replace(/^ | $/g, ""),
        mode: mode,
        quand: el.getAttribute("data-bq-decoupe-quand") === "chargement" ? "chargement" : "scroll",
        largeur: -1
      };
    });

    function morceau(parent, texte, i) {
      var s = creer("bq-decoupe__morceau");
      s.textContent = texte;
      s.style.setProperty("--bq-decoupe-i", i);
      parent.appendChild(s);
    }

    function construire(it) {
      var el = it.el;
      var mots = it.texte.split(" ");
      var i = 0;
      el.textContent = "";
      var sr = creer("bq-decoupe__sr");
      sr.textContent = it.texte;
      var vue = creer("bq-decoupe__vue");
      vue.setAttribute("aria-hidden", "true");
      el.appendChild(sr);
      el.appendChild(vue);

      if (it.mode === "lignes") {
        // Passe de mesure : un span par mot, on regroupe ceux qui partagent la même hauteur.
        var sondes = mots.map(function (mot, m) {
          var s = creer("");
          s.textContent = mot;
          vue.appendChild(s);
          if (m < mots.length - 1) vue.appendChild(document.createTextNode(" "));
          return s;
        });
        var lignes = [];
        var haut = null;
        sondes.forEach(function (s, m) {
          var t = s.offsetTop;
          if (haut === null || Math.abs(t - haut) > 2) { lignes.push([]); haut = t; }
          lignes[lignes.length - 1].push(mots[m]);
        });
        vue.textContent = "";
        lignes.forEach(function (ligne) {
          var masque = creer("bq-decoupe__masque bq-decoupe__masque--ligne");
          morceau(masque, ligne.join(" "), i++);
          vue.appendChild(masque);
        });
      } else {
        mots.forEach(function (mot, m) {
          var masque = creer("bq-decoupe__masque bq-decoupe__masque--mot");
          if (it.mode === "lettres") {
            Array.from(mot).forEach(function (lettre) { morceau(masque, lettre, i++); });
          } else {
            morceau(masque, mot, i++);
          }
          vue.appendChild(masque);
          if (m < mots.length - 1) vue.appendChild(document.createTextNode(" "));
        });
      }
      it.largeur = el.clientWidth;
    }

    function voir(it) { it.el.classList.add("bq-decoupe--vu"); }

    items.forEach(function (it) {
      var dec = it.el.getAttribute("data-bq-decoupe-decalage");
      if (dec) it.el.style.setProperty("--bq-decoupe-decalage", dec);
      construire(it);
      it.el.classList.add("bq-decoupe--pret", "bq-decoupe--" + it.mode);
    });

    var io = null;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(function (entrees) {
        entrees.forEach(function (e) {
          if (!e.isIntersecting) return;
          e.target.classList.add("bq-decoupe--vu");
          io.unobserve(e.target);
        });
      }, {
        threshold: options.seuil != null ? options.seuil : 0.2,
        rootMargin: options.marge || "0px 0px -10% 0px"
      });
    }

    // On attend les polices : une police qui arrive après la découpe déplace les fins de ligne.
    var lance = false;
    function lancer() {
      if (lance || detruit) return;
      lance = true;
      items.forEach(function (it) {
        if (it.mode === "lignes") construire(it);
        if (it.quand === "chargement") {
          requestAnimationFrame(function () {
            requestAnimationFrame(function () { if (!detruit) voir(it); });
          });
        } else if (io) {
          io.observe(it.el);
        } else {
          voir(it);
        }
      });
    }
    var polices = document.fonts && document.fonts.ready;
    if (polices && polices.then) polices.then(lancer);
    var secours = setTimeout(lancer, polices ? 1500 : 0);

    // Les lignes changent avec la largeur : on recoupe, sans rejouer l'entrée.
    var minuterie = 0;
    function recouper() {
      items.forEach(function (it) {
        if (it.mode === "lignes" && it.el.clientWidth !== it.largeur) construire(it);
      });
    }
    function surResize() {
      clearTimeout(minuterie);
      minuterie = setTimeout(recouper, 150);
    }
    window.addEventListener("resize", surResize);

    return {
      destroy: function () {
        detruit = true;
        clearTimeout(minuterie);
        clearTimeout(secours);
        window.removeEventListener("resize", surResize);
        if (io) io.disconnect();
        items.forEach(function (it) {
          it.el.innerHTML = it.html;
          it.el.classList.remove("bq-decoupe--pret", "bq-decoupe--vu", "bq-decoupe--" + it.mode);
        });
      }
    };
  }

  BQ.decoupe = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
