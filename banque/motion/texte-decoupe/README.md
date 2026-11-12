# Texte découpé

## Ce que ça fait

Coupe un titre ou un paragraphe en lignes, en mots ou en lettres, puis fait monter chaque morceau
de sous un masque, en décalé. Le texte d'origine reste intact pour les lecteurs d'écran et les
lignes sont recalculées quand la largeur change.

## Quand s'en servir / quand l'éviter

- Oui : le titre du hero (au chargement), un titre de section, une accroche courte. Une ou deux
  fois par page.
- Non : sur un texte long (plus de quatre ou cinq lignes), sur un texte qui contient des liens ou
  du gras (la découpe ne garde que le texte brut), sur un élément que le visiteur revoit souvent.
- Le mode `lettres` casse le crénage de la police : à réserver à un mot seul, en grand.

## Intégration

```html
<link rel="stylesheet" href="texte-decoupe.css">
<script src="texte-decoupe.js" defer></script>

<h1 data-bq-decoupe data-bq-decoupe-quand="chargement">Le thé se cueille au printemps</h1>
<h2 data-bq-decoupe="mots">On infuse court, on goûte, on recommence</h2>
```

Après découpe, l'élément contient le texte complet dans un `span` réservé aux lecteurs d'écran et
les morceaux dans un `span aria-hidden`. Rien à écrire à la main.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-decoupe` | `lignes` | `lignes`, `mots` ou `lettres` |
| `data-bq-decoupe-quand` | `scroll` | `scroll` (à l'arrivée à l'écran) ou `chargement` (dès que les polices sont là) |
| `data-bq-decoupe-decalage` | `90ms` / `45ms` / `22ms` | écart entre deux morceaux (lignes / mots / lettres) |
| `--bq-decoupe-decalage` | idem | même réglage, côté CSS |
| `--bq-decoupe-duree` | `var(--d-tres-lent)` = 900 ms | durée de la montée d'un morceau |
| `--bq-decoupe-distance` | `125%` | hauteur de départ sous le masque |
| `BQ.decoupe.init(el, { seuil })` | `0.2` | part visible qui déclenche (mode scroll) |
| `BQ.decoupe.init(el, { marge })` | `0px 0px -10% 0px` | déclenche un peu avant le bas de l'écran |

## Variantes

- Hero : `data-bq-decoupe data-bq-decoupe-quand="chargement"` sur le `h1`, puis le même attribut
  sur le chapô avec `data-bq-decoupe-decalage="70ms"`.
- Titre de section : `data-bq-decoupe="mots"`.
- Mot isolé en très grand : `data-bq-decoupe="lettres"`.
- Entrée plus nerveuse : `--bq-decoupe-duree: 600ms; --bq-decoupe-distance: 105%`.

## Accessibilité et mouvement réduit

Le texte complet est conservé dans un `span` visuellement masqué, les morceaux portent
`aria-hidden` : un lecteur d'écran lit la phrase d'un seul tenant. Avec
`prefers-reduced-motion: reduce`, le script ne découpe rien et le texte s'affiche tel quel. Sans
JS, même résultat : l'état caché n'existe que sur un élément déjà découpé.

## Performance

N'anime que `transform`. Les lignes sont mesurées une fois après le chargement des polices, puis
seulement quand la largeur de l'élément change (resize, avec 150 ms d'attente). Aucune boucle,
aucun écouteur de scroll : un IntersectionObserver qui se débranche après l'entrée.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function TitreDecoupe({ children, mode = "lignes" }) {
  const ref = useRef(null);
  useEffect(() => {
    const r = window.BQ.decoupe.init(ref.current);
    return () => r.destroy();
  }, [children]);
  return <h2 ref={ref} data-bq-decoupe={mode}>{children}</h2>;
}
```

`children` doit être une chaîne. `destroy()` remet le HTML d'origine, ce qui évite les conflits
avec le rendu de React. Charger `texte-decoupe.js` une fois (`<Script strategy="afterInteractive">`)
ou transformer l'IIFE en module : remplacer `BQ.decoupe = { init }` par `export { init }`.
