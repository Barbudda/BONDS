# Bibliothèque de courbes

## Ce que ça fait

Vingt-deux fonctions de temporisation nommées en français (sorties, entrées, reculs, ressorts en
`linear()`) et une échelle de sept durées, déclarées en variables CSS sur `:root`. La planche
`demo.html` trace chaque courbe, la joue sur une pastille et copie sa valeur d'un clic.

## Quand s'en servir / quand l'éviter

- Oui : quand les quatre courbes d'un thème (`--ease-sortie`, `--ease-entree`,
  `--ease-entree-sortie`, `--ease-ressort`) ne suffisent pas, ou pour choisir la courbe d'un thème
  neuf en la voyant bouger.
- Non : tout charger par principe. Un site tient avec trois ou quatre courbes ; au-delà, le
  mouvement n'a plus de caractère. Copiez les lignes utiles, pas le fichier.

### Quelle courbe pour quel usage

| Situation | Courbe | Durée |
|---|---|---|
| Survol, focus, infobulle | `--ease-sortie-douce` | 160 à 240 ms |
| Menu, accordéon, onglet | `--ease-sortie-moyenne` | 280 à 320 ms |
| Entrée d'un bloc au scroll, panneau, modale | `--ease-sortie-franche` | 500 à 700 ms |
| Titre d'accueil, grand déplacement | `--ease-expo` | 800 à 1000 ms |
| Zoom d'image | `--ease-sortie-ronde` | 400 à 600 ms |
| Fermeture, disparition | `--ease-entree-douce`, `--ease-entree-franche` | 200 à 320 ms, plus court que l'ouverture |
| Curseur d'onglet, interrupteur, grille qui se réordonne | `--ease-entree-sortie-franche` | 300 à 450 ms |
| Transition de page, rideau | `--ease-entree-sortie-expo` | 800 à 1000 ms |
| Boucle d'ambiance, va-et-vient | `--ease-entree-sortie-douce` | plus de 1 s |
| On hésite | `--ease-interface` | 280 ms |
| Pastille, case cochée, puce qui apparaît | `--ease-depassement` | 300 à 450 ms |
| Élément renvoyé, bouton qui s'efface | `--ease-anticipation` | 300 à 450 ms |
| Tiroir, feuille du bas, fin de glisser-déposer | `--ease-ressort-amorti` | 400 à 600 ms |
| Menu contextuel, retour après appui | `--ease-rebond-leger` | 450 à 650 ms |
| Badge, vignette relâchée | `--ease-ressort-vif` | 600 à 800 ms |
| Illustration qui se balance | `--ease-ressort-mou` | 800 à 1100 ms |
| Détail volontairement exagéré | `--ease-elastique` | 1200 à 1800 ms |
| Objet qui tombe en place | `--ease-rebond-sol` | 700 à 1000 ms |
| Image par image, compteur | `--ease-pas-a-pas` | selon le nombre d'images |
| Rotation continue, défilement en boucle | `--ease-lineaire` | selon la vitesse voulue |

Règle simple : ce qui entre décélère (`sortie`), ce qui sort accélère (`entree`), ce qui reste à
l'écran fait les deux (`entree-sortie`). Les ressorts répondent à un geste ; ils n'ont rien à
faire sur une entrée au scroll.

## Intégration

```html
<link rel="stylesheet" href="courbes.css">
```

```css
.panneau {
  transition: transform var(--d-lent) var(--ease-sortie-franche);
}
.panneau[hidden] {
  transition: transform var(--d-moyen) var(--ease-entree-franche);
}
```

Ou sans le fichier : ouvrez `demo.html`, cliquez « Copier la valeur » et collez la fonction là où
elle sert.

Avec un thème de `tokens/`, chargez `courbes.css` **avant** le thème : les quatre durées communes
(`--d-rapide` à `--d-tres-lent`) portent les mêmes noms, et c'est le thème qui doit avoir le
dernier mot. Les noms de courbes ne se recouvrent pas.

## Réglages

