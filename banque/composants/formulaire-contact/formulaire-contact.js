/* Formulaire de contact : validation au blur et à l'envoi, erreurs en ligne reliées au champ
   (aria-invalid + aria-describedby), états envoi / succès / échec, champ piège.
   L'envoi est configurable : options.envoyer(FormData, form) -> Promise, sinon POST vers
   l'attribut action. data-bq-formulaire-simule="succes|echec" n'envoie rien (démos, maquettes).
   API : BQ.formulaire.init(racine?, { envoyer, messages, delai }) -> { destroy } */
(function () {
  var BQ = (window.BQ = window.BQ || {});
  var compteur = 0;
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var MESSAGES = {
    requis: "Ce champ est à remplir.",
    email: "Cette adresse e-mail est incomplète. Exemple : prenom@domaine.fr",
    tel: "Ce numéro semble incomplet. Exemple : 06 12 34 56 78",
    court: "Encore quelques mots : {min} caractères au minimum.",
    format: "Le format de ce champ n'est pas reconnu.",
    echec: "L'envoi n'a pas abouti. Votre message est conservé : vérifiez votre connexion, puis réessayez.",
    envoi: "Envoi en cours…",
    reessayer: "Réessayer l'envoi"
  };

  function monter(form, options) {
    var msg = {};
    Object.keys(MESSAGES).forEach(function (k) { msg[k] = (options.messages && options.messages[k]) || MESSAGES[k]; });
    var champs = Array.prototype.filter.call(form.elements, function (el) {
      return el.name && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && el.type !== "hidden" && !el.closest(".bq-formulaire__piege");
    });
    var piege = form.querySelector(".bq-formulaire__piege input");
    var bouton = form.querySelector(".bq-formulaire__envoi");
    var libelle = bouton && (bouton.querySelector(".bq-formulaire__envoi-texte") || bouton);
    var libelleInitial = libelle ? libelle.textContent : "";
    var alerte = form.querySelector(".bq-formulaire__alerte");
    var succes = form.querySelector(".bq-formulaire__succes");
    var enCours = false, detruit = false, minuteur = 0, abandon = null;
    var avaitNovalidate = form.hasAttribute("novalidate");
    form.setAttribute("novalidate", "");

    function zoneErreur(champ) {
      var bloc = champ.closest(".bq-formulaire__champ");
      var zone = bloc && bloc.querySelector(".bq-formulaire__erreur");
      if (zone && !zone.id) zone.id = "bq-formulaire-erreur-" + (++compteur);
      return zone;
    }

    function diagnostic(champ) {
      var valeur = champ.type === "checkbox" ? (champ.checked ? "1" : "") : champ.value.trim();
      if (!valeur) return champ.required ? (champ.getAttribute("data-bq-erreur-requis") || msg.requis) : "";
      var format = champ.getAttribute("data-bq-erreur-format");
      if (champ.type === "email" && !EMAIL.test(valeur)) return format || msg.email;
      if (champ.type === "tel" && valeur.replace(/\D/g, "").length < 9) return format || msg.tel;
      var min = Number(champ.getAttribute("minlength"));
      if (min && valeur.length < min) return (champ.getAttribute("data-bq-erreur-court") || msg.court).replace("{min}", min);
      if (champ.validity && (champ.validity.patternMismatch || champ.validity.typeMismatch)) return format || msg.format;
      return "";
    }

    function marquer(champ, texte) {
      var zone = zoneErreur(champ);
      var decrit = (champ.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean);
      var i = zone ? decrit.indexOf(zone.id) : -1;
      if (texte) {
        champ.setAttribute("aria-invalid", "true");
        if (zone) {
          zone.textContent = texte;
          zone.hidden = false;
          if (i < 0) decrit.unshift(zone.id);
        }
      } else {
        champ.removeAttribute("aria-invalid");
        if (zone) {
          zone.hidden = true;
          zone.textContent = "";
          if (i >= 0) decrit.splice(i, 1);
        }
      }
      if (decrit.length) champ.setAttribute("aria-describedby", decrit.join(" "));
      else champ.removeAttribute("aria-describedby");
      return !texte;
    }

    function valider(champ) { return marquer(champ, diagnostic(champ)); }

    function auBlur(e) { if (champs.indexOf(e.target) >= 0) valider(e.target); }
    // Pendant la saisie on ne signale rien de nouveau, mais une erreur corrigée s'efface tout de suite.
    function aLaSaisie(e) {
      if (champs.indexOf(e.target) >= 0 && e.target.getAttribute("aria-invalid") === "true") valider(e.target);
    }

    function etat(nom) {
      ["envoi", "succes", "echec"].forEach(function (n) { form.classList.toggle("bq-formulaire--" + n, n === nom); });
      enCours = nom === "envoi";
      champs.forEach(function (c) { if (enCours) c.setAttribute("readonly", ""); else c.removeAttribute("readonly"); });
      if (bouton) {
        if (enCours) bouton.setAttribute("aria-disabled", "true"); else bouton.removeAttribute("aria-disabled");
        libelle.textContent = enCours ? msg.envoi : nom === "echec" ? msg.reessayer : libelleInitial;
      }
      if (alerte) {
        alerte.hidden = nom !== "echec";
        if (nom === "echec") { alerte.textContent = form.getAttribute("data-bq-formulaire-echec") || msg.echec; }
      }
      if (succes) {
        succes.hidden = nom !== "succes";
        if (nom === "succes") succes.focus();
      }
    }

    function expedier(donnees) {
      if (typeof options.envoyer === "function") return Promise.resolve(options.envoyer(donnees, form));
      var simule = form.getAttribute("data-bq-formulaire-simule");
      if (simule) {
        return new Promise(function (ok, ko) {
          minuteur = setTimeout(function () { if (simule === "echec") ko(new Error("échec simulé")); else ok(); }, 1400);
        });
      }
      var action = form.getAttribute("action");
      if (!action) return Promise.reject(new Error("aucune action configurée"));
      abandon = new AbortController();
      minuteur = setTimeout(function () { abandon.abort(); }, options.delai || 12000);
      return fetch(action, {
        method: (form.getAttribute("method") || "post").toUpperCase(),
        body: donnees,
        headers: { Accept: "application/json" },
        signal: abandon.signal
      }).then(function (reponse) {
        clearTimeout(minuteur);
        if (!reponse.ok) throw new Error("réponse " + reponse.status);
      });
    }

    function aLEnvoi(e) {
      e.preventDefault();
      if (enCours) return;
      var fautifs = champs.filter(function (c) { return !valider(c); });
      if (fautifs.length) { fautifs[0].focus(); return; }
      var donnees = new FormData(form);
      etat("envoi");
      // Champ piège rempli : un robot. On affiche le succès sans rien envoyer.
      var envoi = piege && piege.value ? Promise.resolve() : expedier(donnees);
      envoi.then(function () {
        if (detruit) return;
        etat("succes");
        form.reset();
        form.dispatchEvent(new CustomEvent("bq:formulaire:succes", { bubbles: true }));
      }, function (erreur) {
        if (detruit) return;
        etat("echec");
        form.dispatchEvent(new CustomEvent("bq:formulaire:echec", { bubbles: true, detail: { erreur: erreur } }));
      });
    }

    function auClic(e) {
      if (e.target.closest("[data-bq-formulaire-recommencer]")) { etat(""); if (champs[0]) champs[0].focus(); }
    }

    form.addEventListener("focusout", auBlur);
    form.addEventListener("input", aLaSaisie);
    form.addEventListener("submit", aLEnvoi);
    form.addEventListener("click", auClic);

    return function () {
      detruit = true;
      clearTimeout(minuteur);
      if (abandon) abandon.abort();
      form.removeEventListener("focusout", auBlur);
      form.removeEventListener("input", aLaSaisie);
      form.removeEventListener("submit", aLEnvoi);
      form.removeEventListener("click", auClic);
      champs.forEach(function (c) { marquer(c, ""); });
      etat("");
      if (!avaitNovalidate) form.removeAttribute("novalidate");
    };
  }

  function init(racine, options) {
    racine = racine || document;
    options = options || {};
    var forms = Array.prototype.slice.call(racine.querySelectorAll("[data-bq-formulaire]"));
    if (racine.matches && racine.matches("[data-bq-formulaire]")) forms.unshift(racine);
    var nettoyages = forms.map(function (f) { return monter(f, options); });
    return { destroy: function () { nettoyages.forEach(function (n) { n(); }); } };
  }

  BQ.formulaire = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
