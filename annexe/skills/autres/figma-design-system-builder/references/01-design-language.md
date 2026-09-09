# 01 — Design language

Read this before Phase 1. It decides how the system *looks and moves*, which in
turn decides what the elevation and motion tokens have to contain. Everything
here is a design position, not a style copy: the point is a coherent language,
not a visual imitation of any one vendor system.

## 1. Where the influences come from and what we take

Take the principle, leave the skin.

**Clarity, deference, depth (Apple HIG).** Content outranks decoration. The
interface should not compete with what the user is reading or doing.

- Large size step between headings and body text so hierarchy is legible before
  anything is read.
- Separate regions with negative space first, a border second, a shadow third.
  A border that could be a gap should be a gap.
- Continuous, generous corner radius used consistently, so shape reads as one
  handwriting rather than a mix of styles.
- Translucency and blur only for genuine layer relationships (a bar over
  scrolling content). Never for decoration, and never where it costs contrast.

**Elevation as tone plus shadow (Material 3).** A raised surface is not only
casting a shadow; its own tone changes. See §2 for the exact model, including
the correction that tonal elevation only works in one direction per mode.

**Motion as physics, not garnish (Material 3 + Fluent).** Duration and easing
follow the size and the origin of the thing moving. See §3.

**Depth vocabulary and restraint (Fluent 2).** A small, fixed set of elevation
levels with defined meanings, rather than shadows invented per component.

## 2. Elevation

Six levels. Each has one job; do not invent level 6.

| Level | Meaning | Y offset | Blur | Spread | Opacity |
|---|---|---:|---:|---:|---:|
| 0 | Flat, in-flow content | 0 | 0 | 0 | 0% |
| 1 | Card at rest | 1 | 2 | 0 | 8% |
| 2 | Card hover, dropdown | 2 | 4 | 0 | 10% |
| 3 | Navigation bar, app bar | 4 | 8 | 0 | 12% |
| 4 | Modal, dialog | 8 | 16 | 0 | 14% |
| 5 | Tooltip, popover | 12 | 24 | 0 | 16% |

Rules:

1. Blur is twice the Y offset. Keep that relationship if you rescale.
2. Never exceed 24% shadow opacity. Heavier shadows are the single most common
   way a system starts to look like a cheap clone.
3. Shadow colour comes from `overlay/shadow/*`, one token per level, never a
   solid grey and never a hand-typed rgba string. Dark mode needs heavier alpha
   than Light for the same perceived depth.
4. **Tonal elevation is mode-dependent.** In Dark mode a raised surface gets
   lighter (`surface/canvas` → `surface/default` → `surface/raised` already
   encodes this: `base/100` → `base/90` → `base/80`). In Light mode the canvas
   is already white, so a raised surface cannot get lighter. In Light mode,
   depth comes from shadow plus, where needed, `border/default`; the canvas may
   be pushed down instead (`surface/sunken`) to make cards read as raised.
   Applying "+2–4% brightness per level" in Light mode is impossible and must
   not be attempted.
5. Elevation and z-order are separate concerns. Two things can share level 4 and
   still stack; stacking order lives in `dimension/z/*` (see `04`).
6. A component does not choose its own elevation for decoration. Elevation
   communicates layer relationship: resting, floating, overlay.

## 3. Motion

| Category | Examples | Duration |
|---|---|---|
| Micro | hover, toggle, checkbox mark, ripple | 100–150 ms |
| Standard | dropdown, expand/collapse, tooltip, snackbar | 200–300 ms |
| Layout | page transition, drawer, modal, shared-element | 300–400 ms |

Never exceed 500 ms for interface motion.

| Easing token | Curve | Use |
|---|---|---|
| `motion/easing/entrance` | `cubic-bezier(0, 0, 0.2, 1)` | Element entering the screen |
| `motion/easing/exit` | `cubic-bezier(0.4, 0, 1, 1)` | Element leaving the screen |
| `motion/easing/standard` | `cubic-bezier(0.4, 0, 0.2, 1)` | Move and resize in place |
| `motion/easing/emphasis` | `cubic-bezier(0.2, 0, 0, 1)` | Large shared-element transitions |

Rules:

1. Direction carries meaning: an element appears from the side of the action
   that produced it. A dropdown grows from its trigger, a right drawer enters
   from the right.
2. Modals fade in and scale from 0.95 to 1.0. Never scale from 0 and never
   animate width/height of a dialog.
3. Motion is navigation, not decoration. If removing an animation loses no
   information about where something came from or went, remove it.
4. **Reduced motion is a first-class state, not a fallback.** Every motion token
   has a reduced-motion behaviour: transforms and parallax are removed, opacity
   changes are kept at ≤100 ms. Document this next to the motion tokens; a
   design system that only defines the full-motion path will ship a broken
   `prefers-reduced-motion` experience.
5. Figma cannot express real easing curves as variables. Store durations as
   number variables in `06_Motion`, store easing curves as string variables (or
   as documented text on the Motion page if string variables are unavailable in
   the target file), and treat the Motion page as the source of truth engineers
   read.

## 4. Density and calm

1. One default density. Additional densities (`Comfortable`, `Medium`,
   `Compact`) exist only where data volume genuinely requires them — Table rows
   are the main real case.
2. Density changes padding and row height. It never changes font size below the
   documented minimum, and never below the minimum target size.
3. Avoid continuous animation, auto-advancing content, and attention-seeking
   colour in ambient interface areas. Status colour is for status.

## 5. Designing for machine readers as well as people

Interfaces are increasingly parsed by assistive technology and by agents. That
does not change the visual language, but it does change what counts as done:

1. Every meaningful state has a non-colour carrier — text, icon, position, or an
   explicit indicator. This is also what makes a screen machine-readable.
2. Component and variant names are semantic (`State=Focus`, not `Blue border`),
   because those names travel into code and into generated UI.
3. Every variable carries a code syntax value, so the token name a designer sees
   and the token an engineer or generator uses are the same name.
4. Structure (layer order, grouping, naming) matches reading and keyboard order.
   A visually correct frame with scrambled layer order is not finished.
