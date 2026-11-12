# Sections superposées

## Ce que ça fait

Chaque section remonte sur la précédente (marge négative), avec des coins supérieurs arrondis et une
ombre douce vers le haut : la page se lit comme une pile de panneaux. Un panneau sur deux peut
passer en sombre, et le contrat de variables y est inversé pour que tout ce qu'il contient suive.

## Quand s'en servir / quand l'éviter

- Oui : rythmer une page d'accueil (présentation, prestations, méthode, contact) ; faire glisser
  la suite de la page par-dessus une scène épinglée ou un hero.
- Non : sur des sections très courtes (le chevauchement mange le contenu) ; quand la section
  précédente finit par un élément important collé à son bord bas.

## Intégration

```html
<link rel="stylesheet" href="sections-superposees.css">

<div class="bq-superposees bq-superposees--alterne">
  <section class="bq-superposees__panneau">
    <div class="bq-superposees__contenu">…</div>
  </section>
  <section class="bq-superposees__panneau">
    <div class="bq-superposees__contenu">…</div>
  </section>
</div>
```

Le CSS suffit. Le script n'est utile que pour la variante collée :

```html
<script src="sections-superposees.js" defer></script>
<div class="bq-superposees" data-bq-superposees="colle">…</div>
```

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-superposees-remontee` | `48px` | de combien un panneau monte sur le précédent |
| `--bq-superposees-rayon` | `clamp(28px, 4vw, 56px)` | rayon des coins supérieurs |
| `--bq-superposees-ombre` | `0 -34px 60px -28px` sombre à 26 % | ombre vers le haut |
| `--bq-superposees-marge` | `clamp(56px, 9vw, 128px)` | marge intérieure haute et basse |
| `--bq-superposees-sombre` | `--c-texte` du thème | fond des panneaux sombres |
| `--bq-superposees-sombre-texte` | `--c-fond` du thème | texte des panneaux sombres |
| `--bq-superposees-z` | `1` (`5` sur scène) | empilement |
| `--bq-superposees-recul` | `0.04` | variante collée : recul du panneau recouvert |
| `--bq-superposees-estompe` | `0.45` | variante collée : estompage du panneau recouvert |

Dans un panneau sombre, `--c-fond`, `--c-texte`, `--c-texte-doux`, `--c-trait`, `--c-surface`,
`--c-surface-2` et `--c-focus` sont redéfinis : une pièce de la banque posée dedans s'adapte seule.

## Variantes

- `bq-superposees--alterne` : un panneau sur deux en sombre. `bq-superposees__panneau--sombre` ou
  `--clair` force le ton d'un panneau.
- `bq-superposees--bord-droit` : le premier panneau garde des angles droits (il ouvre la page).
- `bq-superposees__panneau--sur-scene` : un panneau seul, posé juste après une scène épinglée
  (`motion/scene-epinglee`) ou un hero collé. Il remonte de 30vh, coins de 22px, et glisse sur la
  fin de la scène encore épinglée. Hors d'un conteneur `bq-superposees`, donner
  `--bq-superposees-sombre` si on le veut sombre.
- `data-bq-superposees="colle"` (script) : chaque panneau s'arrête quand son bas touche le bas de
  l'écran, même s'il est plus haut que l'écran, et le suivant passe dessus. Le panneau recouvert
  reçoit `--bq-superposees-couvert` (0 à 1) : son contenu recule et s'estompe.

## Accessibilité et mouvement réduit

L'ordre du document n'est pas touché, la pile est purement visuelle. Les tons sombres gardent un
texte secondaire lisible (70 % du texte sur le fond). Avec `prefers-reduced-motion: reduce`, la
variante collée redevient un défilement normal, sans recul ni estompage ; le chevauchement
statique reste. Une ancre vers un panneau arrive sous le chevauchement du suivant : prévoir
`scroll-margin-top` si la page a un en-tête collant.

## Performance

La base est du CSS statique. Le script de la variante collée lit un rectangle par panneau dans
une boucle rAF arrêtée hors écran et onglet caché, et n'écrit qu'une variable quand elle change ;
le CSS n'anime que `transform` et `opacity`.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Superposees({ colle, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!colle) return;
    const s = window.BQ.superposees.init(ref.current);
    return () => s.destroy();
  }, [colle]);
  return (
    <div ref={ref} className="bq-superposees bq-superposees--alterne" data-bq-superposees={colle ? "colle" : undefined}>
      {children}
    </div>
  );
}
```

Sans la variante collée, aucun script : les classes suffisent, y compris dans un composant serveur.
