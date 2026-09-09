# 04 — Dimension, elevation and motion tokens

Collection `03_Dimensions`, one mode, number variables. Plus the effect styles
for elevation and the `05_Motion` collection.

The original brief called this collection "spacing tokens for fonts and
distances". Font numbers do not live here — they are in `04_Typography`. This
collection holds every non-typographic number in the system, which is what the
component rules actually need: they repeatedly require height, icon-size,
border-width and target-size variables that a spacing-only collection cannot
supply.

## 1. The numeric scale

One shared value set, used by radius, inner spacing and gap:

```text
0  2  4  6  8  10  12  16  18  20  22  24  28  32  36  40  44  48
52  56  60  64  72  80  96  104  160  240
```

Groups:

```text
radius/*            0 … 48 from the scale, plus radius/full
space/inner/*       full scale — padding inside a component
space/between/*     full scale — gap between siblings, section rhythm
```

- `radius/full` = `10000`. It is the pill/circle token. Never type `999`,
  `9999` or `50%` into a component.
- Radii above 48 are not created. A card does not need a 104 px corner, and an
  unused token is a token someone will misuse.
- Inner and outer spacing are separate groups even though the numbers are
  identical. That separation is what makes "the component owns its padding, the
  parent owns the gap" enforceable rather than a suggestion.

Scopes: `radius/*` → `CORNER_RADIUS`. `space/*` → `GAP` and `WIDTH_HEIGHT` only
where a spacer dimension is genuinely needed.

## 2. Control sizes

Scope: `WIDTH_HEIGHT`.

| Token | Value | Applies to |
|---|---:|---|
| `size/control/xlarge` | 48 | Button, Input, Dropdown, Search, Date field |
| `size/control/large` | 40 | " |
| `size/control/medium` | 32 | " |
| `size/control/small` | 28 | " |
| `size/control/xsmall` | 24 | " |

These are the heights the component rules require. Every control at a given size
must be exactly this tall, so a Button and an Input sit on the same baseline in
a form row.

## 3. Icon sizes

Scope: `WIDTH_HEIGHT`.

| Token | Value |
|---|---:|
| `size/icon/xsmall` | 12 |
| `size/icon/small` | 16 |
| `size/icon/medium` | 20 |
| `size/icon/large` | 24 |
| `size/icon/xlarge` | 32 |

Pairing with control size, so an icon never out-shouts its label:

| Control size | Icon size |
|---|---|
| Xlarge (48) | `size/icon/large` (24) |
| Large (40) | `size/icon/medium` (20) |
| Medium (32) | `size/icon/small` (16) |
| Small (28) | `size/icon/small` (16) |
| Xsmall (24) | `size/icon/xsmall` (12) |

## 4. Target size

Scope: `WIDTH_HEIGHT`.

| Token | Value | Meaning |
|---|---:|---|
| `size/target/minimum` | 24 | Absolute floor for any pointer target |
| `size/target/comfortable` | 44 | Default for touch layouts |

WCAG 2.2 AA (2.5.8 Target Size, Minimum) requires 24×24 CSS px unless an
exception applies. That makes `size/control/xsmall` exactly the floor: a 24 px
icon-only button is legal and has no margin for error. Rules:

1. Any control smaller than 24 px visually — a Checkbox mark, a Slider thumb, a
   tag remove icon — carries a transparent hit area of at least
   `size/target/minimum`.
2. On touch-first layouts, use `size/target/comfortable`.
3. Two adjacent targets that are both at the minimum need spacing between them;
   do not rely on the exception for inline targets unless it genuinely applies.

## 5. Border width

Scope: `STROKE_FLOAT`.

| Token | Value | Use |
|---|---:|---|
| `border-width/none` | 0 | |
| `border-width/thin` | 1 | Default control and container border |
| `border-width/thick` | 2 | Selected state, emphasis outline |
| `border-width/focus` | 2 | Focus ring thickness |
| `border-width/focus-offset` | 2 | Gap between control edge and focus ring |

A focus ring drawn as an inner 1 px border is not a focus ring. Use thickness
plus offset so it stays visible against both the control and the page.

## 6. Layout

Scope: `WIDTH_HEIGHT` / `GAP`.

