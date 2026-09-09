# 05 — Building it in Figma

This is the *how*: the Figma-side mechanics, the file layout, and the loop that
keeps a 100-call build from going quietly wrong.

## 1. Tooling contract

This skill assumes the Figma MCP server is connected and the target file is open
in the Figma desktop app.

**Before any write, load the host tool skills.** If `figma-use` (Plugin API
syntax, page context, font loading, colour ranges, return patterns) and
`figma-generate-library` are available in the session, read them and follow
their syntax rules exactly. This document deliberately does not restate Plugin
API signatures: they change, and a stale copy in a skill file is worse than no
copy. `figma-use` is the source of truth for *how to call*; this skill is the
source of truth for *what to build and in what order*.

If those skills are not present, still verify the API surface against the tool
descriptions before writing a long script, and start with the smallest possible
call to confirm the shape of the response.

Baseline checks before Phase 1:

1. Confirm the MCP connection and which file is targeted. Never create anything
   in a file the user did not name.
2. Confirm the font family is installed and Figma resolves the expected weight
   labels.
3. Confirm whether an existing library, variable collection or component set is
   already in the file. If yes, reconcile before creating (see §6).

## 2. Never one-shot this

A design system is 20–100+ write calls. A single mega-script that tries to
create every collection, style and component will fail somewhere in the middle
and leave a file that is worse than empty, because now it is half-built and
nobody knows which half.

Batch by *unit of meaning*:

- one call per variable collection
- one call per variable group inside a large collection (base ramp, brand ramp,
  each system ramp, alpha)
- one call per text-style family (display, heading, body, label, utility)
- one call per component, never a batch of components
- one call per documentation page

After each write, return the created node/variable IDs and validate before
moving on (§5). Page context resets between calls — set the current page at the
start of each script, once.

## 3. File and page structure

```text
📄 Cover
📄 Getting started            how to use, contribution model, versioning
───────────────────────────
📄 Foundations / Colour       primitive ramps, semantic tokens, contrast report
📄 Foundations / Typography   type specimen, every text style in use
📄 Foundations / Spacing      spacing and radius bars, target sizes
📄 Foundations / Elevation    six levels, both modes
📄 Foundations / Motion       durations, easing, reduced-motion behaviour
📄 Foundations / Icons        the imported icon set, sizes, usage rules
───────────────────────────
📄 Atoms / Button
📄 Atoms / Input
📄 Atoms / …                  one page per atom
───────────────────────────
📄 Molecules / Alert
📄 Molecules / Table
📄 Molecules / …              one page per molecule
───────────────────────────
📄 Templates / Login
📄 Templates / …              one page per page template
───────────────────────────
📄 Utilities / Scratch        work in progress, never published
```

One page per component is deliberate. It keeps each write call scoped to one
page, makes review reviewable, and gives every component a place for its
documentation, do's and don'ts, and variant grid.

Each component page carries, in this order: the component set, the variant
grid, a short description of purpose and limits, do's and don'ts, and the
accessibility notes.

## 4. Variables

Collections, in creation order:

```text
01_Primitives    1 mode    raw colour ramps + alpha
02_ColorTokens   2 modes   Light, Dark — every value an alias
03_Dimensions    1 mode    radius, spacing, sizes, targets, layout, z
04_Typography    1 mode    family, weight, size, line height, tracking
05_Motion        1 mode    duration, easing
```

Non-negotiables:

1. **Scopes on everything.** Never `ALL_SCOPES`. Scopes are what stop a text
   colour landing on a frame fill and a gap landing on a corner radius. The
   scope for each group is listed in `02`, `03` and `04`.
2. **Code syntax on everything.** The name a designer reads and the name an
   engineer imports must be the same name. This is also what makes the system
   usable by code generators.
3. **Semantic tokens are aliases, always.** A raw value in `02_ColorTokens` is a
   bug, not a shortcut.
4. **Mode switching changes aliases, never names.** If Dark mode needs a token
   Light does not have, the token exists in both modes; one of them may point at
   the same alias as its neighbour.
5. Group with slash notation (`text/primary`, `space/inner/16`) so Figma nests
   them the way the documentation reads.

## 5. The validate-after-every-step loop

After each write call:

1. Read back the structure (metadata / node inspection) and check it against
   what you intended — variant count, property names, bound variables.
2. Take a screenshot of what you just built and actually look at it. Structural
   correctness and visual correctness fail independently.
3. Check for unresolved bindings: any fill, stroke, radius, gap, padding or text
   property still holding a raw value.
4. Report the result in one short line before starting the next unit.

If a check fails, fix it before continuing. Debt in a design system compounds:
a wrong token on a Button is inherited by every molecule and every template that
uses it.

## 6. Reconciling with what already exists

If the target file already holds variables, styles or components:

1. Inventory first. Do not create anything until you have listed what exists.
2. Produce a written gap analysis: what exists and matches, what exists and
   conflicts, what is missing.
3. Resolve every conflict with the user before writing. Silent renaming or
   silent overwriting of someone's existing token is the one failure mode that
   destroys trust in a system build.
4. Prefer extending an existing collection over creating a parallel one.

The same applies if the system is being generated to match an existing codebase:
extract the code's tokens and component list first, map them, and record every
disagreement between code and Figma with its resolution.

## 7. Naming

Components and variants:

```text
Component / Property=value / Property=value
```

```text
Button / Type=Primary / Size=Medium / State=Default
Input / Size=Medium / State=Focus / Leading=On / Trailing=Off
Modal / Type=Form / Size=Medium / State=Default / Footer=On
Page / Template=Login / Viewport=Desktop / State=Default
```

Shared property vocabulary — use these words, not synonyms:

```text
State:   Default, Hover, Focus, Active, Disabled, Loading
Status:  Default, Error
Type:    Primary, Secondary, Tertiary, Destructive
Size:    Xlarge, Large, Medium, Small, Xsmall
Density: Comfortable, Medium, Compact
```

Never publish a name containing `new`, `final`, `v2`, `copy`, `test`, `desktop`,
a date, a customer name or a ticket ID. Layer names inside a component are
semantic too: `Leading icon`, not `Frame 427`.

## 8. Construction rules that apply to every component

1. Auto Layout everywhere. Absolute positioning only where the pattern genuinely
   requires it (a status dot on an Avatar, a Slider thumb), and then documented.
2. Variants and component properties instead of near-identical masters.
3. Bind the style or variable at the lowest valid layer: a text style goes on
   the text node, not on its parent frame.
4. Optional content is a Boolean property, not something hidden by hand in each
   instance. When it is off, its gap disappears with it.
5. Icons are instances from the approved set, exposed through an Instance Swap
   property where the icon can change. Never outlined, never flattened.
6. Never detach an instance inside the library.
7. Every published component has a description covering purpose, limits and
   known exclusions.
8. Test each component at both Hug contents and Fill container before calling it
   done.

## 9. Communication protocol

Building a design system without visible progress is how a user ends up with 60
components they never agreed to.

- Post a checklist before each phase, including its exit criteria.
- Post a one-line update naming the unit currently being built.
- Post a summary at the end of each phase: what was created, what was validated,
  what was decided, what is still open.
- Show screenshots at every checkpoint. A screenshot is the only honest evidence
  that something looks right.
- Stop at the checkpoints defined in `SKILL.md`. Do not roll past a checkpoint
  because the work is going well.
