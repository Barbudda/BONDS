# Accordéon

## Ce que ça fait

Une FAQ en volets construite sur `<details>` et `<summary>`, dont la hauteur s'ouvre et se referme
en douceur, avec une icône plus qui devient moins. L'animation est en CSS pur dans les navigateurs
récents ; un petit script prend le relais dans les autres.

## Quand s'en servir / quand l'éviter

- Oui : FAQ, conditions de location, fiche technique par rubriques, détails d'une prestation.
- Non : pour cacher un contenu que tout le monde doit lire (tarifs, horaires), pour une navigation
  (préférer un menu), avec un seul volet (un simple paragraphe suffit).

## Intégration

```html
<link rel="stylesheet" href="accordeon.css">
<script src="accordeon.js" defer></script>

<div class="bq-accordeon" data-bq-accordeon="unique">
  <details open>
    <summary>
      Combien de temps faut-il pour une planche sur mesure ?
      <svg class="bq-accordeon__icone" viewBox="0 0 20 20" aria-hidden="true" fill="none"
           stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
        <path d="M3 10h14"/><path class="bq-accordeon__icone-v" d="M10 3v14"/>
      </svg>
    </summary>
    <div class="bq-accordeon__contenu"><p>Comptez trois à cinq semaines…</p></div>
  </details>
  <details>…</details>
</div>
```

Le contenu de chaque volet doit être enveloppé dans `.bq-accordeon__contenu`. Sans le script,
l'accordéon fonctionne déjà (animé dans les navigateurs récents, instantané ailleurs).

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-accordeon` | volets indépendants | `unique` : ouvrir un volet ferme les autres |
| `--bq-accordeon-duree` | `380ms` | durée de l'ouverture et de la fermeture |
| `--bq-accordeon-marge` | `var(--e-5)` = 24px | marge verticale du titre et bas du contenu |
| `--bq-accordeon-icone` | `20px` | taille de l'icône |
| `--bq-accordeon-couleur-icone` | `var(--c-accent)` | couleur de l'icône |
| `--bq-accordeon-mesure` | `62ch` | largeur maximale du texte de réponse |
| `BQ.accordeon.init(el, { unique, duree })` | `false`, durée CSS | mêmes réglages en options (`duree` en ms) |

## Variantes

- Un seul volet ouvert : `data-bq-accordeon="unique"`. Sans le script, obtenir la même chose en
  donnant le même attribut `name="faq"` à chaque `<details>`.
- Volet ouvert au chargement : attribut `open` sur le `<details>`.
- Compact : `style="--bq-accordeon-marge: 14px; --bq-accordeon-icone: 16px"`.

## Accessibilité et mouvement réduit

`<details>/<summary>` apporte nativement le rôle, l'état ouvert ou fermé, Entrée et Espace, et la
recherche dans la page qui ouvre le bon volet. L'icône est décorative (`aria-hidden`). Le focus du
titre est visible. Avec `prefers-reduced-motion: reduce`, les volets s'ouvrent et se ferment
instantanément, icône comprise. Sans JS, rien n'est perdu.

## Performance

Animer une hauteur déclenche un recalcul de mise en page à chaque image : c'est inévitable pour un
accordéon, et sans conséquence sur une FAQ. Ne pas y mettre de contenu lourd (carte, vidéo en
lecture automatique). Le script n'écoute qu'un `click` délégué par accordéon ; dans les navigateurs
qui gèrent `interpolate-size`, il n'anime rien lui-même.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Accordeon({ questions }) {
  const ref = useRef(null);
  useEffect(() => {
    const a = window.BQ.accordeon.init(ref.current);
    return () => a.destroy();
  }, []);
  return (
    <div ref={ref} className="bq-accordeon" data-bq-accordeon="unique">
      {questions.map((q) => (
        <details key={q.titre}>
          <summary>{q.titre}{/* icône SVG */}</summary>
          <div className="bq-accordeon__contenu">{q.reponse}</div>
        </details>
      ))}
    </div>
  );
}
```

Laisser le navigateur gérer l'attribut `open` (ne pas le lier à un état React), sinon React et le
script se le disputent.
