/* Duotone : recolore une vraie photo dans deux ou trois couleurs du thème avec un filtre SVG
   (feColorMatrix puis feComponentTransfer) construit ici à partir des variables CSS.
   Un filtre ne lit pas les pixels : aucune contrainte CORS, et la pièce marche en file://.
   API : BQ.duotone.init(racine?, { variante, intensite, contraste, equilibre, inverse, ombre,
   lumiere, milieu, teinte }) -> { destroy }
   variante : "bichromie" (défaut), "trichromie", "teinte" ou "chaud", aussi en valeur de
   data-bq-duotone. Les autres réglages existent en attributs data-bq-duotone-<nom>, relus à chaud.
   Sans JS, duotone.css pose un repli (grayscale + mix-blend-mode). */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var ATTR = "data-bq-duotone";
  var SVG = "http://www.w3.org/2000/svg";
  var VARIANTES = { bichromie: 1, trichromie: 1, teinte: 1, chaud: 1 };
  var RIEN = { destroy: function () {} };
  var vivants = new WeakMap();
  var compteur = 0;

  // N'importe quelle couleur CSS (hex, oklch, color-mix, variable) vers [r, v, b] entre 0 et 1.
  var encre = null;
  function couleur(sonde, valeur) {
    sonde.style.color = "";
    sonde.style.color = valeur;
    if (!encre) {
      var c = document.createElement("canvas");
      c.width = c.height = 1;
      encre = c.getContext("2d", { willReadFrequently: true });
    }
    if (!encre) return [0.5, 0.5, 0.5];
    encre.fillStyle = "#000";
    encre.fillStyle = getComputedStyle(sonde).color;
    encre.fillRect(0, 0, 1, 1);
    var d = encre.getImageData(0, 0, 1, 1).data;
    return [d[0] / 255, d[1] / 255, d[2] / 255];
  }
  function luma(c) { return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]; }
  function melange(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function hex(c) {
    return "#" + c.map(function (v) { return Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0"); }).join("");
  }
  function noeud(nom, attrs, parent) {
    var n = document.createElementNS(SVG, nom);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  // Table de 9 valeurs pour un canal : dégradé entre les arrêts, placés à leurs positions (0 à 1).
  function table(arrets, positions, canal) {
    var t = [];
    for (var i = 0; i <= 8; i++) {
      var x = i / 8, k = 0;
      while (k < positions.length - 2 && x > positions[k + 1]) k++;
      var a = positions[k], b = positions[k + 1];
      var f = b > a ? Math.min(1, Math.max(0, (x - a) / (b - a))) : 0;
      t.push((arrets[k][canal] + (arrets[k + 1][canal] - arrets[k][canal]) * f).toFixed(4));
    }
    return t.join(" ");
  }

  function monter(el, options) {
    var ancien = vivants.get(el);
    if (ancien) ancien.destroy();
    var media = el.querySelector("img, video");
    if (!media) return RIEN;

    var id = "bq-duotone-" + (++compteur);
    var svg = noeud("svg", { "class": "bq-duotone__filtre", "aria-hidden": "true", focusable: "false", width: "0", height: "0" });
    var filtre = noeud("filter", { id: id, x: "0", y: "0", width: "100%", height: "100%", "color-interpolation-filters": "sRGB" }, svg);
    var matrice = noeud("feColorMatrix", { type: "matrix" }, filtre);
    var transfert = noeud("feComponentTransfer", { result: "duo" }, filtre);
    var canaux = ["feFuncR", "feFuncG", "feFuncB"].map(function (n) { return noeud(n, { type: "table" }, transfert); });
    var fusion = noeud("feComposite", { "in": "duo", in2: "SourceGraphic", operator: "arithmetic", k1: "0", k4: "0" }, filtre);
    var sonde = document.createElement("i");
    sonde.hidden = true;
    el.appendChild(sonde);
    el.appendChild(svg);

    var signature = "";
    // data-bq-duotone-cible="parent" : la section qui porte le texte reçoit aussi les deux couleurs.
    var cibles = [el];
    if ((el.getAttribute(ATTR + "-cible") || options.cible) === "parent" && el.parentElement) cibles.push(el.parentElement);

    function nombre(cle, variable, defaut) {
      var a = el.getAttribute(ATTR + "-" + cle);
      var v = a !== null && a !== "" ? parseFloat(a) : options[cle];
      if (!(typeof v === "number" && isFinite(v)) && variable) v = parseFloat(getComputedStyle(el).getPropertyValue(variable));
      return typeof v === "number" && isFinite(v) ? v : defaut;
    }
    function teinteDe(cle, repli) {
      return couleur(sonde, el.getAttribute(ATTR + "-" + cle) || options[cle] || repli);
    }

    function construire() {
      var point = media.getAttribute("data-bq-point") || el.getAttribute("data-bq-point");
      if (point && el.style.getPropertyValue("--bq-duotone-point") !== point) el.style.setProperty("--bq-duotone-point", point);
      var variante = el.getAttribute(ATTR) || options.variante || "bichromie";
      if (!VARIANTES[variante]) variante = "bichromie";
      var intensite = Math.min(1, Math.max(0, nombre("intensite", "--bq-duotone-intensite", 1)));
      var contraste = Math.max(0, nombre("contraste", null, 1));
      var equilibre = Math.min(0.85, Math.max(0.15, nombre("equilibre", null, 0.5)));
      var inv = el.getAttribute(ATTR + "-inverse");
      var inverse = inv !== null ? inv !== "0" && inv !== "false" : !!options.inverse;
      var ombre = teinteDe("ombre", "var(--bq-duotone-ombre, var(--c-texte, #1f1b16))");
      var lumiere = teinteDe("lumiere", "var(--bq-duotone-lumiere, var(--c-fond, #f3efe6))");
      var milieu = teinteDe("milieu", "var(--bq-duotone-milieu, var(--c-accent, #b5532c))");
      var teinte = teinteDe("teinte", "var(--bq-duotone-teinte, var(--c-accent, #b5532c))");
      // Les ombres de la photo prennent toujours la plus sombre des deux couleurs : la pièce
      // donne une image positive sur un thème clair comme sur un thème nuit.
      if (luma(ombre) > luma(lumiere)) { var tmp = ombre; ombre = lumiere; lumiere = tmp; }

      var sig = [variante, intensite, contraste, equilibre, inverse, ombre, lumiere, milieu, teinte].join("|");
      if (sig === signature) return;
      signature = sig;

      var decal = 0.5 * (1 - contraste), valeurs, arrets = null, positions = null;
      if (variante === "chaud") {
        // Désaturé chaud : la photo garde un tiers de ses couleurs et tire vers l'ambre.
        var s = 0.32, gains = [1.07, 1, 0.86], lignes = [
          [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s],
          [0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s],
          [0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s]
        ];
        valeurs = lignes.map(function (l, i) {
          return l.map(function (v) { return (v * gains[i] * contraste).toFixed(4); }).join(" ") + " 0 " + (decal * gains[i] + (i === 0 ? 0.02 : 0)).toFixed(4);
        }).join(" ") + " 0 0 0 1 0";
        canaux.forEach(function (c) { c.setAttribute("tableValues", "0 1"); });
      } else {
        // Niveaux de gris (luminance), contraste autour du gris moyen.
        var gris = [0.2126, 0.7152, 0.0722].map(function (v) { return (v * contraste).toFixed(4); }).join(" ") + " 0 " + decal.toFixed(4);
        valeurs = gris + " " + gris + " " + gris + " 0 0 0 1 0";
        if (variante === "teinte") {
          // Monochrome teinté : du presque noir au presque blanc en passant par la teinte,
          // placée à la hauteur de sa propre luminosité pour garder l'équilibre de la photo.
          arrets = [melange(teinte, [0, 0, 0], 0.86), teinte, melange(teinte, [1, 1, 1], 0.9)];
          positions = [0, Math.min(0.72, Math.max(0.28, luma(teinte))), 1];
        } else if (variante === "trichromie") {
          arrets = [ombre, milieu, lumiere];
          positions = [0, equilibre, 1];
        } else {
          arrets = [ombre, lumiere];
          positions = [0, 1];
        }
        if (inverse) arrets.reverse();
        canaux.forEach(function (c, i) { c.setAttribute("tableValues", table(arrets, positions, i)); });
      }
      matrice.setAttribute("values", valeurs);
      fusion.setAttribute("k2", intensite.toFixed(3));
      fusion.setAttribute("k3", (1 - intensite).toFixed(3));

      // Couleurs réellement utilisées, à reprendre pour le voile et le texte posé dessus.
      var sombre = arrets ? arrets[0] : [0.08, 0.07, 0.06], clair = arrets ? arrets[arrets.length - 1] : [0.96, 0.94, 0.9];
      if (luma(sombre) > luma(clair)) { var t2 = sombre; sombre = clair; clair = t2; }
      cibles.forEach(function (c) {
        c.style.setProperty("--bq-duotone-sombre", hex(sombre));
        c.style.setProperty("--bq-duotone-clair", hex(clair));
      });
    }

    function surCharge() { el.classList.add("bq-duotone--charge"); el.classList.remove("bq-duotone--echec"); }
    function surErreur() { el.classList.add("bq-duotone--echec", "bq-duotone--charge"); }
    var evenement = media.tagName === "VIDEO" ? "loadeddata" : "load";

    construire();
    var filtreAvant = media.style.filter;
    media.style.filter = "url(#" + id + ")";
    el.classList.add("bq-duotone--svg");
    media.addEventListener(evenement, surCharge);
    media.addEventListener("error", surErreur);
    if (media.tagName === "VIDEO" ? media.readyState >= 2 : media.complete && media.naturalWidth) surCharge();
    else if (media.tagName === "IMG" && media.complete && media.getAttribute("src")) surErreur();

    // Relit couleurs et réglages quand un attribut change (dont un changement de thème signalé
    // par l'hôte). La signature évite de réécrire un filtre identique.
    var mo = new MutationObserver(construire);
    mo.observe(el, { attributes: true });
    mo.observe(media, { attributes: true, attributeFilter: ["data-bq-point"] });

    var instance = {
      destroy: function () {
        mo.disconnect();
        media.removeEventListener(evenement, surCharge);
        media.removeEventListener("error", surErreur);
        media.style.filter = filtreAvant;
        el.classList.remove("bq-duotone--svg", "bq-duotone--charge", "bq-duotone--echec");
        cibles.forEach(function (c) {
          c.style.removeProperty("--bq-duotone-sombre");
          c.style.removeProperty("--bq-duotone-clair");
        });
        el.style.removeProperty("--bq-duotone-point");
        svg.remove();
        sonde.remove();
        vivants.delete(el);
      }
    };
    vivants.set(el, instance);
    return instance;
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var elements = Array.prototype.slice.call(racine.querySelectorAll("[" + ATTR + "]"));
    if (racine.matches && racine.matches("[" + ATTR + "]")) elements.unshift(racine);
    var instances = elements.map(function (el) { return monter(el, options); });
    return { destroy: function () { instances.forEach(function (i) { i.destroy(); }); } };
  }

  BQ.duotone = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
