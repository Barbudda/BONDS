---
name: verre-liquide
description: La recette mesurée d'une matière de verre nette, type « liquid glass », en CSS pur. À utiliser quand une interface sombre demande des panneaux translucides qui aient l'air de verre et pas de plastique, ou quand des cadres existants paraissent mous. Couvre l'arête, l'épaisseur, les ombres, le reflet qui suit le pointeur, le retour au toucher, et le repli mobile.
version: 1.0.0
license: MIT
metadata:
  auteur: BONDS
  tags: css verre glassmorphism matière sombre
---

# Verre liquide

Le glassmorphism ordinaire tient en deux lignes — un fond translucide et un `backdrop-filter` — et
donne une matière molle, reconnaissable, qui ressemble à du plastique dépoli. Ce qui sépare ça
d'une vraie vitre tient à des valeurs précises, pas à une intention.

## Ce qui fait la différence

Une vitre prend la lumière **sur une arête**, pas sur une pente. Elle est **plus sombre en bas**,
où on regarde à travers son épaisseur. Et elle **pose une ombre proche** en plus de son ombre
lointaine, sinon elle flotte sans peser.

```css
.verre {
  position: relative;
  background-color: color-mix(in oklab, var(--encre-claire) 3%, transparent);
  backdrop-filter: blur(18px) saturate(148%) brightness(1.04);
  box-shadow:
    /* L'arête du haut, franche : c'est elle qui fait lire l'épaisseur. */
    inset 0 1px 0 0 color-mix(in oklab, var(--encre-claire) 44%, transparent),
    inset 1px 0 0 0 color-mix(in oklab, var(--encre-claire) 22%, transparent),
    inset -1px 0 0 0 color-mix(in oklab, var(--encre-claire) 16%, transparent),
    /* Le bombé, serré sur deux pixels. Au-delà, ça devient du plastique. */
    inset 2px 2px 0.5px -2.5px color-mix(in oklab, var(--encre-claire) 72%, transparent),
    inset -2px -2px 0.5px -2.5px color-mix(in oklab, var(--encre-claire) 54%, transparent),
    /* L'épaisseur, en bas : le verre y est plus profond, donc plus sombre. */
    inset 0 -1px 0 0 oklch(0% 0 0 / 0.42),
    inset 0 -30px 42px -34px oklch(0% 0 0 / 0.72),
    /* Deux ombres portées : une proche qui pose, une lointaine qui détache. */
    0 2px 6px -2px oklch(0% 0 0 / 0.5),
    0 32px 72px -30px oklch(0% 0 0 / 0.66);
}
```

Les quatre nombres qui comptent, et pourquoi :

| Valeur | Rôle | Ce qui se passe si on la change |
|---|---|---|
| `saturate(148%)` | sépare la vitre de ce qu'elle laisse voir | sous 120 %, la vitre et le fond se confondent |
| `brightness(1.04)` | donne au verre sa clarté propre | au-delà de 1,1, le fond est délavé |
| arête haute à 44 % | l'épaisseur se lit | sous 30 %, la vitre n'a plus de bord |
| creux bas à 0,42 | le panneau pèse | sans lui, il flotte comme un autocollant |

## Le reflet qui suit le pointeur

Un dégradé radial centré sur la position de la souris, posé en surcouche, donne au panneau une
épaisseur qu'un fond translucide n'a pas. Il se met à jour par deux variables CSS, jamais par un
rendu React : une position de souris qui traverse l'état d'un composant coûte une image entière à
chaque mouvement.

```css
.speculaire {
  position: absolute;
  inset: 0;
  opacity: 0;
  pointer-events: none;
  transition: opacity 240ms var(--ease);
  background: radial-gradient(
    38rem 38rem at var(--mx, 50%) var(--my, 50%),
    color-mix(in oklab, var(--encre-claire) 20%, transparent) 0%,
    color-mix(in oklab, var(--accent) 9%, transparent) 32%,
    transparent 64%
  );
}
.groupe:hover .speculaire { opacity: 1; }
```

## Le retour au toucher

Sur un site sombre, le `-webkit-tap-highlight-color` par défaut pose un pavé clair sur toute la
zone cliquable : la vitre disparaît le temps de l'appui, et ça se voit comme un défaut.

```css
a, button, [role="button"] { -webkit-tap-highlight-color: transparent; }

@media (hover: none) {
  a:active .verre, button:active .verre {
    transform: translateY(1px);
    filter: brightness(0.94);
    transition: none;
  }
}
```

La matière réagit elle-même, et le retour au toucher reste.

## Le repli mobile

Un `backdrop-filter` à 18 px sur plusieurs panneaux coûte cher sur un téléphone. Sous 860 px, le
descendre à 9 px et la saturation à 112 % : la matière tient, et les images reviennent.

```css
@media (max-width: 860px) {
  :root { --verre-flou: 9px; --verre-sat: 112%; }
  .speculaire { display: none; }
}
```

## Ce qui casse la matière

- **Écrire les préfixes à la main.** Lightning CSS retire la propriété non préfixée quand le
  `-webkit-` est présent dans la source : le verre disparaît sur tous les navigateurs modernes.
  Laisser le compilateur préfixer.
- **Poser les règles hors d'un `@layer`.** Une classe de composant hors couche l'emporte sur les
  utilitaires Tailwind, et `position: relative` gagne contre un `absolute` posé à côté.
- **Déclarer un token dans un fichier et l'utiliser dans un autre sans qu'il existe.** Un `var()`
  indéfini rend la déclaration invalide, et la propriété retombe à sa valeur par défaut, souvent
  `opacity: 1`. Chercher le token là où il est défini, pas là où il est utilisé.
- **Deux boutons pleins côte à côte.** Le second prend la matière de verre et une bordure, sinon
  on ne sait plus laquelle est l'action principale.

## Vérifications

- [ ] L'arête du haut se voit à l'œil sur une capture à 100 %
- [ ] Le panneau se détache du fond sans bordure dessinée
- [ ] Toucher un lien ne fait apparaître aucun rectangle clair
- [ ] Le contraste du texte sur le panneau est mesuré, pas supposé
- [ ] Sous 860 px, le flou est réduit et le reflet retiré
