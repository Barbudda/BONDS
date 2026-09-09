# Figma Design System Builder

An [Agent Skill](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview)
that turns Claude into a principal design systems designer and has it build a
complete, production-grade design system inside a Figma file over the Figma MCP
connection.

Not a component dump. It builds the foundation first — colour and typography
tokens with Light and Dark modes, spacing, sizing, elevation and motion — then
atoms, then molecules, then page templates, validating structure and contrast at
every step.

## What it produces

```
Layer 1  Foundations   5 variable collections, text styles, elevation styles
Layer 2  Atoms         Button, Input, Dropdown, Checkbox, Radio, Toggle,
                       Avatar, Badge/Tag, Tabs, Breadcrumbs, Slider,
                       Progress, Tooltip, Divider, Search field
Layer 3  Molecules     Alert, Table, Modal, Drawer, Header Nav, Sidebar Nav,
                       Pagination, Date/Time Picker
Layer 4  Templates     Login/Sign-up, Contact, 404, 500, User profile
```

Variable collections:

| Collection | Modes | Holds |
|---|---|---|
| `01_Primitives` | 1 | Raw colour ramps (24 steps) plus alpha values |
| `02_ColorTokens` | 2 | Semantic roles for Light and Dark, every value an alias |
| `03_Dimensions` | 1 | Radius, spacing, control sizes, targets, layout, z-index |
| `04_Typography` | 1 | Family, weight, size, line height, letter spacing |
| `05_Motion` | 1 | Durations and easing curves |

## Why this one

Most design system prompts produce a folder of components that look right in a
screenshot and fall apart in use. This skill enforces the things that actually
decide whether a system survives a real team:

- **Tokens before components.** No component is built before the tokens it needs
  exist. No raw hex, spacing value, radius or font size is ever typed into a
  component.
- **Primitives never touch a screen.** Primitives feed semantic tokens, semantic
  tokens feed everything else. Mode switching changes aliases, never names.
- **Contrast is computed, not eyeballed.** A bundled script generates the whole
  palette in OKLab and audits 39 semantic colour pairs against WCAG 2.2 before a
  single variable is created. Failures block the build until they are resolved.
- **Accessibility is a property, not a phase.** Focus states, target sizes and
  non-colour state carriers are part of "the component exists".
- **It never one-shots.** A design system is 20–100+ write calls. The skill
  batches by unit of meaning, validates after every write, and stops at
  checkpoints so you can steer while changing direction is still cheap.
- **Reduced motion, Dark-mode limits, tonal-elevation constraints** and other
  real-world edges are handled explicitly rather than assumed away.

## Requirements

