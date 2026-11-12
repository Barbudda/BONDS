/* Barre des démos : retour à la galerie, nom de la pièce, choix du thème.
   Facultatif : une démo sans ce fichier marche à l'identique. Dans la galerie, la démo est
   chargée en iframe avec ?integre=1 et la barre disparaît. */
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

  function barre() {
    if (document.documentElement.classList.contains("demo-integre")) return;
    var b = document.createElement("div");
    b.className = "demo-barre";
    b.innerHTML =
      '<a href="' + racine + 'index.html">Banque</a>' +
      '<span class="demo-barre__titre"></span>' +
      '<label>Thème <select aria-label="Thème de la démo"><option value="">défaut</option></select></label>';
    b.querySelector(".demo-barre__titre").textContent = document.title;
    document.body.prepend(b);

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
