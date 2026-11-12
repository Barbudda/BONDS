# Bandeau d'appel à l'action

## Ce que ça fait

Ferme une page avec une grande phrase, un seul bouton, et sous lui les informations qui lèvent les
derniers doutes : délai de réponse, zone couverte, téléphone. Variante avec une vraie photo en
fond, sous un voile qui garde le texte lisible.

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

Variante avec photo de fond (`bq-cta--photo`) : le `figure` vient en premier dans la section.

```html
<script src="bandeau-cta.js" defer></script>

<section class="bq-cta bq-cta--photo" aria-labelledby="cta-titre">
  <figure class="bq-cta__fond">
    <img src="atelier-1280.jpg"
         srcset="atelier-768.jpg 768w, atelier-1280.jpg 1280w, atelier-1920.jpg 1920w"
         sizes="100vw" width="1920" height="1080" alt=""
         data-bq-point="50% 60%" loading="lazy" decoding="async">
    <figcaption class="bq-cta__credit">Photo : Prénom Nom</figcaption>
  </figure>
  <h2 class="bq-cta__phrase" id="cta-titre">Passez voir l'atelier avant de commander</h2>
  <div class="bq-cta__action">…</div>
</section>
```

Le bouton nomme ce qu'il déclenche : un verbe et un objet. Deux ou trois lignes pratiques, pas
plus, et uniquement des engagements que le client tient.

### Avec vos photos

- **Format.** La photo remplit le bandeau, dont la hauteur vient du texte : une bande très
  horizontale en bureau (1280 x 360 environ), presque carrée en mobile. Une photo paysage convient ;
  d'une photo verticale il ne reste qu'une tranche. `--bq-cta-ratio: 21 / 9` impose un format
  minimal si le texte est court.
- **Point d'intérêt.** `data-bq-point="50% 60%"` sur l'image, ou `--bq-cta-point` sans script.
- **Voile.** 68 % d'un brun presque noir sur toute la photo, texte clair : 4,5:1 tenu même sur une
  photo blanche. Si la pièce `photo` est chargée sur la page (`photo.js`), le script pose
  `data-bq-ton` sur la section et le voile descend à 46 % sur une photo sombre
  (`--bq-cta-voile-leger`). Sans mesure (autre domaine sans CORS, `file://`), le voile reste à 68 %.
- **`alt=""`** si la photo n'est qu'une ambiance ; sinon dire ce qu'elle montre.
- **Crédit.** `figcaption.bq-cta__credit`, en bas à droite, sur le voile.
- **Photo absente ou lente.** Le fond foncé `--bq-cta-teinte` tient la place : le texte clair
  reste lisible.
- Ne pas combiner `bq-cta--photo` avec `--accent` ou `--inverse`.
- Le script est facultatif : sans lui la photo s'affiche, cadrée au centre, dans son format réservé. Avec lui, `data-bq-point` est lu, la photo entre en fondu une fois chargée, et un fichier manquant laisse la teinte d'attente au lieu d'une icône cassée.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-cta-fond` | `var(--c-surface)` | fond du bandeau |
| `--bq-cta-taille` | `var(--t-3xl)` | corps de la phrase |
| `--bq-cta-espace` | `var(--e-8)` = 104 px | marge intérieure haute et basse |
| `--bq-cta-focus` | `var(--c-focus)` | couleur de l'anneau de focus |
| `--bq-cta-voile` | `68%` | opacité du voile de la variante photo |
| `--bq-cta-voile-leger` | `46%` | opacité du voile quand la photo est mesurée sombre |
| `--bq-cta-voile-teinte` | `#14110e` | couleur du voile |
| `--bq-cta-encre` | `#f6f2ea` | couleur du texte posé sur la photo |
| `data-bq-point` (sur l'image) ou `--bq-cta-point` | `50% 50%` | point d'intérêt de la photo |
| `--bq-cta-ratio` | `auto` | format minimal du bandeau photo |
| `--bq-cta-teinte` | `#2a2622` | fond avant l'arrivée de la photo, et si elle manque |
| `data-bq-cta-zone` | `tout` | zone mesurée pour le ton (`gauche`, `bas`, `x y l h` en %) |

## Variantes

- `bq-cta--accent` : fond `--c-accent`, texte `--c-accent-texte`, bouton clair.
- `bq-cta--inverse` : fond `--c-texte`, texte `--c-fond`, bouton en accent.
- `bq-cta--photo` : photo de fond sous un voile, texte clair, bouton en accent.

## Accessibilité et mouvement réduit

Section nommée par sa phrase (`aria-labelledby`), informations pratiques en `<dl>`. Bouton de
52 px de haut. Dans les variantes, l'anneau de focus et le texte secondaire changent de couleur
pour rester lisibles sur le fond ; avec un thème dont l'accent est clair, contrôler le contraste
de `--c-accent-texte` sur `--c-accent`. Transitions : le fond du bouton et le fondu d'arrivée de
la photo, coupées avec `prefers-reduced-motion: reduce`.

## Performance

Sans photo : aucun JS, aucune image. Avec : `loading="lazy"` (le bandeau est en bas de page), un
`srcset` jusqu'à 1920 pixels, et un script facultatif de 3,8 ko.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function BandeauCta({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const p = window.BQ.cta.init(ref.current);
    return () => p.destroy();
  }, []);
  return <section ref={ref} className="bq-cta bq-cta--photo">{children}</section>;
}
```

Le script ne sert qu'aux photos (point d'intérêt, fondu, échec) ; sans photo, copier le balisage en
JSX et importer le CSS suffit. Avec `next/image`, garder le cadre et passer `fill` et `sizes` à
l'image : le cadre réserve le format.
