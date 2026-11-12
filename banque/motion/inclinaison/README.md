# Inclinaison 3D

## Ce que ça fait

La carte s'incline de quelques degrés vers le curseur, comme un objet qu'on fait tourner sous la
lumière, avec un reflet discret qui suit le pointeur. À la sortie, elle revient à plat en
amorti.

## Quand s'en servir / quand l'éviter

- Oui : une fiche produit mise en avant, une carte de membre, une affiche, la vignette principale
  d'un portfolio. Un objet par écran.
- Non : sur toutes les cartes d'une grille (signal 28 de PAS-IA), sur un bloc de texte long (la
  perspective déforme la lecture), sur un élément qui contient un formulaire ou plusieurs petits
  boutons (les cibles bougent sous le curseur).

## Intégration

```html
<link rel="stylesheet" href="inclinaison.css">
<script src="inclinaison.js" defer></script>

<a class="ma-fiche" href="/planches/fish" data-bq-inclinaison>
  <span class="bq-inclinaison__photo" data-bq-point="50% 45%">
    <img src="fish-840.jpg"
         srcset="fish-420.jpg 420w, fish-840.jpg 840w, fish-1260.jpg 1260w"
         sizes="(min-width: 760px) 420px, 92vw"
         width="1260" height="900" alt="Fish 5'8 en résine teintée, posé sur les tréteaux"
         loading="lazy" decoding="async">
  </span>
  <span>Le fish du matin</span>
</a>
```

L'élément doit avoir son propre fond, son `border-radius` et `overflow: hidden` (le reflet hérite
du rayon). Le script y ajoute un `<span class="bq-inclinaison__reflet">` décoratif, par-dessus la
photo et le texte. Le cadre `.bq-inclinaison__photo` est facultatif : sans lui, la carte s'incline
de la même façon, mais vous gérez le cadrage vous-même.

### Avec vos photos

- **Ratio réservé** : `--bq-inclinaison-ratio` (4:3 par défaut) sur la carte ou le cadre. La carte
  ne change pas de taille au chargement, donc l'inclinaison est juste dès le premier survol.
- **Cadrage** : `data-bq-point="50% 45%"` sur le cadre ou l'image. La perspective rapproche les
  bords : garder le sujet à distance des bords de la photo.
- **Reflet selon la photo** : le défaut (`0.16`, fusion normale) convient à une photo moyenne ou
  claire. Sur une photo sombre et contrastée, `--bq-inclinaison-reflet: 0.3` avec
  `--bq-inclinaison-fusion: soft-light` donne un reflet qui éclaire sans voiler. Sur un visage,
  `data-bq-inclinaison-reflet="non"`.
- **Poids conseillé** : deux fois la largeur affichée (840 px pour une carte de 420 px, 60 à
  100 ko). Inutile d'aller au-delà pour une carte.
- **Chargement** : la teinte `--bq-photo-teinte` tient le cadre, la photo arrive en fondu court ;
  une photo qui échoue laisse la teinte.
- **Combien** : une carte inclinée par écran.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-inclinaison-max` | `6` | angle maximal en degrés (plafonné à 12) |
| `data-bq-inclinaison-lissage` | `0.12` | amorti : plus bas, plus lent à suivre et à revenir (0.02 à 1) |
| `data-bq-inclinaison-perspective` | `900` | distance de perspective en px : plus bas, effet plus marqué |
| `data-bq-inclinaison-reflet="non"` | reflet actif | supprime le reflet |
| `--bq-inclinaison-reflet` | `0.16` | opacité maximale du reflet (0 à 1) |
| `--bq-inclinaison-fusion` | `normal` | mode de fusion du reflet (`soft-light`, `overlay`) |
| `--bq-inclinaison-ratio` | `4 / 3` | ratio réservé du cadre `.bq-inclinaison__photo` |
| `data-bq-point` (cadre photo ou image) | `50% 50%` | point d'intérêt de la photo |
| `--bq-photo-teinte` | `var(--c-surface-2)` | couleur du cadre pendant le chargement et en cas d'échec |

Les quatre premiers existent en options :
`BQ.inclinaison.init(el, { max, lissage, perspective, reflet: false })`.

## Variantes

- Carte de texte : `data-bq-inclinaison-max="3" data-bq-inclinaison-reflet="non"`.
- Objet sombre et brillant : `style="--bq-inclinaison-reflet: 0.28; --bq-inclinaison-fusion: soft-light"`.
- Retour plus lent, façon objet lourd : `data-bq-inclinaison-lissage="0.06"`.

## Accessibilité et mouvement réduit

L'effet ne touche ni au focus ni à la sémantique : un lien incliné reste un lien, et rien ne bouge
au clavier. Le reflet est `aria-hidden` et ne capte aucun clic. Avec `prefers-reduced-motion:
reduce` et au tactile, le script ne s'active pas : la carte reste à plat, sans reflet.

## Performance

La boucle `requestAnimationFrame` n'écrit que `transform` (carte et reflet) et `opacity` (reflet),
puis s'arrête quand la carte est revenue à plat. La carte est mesurée une fois à l'entrée du
curseur, puis après un scroll ou un redimensionnement, jamais dans la boucle. `will-change` n'est
posé que pendant le survol.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function CarteInclinee({ href, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = window.BQ.inclinaison.init(ref.current);
    return () => c.destroy();
  }, []);
  return <a ref={ref} href={href} data-bq-inclinaison>{children}</a>;
}
```

`destroy()` retire le reflet ajouté par le script, donc pas de doublon au remontage en mode strict.
