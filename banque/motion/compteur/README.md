# Compteur

## Ce que ça fait

Fait compter un nombre jusqu'à sa valeur quand il arrive à l'écran, au format français (espace
des milliers, virgule décimale), avec préfixe et suffixe. La valeur finale est le texte écrit dans
le HTML : sans JS, c'est elle qui s'affiche.

## Quand s'en servir / quand l'éviter

- Oui : un chiffre vrai et sourcé qui mérite qu'on s'y arrête (une contenance, une durée, une
  mesure), accompagné de la phrase qui l'explique.
- Non : une rangée de quatre nombres nus posés là pour remplir. Un repère suivi d'une phrase vaut
  mieux que quatre compteurs.
- Non : un prix dans un tunnel d'achat, une donnée que le visiteur doit lire tout de suite.
- Les valeurs de la démo sont des repères d'infusion génériques et des montants d'exemple : les
  remplacer par les chiffres réels du client.

## Intégration

```html
<link rel="stylesheet" href="compteur.css">
<script src="compteur.js" defer></script>

<span data-bq-compteur>70 °C</span>
<span data-bq-compteur>12 480,50 €</span>
```

Le script lit dans le texte le préfixe, le nombre, ses décimales et le suffixe. À la fin du
décompte, il remet le texte d'origine au caractère près. Pour une valeur que le texte ne permet
pas de deviner (nombre négatif, texte du type « 3 sur 5 »), la donner dans l'attribut :
`data-bq-compteur="-12.5"`.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-compteur` | lu dans le texte | valeur d'arrivée, en notation JS (`1250.5`) |
| `data-bq-compteur-depuis` | `0` | valeur de départ |
| `data-bq-compteur-duree` | `1400` | durée du décompte, en ms |
| `data-bq-compteur-delai` | `0` | attente avant le départ, en ms (pour décaler des voisins) |
| `data-bq-compteur-decimales` | lu dans le texte | nombre de décimales pendant le décompte |
| `data-bq-compteur-prefixe` | lu dans le texte | texte avant le nombre |
| `data-bq-compteur-suffixe` | lu dans le texte | texte après le nombre |
| `data-bq-compteur-locale` | `fr-FR` | format des nombres (`de-DE`, `en-GB`…) |
| `--bq-compteur-alignement` | `inherit` | alignement du nombre dans sa largeur réservée (`end` dans un tableau) |
| `BQ.compteur.init(el, { duree, locale, marge })` | `1400`, `fr-FR`, `0px 0px -12% 0px` | réglages communs et marge de déclenchement |

## Variantes

- Plusieurs compteurs voisins : `data-bq-compteur-delai` de 120 ms en 120 ms.
- Départ ailleurs qu'à zéro (une température, une année) : `data-bq-compteur-depuis="20"`.
- Colonne de tableau : `--bq-compteur-alignement: end`.

## Accessibilité et mouvement réduit

La valeur finale est gardée dans un `span` réservé aux lecteurs d'écran, le nombre animé porte
`aria-hidden` : rien n'est annoncé en boucle. Avec `prefers-reduced-motion: reduce`, le script ne
fait rien et le texte du HTML reste affiché. Sans JS, même résultat. Les chiffres sont en
`tabular-nums` et la largeur finale est réservée, le texte voisin ne bouge donc pas.

## Performance

Un `requestAnimationFrame` par compteur, qui ne dure que le temps du décompte et s'arrête seul.
Le texte n'est réécrit que si la valeur affichée change. Un IntersectionObserver qui se débranche
après le déclenchement, aucun écouteur de scroll.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Compteur({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const r = window.BQ.compteur.init(ref.current);
    return () => r.destroy();
  }, [children]);
  return <span ref={ref} data-bq-compteur>{children}</span>;
}
```

`children` doit être une chaîne (`"12 480,50 €"`). Charger `compteur.js` une fois
(`<Script strategy="afterInteractive">`) ou transformer l'IIFE en module : remplacer
`BQ.compteur = { init }` par `export { init }`.
