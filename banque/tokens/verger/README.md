# Thème Verger

## Ce que ça fait

Thème clair de terroir : crème en fond, encre vert sombre, un seul accent vert olive, et le jaune coing réservé au rôle d'accent doux (badge, surlignage). Young Serif donne des titres ronds et francs, Karla un texte simple à lire sur une carte. Les courbes, les durées, les rayons et les ombres sont réglés pour aller avec.

## Quand s'en servir / quand l'éviter

- Oui : restaurant, ferme-auberge, producteur en vente directe, épicerie, cave, chambre d'hôtes à la campagne.
- Non : marque technologique, site nocturne ou festif, titres très longs (Young Serif n'a qu'une graisse, assez noire : elle fatigue au-delà de deux lignes).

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
  font-weight: 400;
  line-height: var(--lh-serre);
  letter-spacing: var(--ls-titre);
}
:focus-visible { outline: 2px solid var(--c-focus); outline-offset: 3px; }
```

Polices : Young Serif pour les titres, Karla pour le texte, DM Mono pour les légendes et le code. Elles arrivent par la ligne `@import` en tête du fichier. `tokens.json` reprend les mêmes valeurs à plat, pour Figma (plugin de variables) ou pour `theme.extend` de Tailwind.

## Réglages

Toutes les variables du contrat sont définies sur `:root`. Modifiez la valeur dans `tokens.css`, les pièces suivent.

| Variable | Valeur | Rôle |
|---|---|---|
| **Couleurs** | | |
| `--c-fond` | `#f4eeda` | fond de page |
| `--c-surface` | `#ebe3ca` | carte, panneau, champ |
| `--c-surface-2` | `#e0d6b8` | relief, survol |
| `--c-texte` | `#23281a` | texte principal |
| `--c-texte-doux` | `#565a43` | texte secondaire, légendes |
| `--c-trait` | `#d2c8a6` | bordures, séparateurs |
| `--c-accent` | `#56651f` | l'unique accent |
| `--c-accent-texte` | `#f8f3e2` | texte posé sur l'accent |
| `--c-accent-doux` | `#f0dc8c` | badge, surlignage |
| `--c-focus` | `#2b5f7a` | anneau de focus |
| **Typographie** | | |
| `--f-titre` | `"Young Serif", Georgia, serif` | titres |
| `--f-texte` | `"Karla", system-ui, sans-serif` | texte courant |
| `--f-mono` | `"DM Mono", ui-monospace, monospace` | légendes, code |
| `--t-xs` | `0.78rem` | mentions |
| `--t-s` | `0.9rem` | légendes, boutons |
| `--t-m` | `1.0625rem` | texte courant |
| `--t-l` | `clamp(1.18rem, 1.05rem + 0.45vw, 1.38rem)` | chapô |
| `--t-xl` | `clamp(1.45rem, 1.25rem + 0.9vw, 1.95rem)` | intertitre |
| `--t-2xl` | `clamp(1.9rem, 1.5rem + 1.8vw, 3rem)` | titre de section |
| `--t-3xl` | `clamp(2.5rem, 1.8rem + 3.1vw, 4.4rem)` | grand titre |
| `--t-hero` | `clamp(3rem, 1.9rem + 5.4vw, 7.2rem)` | titre d'accueil |
| `--lh-serre` | `1.1` | interlignage des titres |
| `--lh-texte` | `1.6` | interlignage du texte |
| `--ls-titre` | `-0.01em` | approche des titres |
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
| `--r-s` | `2px` | rayon des badges |
| `--r-m` | `5px` | rayon des boutons et champs |
| `--r-l` | `10px` | rayon des cartes |
| `--ombre-s` | `0 1px 2px rgb(35 40 26 / 0.09)` | ombre d'un champ |
| `--ombre-m` | `0 8px 24px -10px rgb(35 40 26 / 0.2)` | ombre d'une carte posée |
| `--largeur-max` | `1200px` | largeur du contenu |
| `--gouttiere` | `clamp(16px, 4vw, 48px)` | marge latérale |
| **Mouvement** | | |
| `--ease-sortie` | `cubic-bezier(0.25, 1, 0.5, 1)` | entrées |
| `--ease-entree` | `cubic-bezier(0.5, 0, 0.75, 0)` | sorties |
| `--ease-entree-sortie` | `cubic-bezier(0.65, 0, 0.35, 1)` | déplacements |
| `--ease-ressort` | `linear(0, 0.008 1.3%, 0.031 2.7%, …)` | rebond léger |
| `--d-rapide` | `170ms` | survol, focus |
| `--d-moyen` | `300ms` | menus, onglets |
| `--d-lent` | `560ms` | panneaux, entrées |
| `--d-tres-lent` | `950ms` | entrées de section |

