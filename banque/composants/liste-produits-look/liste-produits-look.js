/* Liste « dans ce look » : lignes produit, choix d'option, ajout un par un ou groupé.
   La pièce ne fait aucun paiement et ne garde rien : elle s'arrête à l'évènement bq:panier:ajout.
   API : BQ.look.init(racine?, options?) -> { destroy, rafraichir, rejouer, completer, articles }
   Émet sur la racine (remonte) :
     bq:panier:ajout { articles: [{ id, nom, option, prix, quantite, url, image }], source: "ligne" | "look",
                       remise, attendre(promesse) }   (attendre : la ligne reste en chargement jusqu'à la réponse)
     bq:look:actif   { id, index, actif }             (survol ou focus d'une ligne, pour allumer un pin)
   Écoute sur document : bq:flip:pin { id | index, action } et bq:points:actif { index, epingle }. */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var instances = typeof WeakMap === "function" ? new WeakMap() : null;
  var compteur = 0;

  var DEFAUTS = {
    remise: 10,          // % retiré du total quand le look est pris en entier (0 = pas de prix barré)
    devise: "EUR",
    langue: "fr-FR",
    feuille: 750,        // sous cette largeur de fenêtre, le choix d'option devient une feuille du bas
    delai: 600,          // durée de l'état « chargement » quand personne ne répond à l'évènement (ms)
    libelle: "Option",
    ecoute: "",          // sélecteur : n'écouter que les pins venus de cet élément
    textes: {
      pied: "Compléter le look",
      completer: "Ajouter le look complet",
      complet: "Le look complet est dans votre sélection",
      ajouter: "Ajouter",
      manque: "Choisissez une option pour : ",
      ajoute: "Ajouté à votre sélection : ",
      erreur: "Ajout impossible pour le moment : ",
      fermer: "Fermer"
    }
  };
  var IC = {
    plus: '<svg class="bq-look__ic-plus" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M8 2.5v11M2.5 8h11"/></svg>',
    tour: '<svg class="bq-look__ic-tour" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M9 2a7 7 0 1 1-7 7"/></svg>',
    coche: '<svg class="bq-look__ic-coche" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 9.5l3.5 3.5 7.5-8"/></svg>',
    croix: '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2.5 2.5l9 9M11.5 2.5l-9 9"/></svg>'
  };

  function reduit() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function deux(i) { return (i < 9 ? "0" : "") + (i + 1); }

  function lireOptions(el, options) {
    var o = {}, k, t = {};
    for (k in DEFAUTS) o[k] = DEFAUTS[k];
    for (k in DEFAUTS.textes) t[k] = DEFAUTS.textes[k];
    function attr(n) { return el.getAttribute("data-bq-look-" + n); }
    ["remise", "feuille", "delai"].forEach(function (c) { var v = parseFloat(attr(c)); if (!isNaN(v)) o[c] = v; });
    ["devise", "langue", "libelle", "ecoute"].forEach(function (c) { if (attr(c)) o[c] = attr(c); });
    for (k in (options || {})) {
      if (k === "textes") { for (var j in options.textes) t[j] = options.textes[j]; }
      else o[k] = options[k];
    }
    o.textes = t;
    o.remise = Math.max(0, Math.min(90, o.remise));
    return o;
  }

  function creer(el, options) {
    var o = lireOptions(el, options);
    var uid = ++compteur;
    var detruit = false;
    var lignes = [];
    var minuteurs = [];
    var defaire = [];
    function ecoute(cible, type, fn, opt) { cible.addEventListener(type, fn, opt); defaire.push(function () { cible.removeEventListener(type, fn, opt); }); }
    function plusTard(fn, ms) { var id = setTimeout(function () { if (!detruit) fn(); }, ms); minuteurs.push(id); return id; }

    var format;
    function prixTexte(v) {
      if (v == null || isNaN(v)) return "";
      try {
        format = format || {};
        var entier = Math.round(v) === v, cle = entier ? "e" : "d";
        format[cle] = format[cle] || new Intl.NumberFormat(o.langue, { style: "currency", currency: o.devise, minimumFractionDigits: entier ? 0 : 2, maximumFractionDigits: entier ? 0 : 2 });
        return format[cle].format(v);
      } catch (e) { return v + " " + o.devise; }
    }

    var mq = window.matchMedia("(max-width: " + (o.feuille - 1) + "px)");
    function enFeuille() { return mq.matches; }

    // --- Pied ------------------------------------------------------------------------------------
    var pied = el.querySelector(".bq-look__pied"), piedCree = false;
    if (!pied) { pied = document.createElement("div"); pied.className = "bq-look__pied"; el.appendChild(pied); piedCree = true; }
    var piedAvant = pied.innerHTML;
    pied.innerHTML =
      '<p class="bq-look__total"><span class="bq-look__total-nom"></span>' +
      '<span class="bq-look__barre"><span class="bq-look__sr">Prix séparé : </span><span></span></span>' +
      '<span class="bq-look__groupe"><span class="bq-look__sr">Prix groupé : </span><span></span></span></p>' +
      '<button type="button" class="bq-look__completer"><span></span></button>' +
      '<p class="bq-look__message" role="status"></p>';
    pied.querySelector(".bq-look__total-nom").textContent = o.textes.pied;
    var elBarre = pied.querySelector(".bq-look__barre"), elGroupe = pied.querySelector(".bq-look__groupe");
    var btnCompleter = pied.querySelector(".bq-look__completer"), elMessage = pied.querySelector(".bq-look__message");
    function dire(texte) { elMessage.textContent = texte || ""; }

    // --- Lignes ------------------------------------------------------------------------------------
    function lireVariantes(li) {
      var brut = null, libelle = li.getAttribute("data-bq-look-libelle") || "";
      var script = li.querySelector('script[type="application/json"]');
      try {
        if (script) brut = JSON.parse(script.textContent);
        else if (li.getAttribute("data-bq-look-options")) brut = JSON.parse(li.getAttribute("data-bq-look-options"));
      } catch (e) { brut = null; }
      if (brut && !Array.isArray(brut)) { libelle = brut.libelle || libelle; brut = brut.options; }
      var liste = (Array.isArray(brut) ? brut : []).map(function (v) {
        if (v == null) return null;
        if (typeof v !== "object") return { nom: String(v), valeur: String(v), prix: NaN, epuise: false };
        var nom = v.nom != null ? String(v.nom) : String(v.valeur);
        return { nom: nom, valeur: v.valeur != null ? String(v.valeur) : nom, prix: v.prix != null ? parseFloat(v.prix) : NaN, epuise: !!v.epuise };
      }).filter(Boolean);
      return { libelle: libelle || o.libelle, options: liste };
    }
    function prixCourant(l) {
      var op = l.choix >= 0 ? l.options[l.choix] : null;
      return op && !isNaN(op.prix) ? op.prix : l.prix;
    }
    function article(l) {
      var op = l.choix >= 0 ? l.options[l.choix] : null, p = prixCourant(l);
      return {
        id: l.id, nom: l.nom, option: op ? op.nom : null, prix: isNaN(p) ? null : p, quantite: 1,
        url: l.nomEl && l.nomEl.href ? l.nomEl.href : "",
        image: l.img ? (l.img.currentSrc || l.img.src || "") : ""
      };
    }
    function estPret(l) { return !l.options.length || (l.choix >= 0 && (l.confirme || l.ouvert)); }

    function preparer(li, i) {
      var v = lireVariantes(li);
      var nomEl = li.querySelector(".bq-look__nom"), vignette = li.querySelector(".bq-look__vignette");
      var l = {
        li: li, i: i,
        id: li.getAttribute("data-bq-look-id") || "article-" + (i + 1),
        pin: li.getAttribute("data-bq-look-pin"),
        prix: parseFloat(li.getAttribute("data-bq-look-prix")),
        libelle: v.libelle, options: v.options,
        nomEl: nomEl, nom: nomEl ? nomEl.textContent.trim() : "Article " + (i + 1),
        prixEl: li.querySelector(".bq-look__prix"),
        img: vignette ? vignette.querySelector("img") : null,
        choix: -1, confirme: false, pris: false, ouvert: false, etat: "",
        feuille: null, minuteurFeuille: 0, minuteurEtat: 0, crees: [], defaire: []
      };
      function surLigne(cible, type, fn) { cible.addEventListener(type, fn); l.defaire.push(function () { cible.removeEventListener(type, fn); }); }
      li.style.setProperty("--bq-look-i", i);
      if (l.prixEl && !l.prixEl.textContent.trim() && !isNaN(l.prix)) l.prixEl.textContent = prixTexte(l.prix);

      // Photo : fondu au chargement, teinte en cas d'échec, point d'intérêt
      if (l.img) {
        var point = l.img.getAttribute("data-bq-point") || (vignette && vignette.getAttribute("data-bq-point"));
        if (point) vignette.style.setProperty("--bq-look-point", point);
        var charge = function () { vignette.classList.add("bq-look__vignette--charge"); vignette.classList.remove("bq-look__vignette--echec"); };
        var echec = function () { vignette.classList.add("bq-look__vignette--echec", "bq-look__vignette--charge"); };
        surLigne(l.img, "load", charge);
        surLigne(l.img, "error", echec);
        if (l.img.complete && l.img.getAttribute("src")) { if (l.img.naturalWidth) charge(); else echec(); }
      }

      var num = document.createElement("span");
      num.className = "bq-look__num";
      num.setAttribute("aria-hidden", "true");
      num.textContent = deux(i);
      (vignette || li).appendChild(num);
      l.crees.push(num);

      var plus = document.createElement("button");
      plus.type = "button";
      plus.className = "bq-look__plus";
      plus.innerHTML = IC.plus + IC.tour + IC.coche;
      l.plus = plus;
      li.appendChild(plus);
      l.crees.push(plus);

      if (l.options.length) {
        var idChoix = "bq-look-" + uid + "-choix-" + i;
        plus.setAttribute("aria-label", l.libelle + " : choisir pour " + l.nom);
        plus.setAttribute("aria-expanded", "false");
        plus.setAttribute("aria-controls", idChoix);
        var choix = document.createElement("div");
        choix.className = "bq-look__choix";
        choix.id = idChoix;
        var dedans = document.createElement("div");
        dedans.className = "bq-look__choix-dedans";
        var champ = document.createElement("fieldset");
        champ.className = "bq-look__options";
        var legende = document.createElement("legend");
        legende.textContent = l.libelle;
        champ.appendChild(legende);
        l.radios = l.options.map(function (op, k) {
          var lab = document.createElement("label");
          lab.className = "bq-look__pilule";
          var input = document.createElement("input");
          input.type = "radio";
          input.name = "bq-look-" + uid + "-" + i;
          input.value = op.valeur;
          input.disabled = op.epuise;
          var s = document.createElement("span");
          s.textContent = op.nom;
          lab.appendChild(input);
          lab.appendChild(s);
          champ.appendChild(lab);
          input.addEventListener("change", function () {
            if (!input.checked) return;
            l.choix = k; l.confirme = true;
            if (l.prixEl && !isNaN(prixCourant(l))) l.prixEl.textContent = prixTexte(prixCourant(l));
            majPied();
            dire("");
          });
          return input;
        });
        var dispo = l.options.filter(function (op) { return !op.epuise; });
        if (dispo.length === 1) {
          // option unique : proposée cochée, mais elle ne compte qu'une fois vue ou confirmée
          l.choix = l.options.indexOf(dispo[0]);
          l.radios[l.choix].checked = true;
        }
        var ajouter = document.createElement("button");
        ajouter.type = "button";
        ajouter.className = "bq-look__ajouter";
        ajouter.textContent = o.textes.ajouter;
        ajouter.addEventListener("click", function () {
          if (l.etat === "charge") return;
          if (l.choix < 0) { dire(o.textes.manque + l.nom + "."); focusChoix(l); return; }
          l.confirme = true;
          envoyer([l], "ligne");
        });
        dedans.appendChild(champ);
        dedans.appendChild(ajouter);
        choix.appendChild(dedans);
        choix.addEventListener("keydown", function (e) {
          if (e.key === "Escape" && l.ouvert) { e.preventDefault(); e.stopPropagation(); fermer(l, true); }
        });
        li.appendChild(choix);
        l.choixEl = choix;
        l.crees.push(choix);
      } else {
        plus.setAttribute("aria-label", "Ajouter à la sélection : " + l.nom);
      }

      plus.addEventListener("click", function () {
        if (l.etat === "charge") return;
        if (!l.options.length) { envoyer([l], "ligne"); return; }
        if (l.ouvert) fermer(l, false); else { ouvrir(l); focusChoix(l); }
      });

      // Liaison avec des pins : le survol ou le focus d'une ligne se dit par évènement.
      var actif = false;
      function signaler(etat) {
        if (etat === actif) return;
        actif = etat;
        li.dispatchEvent(new CustomEvent("bq:look:actif", { bubbles: true, detail: { id: l.pin || l.id, index: i, actif: etat } }));
      }
      surLigne(li, "mouseenter", function () { signaler(true); });
      surLigne(li, "mouseleave", function () { if (!li.contains(document.activeElement)) signaler(false); });
      surLigne(li, "focusin", function () { signaler(true); });
      surLigne(li, "focusout", function (e) { if (!li.contains(e.relatedTarget)) signaler(false); });
      return l;
    }

    function retirerLigne(l) {
      clearTimeout(l.minuteurEtat);
      finirFeuille(l);
      l.defaire.forEach(function (f) { f(); });
      l.crees.forEach(function (n) { n.remove(); });
      l.li.style.removeProperty("--bq-look-i");
      ["ouverte", "charge", "ajoutee", "prise", "chaude", "erreur"].forEach(function (c) { l.li.classList.remove("bq-look__ligne--" + c); });
    }

    function focusChoix(l) {
      if (!l.radios) return;
      var cible = l.radios[l.choix] || l.radios.filter(function (r) { return !r.disabled; })[0];
      if (cible) plusTard(function () { try { cible.focus({ preventScroll: !!l.feuille }); } catch (e) { cible.focus(); } }, 30);
    }

    // --- Choix : en place (bureau) ou en feuille du bas (mobile) -------------------------------------
    function ouvrir(l) {
      if (l.ouvert || !l.choixEl) return;
      if (enFeuille()) {
        lignes.forEach(function (x) { if (x !== l) fermer(x, false); }); // une seule feuille à la fois
        monter(l);
      }
      l.ouvert = true;
      l.li.classList.add("bq-look__ligne--ouverte");
      l.plus.setAttribute("aria-expanded", "true");
    }
    function fermer(l, rendreFocus) {
      if (!l.ouvert) return;
      var dedans = l.choixEl.contains(document.activeElement);
      l.ouvert = false;
      l.li.classList.remove("bq-look__ligne--ouverte");
      l.plus.setAttribute("aria-expanded", "false");
      if (l.feuille) descendre(l);
      if (rendreFocus || dedans) { try { l.plus.focus({ preventScroll: true }); } catch (e) { l.plus.focus(); } }
    }
    function monter(l) {
      finirFeuille(l);
      var f = document.createElement("div");
      f.className = "bq-look-feuille";
      f.innerHTML =
        '<div class="bq-look-feuille__voile"></div>' +
        '<div class="bq-look-feuille__panneau" role="dialog" aria-modal="true"><span class="bq-look-feuille__poignee" aria-hidden="true"></span>' +
        '<div class="bq-look-feuille__tete"><p class="bq-look-feuille__titre"></p><button type="button" class="bq-look-feuille__fermer">' + IC.croix + "</button></div></div>";
      var panneau = f.querySelector(".bq-look-feuille__panneau"), voile = f.querySelector(".bq-look-feuille__voile");
      panneau.setAttribute("aria-label", l.libelle + " : " + l.nom);
      f.querySelector(".bq-look-feuille__titre").textContent = l.nom;
      var x = f.querySelector(".bq-look-feuille__fermer");
      x.setAttribute("aria-label", o.textes.fermer);
      panneau.appendChild(l.choixEl);
      document.body.appendChild(f);
      void f.offsetWidth;
      f.classList.add("bq-look-feuille--ouverte");
      voile.addEventListener("click", function () { fermer(l, true); });
      voile.addEventListener("touchmove", function (e) { e.preventDefault(); }, { passive: false });
      x.addEventListener("click", function () { fermer(l, true); });
      f.addEventListener("keydown", function (e) {
        if (e.key === "Escape") { e.preventDefault(); fermer(l, true); return; }
        if (e.key !== "Tab") return;
        var foc = Array.prototype.slice.call(panneau.querySelectorAll("button:not([disabled]), input:not([disabled])"));
        // un groupe de radios ne compte que pour une étape de tabulation
        var radios = foc.filter(function (n) { return n.type === "radio"; });
        var radioActif = radios.filter(function (n) { return n.checked; })[0] || radios[0];
        foc = foc.filter(function (n) { return n.type !== "radio" || n === radioActif; });
        if (!foc.length) return;
        var premier = foc[0], dernier = foc[foc.length - 1], ici = document.activeElement;
        if (ici && ici.type === "radio") ici = radioActif;
        if (e.shiftKey && ici === premier) { e.preventDefault(); dernier.focus(); }
        else if (!e.shiftKey && ici === dernier) { e.preventDefault(); premier.focus(); }
      });
      l.feuille = f;
    }
    function descendre(l) {
      if (!l.feuille) return;
      l.feuille.classList.remove("bq-look-feuille--ouverte");
      clearTimeout(l.minuteurFeuille);
      l.minuteurFeuille = setTimeout(function () { finirFeuille(l); }, reduit() ? 0 : 340);
    }
    function finirFeuille(l) {
      clearTimeout(l.minuteurFeuille);
      if (!l.feuille) return;
      if (l.choixEl) l.li.appendChild(l.choixEl);
      l.feuille.remove();
      l.feuille = null;
    }
    function surBascule() { lignes.forEach(function (l) { if (l.ouvert) { fermer(l, false); finirFeuille(l); } }); }
    if (mq.addEventListener) { mq.addEventListener("change", surBascule); defaire.push(function () { mq.removeEventListener("change", surBascule); }); }
    else if (mq.addListener) { mq.addListener(surBascule); defaire.push(function () { mq.removeListener(surBascule); }); }

    // --- Ajout ------------------------------------------------------------------------------------------
    function poserEtat(l, etat) {
      l.etat = etat;
      l.li.classList.toggle("bq-look__ligne--charge", etat === "charge");
      l.li.classList.toggle("bq-look__ligne--ajoutee", etat === "ajoute");
      l.li.classList.toggle("bq-look__ligne--erreur", etat === "erreur");
      if (etat === "charge") l.plus.setAttribute("aria-busy", "true"); else l.plus.removeAttribute("aria-busy");
    }
    function envoyer(ls, source, messageApres) {
      var articles = ls.map(article);
      var attente = null;
      ls.forEach(function (l) { clearTimeout(l.minuteurEtat); poserEtat(l, "charge"); });
      el.dispatchEvent(new CustomEvent("bq:panier:ajout", {
        bubbles: true,
        detail: {
          articles: articles, source: source,
          remise: source === "look" && lignes.every(function (l) { return l.pris || ls.indexOf(l) > -1; }) ? o.remise : 0,
          attendre: function (p) { attente = p; }
        }
      }));
      function fin(ok) {
        if (detruit) return;
        var noms = articles.map(function (a) { return a.nom + (a.option ? " (" + a.option + ")" : ""); }).join(", ");
        ls.forEach(function (l) {
          if (ok) { l.pris = true; l.li.classList.add("bq-look__ligne--prise"); fermer(l, false); }
          poserEtat(l, ok ? "ajoute" : "erreur");
          l.minuteurEtat = plusTard(function () { poserEtat(l, ""); }, ok ? 2200 : 3200);
        });
        majPied();
        var complet = lignes.length && lignes.every(function (l) { return l.pris; });
        dire(ok ? (complet ? o.textes.complet + "." : (messageApres || o.textes.ajoute + noms + ".")) : o.textes.erreur + noms + ".");
      }
      if (attente && typeof attente.then === "function") attente.then(function () { fin(true); }, function () { fin(false); });
      else plusTard(function () { fin(true); }, reduit() ? 0 : o.delai);
    }
    function completer() {
      var restants = lignes.filter(function (l) { return !l.pris && l.etat !== "charge"; });
      if (!restants.length) return;
      var prets = restants.filter(estPret), manquants = restants.filter(function (l) { return !estPret(l); });
      var manque = manquants.length ? o.textes.manque + manquants.map(function (l) { return l.nom; }).join(", ") + "." : "";
      if (prets.length) { prets.forEach(function (l) { l.confirme = true; }); envoyer(prets, "look", manque); }
      if (manquants.length) {
        // jamais d'option devinée : on ouvre les choix manquants et on les nomme
        if (enFeuille()) ouvrir(manquants[0]); else manquants.forEach(ouvrir);
        dire(manque);
        focusChoix(manquants[0]);
      }
    }
    btnCompleter.addEventListener("click", function () { if (btnCompleter.getAttribute("aria-disabled") !== "true") completer(); });

    function majPied() {
      var total = 0, connu = lignes.length > 0;
      lignes.forEach(function (l) { var p = prixCourant(l); if (isNaN(p)) connu = false; else total += p; });
      var groupe = Math.round(total * (100 - o.remise)) / 100;
      elBarre.hidden = !connu || !(o.remise > 0);
      elGroupe.hidden = !connu;
      elBarre.lastChild.textContent = prixTexte(total);
      elGroupe.lastChild.textContent = prixTexte(groupe);
      var complet = lignes.length > 0 && lignes.every(function (l) { return l.pris; });
      btnCompleter.classList.toggle("bq-look__completer--complet", complet);
      btnCompleter.firstChild.textContent = complet ? o.textes.complet : o.textes.completer;
      if (complet) btnCompleter.setAttribute("aria-disabled", "true"); else btnCompleter.removeAttribute("aria-disabled");
      el.classList.toggle("bq-look--complet", complet);
    }

    // --- Pins : un autre élément désigne une ligne ---------------------------------------------------------
    function surPin(e) {
      var d = e.detail || {};
      if (o.ecoute) { try { if (!(e.target.closest && e.target.closest(o.ecoute))) return; } catch (err) { return; } }
      var l = null;
      if (d.id != null) l = lignes.filter(function (x) { return (x.pin || x.id) === String(d.id); })[0];
      if (!l && d.id == null && typeof d.index === "number") l = lignes[d.index];
      if (e.type === "bq:points:actif") {
        // composants/points-chauds : un seul point actif, { index, epingle } ; index -1 = plus aucun
        lignes.forEach(function (x) { x.li.classList.toggle("bq-look__ligne--chaude", x === l); });
        if (l && d.epingle) defiler(l);
        return;
      }
      if (!l) return;
      l.li.classList.toggle("bq-look__ligne--chaude", d.action !== "quitte");
      if (d.action === "clic") defiler(l);
    }
    function defiler(l) {
      try { l.li.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduit() ? "auto" : "smooth" }); } catch (err) { l.li.scrollIntoView(); }
    }
    ecoute(document, "bq:flip:pin", surPin);
    ecoute(document, "bq:points:actif", surPin);
    ecoute(document, "bq:flip:ferme", function () { lignes.forEach(function (l) { l.li.classList.remove("bq-look__ligne--chaude"); }); });

    // --- Entrée des lignes -------------------------------------------------------------------------------------
    var io = null;
    function rejouer() {
      el.classList.remove("bq-look--entre");
      void el.offsetWidth;
      el.classList.add("bq-look--entre");
    }
    function lire() {
      lignes.forEach(retirerLigne);
      lignes = Array.prototype.map.call(el.querySelectorAll(".bq-look__ligne"), preparer);
      majPied();
    }
    lire();
    el.classList.add("bq-look--pret");
    if (reduit() || !("IntersectionObserver" in window)) el.classList.add("bq-look--entre");
    else {
      io = new IntersectionObserver(function (es) {
        if (es.some(function (e) { return e.isIntersecting; })) { el.classList.add("bq-look--entre"); io.disconnect(); io = null; }
      }, { threshold: 0.1 });
      io.observe(el);
    }

    return {
      rafraichir: function () { dire(""); lire(); if (el.classList.contains("bq-look--entre") && !reduit()) rejouer(); },
      rejouer: rejouer,
      completer: completer,
      articles: function () {
        return lignes.map(function (l) { var a = article(l); a.pris = l.pris; a.pret = estPret(l); return a; });
      },
      destroy: function () {
        if (detruit) return;
        detruit = true;
        minuteurs.forEach(clearTimeout);
        if (io) io.disconnect();
        defaire.forEach(function (f) { f(); });
        lignes.forEach(retirerLigne);
        lignes = [];
        if (piedCree) pied.remove(); else pied.innerHTML = piedAvant;
        ["pret", "entre", "complet"].forEach(function (c) { el.classList.remove("bq-look--" + c); });
        if (instances) instances.delete(el);
      }
    };
  }

  function init(racine, options) {
    racine = racine || document;
    var els = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-look]"));
    if (racine.matches && racine.matches("[data-bq-look]")) els.unshift(racine);
    var liste = [];
    els.forEach(function (el) {
      var inst = instances && instances.get(el);
      if (!inst) { inst = creer(el, options); if (instances) instances.set(el, inst); }
      liste.push(inst);
    });
    function tous(nom) { return function () { liste.forEach(function (i) { i[nom](); }); }; }
    return {
      instances: liste,
      rafraichir: tous("rafraichir"),
      rejouer: tous("rejouer"),
      completer: tous("completer"),
      articles: function () { return liste.length ? liste[0].articles() : []; },
      destroy: tous("destroy")
    };
  }

  BQ.look = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
