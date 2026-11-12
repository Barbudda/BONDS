# Thème Atelier

## Ce que ça fait

Thème complet qui définit toutes les variables du contrat : papier chaud en fond, encre brune pour le texte, un seul accent terre cuite, Fraunces pour les titres et Instrument Sans pour le texte. C'est le thème par défaut de la banque : ses valeurs sont exactement celles du `:root` de `socle/demo.css`, si bien qu'une démo sans thème s'affiche déjà en « atelier ». Les courbes, les durées, les rayons et les ombres sont réglés pour aller avec.

## Quand s'en servir / quand l'éviter

- Oui : artisan, atelier, céramiste, ébéniste, libraire, portfolio chaleureux, tout site où le texte et la matière comptent.
- Non : marque technique ou froide, site très photographique dont les images tirent vers le bleu (le fond crème les jaunit à côté), interface dense de type tableau de bord.

Les valeurs de ce thème sont dupliquées dans `socle/demo.css`. Si vous modifiez l'un, reportez la modification dans l'autre, sinon les démos sans thème et ce fichier ne diront plus la même chose.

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

Polices : Fraunces pour les titres, Instrument Sans pour le texte, JetBrains Mono pour les légendes et le code. Elles arrivent par la ligne `@import` en tête du fichier. `tokens.json` reprend les mêmes valeurs à plat, pour Figma (plugin de variables) ou pour `theme.extend` de Tailwind.

## Réglages

Toutes les variables du contrat sont définies sur `:root`. Modifiez la valeur dans `tokens.css`, les pièces suivent.

| Variable | Valeur | Rôle |
|---|---|---|
| **Couleurs** | | |
| `--c-fond` | `#f3efe6` | fond de page |
| `--c-surface` | `#ebe5d8` | carte, panneau, champ |
| `--c-surface-2` | `#e2dac9` | relief, survol |
| `--c-texte` | `#1f1b16` | texte principal |
| `--c-texte-doux` | `#5c5348` | texte secondaire, légendes |
| `--c-trait` | `#d3cab8` | bordures, séparateurs |
| `--c-accent` | `#b5532c` | l'unique accent |
| `--c-accent-texte` | `#fbf7f0` | texte posé sur l'accent |
| `--c-accent-doux` | `#efd9cc` | badge, surlignage |
| `--c-focus` | `#1f5f8b` | anneau de focus |
| **Typographie** | | |
| `--f-titre` | `"Fraunces", Georgia, serif` | titres |
| `--f-texte` | `"Instrument Sans", system-ui, sans-serif` | texte courant |
| `--f-mono` | `"JetBrains Mono", ui-monospace, monospace` | légendes, code |
| `--t-xs` | `0.75rem` | mentions |
| `--t-s` | `0.875rem` | légendes, boutons |
| `--t-m` | `1rem` | texte courant |
| `--t-l` | `clamp(1.125rem, 1rem + 0.4vw, 1.3rem)` | chapô |
| `--t-xl` | `clamp(1.4rem, 1.2rem + 0.9vw, 1.9rem)` | intertitre |
| `--t-2xl` | `clamp(1.9rem, 1.5rem + 1.8vw, 3rem)` | titre de section |
| `--t-3xl` | `clamp(2.6rem, 1.9rem + 3.2vw, 4.6rem)` | grand titre |
| `--t-hero` | `clamp(3.2rem, 2rem + 6vw, 8rem)` | titre d'accueil |
| `--lh-serre` | `1.05` | interlignage des titres |
| `--lh-texte` | `1.55` | interlignage du texte |
| `--ls-titre` | `-0.02em` | approche des titres |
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
| `--r-s` | `3px` | rayon des badges |
| `--r-m` | `6px` | rayon des boutons et champs |
| `--r-l` | `14px` | rayon des cartes |
| `--ombre-s` | `0 1px 2px rgb(31 27 22 / 0.08)` | ombre d'un champ |
| `--ombre-m` | `0 6px 24px -8px rgb(31 27 22 / 0.18)` | ombre d'une carte posée |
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
| `--c-texte` sur `--c-fond` | 14,92:1 | AAA |
| `--c-texte-doux` sur `--c-fond` | 6,57:1 | AA |
| `--c-texte-doux` sur `--c-surface` | 6,01:1 | AA |
| `--c-texte-doux` sur `--c-surface-2` | 5,42:1 | AA |
| `--c-accent-texte` sur `--c-accent` | 4,64:1 | AA |
| `--c-texte` sur `--c-accent-doux` | 12,61:1 | AAA |
| `--c-accent` en texte sur `--c-fond` | 4,32:1 | grands textes seulement |
| `--c-focus` sur `--c-fond` | 5,96:1 | conforme (3:1 requis pour un élément graphique) |

La terre cuite donne 4,32:1 en couleur de texte sur le fond : suffisant pour un titre ou un gros lien, pas pour du texte courant. En aplat avec `--c-accent-texte` dessus, elle passe AA.

`--c-trait` n'est pas une couleur de texte : c'est un filet décoratif, à doubler d'un autre indice (fond, étiquette) quand une bordure porte seule une information, par exemple le contour d'un champ.

## Variantes

- Pas de variante sombre fournie. Pour une section sombre, inversez localement : `--c-fond: #1f1b16`, `--c-texte: #f3efe6`, puis recalculez le contraste de `--c-texte-doux` (la planche le fait pour vous si vous modifiez `tokens.css`).
- **Changer l'accent** : remplacez `--c-accent`, `--c-accent-texte` et `--c-accent-doux` ensemble, puis rouvrez `demo.html` : le nuancier recalcule les rapports de contraste.
- **Graisse des titres** : le contrat n'a pas de variable de graisse. La planche compose les titres en 400, c'est la valeur conseillée pour Fraunces.

## Accessibilité et mouvement réduit

Texte principal, texte doux et texte sur accent passent tous AA (4,5:1) sur leurs fonds, voir le tableau. Courbes franches et durées de référence du contrat (160, 280, 520, 900 ms). Le ressort dépasse de 6 %. Le thème ne déclenche aucune animation par lui-même : chaque pièce qui lit `--ease-*` et `--d-*` gère son propre repli `prefers-reduced-motion`. Dans la planche, avec « réduire les animations » activé, les pastilles changent de place sans transition et une note le signale.

`--ease-ressort` est une fonction `linear()` (Chrome 113, Firefox 112, Safari 17.2). Un navigateur plus ancien ignore la déclaration qui l'utilise : prévoyez une ligne de repli avant, par exemple `transition-timing-function: var(--ease-sortie);` puis la ligne avec le ressort.

## Performance

Le fichier pèse 1,9 ko et ne contient que des déclarations de variables. Le seul coût réel est celui des polices : `@import` bloque le rendu le temps d'aller chercher la feuille Google Fonts. En production, remplacez-le par deux `<link rel="preconnect">` et un `<link rel="stylesheet">` dans le `<head>`, ou hébergez les fichiers vous-même (obligatoire si le client ne veut aucun appel à Google, question de RGPD), et ne gardez que les graisses réellement utilisées.

## Avec React / Next.js

Importez le fichier une fois, dans le layout racine, après avoir supprimé sa ligne `@import` : `next/font` héberge les polices et évite l'appel à Google.

```jsx
// app/layout.jsx
import { Fraunces, Instrument_Sans } from "next/font/google";
import "./tokens.css";

const a = Fraunces({ subsets: ["latin"], variable: "--police-titre" });
const b = Instrument_Sans({ subsets: ["latin"], variable: "--police-texte" });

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
