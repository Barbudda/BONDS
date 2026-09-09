# DESIGN.md de référence — index

> Ce fichier est écrit par BONDS. Il n'est pas un asset : `build-manifest` doit l'ignorer, `equip` ne le copie pas.

## C'est quoi un DESIGN.md ?

Un `DESIGN.md` est un document texte (concept introduit par Google Stitch) qui décrit un système de
design pour qu'un agent IA génère une interface cohérente : palette et tokens de couleur, échelle
typographique et polices, rayons, ombres, espacements, vocabulaire des composants (boutons, cartes,
navigation), règles de composition et anti-patterns. Pas d'export Figma, pas de JSON : du Markdown,
que le modèle lit directement.

Les fichiers de ce dossier sont des **analyses de sites réels** (marques connues du web premium et du
SaaS) extraites par le dépôt `VoltAgent/awesome-design-md`. Ils servent de **graine de direction
artistique** dans le pipeline design de BONDS (ADR 0001, « Pipeline design ») : on part d'un DESIGN.md
proche du ton voulu, `taste-skill` et `creative-direction` s'en écartent pour trouver une identité
propre, puis `impeccable` exécute et vérifie. Un DESIGN.md n'est jamais copié tel quel dans un projet
client : c'est une référence de goût, pas un thème à cloner.

Deux formats cohabitent, tous deux lisibles par l'agent :

- **avec frontmatter YAML** (`version`, `name`, `description`, `colors`, `typography`, `rounded`,
  `spacing`…) suivi de sections Markdown — la majorité des fichiers ;
- **prose seule** (« Design System Inspired by … », sections numérotées) — `spotify.md`, `lovable.md`.

## Comment `equip` s'en sert

Quand le loadout a `"design_md": true` (`vitrine-premium`, `saas-webapp`), `/bonds equip` propose une
ou plusieurs références de ce dossier puis copie les fichiers retenus dans
`<projet>/.claude/design-md/<slug>.md`. Chaque copie est enregistrée dans `bonds-lock.json` sous l'id
`design-md:<slug>` avec son hash, comme n'importe quel asset. Rien n'est copié sans validation.

Dans le projet, le `CLAUDE.md` généré pointe vers `.claude/design-md/` et demande à la session de lire
la référence choisie avant toute décision visuelle.

Chaque `<slug>.md` a son sidecar `<slug>.meta.json` (source upstream, licence, `resume_fr`, catégories).

## Références incluses dans `core/` (16)

| Slug BONDS | Dossier upstream | Look en une phrase |
|---|---|---|
| `airbnb` | `airbnb` | Marketplace chaleureux, blanc + Rausch #ff385c, Cereal, pilules, photographie |
| `apple` | `apple` | Galerie photo-first, tuiles clair/sombre, SF Pro Display, un seul bleu d'action |
| `cursor` | `cursor` | Canvas crème éditorial, encre chaude, Cursor Orange, pastels de timeline |
| `figma` | `figma` | Monochrome éditorial coupé par de grands blocs pastel façon post-it |
| `framer` | `framer` | Noir pur traité comme un artboard, GT Walsheim serré, panneaux dégradés vifs |
| `linear` | `linear.app` | Quasi noir #010102, accent lavande #5e6ad2, cartes anthracite hairline |
| `lovable` | `lovable` | Parchemin crème #f7f4ed, Camera Plain humaniste, gris par opacité |
| `notion` | `notion` | Bande hero navy à pastilles, CTA pilule violet, cartes pastel, Notion-Sans |
| `posthog` | `posthog` | Crème chaud à hérissons dessinés, encre olive, IBM Plex Sans, blog d'ingénierie amical |
| `resend` | `resend` | Noir quasi pur, serif Domaine Display surdimensionnée, hairlines translucides |
| `shopify` | `shopify` | Deux pistes : narratif quasi noir cinématique / transactionnel crème-menthe |
| `spotify` | `spotify` | Lecteur immersif #121212, pochettes comme seule couleur, géométrie pilule |
| `stripe` | `stripe` | Navy + indigo électrique, mesh dégradé en haut de page, Söhne fin, tabulaires |
| `superhuman` | `superhuman` | Hero indigo sombre à portrait, corps blanc calme, bande CTA teal |
| `vercel` | `vercel` | Noir et encre sur blanc, mesh multicolore au hero, géométrique + monospace |
| `warp` | `warp` | Anthracite chaud, Inter + italiques Instrument Serif, maquettes de terminal, CTA sobres |

Absents de l'upstream à la date d'import (demandés dans le plan) : `arc`, `github`.
Écartés bien que présents upstream : `raycast` et `supabase`, dont le frontmatter YAML est invalide
(valeur non citée contenant `: `) et fait échouer `build-manifest` ; on ne réécrit pas un fichier importé.
À reprendre si l'upstream corrige (`warp` et `posthog` les remplacent).

## Aller chercher d'autres références

`/bonds veille` ou `/bonds equip` peuvent proposer n'importe quel slug ci-dessous. Récupération sans
clé, fichier brut :

```
https://raw.githubusercontent.com/VoltAgent/awesome-design-md/main/design-md/<slug>/DESIGN.md
```

Copier dans `core/design-md/<slug>.md`, écrire le sidecar `<slug>.meta.json` (voir un existant),
puis `npm run manifest`. Les slugs upstream contiennent parfois un point (`linear.app`, `mistral.ai`,
`opencode.ai`, `together.ai`, `x.ai`) : dans BONDS on garde la partie avant le point.

