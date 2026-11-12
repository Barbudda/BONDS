# Sélection locale

## Ce que ça fait

Un « panier » sans paiement : la pièce écoute `bq:panier:ajout`, garde la liste dans le navigateur
(localStorage), tient un compteur à jour et montre la sélection dans une boîte de dialogue avec
retrait, sous-total indicatif et export en fichier texte. Rien n'est commandé, et la boîte de
dialogue le dit.

## Quand s'en servir / quand l'éviter

- Oui : site vitrine sans boutique en ligne, où le client prépare une demande (devis, commande par
  message, passage à l'atelier) ; maquette d'un parcours d'achat avant de brancher un vrai panier.
- Non : dès qu'il y a un vrai panier (Shopify, Snipcart) : ne pas charger cette pièce, brancher
  l'évènement dessus (voir plus bas). Jamais pour faire croire à une commande.

## Intégration

```html
<link rel="stylesheet" href="selection-locale.css">
<script src="selection-locale.js" defer></script>

<div data-bq-selection>
  <button type="button" class="bq-selection__bouton" data-bq-selection-ouvre>
    Ma sélection <span class="bq-selection__compte" data-bq-selection-compte>0</span>
  </button>
</div>
```

La racine `data-bq-selection` reçoit le dialogue et le message bref. Les compteurs
`[data-bq-selection-compte]` et les boutons `[data-bq-selection-ouvre]` peuvent être n'importe où
dans la page. Tout ce qui émet `bq:panier:ajout` alimente la sélection, par exemple
`composants/liste-produits-look`, ou un bouton du site :

```js
bouton.dispatchEvent(new CustomEvent("bq:panier:ajout", {
  bubbles: true,
  detail: { articles: [{ id: "fish", nom: "Fish deux dérives", option: "5 pieds 6", prix: 640, quantite: 1, url: "/planches/fish", image: "/img/fish-320.jpg" }] }
}));
```

API : `BQ.selection.init(racine, options)` renvoie
`{ destroy, articles(), total(), ajouter(a), retirer(cle), vider(), ouvrir(), fermer(), exporter() }`.

Évènement écouté sur `document` : `bq:panier:ajout`, `detail: { articles: [{ id, nom, option, prix, quantite, url, image }] }`.
Évènement émis sur `document` : `bq:selection:change`, `detail: { articles, nombre, total, raison }`
(`raison` : `init`, `ajout`, `retrait`, `vide`, `synchro`).

Stockage : au plus 50 lignes, quantité de 1 à 20, textes tronqués, adresses `javascript:` refusées,
images `blob:` et `data:` non gardées. Toutes les lectures et écritures sont protégées : si le
stockage est refusé (navigation privée), la liste vit le temps de la page. Deux onglets restent
synchronisés. Le prix groupé d'un look n'est pas repris : le sous-total additionne les prix unitaires.

Remplacer par un vrai panier : retirer cette pièce et écouter le même évènement.

```js
// Shopify (thème) : variantes = table « id::option » vers l'identifiant de variante
document.addEventListener("bq:panier:ajout", (e) => {
  const items = e.detail.articles.map((a) => ({ id: variantes[a.id + "::" + (a.option || "")], quantity: a.quantite }));
  const envoi = fetch("/cart/add.js", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items }) })
    .then((r) => { if (!r.ok) throw new Error("refus"); });
  if (e.detail.attendre) e.detail.attendre(envoi); // la ligne attend la réponse du panier
});

// Snipcart
document.addEventListener("bq:panier:ajout", (e) => {
  e.detail.articles.forEach((a) => window.Snipcart.api.cart.items.add({
    id: a.id, name: a.nom, price: a.prix, url: a.url, quantity: a.quantite, image: a.image,
    customFields: a.option ? [{ name: "Option", value: a.option }] : []
  }));
});
```

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-selection-cle` | `bq-selection` | clé localStorage (une par site ou par boutique) |
| `data-bq-selection-devise` | `EUR` | devise du sous-total (Intl) |
| `data-bq-selection-langue` | `fr-FR` | langue du format des prix et de la date |
| `data-bq-selection-duree` | `2500` | durée du message bref (ms) |
| `data-bq-selection-fichier` | `ma-selection.txt` | nom du fichier exporté |
| `data-bq-selection-ouvre` | sur un bouton | ouvre le dialogue |
| `data-bq-selection-compte` | sur un élément | reçoit le nombre d'articles (valeur = clé, si plusieurs sélections) |
| `--bq-selection-z` | `95` | empilement du message bref |
| `options.textes` (JS) | français | `titre`, `note`, `vide`, `total`, `exporter`, `vider`, `retirer`, `fermer`, `ajoute`, `retire`, `videe` |

## Variantes

- Bouton prêt : classes `bq-selection__bouton` et `bq-selection__compte` (facultatives, le script ne
  lit que les attributs).
- Plusieurs compteurs (en-tête et barre mobile) : poser `data-bq-selection-compte` sur chacun.
- Autre texte d'avertissement : `BQ.selection.init(el, { textes: { note: "…" } })`, en gardant
  l'information que rien n'est commandé.

## Accessibilité et mouvement réduit

La liste s'ouvre dans un `<dialog>` natif (`showModal`) : focus piégé, Échap, focus rendu au bouton,
fond inerte. Chaque « Retirer » nomme son article, et le focus reste dans la liste après un
retrait. Le message bref est un `role="status"` : il est lu sans voler le focus. Cibles de 44 px
pour les actions principales.

Avec `prefers-reduced-motion: reduce` : message et dialogue apparaissent sans transition.

## Performance

Aucune boucle, aucun observer : un écouteur d'évènement et quelques écritures localStorage. Le
dialogue n'est rempli qu'à l'ouverture et aux changements. Plusieurs racines sur la page partagent
un seul écouteur par clé (un ajout ne compte jamais deux fois).

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Selection() {
  const ref = useRef(null);
  useEffect(() => {
    const inst = window.BQ.selection.init(ref.current);
    return () => inst.destroy();
  }, []);
  return (
    <div ref={ref} data-bq-selection>
      <button type="button" className="bq-selection__bouton" data-bq-selection-ouvre>
        Ma sélection <span className="bq-selection__compte" data-bq-selection-compte>0</span>
      </button>
    </div>
  );
}
```

Charger `selection-locale.js` une fois (`<Script src strategy="afterInteractive">`). Le compteur est
écrit par le script après l'hydratation : laisser `0` dans le rendu serveur.
