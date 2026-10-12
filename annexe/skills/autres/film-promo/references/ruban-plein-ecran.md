# Ruban d'aperçu et lecteur plein écran

Composant React (Next.js App Router, Tailwind v4) en ligne sur rush-pilot.com depuis le 12/10/2026.
Il a remplacé un petit lien « Watch the video » que personne ne voyait.

## Ce qu'il fait

- **Ruban** : bouton pleine largeur de colonne, vignette 16:9 de 208 px (140 px sous 420 px de
  large) qui joue une boucle muette de 6 s, petit rond orange avec un triangle de lecture dans le
  coin, titre et sous-titre à droite. Posé en tête de la colonne droite du hero, au-dessus du
  contenu existant (là où l'œil arrive après le titre).
- **Ouverture** : `<dialog>` modal plein écran. Technique FLIP : la scène finale est mesurée, puis
  animée depuis la position et la taille de la vignette (`translate` + `scale`, origine en haut à
  gauche) en 620 ms avec la courbe tiroir `cubic-bezier(0.32, 0.72, 0, 1)` ; le fond sombre arrive
  en fondu (420 ms), le titre et la croix 380 ms plus tard. La vignette passe à `opacity: 0`
  pendant ce temps pour donner l'illusion qu'elle s'envole.
- **Fermeture** (croix, Échap via `onCancel` + `preventDefault`, clic sur le fond) : animation
  inverse en 460 ms, puis `close()`, annulation des animations, retour du focus au ruban.
- **Mouvement réduit** : simple fondu, pas d'agrandissement, pas de boucle d'aperçu.
- **Poids** : l'aperçu (environ 50 Ko) se charge après `load` via `requestIdleCallback` et ne joue
  que visible (`IntersectionObserver`) ; le film n'est demandé qu'au clic (source posée à
  l'ouverture, `preload="none"`). Le défilement de la page est bloqué pendant la lecture.

## Adapter

- Fichiers attendus dans `public/video/` : `<nom>-promo.mp4`, `<nom>-promo-poster.webp`,
  `<nom>-preview.mp4`, `<nom>-preview-poster.webp` (voir la section ffmpeg du SKILL).
- Les textes viennent des fichiers de contenu du site (`open`, `sub`, `title`, `close`, `note`) ;
  `note` est la description du film pour les lecteurs d'écran.
- `PlayIcon` et `CloseIcon` sont les icônes maison du projet : en prévoir l'équivalent.
- Le CSS va dans la feuille globale ; avec Tailwind v4, le mettre dans `@layer components` (retour
  R2 de `docs/RETOURS.md`).

## Composant

```tsx
"use client";

import { useEffect, useRef } from "react";
import { CloseIcon, PlayIcon } from "@/components/site/icons";
import type { LandingCopy } from "@/content/landing";

const FILM = "/video/rushpilot-promo.mp4";
const FILM_POSTER = "/video/rushpilot-promo-poster.webp";
const PREVIEW = "/video/rushpilot-preview.mp4";
const PREVIEW_POSTER = "/video/rushpilot-preview-poster.webp";

// Courbe « tiroir » (iOS) pour l'agrandissement : départ franc, arrivée très douce.
const EASE_DRAWER = "cubic-bezier(0.32, 0.72, 0, 1)";
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Ruban d'aperçu du film de présentation : une vignette vivante (boucle muette de 6 s, 48 Ko,
 * chargée après la page) et deux lignes de texte. Au clic, la vignette s'agrandit jusqu'à remplir
 * l'écran sur fond marine (technique FLIP : on anime depuis la place de la vignette vers la place
 * finale), puis le film complet démarre. Rien ne se lance sans le clic du visiteur.
 */
export function FilmRibbon({ copy }: { copy: LandingCopy["ui"]["hero"]["video"] }) {
  const thumb = useRef<HTMLSpanElement>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const chrome = useRef<HTMLDivElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const closing = useRef(false);

  // Aperçu : chargé une fois la page prête, lu seulement quand il est visible, jamais si le
  // visiteur limite les animations ou ses données.
  useEffect(() => {
    const v = preview.current;
    if (!v) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (reducedMotion() || conn?.saveData) return;
    let io: IntersectionObserver | undefined;
    const start = () => {
      v.src = PREVIEW;
      io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()));
      io.observe(v);
    };
    const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(start, { timeout: 3000 }) : setTimeout(start, 1500));
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });
    return () => io?.disconnect();
  }, []);

  /** Transformation qui ramène la scène finale sur la vignette. */
  const fromThumb = () => {
    const a = thumb.current!.getBoundingClientRect();
    const b = stage.current!.getBoundingClientRect();
    return `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})`;
  };

  const open = () => {
    const d = dialog.current;
    const v = film.current;
    if (!d || !v || d.open) return;
    opener.current = document.activeElement as HTMLElement | null;
    if (!v.getAttribute("src")) {
      v.poster = FILM_POSTER;
      v.src = FILM;
    }
    v.currentTime = 0;
    document.documentElement.style.overflow = "hidden";
    d.showModal();
    v.play().catch(() => {});

    if (reducedMotion()) {
      d.animate({ opacity: [0, 1] }, { duration: 200, easing: "ease" });
      return;
    }
    thumb.current!.style.opacity = "0";
    stage.current!.animate({ transform: [fromThumb(), "none"], borderRadius: ["14px", "20px"] }, { duration: 620, easing: EASE_DRAWER });
    backdrop.current!.animate({ opacity: [0, 1] }, { duration: 420, easing: EASE_OUT });
    chrome.current!.animate({ opacity: [0, 1] }, { duration: 300, delay: 380, easing: EASE_OUT, fill: "backwards" });
  };

  const close = async () => {
    const d = dialog.current;
    if (!d?.open || closing.current) return;
    closing.current = true;
    film.current?.pause();
    if (!reducedMotion()) {
      chrome.current!.animate({ opacity: [1, 0] }, { duration: 150, fill: "forwards" });
      backdrop.current!.animate({ opacity: [1, 0] }, { duration: 380, delay: 80, easing: EASE_OUT, fill: "forwards" });
      await stage.current!.animate({ transform: ["none", fromThumb()], borderRadius: ["20px", "14px"] }, { duration: 460, easing: EASE_DRAWER, fill: "forwards" }).finished;
    } else {
      await d.animate({ opacity: [1, 0] }, { duration: 160, fill: "forwards" }).finished;
    }
    d.close();
    for (const el of [stage.current, backdrop.current, chrome.current, d]) el?.getAnimations().forEach((a) => a.cancel());
    thumb.current!.style.opacity = "";
    document.documentElement.style.overflow = "";
    closing.current = false;
    opener.current?.focus();
  };

  return (
    <>
      <button type="button" onClick={open} className="film-ribbon group" aria-haspopup="dialog">
        <span ref={thumb} className="film-ribbon-thumb">
          <video
            ref={preview}
            poster={PREVIEW_POSTER}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
            tabIndex={-1}
            width={480}
            height={270}
          />
          <span className="film-ribbon-play" aria-hidden="true">
            <PlayIcon size={12} />
          </span>
        </span>
        <span className="flex min-w-0 flex-col items-start text-left">
          <span className="text-[15px] font-semibold text-white">{copy.open}</span>
          <span className="mt-0.5 text-[13px] text-ink-3">{copy.sub}</span>
        </span>
      </button>

      <dialog
        ref={dialog}
        className="rp-film"
        aria-labelledby="film-title"
        aria-describedby="film-desc"
        onCancel={(e) => {
          // Échap : on joue l'animation de fermeture au lieu de la fermeture sèche du navigateur.
          e.preventDefault();
          close();
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget || e.target === backdrop.current) close();
        }}
      >
        <div ref={backdrop} className="rp-film-backdrop" />
        <div ref={chrome} className="rp-film-chrome">
          <h2 id="film-title" className="font-display text-[20px] text-white sm:text-[24px]">
            {copy.title}
          </h2>
          <button
            type="button"
            onClick={close}
            className="inline-flex size-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            aria-label={copy.close}
          >
            <CloseIcon size={18} />
          </button>
        </div>
        <div ref={stage} className="rp-film-stage">
          <video ref={film} controls playsInline muted preload="none" width={1920} height={1080} aria-describedby="film-desc" />
        </div>
        <p id="film-desc" className="sr-only">
          {copy.note}
        </p>
      </dialog>
    </>
  );
}
```

