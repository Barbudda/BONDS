/* Cadre photo : point d'intérêt, teinte, prévisualisation floue, fondu au chargement, et mesure
   du ton (clair ou sombre) de la zone où se pose le texte.
   API : BQ.photo.init(racine?, options?) -> { destroy }
         BQ.photo.mesurer(img, zone?) -> { luminance, dominante, ton } | null
   La mesure lit les pixels : elle marche avec les photos du site (même origine) et avec un CDN
   qui envoie les en-têtes CORS (ajouter crossorigin="anonymous" sur l'<img>). Sinon elle renonce
   sans erreur et la pièce garde son voile par défaut. */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var ZONES = {
    tout: [0, 0, 1, 1], bas: [0, 0.55, 1, 0.45], haut: [0, 0, 1, 0.45], centre: [0.25, 0.25, 0.5, 0.5],
    "bas-gauche": [0, 0.5, 0.6, 0.5], "bas-droite": [0.4, 0.5, 0.6, 0.5], "haut-gauche": [0, 0, 0.6, 0.5], gauche: [0, 0, 0.5, 1], droite: [0.5, 0, 0.5, 1]
  };
  var toile = null;

  function zoneDe(z) {
    if (!z) return ZONES.bas;
    if (ZONES[z]) return ZONES[z];
    var n = String(z).split(/[\s,]+/).map(function (v) { return parseFloat(v) / 100; });
    return n.length === 4 && n.every(function (v) { return v >= 0 && v <= 1; }) ? n : ZONES.bas;
  }

  /* Mesure la luminance relative moyenne (0 noir, 1 blanc) et la couleur dominante d'une zone de
     l'image telle qu'elle est affichée (on tient compte du recadrage object-fit: cover). */
  function mesurer(img, zone) {
    if (!img || !img.naturalWidth) return null;
    var z = zoneDe(zone);
    var W = 48, H = 48;
    toile = toile || document.createElement("canvas");
    toile.width = W; toile.height = H;
    var ctx = toile.getContext("2d", { willReadFrequently: true });
    // Rectangle source qui correspond à ce que montre le cadre (cover + object-position).
    var cw = img.clientWidth || img.naturalWidth, ch = img.clientHeight || img.naturalHeight;
    var nw = img.naturalWidth, nh = img.naturalHeight;
    var echelle = Math.max(cw / nw, ch / nh);
    var vw = cw / echelle, vh = ch / echelle;
    var pos = (getComputedStyle(img).objectPosition || "50% 50%").split(" ");
    var px = parseFloat(pos[0]) / 100, py = parseFloat(pos[1] || pos[0]) / 100;
    if (isNaN(px)) px = 0.5; if (isNaN(py)) py = 0.5;
    var sx = (nw - vw) * px + vw * z[0], sy = (nh - vh) * py + vh * z[1];
    try {
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(img, sx, sy, vw * z[2], vh * z[3], 0, 0, W, H);
      var d = ctx.getImageData(0, 0, W, H).data;
    } catch (e) {
      return null; // image d'une autre origine sans CORS : on ne sait pas
    }
    var lum = 0, r = 0, g = 0, b = 0, n = 0;
    function lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    for (var i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) continue;
      lum += 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
      r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
    }
    if (!n) return null;
    lum /= n;
    var hex = "#" + [r, g, b].map(function (c) { return Math.round(c / n).toString(16).padStart(2, "0"); }).join("");
    // Seuil : au-dessus de 0,18 de luminance, un texte blanc sans voile dense passe sous 4,5:1.
    return { luminance: lum, dominante: hex, ton: lum > 0.18 ? "clair" : "sombre" };
  }

  function preparer(cadre, options) {
    var media = cadre.matches("img, video") ? cadre : cadre.querySelector("img, video");
    if (cadre.matches("img, video")) cadre = cadre.parentElement;
    if (!media) return null;
    if (!cadre.classList.contains("bq-photo")) cadre.classList.add("bq-photo");

    var point = media.getAttribute("data-bq-point") || cadre.getAttribute("data-bq-point");
    if (point) cadre.style.setProperty("--bq-photo-point", point);
    var ratio = cadre.getAttribute("data-bq-photo-ratio");
    if (ratio) cadre.style.setProperty("--bq-photo-ratio", ratio);
    var teinte = cadre.getAttribute("data-bq-photo-teinte");
    if (teinte) cadre.style.setProperty("--bq-photo-teinte", teinte);
    var flou = cadre.getAttribute("data-bq-photo-flou");
    if (flou) cadre.style.setProperty("--bq-photo-lqip", "url(\"" + flou + "\")");

    var cibleSel = cadre.getAttribute("data-bq-photo-cible");
    var cible = cibleSel ? (cibleSel === "parent" ? cadre.parentElement : document.querySelector(cibleSel)) : cadre;
    var veutTon = cadre.getAttribute("data-bq-photo-ton") !== "non" && options.ton !== false;
    var zone = cadre.getAttribute("data-bq-photo-zone") || options.zone;

    function charge() {
      cadre.classList.add("bq-photo--charge");
      cadre.classList.remove("bq-photo--echec");
      if (media.tagName !== "IMG" || !veutTon) return;
      var m = mesurer(media, zone);
      [cadre, cible].forEach(function (el) {
        if (!el) return;
        if (m) {
          el.setAttribute("data-bq-ton", m.ton);
          el.style.setProperty("--bq-photo-dominante", m.dominante);
          el.style.setProperty("--bq-photo-luminance", m.luminance.toFixed(3));
        } else {
          el.removeAttribute("data-bq-ton");
        }
      });
      cadre.dispatchEvent(new CustomEvent("bq:photo:mesure", { bubbles: true, detail: m }));
    }
    function echec() { cadre.classList.add("bq-photo--echec", "bq-photo--charge"); }

    var evt = media.tagName === "VIDEO" ? "loadeddata" : "load";
    media.addEventListener(evt, charge);
    media.addEventListener("error", echec);
    if (media.tagName === "IMG" ? media.complete && media.naturalWidth : media.readyState >= 2) charge();
    else if (media.tagName === "IMG" && media.complete && !media.naturalWidth && media.getAttribute("src")) echec();

    return {
      remesurer: charge,
      destroy: function () {
        media.removeEventListener(evt, charge);
        media.removeEventListener("error", echec);
        cadre.classList.add("bq-photo--charge");
      }
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var cadres = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-photo]"));
    if (racine.matches && racine.matches("[data-bq-photo]")) cadres.unshift(racine);
    document.documentElement.classList.add("bq-photo-pret");
    var instances = cadres.map(function (c) { return preparer(c, options); }).filter(Boolean);

    // Remesure quand le cadre change de taille (le recadrage change la zone sous le texte).
    var minuteur;
    function surRedim() { clearTimeout(minuteur); minuteur = setTimeout(function () { instances.forEach(function (i) { i.remesurer(); }); }, 200); }
    window.addEventListener("resize", surRedim);
    document.addEventListener("bq:photos", surRedim);

    return {
      destroy: function () {
        window.removeEventListener("resize", surRedim);
        document.removeEventListener("bq:photos", surRedim);
        instances.forEach(function (i) { i.destroy(); });
      }
    };
  }

  BQ.photo = { init: init, mesurer: mesurer };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
