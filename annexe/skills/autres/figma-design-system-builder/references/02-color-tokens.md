# 02 — Colour tokens

Two layers, two collections. Primitives hold raw values. Semantic tokens hold
meaning and are the only thing allowed on a product screen.

```text
01_Primitives   raw colour ramps, one mode, never used directly in a design
02_ColorTokens  semantic roles, Light + Dark modes, every value an alias
```

## 1. The primitive scale

```text
120  110  100  95  90  85  80  75  70  65  60  55  50  45  40  35  30  25  20  15  10  5  3  white
```

Contract:

- `100` is the source colour the user supplied. It is the anchor, not the
  midpoint.
- `110` is darker than `100`. It is the hover / stronger-emphasis step.
- `120` is darker than `110`. It is the pressed / strongest step.
- `95` down to `3` get **progressively lighter and lower in emphasis**. `3` is a
  near-white tint of the source hue. (The source phrasing "lower the brightness"
  described this backwards — the ramp below 100 goes up in lightness, not down.)
- `white` is pure `#FFFFFF` and always exists, whatever the user picked.
- Chroma tapers along the light half so `5` and `3` read as tinted paper rather
  than as a pastel accent.

Generate the ramp with `scripts/generate_palette.py`, never by hand and never by
asking a model to invent hex values. It interpolates in OKLab so steps are
perceptually even, clamps every result into sRGB, and audits the contrast of the
semantic pairs below before a single variable is created.

### Primitive families

```text
color/base/*             surfaces, text, borders, dividers
color/brand/*            actions, links, focus, brand emphasis
color/system/success/*
color/system/warning/*
color/system/error/*
color/alpha/black/{4,8,10,12,14,16,24,40,60}
color/alpha/white/{4,8,12,16,24}
```

The `color/alpha/*` groups are flat black and white at fixed opacities. They are
required — scrims, shadows and ghost-button hover states cannot be expressed by
a solid ramp — and they are the mechanism for adding tinted dark status surfaces
later without renaming anything.

If the product wants success to follow the brand hue, alias
`color/system/success/*` to `color/brand/*`. Keep the semantic roles separate
even when the values are identical, so the two can diverge later without a
rename.

Primitives are never assigned in a product screen. They have exactly one
consumer: the semantic collection.

### One-mode rule

`01_Primitives` has a single mode. Light and Dark differ in *which primitive a
semantic token points at*, not in what a primitive is. Two modes in the
primitive collection is the fastest way to make a theme impossible to reason
about.

## 2. Dark-mode limitation to respect

The ramp gets **lighter** below `100`. So `error/10`, `warning/10` and
`brand/10` are pale tints: correct as subtle surfaces in Light mode, wrong as
backgrounds in a dark UI.

Do not map Dark `surface/*-subtle` to `system/*/10`, `/5` or `/3`. Use a neutral
dark surface and carry the status in text, icon and border:

```text
Dark  surface/success-subtle → color/base/80
Dark  surface/warning-subtle → color/base/80
Dark  surface/error-subtle   → color/base/80
```

This is deliberate. It avoids a glaring red or orange card in Dark mode and
keeps the status text readable. Once tinted dark statuses are wanted, build them
by layering `color/alpha/*` over the neutral surface — do not change the
semantic names.

## 3. Text

Figma scope: `TEXT_FILL`.

| Token | Light alias | Dark alias | Use |
|---|---|---|---|
| `text/primary` | `base/100` | `base/3` | Main readable text |
| `text/secondary` | `base/80` | `base/20` | Supporting text |
| `text/tertiary` | `base/60` | `base/30` | Metadata, low emphasis |
| `text/disabled` | `base/40` | `base/60` | Text in a genuinely disabled control |
| `text/placeholder` | `base/60` | `base/30` | Input placeholder |
| `text/link` | `brand/100` | `brand/40` | Link text |
| `text/brand` | `brand/100` | `brand/40` | Brand-coloured text that is not a link |
| `text/success` | `success/110` | `success/40` | Positive status text |
| `text/warning` | `warning/120` | `warning/40` | Warning status text |
| `text/error` | `error/110` | `error/40` | Error / destructive status text |
| `text/inverse` | `base/white` | `base/white` | Content on an explicitly dark surface |
| `text/on-brand` | `base/white` | `base/white` | Text on `surface/brand` |
| `text/on-success` | `base/white` | `base/white` | Text on `surface/success` |
| `text/on-warning` | `base/100` | `base/100` | Text on the solid warning surface |
| `text/on-error` | `base/white` | `base/white` | Text on `surface/error` |

Notes:

- Light status text uses the `110`/`120` steps rather than `100`, because status
  text frequently sits on its own `*-subtle` tint, and `100` on `10` usually
  lands just under 4.5:1. The generator audits both placements.
- `text/on-warning` is deliberately dark, not white. Warning hues are light;
  white on them fails. Validate after the user's warning colour is generated.
