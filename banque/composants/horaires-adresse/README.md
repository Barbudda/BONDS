# Horaires et adresse

## Ce que ça fait

Bloc pratique d'un lieu : horaires de la semaine avec le jour courant mis en avant, statut calculé
(« Ouvert, ferme à 14 h », « Fermé, ouvre demain à 12 h »), adresse, lien d'itinéraire, et un plan
dessiné en SVG aux couleurs du thème, avec en option une photo de la façade. Aucune carte
embarquée, aucun cookie tiers.

## Quand s'en servir / quand l'éviter

- Oui : restaurant, boutique, atelier ouvert au public, loueur, sur la page d'accueil ou la page
  de contact.
- Non : pour un commerce sur rendez-vous uniquement (afficher la façon de prendre rendez-vous),
  ou si les horaires changent chaque semaine sans que personne ne mette le site à jour : un
  statut « Ouvert » faux est pire que pas de statut.

## Intégration

```html
<link rel="stylesheet" href="horaires-adresse.css">
<script src="horaires-adresse.js" defer></script>

<section class="bq-horaires" data-bq-horaires data-bq-horaires-fuseau="Europe/Paris" aria-labelledby="pratique-titre">
  <div class="bq-horaires__infos">
    <h2 class="bq-horaires__titre" id="pratique-titre">Venir à l'auberge</h2>

    <p class="bq-horaires__statut" hidden>
      <span class="bq-horaires__voyant" aria-hidden="true"></span>
      <span class="bq-horaires__statut-texte"></span>
    </p>

    <dl class="bq-horaires__semaine">
      <div class="bq-horaires__jour" data-bq-horaires-jour="1" data-bq-horaires-plages=""><dt>Lundi</dt><dd>Fermé</dd></div>
      <div class="bq-horaires__jour" data-bq-horaires-jour="2" data-bq-horaires-plages="12:00-14:00,19:30-21:30"><dt>Mardi</dt><dd>12 h à 14 h, 19 h 30 à 21 h 30</dd></div>
      <!-- … un <div> par jour, 1 = lundi, 7 = dimanche -->
    </dl>
    <p class="bq-horaires__note">Précision utile : dernière commande, fermeture annuelle.</p>

    <address class="bq-horaires__adresse">
      Nom du lieu<br>
      Numéro et rue, code postal Ville<br>
      <a href="tel:+33…">Téléphone</a>
    </address>

    <a class="bq-horaires__itineraire" href="https://www.openstreetmap.org/directions?to=LAT%2CLON">
      <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M9 16s5-4.6 5-8.5a5 5 0 0 0-10 0C4 11.4 9 16 9 16z"/><circle cx="9" cy="7.5" r="1.8"/></svg>
      Ouvrir l'itinéraire
    </a>
  </div>

  <!-- photo de la façade, facultative -->
  <figure class="bq-horaires__facade">
    <div class="bq-horaires__cadre">
      <img src="facade-960.jpg"
           srcset="facade-640.jpg 640w, facade-960.jpg 960w, facade-1440.jpg 1440w"
           sizes="(min-width: 860px) 50vw, 100vw"
           width="1440" height="960" alt="La façade de l'auberge, volets rouges, vue depuis le chemin"
           data-bq-point="50% 55%" loading="lazy" decoding="async">
    </div>
    <figcaption>L'entrée, côté chemin. Photo : Prénom Nom</figcaption>
  </figure>

  <figure class="bq-horaires__plan">
    <svg class="bq-horaires__carte" viewBox="0 0 480 360" role="img" aria-label="Plan schématique : dire en une phrase comment on arrive">
      <!-- voir « Dessiner le plan » -->
    </svg>
    <figcaption>Plan schématique, sans échelle.</figcaption>
  </figure>
</section>
```

**Les plages.** `data-bq-horaires-plages` est lu par le script, le texte du `<dd>` est lu par les
gens : les deux s'écrivent à la main et doivent dire la même chose. Format `HH:MM-HH:MM`, plusieurs
plages séparées par une virgule, attribut vide pour un jour fermé. Une plage qui finit après
minuit s'écrit `19:00-01:00`.

**Dessiner le plan.** Le plan n'est pas généré : on le dessine une fois pour le lieu, avec cinq ou
six formes. Classes prêtes, toutes colorées par le thème : `bq-horaires__carte-eau`, `-vert`,
`-bati` (surfaces), `-route` et `-route--petite` (traits), `-trajet` (pointillé du chemin à pied),
`-nom` et `-nom--lieu` (textes), `-repere` et `-repere-centre` (le point du lieu). Le plus simple :
décalquer une capture de carte dans un éditeur vectoriel, ne garder que deux ou trois rues, le
repère et un point de départ connu (place, gare, parking). La démo sert de modèle.

