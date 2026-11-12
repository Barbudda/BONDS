/* Vidéo pilotée par la progression (scrub). Une vidéo à peu d'images clés ne se cale pas en
   direct sans saccade : on la joue une fois, chaque image est mise en cache (JPEG), puis un
   canvas dessine l'image voulue. Si le cache est impossible (canvas interdit de lecture, en
   file:// par exemple), repli sur le calage direct de la vidéo.
   API : BQ.videoScrub.init(racine?, { pilote, fps, largeur, courbe, mode, passation, maxImages })
         -> { destroy, progres(p), etat() } */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function seg(p, a, b) { return a === b ? (p >= b ? 1 : 0) : clamp((p - a) / (b - a)); }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function nombre(v, repli) { v = parseFloat(v); return isNaN(v) ? repli : v; }
  function nombres(txt) { return (txt || "").trim().split(/[\s,;]+/).map(parseFloat).filter(function (n) { return !isNaN(n); }); }

  function creer(el, o) {
    var video = el.querySelector("video");
    var inerte = { el: el, destroy: function () { delete el.bqPilote; }, progres: function () {}, etat: function () { return { mode: "inerte", images: 0, total: 0, pret: false }; } };
    if (!video) return inerte;

    function lire(nom, cle, repli) { return nombre(o[cle] != null ? o[cle] : el.getAttribute("data-bq-video-scrub-" + nom), repli); }
    var externe = (o.pilote || el.getAttribute("data-bq-pilote")) === "externe" || el.hasAttribute("data-bq-scene-piece");
    var fpsVoulu = lire("fps", "fps", 24);
    var largeurCapture = lire("largeur", "largeur", 1600);
    var maxImages = lire("max", "maxImages", 360);
    var courbe = (o.courbe || el.getAttribute("data-bq-video-scrub-courbe")) === "lineaire" ? null : ease;
    var direct = (o.mode || el.getAttribute("data-bq-video-scrub-mode")) === "direct";
    var passationFixe = nombres(o.passation || el.getAttribute("data-bq-video-scrub-passation"));
    var plate = el.querySelector(".bq-video-scrub__plate");
    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Mouvement réduit : image fixe. La vidéo ne joue pas, son poster (ou l'image plate) reste.
    if (reduit) {
      el.classList.add("bq-video-scrub--statique");
      try { video.pause(); } catch (e) {}
      video.removeAttribute("autoplay");
      el.bqPilote = { progres: function () {} };
      inerte.destroy = function () { el.classList.remove("bq-video-scrub--statique"); delete el.bqPilote; };
      return inerte;
    }

    var canvas = document.createElement("canvas");
    canvas.className = "bq-video-scrub__toile";
    canvas.setAttribute("aria-hidden", "true");
    video.parentNode.insertBefore(canvas, video.nextSibling);
    var ctx = canvas.getContext("2d");
    var cap = document.createElement("canvas"), cctx = cap.getContext("2d");

    el.classList.add("bq-video-scrub--pret");
    if (externe) el.classList.add("bq-video-scrub--calque");
    video.muted = true;
    video.loop = false;
    video.removeAttribute("autoplay");
    video.setAttribute("playsinline", "");
    video.setAttribute("tabindex", "-1");

    var gen = 0, frames = [], pris = [], NF = 0, fps = fpsVoulu, faites = 0;
    var shown = -1, want = 0, busy = false, pret = false, enCapture = false, attente = 0, aConclure = false;
    var p = 0, vp = 0, cw = 0, ch = 0, point = [0.5, 0.5], seekVoulu = -1, arme = false;

    function lirePoint() {
      var src = (plate && plate.getAttribute("data-bq-point")) || video.getAttribute("data-bq-point") || el.getAttribute("data-bq-point");
      var n = nombres(src);
      point = n.length >= 2 ? [clamp(n[0] / 100), clamp(n[1] / 100)] : [0.5, 0.5];
      if (src) el.style.setProperty("--bq-photo-point", src);
    }

    function signaler(nom, detail) { el.dispatchEvent(new CustomEvent("bq:video-scrub:" + nom, { bubbles: true, detail: detail || {} })); }

    function couvrir(src, bw, bh) {
      if (!cw || !ch || !bw || !bh) return;
      var s = Math.max(cw / bw, ch / bh), dw = bw * s, dh = bh * s;
      ctx.drawImage(src, (cw - dw) * point[0], (ch - dh) * point[1], dw, dh);
    }

    function dimensionner() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (!w || !h || (w === cw && h === ch)) return;
      cw = canvas.width = w; ch = canvas.height = h;
      // Changer la taille efface le canvas : on redessine l'image courante.
      var avant = shown;
      shown = -1;
      if (avant >= 0) dessiner();
    }

    // Fenêtre de passation image plate -> image 0 : tant que la courbe garde la vidéo sur
    // l'image 0, l'image plate (même cadrage) se fond dedans, donc sans saut.
    function fenetre() {
      if (passationFixe.length >= 2) return passationFixe;
      var q = 0.5 / Math.max(1, NF - 1);
      var p0 = courbe ? Math.cbrt(q / 4) : q;
      return [p0 * 0.4, p0 * 0.9];
    }
    function passation() {
      var ho;
      if (direct) ho = video.readyState >= 2 ? seg(p, 0.02, 0.08) : 0;
      else if (shown < 0) ho = 0;
      else if (shown === 0) { var f = fenetre(); ho = seg(p, f[0], f[1]); }
      else ho = 1;
      if (plate) {
        plate.style.opacity = (1 - ho).toFixed(3);
        plate.style.visibility = ho >= 1 ? "hidden" : "";
      }
    }

    function dessiner() {
      if (direct) { caler(); passation(); return; }
      if (busy || !NF) { passation(); return; }
      var cible = want, i = -1;
      for (var k = 0; k < NF && i < 0; k++) {
        if (frames[cible - k]) i = cible - k;
        else if (frames[cible + k]) i = cible + k;
      }
      if (i < 0 || i === shown) { passation(); return; }
      busy = true;
      var g = gen;
      createImageBitmap(frames[i]).then(function (bmp) {
        busy = false;
        if (g !== gen) { bmp.close(); return; }
        couvrir(bmp, bmp.width, bmp.height);
        bmp.close();
        shown = i;
        el.classList.add("bq-video-scrub--toile");
        passation();
        if (want !== cible) dessiner();
      }, function () { busy = false; });
    }

    // Repli : calage direct de la vidéo (pas de canvas).
    function caler() {
      if (!isFinite(video.duration) || video.readyState < 1) return;
      var t = Math.min(vp * video.duration, video.duration - 0.01);
      if (video.seeking) { seekVoulu = t; return; }
      if (Math.abs(video.currentTime - t) > 0.008) { seekVoulu = -1; video.currentTime = t; }
    }
    function surSeekDirect() { if (direct && seekVoulu >= 0) { var t = seekVoulu; seekVoulu = -1; if (Math.abs(video.currentTime - t) > 0.008) video.currentTime = t; } }

    function passerEnDirect() {
      direct = true;
      enCapture = false;
      frames = []; pris = [];
      try { video.pause(); } catch (e) {}
      el.classList.remove("bq-video-scrub--toile");
      el.classList.add("bq-video-scrub--direct");
      pret = true;
      signaler("pret", { mode: "direct", images: 0 });
      dessiner();
    }

    function capturer(i, qualite, g) {
      if (pris[i]) return;
      pris[i] = true;
      try {
        cctx.drawImage(video, 0, 0, cap.width, cap.height);
        attente++;
        cap.toBlob(function (blob) {
          if (g !== gen) return;
          attente--;
          if (blob) {
            frames[i] = blob;
            faites++;
            signaler("cache", { faites: faites, total: NF });
            if (shown < 0 || i === want || Math.abs(i - want) < Math.abs(shown - want)) dessiner();
          }
          if (aConclure && !attente) conclure();
        }, "image/jpeg", qualite);
      } catch (e) {
        // Canvas interdit de lecture (vidéo d'une autre origine sans CORS, ou file://).
        passerEnDirect();
      }
    }

    function assurerDuree(g, suite) {
      if (isFinite(video.duration) && video.duration > 0) { suite(); return; }
      // Certains fichiers (WebM enregistré dans le navigateur) n'annoncent pas leur durée :
      // un saut très loin force le navigateur à la calculer.
      var fait = false;
      function surDuree() {
        if (fait || !isFinite(video.duration) || video.duration <= 0) return;
        fait = true;
        video.removeEventListener("durationchange", surDuree);
        function retour() {
          if (video.currentTime > 0.05) return;
          video.removeEventListener("seeked", retour);
          if (g === gen) suite();
        }
        video.addEventListener("seeked", retour);
        video.currentTime = 0;
      }
      video.addEventListener("durationchange", surDuree);
      try { video.currentTime = 1e7; } catch (e) {}
    }

    function pasAPas(liste, g, fin) {
      var j = 0;
      function suivant() {
        if (g !== gen || direct) { video.removeEventListener("seeked", surSeek); return; }
        if (j >= liste.length) { video.removeEventListener("seeked", surSeek); fin(); return; }
        var t = Math.min(liste[j] / fps, video.duration - 0.01);
        // Déjà à cet instant : aucun « seeked » ne viendrait, on capture directement.
        if (Math.abs(video.currentTime - t) < 0.001 && !video.seeking) { setTimeout(surSeek, 0); return; }
        video.currentTime = t;
      }
      function surSeek() {
        if (g !== gen || direct) { video.removeEventListener("seeked", surSeek); return; }
        capturer(liste[j], liste[j] ? 0.86 : 0.9, g);
        j++;
        suivant();
      }
      video.addEventListener("seeked", surSeek);
      suivant();
    }

    function manquantes() {
      var l = [];
      for (var i = 0; i < NF; i++) if (!pris[i]) l.push(i);
      return l;
    }

    function terminer(g) {
      if (g !== gen || direct) return;
      enCapture = false;
      try { video.pause(); } catch (e) {}
      // Les dernières images sont encore en cours d'encodage : on conclut quand elles sont toutes là.
      if (attente) aConclure = true; else conclure();
    }
    function conclure() {
      aConclure = false;
      pret = true;
      signaler("pret", { mode: "cache", images: faites });
      dessiner();
    }

    function demarrer() {
      var g = ++gen;
      frames = []; pris = []; NF = 0; faites = 0; shown = -1; pret = false; busy = false; enCapture = false; attente = 0; aConclure = false;
      el.classList.remove("bq-video-scrub--toile");
      if (!video.videoWidth) return;
      try { video.pause(); } catch (e) {}
      lirePoint();
      if (direct) { el.classList.add("bq-video-scrub--direct"); pret = true; signaler("pret", { mode: "direct", images: 0 }); dessiner(); return; }
      assurerDuree(g, function () {
        var d = video.duration;
        fps = fpsVoulu;
        NF = Math.max(2, Math.round(d * fps));
        if (NF > maxImages) { NF = Math.round(maxImages); fps = NF / d; }
        cap.width = Math.min(largeurCapture, video.videoWidth);
        cap.height = Math.round(cap.width * video.videoHeight / video.videoWidth);
        want = Math.round(vp * (NF - 1));
        dimensionner();

        // L'image 0 est la première reçue pendant la lecture : mieux encodée que les autres, car la
        // passation avec l'image plate se fait sur elle. Tant qu'elle n'est pas là, le poster reste.
        passation();
        enCapture = true;
        if (video.currentTime > 0.01) { try { video.currentTime = 0; } catch (e) {} }

        // La fin de lecture se constate de trois façons : évènement « ended », dernière image
        // reçue, ou plus aucune image depuis un moment (certains fichiers ne signalent pas leur fin).
        var finie = false, garde = 0;
        function finDeLecture() {
          if (finie) return;
          finie = true;
          clearTimeout(garde);
          video.removeEventListener("ended", finDeLecture);
          if (g !== gen || direct) return;
          try { video.pause(); } catch (e) {}
          // Images sautées pendant la lecture : on va les chercher une à une.
          var reste = manquantes();
          if (reste.length) pasAPas(reste, g, function () { terminer(g); });
          else terminer(g);
        }
        function veiller() {
          clearTimeout(garde);
          garde = setTimeout(function () {
            if (finie || g !== gen) return;
            if (document.hidden || video.paused) { veiller(); return; }
            finDeLecture();
          }, 1500);
        }

        if (video.requestVideoFrameCallback) {
          var surImage = function (maintenant, meta) {
            if (g !== gen || direct || !enCapture) return;
            var i = Math.min(NF - 1, Math.round(meta.mediaTime * fps));
            capturer(i, i ? 0.86 : 0.9, g);
            if (direct) return;
            if (i >= NF - 1 || video.ended) { finDeLecture(); return; }
            veiller();
            video.requestVideoFrameCallback(surImage);
          };
          video.requestVideoFrameCallback(surImage);
          video.addEventListener("ended", finDeLecture);
          veiller();
          var lecture = video.play();
          if (lecture && lecture.catch) lecture.catch(function () {
            // Lecture refusée : pas à pas.
            if (finie) return;
            finie = true;
            clearTimeout(garde);
            video.removeEventListener("ended", finDeLecture);
            if (g === gen && !direct) pasAPas(manquantes(), g, function () { terminer(g); });
          });
        } else {
          pasAPas(manquantes(), g, function () { terminer(g); });
        }
      });
    }

    function surVide() {
      gen++;
      frames = []; pris = []; NF = 0; faites = 0; shown = -1; pret = false; busy = false; enCapture = false; attente = 0; aConclure = false;
      if (cw && ch) ctx.clearRect(0, 0, cw, ch);
      el.classList.remove("bq-video-scrub--toile");
      passation();
    }

    function rendre(v) {
      p = clamp(+v || 0);
      vp = courbe ? courbe(p) : p;
      el.style.setProperty("--bq-video-scrub-p", vp.toFixed(4));
      want = NF ? Math.round(vp * (NF - 1)) : 0;
      dessiner();
    }

    // Seule : la pièce suit sa propre section (épinglée si elle est plus haute que l'écran).
    var raf = 0, io = null, ro = null, aLecran = false, lisse = -1, dernier = 0;
    function image(t) {
      raf = requestAnimationFrame(image);
      var dt = Math.min(64, dernier ? t - dernier : 16.7);
      dernier = t;
      var r = el.getBoundingClientRect(), vh = window.innerHeight;
      var cible = r.height > vh * 1.05 ? clamp(-r.top / (r.height - vh)) : clamp((vh - r.top) / (vh + r.height));
      if (lisse < 0) lisse = cible;
      else {
        if (lisse === cible) return;
        lisse += (cible - lisse) * (1 - Math.pow(0.86, dt / 16.7));
        if (Math.abs(cible - lisse) < 0.0002) lisse = cible;
      }
      rendre(lisse);
    }
    function ajuster() {
      var visible = aLecran && !document.hidden;
      // Onglet caché pendant la mise en cache : on met la lecture en attente pour ne rien sauter.
      if (enCapture && video.requestVideoFrameCallback) {
        if (document.hidden) { try { video.pause(); } catch (e) {} }
        else if (video.paused && !video.ended) { var l = video.play(); if (l && l.catch) l.catch(function () {}); }
      }
      if (visible && !arme) armer();
      if (externe) return;
      if (visible && !raf) { dernier = 0; raf = requestAnimationFrame(image); }
      else if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    // Le fichier vidéo n'est chargé en entier que lorsque la pièce approche de l'écran.
    function armer() {
      arme = true;
      if (video.readyState >= 2) demarrer();
      else if (video.currentSrc || video.getAttribute("src") || video.querySelector("source")) {
        video.preload = "auto";
        try { video.load(); } catch (e) {}
      }
    }
    function surDonnees() { if (arme) demarrer(); }
    function surPhotos() { lirePoint(); }

    lirePoint();
    video.addEventListener("loadeddata", surDonnees);
    video.addEventListener("emptied", surVide);
    video.addEventListener("seeked", surSeekDirect);
    document.addEventListener("visibilitychange", ajuster);
    document.addEventListener("bq:photos", surPhotos);
    if ("ResizeObserver" in window) { ro = new ResizeObserver(dimensionner); ro.observe(canvas); }
    else window.addEventListener("resize", dimensionner);
    dimensionner();
    rendre(0);
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(function (es) { aLecran = es[es.length - 1].isIntersecting; ajuster(); }, { rootMargin: "100% 0px 100% 0px" });
      io.observe(el);
    } else { aLecran = true; ajuster(); }

    el.bqPilote = { progres: rendre };
    return {
      el: el,
      progres: rendre,
      etat: function () { return { mode: direct ? "direct" : "cache", images: faites, total: NF, pret: pret, affichee: shown }; },
      destroy: function () {
        gen++;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        if (io) io.disconnect();
        if (ro) ro.disconnect();
        window.removeEventListener("resize", dimensionner);
        video.removeEventListener("loadeddata", surDonnees);
        video.removeEventListener("emptied", surVide);
        video.removeEventListener("seeked", surSeekDirect);
        document.removeEventListener("visibilitychange", ajuster);
        document.removeEventListener("bq:photos", surPhotos);
        try { video.pause(); } catch (e) {}
        frames = []; pris = [];
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
        if (plate) { plate.style.opacity = ""; plate.style.visibility = ""; }
        el.style.removeProperty("--bq-video-scrub-p");
        el.classList.remove("bq-video-scrub--pret", "bq-video-scrub--calque", "bq-video-scrub--toile", "bq-video-scrub--direct");
        delete el.bqPilote;
      }
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var els = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-video-scrub]"));
    if (racine.nodeType === 1 && racine.matches("[data-bq-video-scrub]")) els.unshift(racine);
    var instances = els.map(function (el) { return creer(el, options); });
    return {
      instances: instances,
      progres: function (p) { instances.forEach(function (i) { i.progres(p); }); },
      etat: function () { return instances[0] ? instances[0].etat() : null; },
      destroy: function () { instances.forEach(function (i) { i.destroy(); }); instances = []; }
    };
  }

  BQ.videoScrub = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
