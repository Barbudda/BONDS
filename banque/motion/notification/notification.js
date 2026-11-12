/* Notifications empilées : entrée en ressort, minuteur mis en pause au survol et au focus,
   glisser pour fermer (Pointer Events), Échap, zone aria-live="polite".
   Zone : <div data-bq-notification="bas-droite"></div> dans le HTML (créée à la volée sinon).
   API : BQ.notification.init(racine?, { duree, max, seuil }) -> { destroy, afficher, toutFermer }
         BQ.notification.afficher({ type, titre, texte, duree }) -> { fermer }
   Déclencheur sans code : <button data-bq-notifie="succes" data-bq-notifie-titre="…"
                                   data-bq-notifie-texte="…"> */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var ICONES = {
    succes: '<circle cx="10" cy="10" r="7.5"/><path d="M6.6 10.3l2.3 2.3 4.5-4.9"/>',
    erreur: '<circle cx="10" cy="10" r="7.5"/><path d="M10 6.2v4.6M10 13.6v.2"/>',
    info: '<circle cx="10" cy="10" r="7.5"/><path d="M10 9.2v4.6M10 6.4v.2"/>'
  };
  var CROIX = '<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>';
  var zoneParDefaut = null;

  function nombre(el, attr, repli) {
    var v = parseFloat(el.getAttribute(attr));
    return isNaN(v) ? repli : v;
  }
  function choisir(a, b) { return a != null ? a : b; }
  function reduit() {
    return !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function creerZone(el, options) {
    options = options || {};
    var dureeDefaut = nombre(el, "data-bq-notification-duree", choisir(options.duree, 5000));
    var max = Math.max(1, Math.round(nombre(el, "data-bq-notification-max", choisir(options.max, 4))));
    var seuil = nombre(el, "data-bq-notification-seuil", choisir(options.seuil, 90));
    var cartes = [];        // { el, type, reste, depuis, minuteur, ferme }
    var enPause = false;
    var survol = false, focus = false;

    el.classList.add("bq-notification");
    if (!el.hasAttribute("role")) el.setAttribute("role", "region");
    if (!el.hasAttribute("aria-label")) el.setAttribute("aria-label", "Notifications");
    el.setAttribute("aria-live", "polite");
    el.setAttribute("aria-relevant", "additions");

    // --- Minuteurs ---
    function armer(c) {
      if (c.ferme || c.reste <= 0 || enPause) return;
      c.depuis = Date.now();
      c.minuteur = window.setTimeout(function () { fermer(c, 0); }, c.reste);
    }
    function suspendre(c) {
      if (!c.minuteur) return;
      window.clearTimeout(c.minuteur);
      c.minuteur = 0;
      c.reste = Math.max(600, c.reste - (Date.now() - c.depuis));
    }
    function majPause() {
      var doit = survol || focus || document.hidden;
      if (doit === enPause) return;
      enPause = doit;
      cartes.forEach(enPause ? suspendre : armer);
    }

    // --- Glissement des voisines (FLIP) quand la pile change ---
    function reorganiser(mutation) {
      if (reduit() || !el.animate) { mutation(); return; }
      // La position d'avant est rangée sur chaque carte : la mutation peut en ajouter ou en retirer.
      cartes.forEach(function (c) { c.avant = c.el.isConnected ? c.el.getBoundingClientRect().top : null; });
      mutation();
      cartes.forEach(function (c) {
        var avant = c.avant;
        c.avant = null;
        if (avant == null || !c.el.isConnected || c.ferme) return;
        var ecart = avant - c.el.getBoundingClientRect().top;
        if (Math.abs(ecart) < 1) return;
        c.el.animate(
          [{ transform: "translate3d(0," + ecart + "px,0)" }, { transform: "translate3d(0,0,0)" }],
          { duration: 320, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }
        );
      });
    }

    function retirer(c) {
      window.clearTimeout(c.finSortie);
      var avaitFocus = c.el.contains(document.activeElement);
      var i = cartes.indexOf(c);
      reorganiser(function () {
        if (c.el.parentNode) c.el.parentNode.removeChild(c.el);
        if (i > -1) cartes.splice(i, 1);
      });
      if (avaitFocus) {
        // Le focus ne tombe pas dans le vide : il passe à la notification voisine.
        var voisine = cartes[Math.min(i, cartes.length - 1)];
        var bouton = voisine && voisine.el.querySelector(".bq-notification__fermer");
        if (bouton) bouton.focus();
        else { focus = false; majPause(); }
      }
    }

    function fermer(c, direction) {
      if (c.ferme) return;
      c.ferme = true;
      window.clearTimeout(c.minuteur);
      c.minuteur = 0;
      c.el.classList.remove("bq-notification__carte--glisse", "bq-notification__carte--entre");
      c.el.classList.add("bq-notification__carte--sort");
      c.el.style.opacity = "";
      if (direction && !reduit()) c.el.style.transform = "translate3d(" + (direction * 110) + "%,0,0)";
      c.finSortie = window.setTimeout(function () { retirer(c); }, 240);
    }

    // --- Glisser pour fermer ---
    function brancherGlissement(c) {
      var x0 = 0, dx = 0, t0 = 0, id = null, glisse = false;

      function surAppui(e) {
        if (c.ferme || (e.button && e.button !== 0)) return;
        if (e.target.closest && e.target.closest("button, a, input")) return;
        id = e.pointerId;
        x0 = e.clientX;
        dx = 0;
        t0 = Date.now();
        glisse = false;
      }
      function surMouvement(e) {
        if (id !== e.pointerId) return;
        dx = e.clientX - x0;
        if (!glisse) {
          if (Math.abs(dx) < 8) return;
          glisse = true;
          try { c.el.setPointerCapture(id); } catch (err) {}
          c.el.classList.add("bq-notification__carte--glisse");
        }
        c.el.style.transform = "translate3d(" + dx + "px,0,0)";
        c.el.style.opacity = String(Math.max(0.3, 1 - Math.abs(dx) / 260));
      }
      function surFin(e) {
        if (id !== e.pointerId) return;
        id = null;
        if (!glisse) return;
        glisse = false;
        var vitesse = Math.abs(dx) / Math.max(1, Date.now() - t0);   // px par ms
        var assez = e.type === "pointerup" && (Math.abs(dx) > seuil || (vitesse > 0.6 && Math.abs(dx) > 30));
        if (assez) { fermer(c, dx > 0 ? 1 : -1); return; }
        // Pas assez loin : la carte revient en place avec la transition en ressort.
        c.el.classList.remove("bq-notification__carte--glisse");
        c.el.style.transform = "";
        c.el.style.opacity = "";
      }
      c.el.addEventListener("pointerdown", surAppui);
      c.el.addEventListener("pointermove", surMouvement);
      c.el.addEventListener("pointerup", surFin);
      c.el.addEventListener("pointercancel", surFin);
    }

    function afficher(opts) {
      if (typeof opts === "string") opts = { texte: opts };
      opts = opts || {};
      var type = ICONES[opts.type] ? opts.type : "info";

      var carte = document.createElement("div");
      carte.className = "bq-notification__carte bq-notification__carte--" + type + " bq-notification__carte--entre";
      carte.innerHTML =
        '<svg class="bq-notification__icone" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
        ICONES[type] + "</svg>" +
        '<div class="bq-notification__corps"></div>' +
        '<button class="bq-notification__fermer" type="button" aria-label="Fermer la notification">' + CROIX + "</button>";
      var corps = carte.querySelector(".bq-notification__corps");
      // textContent partout : le titre et le texte ne sont jamais interprétés comme du HTML.
      if (opts.titre) {
        var titre = document.createElement("p");
        titre.className = "bq-notification__titre";
        titre.textContent = opts.titre;
        corps.appendChild(titre);
      }
      if (opts.texte) {
        var texte = document.createElement("p");
        texte.className = "bq-notification__texte";
        texte.textContent = opts.texte;
        corps.appendChild(texte);
      }

      // Une erreur reste affichée tant qu'on ne la ferme pas, sauf durée explicite.
      var duree = opts.duree != null ? opts.duree : (type === "erreur" ? 0 : dureeDefaut);
      var c = { el: carte, type: type, reste: duree, depuis: 0, minuteur: 0, finSortie: 0, ferme: false };

      reorganiser(function () {
        el.appendChild(carte);
        cartes.push(c);
      });
      // Lecture forcée de la mise en page pour que l'état de départ soit pris en compte,
      // puis on le retire : la transition CSS joue l'entrée (interruptible, contrairement
      // à une animation par images clés).
      void carte.offsetWidth;
      carte.classList.remove("bq-notification__carte--entre");

      carte.querySelector(".bq-notification__fermer").addEventListener("click", function () { fermer(c, 0); });
      brancherGlissement(c);
      armer(c);

      var ouvertes = cartes.filter(function (k) { return !k.ferme; });
      while (ouvertes.length > max) fermer(ouvertes.shift(), 0);

      return { fermer: function () { fermer(c, 0); } };
    }

    function surEntree() { survol = true; majPause(); }
    function surSortie() { survol = false; majPause(); }
    function surFocus() { focus = true; majPause(); }
    function surFocusPerdu(e) { if (!el.contains(e.relatedTarget)) { focus = false; majPause(); } }
    function surTouche(e) {
      if (e.key !== "Escape" && e.key !== "Esc") return;
      for (var i = 0; i < cartes.length; i++) {
        if (cartes[i].el.contains(document.activeElement)) { fermer(cartes[i], 0); break; }
      }
    }

    el.addEventListener("pointerenter", surEntree);
    el.addEventListener("pointerleave", surSortie);
    el.addEventListener("focusin", surFocus);
    el.addEventListener("focusout", surFocusPerdu);
    el.addEventListener("keydown", surTouche);
    document.addEventListener("visibilitychange", majPause);

    return {
      el: el,
      afficher: afficher,
      toutFermer: function () { cartes.slice().forEach(function (c) { fermer(c, 0); }); },
      demonter: function () {
        el.removeEventListener("pointerenter", surEntree);
        el.removeEventListener("pointerleave", surSortie);
        el.removeEventListener("focusin", surFocus);
        el.removeEventListener("focusout", surFocusPerdu);
        el.removeEventListener("keydown", surTouche);
        document.removeEventListener("visibilitychange", majPause);
        cartes.forEach(function (c) {
          window.clearTimeout(c.minuteur);
          window.clearTimeout(c.finSortie);
          if (c.el.parentNode) c.el.parentNode.removeChild(c.el);
        });
        cartes = [];
      }
    };
  }

  function zoneCourante() {
    if (zoneParDefaut && zoneParDefaut.el.isConnected) return zoneParDefaut;
    // Aucune zone dans le HTML : on en crée une. La première annonce peut alors échapper à
    // certains lecteurs d'écran, d'où le conseil de poser la zone dans le HTML.
    var el = document.createElement("div");
    el.setAttribute("data-bq-notification", "bas-droite");
    document.body.appendChild(el);
    zoneParDefaut = creerZone(el, {});
    zoneParDefaut.creee = true;
    return zoneParDefaut;
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var els = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-notification]"));
    if (racine.matches && racine.matches("[data-bq-notification]")) els.unshift(racine);
    var zones = els.map(function (el) { return creerZone(el, options); });
    if (zones.length && !(zoneParDefaut && zoneParDefaut.el.isConnected)) zoneParDefaut = zones[0];

    // Déclencheurs déclaratifs, par délégation : fonctionnent aussi pour du contenu ajouté après coup.
    function surClic(e) {
      var d = e.target.closest ? e.target.closest("[data-bq-notifie]") : null;
      if (!d || (racine !== document && !racine.contains(d))) return;
      var duree = parseFloat(d.getAttribute("data-bq-notifie-duree"));
      (zones[0] || zoneCourante()).afficher({
        type: d.getAttribute("data-bq-notifie") || "info",
        titre: d.getAttribute("data-bq-notifie-titre") || "",
        texte: d.getAttribute("data-bq-notifie-texte") || "",
        duree: isNaN(duree) ? undefined : duree
      });
    }
    document.addEventListener("click", surClic);

    return {
      afficher: function (opts) { return (zones[0] || zoneCourante()).afficher(opts); },
      toutFermer: function () { zones.forEach(function (z) { z.toutFermer(); }); },
      destroy: function () {
        document.removeEventListener("click", surClic);
        zones.forEach(function (z) {
          z.demonter();
          if (zoneParDefaut === z) zoneParDefaut = null;
        });
        zones = [];
      }
    };
  }

  BQ.notification = {
    init: init,
    afficher: function (opts) { return zoneCourante().afficher(opts); },
    toutFermer: function () { if (zoneParDefaut) zoneParDefaut.toutFermer(); }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
