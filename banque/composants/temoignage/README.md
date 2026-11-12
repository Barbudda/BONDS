# Témoignage

## Ce que ça fait

Met en page un seul témoignage, en grand : guillemet ouvrant en marge, citation en serif sur neuf
colonnes, signature décalée à droite derrière un filet. CSS seul.

**Ne jamais publier un témoignage inventé.** La démo affiche un texte d'exemple signé « Prénom,
métier » : c'est un gabarit, pas un contenu. En production, la citation est recopiée mot pour mot,
signée du vrai nom (ou du prénom et du métier si la personne le préfère), avec son accord écrit.
Sans témoignage réel, on retire la section.

## Quand s'en servir / quand l'éviter

- Oui : quand un client a dit une phrase précise, qui parle d'un résultat ou d'un détail du
  travail, et qu'il accepte qu'on la publie.
- Non : pour aligner trois avis en cartes avec des étoiles, pour un avis vague (« Super
  prestation ! »), ou tant qu'aucun client n'a donné son accord.

## Intégration

```html
<link rel="stylesheet" href="temoignage.css">

<figure class="bq-temoignage">
  <blockquote class="bq-temoignage__citation">
    <p>La citation, recopiée mot pour mot. Un passage peut être en <em>italique</em>.</p>
  </blockquote>
  <figcaption class="bq-temoignage__signature">
    <span class="bq-temoignage__nom">Prénom, métier</span>
    <span class="bq-temoignage__contexte">Ce qui a été commandé, et quand</span>
  </figcaption>
</figure>
```

Ne pas saisir de guillemets dans le texte : le guillemet ouvrant est dessiné par le CSS. Si la
citation vient d'une page publique (avis en ligne, article), ajouter l'attribut `cite` au
`blockquote` et un lien vers la source dans `__contexte`.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-temoignage-taille` | `var(--t-3xl)` | corps de la citation |
| `--bq-temoignage-largeur` | `24ch` | longueur de ligne de la citation |
| `--bq-temoignage-guillemet` | `var(--c-accent)` | couleur du guillemet |
| `--bq-temoignage-fond` | transparent | fond de la section |
| `--bq-temoignage-espace` | `var(--e-8)` = 104 px | marge intérieure haute et basse |

Longueur conseillée : 120 à 220 signes. Au-delà, réduire le corps à `var(--t-2xl)`.

## Variantes

- `bq-temoignage--court` : pour une seule phrase de moins de 60 signes, composée au corps du hero.
- `bq-temoignage--teinte` : fond `--c-accent-doux`, guillemet et contexte en couleur de texte.

## Accessibilité et mouvement réduit

Structure `figure` > `blockquote` + `figcaption` : la citation et son auteur sont liés pour les
lecteurs d'écran. Le guillemet géant est un pseudo-élément décoratif ; en accent il reste
au-dessus de 3:1 (grand corps). Aucune animation.

## Performance

Aucun JS, aucune image. Pas de portrait : une photo de client demande un second accord et
n'ajoute rien à la phrase.

## Avec React / Next.js

Pas de script : copier le balisage en JSX et importer le CSS.
