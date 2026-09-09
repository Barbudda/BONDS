# 03 — Typography

Two layers again: numeric primitives in a variable collection, semantic text
styles that consume them. No component ever sets a font property by hand.

```text
04_Typography   font/family, font/weight, font/size, font/line-height,
                font/letter-spacing  (one mode)
Text styles     typography/*  (Figma Text styles, one per semantic role)
```

The default family below is **Geist** for both body and headings. If the user
named a different family at intake, change only the two `font/family/*` values —
nothing else in this document moves.

## 1. Primitives

### Families

| Token | Value | Scope | Use |
|---|---|---|---|
| `font/family/body` | `Geist` | `FONT_FAMILY` | Interface text, controls, metadata, body |
| `font/family/heading` | `Geist` | `FONT_FAMILY` | Display and headings |

Keep both role tokens even when they resolve to the same family. That is what
lets a heading face change later without touching a single text style.

### Weights

| Token | Value | Scope |
|---|---|---|
| `font/weight/regular` | `Regular` | `FONT_STYLE` |
| `font/weight/medium` | `Medium` | `FONT_STYLE` |
| `font/weight/bold` | `Bold` | `FONT_STYLE` |

Confirm Figma resolves those exact style labels for the installed font. If the
installed family exposes different names, change the primitive *values* and keep
the token *names*.

No mono family, styles or mappings. Add one only if the product genuinely
renders code or fixed-width data, and add it as a new family role rather than by
overloading `body`.

### Sizes — scope `FONT_SIZE`

| Token | Value |
|---|---:|
| `font/size/10` | 10 |
| `font/size/12` | 12 |
| `font/size/14` | 14 |
| `font/size/16` | 16 |
| `font/size/18` | 18 |
| `font/size/20` | 20 |
| `font/size/24` | 24 |
| `font/size/32` | 32 |
| `font/size/40` | 40 |
| `font/size/48` | 48 |
| `font/size/64` | 64 |
| `font/size/80` | 80 |
| `font/size/120` | 120 |

Primitive names are numeric on purpose. A size is a raw value; its role is
decided by the text style that uses it, not by the primitive's name.

### Line heights — scope `LINE_HEIGHT`

| Token | Value |
|---|---:|
| `font/line-height/12` | 12 |
| `font/line-height/16` | 16 |
| `font/line-height/20` | 20 |
| `font/line-height/24` | 24 |
| `font/line-height/28` | 28 |
| `font/line-height/32` | 32 |
| `font/line-height/40` | 40 |
| `font/line-height/48` | 48 |
| `font/line-height/56` | 56 |
| `font/line-height/72` | 72 |
| `font/line-height/88` | 88 |
| `font/line-height/120` | 120 |

`96` is intentionally absent — no text style used it. Add it only when a style
needs it, so the collection does not accumulate dead tokens.

### Letter spacing — scope `LETTER_SPACING`, values are percentages

| Token | Value | Use |
|---|---:|---|
| `font/letter-spacing/tight` | -2% | Large headings and display |
| `font/letter-spacing/normal` | 0% | Body, labels, UI text |
| `font/letter-spacing/wide` | 0% | Compact labels and overlines |

## 2. Text styles

Create these as Figma Text styles and bind each field to a variable:

```text
Font family    → font/family/*
Font style     → font/weight/*
Font size      → font/size/*
Line height    → font/line-height/*
Letter spacing → font/letter-spacing/*
```

Colour is **not** part of a text style. Apply `text/*` semantic colour
separately, so one style can serve every colour role.

### Display

| Text style | Family | Weight | Size | Line height | Tracking | Use |
|---|---|---|---|---|---|---|
| `typography/display/120` | heading | bold | 120 | 120 | tight | Marketing hero only |
| `typography/display/80` | heading | bold | 80 | 88 | tight | Large campaign heading |
| `typography/display/64` | heading | bold | 64 | 72 | tight | Large page or display title |

### Heading

| Text style | Family | Weight | Size | Line height | Tracking | Use |
|---|---|---|---|---|---|---|
| `typography/heading/h1` | heading | bold | 48 | 56 | tight | Main page title |
| `typography/heading/h2` | heading | bold | 40 | 48 | tight | Major section title |
| `typography/heading/h3` | heading | bold | 32 | 40 | tight | Section heading |
| `typography/heading/h4` | heading | medium | 24 | 32 | normal | Card or subsection title |
| `typography/heading/h5` | heading | medium | 20 | 28 | normal | Compact group or card title |

### Body

