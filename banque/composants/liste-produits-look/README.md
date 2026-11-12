# Liste « dans ce look »

## Ce que ça fait

Un panneau de lignes produit (vignette, numéro, type, nom, prix) avec un bouton « + » qui ouvre le
choix de l'option, puis un pied « compléter le look » au prix groupé. La pièce ne fait aucun
paiement et ne garde rien : elle s'arrête à l'évènement `bq:panier:ajout`.

## Quand s'en servir / quand l'éviter

- Oui : 2 à 6 articles qui vont ensemble à côté d'une photo (planche, dérive, housse ; tenue ;
  set de table), sur un site vitrine qui veut une sélection ou un vrai panier branché derrière.
- Non : catalogue entier (préférer une grille de cartes), article à configuration longue
  (plusieurs options croisées : une seule liste d'options par ligne ici).

## Intégration

```html
<link rel="stylesheet" href="liste-produits-look.css">
<script src="liste-produits-look.js" defer></script>

<aside class="bq-look" data-bq-look data-bq-look-remise="10" aria-labelledby="look-titre">
  <h2 class="bq-look__titre" id="look-titre">Dans ce look</h2>
  <ol class="bq-look__liste">
    <li class="bq-look__ligne" data-bq-look-id="planche-fish" data-bq-look-prix="640"
        data-bq-look-libelle="Taille" data-bq-look-options='["5 pieds 4","5 pieds 6","5 pieds 8"]'
        data-bq-look-pin="planche">
      <a class="bq-look__vignette" href="/planches/fish" tabindex="-1" aria-hidden="true">
        <img src="fish-320.jpg" srcset="fish-320.jpg 320w, fish-640.jpg 640w" sizes="92px"
             width="640" height="800" alt="" loading="lazy" decoding="async">
      </a>
      <div class="bq-look__texte">
        <p class="bq-look__type">Planche</p>
        <a class="bq-look__nom" href="/planches/fish">Fish deux dérives</a>
        <p class="bq-look__prix">640 €</p>
      </div>
    </li>
  </ol>
</aside>
```

Options avec prix ou rupture : un `<script type="application/json">` dans la ligne, à la place de
l'attribut (pratique quand un nom contient une apostrophe) :

```html
<script type="application/json">
  { "libelle": "Taille", "options": [ { "nom": "5'6", "prix": 640 }, { "nom": "5'10", "prix": 680, "epuise": true } ] }
</script>
```

Une ligne sans option s'ajoute directement. Une option unique est proposée cochée, mais ne compte
qu'une fois vue ou confirmée. « Ajouter le look complet » n'envoie que les articles dont l'option a
été choisie ou confirmée, ouvre les choix manquants et les nomme.

API : `BQ.look.init(racine, options)` renvoie `{ destroy, rafraichir(), rejouer(), completer(), articles() }`.
`rafraichir()` relit les lignes après un changement de contenu (autre look) et rejoue l'entrée.

Évènements émis sur la racine (ils remontent) :

- `bq:panier:ajout`, `detail: { articles: [{ id, nom, option, prix, quantite, url, image }], source, remise, attendre }`.
  `source` vaut `ligne` ou `look` ; `remise` est le pourcentage quand le look part en entier.
  `attendre(promesse)` garde la ligne en chargement jusqu'à la réponse (coche si elle réussit,
  état d'erreur sinon). Sans appel, la coche arrive après `data-bq-look-delai`.
- `bq:look:actif`, `detail: { id, index, actif }`, au survol ou au focus d'une ligne.

Évènements écoutés sur `document` : `bq:flip:pin` (`{ id | index, action }`, de
`motion/agrandir-flip`) et `bq:points:actif` (`{ index, epingle }`, de `composants/points-chauds`).
La ligne désignée s'allume, et défile à l'écran sur un clic. La liaison se fait par
`data-bq-look-pin="<id du pin>"`, sinon par le rang de la ligne.

Brancher un vrai panier :

```js
document.addEventListener("bq:panier:ajout", (e) => {
  e.detail.attendre(
    fetch("/cart/add.js", {                       // Shopify
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: e.detail.articles.map((a) => ({ id: variantes[a.id + "::" + a.option], quantity: a.quantite })) })
    }).then((r) => { if (!r.ok) throw new Error("refus"); })
  );
});
```

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-look-remise` | `10` | % retiré du prix groupé ; `0` enlève le prix barré |
| `data-bq-look-devise` / `data-bq-look-langue` | `EUR` / `fr-FR` | format des prix (Intl) |
| `data-bq-look-feuille` | `750` | largeur de fenêtre sous laquelle le choix devient une feuille du bas |
| `data-bq-look-delai` | `600` | ms de l'état chargement sans réponse à l'évènement |
| `data-bq-look-libelle` (racine ou ligne) | `Option` | nom du choix (Taille, Longueur, Couleur) |
| `data-bq-look-ecoute` | aucun | sélecteur : n'écouter que les pins venus de cet élément |
| `data-bq-look-id` (ligne) | `article-n` | identifiant envoyé dans l'évènement |
| `data-bq-look-prix` (ligne) | aucun | prix de base, nombre |
| `data-bq-look-options` (ligne) | aucune | JSON : noms, ou objets `{ nom, valeur, prix, epuise }` |
| `data-bq-look-pin` (ligne) | aucun | id du pin lié |
| `data-bq-point` (image ou vignette) | `50% 50%` | point d'intérêt de la vignette |
| `--bq-look-vignette` | `92px` | largeur de la vignette |
| `--bq-look-ratio` | `4 / 5` | ratio réservé de la vignette |
| `--bq-look-accent` | `--c-accent` | couleur des états actifs |
| `--bq-look-z` | `90` | empilement de la feuille du bas |
| `options.textes` (JS) | français | `pied`, `completer`, `complet`, `ajouter`, `manque`, `ajoute`, `erreur`, `fermer` |

La feuille du bas est posée dans `<body>` : pour qu'elle suive un réglage local, déclarer
`--bq-look-accent` et `--bq-look-z` sur `:root`.

## Variantes

- `bq-look bq-look--rail` : sous 750 px, les lignes défilent à l'horizontale avec aimantation.
- `data-bq-look-remise="0"` : un seul total, sans prix barré.
- Panneau amarré : poser la pièce dans une colonne de 380 px à droite d'une scène, avec un filet
  gauche (mise en page du site, pas de la pièce).

## Accessibilité et mouvement réduit

Le « + » est un bouton avec `aria-expanded` et `aria-controls` ; les options sont de vrais boutons
radio dans un `fieldset` légendé (flèches au clavier), cibles de 44 x 40 px au moins. Les messages
(option manquante, ajout, look complet) passent par un `role="status"`. Sur mobile la feuille est un
dialogue modal : focus déplacé dedans, Tab piégé, Échap ou le voile la ferment, focus rendu au « + ».
Une seule feuille à la fois. Les prix barré et groupé sont nommés pour les lecteurs d'écran.

Avec `prefers-reduced-motion: reduce` : lignes visibles d'emblée, ni rideau ni onde, feuille et
choix sans transition, ajout sans délai.

## Performance

Aucun `requestAnimationFrame`. Un IntersectionObserver joue l'entrée une fois puis se débranche.
Les animations portent sur `transform`, `opacity`, `clip-path` et un `filter` court à l'entrée ;
le dépliage du choix anime `grid-template-rows` sur une seule ligne, 280 ms. Vignettes : 92 px de
large, fournir un `srcset` léger et `loading="lazy"`.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Look({ children, lookId }) {
  const ref = useRef(null);
  const inst = useRef(null);
  useEffect(() => {
    inst.current = window.BQ.look.init(ref.current);
    return () => inst.current.destroy();
  }, []);
  useEffect(() => { inst.current && inst.current.rafraichir(); }, [lookId]);
  return <aside ref={ref} className="bq-look" data-bq-look>{children}</aside>;
}
```

Charger `liste-produits-look.js` une fois (`<Script src strategy="afterInteractive">`). Le script
ajoute le numéro, le « + », le choix et le pied : appeler `rafraichir()` quand les lignes changent.