### Slugs disponibles dans `VoltAgent/awesome-design-md` (74, dossier `design-md/`)

```
airbnb
airtable
apple
binance
bmw
bmw-m
bugatti
cal
claude
clay
clickhouse
cohere
coinbase
composio
cursor
dell-1996
elevenlabs
expo
ferrari
figma
framer
hashicorp
hp
ibm
intercom
kraken
lamborghini
linear.app
lovable
mastercard
meta
minimax
mintlify
miro
mistral.ai
mongodb
nike
nintendo-2001
notion
nvidia
ollama
opencode.ai
pinterest
playstation
posthog
raycast
renault
replicate
resend
revolut
runwayml
sanity
sentry
shopify
slack
spacex
spotify
starbucks
stripe
supabase
superhuman
tesla
theverge
together.ai
uber
vercel
vodafone
voltagent
warp
webflow
wired
wise
x.ai
zapier
```

Familles selon le README upstream : IA & LLM (claude, cohere, elevenlabs, minimax, mistral.ai, ollama,
opencode.ai, replicate, runwayml, together.ai, voltagent, x.ai) ; outils développeur & IDE (cursor, expo,
lovable, raycast, superhuman, vercel, warp) ; backend & DevOps (clickhouse, composio, hashicorp, mongodb,
posthog, sanity, sentry, supabase) ; productivité & SaaS (cal, intercom, linear.app, mintlify, notion,
resend, zapier) ; design & créa (airtable, clay, figma, framer, miro, webflow) ; fintech & crypto
(binance, coinbase, kraken, mastercard, revolut, stripe, wise) ; e-commerce (airbnb, meta, nike, shopify,
starbucks) ; médias & grand public (apple, hp, ibm, nvidia, pinterest, playstation, spacex, spotify,
theverge, uber, vodafone, wired) ; automobile (bmw, bmw-m, bugatti, ferrari, lamborghini, renault, tesla) ;
web rétro (dell-1996, nintendo-2001).

## Skills de design prêts à l'emploi (`bergside/awesome-design-skills`)

Ce second dépôt ne fournit pas des analyses de marques mais des **skills de style** : un dossier par
style avec `SKILL.md` (instructions pour l'agent : mission, fondations typographiques et couleurs,
règles Do/Don't, accessibilité WCAG 2.2 AA, gates qualité) et `DESIGN.md` (tokens et rationale pour
humains). Les fichiers sont générés par `typeui.sh`, autonomes (Markdown seul, aucun script), assez
génériques : utiles comme garde-fous de cohérence, pas comme direction artistique complète.

Cinq styles pertinents pour le web premium et le SaaS sont dans `core/skills/design-skill-<slug>/`
(dossier copié tel quel, frontmatter `name: <slug>` conservé) :

| Skill BONDS | Style | Pour |
|---|---|---|
| `design-skill-premium` | Premium (inspiration Apple, Inter) | vitrine premium, SaaS |
| `design-skill-editorial` | Éditorial magazine (Gelasio, baseline 8pt) | vitrine premium |
| `design-skill-refined` | Minimal raffiné (Playfair Display) | vitrine premium |
| `design-skill-sleek` | Minimaliste moderne (Inter, interactions subtiles) | vitrine premium, SaaS |
| `design-skill-enterprise` | Dark cloud-platform (IBM Plex, panneaux vitrés) | SaaS |

Récupération d'un autre style, sans clé :

```
https://raw.githubusercontent.com/bergside/awesome-design-skills/main/skills/<slug>/SKILL.md
https://raw.githubusercontent.com/bergside/awesome-design-skills/main/skills/<slug>/DESIGN.md
```

(ou, en dehors de BONDS, `npx typeui.sh pull <slug>`). Copier le dossier dans
`core/skills/design-skill-<slug>/` avec un `bonds.meta.json`, puis `npm run manifest`.

### Slugs disponibles dans `bergside/awesome-design-skills` (67, dossier `skills/`, index `skills/index.json`)

```
agentic
ant
artistic
basic
bento
bold
brutalism
cafe
claude
claymorphism
clean
codex
colorful
contemporary
corporate
cosmic
creative
dithered
doodle
dramatic
editorial
enterprise
expressive
fantasy
fiction
flat
friendly
futuristic
geometric
glassmorphism
gradient
immersive
impeccable
levels
lingo
material
matrix
minimal
modern
mono
neobrutalism
neon
neumorphism
pacman
paper
perspective
power
premium
professional
pulse
refined
retro
riso
roku
sega
shadcn
sketch
skeumorphism
sleek
spacious
square
stitch
storytelling
terracotta
tetris
vibrant
vintage
```

## Sources, licences, versions importées

| Dépôt | URL | Licence | Commit importé (2026-09-08) |
|---|---|---|---|
| VoltAgent/awesome-design-md | https://github.com/VoltAgent/awesome-design-md | MIT (les tokens reflètent des CSS publics ; l'identité visuelle reste la propriété de chaque marque) | `8147538` |
| bergside/awesome-design-skills | https://github.com/bergside/awesome-design-skills | MIT | `f631a09` |

Site compagnon upstream avec aperçus et mode sombre : https://getdesign.md/<slug>/design-md (awesome-design-md)
et https://typeui.sh/design-skills/<slug> (awesome-design-skills).