- `text/link-visited` exists only if the product genuinely renders a distinct
  visited state. `Cell / Link` has a `Visited` variant, so if you build that
  variant you must create this token; if you drop the variant, drop the token.

## 4. Icons

Figma scopes: `FRAME_FILL`, `SHAPE_FILL`.

Keep icons as their own group even where aliases match text. The scopes are what
stop someone filling a frame with a text colour.

| Token | Light alias | Dark alias |
|---|---|---|
| `icon/primary` | `base/100` | `base/3` |
| `icon/secondary` | `base/80` | `base/20` |
| `icon/tertiary` | `base/60` | `base/30` |
| `icon/disabled` | `base/40` | `base/60` |
| `icon/brand` | `brand/100` | `brand/40` |
| `icon/link` | `brand/100` | `brand/40` |
| `icon/success` | `success/110` | `success/40` |
| `icon/warning` | `warning/120` | `warning/40` |
| `icon/error` | `error/110` | `error/40` |
| `icon/inverse` | `base/white` | `base/white` |
| `icon/on-brand` | `base/white` | `base/white` |
| `icon/on-success` | `base/white` | `base/white` |
| `icon/on-warning` | `base/100` | `base/100` |
| `icon/on-error` | `base/white` | `base/white` |

## 5. Surfaces

Figma scopes: `FRAME_FILL`, `SHAPE_FILL`.

| Token | Light alias | Dark alias | Use |
|---|---|---|---|
| `surface/canvas` | `base/white` | `base/100` | App or page background |
| `surface/default` | `base/white` | `base/90` | Card, panel, input background |
| `surface/raised` | `base/white` | `base/80` | Modal, dropdown, popover |
| `surface/sunken` | `base/3` | `base/110` | Recessed area or nested section |
| `surface/disabled` | `base/20` | `base/90` | Disabled control background |
| `surface/inverse` | `base/100` | `base/white` | Deliberately inverted context |
| `surface/brand` | `brand/100` | `brand/100` | Solid brand surface |
| `surface/brand-subtle` | `brand/5` | `base/80` | Low-emphasis brand background |
| `surface/success` | `success/100` | `success/100` | Solid success surface |
| `surface/success-subtle` | `success/10` | `base/80` | Success alert, tag, inline status |
| `surface/warning` | `warning/100` | `warning/100` | Solid warning surface |
| `surface/warning-subtle` | `warning/10` | `base/80` | Warning alert, tag, inline status |
| `surface/error` | `error/100` | `error/100` | Solid error surface |
| `surface/error-subtle` | `error/10` | `base/80` | Error alert, tag, inline status |

Rules:

- Dark `surface/sunken` uses `base/110`, one step darker than the canvas.
  Pointing it at `base/100` would make it identical to `surface/canvas`, which
  removes the only reason the token exists.
- In Light mode `canvas`, `default` and `raised` are all white by design.
  Separation there comes from elevation and border, not from tone (see `01` §2).
- Do not create generic `surface/primary` / `secondary` / `tertiary`.
  `canvas / default / raised / sunken` says what it means.
- `surface/*-hover` and `surface/*-pressed` do not exist. Interactive states
  live in `action/*`.
- `surface/inverse` means a change of context. It is not "the dark-mode version
  of a normal surface".
- A status surface is not presumed interactive. An error alert is not a button.

## 6. Overlays

Figma scopes: `FRAME_FILL`, `SHAPE_FILL`.

| Token | Light alias | Dark alias | Use |
|---|---|---|---|
| `overlay/scrim` | `alpha/black/40` | `alpha/black/60` | Behind Modal and Drawer |
| `overlay/hover` | `alpha/black/4` | `alpha/white/8` | Ghost / tertiary control hover |
| `overlay/pressed` | `alpha/black/8` | `alpha/white/12` | Ghost / tertiary control pressed |
| `overlay/selected` | `alpha/black/8` | `alpha/white/12` | Selected row or list item wash |
| `overlay/shadow/1` | `alpha/black/8` | `alpha/black/24` | Colour of `elevation/1` |
| `overlay/shadow/2` | `alpha/black/10` | `alpha/black/24` | Colour of `elevation/2` |
| `overlay/shadow/3` | `alpha/black/12` | `alpha/black/40` | Colour of `elevation/3` |
| `overlay/shadow/4` | `alpha/black/14` | `alpha/black/40` | Colour of `elevation/4` |
| `overlay/shadow/5` | `alpha/black/16` | `alpha/black/60` | Colour of `elevation/5` |

Without this group, Modal, Drawer, ghost buttons and table row selection have no
legal token and someone will hand-type an rgba value. That is why it is here.

Shadows are split per level because a Figma effect's colour carries its own
alpha. One shared shadow token cannot give `elevation/1` 8% and `elevation/5`
16%, so each level binds its own. Dark mode uses heavier shadows because a
low-alpha black over a dark surface is invisible.

## 7. Borders and focus

