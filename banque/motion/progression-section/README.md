# Progression par section

## Ce que ça fait

Une colonne de repères fixée au bord de l'écran, qui indique la section en cours et permet d'y
aller d'un clic, avec défilement fluide. Le suivi repose sur un IntersectionObserver, sans
écouteur de scroll, et la section active est marquée par `aria-current`.

## Quand s'en servir / quand l'éviter

- Oui : une page longue d'un seul tenant, avec quatre à sept sections bien nommées (portfolio,
  page de présentation, étude de cas).
- Non : en plus d'un menu qui liste déjà les mêmes ancres au même endroit, sur une page courte,
  sur une page dont les sections n'ont pas de titre clair.
- Masqué sous 720 px : sur mobile le repère latéral recouvre le texte. Prévoir que le menu
  principal donne accès aux mêmes sections.

## Intégration

```html
<link rel="stylesheet" href="progression-section.css">
<script src="progression-section.js" defer></script>

<nav class="bq-progression" data-bq-progression aria-label="Sections de la page">
  <ol>
    <li><a href="#projets"><span class="bq-progression__libelle">Projets</span></a></li>
    <li><a href="#methode"><span class="bq-progression__libelle">Méthode</span></a></li>
    <li><a href="#contact"><span class="bq-progression__libelle">Contact</span></a></li>
  </ol>
</nav>

<section id="projets">…</section>
<section id="methode">…</section>
<section id="contact">…</section>
```

Chaque lien pointe vers l'`id` d'une section. Avec un en-tête fixe, donner aux sections un
`scroll-margin-top` égal à sa hauteur.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-progression-ligne` | `0.4` | hauteur d'écran (0 = haut, 1 = bas) que la section doit traverser pour devenir active |
| `--bq-progression-bord` | `20px` | distance au bord de l'écran |
| `--bq-progression-trait` | `28px` | longueur du repère de la section active |
| `--bq-progression-z` | `40` | empilement |
| `BQ.progression.init(el, { ligne })` | `0.4` | même réglage que l'attribut |

## Variantes

- `.bq-progression--gauche` : colonne à gauche, libellés à droite des traits.
- `.bq-progression--discret` : le libellé de la section active reste caché, il ne s'affiche qu'au
  survol et au focus. Utile quand le contenu va jusqu'au bord de l'écran.
- Sur fond sombre : redéfinir `--c-fond`, `--c-texte`, `--c-texte-doux` et `--c-accent` sur la
  `nav`.

## Accessibilité et mouvement réduit

La `nav` porte un `aria-label`, les liens sont de vrais liens d'ancre (ils marchent sans JS) et
le lien de la section en cours reçoit `aria-current="location"`. Au clic, le focus est déplacé
sur la section visée pour que la tabulation reprenne au bon endroit. Les libellés restent
lisibles par les lecteurs d'écran même quand ils sont transparents, et s'affichent au focus
clavier. Zone cliquable de 28 px de haut. Avec `prefers-reduced-motion: reduce`, le défilement
est instantané et les transitions sont coupées.

## Performance

Aucun écouteur de scroll, aucune boucle : un IntersectionObserver dont la zone est réduite à une
ligne. Les repères s'animent par `transform` et `opacity` uniquement.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Progression({ sections }) {
  const ref = useRef(null);
  useEffect(() => {
    const r = window.BQ.progression.init(ref.current);
    return () => r.destroy();
  }, [sections]);
  return (
    <nav ref={ref} className="bq-progression" data-bq-progression aria-label="Sections de la page">
      <ol>
        {sections.map((s) => (
          <li key={s.id}><a href={`#${s.id}`}><span className="bq-progression__libelle">{s.titre}</span></a></li>
        ))}
      </ol>
    </nav>
  );
}
```

Les sections visées doivent être dans le DOM au moment de l'`init`. Charger
`progression-section.js` une fois (`<Script strategy="afterInteractive">`) ou transformer l'IIFE en
module : remplacer `BQ.progression = { init }` par `export { init }`.
