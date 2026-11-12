# Rayures et motifs

## Ce que ça fait

Cinq motifs de fond en CSS pur : lignes, quadrillage fin d'architecte, chevrons, vagues et damier
toile. Ils sont dessinés par des `background` multiples (un masque SVG pour les vagues), sans
aucune image, et se règlent en pas, épaisseur, angle et couleur.

## Quand s'en servir / quand l'éviter

- Oui : fond d'un bandeau, d'une carte ou d'un pied de page ; papier millimétré derrière un plan
  ou une fiche technique ; vichy discret pour une table d'hôtes ; vagues pour un club nautique.
- Non : derrière un long texte avec un trait contrasté (effet moiré, lecture pénible), ou plusieurs
  motifs différents sur la même page. Un motif par site suffit.

## Intégration

```html
<link rel="stylesheet" href="rayures-motifs.css">

<section class="bq-motif bq-motif--quadrillage">…</section>
```

`bq-motif` pose la couleur de fond, la seconde classe choisit le motif.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-motif-trait` | `var(--c-trait)` | couleur du motif |
| `--bq-motif-fond` | `var(--c-fond)` | couleur de fond (`transparent` pour superposer) |
| `--bq-motif-pas` | `16px` | écart entre deux lignes, côté d'une case, hauteur d'une vague |
| `--bq-motif-epaisseur` | `1px` | épaisseur du trait (lignes et quadrillage) |
| `--bq-motif-angle` | `135deg` | orientation des lignes |

## Variantes

- `bq-motif--lignes` : rayures parallèles. `--bq-motif-angle: 90deg` pour des rayures verticales.
- `bq-motif--quadrillage` : cases fines, ligne forte toutes les cinq cases.
- `bq-motif--chevrons` : bandes en zigzag, de la largeur du pas.
- `bq-motif--vagues` : ondulations au trait (trait de 1,2 px fixe). Pose `position: relative` et
  `isolation: isolate` sur l'élément.
- `bq-motif--damier` : vichy, deux bandes translucides croisées. Tuile de deux pas.

## Accessibilité et mouvement réduit

Aucun mouvement. Un motif contrasté sous du texte gêne la lecture, surtout pour les personnes
sensibles aux rayures serrées : garder le trait à un ou deux tons du fond, ou poser le texte sur
un aplat.

## Performance

Des dégradés CSS répétés : coût de peinture négligeable, aucun téléchargement. Les lignes en
biais à pas très serré (moins de 6 px) peuvent scintiller au défilement sur écran à faible
densité.

## Avec React / Next.js

Aucun JS : importer `rayures-motifs.css` et poser les classes.

```jsx
export function Bandeau({ children }) {
  return (
    <section className="bq-motif bq-motif--lignes" style={{ "--bq-motif-pas": "12px" }}>
      {children}
    </section>
  );
}
```
