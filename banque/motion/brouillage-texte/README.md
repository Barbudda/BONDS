# Brouillage de texte

## Ce que ça fait

Les caractères d'un libellé défilent au hasard puis se fixent de gauche à droite, comme un texte
qui se décode. L'effet se déclenche au survol, au focus clavier ou à l'entrée dans l'écran ; le
vrai texte reste lu normalement par les lecteurs d'écran.

## Quand s'en servir / quand l'éviter

- Oui : libellés courts en police à chasse fixe (navigation, surtitre, bouton, étiquette
  technique), sur un site au ton atelier, technique ou automobile.
- Non : sur un titre ou une phrase de plus de trente caractères (illisible pendant l'effet), sur
  du texte en police proportionnelle (la largeur danse), sur chaque élément d'une page, sur un
  texte qui contient des balises (`<em>`, `<a>`) : le script l'ignore.

## Intégration

```html
<link rel="stylesheet" href="brouillage-texte.css">
<script src="brouillage-texte.js" defer></script>

<a href="/prestations" data-bq-brouillage>Prestations</a>
<span data-bq-brouillage="entree">Protection céramique</span>
<a class="bouton" href="/devis"><span data-bq-brouillage>Demander un devis</span></a>
```

L'attribut pose déjà la police à chasse fixe (`--f-mono`). Placé dans un lien ou un bouton, le
texte réagit au survol de tout le lien.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-brouillage` | `survol` | `survol` (et focus clavier), `entree` (une fois, à l'écran) ou `les-deux` |
| `data-bq-brouillage-duree` | `700` | durée du décodage en ms |
| `data-bq-brouillage-pas` | `40` | intervalle en ms entre deux tirages de caractères |
| `data-bq-brouillage-jeu` | `ABCDEFGHJKLMNPRSTUVXYZ0123456789/+#` | caractères tirés au hasard |
| `--bq-brouillage-police` | `var(--f-mono)` | police à chasse fixe |
| `--bq-brouillage-retrait` | `0.55` | opacité des caractères pas encore décodés |
| `BQ.brouillage.init(el, { duree, pas, jeu })` | `700`, `40`, jeu ci-dessus | mêmes réglages en options |

Pour déclencher depuis le code : `element.bqBrouillage.jouer()`.

## Variantes

- Binaire : `data-bq-brouillage-jeu="01"`.
- Lent et lisible : `data-bq-brouillage-pas="90" data-bq-brouillage-duree="1200"`.
- Sans retrait des caractères en attente : `style="--bq-brouillage-retrait: 1"`.

## Accessibilité et mouvement réduit

Le texte animé est `aria-hidden`. Sur un lien, un bouton ou un titre, le vrai texte est posé en
`aria-label` ; sur un élément neutre (`<span>`, `<p>`), il est dupliqué dans un `<span>` masqué
visuellement, car `aria-label` n'y est pas fiable. Au tactile, pas de déclenchement au toucher (le
mode `entree` reste actif). Avec `prefers-reduced-motion: reduce`, le script ne touche à rien : le
texte reste statique. Sans JS, le texte est simplement là.

## Performance

Une boucle `requestAnimationFrame` par texte en cours d'effet, arrêtée à la fin du décodage ; le
texte n'est réécrit que tous les 40 ms. La chasse fixe évite tout recalcul de largeur des éléments
voisins. Le mode `entree` utilise un IntersectionObserver qui se débranche après la première
lecture.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Brouille({ children, mode = "survol" }) {
  const ref = useRef(null);
  useEffect(() => {
    const b = window.BQ.brouillage.init(ref.current);
    return () => b.destroy();
  }, [children]);
  return <span ref={ref} data-bq-brouillage={mode}>{children}</span>;
}
```

`children` doit être une chaîne. Le script remplace le contenu du `<span>` : `destroy()` le
restaure avant que React ne le mette à jour, d'où `children` dans les dépendances.
