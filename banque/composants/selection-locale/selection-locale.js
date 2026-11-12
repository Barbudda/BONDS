/* Sélection locale : un « panier » sans paiement. Écoute bq:panier:ajout, garde la liste dans
   localStorage, tient les compteurs à jour, montre la liste dans un <dialog>, l'exporte en texte.
   Rien n'est commandé : pour un vrai panier, brancher bq:panier:ajout sur Shopify ou Snipcart
   (voir le README) et ne pas charger cette pièce.
   API : BQ.selection.init(racine?, options?) -> { destroy, articles, total, ajouter, retirer,
         vider, ouvrir, fermer, exporter }
   Écoute sur document : bq:panier:ajout { articles: [{ id, nom, option, prix, quantite, url, image }] }
   Émet sur document : bq:selection:change { articles, nombre, total } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var instances = typeof WeakMap === "function" ? new WeakMap() : null;
  var MAX_ENTREES = 50, MAX_QUANTITE = 20;
  var magasins = {};
  var compteur = 0;

  var DEFAUTS = {
    cle: "bq-selection",       // clé localStorage
    devise: "EUR",
    langue: "fr-FR",
    duree: 2500,               // durée du message bref (ms)
    fichier: "ma-selection.txt",
    textes: {
      titre: "Votre sélection",
      note: "Rien n'est commandé ni payé ici : cette liste reste dans ce navigateur, pour préparer votre demande.",
      vide: "Votre sélection est vide.",
      total: "Sous-total indicatif",
      exporter: "Enregistrer la liste (fichier texte)",
      vider: "Vider la sélection",
      retirer: "Retirer",
      fermer: "Fermer",
      ajoute: "Ajouté à votre sélection : ",
      retire: "Retiré de votre sélection : ",
      videe: "Votre sélection est vide."
    }
  };
  var CROIX = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2.5 2.5l9 9M11.5 2.5l-9 9"/></svg>';

  function texte(v, max) { return v == null ? "" : String(v).slice(0, max); }
  function assainir(a) {
    if (!a || typeof a !== "object") return null;
    var id = texte(a.id, 120);
    if (!id) return null;
    var option = a.option == null || a.option === "" ? null : texte(a.option, 80);
    var prix = parseFloat(a.prix);
    var quantite = Math.round(parseFloat(a.quantite)) || 1;
    var url = texte(a.url, 500), image = texte(a.image, 500);
    if (/^\s*(javascript|data|vbscript):/i.test(url)) url = "";
    if (/^\s*(javascript|vbscript|blob|data):/i.test(image)) image = ""; // une URL blob ne survit pas au rechargement
    return {
      cle: id + "::" + (option || ""), id: id, nom: texte(a.nom, 160) || id, option: option,
      prix: isFinite(prix) && prix >= 0 ? prix : null,
      quantite: Math.max(1, Math.min(MAX_QUANTITE, quantite)),
      url: url, image: image
    };
  }

  /* Un magasin par clé localStorage : plusieurs instances sur la page partagent la même liste et
     un seul écouteur de bq:panier:ajout (sinon chaque ajout compterait deux fois). */
  function magasin(cle) {
    if (magasins[cle]) return magasins[cle];
    var m = { cle: cle, articles: [], abonnes: [], usagers: 0 };
    m.lire = function () {
      try {
        var brut = JSON.parse(window.localStorage.getItem(cle) || "[]");
        if (Array.isArray(brut)) m.articles = brut.map(assainir).filter(Boolean).slice(0, MAX_ENTREES);
      } catch (e) { /* stockage refusé ou contenu illisible : on garde la liste en mémoire */ }
    };
    m.ecrire = function () {
      try { window.localStorage.setItem(cle, JSON.stringify(m.articles)); } catch (e) { /* navigation privée, quota : la liste vit le temps de la page */ }
    };
    m.total = function () { return m.articles.reduce(function (s, a) { return s + (a.prix || 0) * a.quantite; }, 0); };
    m.nombre = function () { return m.articles.reduce(function (s, a) { return s + a.quantite; }, 0); };
    m.publier = function (raison, concernes) {
      Array.prototype.forEach.call(document.querySelectorAll("[data-bq-selection-compte]"), function (el) {
        var v = el.getAttribute("data-bq-selection-compte");
        if (v && v !== cle) return;
        el.textContent = String(m.nombre());
      });
      m.abonnes.slice().forEach(function (f) { f(raison, concernes || []); });
      document.dispatchEvent(new CustomEvent("bq:selection:change", { detail: { articles: m.articles.map(function (a) { return Object.assign({}, a); }), nombre: m.nombre(), total: m.total(), raison: raison } }));
    };
    m.ajouter = function (liste) {
      var ajoutes = [];
      (Array.isArray(liste) ? liste : [liste]).forEach(function (brut) {
        var a = assainir(brut);
        if (!a) return;
        var deja = m.articles.filter(function (x) { return x.cle === a.cle; })[0];
        if (deja) {
          deja.quantite = Math.min(MAX_QUANTITE, deja.quantite + a.quantite);
          if (a.prix != null) deja.prix = a.prix;
          if (a.image) deja.image = a.image;
          ajoutes.push(deja);
        } else if (m.articles.length < MAX_ENTREES) { m.articles.push(a); ajoutes.push(a); }
      });
      if (!ajoutes.length) return;
      m.ecrire();
      m.publier("ajout", ajoutes);
    };
    m.retirer = function (cleArticle) {
      var retires = m.articles.filter(function (a) { return a.cle === cleArticle; });
      if (!retires.length) return;
      m.articles = m.articles.filter(function (a) { return a.cle !== cleArticle; });
      m.ecrire();
      m.publier("retrait", retires);
    };
    m.vider = function () { if (!m.articles.length) return; m.articles = []; m.ecrire(); m.publier("vide", []); };
    m.surAjout = function (e) { var d = e.detail; if (d && d.articles) m.ajouter(d.articles); };
    m.surStockage = function (e) { if (e.key === cle || e.key === null) { m.lire(); m.publier("synchro", []); } };
    m.prendre = function () {
      if (m.usagers++ === 0) {
        m.lire();
        document.addEventListener("bq:panier:ajout", m.surAjout);
        window.addEventListener("storage", m.surStockage);
      }
    };
    m.rendre = function () {
      if (--m.usagers > 0) return;
      document.removeEventListener("bq:panier:ajout", m.surAjout);
      window.removeEventListener("storage", m.surStockage);
      delete magasins[cle];
    };
    magasins[cle] = m;
    return m;
  }

  function lireOptions(el, options) {
    var o = {}, t = {}, k;
    for (k in DEFAUTS) o[k] = DEFAUTS[k];
    for (k in DEFAUTS.textes) t[k] = DEFAUTS.textes[k];
    function attr(n) { return el.getAttribute("data-bq-selection-" + n); }
    ["cle", "devise", "langue", "fichier"].forEach(function (c) { if (attr(c)) o[c] = attr(c); });
    if (!isNaN(parseFloat(attr("duree")))) o.duree = parseFloat(attr("duree"));
    for (k in (options || {})) {
      if (k === "textes") { for (var j in options.textes) t[j] = options.textes[j]; }
      else o[k] = options[k];
    }
    o.textes = t;
    return o;
  }

  function creer(el, options) {
    var o = lireOptions(el, options);
    var m = magasin(o.cle);
    var uid = ++compteur;
    var detruit = false;
    var minuteurs = [];
    var defaire = [];
    function ecoute(cible, type, fn) { cible.addEventListener(type, fn); defaire.push(function () { cible.removeEventListener(type, fn); }); }

    var formats = {};
    function prixTexte(v) {
      if (v == null || isNaN(v)) return "";
      try {
        var cle = Math.round(v) === v ? "e" : "d";
        formats[cle] = formats[cle] || new Intl.NumberFormat(o.langue, { style: "currency", currency: o.devise, minimumFractionDigits: cle === "e" ? 0 : 2, maximumFractionDigits: cle === "e" ? 0 : 2 });
        return formats[cle].format(v);
      } catch (e) { return v + " " + o.devise; }
    }

    // --- Dialogue et message, créés une fois --------------------------------------------------------
    var dialogue = document.createElement("dialog");
    dialogue.className = "bq-selection__dialogue";
    dialogue.setAttribute("aria-labelledby", "bq-selection-titre-" + uid);
    dialogue.innerHTML =
      '<div class="bq-selection__tete"><h2 class="bq-selection__titre" id="bq-selection-titre-' + uid + '"></h2>' +
      '<button type="button" class="bq-selection__fermer">' + CROIX + "</button></div>" +
      '<p class="bq-selection__note"></p>' +
      '<ul class="bq-selection__liste"></ul>' +
      '<p class="bq-selection__vide"></p>' +
      '<div class="bq-selection__pied"><p class="bq-selection__total"><span></span><strong></strong></p>' +
      '<div class="bq-selection__actions"><button type="button" class="bq-selection__exporter"></button><button type="button" class="bq-selection__vider"></button></div></div>';
    var elListe = dialogue.querySelector(".bq-selection__liste"), elVide = dialogue.querySelector(".bq-selection__vide");
    var elPied = dialogue.querySelector(".bq-selection__pied"), elTotal = dialogue.querySelector(".bq-selection__total strong");
    var btnFermer = dialogue.querySelector(".bq-selection__fermer");
    dialogue.querySelector(".bq-selection__titre").textContent = o.textes.titre;
    dialogue.querySelector(".bq-selection__note").textContent = o.textes.note;
    elVide.textContent = o.textes.vide;
    dialogue.querySelector(".bq-selection__total span").textContent = o.textes.total;
    dialogue.querySelector(".bq-selection__exporter").textContent = o.textes.exporter;
    dialogue.querySelector(".bq-selection__vider").textContent = o.textes.vider;
    btnFermer.setAttribute("aria-label", o.textes.fermer);
    el.appendChild(dialogue);

    var message = document.createElement("p");
    message.className = "bq-selection__message";
    message.setAttribute("role", "status");
    el.appendChild(message);
    var minuteurMessage = 0;
    function dire(t) {
      clearTimeout(minuteurMessage);
      message.textContent = t;
      message.classList.add("bq-selection__message--vu");
      minuteurMessage = setTimeout(function () { message.classList.remove("bq-selection__message--vu"); }, o.duree);
    }
    function libelle(a) { return a.nom + (a.option ? " (" + a.option + ")" : ""); }

    function rendre() {
      elListe.textContent = "";
      m.articles.forEach(function (a) {
        var li = document.createElement("li");
        li.className = "bq-selection__article";
        var cadre = document.createElement("span");
        cadre.className = "bq-selection__vignette";
        if (a.image) {
          var img = document.createElement("img");
          img.alt = "";
          img.loading = "lazy";
          img.decoding = "async";
          img.addEventListener("error", function () { img.remove(); }); // échec : la teinte du cadre reste
          img.src = a.image;
          cadre.appendChild(img);
        }
        var bloc = document.createElement("div");
        bloc.className = "bq-selection__texte";
        var nom = document.createElement(a.url ? "a" : "span");
        nom.className = "bq-selection__nom";
        nom.textContent = a.nom;
        if (a.url) nom.href = a.url;
        var detail = document.createElement("span");
        detail.className = "bq-selection__detail";
        detail.textContent = (a.option ? a.option + " · " : "") + "quantité " + a.quantite;
        bloc.appendChild(nom);
        bloc.appendChild(detail);
        var prix = document.createElement("span");
        prix.className = "bq-selection__prix";
        prix.textContent = a.prix != null ? prixTexte(a.prix * a.quantite) : "";
        var retirer = document.createElement("button");
        retirer.type = "button";
        retirer.className = "bq-selection__retirer";
        retirer.textContent = o.textes.retirer;
        retirer.setAttribute("aria-label", o.textes.retirer + " : " + libelle(a));
        retirer.setAttribute("data-bq-selection-cle-article", a.cle);
        li.appendChild(cadre);
        li.appendChild(bloc);
        li.appendChild(prix);
        li.appendChild(retirer);
        elListe.appendChild(li);
      });
      var vide = !m.articles.length;
      elVide.hidden = !vide;
      elListe.hidden = vide;
      elPied.hidden = vide;
      elTotal.textContent = prixTexte(m.total());
      el.classList.toggle("bq-selection--vide", vide);
    }

    function surChangement(raison, concernes) {
      if (detruit) return;
      rendre();
      if (m.abonnes[0] !== surChangement) return; // un seul message, même avec plusieurs instances
      if (raison === "ajout") dire(o.textes.ajoute + concernes.map(libelle).join(", ") + ".");
      else if (raison === "retrait") dire(o.textes.retire + concernes.map(libelle).join(", ") + ".");
      else if (raison === "vide") dire(o.textes.videe);
    }

    function ouvrir() {
      if (dialogue.open) return;
      rendre();
      try { dialogue.showModal(); } catch (e) { dialogue.setAttribute("open", ""); }
    }
    function fermer() { if (dialogue.open) { try { dialogue.close(); } catch (e) { dialogue.removeAttribute("open"); } } }

    function exporter() {
      var lignes = [o.textes.titre + " (" + new Date().toLocaleDateString(o.langue) + ")", ""];
      m.articles.forEach(function (a, i) {
        lignes.push((i + 1) + ". " + libelle(a) + ", quantité " + a.quantite + (a.prix != null ? ", " + prixTexte(a.prix * a.quantite) : ""));
        if (a.url) { try { lignes.push("   " + new URL(a.url, document.baseURI).href); } catch (e) {} }
      });
      lignes.push("", o.textes.total + " : " + prixTexte(m.total()), "", o.textes.note);
      var contenu = lignes.join("\r\n");
      try {
        var url = URL.createObjectURL(new Blob(["﻿" + contenu], { type: "text/plain;charset=utf-8" }));
        var lien = document.createElement("a");
        lien.href = url;
        lien.download = o.fichier;
        lien.hidden = true;
        el.appendChild(lien);
        lien.click();
        minuteurs.push(setTimeout(function () { lien.remove(); URL.revokeObjectURL(url); }, 1500));
      } catch (e) { /* pas de Blob : on ne fait rien plutôt que d'ouvrir une page */ }
      return contenu;
    }

    ecoute(dialogue, "click", function (e) {
      if (e.target === dialogue) { fermer(); return; } // clic sur le fond
      var b = e.target.closest("button");
      if (!b) return;
      if (b === btnFermer) fermer();
      else if (b.classList.contains("bq-selection__retirer")) {
        var suivant = b.closest("li").nextElementSibling || b.closest("li").previousElementSibling;
        var cleSuivante = suivant && suivant.querySelector(".bq-selection__retirer").getAttribute("data-bq-selection-cle-article");
        m.retirer(b.getAttribute("data-bq-selection-cle-article"));
        // le bouton cliqué a disparu : on garde le focus dans la liste
        var cible = cleSuivante && Array.prototype.filter.call(elListe.querySelectorAll(".bq-selection__retirer"), function (x) { return x.getAttribute("data-bq-selection-cle-article") === cleSuivante; })[0];
        (cible || btnFermer).focus();
      }
      else if (b.classList.contains("bq-selection__vider")) { m.vider(); btnFermer.focus(); }
      else if (b.classList.contains("bq-selection__exporter")) exporter();
    });
    ecoute(document, "click", function (e) {
      var b = e.target.closest && e.target.closest("[data-bq-selection-ouvre]");
      if (!b) return;
      var racine = b.closest("[data-bq-selection]");
      if (racine ? racine !== el : m.abonnes[0] !== surChangement) return; // hors de toute racine : la première instance répond
      e.preventDefault();
      ouvrir();
    });

    m.prendre();
    m.abonnes.push(surChangement);
    el.classList.add("bq-selection--pret");
    rendre();
    m.publier("init", []);

    return {
      articles: function () { return m.articles.map(function (a) { return Object.assign({}, a); }); },
      total: function () { return m.total(); },
      ajouter: function (a) { m.ajouter(a); },
      retirer: function (cle) { m.retirer(cle); },
      vider: function () { m.vider(); },
      ouvrir: ouvrir,
      fermer: fermer,
      exporter: exporter,
      destroy: function () {
        if (detruit) return;
        detruit = true;
        clearTimeout(minuteurMessage);
        minuteurs.forEach(clearTimeout);
        defaire.forEach(function (f) { f(); });
        m.abonnes = m.abonnes.filter(function (f) { return f !== surChangement; });
        m.rendre();
        fermer();
        dialogue.remove();
        message.remove();
        el.classList.remove("bq-selection--pret", "bq-selection--vide");
        if (instances) instances.delete(el);
      }
    };
  }

  function init(racine, options) {
    racine = racine || document;
    var els = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-selection]"));
    if (racine.matches && racine.matches("[data-bq-selection]")) els.unshift(racine);
    var liste = [];
    els.forEach(function (el) {
      var inst = instances && instances.get(el);
      if (!inst) { inst = creer(el, options); if (instances) instances.set(el, inst); }
      liste.push(inst);
    });
    var un = liste[0];
    function tous(nom) { return function (x) { liste.forEach(function (i) { i[nom](x); }); }; }
    return {
      instances: liste,
      articles: function () { return un ? un.articles() : []; },
      total: function () { return un ? un.total() : 0; },
      ajouter: function (a) { if (un) un.ajouter(a); },
      retirer: function (c) { if (un) un.retirer(c); },
      vider: function () { if (un) un.vider(); },
      ouvrir: function () { if (un) un.ouvrir(); },
      fermer: tous("fermer"),
      exporter: function () { return un ? un.exporter() : ""; },
      destroy: tous("destroy")
    };
  }

  BQ.selection = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
