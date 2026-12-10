// Chemins canoniques de BONDS. Seul endroit où un chemin absolu est autorisé.
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { homedir } from "node:os";

const here = dirname(fileURLToPath(import.meta.url));

/** Racine de BONDS : `BONDS_HOME` si défini, sinon le dossier qui contient `scripts/lib/`. */
export const BONDS_HOME = process.env.BONDS_HOME
  ? resolve(process.env.BONDS_HOME)
  : resolve(here, "..", "..");

export const HOME = homedir();
const DESKTOP = join(HOME, "OneDrive", "Desktop");

export const P = {
  root: BONDS_HOME,
  manifest: join(BONDS_HOME, "bonds.manifest.json"),
  docs: join(BONDS_HOME, "docs"),

  core: join(BONDS_HOME, "core"),
  coreSkills: join(BONDS_HOME, "core", "skills"),
  coreAgents: join(BONDS_HOME, "core", "agents"),
  coreMcp: join(BONDS_HOME, "core", "mcp", "servers.json"),
  coreDesignMd: join(BONDS_HOME, "core", "design-md"),
  coreTemplates: join(BONDS_HOME, "core", "templates"),
  coreLoadouts: join(BONDS_HOME, "core", "loadouts"),
  /** Pôles métier (chef + sous-agents) installés en plus du loadout : equip --pole=<id>. */
  corePoles: join(BONDS_HOME, "core", "poles"),

  annexe: join(BONDS_HOME, "annexe"),
  annexeSkills: join(BONDS_HOME, "annexe", "skills"),
  annexeAgents: join(BONDS_HOME, "annexe", "agents"),

  /** Banque de design, motion et fonds (pièces à copier dans les sites) : banque/CONVENTIONS.md. */
  banque: join(BONDS_HOME, "banque"),
  banqueRegistreJs: join(BONDS_HOME, "banque", "registre.js"),
  banqueRegistreJson: join(BONDS_HOME, "banque", "registre.json"),

  /** Interface locale (npm run interface) : serveur node:http + page de l'archipel. */
  interface: join(BONDS_HOME, "interface"),
  interfacePublic: join(BONDS_HOME, "interface", "public"),
  /** Cache des vignettes réduites (git-ignoré, se reconstruit seul). */
  interfaceCache: join(BONDS_HOME, "interface", ".cache"),

  /** File des missions choisies dans la galaxie, lues par /bonds pilote (git-ignorée). */
  pilotage: join(BONDS_HOME, "pilotage"),
  pilotageDemandes: join(BONDS_HOME, "pilotage", "demandes.json"),

  veille: join(BONDS_HOME, "veille"),
  veilleSources: join(BONDS_HOME, "veille", "sources"),
  veilleCandidats: join(BONDS_HOME, "veille", "candidats"),
  veilleState: join(BONDS_HOME, "veille", "state.json"),
  veilleSeen: join(BONDS_HOME, "veille", "seen.json"),
  veilleRejets: join(BONDS_HOME, "veille", "rejets.json"),

  skillSrc: join(BONDS_HOME, "skill", "bonds"),
  /** Emplacement global du skill /bonds (visible dans toutes les sessions Claude Code). */
  claudeSkills: join(HOME, ".claude", "skills"),
  claudeSkillBonds: join(HOME, ".claude", "skills", "bonds"),

  /** Maillon, outil à part (ADR 0003) : jamais de chemin en dur, MAILLON_HOME ou ce pointeur. */
  maillon: {
    pointeur: join(HOME, ".claude", "skills", "maillon", "maillon.home.txt"),
    /** Données de Maillon (jeton-api, base) : MAILLON_DATA, sinon %LOCALAPPDATA%\Maillon. */
    donnees: process.env.MAILLON_DATA
      ? resolve(process.env.MAILLON_DATA)
      : join(process.env.LOCALAPPDATA || join(HOME, "AppData", "Local"), "Maillon"),
  },

  /** Sources de la migration depuis Second (lecture seule). */
  second: {
    repo: join(DESKTOP, "Second"),
    repoSkills: join(DESKTOP, "Second", ".claude", "skills"),
    repoAgents: join(DESKTOP, "Second", ".claude", "agents"),
    workersTs: join(DESKTOP, "Second", "packages", "core", "src", "provision", "workers.ts"),
    hub: join(HOME, ".second"),
    hubSkills: join(HOME, ".second", "skills"),
    hubMcp: join(HOME, ".second", "mcp", "servers.json"),
    hubResources: join(HOME, ".second", "resources"),
  },
  desktop: DESKTOP,
  /** Vault Obsidian d'Hugo : la passation entre sessions de chaque projet (BONDS_VAULT surchargeable). */
  vault: process.env.BONDS_VAULT ? resolve(process.env.BONDS_VAULT) : join(DESKTOP, "ObidianVault"),
};

/** Nom du sidecar de métadonnées d'un skill (dans son dossier). */
export const SKILL_META = "bonds.meta.json";

/** Sidecar d'un agent ou d'un design-md : `<id>.meta.json` à côté de `<id>.md`. */
export const metaFor = (mdPath) => mdPath.replace(/\.md$/i, ".meta.json");
