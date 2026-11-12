# Duotone

## Ce que ça fait

Recolore une vraie photo dans deux ou trois couleurs du thème : les ombres prennent la couleur
du texte, les lumières celle du fond, et l'accent peut occuper les valeurs moyennes. Le script
construit un filtre SVG (`feColorMatrix` puis `feComponentTransfer`) à partir des variables CSS ;
la photo reste une `<img>` normale, nette à toutes les tailles.

## Quand s'en servir / quand l'éviter

- Oui : hero ou bandeau où la photo sert de fond à un titre ; photos de clients de qualités et de
  couleurs inégales à accorder entre elles et avec le site ; page « à propos », équipe, coulisses.
- Non : photo dont la couleur est l'information (un plat, une teinte de résine, une peinture de
  carrosserie, un avant/après) : garder l'original, ou la variante `chaud` à faible intensité.

## Intégration

```html
<link rel="stylesheet" href="duotone.css">
<script src="duotone.js" defer></script>

<!-- Dans le flux, au ratio réservé -->
<figure>
  <div class="bq-duotone" data-bq-duotone style="--bq-duotone-ratio: 4 / 5">
    <img src="atelier-1280.jpg"
         srcset="atelier-640.jpg 640w, atelier-1280.jpg 1280w, atelier-1920.jpg 1920w"
         sizes="(min-width: 900px) 50vw, 100vw"
         width="1920" height="1280" alt="Pain de mousse sur les tréteaux de l'atelier"
         data-bq-point="62% 40%" loading="lazy" decoding="async">
  </div>
  <figcaption class="bq-duotone__legende">Photo : Prénom Nom</figcaption>
</figure>

<!-- En fond de section, texte posé dessus -->
<section style="position: relative; isolation: isolate; color: var(--bq-duotone-clair);">
  <div class="bq-duotone bq-duotone--fond" data-bq-duotone data-bq-duotone-cible="parent"
       style="--bq-duotone-voile: 0.8">
    <img src="salon.jpg" width="1920" height="1280" alt="Le salon vu depuis la rue"
         data-bq-point="50% 45%" fetchpriority="high" decoding="async">
  </div>
  <h1>…</h1>
</section>
```

`<picture>` et `<video>` marchent aussi : le filtre se pose sur le média intérieur.

Le filtre ne lit pas les pixels : **aucune contrainte CORS**. La pièce marche avec une photo
d'une autre origine, sans `crossorigin`, et en `file://` (double-clic sur la démo).

## Réglages