## CSS

```css
/* Film de présentation : ruban d'aperçu dans le hero, puis lecteur qui remplit l'écran. */
.film-ribbon {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 16px;
  max-width: 100%;
  padding: 8px 22px 8px 8px;
  border: 1px solid rgb(255 255 255 / 0.12);
  border-radius: 20px;
  background: rgb(255 255 255 / 0.06);
  transition: background-color 0.2s ease, border-color 0.2s ease;
}
.film-ribbon:focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: 3px;
}
.film-ribbon-thumb {
  position: relative;
  flex: none;
  width: 208px;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: 14px;
  background: #1e293b;
  box-shadow: 0 12px 26px -14px rgb(0 0 0 / 0.7);
}
.film-ribbon-thumb video {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s cubic-bezier(0.23, 1, 0.32, 1);
}
.film-ribbon-play {
  position: absolute;
  left: 8px;
  bottom: 8px;
  display: inline-flex;
  width: 26px;
  height: 26px;
  align-items: center;
  justify-content: center;
  padding-left: 2px;
  border-radius: 999px;
  background: var(--accent);
  color: #0f172a;
}
@media (hover: hover) and (pointer: fine) {
  .film-ribbon:hover {
    background: rgb(255 255 255 / 0.1);
    border-color: rgb(255 255 255 / 0.24);
  }
  .film-ribbon:hover .film-ribbon-thumb video {
    transform: scale(1.04);
  }
}
@media (max-width: 420px) {
  .film-ribbon-thumb {
    width: 140px;
  }
}

dialog.rp-film {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100dvh;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  overflow: hidden;
}
dialog.rp-film::backdrop {
  background: transparent;
}
.rp-film-backdrop {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(60% 55% at 85% 0%, rgb(255 122 69 / 0.16), rgb(255 122 69 / 0) 70%),
    #0b1120;
}
.rp-film-chrome {
  position: absolute;
  inset: 0 0 auto;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 20px;
}
/* Plus grande taille 16:9 qui tient dans l'écran, sous la barre du titre. */
.rp-film-stage {
  position: absolute;
  inset: 0;
  margin: auto;
  width: min(calc(100vw - 32px), calc((100dvh - 168px) * 16 / 9));
  height: min(calc((100vw - 32px) * 9 / 16), calc(100dvh - 168px));
  overflow: hidden;
  border-radius: 20px;
  background: #0f172a;
  box-shadow: 0 40px 100px -30px rgb(0 0 0 / 0.75);
  transform-origin: 0 0;
}
.rp-film-stage video {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
```
