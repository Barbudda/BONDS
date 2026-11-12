/* Agrandir (FLIP) : n'importe quel visuel s'ouvre dans un calque en grandissant depuis sa place,
   et se referme en y revenant. Pins facultatifs sur l'agrandi.
   API : BQ.flip.init(racine?, options?) -> { destroy, ouvrir(el, options?), fermer() }
         BQ.flip.ouvrir(el, options?) -> { fermer } | null      (ouverture par le code, sans init)
         BQ.flip.fermer()
   Options (ou attributs data-bq-flip-* sur le déclencheur) :
     titre, surtitre, src (image plus grande), dans (élément ou sélecteur que le calque couvre ;
     absent = plein écran), pins ([{ x, y, titre, texte, id }] en % du visuel), indication.
   Émet (sur le déclencheur, remonte jusqu'à document) : bq:flip:ouvre, bq:flip:ferme,
     bq:flip:pin { index, id, titre, action: "survol" | "quitte" | "clic" }.
   Écoute (sur document, calque ouvert) : bq:look:actif { id | index, actif } et bq:points:actif { index }. */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var courant = null;
  var compteur = 0;
  var CROIX = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg>';

  function reduit() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function imageDe(el) { return el.tagName === "IMG" ? el : el.querySelector("img"); }
  function lirePins(v) {
    if (!v) return [];
    if (Array.isArray(v)) return v;
    try { var p = JSON.parse(v); return Array.isArray(p) ? p : []; } catch (e) { return []; }
  }
  function pourcent(v, repli) {
    var n = parseFloat(v);
    return /%$/.test(String(v)) && !isNaN(n) ? n / 100 : repli;
  }

  /* a : la boîte de l'image telle qu'on la voit. D : le rectangle où l'image ENTIÈRE est dessinée
     (plus grand que a en object-fit: cover, plus petit en contain). Le FLIP part de D, rogné sur a. */
  function geometrie(img) {
    var a = img.getBoundingClientRect();
    var nw = img.naturalWidth, nh = img.naturalHeight;
    var cs = getComputedStyle(img);
    var D = { left: a.left, top: a.top, width: a.width, height: a.height };
    if (nw && nh && a.width && a.height && (cs.objectFit === "cover" || cs.objectFit === "contain")) {
      var c = cs.objectFit === "cover" ? Math.max(a.width / nw, a.height / nh) : Math.min(a.width / nw, a.height / nh);
      var pos = (cs.objectPosition || "50% 50%").split(" ");
      var px = pourcent(pos[0], 0.5), py = pourcent(pos[1] || pos[0], 0.5);
      var dw = nw * c, dh = nh * c;
      D = { left: a.left + (a.width - dw) * px, top: a.top + (a.height - dh) * py, width: dw, height: dh };
    }
    return {
      a: a, D: D,
      ratio: nw && nh ? nw / nh : (a.height ? a.width / a.height : 1),
      rayon: parseFloat(cs.borderTopLeftRadius) || 0,
      visible: a.width > 1 && a.height > 1
    };
  }

  function ouvrir(source, o) {
    o = o || {};
    if (!source) return null;
    var img = imageDe(source);
    if (!img) return null;
    if (courant) courant.fermer(true);

    function lu(nom) { return o[nom] != null ? o[nom] : source.getAttribute("data-bq-flip-" + nom); }
    var dans = lu("dans");
    var hote = null;
    if (dans) { try { hote = typeof dans === "string" ? document.querySelector(dans) : dans; } catch (e) { hote = null; } }
    var titre = lu("titre");
    if (titre == null) {
      var legende = source.querySelector && source.querySelector("figcaption");
      titre = legende ? legende.textContent.trim() : (img.getAttribute("alt") || "");
    }
    var surtitre = lu("surtitre");
    var grand = lu("src") || (source.tagName === "A" ? source.getAttribute("href") : null);
    var pins = lirePins(lu("pins"));
    var indication = lu("indication");
    if (indication == null) indication = "Échap ou un clic à côté pour fermer";
    var sansAnim = reduit();
    var id = "bq-flip-" + (++compteur);

    var calque = document.createElement("div");
    calque.className = "bq-flip " + (hote ? "bq-flip--dans" : "bq-flip--plein");
    calque.setAttribute("role", "dialog");
    if (!hote) calque.setAttribute("aria-modal", "true");
    calque.setAttribute("aria-label", titre ? "Agrandi : " + titre : "Image agrandie");
    calque.innerHTML =
      '<div class="bq-flip__fond"></div>' +
      '<p class="bq-flip__titre"></p>' +
      '<div class="bq-flip__zone"><div class="bq-flip__cadre"><img class="bq-flip__image" alt="" draggable="false"><ol class="bq-flip__pins"></ol></div></div>' +
      '<p class="bq-flip__indication"></p>' +
      '<button type="button" class="bq-flip__fermer" aria-label="Fermer">' + CROIX + "</button>";
    var fond = calque.querySelector(".bq-flip__fond");
    var zone = calque.querySelector(".bq-flip__zone");
    var cadre = calque.querySelector(".bq-flip__cadre");
    var image = calque.querySelector(".bq-flip__image");
    var listePins = calque.querySelector(".bq-flip__pins");
    var elTitre = calque.querySelector(".bq-flip__titre");
    var bouton = calque.querySelector(".bq-flip__fermer");

    if (surtitre) {
      var st = document.createElement("span");
      st.className = "bq-flip__surtitre";
      st.textContent = surtitre;
      elTitre.appendChild(st);
    }
    elTitre.appendChild(document.createTextNode(titre || ""));
    if (!titre && !surtitre) elTitre.hidden = true;
    calque.querySelector(".bq-flip__indication").textContent = indication;
    image.alt = img.getAttribute("alt") || "";
    image.src = img.currentSrc || img.src;

    function emettre(nom, detail) {
      var cible = source.isConnected ? source : document;
      cible.dispatchEvent(new CustomEvent(nom, { bubbles: true, detail: detail || {} }));
    }

    // Pins
    var points = pins.map(function (p, i) {
      var x = Math.max(0, Math.min(100, parseFloat(p.x))), y = Math.max(0, Math.min(100, parseFloat(p.y)));
      if (isNaN(x) || isNaN(y)) return null;
      var li = document.createElement("li");
      li.className = "bq-flip__point" + (y < 26 ? " bq-flip__point--bas" : "") + (x < 24 ? " bq-flip__point--gauche" : x > 76 ? " bq-flip__point--droite" : "");
      li.style.left = x + "%";
      li.style.top = y + "%";
      li.style.setProperty("--bq-flip-i", i);
      var b = document.createElement("button");
      b.type = "button";
      b.className = "bq-flip__pin";
      b.textContent = String(i + 1);
      b.setAttribute("aria-label", "Repère " + (i + 1) + (p.titre ? " : " + p.titre : ""));
      b.setAttribute("aria-expanded", "false");
      li.appendChild(b);
      if (p.titre || p.texte) {
        var bulle = document.createElement("span");
        bulle.className = "bq-flip__bulle";
        bulle.id = id + "-bulle-" + i;
        bulle.setAttribute("role", "tooltip");
        if (p.titre) { var s = document.createElement("strong"); s.textContent = p.titre; bulle.appendChild(s); }
        if (p.texte) bulle.appendChild(document.createTextNode(p.texte));
        b.setAttribute("aria-describedby", bulle.id);
        li.appendChild(bulle);
      }
      var detail = function (action) { return { index: i, id: p.id != null ? String(p.id) : null, titre: p.titre || "", action: action }; };
      b.addEventListener("mouseenter", function () { emettre("bq:flip:pin", detail("survol")); });
      b.addEventListener("focus", function () { emettre("bq:flip:pin", detail("survol")); });
      b.addEventListener("mouseleave", function () { emettre("bq:flip:pin", detail("quitte")); });
      b.addEventListener("blur", function () { emettre("bq:flip:pin", detail("quitte")); });
      b.addEventListener("click", function () {
        var ouvert = !li.classList.contains("bq-flip__point--ouvert");
        points.forEach(function (q) { if (q) { q.li.classList.remove("bq-flip__point--ouvert"); q.b.setAttribute("aria-expanded", "false"); } });
        li.classList.toggle("bq-flip__point--ouvert", ouvert);
        b.setAttribute("aria-expanded", String(ouvert));
        emettre("bq:flip:pin", detail("clic"));
      });
      listePins.appendChild(li);
      return { li: li, b: b, id: p.id != null ? String(p.id) : null };
    });
    if (!points.length) listePins.remove();

    // Un autre élément (ligne de produit, point chaud) désigne un pin.
    function surActif(e) {
      var d = e.detail || {};
      points.forEach(function (q, i) {
        if (!q) return;
        // composants/points-chauds : un seul point actif à la fois, désigné par son index (-1 = aucun)
        if (e.type === "bq:points:actif") { q.li.classList.toggle("bq-flip__point--chaud", d.index === i); return; }
        var vise = d.id != null && q.id != null ? q.id === String(d.id) : d.index === i;
        if (vise) q.li.classList.toggle("bq-flip__point--chaud", d.actif !== false);
      });
    }

    var parent = hote || document.body;
    var hoteMarque = false;
    if (hote && getComputedStyle(hote).position === "static") { hote.classList.add("bq-flip-hote"); hoteMarque = true; }
    var focusAvant = document.activeElement;
    var visAvant = img.style.visibility;
    var g0 = geometrie(img);
    var ratio = g0.ratio || 1;
    parent.appendChild(calque);

    function dimensionner() {
      var z = zone.getBoundingClientRect();
      var h = Math.max(160, Math.min(z.height, z.width / ratio));
      cadre.style.height = h + "px";
      cadre.style.width = h * ratio + "px";
    }
    // Rectangle final du cadre, calculé depuis la mise en page (jamais faussé par un transform en cours).
    function rectCadre() {
      var z = zone.getBoundingClientRect(), w = cadre.offsetWidth, h = cadre.offsetHeight;
      return { left: z.left + (z.width - w) / 2, top: z.top + (z.height - h) / 2, width: w, height: h };
    }
    function pose(g) {
      var b = rectCadre();
      var s = g.D.height / b.height;
      var tx = g.D.left - b.left, ty = (g.D.top + g.D.height) - (b.top + b.height);
      var haut = Math.max(0, g.a.top - g.D.top) / s, gauche = Math.max(0, g.a.left - g.D.left) / s;
      var droite = Math.max(0, (g.D.left + g.D.width) - (g.a.left + g.a.width)) / s;
      var bas = Math.max(0, (g.D.top + g.D.height) - (g.a.top + g.a.height)) / s;
      return {
        transform: "translate3d(" + tx.toFixed(2) + "px," + ty.toFixed(2) + "px,0) scale(" + s.toFixed(5) + ")",
        clip: "inset(" + haut.toFixed(2) + "px " + droite.toFixed(2) + "px " + bas.toFixed(2) + "px " + gauche.toFixed(2) + "px round " + (g.rayon / s).toFixed(2) + "px)"
      };
    }
    var REPOS = "inset(0px 0px 0px 0px round 0px)";

    dimensionner();
    if (!sansAnim && g0.visible) {
      var depart = pose(g0);
      cadre.style.transform = depart.transform;
      cadre.style.clipPath = depart.clip;
      void cadre.offsetWidth; // la pose de départ est prise en compte avant la transition
      cadre.classList.add("bq-flip__cadre--anime");
      cadre.style.transform = "none";
      cadre.style.clipPath = REPOS;
    }
    img.style.visibility = "hidden";
    calque.classList.add("bq-flip--ouvert");

    // Image plus grande : chargée à part, posée une fois décodée (jamais de saut pendant le trajet).
    var prechargee = null;
    var minuteurGrand = 0;
    if (grand && grand !== image.src) {
      prechargee = new Image();
      prechargee.onload = function () {
        minuteurGrand = setTimeout(function () { if (!ferme) image.src = grand; }, sansAnim ? 0 : 1000);
      };
      prechargee.src = grand;
    }

    var ferme = false;
    var minuteurFin = 0;
    function focusables() { return Array.prototype.slice.call(calque.querySelectorAll("button:not([disabled]), a[href]")); }
    function surTouche(e) {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fermer(); return; }
      if (e.key !== "Tab" || hote) return;
      var f = focusables();
      if (!f.length) return;
      var premier = f[0], dernier = f[f.length - 1];
      if (!calque.contains(document.activeElement)) { e.preventDefault(); premier.focus(); }
      else if (e.shiftKey && document.activeElement === premier) { e.preventDefault(); dernier.focus(); }
      else if (!e.shiftKey && document.activeElement === dernier) { e.preventDefault(); premier.focus(); }
    }
    function surClic(e) { if (e.target === fond || e.target === zone) fermer(); }
    function bloquer(e) { if (!hote) e.preventDefault(); } // plein écran : la page ne défile pas dessous
    function surRedim() { if (!ferme) dimensionner(); }

    document.addEventListener("keydown", surTouche, true);
    calque.addEventListener("click", surClic);
    bouton.addEventListener("click", fermerSansArg);
    calque.addEventListener("wheel", bloquer, { passive: false });
    calque.addEventListener("touchmove", bloquer, { passive: false });
    window.addEventListener("resize", surRedim);
    document.addEventListener("bq:look:actif", surActif);
    document.addEventListener("bq:points:actif", surActif);
    try { bouton.focus({ preventScroll: true }); } catch (e) { bouton.focus(); }
    emettre("bq:flip:ouvre", { titre: titre || "", image: image.src });

    function fermerSansArg() { fermer(); }
    function fin() {
      clearTimeout(minuteurFin);
      cadre.removeEventListener("transitionend", surFinTransition);
      calque.remove();
      if (hoteMarque) hote.classList.remove("bq-flip-hote");
      img.style.visibility = visAvant;
      if (courant === instance) courant = null;
      if (focusAvant && focusAvant.isConnected && focusAvant.focus) {
        try { focusAvant.focus({ preventScroll: true }); } catch (e) { focusAvant.focus(); }
      }
      emettre("bq:flip:ferme", { titre: titre || "" });
    }
    function surFinTransition(e) { if (e.target === cadre && e.propertyName === "transform") fin(); }
    function fermer(immediat) {
      if (ferme) return;
      ferme = true;
      clearTimeout(minuteurGrand);
      if (prechargee) prechargee.onload = null;
      document.removeEventListener("keydown", surTouche, true);
      calque.removeEventListener("click", surClic);
      bouton.removeEventListener("click", fermerSansArg);
      calque.removeEventListener("wheel", bloquer);
      calque.removeEventListener("touchmove", bloquer);
      window.removeEventListener("resize", surRedim);
      document.removeEventListener("bq:look:actif", surActif);
      document.removeEventListener("bq:points:actif", surActif);
      calque.classList.remove("bq-flip--ouvert");
      listePins.style.visibility = "hidden";
      var g = img.isConnected ? geometrie(img) : null;
      if (immediat === true || reduit() || !g || !g.visible) { fin(); return; }
      var retour = pose(g);
      cadre.classList.add("bq-flip__cadre--anime");
      cadre.addEventListener("transitionend", surFinTransition);
      cadre.style.transform = retour.transform;
      cadre.style.clipPath = retour.clip;
      minuteurFin = setTimeout(fin, 1300); // filet : la transition peut ne pas se terminer (onglet caché)
    }

    var instance = { fermer: fermer, calque: calque, source: source };
    courant = instance;
    return instance;
  }

  function fermerCourant() { if (courant) courant.fermer(); }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var elements = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-flip]"));
    if (racine.matches && racine.matches("[data-bq-flip]")) elements.unshift(racine);
    var defaire = [];

    elements.forEach(function (el) {
      if (el.bqFlipDefaire) { defaire.push(el.bqFlipDefaire); return; } // déjà prêt : ce handle sait aussi le défaire
      var natif = /^(A|BUTTON)$/.test(el.tagName);
      var poses = [];
      if (!natif) {
        // Une simple <img> (ou une figure) devient un bouton utilisable au clavier.
        [["tabindex", "0"], ["role", "button"]].forEach(function (p) {
          if (!el.hasAttribute(p[0])) { el.setAttribute(p[0], p[1]); poses.push(p[0]); }
        });
        if (!el.hasAttribute("aria-label")) {
          var im = imageDe(el), alt = im && im.getAttribute("alt");
          el.setAttribute("aria-label", alt ? "Agrandir : " + alt : "Agrandir l'image");
          poses.push("aria-label");
        }
      }
      function clic(e) { e.preventDefault(); ouvrir(el, options); }
      function touche(e) {
        if (natif || (e.key !== "Enter" && e.key !== " ")) return;
        e.preventDefault();
        ouvrir(el, options);
      }
      el.addEventListener("click", clic);
      el.addEventListener("keydown", touche);
      el.bqFlipDefaire = function () {
        if (!el.bqFlipDefaire) return;
        el.removeEventListener("click", clic);
        el.removeEventListener("keydown", touche);
        poses.forEach(function (a) { el.removeAttribute(a); });
        el.bqFlipDefaire = null;
      };
      defaire.push(el.bqFlipDefaire);
    });

    return {
      ouvrir: function (el, o) {
        var fusion = {}, k;
        for (k in options) fusion[k] = options[k];
        for (k in (o || {})) fusion[k] = o[k];
        return ouvrir(el, fusion);
      },
      fermer: fermerCourant,
      destroy: function () {
        if (courant && (racine === document || elements.indexOf(courant.source) > -1 || (racine.contains && racine.contains(courant.calque)))) courant.fermer(true);
        defaire.forEach(function (f) { f(); });
        defaire = [];
      }
    };
  }

  BQ.flip = { init: init, ouvrir: ouvrir, fermer: fermerCourant };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
