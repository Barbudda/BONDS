# Thème Marée

## Ce que ça fait

Thème clair aux couleurs de l'Atlantique : écume en fond, bleu-encre profond pour le texte, sable en surlignage et un seul accent jaune ciré. Bricolage Grotesque donne des titres larges et un peu irréguliers, Figtree porte le texte. Les courbes, les durées, les rayons et les ombres sont réglés pour aller avec.

## Quand s'en servir / quand l'éviter

- Oui : école de surf, atelier de shape, location de planches, club nautique léger, gîte de bord de mer.
- Non : site où l'accent doit servir de couleur de lien dans le texte (le jaune n'y est pas lisible), marque de luxe, contenu très long à lire d'une traite.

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
  font-weight: 700;
  line-height: var(--lh-serre);
  letter-spacing: var(--ls-titre);
}
:focus-visible { outline: 2px solid var(--c-focus); outline-offset: 3px; }
```

Polices : Bricolage Grotesque pour les titres, Figtree pour le texte, DM Mono pour les légendes et le code. Elles arrivent par la ligne `@import` en tête du fichier. `tokens.json` reprend les mêmes valeurs à plat, pour Figma (plugin de variables) ou pour `theme.extend` de Tailwind.

## Réglages

Toutes les variables du contrat sont définies sur `:root`. Modifiez la valeur dans `tokens.css`, les pièces suivent.

| Variable | Valeur | Rôle |
|---|---|---|
| **Couleurs** | | |
| `--c-fond` | `#edf1ed` | fond de page |
| `--c-surface` | `#e0e7e3` | carte, panneau, champ |
| `--c-surface-2` | `#d2dcd8` | relief, survol |
| `--c-texte` | `#0f2a3d` | texte principal |
| `--c-texte-doux` | `#45596a` | texte secondaire, légendes |
| `--c-trait` | `#c2cecb` | bordures, séparateurs |
| `--c-accent` | `#e0a112` | l'unique accent |
| `--c-accent-texte` | `#12222e` | texte posé sur l'accent |
| `--c-accent-doux` | `#f3e3b5` | badge, surlignage |
| `--c-focus` | `#1a6fa3` | anneau de focus |
| **Typographie** | | |
| `--f-titre` | `"Bricolage Grotesque", "Trebuchet MS", sans-serif` | titres |
| `--f-texte` | `"Figtree", system-ui, sans-serif` | texte courant |
| `--f-mono` | `"DM Mono", ui-monospace, monospace` | légendes, code |
| `--t-xs` | `0.75rem` | mentions |
| `--t-s` | `0.875rem` | légendes, boutons |
| `--t-m` | `1.0625rem` | texte courant |
| `--t-l` | `clamp(1.2rem, 1.05rem + 0.5vw, 1.4rem)` | chapô |
| `--t-xl` | `clamp(1.5rem, 1.25rem + 1vw, 2.1rem)` | intertitre |
| `--t-2xl` | `clamp(2rem, 1.5rem + 2.2vw, 3.4rem)` | titre de section |
| `--t-3xl` | `clamp(2.8rem, 1.9rem + 4vw, 5.4rem)` | grand titre |
| `--t-hero` | `clamp(3.4rem, 1.8rem + 7.5vw, 9.5rem)` | titre d'accueil |
| `--lh-serre` | `0.98` | interlignage des titres |
| `--lh-texte` | `1.55` | interlignage du texte |
| `--ls-titre` | `-0.03em` | approche des titres |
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
| `--ombre-s` | `0 1px 2px rgb(15 42 61 / 0.1)` | ombre d'un champ |
| `--ombre-m` | `0 10px 28px -12px rgb(15 42 61 / 0.24)` | ombre d'une carte posée |
| `--largeur-max` | `1280px` | largeur du contenu |
| `--gouttiere` | `clamp(18px, 4.5vw, 56px)` | marge latérale |
| **Mouvement** | | |
| `--ease-sortie` | `cubic-bezier(0.22, 1, 0.36, 1)` | entrées |
| `--ease-entree` | `cubic-bezier(0.64, 0, 0.78, 0)` | sorties |
| `--ease-entree-sortie` | `cubic-bezier(0.76, 0, 0.24, 1)` | déplacements |
| `--ease-ressort` | `linear(0, 0.008 1.2%, 0.032 2.3%, …)` | rebond léger |
| `--d-rapide` | `180ms` | survol, focus |
| `--d-moyen` | `320ms` | menus, onglets |
| `--d-lent` | `600ms` | panneaux, entrées |
| `--d-tres-lent` | `1000ms` | entrées de section |

### Contrastes calculés

Rapports WCAG 2 calculés sur les valeurs ci-dessus (la planche `demo.html` les recalcule en direct).

