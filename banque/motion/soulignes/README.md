# Soulignés de lien

## Ce que ça fait

Six soulignements de lien animés en CSS pur : trait qui entre à gauche et sort à droite, trait qui
s'ouvre du centre, trait qui se relance, surlignage qui monte, soulignement qui s'épaissit, trait
ondulé qui coule. Le même état s'applique au survol, au focus clavier et au lien de la page
courante.

## Quand s'en servir / quand l'éviter

- Oui : navigation, liens de pied de page, liens dans un texte éditorial, titres cliquables d'une
  liste. Choisir **une** variante pour la navigation et, au plus, une autre pour le corps de texte.
- Non : mélanger les six sur un même site, l'appliquer aux boutons (ils ont leur propre retour),
  retirer tout soulignement au repos sur un lien noyé dans un paragraphe : là, préférer `relance`,
  `epaissit` ou `surligne`, qui restent visibles sans survol.

## Intégration

```html
<link rel="stylesheet" href="soulignes.css">

<a class="bq-souligne bq-souligne--glisse" href="/location">Location</a>
```

Aucun JS. La classe se pose sur le lien lui-même (élément en ligne) : pas de `display: block` ni
`inline-block`, sinon le trait ne suit plus le retour à la ligne.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-souligne-couleur` | `currentColor` | couleur du trait |
| `--bq-souligne-epaisseur` | `1px` | épaisseur du trait au repos |
| `--bq-souligne-ecart` | `2px` | espace entre le texte et le trait (glisse, centre, relance) |
| `--bq-souligne-duree` | `var(--d-moyen)` = 280 ms | durée de la transition |
| `--bq-souligne-surlignage` | `var(--c-accent-doux)` | couleur du surlignage (variante surligne) |

Les variables se posent sur le lien, sur un parent (`nav`) ou sur `:root`.

## Variantes

- `bq-souligne--glisse` : invisible au repos, entre par la gauche, sort par la droite. Navigation.
- `bq-souligne--centre` : invisible au repos, s'ouvre depuis le milieu. Liens courts.
- `bq-souligne--relance` : trait permanent qui sort puis revient. Liens dans un texte.
- `bq-souligne--surligne` : trait bas qui monte en surlignage derrière le texte. Mots mis en avant.
- `bq-souligne--epaissit` : soulignement natif qui passe à trois fois son épaisseur. Le plus sobre.
- `bq-souligne--ondule` : trait ondulé qui se met à couler. Une seule ligne, à réserver à un lien
  isolé.
- `aria-current="page"` sur le lien : état actif permanent, sans animation.

## Accessibilité et mouvement réduit

`glisse` et `centre` n'ont aucun soulignement au repos : à réserver aux endroits où le contexte dit
déjà « lien » (navigation, pied de page), jamais dans un paragraphe (WCAG 1.4.1, la couleur seule ne
suffit pas). Le focus clavier affiche l'état actif en plus de l'anneau de focus du site. Le survol
est limité aux appareils qui survolent (`@media (hover: hover)`), donc pas d'état collé après un
toucher. Avec `prefers-reduced-motion: reduce`, les états changent sans transition et l'onde ne
coule pas.

## Performance

Les variantes animent `background-size` ou `text-decoration-thickness` : ce n'est pas du
`transform`, le navigateur repeint la boîte du lien pendant 280 ms. C'est le prix du suivi sur
plusieurs lignes, et il est négligeable pour des liens ; ne pas l'appliquer à des blocs entiers.
Aucune animation ne tourne au repos.

## Avec React / Next.js

Rien à initialiser : importer `soulignes.css` une fois (dans le layout ou `globals.css`) et poser
les classes.

```jsx
import Link from "next/link";

export function LienNav({ href, actif, children }) {
  return (
    <Link href={href} className="bq-souligne bq-souligne--glisse" aria-current={actif ? "page" : undefined}>
      {children}
    </Link>
  );
}
```
