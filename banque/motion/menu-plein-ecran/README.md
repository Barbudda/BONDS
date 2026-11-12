# Menu plein écran

## Ce que ça fait

Un bouton burger ouvre un panneau qui descend en rideau sur tout l'écran ; les liens montent l'un
après l'autre derrière un masque. L'icône passe du burger à la croix, le focus reste dans le menu,
Échap ferme et la page derrière ne défile plus.

## Quand s'en servir / quand l'éviter

- Oui : navigation mobile de n'importe quel site, navigation principale d'un site vitrine ou d'un
  portfolio de cinq à sept entrées, quand on veut une page d'accueil sans barre de liens.
- Non : sur ordinateur pour un site où l'on navigue beaucoup (boutique, documentation) : cacher
  la navigation derrière un clic coûte cher. Dans ce cas, n'afficher le burger qu'en dessous d'une
  largeur (voir Variantes).

## Intégration

```html
<link rel="stylesheet" href="menu-plein-ecran.css">
<script src="menu-plein-ecran.js" defer></script>

<button class="bq-menu__bouton" type="button" aria-expanded="false" aria-controls="menu-principal">
  <svg class="bq-menu__icone" viewBox="0 0 24 24" aria-hidden="true" fill="none"
       stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
    <path class="bq-menu__trait bq-menu__trait--haut" d="M4 9h16"/>
    <path class="bq-menu__trait bq-menu__trait--bas" d="M4 15h16"/>
  </svg>
  <span data-bq-menu-libelle>Menu</span>
</button>

<div class="bq-menu" id="menu-principal" data-bq-menu>
  <nav aria-label="Navigation principale">
    <ul class="bq-menu__liste">
      <li><a class="bq-menu__lien" href="/thes"><span>Les thés</span></a></li>
      <li><a class="bq-menu__lien" href="/salon"><span>Le salon</span></a></li>
    </ul>
  </nav>
  <div class="bq-menu__pied">Horaires, adresse, contact…</div>
</div>
```

Le bouton désigne le panneau par `aria-controls`. Le `<span>` dans chaque lien est obligatoire :
c'est lui qui glisse derrière le masque. Si le bouton n'a pas de libellé visible, lui donner un
`aria-label="Menu"`. Le logo et tout ce qui doit rester visible au-dessus du panneau prennent un
`z-index` supérieur à `--bq-menu-z`.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-menu-fond` | `var(--c-texte)` | fond du panneau |
| `--bq-menu-texte` | `var(--c-fond)` | couleur des liens et du bouton quand le menu est ouvert |
| `--bq-menu-duree` | `700ms` | durée du rideau à l'ouverture (fermeture : 70 % de cette durée) |
| `--bq-menu-delai` | `220ms` | attente avant l'entrée du premier lien |
| `--bq-menu-decalage` | `70ms` | écart entre deux liens |
| `--bq-menu-corps` | `var(--t-3xl)` | taille des liens |
| `--bq-menu-z` | `100` | niveau d'empilement du panneau (le bouton est un cran au-dessus) |
| `data-bq-menu-libelle` | absent | sur le `<span>` du bouton : son texte passe à « Fermer » à l'ouverture |
| `data-bq-menu-fermer` (sur le bouton) | `Fermer` | libellé du bouton quand le menu est ouvert |
| `data-bq-menu-clic="garde"` (sur le panneau) | ferme | ne pas fermer le menu au clic sur un lien |
| `BQ.menu.init(el, { fermerAuClic: false })` | `true` | même réglage en option |

`--bq-menu-texte` et `--bq-menu-z` se posent sur `:root` (le bouton les lit aussi).

## Variantes

- Fond d'accent : `:root { --bq-menu-fond: var(--c-accent); --bq-menu-texte: var(--c-accent-texte); }`.
- Burger en mobile seulement : au-dessus d'une largeur, annuler le panneau avec

  ```css
  @media (min-width: 900px) {
    .bq-menu-pret .bq-menu__bouton { display: none; }
    .bq-menu-pret .bq-menu { position: static; visibility: visible; clip-path: none; /* puis votre mise en page */ }
    .bq-menu-pret .bq-menu__lien > span { transform: none; }
  }
  ```

- Pilotage depuis le code : `const m = BQ.menu.init(); m.ouvrir(); m.fermer();`.

## Accessibilité et mouvement réduit

`aria-expanded` suit l'état, le libellé du bouton passe à « Fermer ». Menu ouvert : Tab et
Maj+Tab tournent entre le bouton et les liens du panneau, Échap ferme et rend le focus au bouton,
le scroll de la page est bloqué (avec compensation de la barre de défilement). Menu fermé : le
panneau est en `visibility: hidden`, ses liens sont hors tabulation. Sans JS, le bouton n'existe
pas et la navigation s'affiche dans la page. Avec `prefers-reduced-motion: reduce`, le panneau
apparaît et disparaît d'un coup, liens déjà en place.

## Performance

Tout est en transitions CSS sur `clip-path`, `transform` et `opacity` ; le script ne fait que
basculer une classe. Une seule lecture de mise en page, à l'ouverture, pour mesurer la barre de
défilement. L'écouteur clavier n'existe que pendant que le menu est ouvert.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export function Menu({ children }) {
  const ref = useRef(null);
  const menu = useRef(null);
  const chemin = usePathname();
  useEffect(() => {
    menu.current = window.BQ.menu.init(ref.current);
    return () => menu.current.destroy();
  }, []);
  // Filet de sécurité : fermer à chaque changement de page.
  useEffect(() => { menu.current?.fermer(); }, [chemin]);
  return <div ref={ref} className="bq-menu" id="menu-principal" data-bq-menu>{children}</div>;
}
```

Le bouton (avec `aria-controls="menu-principal"`) peut vivre dans un autre composant : le script le
retrouve par l'`id`. `destroy()` ferme le menu et libère le scroll.