### Contrastes calculés

Rapports WCAG 2 calculés sur les valeurs ci-dessus (la planche `demo.html` les recalcule en direct).

| Paire | Rapport | Verdict |
|---|---|---|
| `--c-texte` sur `--c-fond` | 13,01:1 | AAA |
| `--c-texte-doux` sur `--c-fond` | 6,15:1 | AA |
| `--c-texte-doux` sur `--c-surface` | 5,57:1 | AA |
| `--c-texte-doux` sur `--c-surface-2` | 4,93:1 | AA |
| `--c-accent-texte` sur `--c-accent` | 5,77:1 | AA |
| `--c-texte` sur `--c-accent-doux` | 11,02:1 | AAA |
| `--c-accent` en texte sur `--c-fond` | 5,52:1 | AA, utilisable en texte |
| `--c-focus` sur `--c-fond` | 5,99:1 | conforme (3:1 requis pour un élément graphique) |

Le vert olive donne 5,52:1 sur le fond : il sert aussi bien de couleur de lien que d'aplat. Le jaune coing (`--c-accent-doux`) reste un fond, toujours avec `--c-texte` dessus (11,02:1).

`--c-trait` n'est pas une couleur de texte : c'est un filet décoratif, à doubler d'un autre indice (fond, étiquette) quand une bordure porte seule une information, par exemple le contour d'un champ.

## Variantes

- Pas de variante sombre fournie. Pour une section sombre, inversez localement : `--c-fond: #23281a`, `--c-texte: #f4eeda`, puis recalculez le contraste de `--c-texte-doux` (la planche le fait pour vous si vous modifiez `tokens.css`).
- **Changer l'accent** : remplacez `--c-accent`, `--c-accent-texte` et `--c-accent-doux` ensemble, puis rouvrez `demo.html` : le nuancier recalcule les rapports de contraste.
- **Graisse des titres** : le contrat n'a pas de variable de graisse. La planche compose les titres en 400, c'est la valeur conseillée pour Young Serif.

## Accessibilité et mouvement réduit

Texte principal, texte doux et texte sur accent passent tous AA (4,5:1) sur leurs fonds, voir le tableau. Mouvement posé : sortie de type quart, durées proches du contrat (170, 300, 560, 950 ms), ressort qui dépasse de 6,8 %. Le thème ne déclenche aucune animation par lui-même : chaque pièce qui lit `--ease-*` et `--d-*` gère son propre repli `prefers-reduced-motion`. Dans la planche, avec « réduire les animations » activé, les pastilles changent de place sans transition et une note le signale.

`--ease-ressort` est une fonction `linear()` (Chrome 113, Firefox 112, Safari 17.2). Un navigateur plus ancien ignore la déclaration qui l'utilise : prévoyez une ligne de repli avant, par exemple `transition-timing-function: var(--ease-sortie);` puis la ligne avec le ressort.

## Performance

Le fichier pèse 2,1 ko et ne contient que des déclarations de variables. Le seul coût réel est celui des polices : `@import` bloque le rendu le temps d'aller chercher la feuille Google Fonts. En production, remplacez-le par deux `<link rel="preconnect">` et un `<link rel="stylesheet">` dans le `<head>`, ou hébergez les fichiers vous-même (obligatoire si le client ne veut aucun appel à Google, question de RGPD), et ne gardez que les graisses réellement utilisées.

## Avec React / Next.js

Importez le fichier une fois, dans le layout racine, après avoir supprimé sa ligne `@import` : `next/font` héberge les polices et évite l'appel à Google.

```jsx
// app/layout.jsx
import { Young_Serif, Karla } from "next/font/google";
import "./tokens.css";

const a = Young_Serif({ subsets: ["latin"], weight: "400", variable: "--police-titre" });
const b = Karla({ subsets: ["latin"], variable: "--police-texte" });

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
  --f-titre: var(--police-titre), Georgia, serif;
  --f-texte: var(--police-texte), system-ui, sans-serif;
}
```

Avec Tailwind, `tokens.json` se lit dans la configuration : `const t = require("./tokens.json").tokens;` puis `colors: { fond: t["c-fond"], texte: t["c-texte"], accent: t["c-accent"] }`.
