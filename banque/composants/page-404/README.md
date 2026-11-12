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

- Le texte par défaut du `span[data-bq-erreur-chemin]` (« demandée ») s'affiche sans JS ; le
  script le remplace par le chemin réel.
- Site sans recherche : pointer `action` vers un moteur restreint au site
  (`https://duckduckgo.com/` avec un champ caché `sites` valant le domaine), ou retirer le bloc.
- Le serveur doit bien répondre avec le code 404, pas rediriger vers l'accueil.
- Le titre joue avec l'univers du client, sans se moquer du visiteur : une image, puis des faits.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-erreur-chemin` | | élément dont le texte devient le chemin demandé |
| `data-bq-erreur-retour` | | bouton montré seulement si le visiteur vient d'une page du même site |
| `--bq-erreur-hauteur` | `100svh` | hauteur minimale de la page |
| `--bq-erreur-taille-code` | `clamp(9rem, 34vw, 30rem)` | corps du grand « 404 » |
| `--bq-erreur-encre-code` | `var(--c-surface-2)` | couleur du grand « 404 » |

## Variantes

- `bq-erreur--integree` : sans pleine hauteur, pour la poser entre l'en-tête et le pied du site.
- `bq-erreur__bouton--second` : bouton en contour (page précédente, recherche).
- Sans le grand code : retirer le paragraphe `bq-erreur__code`.

## Accessibilité et mouvement réduit

Le vrai titre est le `h1` ; le grand « 404 » est décoratif (`aria-hidden`), le repère « Erreur
404 » le dit en texte. Formulaire avec `role="search"` et champ nommé, liens principaux dans une
`<nav>` nommée. Le chemin demandé est inséré avec `textContent`, jamais comme HTML, et tronqué à
80 signes. Le grand code est peu contrasté par choix : tout texte utile posé dessus reste en AA
(vérifié sur `--c-surface-2`). Seules transitions : fond des boutons et soulignement des liens,
coupées avec `prefers-reduced-motion: reduce`.

## Performance

Aucune image. Le script fait 1 ko et ne pose qu'un écouteur. Penser à donner à la page un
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