| Text style | Family | Weight | Size | Line height | Tracking | Use |
|---|---|---|---|---|---|---|
| `typography/body/large` | body | regular | 18 | 28 | normal | Lead paragraph |
| `typography/body/default` | body | regular | 16 | 24 | normal | Default interface text |
| `typography/body/small` | body | regular | 14 | 20 | normal | Compact description |
| `typography/body/xsmall` | body | regular | 12 | 16 | normal | Caption, metadata, helper |

### Label

| Text style | Family | Weight | Size | Line height | Tracking | Use |
|---|---|---|---|---|---|---|
| `typography/label/large` | body | medium | 16 | 24 | normal | Large CTA, prominent control |
| `typography/label/default` | body | medium | 14 | 20 | normal | Button, input, navigation label |
| `typography/label/small` | body | medium | 12 | 16 | wide | Compact button, chip, field label |
| `typography/label/xsmall` | body | medium | 10 | 12 | wide | Dense label only |

### Utility

| Text style | Family | Weight | Size | Line height | Tracking | Use |
|---|---|---|---|---|---|---|
| `typography/caption` | body | regular | 12 | 16 | normal | Timestamp, image caption |
| `typography/overline` | body | medium | 12 | 16 | wide | Short category label |
| `typography/technical` | body | regular | 10 | 12 | normal | Units, chart metadata, build info |

## 3. The 10 px rule

`typography/label/xsmall` and `typography/technical` are the only 10 px styles,
and they are for dense non-prose labels — units in a chart axis, a build number,
a table micro-label. They are not for anything a user has to read to operate a
control.

This is why **the Xsmall button uses `typography/label/small`, not
`label/xsmall`**. A 24 px button with a 10 px label is a control whose only
readable affordance is below the size the system itself calls unreadable. If a
specific dense context genuinely needs a 10 px button label, that is a documented
exception recorded on the component page, not a default.

## 4. Component mapping

Apply the text style to the text layer; apply colour independently.

| Component part | Text style | Semantic colour |
|---|---|---|
| Button label, Xlarge | `typography/label/large` | `text/on-brand` |
| Button label, Large / Medium | `typography/label/default` | `text/on-brand` |
| Button label, Small / Xsmall | `typography/label/small` | `text/on-brand` |
| Secondary button label | `typography/label/default` | `action/secondary/foreground/default` |
| Tertiary / ghost button label | `typography/label/default` | `action/tertiary/foreground/default` |
| Destructive button label | `typography/label/default` | `text/on-error` |
| Text input value | `typography/body/default` | `text/primary` |
| Text input placeholder | `typography/body/default` | `text/placeholder` |
| Field label | `typography/label/small` | `text/secondary` |
| Validation error | `typography/body/xsmall` | `text/error` |
| Helper text | `typography/body/xsmall` | `text/tertiary` |
| Card title | `typography/heading/h4` | `text/primary` |
| Compact card title | `typography/heading/h5` | `text/primary` |
| Card description | `typography/body/small` | `text/secondary` |
| Page title | `typography/heading/h1` | `text/primary` |
| Section title | `typography/heading/h3` | `text/primary` |
| Modal title | `typography/heading/h4` | `text/primary` |
| Modal body | `typography/body/default` | `text/secondary` |
| Alert / toast title | `typography/label/default` | Matching role: `text/success`, `text/warning`, `text/error` |
| Alert / toast body | `typography/body/small` | `text/secondary` or matching status role |
| Badge / chip label | `typography/label/small` | Role-specific semantic text token |
| Table header | `typography/label/small` | `text/secondary` |
| Table cell | `typography/body/small` | `text/primary` |
| Navigation item | `typography/label/default` | `text/secondary`, `text/brand` when active |
| Tooltip | `typography/body/xsmall` | `text/inverse` |
| Breadcrumb item | `typography/body/small` | `text/link`, `text/primary` when current |
| Empty-state title | `typography/heading/h4` | `text/primary` |
| Empty-state body | `typography/body/small` | `text/secondary` |

## 5. Rules

1. Never set family, weight, size, line height or tracking directly on a layer.
   If no style fits, the missing style is the problem — add it to this document
   first.
2. Typography styles carry no spacing, padding, gap or dimension. Those live in
   `05_Dimensions`.
3. Body and heading stay separate family roles even while both resolve to Geist.
4. Line heights are absolute pixel values, not percentages, so vertical rhythm
   survives a font swap.
5. Long labels wrap according to the component's documented overflow rule.
   Never fix a layout problem by shrinking below the style's size.
