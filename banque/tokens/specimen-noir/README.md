# Thème Spécimen noir

## Ce que ça fait

Thème complet qui définit toutes les variables du contrat : fond quasi noir à peine bleuté, texte ivoire, un seul accent bleu cobalt. Red Hat Display pour les titres, Red Hat Text pour le texte, et Red Hat Mono pour tout ce qui est donnée : mesures, coordonnées, étiquettes. Les rayons sont courts et les ombres profondes, comme une vitrine éclairée.

## Quand s'en servir / quand l'éviter

- Oui : un objet, un minéral, un produit présenté seul sur fond noir avec ses mesures autour ; galerie, joaillerie, horlogerie, laboratoire, studio 3D.
- Non : site à lire longuement (un texte long en clair sur sombre fatigue) ; photos de jour posées en pleine page ; métier chaleureux. Le cobalt en petit texte sur le fond ne passe pas AA : voir les contrastes.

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

Polices : Red Hat Display pour les titres, Red Hat Text pour le texte, Red Hat Mono pour les données et les légendes. Elles arrivent par la ligne `@import` en tête du fichier. `tokens.json` reprend les mêmes valeurs à plat, pour Figma (plugin de variables) ou pour `theme.extend` de Tailwind.

Dans la banque, toute démo s'habille avec ce thème en ajoutant `?theme=specimen-noir` à son adresse.

## Réglages

Toutes les variables du contrat sont définies sur `:root`. Modifiez la valeur dans `tokens.css`, les pièces suivent.

| Variable | Valeur | Rôle |
|---|---|---|
| **Couleurs** | | |
| `--c-fond` | `#0b0c0e` | fond de page |
| `--c-surface` | `#14161a` | carte, panneau, champ |
| `--c-surface-2` | `#1e2127` | relief, survol |
| `--c-texte` | `#ece6d8` | texte principal |
| `--c-texte-doux` | `#a49e91` | texte secondaire, légendes |
| `--c-trait` | `#2b2f37` | bordures, séparateurs |
| `--c-accent` | `#2e5fd6` | l'unique accent |
| `--c-accent-texte` | `#f6f1e6` | texte posé sur l'accent |
| `--c-accent-doux` | `#141f3f` | fond de badge, surlignage |
| `--c-focus` | `#9db8ff` | anneau de focus |
| **Typographie** | | |
| `--f-titre` | `"Red Hat Display", system-ui, sans-serif` | titres |
| `--f-texte` | `"Red Hat Text", system-ui, sans-serif` | texte courant |
| `--f-mono` | `"Red Hat Mono", ui-monospace, monospace` | données, légendes, code |
| `--t-xs` | `0.75rem` | corps xs |
| `--t-s` | `0.875rem` | corps s |
| `--t-m` | `1rem` | corps m |
| `--t-l` | `clamp(1.125rem, 1rem + 0.4vw, 1.3rem)` | corps l |
| `--t-xl` | `clamp(1.4rem, 1.2rem + 0.9vw, 1.9rem)` | corps xl |
| `--t-2xl` | `clamp(1.9rem, 1.5rem + 1.8vw, 3rem)` | corps 2xl |
| `--t-3xl` | `clamp(2.6rem, 1.9rem + 3.2vw, 4.6rem)` | corps 3xl |
| `--t-hero` | `clamp(3.2rem, 2rem + 6vw, 8rem)` | corps hero |
| `--lh-serre` | `1.04` | interlignage des titres |
| `--lh-texte` | `1.55` | interlignage du texte |
| `--ls-titre` | `-0.025em` | approche des titres |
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
| `--r-m` | `3px` | rayon des boutons et champs |
| `--r-l` | `8px` | rayon des cartes |
| `--ombre-s` | `0 1px 2px rgb(0 0 0 / 0.5)` | ombre d'un champ |
| `--ombre-m` | `0 18px 44px -18px rgb(0 0 0 / 0.75)` | ombre d'une carte posée |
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
| `--c-texte` sur `--c-fond` | 15,73:1 | AAA |
| `--c-texte-doux` sur `--c-fond` | 7,34:1 | AAA |
| `--c-texte-doux` sur `--c-surface` | 6,79:1 | AA |
| `--c-texte-doux` sur `--c-surface-2` | 6,05:1 | AA |
| `--c-accent-texte` sur `--c-accent` | 5,01:1 | AA |
| `--c-texte` sur `--c-accent-doux` | 13,01:1 | AAA |
| `--c-accent` en texte sur `--c-fond` | 3,47:1 | grands textes seulement |
| `--c-accent` en texte sur `--c-surface` | 3,21:1 | grands textes seulement |
| `--c-focus` sur `--c-fond` | 10,00:1 | conforme (3:1 requis pour un élément graphique) |

Le cobalt est une couleur d'aplat et de trait : en texte sur le fond, il ne convient qu'aux grands corps (3:1). Pour un petit texte coloré (lien, valeur en mono), prenez `--c-focus`, le même bleu éclairci, qui passe AAA.

`--c-trait` n'est pas une couleur de texte : c'est un filet décoratif, à doubler d'un autre indice (fond, étiquette) quand une bordure porte seule une information, par exemple le contour d'un champ.

## Variantes

- Thème sombre d'origine : pas de variante claire. Pour une section claire dans la page, posez-y localement les couleurs d'un thème clair de la banque plutôt que d'inverser celles-ci.
- **Changer l'accent** : remplacez `--c-accent`, `--c-accent-texte` et `--c-accent-doux` ensemble, puis rouvrez `demo.html` : le nuancier recalcule les rapports de contraste.
- **Graisse des titres** : le contrat n'a pas de variable de graisse ; la planche compose les titres en 500. Red Hat Display va de 300 à 900 ; 700 et plus pour un titre très court.

## Accessibilité et mouvement réduit

Texte principal, texte doux et texte sur accent passent tous AA (4,5:1) sur leurs fonds, voir le tableau. Courbes franches et durées de référence du contrat. Le ressort dépasse de 6 %. Le thème ne déclenche aucune animation par lui-même : chaque pièce qui lit `--ease-*` et `--d-*` gère son propre repli `prefers-reduced-motion`. Dans la planche, avec « réduire les animations » activé, les pastilles changent de place sans transition et une note le signale.

`--ease-ressort` est une fonction `linear()` (Chrome 113, Firefox 112, Safari 17.2). Un navigateur plus ancien ignore la déclaration qui l'utilise : prévoyez une ligne de repli avant, par exemple `transition-timing-function: var(--ease-sortie);` puis la ligne avec le ressort.

## Performance

Le fichier ne contient que des déclarations de variables. Le seul coût réel est celui des polices : `@import` bloque le rendu le temps d'aller chercher la feuille Google Fonts. En production, remplacez-le par deux `<link rel="preconnect">` et un `<link rel="stylesheet">` dans le `<head>`, ou hébergez les fichiers vous-même (obligatoire si le client ne veut aucun appel à Google, question de RGPD), et ne gardez que les graisses réellement utilisées.

## Avec React / Next.js

Importez le fichier une fois, dans le layout racine, après avoir supprimé sa ligne `@import` : `next/font` héberge les polices et évite l'appel à Google.

```jsx
// app/layout.jsx
import { Red_Hat_Display, Red_Hat_Text } from "next/font/google";
import "./tokens.css";

const a = Red_Hat_Display({ subsets: ["latin"], variable: "--police-titre" });
const b = Red_Hat_Text({ subsets: ["latin"], variable: "--police-texte" });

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
