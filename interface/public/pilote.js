// BONDS · galaxie — les missions confiées à Claude (scripts/lib/pilote.mjs, /bonds pilote).
// Hugo choisit ici sur quoi Claude travaille : une mission sur un projet du Bureau (depuis sa
// fiche), ou un nouveau projet (fiche « Missions », #/pilote). La page ne lance rien : elle ajoute
// à la file pilotage/demandes.json. Dans une session Claude Code ouverte sur BONDS, /bonds pilote
// montre la file, demande l'accord, prépare chaque projet et ouvre une session par mission.

(() => {
  "use strict";

  const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
  const STATUTS = { "en-attente": "en attente", preparee: "préparée", lancee: "lancée", annulee: "annulée" };
  const COMMANDE = "/bonds pilote";
  const quand = (iso) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  let demandes = [];

  async function charger() {
    try {
      const r = await fetch("/api/pilote", { cache: "no-store" });
      demandes = r.ok ? (await r.json()).demandes : [];
    } catch { demandes = []; }
    return demandes;
  }

  const ouvertes = () => demandes.filter((d) => d.statut === "en-attente" || d.statut === "preparee");

  async function envoyer(corps) {
    const r = await fetch("/api/pilote", { method: "POST", headers: { "Content-Type": "application/json", "X-Bonds": "interface" }, body: JSON.stringify(corps) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erreur || r.statusText);
    return j;
  }

  function notifier(texte) {
    const n = document.getElementById("notif");
    if (!n) return;
    n.textContent = texte;
    n.classList.add("est-visible");
    clearTimeout(notifier.t);
    notifier.t = setTimeout(() => n.classList.remove("est-visible"), 2400);
  }

  function ligne(d, { projet = true } = {}) {
    return `<li class="pilote__mission">
      <span class="pilote__tete">
        <span class="puce ${d.statut === "en-attente" ? "puce--accent" : ""}">${h(STATUTS[d.statut] ?? d.statut)}</span>
        ${projet ? `<b>${d.type === "nouveau" ? "Nouveau · " : ""}${h(d.projet)}</b>` : ""}
        <span class="note">${h(quand(d.creeLe))}</span>
        ${d.statut === "en-attente" ? `<button class="bouton bouton--petit bouton--fantome" data-pilote-annuler="${h(d.id)}">Annuler</button>` : ""}
      </span>
      <span class="pilote__texte">${h(d.intention)}</span>
    </li>`;
  }

  const rappel = () => `<p class="note">Les missions attendent dans la file. Dans une session Claude Code ouverte sur BONDS,
    <code>${COMMANDE}</code> les montre, demande ton accord, puis ouvre une session par mission.</p>
    <div class="actions"><button class="bouton bouton--fantome" data-pilote-copier>Copier ${COMMANDE}</button></div>`;

  /** Bloc de la fiche d'un projet : écrire une mission, voir celles qui attendent. */
  function blocProjet(nom) {
    const miennes = demandes.filter((d) => d.projet === nom && d.type === "projet" && d.statut !== "annulee").slice(0, 5);
    return `<section class="pilote" id="pilote-bloc" data-projet="${h(nom)}">
      <h3 class="pilote__titre">Confier à Claude</h3>
      <form class="pilote__form" data-pilote-form="projet">
        <textarea name="intention" aria-label="Mission pour Claude" rows="4" required minlength="3" maxlength="4000" placeholder="Ce que tu veux y faire : refonte du hero, page tarifs, corriger le SEO…"></textarea>
        <div class="actions"><button class="bouton bouton--action">Ajouter à la file</button></div>
      </form>
      ${miennes.length ? `<ul class="pilote__liste">${miennes.map((d) => ligne(d, { projet: false })).join("")}</ul>` : ""}
    </section>`;
  }

  /** Fiche « Missions » : nouveau projet, puis la file. */
  function fiche() {
    const o = ouvertes(), autres = demandes.filter((d) => !o.includes(d)).slice(0, 12);
    return { cle: "pilote", html: `<div id="pilote-fiche">
      <p class="fiche__sur"><span class="puce">missions</span>${o.length ? `<span class="puce puce--accent">${o.length} en file</span>` : ""}</p>
      <h2 class="fiche__titre">Confier à Claude</h2>
      <p class="fiche__resume">Tu choisis les projets et ce que tu veux y faire ; Claude ouvre une session par mission avec un prompt préparé.</p>
      <section class="pilote">
        <h3 class="pilote__titre">Nouveau projet</h3>
        <form class="pilote__form" data-pilote-form="nouveau">
          <label class="pilote__champ"><span>Nom du dossier (créé sur le Bureau)</span>
            <input name="projet" required maxlength="64" autocomplete="off" spellcheck="false" placeholder="Atelier Lune"></label>
          <label class="pilote__champ"><span>L'idée, en quelques lignes</span>
            <textarea name="intention" rows="5" required minlength="3" maxlength="4000" placeholder="Pour qui, quoi, le ton, une référence…"></textarea></label>
          <div class="actions"><button class="bouton bouton--action">Ajouter à la file</button></div>
        </form>
        <p class="note">Pour un projet qui existe déjà, ouvre sa fiche dans l'anneau des projets.</p>
      </section>
      ${o.length ? `<section class="pilote"><h3 class="pilote__titre">En file</h3><ul class="pilote__liste">${o.map((d) => ligne(d)).join("")}</ul></section>` : ""}
      ${rappel()}
      ${autres.length ? `<details class="repli"><summary>Historique · ${autres.length}</summary><ul class="pilote__liste">${autres.map((d) => ligne(d)).join("")}</ul></details>` : ""}
    </div>` };
  }

  function rerendre() {
    const bloc = document.getElementById("pilote-bloc");
    if (bloc) bloc.outerHTML = blocProjet(bloc.dataset.projet);
    const f = document.getElementById("pilote-fiche");
    if (f) f.outerHTML = fiche().html;
    dispatchEvent(new Event("bonds:pilote"));
  }

  document.addEventListener("submit", async (ev) => {
    const form = ev.target.closest("[data-pilote-form]");
    if (!form) return;
    ev.preventDefault();
    const type = form.dataset.piloteForm;
    const donnees = Object.fromEntries(new FormData(form));
    const projet = type === "projet" ? form.closest("[data-projet]").dataset.projet : donnees.projet;
    const bouton = form.querySelector("button");
    bouton.disabled = true;
    try {
      await envoyer({ type, projet, intention: donnees.intention });
      await charger();
      rerendre();
      notifier(`Mission en file : ${projet}`);
    } catch (e) {
      notifier(e.message);
      bouton.disabled = false;
    }
  });

  document.addEventListener("click", async (ev) => {
    const annuler = ev.target.closest("[data-pilote-annuler]");
    if (annuler) {
      try { await envoyer({ annuler: annuler.dataset.piloteAnnuler }); await charger(); rerendre(); notifier("Mission annulée"); }
      catch (e) { notifier(e.message); }
      return;
    }
    if (ev.target.closest("[data-pilote-copier]")) {
      try { await navigator.clipboard.writeText(COMMANDE); notifier("Copié"); } catch { notifier(COMMANDE); }
    }
  });

  window.BondsPilote = { charger, blocProjet, fiche, ouvertes: () => ouvertes().length };
})();
