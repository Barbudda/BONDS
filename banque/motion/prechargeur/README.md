# Préchargeur

## Ce que ça fait

Un écran d'entrée court avec un compteur de 0 à 100 qui suit le vrai chargement de la page (images,
polices, événement `load`), puis se lève en rideau. Il ne se rejoue pas dans la même session et ne
retient jamais le visiteur plus que nécessaire.

## Quand s'en servir / quand l'éviter

- Oui : page d'accueil d'un site très visuel (grandes photos, police de titre à charger) où l'on
  préfère une entrée propre à un affichage par morceaux.
- Non : sur une page légère (le préchargeur devient le seul temps d'attente), sur les pages
  intérieures, sur une boutique ou une page de contact où l'on arrive depuis Google pour une
  information précise. Mesurer d'abord : si la page s'affiche en moins d'une seconde, s'en passer.

## Intégration

```html
<head>
  <link rel="stylesheet" href="prechargeur.css">
  <script src="prechargeur.js"></script> <!-- dans <head>, sans defer -->
</head>
<body>
  <div class="bq-prechargeur" data-bq-prechargeur>
    <span class="bq-prechargeur__nom">Le Comptoir des Halles</span>
    <span class="bq-prechargeur__compte" data-bq-prechargeur-compte aria-hidden="true">0</span>
    <span class="bq-prechargeur__barre" data-bq-prechargeur-barre></span>
  </div>
  …
</body>
```

Le script est petit et doit s'exécuter avant le premier rendu : c'est lui qui décide d'afficher
l'écran, ce qui évite de voir la page une fraction de seconde. Le nom et la barre sont facultatifs.
Pour lancer les entrées du hero quand le rideau part :

```js
document.addEventListener("bq:prechargeur:sortie", lancerLeHero);
document.addEventListener("bq:prechargeur:fin", lancerLeHero); // émis aussi quand l'écran est sauté
```

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-prechargeur-min` | `600` | durée minimale du compteur en ms, plafonnée à 1200 |
| `data-bq-prechargeur-max` | `6000` | délai en ms après lequel on n'attend plus les ressources lentes |
| `--bq-prechargeur-duree` | `900ms` | durée du rideau de sortie |
| `--bq-prechargeur-fond` | `var(--c-texte)` | fond de l'écran |
| `--bq-prechargeur-texte` | `var(--c-fond)` | couleur du compteur et de la barre |
| `--bq-prechargeur-corps` | `var(--t-hero)` | taille du compteur |
| `--bq-prechargeur-trait` | `2px` | épaisseur de la barre |
| `--bq-prechargeur-z` | `1000` | niveau d'empilement |
| `BQ.prechargeur.init(el, { min, max, forcer })` | `600`, `6000`, `false` | mêmes réglages ; `forcer` ignore la session |

## Variantes

- Compteur seul : retirer `.bq-prechargeur__nom` et `.bq-prechargeur__barre`.
- Fond d'accent : `:root { --bq-prechargeur-fond: var(--c-accent); --bq-prechargeur-texte: var(--c-accent-texte); }`.
- Compteur centré : `html.bq-prechargeur-actif .bq-prechargeur { place-content: center; justify-items: center; }`.
- Sans durée minimale (sort dès que tout est chargé) : `data-bq-prechargeur-min="0"`.

## Accessibilité et mouvement réduit

L'écran porte `role="progressbar"` avec `aria-valuenow` tenu à jour et le libellé « Chargement de
la page » (modifiable par `aria-label`). Avec `prefers-reduced-motion: reduce`, il ne s'affiche
pas du tout : la page est là d'emblée. Sans JS non plus, puisque c'est le script qui le rend
visible. Si le script s'interrompt en route, une règle CSS masque l'écran et rend le défilement au
bout de 8 secondes.

## Performance

Le compteur avance à la vitesse du chargement réel : images non différées du document (une image
en `loading="lazy"` n'est pas attendue), `document.fonts.ready`, puis `load`. Le seul délai
artificiel est `min`, 1,2 s au plus. La boucle `requestAnimationFrame` n'écrit qu'un `transform` et
un texte, et s'arrête à 100. La mémoire de session passe par `sessionStorage` dans un `try/catch` :
en navigation privée stricte ou en `file://` selon le navigateur, l'écran peut simplement rejouer
à chaque page. Attention au LCP : pendant l'écran, le plus grand élément visible est le
préchargeur lui-même.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Prechargeur({ nom }) {
  const ref = useRef(null);
  useEffect(() => {
    const p = window.BQ.prechargeur.init(ref.current);
    return () => p.destroy();
  }, []);
  return (
    <div ref={ref} className="bq-prechargeur" data-bq-prechargeur>
      <span className="bq-prechargeur__nom">{nom}</span>
      <span className="bq-prechargeur__compte" data-bq-prechargeur-compte aria-hidden="true">0</span>
      <span className="bq-prechargeur__barre" data-bq-prechargeur-barre />
    </div>
  );
}
```

Charger le script avec `<Script src="/prechargeur.js" strategy="beforeInteractive" />` dans le
layout racine pour garder la pose de classe avant le premier rendu, et ne monter le composant que
sur la page d'accueil.
