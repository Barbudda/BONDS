# 06 — Icons

## 1. Which set

The icon set is an **intake parameter**, not a constant. Ask for it, and record
the answer in the decision log.

```text
Default:  Solar          (https://icones.js.org/collection/solar)
Browse:   https://icones.js.org
```

Whatever set is chosen, the rule is the same: **one set, no mixing.** A single
stray icon from another family is visible immediately and is the most common way
an otherwise good system starts looking assembled rather than designed.

Record the chosen set's Iconify prefix (`solar`, `lucide`, `ph`, `tabler`, …).
Every icon reference in the system is then `prefix:icon-name`.

## 2. Getting icons into Figma

The Iconify public API serves any set as SVG:

```text
https://api.iconify.design/{prefix}/{name}.svg
```

Useful parameters:

| Parameter | Effect |
|---|---|
| `?height=none` | Strips width/height so the SVG scales to its frame |
| `?box=1` | Adds an invisible rect matching the viewBox, preserving dimensions on import |
| `?color=%23000000` | Replaces `currentColor` with a fixed colour (monotone sets only) |

Two related endpoints are worth knowing:

```text
https://api.iconify.design/search?query={keyword}&prefix={prefix}
https://api.iconify.design/collection?prefix={prefix}
```

Use them to confirm an icon name exists before you import it, instead of
guessing a name and shipping a broken node.

Workflow:

1. Resolve the exact icon names from the set (search or collection endpoint).
2. Fetch each icon as SVG with `?height=none&box=1`.
3. Create the node from the SVG string in Figma and wrap it in a square frame at
   the relevant `size/icon/*` value.
4. Bind the vector fill to an `icon/*` semantic token. If the imported SVG uses
   `stroke` rather than `fill`, bind the stroke instead — check which, do not
   assume.
5. Convert to a component and place it on the Icons foundation page.

If network access is unavailable in the session, fall back to the Iconify plugin
inside Figma and ask the user to run the import, then continue from step 4. Say
which route you are taking rather than silently producing hand-drawn shapes.

## 3. Icon component rules

1. Every icon is a component in a square frame sized from `size/icon/*`.
   Icon frames are square; icon artwork is centred and never stretched.
2. Colour comes from an `icon/*` token bound on the vector. An icon component
   with a hard-coded fill is unusable in Dark mode.
3. Icons are used as instances with an Instance Swap property wherever a
   component allows the icon to vary.
4. Never outline text into a shape and call it an icon. Never flatten an icon
   into a single vector that cannot be recoloured.
5. Decorative icons take `icon/tertiary`. Functional icons take the semantic
   role of what they mean.
6. An icon-only control needs a Tooltip and an accessible label requirement
   recorded in its component description. An icon on its own is not a label.

## 4. Minimum inventory

The atoms, molecules and templates in this system reference the icons below. Import
at least these before building components, so nothing is blocked mid-build.

**Navigation and direction**
`chevron-up`, `chevron-down`, `chevron-left`, `chevron-right`,
`arrow-left`, `arrow-right`, `home`, `menu` / `hamburger`, `more-vertical`,
`more-horizontal`, `external-link`

**Status**
`check-circle` (success), `alert-triangle` (warning), `alert-circle` (error),
`info-circle` (information), `help-circle`

**Controls**
`check` (checkbox mark), `minus` (indeterminate), `close` / `x`,
`plus`, `search`, `eye`, `eye-off`, `calendar`, `clock`, `filter`, `sort`,
`refresh` / `retry`

**Content and objects**
`user`, `users`, `settings`, `bell`, `upload`, `download`, `file`, `folder`,
`trash`, `edit` / `pencil`, `copy`, `lock`, `logout`

**Loading**
`spinner` or `loader` — or build the Progress Indicator's circular variant and
use that instead, so the loading affordance is one component rather than two.

Map each of these to its real name in the chosen set before importing. Names
differ between sets — Solar, for instance, uses suffixed style variants — so
resolve them via the search endpoint rather than assuming.

## 5. Sizing

Use the pairing table in `04-dimension-tokens.md` §3. The short version: an icon
must sit visually level with the text beside it and must not appear heavier than
the label. If an icon looks large next to a 14 px label, the answer is the next
size token down, never a manual resize.
