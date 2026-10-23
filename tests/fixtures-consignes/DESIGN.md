# Fixture : distinguer la copie livrée d'une consigne qui cite ses interdits

Ce fichier sert au test `npm run test-audit`. Il mélange deux choses que l'audit doit séparer :
des lignes de **copie** qui emploient vraiment un tic de rédaction (elles doivent être relevées)
et des lignes de **consigne** qui nomment ces mêmes tics pour les interdire (elles doivent rester
muettes). Sans cette distinction, un projet était puni pour avoir documenté sa liste noire — c'est
arrivé au `DESIGN.md` de Premium Care le 2026-10-23.

Les deux blocs ci-dessous sont repérés par leur numéro de ligne dans `scripts/test-audit.mjs` :
ne pas insérer ni retirer de lignes avant eux sans mettre le test à jour.

<!-- COPIE : doit être relevée (lignes 13 et 15) -->
Notre atelier croit au savoir-faire d'exception et va au-delà de vos attentes.

Votre satisfaction est notre priorité : n'attendez plus, laissez-vous séduire.

<!-- CONSIGNE : doit rester muette (lignes 18 à 23) -->
Interdit : savoir-faire d'exception, au-delà de vos attentes, n'attendez plus ; sections toutes
bâties sur le même gabarit ; Lorem ipsum ; dégradé violet/rose.

- **Mots interdits** : « votre satisfaction est notre priorité », l'art de sublimer, excellence,
  passion, prestige, laissez-vous séduire, Lorem ipsum.
- Ni tiret cadratin, ni emoji dans l'interface.
