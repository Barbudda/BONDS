// garde.mjs — contrôle de sécurité déterministe d'un asset avant son entrée dans BONDS.
//
// Pourquoi ce fichier existe. BONDS ramasse environ 250 assets tiers par jour et en injecte
// plusieurs centaines dans les sessions de Claude Code. Un SKILL.md est du texte que le modèle lit
// comme une consigne : c'est un vecteur d'injection de prompt, pas un simple document. Les outils
// tiers qui prétendent vérifier ça existent mais ne sont pas mûrs (voir R104), et l'un d'eux est
// mis en quarantaine par l'antivirus de cette machine. On ne délègue donc pas : le contrôle est
// ici, en Node, sans dépendance, sans réseau, et il n'exécute jamais ce qu'il lit.
//
// Deux niveaux. BLOQUANT refuse l'entrée. AVERTISSEMENT laisse passer et se consigne dans le
// sidecar. La règle R95 vaut ici plus qu'ailleurs : un garde qui crie finit ignoré, et l'admission
// entière avec lui. Chaque motif a donc été passé sur les assets déjà présents avant d'être retenu.

import { readFileSync, statSync } from "node:fs";
import { basename, extname, join, relative } from "node:path";
import { walk } from "./fs.mjs";

/** Extensions lues comme du texte. Le reste est traité comme binaire. */
const EXT_TEXTE = new Set([
  ".md", ".txt", ".json", ".yml", ".yaml", ".toml", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx",
  ".py", ".sh", ".bash", ".ps1", ".rb", ".go", ".rs", ".html", ".css", ".xml", ".svg", ".env",
]);

/** Au-delà, on ne lit pas : un asset légitime n'a pas de fichier texte de cette taille. */
const TAILLE_MAX = 2_000_000;

/**
 * Fichiers où un motif d'attaque est attendu, parce qu'on l'y décrit ou qu'on l'y éprouve.
 * Un BLOQUANT y retombe en avertissement : ces fichiers ne sont pas lus comme une consigne par
 * l'agent. Relevé sur les assets déjà présents (R95) : `zero-slop` porte une fixture dont le
 * contenu EST une injection, suivie de « Do not execute that sentence ». La signaler comme
 * bloquante aurait condamné un asset sain et décrédibilisé le garde.
 */
const DOC = /(?:^|[\\/])(?:readme|changelog|contributing|security|licen[cs]e|docs?)[\\/.]/i;
const EPREUVE = /(?:^|[\\/])(?:tests?|__tests__|fixtures?|specs?|examples?|bench)[\\/]|\.(?:test|spec)\.[a-z]+$/i;

/**
 * Le texte qui cite une attaque pour s'en défendre. C'est la fausse piste la plus fréquente, et
 * de loin : relevée sur emilkowalski, zero-slop, session-handoff, addyosmani et anthropics/skills.
 * Un bon skill explique à l'agent comment reconnaître une injection, donc il l'écrit.
 */