| Paire | Rapport | Verdict |
|---|---|---|
| `--c-texte` sur `--c-fond` | 12,97:1 | AAA |
| `--c-texte-doux` sur `--c-fond` | 6,37:1 | AA |
| `--c-texte-doux` sur `--c-surface` | 5,78:1 | AA |
| `--c-texte-doux` sur `--c-surface-2` | 5,18:1 | AA |
| `--c-accent-texte` sur `--c-accent` | 7,17:1 | AAA |
| `--c-texte` sur `--c-accent-doux` | 11,60:1 | AAA |
| `--c-accent` en texte sur `--c-fond` | 1,98:1 | aplat seulement, pas en texte |
| `--c-focus` sur `--c-fond` | 4,79:1 | conforme (3:1 requis pour un élément graphique) |

Le jaune ciré ne donne que 1,98:1 sur le fond clair. Il se pose en aplat (bouton, pastille, filet épais, soulignement) avec `--c-accent-texte` dessus, jamais en couleur de texte. Pour un lien, gardez `--c-texte` et soulignez en jaune.

`--c-trait` n'est pas une couleur de texte : c'est un filet décoratif, à doubler d'un autre indice (fond, étiquette) quand une bordure porte seule une information, par exemple le contour d'un champ.

## Variantes

- **Variante sombre** : `data-theme="sombre"` sur `<html>` bascule toute la page, sur une `<section>` seulement ce bloc (donnez-lui alors `background: var(--c-fond); color: var(--c-texte);`). Seules les couleurs et les ombres changent. Contrastes de la variante :

| Paire | Rapport | Verdict |
|---|---|---|
| `--c-texte` sur `--c-fond` | 13,53:1 | AAA |
| `--c-texte-doux` sur `--c-fond` | 7,24:1 | AAA |
| `--c-texte-doux` sur `--c-surface` | 6,40:1 | AA |
| `--c-texte-doux` sur `--c-surface-2` | 5,43:1 | AA |
| `--c-accent-texte` sur `--c-accent` | 8,06:1 | AAA |
| `--c-texte` sur `--c-accent-doux` | 10,24:1 | AAA |
| `--c-accent` en texte sur `--c-fond` | 8,06:1 | AA, utilisable en texte |
| `--c-focus` sur `--c-fond` | 8,16:1 | conforme (3:1 requis pour un élément graphique) |

- **Changer l'accent** : remplacez `--c-accent`, `--c-accent-texte` et `--c-accent-doux` ensemble, puis rouvrez `demo.html` : le nuancier recalcule les rapports de contraste.
- **Graisse des titres** : le contrat n'a pas de variable de graisse. La planche compose les titres en 700, c'est la valeur conseillée pour Bricolage Grotesque.

## Accessibilité et mouvement réduit

Texte principal, texte doux et texte sur accent passent tous AA (4,5:1) sur leurs fonds, voir le tableau. Mouvement ample : sortie de type quint, durées un peu plus longues (180, 320, 600, 1000 ms), ressort qui dépasse de 12,6 %, le plus vif de la banque. Le thème ne déclenche aucune animation par lui-même : chaque pièce qui lit `--ease-*` et `--d-*` gère son propre repli `prefers-reduced-motion`. Dans la planche, avec « réduire les animations » activé, les pastilles changent de place sans transition et une note le signale.

`--ease-ressort` est une fonction `linear()` (Chrome 113, Firefox 112, Safari 17.2). Un navigateur plus ancien ignore la déclaration qui l'utilise : prévoyez une ligne de repli avant, par exemple `transition-timing-function: var(--ease-sortie);` puis la ligne avec le ressort.

## Performance

Le fichier pèse 2,7 ko et ne contient que des déclarations de variables. Le seul coût réel est celui des polices : `@import` bloque le rendu le temps d'aller chercher la feuille Google Fonts. En production, remplacez-le par deux `<link rel="preconnect">` et un `<link rel="stylesheet">` dans le `<head>`, ou hébergez les fichiers vous-même (obligatoire si le client ne veut aucun appel à Google, question de RGPD), et ne gardez que les graisses réellement utilisées.

## Avec React / Next.js

Importez le fichier une fois, dans le layout racine, après avoir supprimé sa ligne `@import` : `next/font` héberge les polices et évite l'appel à Google.

```jsx
// app/layout.jsx
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import "./tokens.css";

const a = Bricolage_Grotesque({ subsets: ["latin"], variable: "--police-titre" });
const b = Figtree({ subsets: ["latin"], variable: "--police-texte" });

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
  --f-titre: var(--police-titre), "Trebuchet MS", sans-serif;
  --f-texte: var(--police-texte), system-ui, sans-serif;
}
```

Avec Tailwind, `tokens.json` se lit dans la configuration : `const t = require("./tokens.json").tokens;` puis `colors: { fond: t["c-fond"], texte: t["c-texte"], accent: t["c-accent"] }`.