| Variable | Défaut | Effet |
|---|---|---|
| `--ease-sortie-douce` | `cubic-bezier(0.33, 1, 0.68, 1)` | décélération légère |
| `--ease-sortie-moyenne` | `cubic-bezier(0.25, 1, 0.5, 1)` | décélération nette |
| `--ease-sortie-franche` | `cubic-bezier(0.16, 1, 0.3, 1)` | décélération forte, celle du thème atelier |
| `--ease-expo` | `cubic-bezier(0.1, 1, 0.1, 1)` | presque tout le trajet au début |
| `--ease-sortie-ronde` | `cubic-bezier(0, 0.55, 0.45, 1)` | arrivée en arc de cercle |
| `--ease-entree-douce` | `cubic-bezier(0.32, 0, 0.67, 0)` | accélération légère |
| `--ease-entree-franche` | `cubic-bezier(0.7, 0, 0.84, 0)` | accélération forte |
| `--ease-entree-sortie-douce` | `cubic-bezier(0.45, 0, 0.55, 1)` | symétrique, souple |
| `--ease-entree-sortie-franche` | `cubic-bezier(0.65, 0, 0.35, 1)` | symétrique, marquée |
| `--ease-entree-sortie-expo` | `cubic-bezier(0.87, 0, 0.13, 1)` | symétrique, très marquée |
| `--ease-interface` | `cubic-bezier(0.2, 0, 0, 1)` | départ immédiat, arrivée longue |
| `--ease-anticipation` | `cubic-bezier(0.36, 0, 0.66, -0.56)` | recule de 10 % avant de partir |
| `--ease-depassement` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | dépasse de 10 % puis revient |
| `--ease-anticipation-depassement` | `cubic-bezier(0.68, -0.6, 0.32, 1.6)` | recul puis dépassement |
| `--ease-ressort-amorti` | `linear(…)`, z = 1 | ressort sans dépassement |
| `--ease-rebond-leger` | `linear(…)`, z = 0,65 | dépasse de 6,8 % |
| `--ease-ressort-vif` | `linear(…)`, z = 0,45 | dépasse de 20,5 % |
| `--ease-ressort-mou` | `linear(…)`, z = 0,3 | dépasse de 37 %, deux oscillations |
| `--ease-elastique` | `linear(…)`, z = 0,15 | dépasse de 62 %, oscille longtemps |
| `--ease-rebond-sol` | `linear(…)` | chute et trois rebonds, sans dépasser la cible |
| `--ease-pas-a-pas` | `steps(8, end)` | huit sauts ; changez le nombre selon vos images |
| `--ease-lineaire` | `linear` | vitesse constante |
| `--d-instant` | `90ms` | retour d'appui |
| `--d-rapide` | `160ms` | survol, focus |
| `--d-moyen` | `280ms` | menus, onglets |
| `--d-lent` | `520ms` | panneaux, entrées de bloc |
| `--d-tres-lent` | `900ms` | entrées de section, transitions de page |
| `--d-ambiance` | `1600ms` | décor, boucles lentes |
| `--d-decalage` | `70ms` | écart entre deux éléments en cascade |

Les ressorts sortent d'un oscillateur amorti échantillonné jusqu'au repos puis simplifié. `z` est
le taux d'amortissement : pour un ressort intermédiaire, prenez celui du thème le plus proche
(`tokens/maree` utilise z = 0,55, `tokens/marine-laiton` z = 0,6, `tokens/nuit-cuivre` z = 0,7).

## Variantes

- **Durée d'un ressort.** Un `linear()` s'étire sur la durée qu'on lui donne. Trop court, il
  devient nerveux ; trop long, il flotte. Les fourchettes du tableau donnent le bon ordre de
  grandeur, la planche permet d'essayer 200, 400, 800 et 1600 ms.
- **Retour plus rapide que l'aller.** Ouvrir avec une sortie, fermer avec une entrée plus courte,
  comme dans l'exemple d'intégration.
- **Cascade.** `transition-delay: calc(var(--i) * var(--d-decalage))` avec `--i` posé sur chaque
  enfant.

## Accessibilité et mouvement réduit

Une courbe ne dispense pas du repli : tout ce qui se déplace doit s'arrêter sous
`prefers-reduced-motion: reduce`. Les dépassements et les ressorts sont les premiers à couper,
ce sont eux qui gênent le plus les personnes sensibles au mouvement.

```css
@media (prefers-reduced-motion: reduce) {
  * { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; }
}
```

Dans la planche, avec « réduire les animations » activé, rien ne joue tout seul, les pastilles
changent de place sans transition et les graphes restent lisibles.

`linear()` demande Chrome 113, Firefox 112 ou Safari 17.2. Un navigateur plus ancien ignore la
déclaration entière : écrivez d'abord une ligne de repli en `cubic-bezier`
(`--ease-depassement` remplace bien un ressort), puis la ligne avec le ressort.

## Performance

Le fichier ne contient que des variables : aucun coût tant qu'elles ne sont pas lues. Animez
`transform` et `opacity` uniquement, surtout avec les courbes qui dépassent : sur `width`,
`height` ou `top`, un dépassement provoque des recalculs de mise en page à chaque image, et sur
`opacity` ou une couleur il est simplement écrêté. Les ressorts à beaucoup d'arrêts
(`--ease-elastique` en compte 38) ne coûtent rien de mesurable à l'exécution.

## Avec React / Next.js

Importez `courbes.css` une fois dans le layout racine (`import "./courbes.css";`), puis utilisez
les variables dans vos modules CSS ou vos classes Tailwind (`ease-[var(--ease-sortie-franche)]`).

Pour une bibliothèque d'animation JavaScript, lisez la valeur au montage :

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Pastille() {
  const ref = useRef(null);
  useEffect(() => {
    const courbe = getComputedStyle(document.documentElement)
      .getPropertyValue("--ease-rebond-leger").trim();
    const anim = ref.current.animate(
      [{ transform: "scale(0)" }, { transform: "scale(1)" }],
      { duration: 550, easing: courbe, fill: "both" }
    );
    return () => anim.cancel();
  }, []);
  return <span ref={ref} className="pastille" />;
}
```

`Element.animate()` accepte les `cubic-bezier()` partout et les `linear()` dans les mêmes
navigateurs que le CSS.
