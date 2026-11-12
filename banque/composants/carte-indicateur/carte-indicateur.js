/* Carte indicateur : entrée de la carte, nombre qui compte jusqu'à la valeur écrite dans le HTML
   (format fr-FR, décimales lues dans le texte), graphique en ligne qui se dessine.
   Le texte du HTML est la vérité : il est remis tel quel à la fin, et lu par les lecteurs d'écran.
   Seule, la carte se joue à son entrée à l'écran. Pilotée, elle suit progres(p).
   API : BQ.indicateur.init(racine?, { pilote, duree, seuil, locale, entree, compte, trace })
         -> { destroy, progres(p) } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var NS = "http://www.w3.org/2000/svg";
  var MOTIF = /^(\D*?)(-?\d[\d   .,]*\d|-?\d)([\s\S]*)$/;
  var VB_L = 220, VB_H = 70, MARGE = 6;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function seg(p, a, b) { return clamp((p - a) / (b - a)); }
  function entreeSortie(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function nombre(v, repli) { var n = parseFloat(v); return isNaN(n) ? repli : n; }
  function reduit() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function plage(attr, repli) {
    if (!attr) return repli;
    var v = String(attr).split(/[\s,]+/).map(parseFloat);
    return v.length === 2 && !isNaN(v[0]) && !isNaN(v[1]) && v[1] > v[0] ? v : repli;
  }

  /* Points du graphique : « 0,60 30,55 … » (coordonnées dans 220 x 70) ou valeurs « 12 18 15 24 ». */
  function lirePoints(carte, svg) {
    var brut = (svg && svg.getAttribute("data-bq-indicateur-points")) || carte.getAttribute("data-bq-indicateur-points");
    if (brut) {
      return brut.trim().split(/\s+/).map(function (c) {
        var xy = c.split(",");
        return [nombre(xy[0], 0), nombre(xy[1], 0)];
      });
    }
    var vals = (svg && svg.getAttribute("data-bq-indicateur-valeurs")) || carte.getAttribute("data-bq-indicateur-valeurs");
    if (!vals) return null;
    var v = vals.trim().split(/[\s;]+/).map(function (x) { return nombre(String(x).replace(",", "."), 0); });
    if (v.length < 2) return null;
    var min = Math.min.apply(null, v), max = Math.max.apply(null, v), e = max - min || 1;
    return v.map(function (x, i) {
      return [(i / (v.length - 1)) * VB_L, MARGE + (1 - (x - min) / e) * (VB_H - 2 * MARGE)];
    });
  }

  function el(nom, attrs) {
    var n = document.createElementNS(NS, nom);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  function preparerGraphe(carte) {
    var svg = carte.querySelector(".bq-indicateur__graphe");
    var pts = lirePoints(carte, svg);
    var cree = [];
    if (!svg && pts) {
      svg = el("svg", { class: "bq-indicateur__graphe", viewBox: "0 0 " + VB_L + " " + VB_H, "aria-hidden": "true", focusable: "false" });
      var pied = carte.querySelector(".bq-indicateur__pied");
      carte.insertBefore(svg, pied || null);
      cree.push(svg);
    }
    if (!svg) return { cree: cree };
    var ligne = svg.querySelector(".bq-indicateur__ligne");
    if (!ligne && pts) {
      var txt = pts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ");
      var aire = el("polygon", { class: "bq-indicateur__aire", points: txt + " " + pts[pts.length - 1][0].toFixed(1) + "," + VB_H + " " + pts[0][0].toFixed(1) + "," + VB_H });
      ligne = el("polyline", { class: "bq-indicateur__ligne", points: txt });
      var fin = el("circle", { class: "bq-indicateur__fin", cx: pts[pts.length - 1][0].toFixed(1), cy: pts[pts.length - 1][1].toFixed(1), r: "3" });
      svg.appendChild(aire); svg.appendChild(ligne); svg.appendChild(fin);
      cree.push(aire, ligne, fin);
    }
    // pathLength="1" : le tracé se règle de 0 à 1 sans mesurer sa longueur.
    if (ligne && !ligne.hasAttribute("pathLength")) { ligne.setAttribute("pathLength", "1"); cree.push({ attr: ligne }); }
    return { cree: cree };
  }

  function preparerNombre(carte, options) {
    var n = carte.querySelector(".bq-indicateur__nombre");
    if (!n) return null;
    var texte = n.textContent.replace(/^\s+|\s+$/g, "");
    var m = texte.match(MOTIF);
    if (!m) return null;
    var brut = m[2].replace(/[   ]/g, "");
    // « 1.240,5 » ou « 1 240,5 » : la virgule est décimale ; « 12.5 » : le point aussi.
    if (brut.indexOf(",") > -1) brut = brut.replace(/\./g, "").replace(",", ".");
    var valeur = nombre(n.getAttribute("data-bq-indicateur-valeur"), parseFloat(brut));
    if (isNaN(valeur)) return null;
    var point = brut.indexOf(".");
    var dec = nombre(n.getAttribute("data-bq-indicateur-decimales"), point < 0 ? 0 : brut.length - point - 1);
    var format;
    try {
      format = new Intl.NumberFormat(carte.getAttribute("data-bq-indicateur-locale") || options.locale || "fr-FR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
    } catch (e) {
      format = { format: function (x) { return x.toFixed(dec); } };
    }
    var html = n.innerHTML;
    var sr = document.createElement("span");
    sr.className = "bq-indicateur__sr";
    sr.textContent = texte;
    var vue = document.createElement("span");
    vue.className = "bq-indicateur__vue";
    vue.setAttribute("aria-hidden", "true");
    vue.textContent = texte;
    n.textContent = "";
    n.appendChild(sr);
    n.appendChild(vue);
    // Largeur finale réservée : le nombre ne fait pas bouger l'unité en comptant.
    var taille = parseFloat(getComputedStyle(vue).fontSize) || 16;
    vue.style.minWidth = (vue.getBoundingClientRect().width / taille).toFixed(3) + "em";
    return {
      el: n, html: html, vue: vue, texte: texte, valeur: valeur, depuis: nombre(n.getAttribute("data-bq-indicateur-depuis"), 0),
      prefixe: m[1], suffixe: m[3], format: format, affiche: texte
    };
  }

  function monter(carte, options) {
    var externe = options.pilote === "externe" || carte.getAttribute("data-bq-pilote") === "externe";
    var duree = nombre(carte.getAttribute("data-bq-indicateur-duree"), options.duree != null ? options.duree : 1800);
    var fEntree = plage(carte.getAttribute("data-bq-indicateur-entree"), options.entree || [0, 0.6]);
    var fCompte = plage(carte.getAttribute("data-bq-indicateur-compte"), options.compte || [0.1, 0.85]);
    var fTrace = plage(carte.getAttribute("data-bq-indicateur-trace"), options.trace || [0.15, 1]);

    var graphe = preparerGraphe(carte);
    var nb = preparerNombre(carte, options);

    function ecrireNombre(x, fini) {
      if (!nb) return;
      var s = fini ? nb.texte : nb.prefixe + nb.format.format(x) + nb.suffixe;
      if (s !== nb.affiche) { nb.affiche = s; nb.vue.textContent = s; }
    }

    function progres(p) {
      if (reduit()) p = 1;
      p = clamp(+p || 0);
      var k = entreeSortie(seg(p, fEntree[0], fEntree[1]));
      var c = seg(p, fCompte[0], fCompte[1]);
      var t = entreeSortie(seg(p, fTrace[0], fTrace[1]));
      carte.style.setProperty("--bq-indicateur-k", k.toFixed(4));
      carte.style.setProperty("--bq-indicateur-t", t.toFixed(4));
      // Le nombre ralentit en arrivant (décélération franche), puis on remet le texte exact.
      if (nb) ecrireNombre(nb.depuis + (nb.valeur - nb.depuis) * (1 - Math.pow(1 - c, 3)), c >= 1);
    }

    var io = null, raf = 0;
    function jouer() {
      var debut = 0;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function image(t) {
        if (!debut) debut = t;
        var p = (t - debut) / duree;
        progres(p);
        raf = p < 1 ? requestAnimationFrame(image) : 0;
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
      }, { threshold: options.seuil != null ? options.seuil : 0.4 });
      io.observe(carte);
    } else progres(1);

    var pilote = { progres: progres };
    carte.bqPilote = pilote;
    var inst = {
      progres: progres,
      jouer: jouer,
      destroy: function () {
        cancelAnimationFrame(raf);
        if (io) io.disconnect();
        carte.style.removeProperty("--bq-indicateur-k");
        carte.style.removeProperty("--bq-indicateur-t");
        if (nb) nb.el.innerHTML = nb.html;
        graphe.cree.forEach(function (c) {
          if (c.attr) c.attr.removeAttribute("pathLength");
          else if (c.parentNode) c.parentNode.removeChild(c);
        });
        if (carte.bqPilote === pilote) delete carte.bqPilote;
        if (carte._bqIndicateur === inst) delete carte._bqIndicateur;
      }
    };
    carte._bqIndicateur = inst;
    return inst;
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var els = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-indicateur]"));
    if (racine.matches && racine.matches("[data-bq-indicateur]")) els.unshift(racine);
    var instances = els.map(function (el) {
      if (el._bqIndicateur) el._bqIndicateur.destroy();
      return monter(el, options);
    });
    return {
      progres: function (p) { instances.forEach(function (i) { i.progres(p); }); },
      destroy: function () { instances.forEach(function (i) { i.destroy(); }); }
    };
  }

  BQ.indicateur = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