| Token | Value | Use |
|---|---:|---|
| `layout/page-padding/mobile` | 16 | Page gutter |
| `layout/page-padding/tablet` | 24 | " |
| `layout/page-padding/desktop` | 32 | " |
| `layout/max-width/prose` | 720 | Reading column |
| `layout/max-width/form` | 480 | Centred auth / single-column form |
| `layout/max-width/content` | 1200 | Main content region |
| `layout/grid/columns-desktop` | 12 | |
| `layout/grid/columns-tablet` | 8 | |
| `layout/grid/columns-mobile` | 4 | |
| `layout/grid/gutter` | 24 | |

Breakpoints and the frame widths to design at:

| Viewport | Range | Design frame |
|---|---|---:|
| Mobile | < 640 | 390 |
| Tablet | 640 – 1023 | 834 |
| Desktop | ≥ 1024 | 1440 |

## 7. Stacking order

Scope: none (documentation values, consumed by engineering).

| Token | Value | Layer |
|---|---:|---|
| `z/base` | 0 | Page content |
| `z/sticky` | 100 | Sticky table header, sticky section header |
| `z/navigation` | 200 | App bar, sidebar |
| `z/dropdown` | 300 | Dropdown list, menu, date overlay |
| `z/scrim` | 400 | Modal and Drawer scrim |
| `z/dialog` | 500 | Modal, Drawer panel |
| `z/toast` | 600 | Toast, snackbar |
| `z/tooltip` | 700 | Tooltip, popover |

Elevation and stacking order are different questions. A tooltip and a modal can
both be visually "high" while only one of them is allowed on top.

## 8. Elevation effect styles

Create as Figma **effect styles**. Each binds its colour to its own
`overlay/shadow/*` token, which carries the opacity — see
`02-color-tokens.md` §6.

| Style | Y | Blur | Colour token | Light opacity | Use |
|---|---:|---:|---|---:|---|
| `elevation/0` | 0 | 0 | — | 0% | Flat |
| `elevation/1` | 1 | 2 | `overlay/shadow/1` | 8% | Card at rest |
| `elevation/2` | 2 | 4 | `overlay/shadow/2` | 10% | Card hover, dropdown |
| `elevation/3` | 4 | 8 | `overlay/shadow/3` | 12% | Navigation, app bar |
| `elevation/4` | 8 | 16 | `overlay/shadow/4` | 14% | Modal, dialog |
| `elevation/5` | 12 | 24 | `overlay/shadow/5` | 16% | Tooltip, popover |

Never above 24% opacity. See `01-design-language.md` §2 for why Light mode
cannot use tonal elevation and what to do instead.

## 9. Motion

Collection `05_Motion`, one mode.

| Token | Value |
|---|---:|
| `motion/duration/instant` | 0 |
| `motion/duration/micro` | 120 |
| `motion/duration/short` | 200 |
| `motion/duration/standard` | 280 |
| `motion/duration/long` | 360 |
| `motion/duration/max` | 500 |

| Token | Value |
|---|---|
| `motion/easing/entrance` | `cubic-bezier(0, 0, 0.2, 1)` |
| `motion/easing/exit` | `cubic-bezier(0.4, 0, 1, 1)` |
| `motion/easing/standard` | `cubic-bezier(0.4, 0, 0.2, 1)` |
| `motion/easing/emphasis` | `cubic-bezier(0.2, 0, 0, 1)` |

Easing values are strings. If the target Figma file cannot hold string
variables, keep durations as number variables and publish the easing table on
the Motion documentation page — but do not drop it, because the curve is the
half engineers actually need.

Reduced motion: every transition above `micro` degrades to an opacity change of
`motion/duration/micro` or to no animation at all. Document the reduced-motion
behaviour beside each motion token.

## 10. Rules

1. No component contains a typed number for padding, gap, radius, height, icon
   size, border width or offset. If a needed value is not in the scale, raise it
   as a missing token rather than typing it once "just here".
2. Inner padding belongs to the component. Gap between components belongs to the
   parent. A component that ships with an external margin baked in will break in
   every layout that uses it.
3. Invisible spacer rectangles are never the answer. Auto Layout plus a spacing
   variable is.
4. Density variants change `space/inner/*` and `size/control/*`. They never
   change font size below the documented minimum or a target below
   `size/target/minimum`.
