# Préchargeur

## Ce que ça fait

Un écran d'entrée court avec un compteur de 0 à 100 qui suit le vrai chargement de la page (images,
polices, événement `load`), puis se lève en rideau. Il ne se rejoue pas dans la même session et ne
retient jamais le visiteur plus que nécessaire.

## Quand s'en servir / quand l'éviter

- Oui : page d'accueil d'un site très visuel (grandes photos, police de titre à charger) où l'on
  préfère une entrée propre à un affichage par morceaux.
- Non : sur une page légère (le préchargeur devient le seul temps d'attente), sur les pages
  intérieures, sur une boutique ou une page de contact où l'on arrive depuis Google pour une
  information précise. Mesurer d'abord : si la page s'affiche en moins d'une seconde, s'en passer.

## Intégration

```html
<head>
  <link rel="stylesheet" href="prechargeur.css">
  <script src="prechargeur.js"></script> <!-- dans <head>, sans defer -->
</head>
<body>
  <div class="bq-prechargeur" data-bq-prechargeur>
    <span class="bq-prechargeur__nom">Le Comptoir des Halles</span>
    <span class="bq-prechargeur__compte" data-bq-prechargeur-compte aria-hidden="true">0</span>
    <span class="bq-prechargeur__detail" aria-hidden="true">Photos <span data-bq-prechargeur-detail>0 / 0</span></span>
    <span class="bq-prechargeur__barre" data-bq-prechargeur-barre></span>
  </div>

  <!-- Premier écran : pas de loading="lazy", ces photos sont comptées -->
  <img src="salle-1280.jpg"
       srcset="salle-768.jpg 768w, salle-1280.jpg 1280w, salle-1920.jpg 1920w"
       sizes="(min-width: 900px) 60vw, 100vw"
       width="1920" height="1280" alt="La salle du Comptoir, côté halles"
       fetchpriority="high" decoding="async">

  <!-- Plus bas : loading="lazy", non attendues -->
  <img src="terrasse-960.jpg" srcset="terrasse-640.jpg 640w, terrasse-960.jpg 960w" sizes="50vw"
       width="960" height="640" alt="La terrasse en été" loading="lazy" decoding="async">
</body>
```

### Avec vos photos

- **Ce qui est compté** : toutes les `<img>` du document qui ne sont pas en `loading="lazy"`,
  plus celles qui portent `data-bq-prechargeur-attendre` (une photo différée que l'on veut quand
  même voir dès la levée du rideau : elle est alors demandée tout de suite). Chaque photo vaut une
  part égale du compteur, les polices une part de plus.
- **Chargée et décodée** : une photo n'est comptée qu'après `decode()`. Le rideau ne se lève donc
  jamais sur un cadre vide ou une photo qui s'affiche par bandes. Une photo en échec est comptée
  aussi : elle ne bloque pas l'entrée, et le script la cache (classe `bq-prechargeur--echec`)
  pour que le fond de son cadre reste visible à la place d'une icône cassée.
- **Combien** : trois à six photos au premier écran. Tout le reste en `loading="lazy"` : c'est le
  réglage qui décide de la durée de l'écran d'entrée.
- **Poids conseillé** : la photo principale à 1920 px (250 ko au plus en AVIF ou WebP),
  `fetchpriority="high"` ; les autres à la taille de leur cadre. Au-delà de `max` (6 s), la page
  s'ouvre même si une photo manque.
- **Détail** : l'élément `data-bq-prechargeur-detail` affiche « 3 / 5 » pendant le chargement.
  Facultatif, à garder pour un site de photographe ou retirer pour un écran plus sobre.
- Sur vos propres cadres, prévoir la teinte d'attente (`--bq-photo-teinte`) pour la photo qui
  arriverait après `max`.

Le script est petit et doit s'exécuter avant le premier rendu : c'est lui qui décide d'afficher
l'écran, ce qui évite de voir la page une fraction de seconde. Le nom et la barre sont facultatifs.
Pour lancer les entrées du hero quand le rideau part :

```js
document.addEventListener("bq:prechargeur:sortie", lancerLeHero);
document.addEventListener("bq:prechargeur:fin", lancerLeHero); // émis aussi quand l'écran est sauté
```

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-prechargeur-min` | `600` | durée minimale du compteur en ms, plafonnée à 1200 |
| `data-bq-prechargeur-max` | `6000` | délai en ms après lequel on n'attend plus les ressources lentes |
| `--bq-prechargeur-duree` | `900ms` | durée du rideau de sortie |
| `--bq-prechargeur-fond` | `var(--c-texte)` | fond de l'écran |
| `--bq-prechargeur-texte` | `var(--c-fond)` | couleur du compteur et de la barre |
| `--bq-prechargeur-corps` | `var(--t-hero)` | taille du compteur |
| `--bq-prechargeur-trait` | `2px` | épaisseur de la barre |
| `--bq-prechargeur-z` | `1000` | niveau d'empilement |
| `loading="lazy"` (sur une image) | absent = comptée | une image différée n'est pas attendue |
| `data-bq-prechargeur-attendre` (sur une image) | absent | compte et demande tout de suite une image même différée |
| `data-bq-prechargeur-detail` | absent | élément qui reçoit « photos décodées / photos attendues » |
| `BQ.prechargeur.init(el, { min, max, forcer })` | `600`, `6000`, `false` | mêmes réglages ; `forcer` ignore la session |

## Variantes

- Compteur seul : retirer `.bq-prechargeur__nom` et `.bq-prechargeur__barre`.
- Fond d'accent : `:root { --bq-prechargeur-fond: var(--c-accent); --bq-prechargeur-texte: var(--c-accent-texte); }`.
- Compteur centré : `html.bq-prechargeur-actif .bq-prechargeur { place-content: center; justify-items: center; }`.
- Sans durée minimale (sort dès que tout est chargé) : `data-bq-prechargeur-min="0"`.

## Accessibilité et mouvement réduit

L'écran porte `role="progressbar"` avec `aria-valuenow` tenu à jour et le libellé « Chargement de
la page » (modifiable par `aria-label`). Avec `prefers-reduced-motion: reduce`, il ne s'affiche
pas du tout : la page est là d'emblée. Sans JS non plus, puisque c'est le script qui le rend
visible. Si le script s'interrompt en route, une règle CSS masque l'écran et rend le défilement au
bout de 8 secondes.

## Performance

Le compteur avance à la vitesse du chargement réel : images non différées du document, chargées
puis décodées (une image en `loading="lazy"` n'est pas attendue), `document.fonts.ready`, puis
`load`. Le seul délai
artificiel est `min`, 1,2 s au plus. La boucle `requestAnimationFrame` n'écrit qu'un `transform` et
un texte, et s'arrête à 100. La mémoire de session passe par `sessionStorage` dans un `try/catch` :
en navigation privée stricte ou en `file://` selon le navigateur, l'écran peut simplement rejouer
à chaque page. Attention au LCP : pendant l'écran, le plus grand élément visible est le
préchargeur lui-même.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Prechargeur({ nom }) {
  const ref = useRef(null);
  useEffect(() => {
    const p = window.BQ.prechargeur.init(ref.current);
    return () => p.destroy();
  }, []);
  return (
    <div ref={ref} className="bq-prechargeur" data-bq-prechargeur>
      <span className="bq-prechargeur__nom">{nom}</span>
      <span className="bq-prechargeur__compte" data-bq-prechargeur-compte aria-hidden="true">0</span>
      <span className="bq-prechargeur__detail" aria-hidden="true">Photos <span data-bq-prechargeur-detail>0 / 0</span></span>
      <span className="bq-prechargeur__barre" data-bq-prechargeur-barre />
    </div>
  );
}
```

Charger le script avec `<Script src="/prechargeur.js" strategy="beforeInteractive" />` dans le
layout racine pour garder la pose de classe avant le premier rendu, et ne monter le composant que
sur la page d'accueil.
