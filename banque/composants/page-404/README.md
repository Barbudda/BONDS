# Page 404

## Ce que ça fait

Page d'erreur qui dit ce qui s'est passé avec les mots du site, rappelle l'adresse demandée, puis
propose trois sorties : l'accueil (ou la page précédente), une recherche, et les pages les plus
demandées avec une ligne d'explication chacune.

## Quand s'en servir / quand l'éviter

- Oui : sur tout site, comme page 404. Elle se décline en 410 (page retirée) en changeant le
  repère et le texte.
- Non : pour une erreur serveur (500) ou une maintenance : là il n'y a ni recherche ni liens à
  proposer, seulement une excuse courte et un moyen de contact.

## Intégration

```html
<link rel="stylesheet" href="page-404.css">
<script src="page-404.js" defer></script>

<main class="bq-erreur" data-bq-erreur>
  <p class="bq-erreur__code" aria-hidden="true">404</p>

  <div class="bq-erreur__message">
    <p class="bq-erreur__repere">Erreur 404</p>
    <h1 class="bq-erreur__titre">Cette page a largué les amarres</h1>
    <p class="bq-erreur__texte">L'adresse <span class="bq-erreur__chemin" data-bq-erreur-chemin>demandée</span>
      ne mène nulle part. Une phrase sur la cause probable.</p>
    <div class="bq-erreur__actions">
      <a class="bq-erreur__bouton" href="/">Revenir à l'accueil</a>
      <button class="bq-erreur__bouton bq-erreur__bouton--second" type="button" data-bq-erreur-retour hidden>Retourner à la page précédente</button>
    </div>
  </div>

  <div class="bq-erreur__sorties">
    <div>
      <h2 class="bq-erreur__sous-titre" id="erreur-recherche">Chercher sur le site</h2>
      <form class="bq-erreur__recherche" role="search" aria-labelledby="erreur-recherche" action="/recherche" method="get">
        <input class="bq-erreur__champ" type="search" name="q" aria-label="Votre recherche" placeholder="Un bateau, un tarif, une date">
        <button class="bq-erreur__bouton bq-erreur__bouton--second" type="submit">Chercher</button>
      </form>
    </div>
    <nav aria-labelledby="erreur-liens">
      <h2 class="bq-erreur__sous-titre" id="erreur-liens">Les pages les plus demandées</h2>
      <ul class="bq-erreur__liens">
        <li><a href="/flotte"><strong>La flotte</strong><span>Six voiliers de 6 à 11 mètres</span></a></li>
        <li><a href="/tarifs"><strong>Tarifs et saisons</strong><span>Journée, week-end, semaine</span></a></li>
      </ul>
    </nav>
  </div>
</main>
```

Variante avec photo (`bq-erreur--photo`) : ajouter la classe et un `figure` juste après le code.

```html
<main class="bq-erreur bq-erreur--photo" data-bq-erreur>
  <p class="bq-erreur__code" aria-hidden="true">404</p>
  <figure class="bq-erreur__photo">
    <img src="ponton-960.jpg"
         srcset="ponton-640.jpg 640w, ponton-960.jpg 960w, ponton-1440.jpg 1440w"
         sizes="(min-width: 860px) 40vw, 100vw"
         width="1440" height="1800" alt="Le ponton vide au petit matin"
         data-bq-point="50% 60%" decoding="async">
    <figcaption class="bq-erreur__credit">Photo : Prénom Nom</figcaption>
  </figure>
  <!-- __message et __sorties comme ci-dessus -->
</main>
```

- Le texte par défaut du `span[data-bq-erreur-chemin]` (« demandée ») s'affiche sans JS ; le
  script le remplace par le chemin réel.
- Site sans recherche : pointer `action` vers un moteur restreint au site
  (`https://duckduckgo.com/` avec un champ caché `sites` valant le domaine), ou retirer le bloc.
- Le serveur doit bien répondre avec le code 404, pas rediriger vers l'accueil.
- Le titre joue avec l'univers du client, sans se moquer du visiteur : une image, puis des faits.

### Avec vos photos

- **Quelle photo.** Une photo du lieu ou du métier, qui va avec le titre (un ponton vide, un
  établi rangé). Pas d'image d'erreur générique.
