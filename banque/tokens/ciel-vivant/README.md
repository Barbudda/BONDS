# Thème Ciel vivant

## Ce que ça fait

Thème complet qui définit toutes les variables du contrat : blanc nuage en fond, gris perle pour les surfaces, encre vert sombre, un seul accent vert mousse. Unbounded, une grotesque large, porte des titres courts ; Onest le texte ; Azeret Mono les données. Les rayons sont ronds et les ombres légères : des cartes qui flottent sur un ciel clair.

## Quand s'en servir / quand l'éviter

- Oui : îles et objets détourés sur un ciel nuageux, site de nature, de science ou de produit vivant (pépinière, cosmétique végétale, guide de montagne), cartes de données autour d'un visuel central.
- Non : titres longs (Unbounded prend de la place : viser six mots au plus) ; métier d'artisanat chaleureux ; page sombre. L'échelle des titres est plus petite que celle des autres thèmes, exprès.

## Intégration

Copiez `tokens.css` dans le projet et chargez-le avant toute pièce de la banque :

```html
<link rel="stylesheet" href="tokens.css">
```

Puis posez la base sur `body` (le thème ne stylise aucun élément, il ne fait que déclarer des variables) :

```css
body {
  margin: 0;
  background: var(--c-fond);
  color: var(--c-texte);
  font: 400 var(--t-m) / var(--lh-texte) var(--f-texte);
}
h1, h2, h3 {
  font-family: var(--f-titre);
  font-weight: 500;
  line-height: var(--lh-serre);
  letter-spacing: var(--ls-titre);
}
:focus-visible { outline: 2px solid var(--c-focus); outline-offset: 3px; }
```

Polices : Unbounded pour les titres, Onest pour le texte, Azeret Mono pour les données et les légendes. Elles arrivent par la ligne `@import` en tête du fichier. `tokens.json` reprend les mêmes valeurs à plat, pour Figma (plugin de variables) ou pour `theme.extend` de Tailwind.

Dans la banque, toute démo s'habille avec ce thème en ajoutant `?theme=ciel-vivant` à son adresse.

## Réglages

Toutes les variables du contrat sont définies sur `:root`. Modifiez la valeur dans `tokens.css`, les pièces suivent.

| Variable | Valeur | Rôle |
|---|---|---|
| **Couleurs** | | |
| `--c-fond` | `#f3f5f3` | fond de page |
| `--c-surface` | `#e8ebe9` | carte, panneau, champ |
| `--c-surface-2` | `#dce1df` | relief, survol |
| `--c-texte` | `#1a201d` | texte principal |
| `--c-texte-doux` | `#525d57` | texte secondaire, légendes |
| `--c-trait` | `#cbd2ce` | bordures, séparateurs |
| `--c-accent` | `#4c6a2a` | l'unique accent |
| `--c-accent-texte` | `#f7f9f1` | texte posé sur l'accent |
| `--c-accent-doux` | `#d9e4c6` | fond de badge, surlignage |
| `--c-focus` | `#1f5f8b` | anneau de focus |
| **Typographie** | | |
| `--f-titre` | `"Unbounded", system-ui, sans-serif` | titres |
| `--f-texte` | `"Onest", system-ui, sans-serif` | texte courant |
| `--f-mono` | `"Azeret Mono", ui-monospace, monospace` | données, légendes, code |
| `--t-xs` | `0.75rem` | corps xs |
| `--t-s` | `0.875rem` | corps s |
| `--t-m` | `1rem` | corps m |
| `--t-l` | `clamp(1.125rem, 1rem + 0.4vw, 1.3rem)` | corps l |
| `--t-xl` | `clamp(1.25rem, 1.1rem + 0.7vw, 1.65rem)` | corps xl |
| `--t-2xl` | `clamp(1.6rem, 1.3rem + 1.4vw, 2.5rem)` | corps 2xl |
| `--t-3xl` | `clamp(2rem, 1.5rem + 2.4vw, 3.7rem)` | corps 3xl |
| `--t-hero` | `clamp(2.3rem, 1.3rem + 4.6vw, 6.2rem)` | corps hero |
| `--lh-serre` | `1.08` | interlignage des titres |
| `--lh-texte` | `1.55` | interlignage du texte |
| `--ls-titre` | `-0.035em` | approche des titres |
| **Espace et forme** | | |
| `--e-1` | `4px` | espacement |
| `--e-2` | `8px` | espacement |
| `--e-3` | `12px` | espacement |
| `--e-4` | `16px` | espacement |
| `--e-5` | `24px` | espacement |
| `--e-6` | `40px` | espacement |
| `--e-7` | `64px` | espacement |
| `--e-8` | `104px` | espacement |
| `--e-9` | `160px` | espacement |
| `--r-s` | `4px` | rayon des badges |
| `--r-m` | `10px` | rayon des boutons et champs |
| `--r-l` | `22px` | rayon des cartes |
| `--ombre-s` | `0 1px 2px rgb(26 32 29 / 0.07)` | ombre d'un champ |
| `--ombre-m` | `0 16px 40px -18px rgb(26 32 29 / 0.22)` | ombre d'une carte posée |
| `--largeur-max` | `1240px` | largeur du contenu |
| `--gouttiere` | `clamp(16px, 4vw, 48px)` | marge latérale |
| **Mouvement** | | |
| `--ease-sortie` | `cubic-bezier(0.16, 1, 0.3, 1)` | entrées |
| `--ease-entree` | `cubic-bezier(0.7, 0, 0.84, 0)` | sorties |
| `--ease-entree-sortie` | `cubic-bezier(0.65, 0, 0.35, 1)` | déplacements |
| `--ease-ressort` | `linear(0, 0.18 7%, 0.66 18%, 0.94 …)` | rebond léger |
| `--d-rapide` | `160ms` | survol, focus |
| `--d-moyen` | `280ms` | menus, onglets |
| `--d-lent` | `520ms` | panneaux, entrées |
| `--d-tres-lent` | `900ms` | entrées de section |

