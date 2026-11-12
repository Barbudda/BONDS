# Bouton magnétique

## Ce que ça fait

Quand le curseur passe à proximité, le bouton se décale vers lui, de plus en plus à mesure qu'il
approche, puis revient à sa place en ressort. Le libellé peut glisser un peu moins que le fond pour
donner de l'épaisseur.

## Quand s'en servir / quand l'éviter

- Oui : l'appel à l'action principal d'un hero, un bouton rond « Visiter l'atelier », un lien de
  contact en pied de page. Un ou deux par écran, pas plus.
- Non : sur tous les boutons d'une page (signal 28 de PAS-IA : le survol animé partout), dans un
  formulaire, dans une barre d'outils dense, sur des éléments collés les uns aux autres (les rayons
  se chevauchent et tout bouge en même temps).

## Intégration

```html
<link rel="stylesheet" href="bouton-magnetique.css">
<script src="bouton-magnetique.js" defer></script>

<a class="mon-bouton" href="/contact" data-bq-magnetique>
  <span data-bq-magnetique-interieur>Prendre rendez-vous</span>
</a>
```

L'attribut se pose sur n'importe quel `<a>` ou `<button>` déjà stylé. Le `<span
data-bq-magnetique-interieur>` est facultatif.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-magnetique-rayon` | `90` | distance en px autour du bouton où l'attraction commence |
| `data-bq-magnetique-force` | `0.35` | part de la distance au centre parcourue par le bouton (0 à 1) |
| `--bq-magnetique-pression` | `0.97` | échelle du bouton pendant le clic |
| `BQ.magnetique.init(el, { raideur })` | `180` | raideur du ressort : plus haut, retour plus vif |
| `BQ.magnetique.init(el, { amorti })` | `14` | amortissement : plus bas, plus de rebond |
| `BQ.magnetique.init(el, { rayon, force })` | `90`, `0.35` | valeurs par défaut pour tous les boutons de la racine |

## Variantes

- Discret : `data-bq-magnetique-force="0.2"` sans élément intérieur, pour un lien de navigation.
- Appuyé : `data-bq-magnetique-rayon="140" data-bq-magnetique-force="0.5"` sur un bouton rond
  unique.
- Sans rebond : `BQ.magnetique.init(document, { amorti: 26 })`.

## Accessibilité et mouvement réduit

Le bouton reste un vrai lien ou un vrai bouton : focus, clavier et lecteur d'écran ne changent pas.
Avec `prefers-reduced-motion: reduce`, le script ne s'active pas et le retour de pression est
coupé : le bouton est fixe. Au tactile (`pointer: coarse` ou sans survol) le script ne s'active pas
non plus, et les événements de type `touch` sont ignorés sur les écrans hybrides.

## Performance

Un seul écouteur `pointermove` passif pour tous les boutons. Les positions sont mesurées une fois,
puis seulement après un scroll ou un redimensionnement. La boucle `requestAnimationFrame` n'écrit
que `transform` et s'arrête dès que tous les boutons sont au repos.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function BoutonMagnetique({ href, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const m = window.BQ.magnetique.init(ref.current);
    return () => m.destroy();
  }, []);
  return (
    <a ref={ref} href={href} data-bq-magnetique>
      <span data-bq-magnetique-interieur>{children}</span>
    </a>
  );
}
```

Charger `bouton-magnetique.js` une fois (`<Script src strategy="afterInteractive">`), ou transformer
l'IIFE en module en remplaçant `BQ.magnetique = { init }` par `export { init }`.
