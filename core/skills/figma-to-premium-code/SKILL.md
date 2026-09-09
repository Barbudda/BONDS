---
name: figma-to-premium-code
description: Transformer une maquette Figma en code premium — composants React, Tailwind, design tokens, layout responsive, animations adaptées, structure maintenable.
---

# Skill — figma-to-premium-code

## Objectif
Convertir une maquette Figma en code propre **et** la sublimer (motion, finition) au-delà du statique.

## Cas d'usage
On a une maquette validée et on veut un front fidèle, maintenable, animé.

## Stack / MCP
Figma MCP (Framelink `figma-developer-mcp`, **token requis** — voir `docs/CREATIVE_WEB_STACK.md`) ·
Next.js · Tailwind · Framer Motion. Context7 pour les APIs.

## Entrées attendues
- Lien/fichier Figma (frame) + token Figma configuré dans `.env`.
- Niveau de fidélité (strict vs « améliore librement »).

## Sortie attendue
- **Design tokens** extraits (couleurs, type, spacing) → config Tailwind.
- Composants React/Tailwind structurés, responsive.
- Motion ajouté **en cohérence** (la maquette est statique → on chorégraphie).
- Notes sur les écarts assumés (« amélioré ici parce que… »).

## Prompt d'utilisation
> « Depuis ce frame Figma [lien], extrais les design tokens et génère les composants en
> Next.js + Tailwind, responsive. Reste fidèle au layout mais ajoute un motion premium cohérent
> (reveals, hover). Liste ce que tu as amélioré au-delà de la maquette. »

## Checklist qualité
Tokens fidèles · espacements respectés · responsive (pas juste desktop) · composants réutilisables ·
motion ajouté avec goût · pas de valeurs magiques (tout en tokens).

## Note
Sans token Figma, travailler depuis des **captures** de la maquette (Playwright/Read d'image) +
spécifications écrites. Demander le token si l'extraction fine est nécessaire.