Chaque réglage existe en attribut `data-bq-duotone-<nom>` (relu à chaud) et en option de
`BQ.duotone.init(el, { nom: valeur })`. L'attribut l'emporte.

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-duotone` (ou option `variante`) | `bichromie` | `bichromie`, `trichromie`, `teinte` ou `chaud` |
| `intensite` ou `--bq-duotone-intensite` | `1` | de `0` (photo d'origine) à `1` (recoloration complète) |
| `contraste` | `1` | contraste de la photo avant recoloration |
| `equilibre` | `0.5` | trichromie : place de la couleur du milieu, de `0.15` (dans les ombres) à `0.85` |
| `inverse` | absent | présent : négatif (ombres claires) |
| `ombre` ou `--bq-duotone-ombre` | `var(--c-texte)` | couleur des ombres |
| `lumiere` ou `--bq-duotone-lumiere` | `var(--c-fond)` | couleur des lumières |
| `milieu` ou `--bq-duotone-milieu` | `var(--c-accent)` | couleur du milieu (trichromie) |
| `teinte` ou `--bq-duotone-teinte` | `var(--c-accent)` | couleur du monochrome teinté |
| `data-bq-point` (sur l'image ou le cadre) | `50% 50%` | point d'intérêt gardé au recadrage |
| `--bq-duotone-ratio` | `auto` | ratio réservé du cadre (`4 / 5`, `16 / 9`) |
| `--bq-duotone-attente` | `var(--c-surface-2)` | teinte pendant le chargement et en cas d'échec |
| `--bq-duotone-fondu` | `var(--d-lent)` | durée du fondu à l'arrivée de la photo |
| `--bq-duotone-voile` | `0` | opacité du voile sous un texte posé sur la photo |
| `--bq-duotone-voile-sens`, `--bq-duotone-voile-fin` | `to top`, `75%` | direction et étendue du voile |
| `data-bq-duotone-cible="parent"` | aucun | la section parente reçoit aussi les deux couleurs ci-dessous |

Des deux couleurs `ombre` et `lumiere`, la plus sombre va toujours dans les ombres de la photo :
l'image reste positive sur un thème clair comme sur un thème nuit, sans rien changer.

Ce que le script pose, à réutiliser dans vos styles :

- `--bq-duotone-sombre` et `--bq-duotone-clair` : les deux couleurs extrêmes réellement utilisées.
  Le voile est peint dans la première ; un texte posé sur la photo prend la seconde
  (`color: var(--bq-duotone-clair)`).

### Réglages conseillés selon la photo

| Photo | Réglages |
|---|---|
| Claire, délavée (contre-jour, ciel blanc) | `contraste="1.2"` ; sous un texte, voile à `0.8` et `--bq-duotone-voile-fin: 95%` |
| Sombre, bouchée | `contraste="0.9"` : les ombres gardent du détail dans la couleur du texte |
| Visages | `intensite="0.7"` : un reste de couleur de peau évite l'effet masque |
| Couleurs à garder mais à calmer | `intensite="0.35"`, ou la variante `chaud` |

## Variantes

- `data-bq-duotone` (bichromie) : deux couleurs, texte et fond du thème.
- `data-bq-duotone="trichromie"` : l'accent dans les valeurs moyennes, réglé par `equilibre`.
- `data-bq-duotone="teinte"` : monochrome teinté, du presque noir au presque blanc en passant
  par l'accent (ou par `teinte`).
- `data-bq-duotone="chaud"` : désaturé chaud. La photo garde un tiers de ses couleurs et tire
  vers l'ambre ; aucune couleur du thème n'intervient.
- `bq-duotone--fond` : en fond de section (`position: absolute; inset: 0; z-index: -1`), le parent
  porte `position: relative` et `isolation: isolate`.
- Autres couples : `data-bq-duotone-lumiere="var(--c-accent-doux)"`,
  `data-bq-duotone-ombre="#1f5f8b"`.

## Accessibilité et mouvement réduit

La photo reste une `<img>` avec son `alt` : rien ne change pour un lecteur d'écran. Seul
mouvement, le fondu à l'arrivée de la photo, supprimé avec `prefers-reduced-motion: reduce`.
Une photo introuvable laisse la teinte d'attente, sans icône cassée. Un texte posé sur la photo
demande le voile (`--bq-duotone-voile`, autour de `0.8`) et un texte dans `--bq-duotone-clair` ;
vérifier le contraste de 4,5:1 avec la photo retenue, surtout si elle est très claire.

**Sans JS**, `duotone.css` pose un repli : photo en niveaux de gris (`filter: grayscale`)
multipliée sur la couleur claire, couleur sombre en `mix-blend-mode: lighten` dans les ombres. Il
donne une bichromie approchée ; la trichromie et la teinte y retombent sur deux couleurs. Ce repli
ne sait pas trier les couleurs : sur un thème nuit, inverser les deux variables sur le cadre
(`--bq-duotone-ombre: var(--c-fond); --bq-duotone-lumiere: var(--c-texte);`).

## Performance

Un filtre SVG sur une image fixe est calculé une fois à la peinture, puis mis en cache par le
navigateur. Éviter d'animer la taille du cadre en continu, ou de poser le filtre sur une vidéo
plein écran (recalcul à chaque image). `destroy()` retire le filtre et rend la photo d'origine.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";
import Image from "next/image";

export function Duotone({ src, alt, variante = "bichromie", ratio = "4 / 5", point = "50% 50%" }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = window.BQ.duotone.init(ref.current);
    return () => d.destroy();
  }, [variante]);
  return (
    <div ref={ref} className="bq-duotone" data-bq-duotone={variante} data-bq-point={point}
         style={{ "--bq-duotone-ratio": ratio }}>
      <Image src={src} alt={alt} fill sizes="(min-width: 900px) 50vw, 100vw" />
    </div>
  );
}
```

Avec `next/image` en `fill`, l'image est en position absolue : le cadre garde son ratio grâce à
`--bq-duotone-ratio`. Charger `duotone.js` une fois (`<Script src strategy="afterInteractive">` ou
copie dans `public/`), ou transformer l'IIFE en module en exportant `init`.