### Avec vos photos

- **À quoi sert la façade.** À reconnaître le lieu en arrivant : la porte, l'enseigne, vue de
  l'endroit d'où l'on vient. L'`alt` dit ce qui la distingue (« volets rouges, à gauche de la
  pharmacie »). Une photo d'ambiance de l'intérieur n'a pas sa place ici.
- **Format.** Cadre en `3 / 2` (`--bq-horaires-facade-ratio`). Sur grand écran la façade est
  au-dessus du plan, dans la colonne de droite ; en mobile, entre les informations et le plan.
  Une photo verticale est recadrée en bande : viser la porte avec `data-bq-point`, ou passer le
  cadre en `4 / 5`.
- **Photo claire ou sombre.** Aucun texte sur la photo ; légende et crédit sont dessous.
- **Photo absente.** La teinte `--bq-horaires-teinte` reste dans le cadre, sans icône cassée.
- Le plan reste un SVG dessiné (ce n'est pas une photo) ; façade et plan sont indépendants, on
  peut n'en garder qu'un.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-horaires-fuseau` | `Europe/Paris` | fuseau du commerce : le statut est juste même pour un visiteur à l'étranger |
| `data-bq-horaires-jour` | | numéro du jour, 1 = lundi à 7 = dimanche |
| `data-bq-horaires-plages` | vide = fermé | plages d'ouverture du jour |
| `data-bq-horaires-aujourdhui` | `aujourd'hui` | texte de l'étiquette du jour courant |
| `--bq-horaires-ratio` | `4 / 3` | format du plan |
| `--bq-horaires-facade-ratio` | `3 / 2` | format réservé de la photo de façade |
| `data-bq-point` (sur l'image) ou `--bq-horaires-point` | `50% 50%` | point d'intérêt de la façade |
| `--bq-horaires-teinte` | `var(--c-surface-2)` | couleur du cadre avant l'arrivée de la photo, et si elle manque |
| `--bq-horaires-rayon` | `var(--r-s)` | rayon du plan |
| `--bq-horaires-espace` | `var(--e-7)` = 64 px | marge intérieure haute et basse |
| `BQ.horaires.init(el, { fuseau, maintenant })` | | `maintenant` : fonction qui renvoie `{ jour, minutes }`, pour tester un instant précis |

Limite connue : les fermetures exceptionnelles (jour férié, congés) ne sont pas calculées. Les
annoncer dans `__note`, et retirer `data-bq-horaires` pendant des congés pour ne pas afficher un
statut faux.

## Variantes

- `bq-horaires--plan-gauche` : plan à gauche sur grand écran.
- Sans plan : retirer le `<figure>`, le bloc d'informations prend la première colonne.
- Avec la façade seule, ou la façade et le plan : ajouter `figure.bq-horaires__facade`.
- Sans statut : retirer le paragraphe `__statut`, le jour courant reste mis en avant.

## Accessibilité et mouvement réduit

Horaires en `<dl>`, adresse en `<address>`, téléphone cliquable. Le jour courant est signalé par
une étiquette en texte (« aujourd'hui »), la graisse et un filet, pas seulement par une couleur.
Le statut s'écrit en toutes lettres ; son voyant (plein si ouvert, creux si fermé) est décoratif.
Le plan est une image (`role="img"`) dont le `aria-label` dit comment on arrive : c'est lui qui
porte l'information, pas le dessin. Le lien d'itinéraire ouvre un service de cartographie dans
l'onglet courant. Sans JS : les horaires complets restent lisibles, sans statut ni jour courant.
Animations : la transition du lien et le fondu d'arrivée de la façade, coupés avec
`prefers-reduced-motion: reduce`.

## Performance

Pas d'iframe de carte : zéro requête tierce, zéro bandeau de consentement à cause du plan. Le
statut est recalculé toutes les 30 secondes quand l'onglet est visible (un `setInterval`, coupé
par `destroy()`).

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Horaires({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const h = window.BQ.horaires.init(ref.current);
    return () => h.destroy();
  }, []);
  return <section ref={ref} className="bq-horaires" data-bq-horaires>{children}</section>;
}
```

Le statut dépend de l'heure : il est posé côté client après l'hydratation, le HTML rendu par le
serveur garde le paragraphe `hidden`. Le calcul seul est disponible :
`BQ.horaires.calculer(BQ.horaires.lirePlages(3, "12:00-14:00"), { jour: 3, minutes: 750 })`.
