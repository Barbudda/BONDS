## Pôle CTO & Commerce

> Installé par BONDS le {{DATE}} (`equip --pole=cto-commerce`). Bloc régénéré par `/bonds update` :
> écrire les règles propres au projet hors des balises `bonds:pole:cto-commerce`.

**Point d'entrée : `/pole-cto-commerce`.** Le chef tourne dans la session principale, lance les
études (un fichier plafonné chacune), condense tout en `docs/commerce/MESSAGE.md`, écrit lui-même les
textes, les fait relire par `commerce-relecteur`, vérifie à l'écran et commite.

- **Avant d'écrire un texte public, lire `docs/commerce/MESSAGE.md` et rien d'autre** : il remplace
  la relecture des études. Méthode : skill `ecrire-pour-le-client`.
- On dit ce que le client gagne, jamais comment l'outil est fait. Chaque chiffre a sa source en un clic.
- La description du produit est la même partout : page, FAQ, description du site, `llms.txt`, pages
  légales, onboarding.
- Pas de faux témoignage, pas d'urgence fabriquée, pas de promesse hors des lignes rouges du projet.

### Sous-agents
{{AGENTS_LIST}}

### Skills du pôle
{{SKILLS_LIST}}

### MCP du pôle
{{MCP_LIST}}
