# Hero à titre géant

## Ce que ça fait

Un hero plein écran dont le titre tient sur une ligne et remplit exactement la largeur : la taille
est calculée à partir de la mesure du texte, une fois les polices chargées et à chaque changement
de largeur. Un portrait ou un objet détouré (vraie `<img>` PNG ou WebP transparente) passe devant
le titre, avec un effet aimant facultatif ; en bas, une phrase courte et un bouton.

## Quand s'en servir / quand l'éviter

- Oui : un nom court et fort (l'atelier, la maison, le salon), une photo détourée du client, de
  son produit ou de son objet fétiche.
- Non : un titre long (au-delà de 25 signes il devient petit sur mobile) ; une photo non détourée
  (préférer `composants/hero-plein-cadre`).

## Intégration

```html
<link rel="stylesheet" href="hero-titre-geant.css">
<script src="hero-titre-geant.js" defer></script>

<section class="bq-hero-geant" data-bq-hero-geant>
  <h1 class="bq-hero-geant__titre"><span class="bq-hero-geant__ligne">Atelier Houle</span></h1>
  <figure class="bq-hero-geant__detoure">
    <img src="planche-detouree-800.webp"
         srcset="planche-detouree-500.webp 500w, planche-detouree-800.webp 800w, planche-detouree-1100.webp 1100w"
         sizes="(min-width: 640px) 38vw, 70vw"
         width="900" height="1500" alt="Planche finie, debout" fetchpriority="high" decoding="async">
  </figure>
  <div class="bq-hero-geant__bas">
    <p class="bq-hero-geant__phrase">Planches façonnées à la main, à deux pas de la plage</p>
    <a class="bq-hero-geant__bouton" href="#contact">Prendre rendez-vous</a>
  </div>
</section>
```

Le détouré est posé en bas et centré (au milieu de l'écran sous 640px). Pas de détouré : retirer
la `<figure>`. La navigation se pose au-dessus avec `composants/entete-navigation`.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-hero-geant-hauteur` | `100svh` | hauteur minimale du hero |
| `--bq-hero-geant-police` | `--f-titre` | police du titre |
| `--bq-hero-geant-graisse` | `400` | graisse du titre |
| `--bq-hero-geant-interligne` | `0.92` | interligne du titre |
| `--bq-hero-geant-approche` | `--ls-titre` | approche du titre (en em, suit la taille) |
| `--bq-hero-geant-couleur` / `--bq-hero-geant-fond` | texte / `--c-fond` | couleurs |
| `data-bq-hero-geant-min` / `-max` | `0` / aucun | bornes de la taille calculée (px) |
| `--bq-hero-geant-detoure-l` | `clamp(240px, 38vw, 520px)` | largeur du détouré |
| `--bq-hero-geant-detoure-h` / `-h-mobile` | `82svh` / `56svh` | hauteur max du détouré |
| `--bq-hero-geant-z` | `2` | empilement du détouré (le bas est au-dessus) |
| `data-bq-hero-geant-aimant="non"` | actif | coupe l'aimant |
| `data-bq-hero-geant-rayon` | `150` | distance (px) aux bords où l'aimant s'active |
| `data-bq-hero-geant-force` | `3` | translation = (curseur - centre) / force |
| `--bq-hero-geant-aimant-entree` / `-sortie` | `0.3s ease-out` / `0.6s ease-in-out` | transitions de l'aimant |
| `data-bq-pilote="externe"` | seule | coupe l'entrée à l'écran ; `el.bqPilote.progres(p)` la pilote |

Entrée décalée sur 1,3 s : titre à 0,15 s (montée 40px), phrase 0,35 s (20px), bouton 0,5 s
(20px), détouré 0,6 s (30px), chacun 0,7 s en cubic-bezier(.25,.1,.25,1). Le script pose
`--bq-hero-geant-taille-titre` (taille calculée) et émet `bq:heroGeant:ajuste`.

## Variantes

- Sans détouré : pas de `<figure>`.
- `bq-hero-geant--titre-bas` : le titre descend au-dessus de la phrase et du bouton.

## Accessibilité et mouvement réduit

Le titre est un vrai `h1` en texte, jamais une image. Sans JS : titre grand (12vw) qui peut passer
à la ligne, tout visible. L'aimant est coupé au tactile (`hover: hover` et `pointer: fine` requis)
et en mouvement réduit ; l'entrée aussi (tout est affiché d'emblée). Le détouré est purement
illustratif : `alt` court ou `alt=""` si le titre dit déjà tout.

## Performance

L'ajustement fait trois ou quatre mesures, seulement au chargement des polices et quand la
largeur change (ResizeObserver), jamais au scroll. L'aimant lit une boîte par image, seulement
quand le pointeur bouge et que le hero est à l'écran, et n'écrit qu'un `transform`. Mettre
`fetchpriority="high"` sur le détouré (c'est souvent l'élément LCP) et le préparer en WebP.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function HeroGeant({ titre, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const r = window.BQ.heroGeant.init(ref.current);
    return () => r.destroy();
  }, [titre]);
  return (
    <section ref={ref} className="bq-hero-geant" data-bq-hero-geant>
      <h1 className="bq-hero-geant__titre"><span className="bq-hero-geant__ligne">{titre}</span></h1>
      {children}
    </section>
  );
}
```

Avec `next/font`, l'ajustement se refait de lui-même quand la police arrive (`loadingdone`).
