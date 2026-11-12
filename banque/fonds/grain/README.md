# Grain photographique

## Ce que ça fait

Pose un grain de pellicule en surimpression sur une section ou sur la page entière. Le bruit est
un SVG `feTurbulence` encodé en data-URI dans le CSS : aucun fichier image, aucun script.

## Quand s'en servir / quand l'éviter

- Oui : casser l'aspect trop lisse d'un aplat, d'un dégradé ou d'une photo retouchée ; donner une
  matière commune à des images de sources différentes ; masquer le banding d'un dégradé.
- Non : sur une page dense en petit texte (le grain fatigue au-delà de 0,3 d'opacité), par-dessus
  une vidéo en plein écran avec fusion `overlay` (coûteux), ou pour « faire premium » sans raison.

## Intégration

```html
<link rel="stylesheet" href="grain.css">

<section class="bq-grain">…</section>

<!-- ou sur toute la page -->
<body class="bq-grain bq-grain--page">
```

L'hôte passe en `position: relative; isolation: isolate`. Le grain ne capte aucun clic.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-grain-opacite` | `0.22` | intensité du grain |
| `--bq-grain-taille` | `300px` | côté de la tuile : plus grand, grain plus gros |
| `--bq-grain-fusion` | `normal` | `multiply`, `overlay`, `soft-light` pour une photo |
| `--bq-grain-cadence` | `0.8s` | durée d'un cycle de huit sauts (variante animée) |
| `--bq-grain-z` | `1` (`999` en mode page) | `-1` pour ne grainer que le fond, sous le contenu |

## Variantes

- `bq-grain--clair` : grains blancs, pour une surface sombre.
- `bq-grain--anime` : la tuile saute de place en `steps`, effet pellicule. Pose `overflow: hidden`
  sur l'hôte.
- `bq-grain--page` : sur `<body>`, grain fixe qui couvre la fenêtre.
- Grain sous le texte seulement : `style="--bq-grain-z: -1"`.

## Accessibilité et mouvement réduit

Le grain est décoratif (pseudo-élément, rien dans l'arbre d'accessibilité). Il réduit un peu le
contraste : vérifier le AA du petit texte au-delà de 0,3. Avec `prefers-reduced-motion: reduce`,
la variante animée reste fixe.

## Performance

Une tuile de 300 px rastérisée une fois puis répétée. La variante animée ne touche que
`transform`. Les fusions autres que `normal` forcent un calque de mélange sur toute la zone :
à éviter en mode page sur mobile.

## Avec React / Next.js

Aucun JS : importer `grain.css` dans le layout et poser la classe.

```jsx
export default function Layout({ children }) {
  return <body className="bq-grain bq-grain--page">{children}</body>;
}
```
