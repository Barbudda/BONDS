# Texte défilant au scroll

## Ce que ça fait

Une grande ligne de texte qui glisse horizontalement quand la page défile : elle avance avec le
scroll, part plus loin quand on scrolle vite, puis revient à sa place en s'amortissant. Elle suit
le sens du scroll et s'arrête avec lui, contrairement à un bandeau qui tourne en boucle.

## Quand s'en servir / quand l'éviter

- Oui : une respiration entre deux sections, avec trois ou quatre mots qui disent le métier.
  Deux lignes en sens opposés fonctionnent bien.
- Non : pour une information à lire en entier (horaires, adresse, promesse principale) : une
  partie du texte est toujours hors champ.
- Non : plus de deux fois par page, ni collé à une autre animation de texte.

## Intégration

```html
<link rel="stylesheet" href="texte-defilant-scroll.css">
<script src="texte-defilant-scroll.js" defer></script>

<p class="bq-defilant" data-bq-defilant>
  <span class="bq-defilant__piste">Planches shapées à la main / Réparations / Glaçage sur mesure /</span>
</p>
```

Le script répète le contenu de `__piste` (trois fois par défaut) pour couvrir la largeur ; les
copies portent `aria-hidden`. Le texte doit se terminer par son séparateur. Si la ligne est plus
courte que l'écran même répétée, augmenter `data-bq-defilant-repete`.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-defilant-sens` | `-1` | `-1` : part vers la gauche quand on descend ; `1` : vers la droite |
| `data-bq-defilant-derive` | `0.15` | pixels horizontaux par pixel scrollé (`0` = seul l'élan joue) |
| `data-bq-defilant-elan` | `70` | poussée supplémentaire, en pixels par px/ms de vitesse de scroll |
| `data-bq-defilant-amorti` | `260` | temps de retour, en ms (plus grand = plus mou) |
| `data-bq-defilant-incline` | `0` | inclinaison maximale en degrés pendant un scroll rapide |
| `data-bq-defilant-repete` | `3` | nombre de copies du texte |
| `--bq-defilant-ecart` | `0.5em` | espace entre deux copies |
| `BQ.defilant.init(el, { derive, elan, amorti })` | `0.15`, `70`, `260` | mêmes réglages pour toutes les lignes |

## Variantes

- Deux lignes croisées : la seconde avec `data-bq-defilant-sens="1"`.
- Nerveux : `data-bq-defilant-elan="120" data-bq-defilant-incline="6"`.
- Très calme : `data-bq-defilant-derive="0.08" data-bq-defilant-elan="0"`.

## Accessibilité et mouvement réduit

Avec `prefers-reduced-motion: reduce`, le script ne fait rien : le texte reste un paragraphe
ordinaire, qui revient à la ligne, sans copie. Sans JS, même chose. En mode actif, seul le texte
d'origine est lu par les lecteurs d'écran. Prévoir une mise en forme correcte du texte statique
(il peut tenir sur plusieurs lignes).

## Performance

N'anime que `transform`. Largeurs et positions sont mesurées au chargement, après les polices et
à chaque changement de taille, jamais dans la boucle. La boucle `requestAnimationFrame` ne tourne
que lorsqu'une ligne est à l'écran et l'onglet visible ; elle lit `pageYOffset`, calcule, et
n'écrit que si la valeur change. Le lissage est indépendant de la fréquence d'affichage.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Defilant({ children, sens = -1 }) {
  const ref = useRef(null);
  useEffect(() => {
    const r = window.BQ.defilant.init(ref.current);
    return () => r.destroy();
  }, [children]);
  return (
    <p ref={ref} className="bq-defilant" data-bq-defilant data-bq-defilant-sens={sens}>
      <span className="bq-defilant__piste">{children}</span>
    </p>
  );
}
```

`children` doit être du texte simple : le script réécrit le contenu de la piste et `destroy()` le
remet. Charger `texte-defilant-scroll.js` une fois (`<Script strategy="afterInteractive">`) ou
transformer l'IIFE en module : remplacer `BQ.defilant = { init }` par `export { init }`.