- **Format.** En mobile la photo ouvre la page en `16 / 10` ; sur grand écran elle tient la
  colonne de droite en `4 / 5`, limitée à 62 % de la hauteur d'écran. Une photo carrée ou verticale
  convient aux deux ; une panoramique perd ses bords en bureau. `--bq-erreur-ratio` impose un seul
  format partout.
- **Point d'intérêt.** `data-bq-point` sur l'image. Le code « 404 » occupe l'angle bas gauche :
  viser un sujet en haut ou à droite.
- **Voile.** Le code est posé en clair sur un dégradé sombre (66 % en bas). Si la pièce `photo`
  est chargée sur la page (`photo.js`), le script mesure l'angle bas gauche et pose `data-bq-ton`
  sur le bloc : sur une photo sombre le dégradé descend à 25 %. Le code est décoratif
  (`aria-hidden`), l'erreur est dite en texte dans le repère.
- **Crédit.** `figcaption.bq-erreur__credit`, dans l'angle bas droit.
- **Photo absente.** La teinte `--bq-erreur-teinte` reste dans le cadre, le code reste lisible
  sur son voile.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-erreur-chemin` | | élément dont le texte devient le chemin demandé |
| `data-bq-erreur-retour` | | bouton montré seulement si le visiteur vient d'une page du même site |
| `--bq-erreur-hauteur` | `100svh` | hauteur minimale de la page |
| `--bq-erreur-taille-code` | `clamp(9rem, 34vw, 30rem)` | corps du grand « 404 » |
| `--bq-erreur-encre-code` | `var(--c-surface-2)` | couleur du grand « 404 » |
| `--bq-erreur-ratio` | `16 / 10` en mobile, `4 / 5` au-dessus de 860 px | format réservé de la photo (variante photo) |
| `--bq-erreur-photo-max` | `62svh` | hauteur maximale de la photo |
| `--bq-erreur-voile` | `0.66` (`0.25` sur photo sombre mesurée) | opacité du dégradé sous le code |
| `data-bq-point` (sur l'image) ou `--bq-erreur-point` | `50% 50%` | point d'intérêt de la photo |
| `--bq-erreur-teinte` | `var(--c-surface-2)` | couleur du cadre avant l'arrivée de la photo, et si elle manque |
| `data-bq-erreur-zone` | `bas-gauche` | zone mesurée pour le ton |

## Variantes

- `bq-erreur--photo` : une photo du lieu, le code posé dans son angle bas gauche (dans cette
  variante le code passe en clair et en plus petit : `clamp(5rem, 20vw, 11rem)`).
- `bq-erreur--integree` : sans pleine hauteur, pour la poser entre l'en-tête et le pied du site.
- `bq-erreur__bouton--second` : bouton en contour (page précédente, recherche).
- Sans le grand code : retirer le paragraphe `bq-erreur__code`.

## Accessibilité et mouvement réduit

Le vrai titre est le `h1` ; le grand « 404 » est décoratif (`aria-hidden`), le repère « Erreur
404 » le dit en texte. Formulaire avec `role="search"` et champ nommé, liens principaux dans une
`<nav>` nommée. Le chemin demandé est inséré avec `textContent`, jamais comme HTML, et tronqué à
80 signes. Le grand code est peu contrasté par choix : tout texte utile posé dessus reste en AA
(vérifié sur `--c-surface-2`). Seules transitions : fond des boutons, soulignement des liens et
fondu d'arrivée de la photo, coupées avec `prefers-reduced-motion: reduce`.

## Performance

Sans la variante photo, aucune image. Avec, la photo est en haut de page : pas de
`loading="lazy"`. Le script fait 4 ko. Penser à donner à la page un
`<title>` explicite (« Page introuvable ») et un `<meta name="robots" content="noindex">`.

## Avec React / Next.js

Dans `app/not-found.jsx` (composant client pour le script) :

```jsx
"use client";
import { useEffect, useRef } from "react";

export default function NotFound() {
  const ref = useRef(null);
  useEffect(() => {
    const e = window.BQ.erreur.init(ref.current);
    return () => e.destroy();
  }, []);
  return <main ref={ref} className="bq-erreur" data-bq-erreur>{/* balisage ci-dessus */}</main>;
}
```
