/* Horaires : met en avant le jour courant et calcule « Ouvert, ferme à … » / « Fermé, ouvre … ».
   L'heure est lue dans le fuseau du commerce (data-bq-horaires-fuseau, Europe/Paris par défaut),
   pas dans celui du visiteur. Les plages viennent des attributs, le texte affiché reste celui
   du HTML. Une plage qui finit après minuit s'écrit 19:00-01:00.
   Photo de façade facultative (.bq-horaires__cadre) : point d'intérêt lu dans data-bq-point,
   fondu au chargement, teinte gardée si le fichier manque.
   API : BQ.horaires.init(racine?, { fuseau, maintenant }) -> { destroy }
         BQ.horaires.calculer(plages, instant) -> { ouvert, fin } | { ouvert, debut, dansJours } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var JOUR = 1440, SEMAINE = 10080;
  var JOURS = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

  function minutes(hhmm) {
    var m = /^(\d{1,2})[:h](\d{2})?$/.exec(hhmm.trim());
    return m ? Number(m[1]) * 60 + Number(m[2] || 0) : NaN;
  }

  /* "12:00-14:30,19:00-22:00" pour le jour n (1 = lundi) -> [[debut, fin], …] en minutes depuis lundi 0 h. */
  function lirePlages(jour, texte) {
    return (texte || "").split(",").map(function (p) {
      var bornes = p.split("-");
      if (bornes.length !== 2) return null;
      var d = minutes(bornes[0]), f = minutes(bornes[1]);
      if (isNaN(d) || isNaN(f)) return null;
      if (f <= d) f += JOUR;
      var base = (jour - 1) * JOUR;
      return [base + d, base + f];
    }).filter(Boolean);
  }

  /* instant = { jour: 1..7, minutes: 0..1439 } */
  function calculer(plages, instant) {
    var t = (instant.jour - 1) * JOUR + instant.minutes;
    var i, p;
    for (i = 0; i < plages.length; i++) {
      p = plages[i];
      if ((t >= p[0] && t < p[1]) || (t + SEMAINE >= p[0] && t + SEMAINE < p[1])) return { ouvert: true, fin: p[1] % JOUR };
    }
    var mieux = null;
    for (i = 0; i < plages.length; i++) {
      var attente = (plages[i][0] - t + SEMAINE) % SEMAINE;
      if (mieux === null || attente < mieux.attente) mieux = { attente: attente, debut: plages[i][0] };
    }
    if (!mieux) return null;
    var jourDebut = Math.floor(mieux.debut / JOUR) + 1;
    return { ouvert: false, debut: mieux.debut % JOUR, jour: jourDebut, dansJours: Math.floor((instant.minutes + mieux.attente) / JOUR) };
  }

  function heure(m) {
    var h = Math.floor(m / 60) % 24, r = m % 60;
    return h + " h" + (r ? " " + (r < 10 ? "0" + r : r) : "");
  }

  function instantDans(fuseau) {
    try {
      var parts = new Intl.DateTimeFormat("en-GB", { timeZone: fuseau, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
      var v = {};
      parts.forEach(function (p) { v[p.type] = p.value; });
      return { jour: JOURS[v.weekday], minutes: (Number(v.hour) % 24) * 60 + Number(v.minute) };
    } catch (e) {
      var d = new Date();
      return { jour: d.getDay() || 7, minutes: d.getHours() * 60 + d.getMinutes() };
    }
  }

  /* Suit une photo dans son cadre : data-bq-etat="attente|charge|echec" sur le cadre, point
     d'intérêt lu dans data-bq-point. Renvoie la fonction de nettoyage. */
  function suivre(cadre, apres) {
    var media = cadre.querySelector("img, video");
    if (!media) return null;
    var video = media.tagName === "VIDEO";
    var point = media.getAttribute("data-bq-point") || cadre.getAttribute("data-bq-point");
    if (point) media.style.objectPosition = point;
    function charge() { cadre.setAttribute("data-bq-etat", "charge"); if (apres) apres(media); }
    function echec() { cadre.setAttribute("data-bq-etat", "echec"); if (apres) apres(null); }
    var evt = video ? "loadeddata" : "load";
    media.addEventListener(evt, charge);
    media.addEventListener("error", echec);
    if (video || (media.complete && media.naturalWidth)) charge();
    else if (media.complete && media.getAttribute("src")) echec();
    else cadre.setAttribute("data-bq-etat", "attente");
    return function () {
      media.removeEventListener(evt, charge);
      media.removeEventListener("error", echec);
      cadre.removeAttribute("data-bq-etat");
      if (point) media.style.objectPosition = "";
    };
  }

  function monter(bloc, options) {
    var photos = Array.prototype.map.call(bloc.querySelectorAll(".bq-horaires__cadre"), function (c) { return suivre(c); }).filter(Boolean);
    var fuseau = options.fuseau || bloc.getAttribute("data-bq-horaires-fuseau") || "Europe/Paris";
    var lignes = Array.prototype.slice.call(bloc.querySelectorAll("[data-bq-horaires-jour]"));
    var statut = bloc.querySelector(".bq-horaires__statut");
    var texte = statut && (statut.querySelector(".bq-horaires__statut-texte") || statut);
    var plages = [], noms = {};
    lignes.forEach(function (l) {
      var n = Number(l.getAttribute("data-bq-horaires-jour"));
      var dt = l.querySelector("dt");
      if (dt) noms[n] = dt.textContent.trim().toLowerCase();
      plages = plages.concat(lirePlages(n, l.getAttribute("data-bq-horaires-plages")));
    });
    var etiquette = document.createElement("span");
    etiquette.className = "bq-horaires__auj";
    etiquette.textContent = bloc.getAttribute("data-bq-horaires-aujourdhui") || "aujourd'hui";
    // Une espace avant l'étiquette : sans elle un lecteur d'écran lit « Jeudiaujourd'hui ».
    var enveloppe = document.createElement("span");
    enveloppe.appendChild(document.createTextNode(" "));
    enveloppe.appendChild(etiquette);

    function maj() {
      var instant = typeof options.maintenant === "function" ? options.maintenant() : instantDans(fuseau);
      lignes.forEach(function (l) {
        var courant = Number(l.getAttribute("data-bq-horaires-jour")) === instant.jour;
        l.classList.toggle("bq-horaires__jour--courant", courant);
        var dt = l.querySelector("dt");
        if (courant && dt && enveloppe.parentNode !== dt) dt.appendChild(enveloppe);
      });
      var r = calculer(plages, instant);
      bloc.classList.toggle("bq-horaires--ouvert", !!(r && r.ouvert));
      bloc.classList.toggle("bq-horaires--ferme", !!(r && !r.ouvert));
      if (!statut) return;
      statut.hidden = !r;
      if (!r) return;
      if (r.ouvert) texte.textContent = "Ouvert, ferme à " + heure(r.fin);
      else {
        var quand = r.dansJours === 0 ? "" : r.dansJours === 1 ? "demain " : (noms[r.jour] ? noms[r.jour] + " " : "");
        texte.textContent = "Fermé, ouvre " + quand + "à " + heure(r.debut);
      }
    }

    function auRetour() { if (!document.hidden) maj(); }
    maj();
    var minuteur = setInterval(function () { if (!document.hidden) maj(); }, 30000);
    document.addEventListener("visibilitychange", auRetour);

    return function () {
      clearInterval(minuteur);
      document.removeEventListener("visibilitychange", auRetour);
      photos.forEach(function (n) { n(); });
      if (enveloppe.parentNode) enveloppe.parentNode.removeChild(enveloppe);
      lignes.forEach(function (l) { l.classList.remove("bq-horaires__jour--courant"); });
      bloc.classList.remove("bq-horaires--ouvert", "bq-horaires--ferme");
      if (statut) statut.hidden = true;
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var blocs = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-horaires]"));
    if (racine.matches && racine.matches("[data-bq-horaires]")) blocs.unshift(racine);
    var nettoyages = blocs.map(function (b) { return monter(b, options); });
    return { destroy: function () { nettoyages.forEach(function (n) { n(); }); } };
  }

  BQ.horaires = { init: init, calculer: calculer, lirePlages: lirePlages };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
