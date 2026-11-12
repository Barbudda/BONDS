/* Gabarit « histoire épinglée » : colle de page, rien d'autre.
   1. Cale l'en-tête fixe sous la barre des démos (inutile sur un vrai site).
   2. Tant qu'aucune vidéo n'est fournie à motion/video-scrub, fabrique un court travelling à
      partir de son poster (canvas + MediaRecorder), comme la démo de la pièce. Un vrai site
      supprime ce bloc et donne un src à la balise video. Si le navigateur refuse (file://,
      MediaRecorder absent, mouvement réduit), le poster reste : image fixe. */
(function () {
  "use strict";

  function calerEntete() {
    var barre = document.querySelector(".demo-barre");
    var entete = document.querySelector(".bq-entete");
    if (entete) entete.style.setProperty("--bq-entete-haut", (barre ? barre.offsetHeight : 0) + "px");
  }

  function travelling(scrub) {
    var video = scrub.querySelector("video");
    var plate = scrub.querySelector(".bq-video-scrub__plate");
    if (!video) return;
    var posterOrigine = video.getAttribute("poster");
    var plateOrigine = plate ? plate.getAttribute("src") : null;
    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var tour = 0;
    var urls = [];

    function peindre(x, L, H, k, img) {
      var e = Math.max(L / img.naturalWidth, H / img.naturalHeight) * (1.08 + 0.22 * k);
      var l = img.naturalWidth * e, h = img.naturalHeight * e;
      x.drawImage(img, (L - l) * (0.2 + 0.6 * k), (H - h) * 0.5, l, h);
    }

    function fabriquer() {
      var moi = ++tour;
      if (reduit || video.getAttribute("src")) return; // image fixe, ou vraie vidéo
      var type = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm", "video/mp4"].filter(function (t) {
        return window.MediaRecorder && MediaRecorder.isTypeSupported(t);
      })[0];
      var c = document.createElement("canvas");
      c.width = 1280; c.height = 720;
      if (!c.captureStream || !type) return;
      var x = c.getContext("2d");
      var img = new Image();
      img.onload = function () {
        if (moi !== tour || !img.naturalWidth) return;
        var flux, enr, bouts = [];
        try {
          peindre(x, 1280, 720, 0, img);
          // L'image plate reprend exactement la première image : la passation ne saute pas.
          if (plate) { plate.src = c.toDataURL("image/jpeg", 0.92); plate.hidden = false; }
          flux = c.captureStream(30);
          enr = new MediaRecorder(flux, { mimeType: type, videoBitsPerSecond: 8000000 });
        } catch (e) { return; } // canvas teinté (file://) : le poster reste affiché
        enr.ondataavailable = function (e) { if (e.data && e.data.size) bouts.push(e.data); };
        enr.onstop = function () {
          flux.getTracks().forEach(function (t) { t.stop(); });
          if (moi !== tour || !bouts.length) return;
          var url = URL.createObjectURL(new Blob(bouts, { type: type.split(";")[0] }));
          urls.push(url);
          video.src = url;
          video.load();
        };
        var t0 = 0;
        enr.start();
        requestAnimationFrame(function image(t) {
          if (moi !== tour) { try { enr.stop(); } catch (e) {} return; }
          if (!t0) t0 = t;
          var k = Math.min(1, (t - t0) / 3000);
          peindre(x, 1280, 720, k, img);
          if (k < 1) requestAnimationFrame(image);
          else setTimeout(function () { try { enr.stop(); } catch (e) {} }, 120);
        });
      };
      img.src = video.getAttribute("poster") || posterOrigine;
    }

    // « Mes photos » : une vidéo choisie remplace le travelling ; une photo en devient un.
    document.addEventListener("bq:photos", function () {
      var src = video.getAttribute("src");
      var perso = video.hasAttribute("data-demo-photo-perso");
      if (src && !/^blob:/.test(src)) return;            // vidéo du projet : on n'y touche pas
      if (perso && src && urls.indexOf(src) < 0) { if (plate) plate.hidden = true; return; } // vidéo choisie
      video.removeAttribute("src");
      if (!perso) video.setAttribute("poster", posterOrigine);
      if (plate) { plate.hidden = perso; if (!perso) plate.src = plateOrigine; }
      setTimeout(fabriquer, 0);
    });
    fabriquer();
  }

  function demarrer() {
    calerEntete();
    window.addEventListener("resize", calerEntete);
    // La barre des démos change de hauteur (bouton « Remettre », passage à la ligne).
    var barre = document.querySelector(".demo-barre");
    if (barre && window.ResizeObserver) new ResizeObserver(calerEntete).observe(barre);
    document.querySelectorAll(".histoire__film").forEach(travelling);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer);
  else demarrer();
})();
