# Formulaire de contact

## Ce que ça fait

Formulaire de contact court dont tous les états sont dessinés : focus, erreur en ligne sous le
champ, envoi en cours, succès, échec réseau avec le message conservé. La validation se fait à la
sortie du champ et à l'envoi, sans bibliothèque, et un champ piège écarte les robots.

## Quand s'en servir / quand l'éviter

- Oui : demande de devis, prise de contact, question avant réservation.
- Non : au-delà de six champs (couper en étapes ou demander le reste par e-mail), pour une
  réservation avec créneaux, ou si personne ne lit la boîte de réception : un numéro de téléphone
  bien visible vaut mieux.

## Intégration

```html
<link rel="stylesheet" href="formulaire-contact.css">
<script src="formulaire-contact.js" defer></script>

<form class="bq-formulaire" data-bq-formulaire action="/api/contact" method="post">
  <p class="bq-formulaire__consigne">Tous les champs sont à remplir, sauf le téléphone.</p>

  <div class="bq-formulaire__champ bq-formulaire__champ--demi">
    <label class="bq-formulaire__label" for="c-nom">Nom</label>
    <input class="bq-formulaire__saisie" id="c-nom" name="nom" type="text" autocomplete="name" required>
    <p class="bq-formulaire__erreur" hidden></p>
  </div>

  <div class="bq-formulaire__champ bq-formulaire__champ--demi">
    <label class="bq-formulaire__label" for="c-email">Adresse e-mail</label>
    <input class="bq-formulaire__saisie" id="c-email" name="email" type="email" autocomplete="email" required>
    <p class="bq-formulaire__erreur" hidden></p>
  </div>

  <div class="bq-formulaire__champ bq-formulaire__champ--demi">
    <label class="bq-formulaire__label" for="c-tel">Téléphone <span class="bq-formulaire__facultatif">(facultatif)</span></label>
    <input class="bq-formulaire__saisie" id="c-tel" name="telephone" type="tel" autocomplete="tel" aria-describedby="c-tel-aide">
    <p class="bq-formulaire__aide" id="c-tel-aide">Seulement si vous préférez être rappelé.</p>
    <p class="bq-formulaire__erreur" hidden></p>
  </div>

  <div class="bq-formulaire__champ">
    <label class="bq-formulaire__label" for="c-message">Votre demande</label>
    <textarea class="bq-formulaire__saisie" id="c-message" name="message" required minlength="20"></textarea>
    <p class="bq-formulaire__erreur" hidden></p>
  </div>

  <div class="bq-formulaire__piege" aria-hidden="true">
    <label for="c-site">Laissez ce champ vide</label>
    <input id="c-site" name="site_web" type="text" tabindex="-1" autocomplete="off">
  </div>

  <p class="bq-formulaire__mention">Ces informations servent uniquement à vous répondre.
    Détail dans la <a href="/confidentialite">politique de confidentialité</a>.</p>

  <button class="bq-formulaire__envoi" type="submit"><span class="bq-formulaire__envoi-texte">Envoyer la demande</span></button>

  <p class="bq-formulaire__alerte" role="alert" hidden></p>

  <div class="bq-formulaire__succes" role="status" tabindex="-1" hidden>
    <h2 class="bq-formulaire__succes-titre">Demande bien reçue</h2>
    <p>Ce qui se passe ensuite, et sous quel délai.</p>
    <p><button class="bq-formulaire__envoi" type="button" data-bq-formulaire-recommencer>Écrire un autre message</button></p>
  </div>
</form>
```

**Envoi.** Trois façons, par ordre de priorité :

1. `BQ.formulaire.init(form, { envoyer: (donnees, form) => maPromesse })` : la fonction reçoit un
   `FormData` et renvoie une promesse (résolue = succès, rejetée = échec).
2. Attribut `action` : le script fait un `POST` du `FormData` vers cette adresse et attend une
   réponse 2xx. Abandon après 12 secondes.
3. `data-bq-formulaire-simule="succes"` ou `"echec"` : rien n'est envoyé, l'état arrive après
   1,4 seconde. C'est le mode de la démo, à retirer en production.

Le serveur doit refaire les contrôles et rejeter toute demande dont `site_web` est rempli. Sans
JS, le formulaire s'envoie normalement vers `action` avec la validation native du navigateur.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-erreur-requis` (sur un champ) | « Ce champ est à remplir. » | message si le champ obligatoire est vide |
| `data-bq-erreur-format` (sur un champ) | selon le type | message si le format est faux (e-mail, téléphone, `pattern`) |
| `data-bq-erreur-court` (sur un champ) | « Encore quelques mots… » | message sous `minlength` ; `{min}` est remplacé |
| `data-bq-formulaire-echec` | message générique | texte de l'alerte d'échec (y mettre le téléphone du client) |
| `data-bq-formulaire-simule` | absent | `succes` ou `echec`, sans envoi |
| `--bq-formulaire-largeur` | `44rem` | largeur maximale |
| `--bq-formulaire-champ` | `var(--c-surface)` | fond des champs |
| `--bq-formulaire-bord` | mélange texte 55 % / fond | bord des champs (au moins 3:1 sur le fond) |
| `--bq-formulaire-erreur` | `var(--c-texte)` | couleur du bord et du message d'erreur |
| `--bq-formulaire-erreur-fond` | `var(--c-accent-doux)` | fond d'un champ en erreur et de l'alerte |
| `BQ.formulaire.init(el, { envoyer, messages, delai })` | | envoi sur mesure, libellés, délai d'abandon en ms |

Le contrat de variables n'a pas de couleur d'erreur. Par défaut l'erreur s'écrit donc dans la
couleur du texte, avec bord épaissi, fond teinté et pastille « ! ». Un thème qui possède un rouge
le branche avec `--bq-formulaire-erreur`, après avoir vérifié qu'il tient 4,5:1 sur le fond.

## Variantes

- `bq-formulaire__champ--demi` : le champ prend une demi-largeur au-dessus de 640 px.
- Champs sur fond teinté : `--bq-formulaire-champ: var(--c-fond)` quand le formulaire est posé
  sur `--c-surface`.

## Accessibilité et mouvement réduit

Chaque champ a un `<label>` visible. À l'erreur, le champ reçoit `aria-invalid="true"` et le
message est ajouté en tête de son `aria-describedby` (l'aide existante est conservée). L'erreur
apparaît à la sortie du champ, jamais pendant la frappe, et s'efface dès que la saisie redevient
valide. À l'envoi, le focus va sur le premier champ fautif. Pendant l'envoi, le bouton garde le
focus (`aria-disabled`, pas `disabled`) et son libellé devient « Envoi en cours… ». L'échec est
annoncé par `role="alert"`, les champs restent remplis et le bouton propose de réessayer. Au
succès, le focus passe sur le message de confirmation (`role="status"`). Avec
`prefers-reduced-motion: reduce`, l'anneau d'attente ne tourne plus.

## Performance

Aucune dépendance. Les écouteurs sont délégués au formulaire (quatre en tout). Événements émis :
`bq:formulaire:succes` et `bq:formulaire:echec`, pour brancher une mesure d'audience.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Contact({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const f = window.BQ.formulaire.init(ref.current, {
      envoyer: (donnees) => fetch("/api/contact", { method: "POST", body: donnees })
        .then((r) => { if (!r.ok) throw new Error(r.status); }),
    });
    return () => f.destroy();
  }, []);
  return <form ref={ref} className="bq-formulaire" data-bq-formulaire>{children}</form>;
}
```

En JSX : `htmlFor`, `autoComplete`, `minLength`, `tabIndex`.