- Claude Code, or another Claude surface that supports Agent Skills
- The [Figma MCP server](https://developers.figma.com/docs/figma-mcp-server/)
  connected, with your target file open in the Figma desktop app
- Python 3.8+ for the palette generator (standard library only, no dependencies)

The skill also cooperates with Figma's own `figma-use` and
`figma-generate-library` skills when they are present: those own the Plugin API
syntax, this one owns what to build and in what order.

## Install

### Claude Code

```bash
# available in every project
git clone https://github.com/Sirius-Auror/figma-design-system-builder.git \
  ~/.claude/skills/figma-design-system-builder

# or scoped to one project
git clone https://github.com/Sirius-Auror/figma-design-system-builder.git \
  ./.claude/skills/figma-design-system-builder
```

Restart Claude Code and check `/skills`. The folder name must stay
`figma-design-system-builder`, because `SKILL.md` links to `references/` and
`scripts/` by relative path.

### Packaged `.skill` file

Download `figma-design-system-builder.skill` from
[Releases](../../releases) and open it in Claude, or unzip it into your skills
directory:

```bash
unzip figma-design-system-builder.skill -d ~/.claude/skills/
```

### Claude.ai

Settings → Skills → upload the `.skill` file.

## Usage

Just describe what you want. The skill triggers on design system work without
being named:

```
Build a design system in my Figma file (link to your Figma file). Base #101418, brand #2563EB. (These are 2 main colors: dark and accent, change that to your own)
```

```
Set up design tokens with light and dark themes in Figma
```

```
Add a Button component with all sizes, types and states, using variables
```

```
Audit my design system for accessibility
```

Claude will ask an intake round first — target file, base and brand colour,
status colours, type family, icon set, scope, and whether the file already
contains work to reconcile. Answer, or say "defaults are fine".

Then it runs six phases with three mandatory stop points, so you review the gap
analysis, the foundations, and the first four components before it scales up.

## The palette generator

Runs standalone if you just want the colours:

```bash
python scripts/generate_palette.py --base "#101418" --brand "#2563EB"
```

```bash
python scripts/generate_palette.py \
  --base "#101418" --brand "#7C3AED" \
  --success "#15803D" --warning "#E8A317" --error "#C62828" \
  --out palette.json --report palette.md
```

It writes `palette.json` (machine-readable, ready for the Figma variable calls)
and `palette.md` (ramp tables plus the WCAG audit), and exits non-zero if any
required contrast pair fails.

The scale is `120 · 110 · 100 · 95 … 5 · 3 · white`, where `100` is your source
colour, `110`/`120` are the hover and pressed steps, and everything below `100`
gets progressively lighter. Interpolation happens in OKLab so the steps are
perceptually even, and chroma tapers toward the light end so pale surfaces read
as tinted paper rather than pastel accents.

## Repository layout

```
figma-design-system-builder/
├── SKILL.md                          entry point: intake, phases, checkpoints
├── references/
│   ├── 01-design-language.md         visual synthesis, elevation, motion
│   ├── 02-color-tokens.md            primitive scale + full semantic token map
│   ├── 03-typography.md              type primitives, text styles, mappings
│   ├── 04-dimension-tokens.md        spacing, radius, sizes, targets, layout
│   ├── 05-figma-implementation.md    MCP workflow, file structure, validation
│   ├── 06-icons.md                   Iconify workflow, minimum icon inventory
│   ├── 07-components-atoms.md        Layer 2 specification
│   ├── 08-components-molecules.md    Layer 3 specification
│   ├── 09-page-templates.md          Layer 4 specification
│   └── 10-governance.md              release audit, contribution, handoff
└── scripts/
    └── generate_palette.py           OKLab palette generator + WCAG auditor
```

`SKILL.md` stays under 250 lines on purpose. Reference files are loaded only
when the relevant phase needs them, so a normal run never carries all 4,000
lines in context.

## Customising it

Most changes are one edit in one file:

| Change | Where |
|---|---|
| Different type family | `references/03-typography.md`, the two `font/family/*` values |
| Different icon set | `references/06-icons.md` §1, or answer at intake |
| Different spacing scale | `references/04-dimension-tokens.md` §1 |
| Different elevation model | `references/01-design-language.md` §2 and `04` §8 |
| Add or remove components | `references/07`–`09`, plus the phase list in `SKILL.md` |
| Different status colours | Pass them as flags to the palette script, or at intake |

If you fork it for a specific product, keep the two structural rules intact:
semantic tokens are always aliases, and components never contain raw values.
Everything else is a default you are welcome to disagree with.

## Design decisions worth knowing about

- **Light mode cannot use tonal elevation.** A white canvas cannot get lighter,
  so in Light mode depth comes from shadow and border; the canvas is pushed down
  instead. Tonal elevation applies in Dark mode only.
- **Dark subtle status surfaces are neutral, not tinted.** The ramp gets lighter
  below `100`, so `error/10` is a pale pink. In Dark mode, status surfaces use a
  neutral dark surface and carry meaning through text, icon and border.
- **`border/interactive` exists** because `border/default` sits near 1.2:1
  against white. Decorative borders are fine at that contrast; a border that is
  the only thing identifying a control is not.
- **10 px type is restricted** to dense non-prose labels. The Xsmall button uses
  12 px, not 10.
- **Selection and interaction are separate variant axes.** `Checked` is what the
  control holds, `Hover` is what the pointer is doing. Merging them produces
  names like `Checked-hover-error`.

## Contributing

Issues and pull requests welcome. Useful contributions:

- Additional components with the same specification depth
- Reference files for other icon sets or type systems
- Fixes where the specification contradicts itself or real Figma behaviour
- Test cases where the skill under- or over-triggers

Please keep `SKILL.md` under 500 lines. New detail belongs in `references/`.

## Licence

MIT. See [LICENSE](LICENSE).

## Acknowledgements

Principles synthesised from Apple Human Interface Guidelines, Material Design 3,
Fluent 2, IBM Carbon and Atlassian Design System. Accessibility requirements
follow WCAG 2.2 AA. Colour maths uses Björn Ottosson's OKLab. Icons via
[Iconify](https://iconify.design).
