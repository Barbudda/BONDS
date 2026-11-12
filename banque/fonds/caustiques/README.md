# Caustiques

## Ce que ça fait

Dessine le filet de lumière que le soleil projette au fond de l'eau, en mouvement lent. C'est un
shader WebGL sur un seul triangle. Seul, il peint tout le fond aux couleurs du thème ; avec une
vraie photo dans le conteneur, il se pose par-dessus en fusion et lui ajoute sa lumière.

## Quand s'en servir / quand l'éviter

- Oui : hero d'une école de voile, d'un loueur de bateaux, d'une piscine, d'un spa ; bandeau
  d'ambiance entre deux sections.
- Oui aussi : sur la photo du lieu ou du bateau, pour lui donner un mouvement d'eau discret sans
  passer par une vidéo.
- Non : derrière un long texte courant (le mouvement distrait), sur plusieurs sections visibles
  en même temps, sur un portrait ou un plat (un filet d'eau sur un visage ne veut rien dire).

## Intégration

```html
<link rel="stylesheet" href="caustiques.css">
<script src="caustiques.js" defer></script>

<!-- Sans photo -->
<section style="position: relative; isolation: isolate;">
  <div data-bq-caustiques></div>
  <h1>…</h1>
</section>

<!-- Sur une photo -->
<section style="position: relative; isolation: isolate; color: #f3f6f4;">
  <div data-bq-caustiques data-bq-caustiques-fusion="screen" data-bq-caustiques-opacite="0.45">
    <img src="mouillage-1280.jpg"
         srcset="mouillage-640.jpg 640w, mouillage-1280.jpg 1280w, mouillage-1920.jpg 1920w"
         sizes="100vw" width="1920" height="1280"
         alt="Le voilier au mouillage, vu depuis l'annexe"
         data-bq-point="50% 55%" fetchpriority="high" decoding="async">
  </div>
  <h1>…</h1>
</section>
```

Dès que le conteneur contient une `<img>`, un `<picture>` ou une `<video>`, le canvas passe en
`mix-blend-mode` par-dessus : la photo reste un vrai élément, recadrée en `object-fit: cover`
autour de `data-bq-point`. Rien ne lit ses pixels : **aucune contrainte CORS**, et la variante
marche en `file://`. Sans JS ou sans WebGL, la photo reste seule ; si elle est introuvable, elle
se retire et les caustiques reprennent leurs couleurs de thème.

Le conteneur se place en `position: absolute; inset: 0; z-index: -1` : le parent doit porter
`position: relative` et `isolation: isolate`. Le script y insère un `<canvas aria-hidden>`.

## Réglages

Chaque réglage existe en attribut `data-bq-caustiques-<nom>` (relu à chaud) et en option de
`BQ.caustiques.init(el, { nom: valeur })`. L'attribut l'emporte.

| Réglage | Défaut | Effet |
|---|---|---|
| `vitesse` | `1` | vitesse du mouvement, `0` pour figer |
| `taille` | `320` | taille du motif en pixels CSS |
| `intensite` | `0.6` | force de la lumière |
| `finesse` | `8` | finesse du filet : bas, nappes larges ; haut, traits fins |
| `profondeur` | `0.2` | part de la teinte dans les creux |
| `echelle` | `1` | résolution interne (0.5 : deux fois moins de pixels par côté) |
| `dpr` | `1.5` | plafond de densité de pixels |
| `instant` | `8` | moment affiché quand le mouvement est réduit |
| `fond` ou `--bq-caustiques-fond` | `var(--c-surface-2)` | couleur de l'eau |
| `lumiere` ou `--bq-caustiques-lumiere` | `var(--c-fond)` | couleur du filet |
| `teinte` ou `--bq-caustiques-teinte` | `var(--c-accent)` | couleur des creux |

Sur une photo, `fond` et `teinte` ne servent plus (le shader peint la couleur neutre de la
fusion) et ces réglages s'ajoutent :

| Réglage | Défaut | Effet |
|---|---|---|
| `fusion` | `screen` | `screen` : la lumière s'ajoute ; `soft-light` : plus doux, les creux foncent un peu ; `overlay` : plus contrasté |
| `opacite` | `0.45` | intensité du filet sur la photo, de `0` à `1` |
| `lumiere` ou `--bq-caustiques-lumiere` | `#fff4dc` | couleur du filet sur la photo |
| `data-bq-point` (sur l'image ou le conteneur) | `50% 50%` | point d'intérêt gardé au recadrage |
| `--bq-caustiques-voile` | `0.6` | opacité du voile sous le texte posé sur la photo, `0` pour l'enlever |
| `--bq-caustiques-voile-sens`, `--bq-caustiques-voile-fin` | `to top`, `75%` | direction et étendue du voile |
| `--bq-caustiques-masque` | `none` | `mask-image` du filet, pour le limiter à une zone de la photo |

### Réglages conseillés selon la photo

| Photo | Réglages |
|---|---|
| Claire (plein soleil, ciel, écume) | `fusion="soft-light"`, `opacite="0.9"` : en `screen`, le filet se perd dans les blancs |
| Moyenne (mer, piscine, pont de bateau) | `fusion="screen"`, `opacite="0.45"` (défaut) |
| Sombre (fond marin, soir, intérieur) | `fusion="screen"`, `opacite="0.25"`, `finesse="12"` : sur du noir le filet ressort très fort |
| Eau en bas, ciel en haut | `--bq-caustiques-masque: linear-gradient(to top, #000 45%, transparent 70%)` pour ne pas éclairer le ciel |

## Variantes

- Sable clair (défaut) : les couleurs du thème, lumière plus claire que le fond.
- Lagon : `data-bq-caustiques-fond="#1f4a4d" data-bq-caustiques-lumiere="#8fc7bf"
  data-bq-caustiques-teinte="#12303a"`, texte clair par-dessus.
- Fond de piscine : `finesse="14"`, `taille="220"`, `intensite="0.9"`.
- Sur photo : une `<img>` dans le conteneur, `fusion` et `opacite` au choix (voir plus haut).

## Accessibilité et mouvement réduit

Le canvas est décoratif (`aria-hidden`, aucun clic capté) ; sur photo, l'`<img>` garde son `alt`. Avec `prefers-reduced-motion: reduce`,
une seule image est rendue (réglage `instant`) et la boucle ne tourne pas. Sans JS ou sans WebGL,
le conteneur garde un fond CSS statique aux mêmes couleurs. Vérifier le contraste du texte sur la
couleur de lumière comme sur la couleur de fond. Sur photo, le texte se pose sur le voile
(`--bq-caustiques-voile`) : le filet passe dessous, mais vérifier le contraste sur une photo claire.

## Performance

Quatre évaluations de bruit par pixel, densité plafonnée à 1.5. La boucle s'arrête hors écran
(IntersectionObserver) et onglet caché. Sur un GPU intégré avec un hero très large, passer
`echelle` à `0.6` : le motif est doux, la perte ne se voit pas. Sur photo, la fusion ajoute un
calque de mélange de la taille du conteneur : même conseil, `echelle="0.6"` sur mobile. `destroy()` libère le contexte
WebGL.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Caustiques(props) {
  const ref = useRef(null);
  useEffect(() => {
    const c = window.BQ.caustiques.init(ref.current);
    return () => c.destroy();
  }, []);
  return <div ref={ref} data-bq-caustiques {...props} />;
}
```

Charger `caustiques.js` une fois (`<Script src strategy="afterInteractive">` ou copie dans
`public/`), ou transformer l'IIFE en module en exportant `init`.