### Contrastes calculés

Rapports WCAG 2 calculés sur les valeurs ci-dessus (la planche `demo.html` les recalcule en direct).

| Paire | Rapport | Verdict |
|---|---|---|
| `--c-texte` sur `--c-fond` | 15,11:1 | AAA |
| `--c-texte-doux` sur `--c-fond` | 6,26:1 | AA |
| `--c-texte-doux` sur `--c-surface` | 5,71:1 | AA |
| `--c-texte-doux` sur `--c-surface-2` | 5,19:1 | AA |
| `--c-accent-texte` sur `--c-accent` | 5,81:1 | AA |
| `--c-texte` sur `--c-accent-doux` | 12,51:1 | AAA |
| `--c-accent` en texte sur `--c-fond` | 5,63:1 | AA |
| `--c-accent` en texte sur `--c-surface` | 5,14:1 | AA |
| `--c-focus` sur `--c-fond` | 6,25:1 | conforme (3:1 requis pour un élément graphique) |

Le vert mousse passe AA en couleur de texte sur le fond et sur `--c-surface`.

`--c-trait` n'est pas une couleur de texte : c'est un filet décoratif, à doubler d'un autre indice (fond, étiquette) quand une bordure porte seule une information, par exemple le contour d'un champ.

## Variantes

- Pas de variante sombre fournie. Pour une section sombre, inversez localement : `--c-fond: #1a201d`, `--c-texte: #f3f5f3`, puis recalculez le contraste de `--c-texte-doux` (la planche le fait pour vous si vous modifiez `tokens.css`).
- **Changer l'accent** : remplacez `--c-accent`, `--c-accent-texte` et `--c-accent-doux` ensemble, puis rouvrez `demo.html` : le nuancier recalcule les rapports de contraste.
- **Graisse des titres** : le contrat n'a pas de variable de graisse ; la planche compose les titres en 500. Unbounded va de 300 à 700 dans ce thème ; 300 pour un très grand titre aérien.

## Accessibilité et mouvement réduit

Texte principal, texte doux et texte sur accent passent tous AA (4,5:1) sur leurs fonds, voir le tableau. Courbes franches et durées de référence du contrat. Le ressort dépasse de 6 %. Le thème ne déclenche aucune animation par lui-même : chaque pièce qui lit `--ease-*` et `--d-*` gère son propre repli `prefers-reduced-motion`. Dans la planche, avec « réduire les animations » activé, les pastilles changent de place sans transition et une note le signale.

`--ease-ressort` est une fonction `linear()` (Chrome 113, Firefox 112, Safari 17.2). Un navigateur plus ancien ignore la déclaration qui l'utilise : prévoyez une ligne de repli avant, par exemple `transition-timing-function: var(--ease-sortie);` puis la ligne avec le ressort.

## Performance

Le fichier ne contient que des déclarations de variables. Le seul coût réel est celui des polices : `@import` bloque le rendu le temps d'aller chercher la feuille Google Fonts. En production, remplacez-le par deux `<link rel="preconnect">` et un `<link rel="stylesheet">` dans le `<head>`, ou hébergez les fichiers vous-même (obligatoire si le client ne veut aucun appel à Google, question de RGPD), et ne gardez que les graisses réellement utilisées.

## Avec React / Next.js

Importez le fichier une fois, dans le layout racine, après avoir supprimé sa ligne `@import` : `next/font` héberge les polices et évite l'appel à Google.

```jsx
// app/layout.jsx
import { Unbounded, Onest } from "next/font/google";
import "./tokens.css";

const a = Unbounded({ subsets: ["latin"], variable: "--police-titre" });
const b = Onest({ subsets: ["latin"], variable: "--police-texte" });

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={a.variable + " " + b.variable}>
      <body>{children}</body>
    </html>
  );
}
```

Dans `tokens.css`, branchez alors les familles sur ces variables :

```css
:root {
  --f-titre: var(--police-titre), system-ui, sans-serif;
  --f-texte: var(--police-texte), system-ui, sans-serif;
}
```

Avec Tailwind, `tokens.json` se lit dans la configuration : `const t = require("./tokens.json").tokens;` puis `colors: { fond: t["c-fond"], texte: t["c-texte"], accent: t["c-accent"] }`.
