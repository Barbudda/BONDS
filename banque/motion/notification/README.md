# Notifications

## Ce que ça fait

Des messages courts (succès, erreur, info) qui s'empilent dans un coin de l'écran, entrent avec un
léger ressort et repartent seuls. Le minuteur se suspend au survol et au focus, et une carte se
ferme d'un glissement sur le côté, au bouton ou avec Échap.

## Quand s'en servir / quand l'éviter

- Oui : confirmer une action qui vient d'aboutir (réservation envoyée, lien copié, article ajouté),
  signaler un incident qui ne dépend pas d'un champ précis (envoi impossible, connexion perdue).
- Non : pour une erreur de saisie (l'écrire sous le champ concerné), pour une information qu'il
  faut garder sous les yeux (un bandeau dans la page), pour une confirmation avant action
  irréversible (une boîte de dialogue), pour de la promotion.

## Intégration

```html
<link rel="stylesheet" href="notification.css">
<script src="notification.js" defer></script>

<!-- La zone, une fois, en fin de <body> -->
<div data-bq-notification="bas-droite"></div>

<!-- Sans écrire de code -->
<button data-bq-notifie="succes" data-bq-notifie-titre="Lien copié"
        data-bq-notifie-texte="Vous pouvez le coller où vous voulez.">Copier le lien</button>
```

Depuis le code :

```js
const n = BQ.notification.afficher({ type: "succes", titre: "Table réservée", texte: "Samedi à 20 h." });
n.fermer();                       // fermeture manuelle
BQ.notification.afficher("Message simple");   // type info, sans titre
```

Le titre et le texte sont insérés comme du texte brut, jamais comme du HTML.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-notification` | `bas-droite` | position : `bas-droite`, `bas-gauche`, `bas-centre`, `haut-droite`, `haut-centre` |
| `data-bq-notification-duree` | `5000` | durée d'affichage en ms (succès, info) ; `0` = reste jusqu'à fermeture |
| `data-bq-notification-max` | `4` | nombre de cartes visibles ; la plus ancienne part au-delà |
| `data-bq-notification-seuil` | `90` | distance de glissement en px qui ferme la carte |
| `data-bq-notifie="succes\|erreur\|info"` | `info` | sur un déclencheur : type de la notification |
| `data-bq-notifie-titre`, `-texte`, `-duree` | vides, durée de la zone | contenu et durée de la notification déclenchée |
| `afficher({ duree })` | zone ; `0` pour une erreur | durée de cette notification en ms |
| `--bq-notification-largeur` | `360px` | largeur de la pile |
| `--bq-notification-marge` | `20px` | distance aux bords de l'écran |
| `--bq-notification-ecart` | `10px` | espace entre deux cartes |
| `--bq-notification-duree` | `520ms` | durée de l'entrée en ressort |
| `--bq-notification-fond` | `var(--c-fond)` | fond des cartes |
| `--bq-notification-succes` | `#3f7a4f` | ton du succès (filet et icône) |
| `--bq-notification-erreur` | `#b23a2a` | ton de l'erreur |
| `--bq-notification-info` | `var(--c-focus)` | ton de l'info |
| `--bq-notification-z` | `200` | niveau d'empilement |

`BQ.notification.init(el, { duree, max, seuil })` accepte les mêmes réglages en options.

## Variantes

- En haut, centré : `data-bq-notification="haut-centre"` (les cartes entrent par le haut).
- Carte sombre : `style="--bq-notification-fond: var(--c-texte)"` sur la zone, et surcharger la
  couleur du texte de `.bq-notification__carte`.
- Erreur qui part seule : `afficher({ type: "erreur", texte: "…", duree: 8000 })`.
- Sous 520 px de large, la pile passe toujours en bas, sur toute la largeur.

## Accessibilité et mouvement réduit

La zone est une région `aria-live="polite"` nommée « Notifications » : chaque ajout est annoncé
sans couper la lecture en cours. La poser dans le HTML dès le chargement ; créée à la volée, sa
première annonce peut être manquée. Les erreurs ne disparaissent pas seules, et aucun message ne
part pendant qu'on le survole, qu'on y a le focus ou que l'onglet est caché (WCAG 2.2.1). Le
bouton de fermeture est nommé, Échap ferme la carte qui a le focus, et le focus passe à la carte
voisine. Les trois tons se distinguent aussi par l'icône, pas par la seule couleur. Avec
`prefers-reduced-motion: reduce`, simple fondu : ni ressort, ni glissement des voisines.

## Performance

Entrée et sortie en transitions CSS sur `transform` et `opacity`, donc interruptibles. Quand la
pile change, les cartes voisines glissent à leur nouvelle place par une animation Web Animations
(une mesure avant, une après, pas de boucle). Aucun `requestAnimationFrame`, des minuteurs
seulement tant qu'une carte est affichée.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function ZoneNotifications() {
  const ref = useRef(null);
  useEffect(() => {
    const n = window.BQ.notification.init(ref.current);
    return () => n.destroy();
  }, []);
  return <div ref={ref} data-bq-notification="bas-droite" />;
}
```

À monter une fois dans le layout. Ailleurs dans l'application :
`window.BQ.notification.afficher({ type: "succes", titre: "Enregistré" })`. React ne doit rien
rendre à l'intérieur de la zone : c'est le script qui y ajoute et retire les cartes.
