# Bandeau d'appel à l'action

## Ce que ça fait

Ferme une page avec une grande phrase, un seul bouton, et sous lui les informations qui lèvent les
derniers doutes : délai de réponse, zone couverte, téléphone. CSS seul.

## Quand s'en servir / quand l'éviter

- Oui : en bas d'une page de prestation ou d'accueil, quand l'action demande un petit engagement
  (devis, réservation, prise de rendez-vous).
- Non : au milieu d'une page, répété trois fois, ou avec une phrase qui irait à n'importe quel
  site (« Prêt à démarrer ? »). Si l'on ne peut pas remplir les informations pratiques avec du
  vrai, le bandeau n'a pas encore sa place.

## Intégration

```html
<link rel="stylesheet" href="bandeau-cta.css">

<section class="bq-cta" aria-labelledby="cta-titre">
  <h2 class="bq-cta__phrase" id="cta-titre">Montrez-nous la voiture, nous vous disons ce qu'elle <em>peut</em> retrouver</h2>
  <div class="bq-cta__action">
    <a class="bq-cta__bouton" href="/devis">Demander un devis avec photos</a>
    <dl class="bq-cta__pratique">
      <dt>Réponse</dt><dd>Sous deux jours ouvrés, par écrit</dd>
      <dt>Zone</dt><dd>Atelier à Anglet, convoyage possible de Bayonne à Hendaye</dd>
      <dt>Par téléphone</dt><dd><a href="tel:+33…">Numéro</a>, du mardi au samedi</dd>
    </dl>
  </div>
</section>
```

Le bouton nomme ce qu'il déclenche : un verbe et un objet. Deux ou trois lignes pratiques, pas
plus, et uniquement des engagements que le client tient.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-cta-fond` | `var(--c-surface)` | fond du bandeau |
| `--bq-cta-taille` | `var(--t-3xl)` | corps de la phrase |
| `--bq-cta-espace` | `var(--e-8)` = 104 px | marge intérieure haute et basse |
| `--bq-cta-focus` | `var(--c-focus)` | couleur de l'anneau de focus |

## Variantes

- `bq-cta--accent` : fond `--c-accent`, texte `--c-accent-texte`, bouton clair.
- `bq-cta--inverse` : fond `--c-texte`, texte `--c-fond`, bouton en accent.

## Accessibilité et mouvement réduit

Section nommée par sa phrase (`aria-labelledby`), informations pratiques en `<dl>`. Bouton de
52 px de haut. Dans les variantes, l'anneau de focus et le texte secondaire changent de couleur
pour rester lisibles sur le fond ; avec un thème dont l'accent est clair, contrôler le contraste
de `--c-accent-texte` sur `--c-accent`. Seule transition : le fond du bouton, coupée avec
`prefers-reduced-motion: reduce`.

## Performance

Aucun JS, aucune image.

## Avec React / Next.js

Pas de script : copier le balisage en JSX et importer le CSS.
