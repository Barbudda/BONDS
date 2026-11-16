// BONDS · galaxie — le bras « Automatisations » : Maillon vu depuis BONDS (docs/adr/0003-maillon.md).
// Lit /api/maillon (le serveur de la galaxie interroge Maillon sur 127.0.0.1 avec son jeton) et
// fournit à galaxie.js les points du bras, les cases de la partie et les fiches. Lecture seule :
// tout ce qui agit (lancer, répondre à une validation) se fait dans l'éditeur de Maillon ou par
// /bonds flow, avec essai et confirmation. Si ce fichier manque, la galaxie marche sans le bras.

(() => {
  "use strict";

  const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
  const ligne = (k, v) => (v ? `<dt>${k}</dt><dd>${v}</dd>` : "");
  const STATUTS = { success: "réussie", error: "échouée", waiting: "en attente", running: "en cours", canceled: "annulée", crashed: "interrompue", new: "nouvelle" };
  const statut = (s) => STATUTS[s] ?? s ?? "";
  const pc = (x) => (typeof x === "number" ? `${Math.round(x * 100)} %` : "");
  const RELEVE_MS = 20000;

  function depuis(iso) {
    if (!iso) return "";
    const s = Math.round((Date.now() - new Date(iso)) / 1000);
    if (s < 60) return "à l'instant";
    if (s < 3600) return `il y a ${Math.round(s / 60)} min`;
    if (s < 86400) return `il y a ${Math.round(s / 3600)} h`;
    return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  }

  let M = null;        // dernier état reçu de /api/maillon
  let signature = "";  // pour ne reconstruire la galaxie que si quelque chose a changé

  async function charger() {
    try {
      const r = await fetch("/api/maillon", { cache: "no-store" });
      M = r.ok ? await r.json() : { joignable: false, raison: "route /api/maillon absente du serveur", commande: "", workflows: [], validations: [] };
    } catch (e) {
      M = { joignable: false, raison: e.message, commande: "", workflows: [], validations: [] };
    }
    const sig = JSON.stringify([M.joignable, M.raison, M.workflows.map((w) => [w.id, w.nom, w.actif, w.derniere?.id, w.derniere?.statut]), M.validations.map((v) => v.id), M.quota]);
    const change = signature && sig !== signature;
    signature = sig;
    return change;
  }

  const editeur = (hash = "") => (M?.editeur ?? "") + hash;
  const lienEditeur = (hash, texte, action = false) =>
    `<a class="bouton ${action ? "bouton--action" : ""}" href="${h(editeur(hash))}" target="_blank" rel="noopener">${texte}</a>`;

  // ── Pour galaxie.js ─────────────────────────────────────────────────

  /** Points du bras : l'état de Maillon, ses validations en attente (accent), ses workflows. */
  function points() {
    if (!M) return [];
    const etat = { cle: "maillon:etat", nom: M.joignable ? "Maillon" : "Maillon éteint", sous: M.joignable ? `port ${M.port}` : "à lancer", route: "#/maillon/etat", terne: !M.joignable, poids: 9 };
    return [
      etat,
      ...M.validations.map((v) => ({ cle: `maillon:v:${v.id}`, nom: v.question || v.workflowNom, sous: "à valider", accent: true, route: `#/maillon/v/${encodeURIComponent(v.id)}` })),
      ...M.workflows.map((w) => ({ cle: `maillon:w:${w.id}`, nom: w.nom, sous: w.derniere ? statut(w.derniere.statut) : "jamais lancé", terne: !w.actif && !w.derniere, route: `#/maillon/w/${encodeURIComponent(w.id)}` })),
    ];
  }

  function caseEtat() {
    if (!M.joignable) {
      return {
        cle: "maillon:etat", route: "#/maillon/etat", texte: "maillon éteint lancer serve",
        html: `<span class="case__tete"><b class="case__nom">Maillon est éteint</b><span class="case__statut">hors ligne</span></span>
          <p class="case__resume">${h(M.raison)}. La galaxie relit toute seule ; lance-le pour voir tes workflows.</p>
          ${M.commande ? `<code class="maillon__commande">${h(M.commande)}</code>` : ""}`,
      };
    }
    const q = M.quota ?? {}, j = q.compteurJour ?? {};
    return {
      cle: "maillon:etat", route: "#/maillon/etat", texte: "maillon quota éditeur",
      html: `<span class="case__tete"><b class="case__nom">Maillon</b><span class="case__statut case__statut--vérifié">en marche</span></span>
        <p class="case__resume">${M.workflows.length} workflow${M.workflows.length > 1 ? "s" : ""}, ${M.validations.length ? `${M.validations.length} validation${M.validations.length > 1 ? "s" : ""} en attente` : "aucune validation en attente"}.</p>
        <dl class="case__meta">${ligne("adresse", h(`127.0.0.1:${M.port}`))}${ligne("appels IA", h(`${j.appels ?? 0} aujourd'hui`))}${ligne("quota Claude", q.status && q.status !== "allowed" ? `<b class="maillon__alerte">${h(q.status)}</b>` : h(typeof q.cinqHeures === "number" || typeof q.septJours === "number" ? `5 h ${pc(q.cinqHeures) || "?"} · 7 j ${pc(q.septJours) || "?"}` : "pas encore mesuré"))}</dl>`,
    };
  }

  /** Cases de la partie « Automatisations ». */
  function cases() {
    if (!M) return [];
    return [
      caseEtat(),
      ...M.validations.map((v) => ({
        cle: `maillon:v:${v.id}`, route: `#/maillon/v/${encodeURIComponent(v.id)}`, texte: `${v.question} ${v.workflowNom} ${v.noeud}`,
        html: `<span class="case__tete"><b class="case__nom">${h(v.workflowNom)}</b><span class="case__statut case__statut--accent">à valider</span></span>
          <p class="case__resume">${h(v.question)}</p>
          <dl class="case__meta">${ligne("nœud", h(v.noeud))}${ligne("réponses", h(v.options.join(" · ")))}${ligne("posée", h(depuis(v.creeLe)))}</dl>`,
      })),
      ...M.workflows.map((w) => ({
        cle: `maillon:w:${w.id}`, route: `#/maillon/w/${encodeURIComponent(w.id)}`, texte: `${w.nom} ${w.id} ${w.declencheurs.join(" ")}`,
        html: `<span class="case__tete"><b class="case__nom">${h(w.nom)}</b><span class="case__statut ${w.derniere?.statut === "error" ? "case__statut--incompatible" : w.derniere?.statut === "success" ? "case__statut--vérifié" : ""}">${h(w.derniere ? statut(w.derniere.statut) : "jamais lancé")}</span></span>
          <dl class="case__meta">${ligne("état", w.actif ? "actif" : "inactif")}${ligne("déclencheur", h(w.declencheurs.join(", ") || "aucun"))}${ligne("dernière", w.derniere ? h(`${depuis(w.derniere.debut)}${w.derniere.essai ? " · essai" : ""}${w.derniere.dernierNoeud ? ` · ${w.derniere.dernierNoeud}` : ""}`) : "")}${ligne("modifié", h(depuis(w.modifieLe)))}</dl>`,
      })),
    ];
  }

  /** Fiche d'un point du bras : { html, cle }, ou null si l'élément n'existe plus. */
  function fiche(type, id) {
    if (!M) return null;
    if (type === "etat") {
      if (!M.joignable) {
        return { cle: "maillon:etat", html: `
          <p class="fiche__sur"><span class="puce">automatisations</span><span class="puce">hors ligne</span></p>
          <h2 class="fiche__titre">Maillon est éteint</h2>
          <p class="fiche__resume">${h(M.raison)}.</p>
          <p class="fiche__desc">Maillon est un outil à part : la galaxie ne le démarre pas. Lance-le dans un terminal, cette page le verra dans les vingt secondes.</p>
          ${M.commande ? `<code class="maillon__commande">${h(M.commande)}</code>
          <div class="actions"><button class="bouton bouton--action" data-maillon-copier="${h(M.commande)}">Copier la commande</button></div>` : ""}
          ${M.home ? "" : `<p class="fiche__desc">MAILLON_HOME n'est pas défini : <code>setx MAILLON_HOME "&lt;dossier de Maillon&gt;"</code>, puis relance la galaxie.</p>`}` };
      }
      const q = M.quota ?? {}, j = q.compteurJour ?? {};
      return { cle: "maillon:etat", html: `
        <p class="fiche__sur"><span class="puce">automatisations</span><span class="puce puce--claire">en marche</span>${M.validations.length ? `<span class="puce puce--accent">${M.validations.length} à valider</span>` : ""}</p>
        <h2 class="fiche__titre">Maillon</h2>
        <p class="fiche__resume">Moteur de workflows local, ses nœuds IA passent par ton abonnement Claude.</p>
        <dl class="maillon__dl">${ligne("adresse", h(`127.0.0.1:${M.port}`))}${ligne("workflows", String(M.workflows.length))}${ligne("appels IA du jour", h(`${j.appels ?? 0}${j.costUsd ? ` · ${j.costUsd.toFixed(2)} $ indicatifs` : ""}`))}${ligne("fenêtre 5 h", h(pc(q.cinqHeures) || "pas encore mesurée"))}${ligne("fenêtre 7 jours", h(pc(q.septJours) || "pas encore mesurée"))}${ligne("quota", h(q.status ? (q.status === "allowed" ? "ouvert" : q.status) : ""))}${ligne("mesuré", h(depuis(q.vuLe)))}</dl>
        <div class="actions">${lienEditeur("#/workflows", "Ouvrir l'éditeur", true)}${lienEditeur("#/executions", "Exécutions")}${lienEditeur("#/validations", "Validations")}</div>` };
    }
    if (type === "w") {
      const w = M.workflows.find((x) => x.id === id);
      if (!w) return null;
      const d = w.derniere;
      return { cle: `maillon:w:${w.id}`, html: `
        <p class="fiche__sur"><span class="puce">workflow</span><span class="puce ${w.actif ? "puce--claire" : ""}">${w.actif ? "actif" : "inactif"}</span></p>
        <h2 class="fiche__titre">${h(w.nom)}</h2>
        <dl class="maillon__dl">${ligne("id", `<code>${h(w.id)}</code>`)}${ligne("déclencheur", h(w.declencheurs.join(", ") || "aucun"))}${ligne("modifié", h(depuis(w.modifieLe)))}
          ${d ? `${ligne("dernière exécution", h(`${statut(d.statut)}, ${depuis(d.debut)}${d.essai ? " (essai)" : ""}`))}${ligne("dernier nœud", h(d.dernierNoeud))}${ligne("mode", h(d.mode))}` : ligne("dernière exécution", "jamais lancé")}</dl>
        <div class="actions">${lienEditeur(`#/workflow/${encodeURIComponent(w.id)}`, "Ouvrir dans l'éditeur", true)}${d ? lienEditeur(`#/workflow/${encodeURIComponent(w.id)}/execution/${encodeURIComponent(d.id)}`, "Voir la dernière exécution") : ""}</div>
        <p class="fiche__desc">Depuis une session Claude Code : <code>/bonds flow run ${h(w.id)}</code> fait un essai, le montre, et ne lance pour de vrai qu'après ton accord.</p>
        <div class="actions"><button class="bouton" data-maillon-copier="/bonds flow run ${h(w.id)}">Copier la commande</button></div>` };
    }
    if (type === "v") {
      const v = M.validations.find((x) => x.id === id);
      if (!v) return null;
      return { cle: `maillon:v:${v.id}`, html: `
        <p class="fiche__sur"><span class="puce puce--accent">à valider</span><span class="puce">${h(v.noeud)}</span></p>
        <h2 class="fiche__titre">${h(v.question)}</h2>
        <p class="fiche__resume">${h(v.workflowNom)}, posée ${h(depuis(v.creeLe))}.</p>
        <dl class="maillon__dl">${ligne("réponses possibles", h(v.options.join(" · ")))}${ligne("valeur exigée", v.attendu ? `<code>${h(v.attendu)}</code>` : "")}${ligne("expire", v.expireLe ? h(new Date(v.expireLe).toLocaleString("fr-FR")) : "")}</dl>
        <p class="fiche__desc">La réponse t'appartient : elle se donne dans l'éditeur de Maillon, pas ici.</p>
        <div class="actions">${lienEditeur("#/validations", "Répondre dans l'éditeur", true)}${lienEditeur(`#/execution/${encodeURIComponent(v.executionId)}`, "Voir l'exécution")}</div>` };
    }
    return null;
  }

  // ── Copie et relève périodique ──────────────────────────────────────

  document.addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-maillon-copier]");
    if (!b) return;
    const texte = b.dataset.maillonCopier;
    try { await navigator.clipboard.writeText(texte); }
    catch {
      const t = Object.assign(document.createElement("textarea"), { value: texte });
      document.body.append(t); t.select(); document.execCommand("copy"); t.remove();
    }
    const n = document.getElementById("notif");
    if (n) { n.textContent = "Copié"; n.classList.add("est-visible"); setTimeout(() => n.classList.remove("est-visible"), 2000); }
  });

  // Maillon se lance et s'arrête hors de la galaxie : on relit, et on prévient galaxie.js si ça change.
  setInterval(async () => {
    if (document.hidden) return;
    if (await charger()) dispatchEvent(new Event("bonds:maillon"));
  }, RELEVE_MS);

  window.BondsMaillon = { charger, points, cases, fiche };
})();
