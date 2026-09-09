<!-- bonds:start -->
# CLAUDE.md — {{PROJECT_NAME}}

> Équipé par BONDS le {{DATE}} — loadout `{{LOADOUT}}` (site vitrine premium).
> **Ne pas éditer entre les balises `bonds:start` / `bonds:end`** : ce bloc est régénéré par
> `/bonds update`. Écrire les règles propres au projet au-dessus ou en dessous du bloc.
> Ce qui est installé ici (source, hash, date) est tracé dans `bonds-lock.json`.

## Ambition

Viser le niveau primé (Awwwards, FWA) **tout en** tenant la barre perf et accessibilité ci-dessous.
**Jamais un rendu standard si une amélioration ambitieuse est possible** : quand deux solutions
tiennent, prends la moins attendue mais défendable, justifie-la en une phrase, exécute.

## Règles d'or (à appliquer systématiquement)

1. **Docs fraîches d'abord** : avant de coder contre une API ou une lib externe (GSAP, three,
   R3F, Lenis, motion…), consulte **context7** — la mémoire d'entraînement peut être périmée.
2. **Comprendre avant de modifier** : `git status` / `git diff` (MCP git) avant toute modification.
3. **Mémoire des décisions** : décisions importantes via **memory** ; structurantes → ADR dans
   `docs/adr/`. La direction artistique retenue est une décision structurante.
4. **Vérifier l'UI** : après un changement d'interface, capture (playwright-cli) desktop, tablette
   et mobile, et regarde-les vraiment. Jamais de « ça devrait marcher ».
5. **Raisonnement structuré** : tâche complexe → **sequential-thinking** avant d'agir.
6. **Agents pour le complexe** : `creative-director` pour la direction, `motion-designer` pour
   la chorégraphie, `threejs-engineer` pour la 3D, `visual-qa` avant de déclarer fini.
7. **Plan bref puis exécution** : grosse modif → plan court, validation, puis exécution.
8. **Tester puis documenter** : typecheck + tests, captures, puis mise à jour de la doc.
9. **Autonomie sur le réversible** : avance seul quand l'action est réversible.

## Garde-fous (demander validation avant)

- `rm -rf`, `git reset --hard`, `git clean -fd`, suppression de fichiers importants.
- `git push`, merge de PR, mise en production.
- Tout **achat, paiement, inscription, action juridique** (polices payantes, assets sous licence).
- Publication d'un **secret** : les clés vivent dans `.env` (git-ignoré), jamais ailleurs.
- Toute action **irréversible** → confirmer d'abord.

## Méthode machine

- **Petits lots séquentiels** : les rafales d'appels parallèles se télescopent sur cette machine.
- **Windows 11 + OneDrive** : pas de dépendance native, pas de symlink, chemins entre guillemets.
  Préférer le Bash tool aux commandes PowerShell.
- **`npx` uniquement** ; Python 3 en **stdlib seulement** (img2threejs), pas de `pip`.

## Convention française

- Commentaires en français, denses et utiles (le pourquoi, pas le quoi).
- Commits en français : un sujet par commit, corps qui explique la raison.
- Identifiants de code en anglais ; textes d'interface dans la langue du site.

## Pipeline design (obligatoire, dans cet ordre)

1. **Graine** : un `DESIGN.md` de référence est copié dans `.claude/design-md/` ; sinon
   `taste-skill` seul. La graine s'adapte au projet, elle ne se copie jamais telle quelle.
2. **Direction** : `taste-skill` (design-taste-frontend) + `creative-direction` → **un mot de ton**,
   une **palette non conventionnelle** (pas le bleu générique), **2 polices** complémentaires,
   une densité (aérée ou dense, pas les deux). Consigner le résultat dans `DESIGN.md`.
3. **Exécution / vérification** : `/impeccable shape` (structure) → `craft` (finition) →
   `audit` / `critique` sur chaque page. Un audit rouge se corrige, il ne se commente pas.
4. **Preuve** : `playwright-cli` captures desktop / tablette / mobile + Lighthouse via
   `chrome-devtools` (`lighthouse_audit`). Les chiffres vont dans la PR ou le message de fin.

## Règles de craft (fusion de `react-design-craft`)

- **Stance esthétique avant le code** : 2 polices Google complémentaires, 1 accent fort +
  2-3 neutres riches, un mot de ton tenu dans chaque décision.
- **Tokens** dans `@theme` (Tailwind v4) en `oklch` ; aucun hex sauvage dans les composants.
- **Construire par couches** : structure → typographie → couleur et surface → micro-détails
  (hover, transitions 150-300 ms, arrondis) → animation seulement si elle clarifie.
- Espacements sur grille : **multiples de 4 px**. Pas de valeur au hasard.
- Chaque élément interactif a un état **hover et focus visibles** ; ordre de tab logique.
- Contraste **≥ 4,5:1** (AA) sur tout texte.
- Animations : `motion/react`, **jamais `framer-motion`** ; GSAP + Lenis pour le scroll ;
  easing sur mesure, jamais `linear` brut ; stagger et ordre d'apparition pensés.
- `lucide-react` en imports nommés ; `@radix-ui/*` pour les primitives accessibles.
- **Pas de reset CSS global** (`* { margin: 0 }`) : Tailwind s'en charge.
- Pas de `style={{ }}` quand une classe suffit ; pas d'animation sur chaque élément (effet de
  foire) ; pas de dégradé rainbow ni d'ombre portée partout.
- **Pas de Lorem Ipsum** : invente un contenu réel, cohérent avec le brief.
- Pas de composant générique sans personnalité (card blanche, bouton bleu, hero centré à dégradé).
- Un seul point focal par écran ; un moment « wow » par page, pas dix.
- États vide / chargement / erreur designés, jamais un simple « Loading… ».
- Commentaires seulement quand le pourquoi n'est pas évident.
- 3D / images : GLB Draco ou meshopt, textures KTX2, images AVIF/WebP, lazy hors viewport,
  **repli mobile** (scène allégée ou image) obligatoire.

## Barre perf et accessibilité (bloquante)

| Mesure | Seuil | Outil |
|---|---|---|
| LCP | < 2,5 s | `chrome-devtools` `lighthouse_audit` |
| CLS | < 0,1 | idem |
| INP | < 200 ms | idem |
| Animations | 60 fps, pas de jank, CPU 4× sur mobile | `chrome-devtools` trace perf |
| Contraste | AA (≥ 4,5:1) | Lighthouse a11y + `/impeccable audit` |
| `prefers-reduced-motion` | repli statique respecté | émulation `chrome-devtools` / playwright |

## Pas-IA (résumé) — checklist complète : `/bonds audit`

Pas « fini » tant qu'un critère **BLOQUANT** échoue, sauf dérogation explicite d'Hugo consignée
dans `bonds-lock.json` (`derogations`). Visuel : Impeccable `/audit` propre, zéro Lorem, pas de
look par défaut, un point focal, états designés. Texte : `hermes-humanizer`, aucun tic d'IA.
Code + git : pas de commentaire signature IA, README sans emojis, commits crédibles. Perf / a11y :
la barre ci-dessus.

## Arsenal installé

### Skills (`.claude/skills/`)
{{SKILLS_LIST}}

### Agents (`.claude/agents/`)
{{AGENTS_LIST}}

### MCP (`.mcp.json`)
{{MCP_LIST}}
<!-- bonds:end -->
