/* Barre des démos : retour à la galerie, nom de la pièce, choix du thème, « Mes photos ».
   Facultatif : une démo sans ce fichier marche à l'identique. Dans la galerie, la démo est
   chargée en iframe avec ?integre=1 : la barre disparaît, et les photos arrivent par postMessage. */
(function () {
  var params = new URLSearchParams(location.search);
  if (params.has("integre")) document.documentElement.classList.add("demo-integre");

  // Racine de la banque déduite de l'emplacement de ce script.
  var self = document.currentScript;
  var racine = self ? self.src.replace(/socle\/demo\.js.*$/, "") : "../../";

  function appliquerTheme(slug) {
    var lien = document.getElementById("bq-theme");
    if (!slug) { if (lien) lien.remove(); return; }
    if (!lien) {
      lien = document.createElement("link");
      lien.rel = "stylesheet";
      lien.id = "bq-theme";
      document.head.appendChild(lien);
    }
    lien.href = racine + "tokens/" + slug + "/tokens.css";
  }

  var themeDemande = params.get("theme");
  if (themeDemande) appliquerTheme(themeDemande);

  /* ---- Mes photos ---------------------------------------------------------------------------
     Chaque emplacement de photo d'une démo porte data-demo-photo="paysage|portrait|carre|detail".
     Les fichiers choisis y sont répartis selon leur orientation, puis « bq:photos » est émis sur
     document pour que les pièces remesurent. Rien ne quitte le navigateur (URL blob locales). */
  var originaux = null;
  var urls = [];

  function memoriser() {
    if (originaux) return;
    originaux = [];
    document.querySelectorAll("[data-demo-photo]").forEach(function (el) {
      var pic = el.tagName === "IMG" && el.parentElement && el.parentElement.tagName === "PICTURE" ? el.parentElement : null;
      originaux.push({
        el: el,
        src: el.getAttribute("src"),
        srcset: el.getAttribute("srcset"),
        sizes: el.getAttribute("sizes"),
        poster: el.getAttribute("poster"),
        sources: pic ? Array.prototype.slice.call(pic.querySelectorAll("source")) : [],
        pic: pic
      });
    });
  }

  function orientation(w, h) {
    var r = w / h;
    return r > 1.15 ? "paysage" : r < 0.87 ? "portrait" : "carre";
  }
  var ACCEPTE = { paysage: ["paysage", "carre", "portrait"], portrait: ["portrait", "carre", "paysage"], detail: ["portrait", "carre", "paysage"], carre: ["carre", "portrait", "paysage"] };

  function mesurer(fichier) {
    return new Promise(function (ok) {
      var url = URL.createObjectURL(fichier);
      urls.push(url);
      if (/^video\//.test(fichier.type)) {
        var v = document.createElement("video");
        v.preload = "metadata"; v.muted = true;
        v.onloadedmetadata = function () { ok({ url: url, video: true, o: orientation(v.videoWidth || 16, v.videoHeight || 9) }); };
        v.onerror = function () { ok(null); };
        v.src = url;
        return;
      }
      var i = new Image();
      i.onload = function () { ok({ url: url, video: false, o: orientation(i.naturalWidth, i.naturalHeight) }); };
      i.onerror = function () { ok(null); };
      i.src = url;
    });
  }

  function poser(el, media) {
    if (el.tagName === "IMG") {
      var pic = el.parentElement && el.parentElement.tagName === "PICTURE" ? el.parentElement : null;
      if (pic) pic.querySelectorAll("source").forEach(function (s) { s.remove(); });
      el.removeAttribute("srcset");
      el.removeAttribute("sizes");
      el.src = media.url;
    } else if (el.tagName === "VIDEO") {
      if (media.video) { el.src = media.url; el.removeAttribute("poster"); try { el.load(); el.play().catch(function () {}); } catch (e) {} }
      else { el.querySelectorAll("source").forEach(function (s) { s.remove(); }); el.removeAttribute("src"); el.poster = media.url; try { el.load(); } catch (e) {} }
    } else {
      el.style.backgroundImage = "url(\"" + media.url + "\")";
    }
    el.setAttribute("data-demo-photo-perso", "");
  }

  function appliquerPhotos(fichiers) {
    fichiers = Array.prototype.filter.call(fichiers || [], function (f) { return /^(image|video)\//.test(f.type); });
    if (!fichiers.length) return Promise.resolve(0);
    memoriser();
    return Promise.all(fichiers.map(mesurer)).then(function (medias) {
      medias = medias.filter(Boolean);
      var images = medias.filter(function (m) { return !m.video; });
      var compteurs = {};
      document.querySelectorAll("[data-demo-photo]").forEach(function (el, n) {
        var voulu = el.getAttribute("data-demo-photo") || "paysage";
        var pool = el.tagName === "VIDEO" ? medias : images;
        if (!pool.length) pool = medias;
        var ordre = ACCEPTE[voulu] || ACCEPTE.paysage, choix = null;
        for (var k = 0; k < ordre.length && !choix; k++) {
          var cands = pool.filter(function (m) { return m.o === ordre[k]; });
          if (cands.length) {
            var c = compteurs[ordre[k]] = (compteurs[ordre[k]] || 0);
            choix = cands[c % cands.length];
            compteurs[ordre[k]] = c + 1;
          }
        }
        poser(el, choix || pool[n % pool.length]);
      });
      document.dispatchEvent(new CustomEvent("bq:photos", { detail: { nombre: medias.length } }));
      return medias.length;
    });
  }

  function remettre() {
    if (!originaux) return;
    originaux.forEach(function (o) {
      var el = o.el;
      if (o.pic) o.sources.forEach(function (s) { o.pic.insertBefore(s, el); });
      if (o.srcset != null) el.setAttribute("srcset", o.srcset);
      if (o.sizes != null) el.setAttribute("sizes", o.sizes);
      if (el.tagName === "VIDEO") {
        if (o.src) el.setAttribute("src", o.src); else el.removeAttribute("src");
        if (o.poster) el.setAttribute("poster", o.poster);
        try { el.load(); } catch (e) {}
      } else if (el.tagName === "IMG") {
        el.setAttribute("src", o.src);
      } else {
        el.style.backgroundImage = "";
      }
      el.removeAttribute("data-demo-photo-perso");
    });
    urls.forEach(function (u) { URL.revokeObjectURL(u); });
    urls = [];
    document.dispatchEvent(new CustomEvent("bq:photos", { detail: { nombre: 0 } }));
  }

  window.BQDemo = { appliquerPhotos: appliquerPhotos, remettrePhotos: remettre };

  // La galerie envoie les photos choisies une fois pour toutes ses démos.
  window.addEventListener("message", function (e) {
    var d = e.data;
    if (!d || d.type !== "bq-photos") return;
    if (d.fichiers && d.fichiers.length) appliquerPhotos(d.fichiers); else remettre();
  });

  function barre() {
    if (document.documentElement.classList.contains("demo-integre")) return;
    var aDesPhotos = !!document.querySelector("[data-demo-photo]");
    var b = document.createElement("div");
    b.className = "demo-barre";
    b.innerHTML =
      '<a href="' + racine + 'index.html">Banque</a>' +
      '<span class="demo-barre__titre"></span>' +
      (aDesPhotos
        ? '<button type="button" class="demo-barre__photos">Mes photos</button><input type="file" accept="image/*,video/*" multiple hidden aria-hidden="true" tabindex="-1">' +
          '<button type="button" class="demo-barre__remettre" hidden>Remettre</button>'
        : "") +
      '<label>Thème <select aria-label="Thème de la démo"><option value="">défaut</option></select></label>';
    b.querySelector(".demo-barre__titre").textContent = document.title;
    document.body.prepend(b);

    if (aDesPhotos) {
      var input = b.querySelector("input[type=file]"), btn = b.querySelector(".demo-barre__remettre");
      b.querySelector(".demo-barre__photos").addEventListener("click", function () { input.click(); });
      input.addEventListener("change", function () {
        appliquerPhotos(input.files).then(function (n) { if (n) btn.hidden = false; input.value = ""; });
      });
      btn.addEventListener("click", function () { remettre(); btn.hidden = true; });
    }

    var select = b.querySelector("select");
    var s = document.createElement("script");
    s.src = racine + "registre.js";
    s.onload = function () {
      (window.BANQUE && window.BANQUE.pieces || [])
        .filter(function (p) { return p.categorie === "tokens" && (p.fichiers || []).indexOf("tokens.css") > -1; })
        .forEach(function (p) {
          var o = document.createElement("option");
          o.value = p.id.split("/")[1];
          o.textContent = p.titre;
          select.appendChild(o);
        });
      if (themeDemande) select.value = themeDemande;
    };
    document.head.appendChild(s);
    select.addEventListener("change", function () { appliquerTheme(select.value); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", barre);
  else barre();
})();
