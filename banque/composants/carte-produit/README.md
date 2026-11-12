# Carte produit

## Ce que ça fait

Carte de boutique : visuel au format réservé, nom, matière, prix, choix de couleur par pastilles
(de vrais boutons radio) et bouton d'ajout qui passe par « en cours », « ajouté » puis revient.
Fournie avec sa grille responsive. Le panier n'est pas inclus : la carte prévient, on branche.

## Quand s'en servir / quand l'éviter

- Oui : page boutique ou sélection de quatre à trente produits (objets, planches en stock,
  coffrets, bons cadeaux).
- Non : pour un produit unique (une page dédiée), pour des produits à options multiples (taille
  + couleur + gravure : le choix se fait sur la fiche), ou pour présenter des prestations
  (`liste-prestations`).

## Intégration

```html
<link rel="stylesheet" href="carte-produit.css">
<script src="carte-produit.js" defer></script>

<ul class="bq-produit-grille">
  <li>
    <article class="bq-produit" data-bq-produit="theiere-fonte">
      <div class="bq-produit__visuel">
        <img src="theiere-noir.avif" alt="Théière ronde en fonte, anse haute" width="800" height="1000" loading="lazy">
        <span class="bq-produit__etiquette">Nouveau</span>
      </div>
      <h3 class="bq-produit__nom"><a href="/boutique/theiere-fonte">Théière en fonte, 60 cl</a></h3>
      <p class="bq-produit__prix">68 €</p>
      <p class="bq-produit__matiere">Fonte émaillée à l'intérieur, filtre inox</p>
      <fieldset class="bq-produit__couleurs">
        <legend>Couleur : <span class="bq-produit__couleur-choisie">Noir de fumée</span></legend>
        <div class="bq-produit__pastilles">
          <label class="bq-produit__couleur">
            <input type="radio" name="couleur-theiere" value="noir" checked data-bq-produit-image="theiere-noir.avif">
            <span class="bq-produit__pastille" style="--bq-produit-teinte: #2b2a28"></span>
            <span class="bq-produit__couleur-nom">Noir de fumée</span>
          </label>
          <label class="bq-produit__couleur">
            <input type="radio" name="couleur-theiere" value="vert" data-bq-produit-image="theiere-vert.avif">
            <span class="bq-produit__pastille" style="--bq-produit-teinte: #55624a"></span>
            <span class="bq-produit__couleur-nom">Vert mousse</span>
          </label>
        </div>
      </fieldset>
      <button class="bq-produit__ajout" type="button">Ajouter au panier</button>
      <p class="bq-produit__etat" role="status"></p>
    </article>
  </li>
</ul>
```

- `data-bq-produit` porte l'identifiant du produit, renvoyé à l'ajout.
- Le `name` des radios est unique par carte.
- La teinte d'une pastille est une donnée du produit, écrite en ligne : c'est la seule couleur
  qui ne vient pas du thème.
- Sans couleurs : retirer le `fieldset`. Épuisé : classe `bq-produit--epuise` et bouton
  `disabled` au libellé explicite.

**Brancher le panier.** Soit écouter l'événement, soit fournir la fonction d'ajout (elle renvoie
une promesse ; rejetée, le bouton propose de réessayer) :

```js
document.addEventListener("bq:produit:ajout", (e) => panier.ajouter(e.detail)); // { id, nom, couleur }
// ou
BQ.produit.ajouter = (detail) => fetch("/panier", { method: "POST", body: JSON.stringify(detail) })
  .then((r) => { if (!r.ok) throw new Error(r.status); });
```

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-produit-min` | `240px` | largeur minimale d'une carte dans la grille |
| `--bq-produit-ratio` | `4 / 5` | format réservé du visuel |
| `--bq-produit-fond` | `var(--c-surface)` | fond du visuel (visible pendant le chargement et autour d'un détourage) |
| `--bq-produit-rayon` | `var(--r-s)` | rayon du visuel |
| `--bq-produit-teinte` (sur une pastille) | `var(--c-surface-2)` | couleur de la pastille |
| `data-bq-produit-image` (sur un radio) | aucun | image affichée quand cette couleur est choisie |
| `BQ.produit.init(el, { ajouter, dureeConfirmation, textes })` | `2200` ms | fonction d'ajout, durée de l'état « ajouté », libellés `enCours`, `ajoute`, `echec` |

Sans photo par couleur, le script expose la teinte choisie dans `--bq-produit-teinte-active` sur
le visuel : un SVG ou un fond peut s'en servir (c'est ce que fait la démo).

## Variantes

- `bq-produit-grille--serree` : cartes de 150 px au minimum, soit deux colonnes à 375 px.
- `bq-produit--epuise` : visuel atténué, à associer à l'étiquette « Épuisé » et au bouton
  désactivé.
- `bq-produit__etiquette` : facultative, pour un état réel (« Nouveau », « Épuisé », « Fait à la
  commande »), pas pour une promotion permanente.

## Accessibilité et mouvement réduit

Les pastilles sont des boutons radio dans un `fieldset` : flèches pour changer, nom de chaque
couleur lu par les lecteurs d'écran, nom de la couleur choisie affiché en clair dans la légende
(la couleur n'est jamais la seule information). Zone de clic de 36 px, anneau double sur la
pastille cochée, anneau de focus distinct. Le visuel et le nom mènent à la fiche par un seul lien
(pas de lien en double dans la tabulation). L'ajout est annoncé par une zone `role="status"` :
« Théière en fonte, 60 cl (Vert mousse) : ajouté au panier. » Le bouton garde le focus pendant
l'ajout. Avec `prefers-reduced-motion: reduce`, pas de transition et l'anneau d'attente est fixe.

## Performance

Le format du visuel est réservé par `aspect-ratio` : aucun saut à l'arrivée des images. Mettre
`loading="lazy"` sauf sur la première rangée. Deux écouteurs délégués par carte.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function GrilleProduits({ children, ajouter }) {
  const ref = useRef(null);
  useEffect(() => {
    const p = window.BQ.produit.init(ref.current, { ajouter });
    return () => p.destroy();
  }, [ajouter]);
  return <ul ref={ref} className="bq-produit-grille">{children}</ul>;
}
```

En JSX, la teinte s'écrit `style={{ "--bq-produit-teinte": "#2b2a28" }}` et le radio coché
`defaultChecked`.
