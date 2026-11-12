/* Mots nets : découpe un texte en mots et les fait sortir du flou selon une progression.
   Deux modes : « net » (chaque mot monte en sortant du flou) et « ecrit » (le paragraphe
   s'écrit mot par mot, de pâle et flou à net).
   API : BQ.motsNets.init(racine?, { mode, pilote, sortie, decalage, gain, montee, flou, debut, fin })
         -> { destroy, progres(p, sortie?) } */
(function () {
  var BQ = (window.BQ = window.BQ || {});

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function seg(p, a, b) { return a === b ? (p >= b ? 1 : 0) : clamp((p - a) / (b - a)); }
  function nombre(v, repli) { v = parseFloat(v); return isNaN(v) ? repli : v; }

  function creer(el, o) {
    function lire(nom, cle, repli) {
      return nombre(o[cle] != null ? o[cle] : el.getAttribute("data-bq-mots-nets-" + nom), repli);
    }
    var mode = o.mode || el.getAttribute("data-bq-mots-nets") || "net";
    if (mode !== "ecrit") mode = "net";
    var externe = (o.pilote || el.getAttribute("data-bq-pilote")) === "externe" || el.hasAttribute("data-bq-scene-piece");
    var avecSortie = o.sortie != null ? !!o.sortie : el.hasAttribute("data-bq-mots-nets-sortie");
    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var inerte = { el: el, destroy: function () { delete el.bqPilote; }, progres: function () {} };

    // Mouvement réduit : on ne découpe rien, le texte reste tel quel.
    if (reduit) { el.bqPilote = { progres: function () {} }; return inerte; }
    if (el.querySelector(".bq-mots-nets__vue")) return inerte; // déjà découpé

    /* Découpe accessible : le texte d'origine reste dans un calque réservé aux lecteurs
       d'écran, les mots animés sont une copie décorative (aria-hidden). */
    var origine = el.innerHTML;
    var texte = el.textContent.replace(/\s+/g, " ").trim();
    var vue = document.createElement("span");
    vue.className = "bq-mots-nets__vue";
    vue.setAttribute("aria-hidden", "true");
    while (el.firstChild) vue.appendChild(el.firstChild);
    var mots = [];
    (function decouper(noeud) {
      Array.prototype.slice.call(noeud.childNodes).forEach(function (n) {
        if (n.nodeType === 1) { decouper(n); return; }
        if (n.nodeType !== 3) return;
        var frag = document.createDocumentFragment();
        n.nodeValue.split(/(\s+)/).forEach(function (bout) {
          if (!bout) return;
          if (/^\s+$/.test(bout)) { frag.appendChild(document.createTextNode(" ")); return; }
          var m = document.createElement("span");
          m.className = "bq-mots-nets__mot";
          m.textContent = bout;
          frag.appendChild(m);
          mots.push(m);
        });
        n.parentNode.replaceChild(frag, n);
      });
    })(vue);
    // Un lien resterait atteignable au clavier dans un calque caché aux lecteurs d'écran.
    Array.prototype.forEach.call(vue.querySelectorAll("a, button"), function (a) { a.setAttribute("tabindex", "-1"); });
    var lu = document.createElement("span");
    lu.className = "bq-mots-nets__lu";
    lu.textContent = texte;
    el.appendChild(lu);
    el.appendChild(vue);
    el.classList.add("bq-mots-nets--pret", "bq-mots-nets--" + mode);

    var n = mots.length;
    var net = mode === "net";
    var decalage = lire("decalage", "decalage", 0.08);
    // 1,6 suffit jusqu'à 8 mots ; au-delà le gain s'allonge pour que le dernier mot arrive aussi.
    var gain = Math.max(lire("gain", "gain", 1.6), 1 + (n - 1) * decalage);
    var etalement = lire("etalement", "etalement", 1.2);
    var gainEcrit = Math.max(lire("gain", "gain", 2.2), 1 + etalement);
    var montee = lire("montee", "montee", 30);
    var envol = lire("envol", "envol", 60);
    var flou = lire("flou", "flou", net ? 12 : 6);
    var flouSortie = lire("flou-sortie", "flouSortie", net ? 14 : 10);
    var pale = lire("pale", "pale", 0.15);
    var debut = lire("debut", "debut", 0.9);
    var fin = lire("fin", "fin", 0.5);
    var etat = [];

    function rendre(p, s) {
      p = clamp(+p || 0);
      s = clamp(+s || 0);
      for (var i = 0; i < n; i++) {
        var k = net ? clamp(p * gain - i * decalage) : clamp(p * gainEcrit - (i / n) * etalement);
        var cle = k.toFixed(3) + "|" + s.toFixed(3);
        if (etat[i] === cle) continue;
        etat[i] = cle;
        var st = mots[i].style, f, op;
        if (net) {
          f = (1 - k) * flou + s * flouSortie;
          op = k * (1 - s);
          st.transform = "translate3d(0," + ((1 - k) * montee - s * envol).toFixed(2) + "px,0)";
        } else {
          f = (1 - k) * flou + s * flouSortie;
          op = (pale + (1 - pale) * k) * (1 - s);
        }
        st.opacity = op.toFixed(3);
        st.filter = f > 0.05 ? "blur(" + f.toFixed(2) + "px)" : "none";
      }
    }

    // Seule : la pièce suit sa propre traversée de l'écran (lissée), sans écouteur de scroll.
    var raf = 0, io = null, aLecran = false, cible = 0, lisse = -1, sCible = 0, sLisse = 0, dernier = 0;
    function image(t) {
      raf = requestAnimationFrame(image);
      var dt = Math.min(64, dernier ? t - dernier : 16.7);
      dernier = t;
      var r = el.getBoundingClientRect(), vh = window.innerHeight;
      var centre = (r.top + r.height / 2) / vh;
      cible = seg(centre, debut, fin);
      sCible = avecSortie ? seg(centre, 0.3, 0.08) : 0;
      if (lisse < 0) { lisse = cible; sLisse = sCible; }
      else {
        var f = 1 - Math.pow(0.86, dt / 16.7);
        lisse += (cible - lisse) * f; sLisse += (sCible - sLisse) * f;
        if (Math.abs(cible - lisse) < 0.0005) lisse = cible;
        if (Math.abs(sCible - sLisse) < 0.0005) sLisse = sCible;
      }
      rendre(lisse, sLisse);
    }
    function ajuster() {
      var tourne = aLecran && !document.hidden;
      if (tourne && !raf) { dernier = 0; raf = requestAnimationFrame(image); }
      else if (!tourne && raf) { cancelAnimationFrame(raf); raf = 0; }
    }

    rendre(0, 0);
    if (!externe) {
      document.addEventListener("visibilitychange", ajuster);
      if ("IntersectionObserver" in window) {
        io = new IntersectionObserver(function (es) { aLecran = es[es.length - 1].isIntersecting; ajuster(); }, { rootMargin: "20% 0px 20% 0px" });
        io.observe(el);
      } else { aLecran = true; ajuster(); }
    }

    el.bqPilote = { progres: rendre };
    return {
      el: el,
      progres: rendre,
      destroy: function () {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        if (io) io.disconnect();
        document.removeEventListener("visibilitychange", ajuster);
        el.innerHTML = origine;
        el.classList.remove("bq-mots-nets--pret", "bq-mots-nets--net", "bq-mots-nets--ecrit");
        delete el.bqPilote;
      }
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var els = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-mots-nets]"));
    if (racine.nodeType === 1 && racine.matches("[data-bq-mots-nets]")) els.unshift(racine);
    var instances = els.map(function (el) { return creer(el, options); });
    return {
      instances: instances,
      progres: function (p, s) { instances.forEach(function (i) { i.progres(p, s); }); },
      destroy: function () { instances.forEach(function (i) { i.destroy(); }); instances = []; }
    };
  }

  BQ.motsNets = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