Figma scope: `STROKE`.

| Token | Light alias | Dark alias | Use |
|---|---|---|---|
| `border/subtle` | `base/5` | `base/90` | Quiet separator, hairline card outline |
| `border/default` | `base/10` | `base/80` | Standard container outline |
| `border/interactive` | `base/50` | `base/50` | Boundary that identifies a control |
| `border/strong` | `base/20` | `base/70` | Stronger separation, selected non-focus |
| `border/disabled` | `base/10` | `base/90` | Disabled control border |
| `border/focus` | `brand/100` | `brand/40` | Focus ring |
| `border/brand` | `brand/100` | `brand/70` | Brand outlined element |
| `border/success` | `success/100` | `success/70` | Success border |
| `border/success-subtle` | `success/40` | `success/100` | Success container outline |
| `border/warning` | `warning/100` | `warning/90` | Warning border |
| `border/warning-subtle` | `warning/40` | `warning/120` | Warning container outline |
| `border/error` | `error/100` | `error/90` | Error border |
| `border/error-subtle` | `error/40` | `error/120` | Error container outline |
| `border/inverse` | `base/white` | `base/white` | Border on a solid dark surface |

`border/interactive` is an addition to the original map and it carries a real
obligation. WCAG 1.4.11 requires 3:1 for the visual information needed to
identify a control. `border/subtle` and `border/default` sit near 1.2:1 against
white — fine as decoration, not fine as the only thing that says "this is an
input". So:

- If a control is identifiable another way (its own fill differs from the page,
  or it carries a label and an icon), `border/default` is allowed.
- If the border is the only thing marking the control, use
  `border/interactive`.
- Focus rings always use `border/focus` and must clear 3:1 against **both** the
  control surface and the surrounding surface.

## 8. Actions

This is the only home for interactive state colour. Scopes vary by role inside
the group — see the note below the table.

| Token | Light alias | Dark alias |
|---|---|---|
| `action/primary/background/default` | `brand/100` | `brand/100` |
| `action/primary/background/hover` | `brand/110` | `brand/110` |
| `action/primary/background/pressed` | `brand/120` | `brand/120` |
| `action/primary/foreground/default` | `base/white` | `base/white` |
| `action/destructive/background/default` | `error/100` | `error/100` |
| `action/destructive/background/hover` | `error/110` | `error/110` |
| `action/destructive/background/pressed` | `error/120` | `error/120` |
| `action/destructive/foreground/default` | `base/white` | `base/white` |
| `action/secondary/background/default` | `base/white` | `base/80` |
| `action/secondary/background/hover` | `brand/5` | `base/75` |
| `action/secondary/background/pressed` | `brand/10` | `base/70` |
| `action/secondary/foreground/default` | `brand/100` | `brand/40` |
| `action/secondary/foreground/hover` | `brand/110` | `brand/70` |
| `action/secondary/foreground/pressed` | `brand/120` | `brand/80` |
| `action/tertiary/background/hover` | `overlay/hover` | `overlay/hover` |
| `action/tertiary/background/pressed` | `overlay/pressed` | `overlay/pressed` |
| `action/tertiary/foreground/default` | `brand/100` | `brand/40` |
| `action/background/disabled` | `base/20` | `base/90` |
| `action/foreground/disabled` | `base/50` | `base/60` |

Scopes differ inside this group: `background/*` uses `FRAME_FILL` and
`SHAPE_FILL`; `foreground/*` uses `TEXT_FILL`, `FRAME_FILL` and `SHAPE_FILL`,
because a foreground token colours both the label and the icon of a control.

Disabled is shared across all four types rather than duplicated per type. Every
button, whatever its Type, disables the same way — one token, one behaviour, one
place to change it.

Rules:

- A component token may alias an `action/*` token. It must not skip past it to a
  primitive.
- Secondary hover in Light mode tints the surface rather than darkening it,
  because the resting surface is already white.
- `action/tertiary/*` deliberately aliases the overlay group: a ghost control has
  no background until it is interacted with, and it must work over any surface.

## 9. Build and validation order

1. Run `scripts/generate_palette.py` with the user's colours. Read the warnings
   and the audit table before anything else.
2. Resolve every `FAIL` with the user. The two acceptable resolutions are:
   adjust the source colour, or step one token darker/lighter (for example
   `text/tertiary` from `base/60` to `base/65`). Record which you chose.
3. Create `01_Primitives` with one mode, including the alpha groups.
4. Create `02_ColorTokens` with Light and Dark modes.
5. Set Light aliases, then Dark aliases. Every semantic value is an alias; a
   semantic token holding a raw hex is a bug.
6. Set scopes on every token as listed per group above. Never `ALL_SCOPES`.
7. Set code syntax on every token so the Figma name and the code name match.
8. Re-run the audit against the final values and attach the report to the
   Foundations documentation page.

The scale structure does not guarantee WCAG contrast for an arbitrary hue.
Step 2 is not optional.
