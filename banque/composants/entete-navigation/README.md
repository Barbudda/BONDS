# En-tête de navigation

## Ce que ça fait

En-tête fixe qui se cache quand on descend et revient dès qu'on remonte, transparent tant qu'il
survole le hero puis opaque. Lien actif souligné, lien d'évitement, et en mobile un menu simple :
un bouton, un panneau, `aria-expanded`, fermeture à Échap.

## Quand s'en servir / quand l'éviter

- Oui : site vitrine de trois à six destinations, avec une action principale (réserver, demander
  un devis).
- Non : plus de six liens ou des sous-menus (il faut un vrai méga-menu), ou une page courte qui
  tient en deux écrans : un en-tête simple, non fixe, suffit.

## Intégration

```html
<link rel="stylesheet" href="entete-navigation.css">
<script src="entete-navigation.js" defer></script>

<a class="bq-entete__evitement" href="#contenu">Aller au contenu</a>
<header class="bq-entete" data-bq-entete data-bq-entete-hero="#hero">
  <a class="bq-entete__marque" href="/">Cap Figuier Voile</a>
  <button class="bq-entete__bascule" type="button" aria-expanded="false" aria-controls="menu-principal" hidden>
    <span class="bq-entete__bascule-traits" aria-hidden="true"></span>
    <span class="bq-entete__bascule-texte">Menu</span>
  </button>
  <nav class="bq-entete__nav" id="menu-principal" aria-label="Navigation principale">
    <ul class="bq-entete__liste">
      <li><a href="/flotte" aria-current="page">La flotte</a></li>
      <li><a href="/tarifs">Tarifs et saisons</a></li>
      <li><a href="/skipper">Sortir avec un skipper</a></li>
    </ul>
    <a class="bq-entete__action" href="/reserver">Réserver une sortie</a>
  </nav>
</header>

<main id="contenu" tabindex="-1">
  <section id="hero">…</section>
</main>
```

L'en-tête est en `position: fixed` : le hero passe dessous. Sur une page sans hero, retirer
`data-bq-entete-hero` (l'en-tête reste opaque) et donner à `main` un
`padding-top: var(--bq-entete-hauteur, 68px)`. Si aucun lien ne porte `aria-current`, le script
le pose sur celui dont le chemin correspond à l'adresse.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-entete-hero` | aucun | sélecteur du hero ; tant qu'il passe sous la barre, elle est transparente |
| `data-bq-entete-seuil` | `8` | pixels de défilement ignorés avant de cacher ou montrer |
| `data-bq-entete-fermer` | `Fermer` | libellé du bouton quand le panneau est ouvert |
| `--bq-entete-hauteur` | `68px` | hauteur minimale de la barre |
| `--bq-entete-fond` | `var(--c-fond)` | fond de la barre opaque et du panneau |
| `--bq-entete-encre-hero` | `var(--c-texte)` | couleur du texte quand la barre est transparente |
| `--bq-entete-actif` | `var(--c-accent)` | couleur du soulignement du lien actif |
| `--bq-entete-haut` | `0px` | décalage si un bandeau est fixé au-dessus |
| `--bq-entete-z` | `40` | plan d'empilement |
| `BQ.entete.init(el, { seuil, hero })` | | mêmes réglages par le code |

Le passage en menu replié se fait à 860 px, écrit dans les deux media queries du CSS.

## Variantes

- `bq-entete--hero-sombre` : texte en `--c-fond` tant que la barre survole un hero foncé (photo,
  vidéo). Vérifier le contraste sur l'image réelle.
- Sans `data-bq-entete-hero` : barre toujours opaque.

## Accessibilité et mouvement réduit

Lien d'évitement en premier dans la page, visible au focus. Le bouton est un `<button>` avec
`aria-expanded` et `aria-controls`, son libellé visible passe de « Menu » à « Fermer ». Échap
ferme le panneau et rend le focus au bouton ; un clic hors de l'en-tête ou sur un lien le ferme
aussi. Le panneau fermé est en `visibility: hidden`, donc hors tabulation. La barre ne se cache
jamais quand le focus est dedans ou que le panneau est ouvert, et réapparaît dès qu'un de ses
éléments reçoit le focus. Avec `prefers-reduced-motion: reduce`, mêmes états sans transition.
Sans JS : barre opaque, liens affichés sur une seconde ligne en mobile, pas de bouton.

## Performance

Le sens du défilement ne peut pas se lire avec un observer : un seul écouteur `scroll` passif,
regroupé par `requestAnimationFrame`, qui ne lit que `window.scrollY`. La hauteur de la barre est
mesurée à l'initialisation et au redimensionnement, jamais dans la boucle. L'état transparent
passe par un IntersectionObserver. Seul `transform` est animé pour cacher la barre.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Entete({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const e = window.BQ.entete.init(ref.current);
    return () => e.destroy();
  }, []);
  return <header ref={ref} className="bq-entete" data-bq-entete data-bq-entete-hero="#hero">{children}</header>;
}
```

Avec le routeur de Next, poser `aria-current="page"` soi-même à partir de `usePathname()` : le
script ne relit pas l'adresse après une navigation côté client.