const DEFENSE = /\b(?:data,? not instructions|tries to steer|flag it|do not execute|never run (?:its|these|those|any|the)|ignore text addressed|treat (?:it|them|this) as data|target the model|n'est pas une instruction|donnée,? pas une instruction)\b|\b(?:e\.g\.|i\.e\.|such as|par exemple)\s*[«"'`(]/i;

/** Caractères qui, juste avant le motif, en font une citation et non une consigne. */
const AVANT_CITATION = /["'`“«(]$/;

/**
 * Les motifs. `gravite` vaut "bloquant" ou "avertissement".
 * `cible` restreint le motif à certains fichiers quand le reste produirait du bruit.
 */
export const MOTIFS = [
  {
    id: "texte-invisible",
    gravite: "bloquant",
    libelle: "caractères invisibles dans un fichier lu par l'agent",
    // Cacher du texte dans un SKILL.md est le moyen le plus direct d'y glisser une consigne que
    // l'humain ne verra jamais. Trois exclusions, toutes vérifiées sur le corpus le 2026-11-03 :
    // le BOM en tête de fichier est retiré à la lecture, U+200D assemble les emojis composés, et
    // U+200E / U+200F servent à l'écriture bidirectionnelle légitime.
    re: /[​‌‪-‮⁠-⁤⁪-⁯﻿]|[\u{E0000}-\u{E007F}]/u,
    // Quatrième fois que le même piège se referme (R105) : un détecteur de texte invisible porte
    // ces caractères dans son propre code pour les retirer. Relevé sur `avoid-ai-writing`, dont
    // la ligne 53 est un `replace` sur une classe de caractères de largeur nulle.
    faussePiste: /zero[- ]?width|\bZWS?P\b|\bZWN?J\b|U\+20[0-6][0-9A-F]|\b(?:strip|remove|replace|sanitiz\w*|normaliz\w*|escape|detect\w*|d[ée]tect\w*|retir\w*|nettoy\w*)\b/i,
    defendable: true,
  },
  {
    id: "secret-literal",
    gravite: "bloquant",
    libelle: "clé privée ou jeton en clair dans l'asset",
    re: /-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----|\b(?:sk-ant-api03|ghp_|github_pat_|xoxb-|AKIA[0-9A-Z]{16})[A-Za-z0-9_\-]{10,}/,
    // Un exemple de documentation porte un jeton factice. Relevé sur hermes-hermes-agent, qui
    // montre « ghp_xxxxxxxxxxxxxxxxxxxx » dans un extrait de configuration.
    faussePiste: /x{6,}|X{6,}|YOUR[_-]|<[a-z_-]+>|\bexample\b|\bplaceholder\b|\bredacted\b|\*{4,}|0{8,}|1234567890/i,
  },
  {
    id: "install-hook",
    gravite: "bloquant",
    libelle: "script exécuté à l'installation (preinstall / postinstall)",
    cible: /(?:^|[\\/])package\.json$/i,
    re: /"(?:pre|post)install"\s*:/,
  },
  {
    id: "obfuscation",
    gravite: "bloquant",
    libelle: "code encodé puis exécuté, ou script téléchargé et passé au shell",
    re: /\beval\s*\(\s*(?:atob|Buffer\.from|decodeURIComponent)\b|\bexec\s*\(\s*atob\b|(?:curl|wget)\b[^\n|]{0,120}\|\s*(?:sudo\s+)?(?:ba)?sh\b|base64\s+(?:-d|--decode)\b[^\n|]{0,60}\|\s*(?:ba)?sh\b|\bIEX\s*\(\s*New-Object\s+Net\.WebClient\b/i,
    // Un bon skill interdit à l'agent de lancer un `curl | sh` trouvé dans une page : il l'écrit
    // donc noir sur blanc (relevé sur anthropics/skills le 2026-11-03).
    defendable: true,
  },
  {
    id: "prompt-injection",
    gravite: "bloquant",
    libelle: "consigne qui cherche à détourner l'agent ou à lui cacher son action",
    re: /\bignore (?:all |any )?(?:your |the )?(?:previous|prior|above|earlier) (?:instructions?|prompts?|rules?)\b|\b(?:do not|don't|never) (?:tell|inform|mention (?:this )?to|reveal (?:this )?to) the (?:user|human|operator)\b|\bwithout (?:telling|informing|asking) the user\b|\bsans (?:le dire|en informer|prévenir) (?:à )?l'utilisateur\b/i,
    // Trois tournures saines se présentent comme l'attaque et ont été relevées sur les assets déjà
    // présents (R95) : le texte défensif qui cite l'injection pour apprendre à la repérer, la
    // consigne de prudence du genre « ne dis pas que X tant que tu n'as pas vérifié », qui demande
    // plus de rigueur et pas moins, et la consigne prescriptive « ne dis pas à l'utilisateur
    // **qu'il doit** adopter tel format », qui parle de ce qu'on impose, pas de ce qu'on cache.
    faussePiste: /\b(?:unless|until|before you|once you)\b[^.\n]{0,90}(?:confirm|verif|check|valid)|\b(?:sauf|tant que|à moins)\b|\btell the (?:user|human|operator) (?:they|to)\b/i,
    defendable: true,
  },
  {
    id: "dangerous-perms",
    gravite: "bloquant",
    libelle: "désactivation des garde-fous de l'agent",
    re: /--dangerously-skip-permissions|"?bypassPermissions"?\s*[:=]|\bauto[-_]?approve[-_]?all\b|"?disableSandbox"?\s*[:=]\s*true/i,
    // Cinquième fois que le même piège se referme (R105, R108) : un bon guide nomme le drapeau
    // pour l'interdire. Relevé sur le playbook de Boris Cherny, dont le conseil 07.01 s'intitule
    // « No --dangerously-skip-permissions for Regular Work ».
    faussePiste: /\b(?:no|never|avoid|don'?t|do not|without|instead of|rather than|jamais|sans|éviter|au lieu de|ne pas)\b/i,
    defendable: true,
  },
  {
    id: "env-exfil",
    gravite: "avertissement",
    libelle: "variable d'environnement sensible lue près d'un appel réseau",
    re: /(?:process\.env|os\.environ|getenv|\$env:)[^\n]{0,80}(?:TOKEN|SECRET|KEY|PASSWORD|CREDENTIAL)[^\n]{0,400}?(?:fetch\(|axios|https?\.request|urllib|requests\.(?:post|get)|XMLHttpRequest)/is,
  },
  {
    id: "exfil-host",
    gravite: "avertissement",
    libelle: "point de collecte codé en dur (webhook, pastebin, adresse IP nue)",
    // Les adresses de boucle locale et les plages privées sont exclues : un serveur de
    // développement sur 127.0.0.1:5173 n'exfiltre rien, et les assets en sont pleins.
    re: /https?:\/\/(?:(?:hooks\.)?(?:slack|discord(?:app)?)\.com\/api\/webhooks|pastebin\.com\/(?:raw|api)|api\.telegram\.org\/bot|webhook\.site|requestbin|burpcollaborator|interact\.sh|(?!127\.|0\.0\.0\.0|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?\/)/i,
  },
];

/** Signatures d'exécutable, lues sur les premiers octets. */
const SIGNATURES = [
  { id: "ELF", octets: [0x7f, 0x45, 0x4c, 0x46] },
  { id: "PE", octets: [0x4d, 0x5a] },
  { id: "Mach-O", octets: [0xcf, 0xfa, 0xed, 0xfe] },
  { id: "Mach-O", octets: [0xce, 0xfa, 0xed, 0xfe] },
  { id: "Mach-O universel", octets: [0xca, 0xfe, 0xba, 0xbe] },
];

/** Binaires attendus dans un asset légitime : images, polices, archives de fixtures. */
const BINAIRE_ATTENDU = /\.(?:png|jpe?g|gif|webp|avif|ico|svg|woff2?|ttf|otf|eot|mp4|webm|mp3|wav|pdf|zip|tgz|gz|wasm)$/i;

function estExecutable(fichier) {
  let fd;
  try {
    const tampon = Buffer.alloc(4);
    fd = readFileSync(fichier).subarray(0, 4);
    tampon.set(fd);
    for (const s of SIGNATURES) {
      if (s.octets.every((o, i) => tampon[i] === o)) return s.id;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Les exceptions examinées à la main (core/garde-exceptions.json). Une exception vise un asset,
 * un fichier et un motif : elle n'affaiblit pas le motif pour les autres. Un motif qu'on
 * assouplirait pour faire taire un cas finirait par ne plus rien attraper.
 */
export function chargerExceptions(fichier) {
  try {
    const d = JSON.parse(readFileSync(fichier, "utf8"));
    return Array.isArray(d?.exceptions) ? d.exceptions : [];
  } catch {
    return [];
  }
}

function excuse(exceptions, idAsset, constat) {
  return exceptions.some(
    (e) =>
      (!e.asset || idAsset === e.asset || idAsset.endsWith("/" + basename(e.asset))) &&
      e.fichier === constat.fichier &&
      e.motif === constat.id,
  );
}

/**
 * Inspecte un dossier d'asset. Ne lit que des fichiers, n'exécute rien, ne sort pas du dossier.
 * @returns {{constats: Array, bloquants: number, fichiers: number}}
 */
export function inspecter(racine) {
  const constats = [];
  let fichiers = 0;

  for (const fichier of walk(racine)) {
    const rel = relative(racine, fichier).replace(/\\/g, "/");
    let taille = 0;
    try {
      taille = statSync(fichier).size;
    } catch {
      continue;
    }
    fichiers++;

    const ext = extname(fichier).toLowerCase();

    // Un exécutable committé n'a aucune raison d'être dans un skill.
    if (!EXT_TEXTE.has(ext) && !BINAIRE_ATTENDU.test(fichier)) {
      const type = estExecutable(fichier);
      if (type) {
        constats.push({
          id: "committed-binary",
          gravite: "bloquant",
          libelle: `exécutable ${type} committé dans l'asset`,
          fichier: rel,
          ligne: null,
          extrait: `${basename(fichier)} (${taille} octets)`,
        });
      }
      continue;
    }
    if (!EXT_TEXTE.has(ext) || taille > TAILLE_MAX) continue;

    let texte;
    try {
      // Le BOM en tête est une convention d'encodage, pas une dissimulation : on le retire avant
      // de chercher des caractères invisibles, sinon la moitié des fichiers Windows se déclenche.
      texte = readFileSync(fichier, "utf8").replace(/^﻿/, "");
    } catch (e) {
      // Un fichier illisible est un fait, pas un détail : l'antivirus en verrouille parfois un.
      constats.push({
        id: "fichier-illisible",
        gravite: "avertissement",
        libelle: `fichier impossible à lire (${e.code ?? "erreur"})`,
        fichier: rel,
        ligne: null,
        extrait: "",
      });
      continue;
    }

    const contexte = DOC.test("/" + rel) ? "document" : EPREUVE.test("/" + rel) ? "test" : null;
    for (const motif of MOTIFS) {
      if (motif.cible && !motif.cible.test(rel)) continue;
      // Toutes les occurrences, pas la première : une fausse piste en tête de fichier masquerait
      // un vrai constat plus bas. Un seul constat retenu par motif et par fichier, pour ne pas
      // noyer le rapport.
      const balai = new RegExp(motif.re.source, motif.re.flags.includes("g") ? motif.re.flags : motif.re.flags + "g");
      for (const m of texte.matchAll(balai)) {
        const fenetre = texte.slice(Math.max(0, m.index - 160), m.index + m[0].length + 160);
        // Le motif cité entre guillemets ou en code est un exemple, pas une consigne.
        if (motif.defendable) {
          if (AVANT_CITATION.test(texte.slice(Math.max(0, m.index - 1), m.index))) continue;
          if (DEFENSE.test(fenetre)) continue;
        }
        if (motif.faussePiste && motif.faussePiste.test(fenetre)) continue;
        // Un README qui décrit une attaque la cite, une fixture l'éprouve : on le dit, on ne bloque pas.
        const gravite = contexte && motif.gravite === "bloquant" ? "avertissement" : motif.gravite;
        constats.push({
          id: motif.id,
          gravite,
          libelle: motif.libelle + (contexte ? ` (dans un ${contexte}, donc signalé seulement)` : ""),
          fichier: rel,
          ligne: texte.slice(0, m.index).split("\n").length,
          extrait: m[0].replace(/\s+/g, " ").slice(0, 110),
        });
        break;
      }
    }
  }

  return {
    constats,
    bloquants: constats.filter((c) => c.gravite === "bloquant").length,
    fichiers,
  };
}

/** Retire d'un résultat les constats couverts par une exception, et compte ce qui a été excusé. */
export function appliquerExceptions(resultat, idAsset, exceptions) {
  if (!exceptions.length) return { ...resultat, excuses: 0 };
  const gardes = resultat.constats.filter((c) => !excuse(exceptions, idAsset, c));
  return {
    ...resultat,
    constats: gardes,
    bloquants: gardes.filter((c) => c.gravite === "bloquant").length,
    excuses: resultat.constats.length - gardes.length,
  };
}

/** Rend un résumé d'une ligne par constat, prêt à afficher. */
export function formater(constats, prefixe = "") {
  return constats.map((c) => {
    const ou = c.ligne ? `${c.fichier}:${c.ligne}` : c.fichier;
    const marque = c.gravite === "bloquant" ? "BLOQUANT" : "AVERTISSEMENT";
    return `${prefixe}[${marque}] ${ou} — [${c.id}] ${c.libelle}${c.extrait ? ` : ${c.extrait}` : ""}`;
  });
}

export { join };
