# Boutons

## Ce que ça fait

Système de boutons complet : primaire, secondaire, fantôme, lien, icône seule, trois tailles, et
les états survol, appui, focus, chargement et désactivé. Les transitions ne touchent que le fond,
le bord et la couleur : rien ne grossit ni ne se déplace au survol. CSS seul.

## Quand s'en servir / quand l'éviter

- Oui : comme base de tous les boutons d'un site. Un seul primaire par écran, le secondaire pour
  l'action voisine, le fantôme pour annuler ou les barres d'outils, le lien pour une action de
  lecture.
- Non : pour un lien dans une phrase (un `<a>` simple suffit), ou pour deux primaires côte à
  côte : l'un des deux est un secondaire.

## Intégration

```html
<link rel="stylesheet" href="boutons.css">

<a class="bq-bouton" href="/reserver">Réserver une sortie</a>
<button class="bq-bouton bq-bouton--secondaire" type="button">Consulter les tarifs</button>
<button class="bq-bouton bq-bouton--fantome" type="button">Annuler</button>
<a class="bq-bouton bq-bouton--lien" href="/conditions">Lire les conditions de location</a>

<!-- Avec icône : SVG en ligne, trait 1.5, extrémités rondes -->
<button class="bq-bouton" type="button">
  <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9h12M10 4l5 5-5 5"/></svg>
  Voir la flotte
</button>

<!-- Icône seule : le libellé va dans aria-label -->
<button class="bq-bouton bq-bouton--icone bq-bouton--secondaire" type="button" aria-label="Fermer">
  <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4.5 4.5l9 9M13.5 4.5l-9 9"/></svg>
</button>

<!-- Chargement -->
<button class="bq-bouton" type="button" aria-busy="true" aria-disabled="true">Confirmation en cours…</button>

<!-- Désactivé -->
<button class="bq-bouton" type="button" disabled>Complet ce jour-là</button>

<!-- Plusieurs boutons -->
<div class="bq-bouton-groupe">…</div>
```

`<a>` pour aller quelque part, `<button>` pour agir. Le libellé dit ce qui se passe : un verbe et
un objet.

**Chargement.** Poser `aria-busy="true"` et `aria-disabled="true"`, changer le libellé (« Envoi en
cours… »), et ignorer les clics tant que l'attribut est là :

```js
bouton.addEventListener("click", function () {
  if (bouton.getAttribute("aria-busy") === "true") return;
  bouton.setAttribute("aria-busy", "true");
  bouton.setAttribute("aria-disabled", "true");
  // … puis retirer les deux attributs à la fin
});
```

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-bouton-hauteur` | `48px` | hauteur du bouton normal |
| `--bq-bouton-hauteur-petit` | `36px` | hauteur de `--petit` |
| `--bq-bouton-hauteur-grand` | `60px` | hauteur de `--grand` |
| `--bq-bouton-marge` | `var(--e-5)` = 24 px | marge intérieure gauche et droite |
| `--bq-bouton-rayon` | `var(--r-s)` | rayon |
| `--bq-bouton-graisse` | `500` | graisse du libellé |

Les couleurs viennent du thème : `--c-accent` et `--c-accent-texte` pour le primaire, `--c-texte`
pour le secondaire, `--c-surface` et `--c-surface-2` pour le survol du fantôme.

## Variantes

- Style : `bq-bouton--secondaire`, `bq-bouton--fantome`, `bq-bouton--lien`.
- Forme : `bq-bouton--icone` (carré), `bq-bouton--large` (toute la largeur du conteneur).
- Taille : `bq-bouton--petit`, `bq-bouton--grand`.
- Les classes se combinent : `bq-bouton bq-bouton--secondaire bq-bouton--petit`.

## Accessibilité et mouvement réduit

Focus visible par un anneau décalé de 3 px en `--c-focus`. Hauteur de 48 px par défaut ; le petit
(36 px) reste au-dessus du minimum de 24 px, à réserver aux interfaces denses. Un bouton icône a
toujours un `aria-label`. `disabled` retire le bouton de la tabulation ; pour qu'il reste
atteignable et expliqué (par exemple avec un texte d'aide), préférer `aria-disabled="true"` et
bloquer le clic en JS. L'état désactivé se lit par la couleur et le curseur, sans opacité réduite.
Avec `prefers-reduced-motion: reduce`, les transitions sont coupées et l'anneau de chargement ne
tourne plus (il devient un cercle pointillé fixe).

## Performance

Aucun JS. Les transitions portent sur `background-color`, `border-color` et `color`, 160 ms.

## Avec React / Next.js

Pas de script. Un composant suffit :

```jsx
export function Bouton({ variante, taille, charge, children, ...props }) {
  const classes = ["bq-bouton", variante && `bq-bouton--${variante}`, taille && `bq-bouton--${taille}`]
    .filter(Boolean).join(" ");
  return (
    <button {...props} className={classes} aria-busy={charge || undefined} aria-disabled={charge || undefined}
            onClick={charge ? (e) => e.preventDefault() : props.onClick}>
      {children}
    </button>
  );
}
```
