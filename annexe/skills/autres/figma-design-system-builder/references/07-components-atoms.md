# 07 — Layer 2: Atoms

Implementation specification for the atomic components. Follow every rule unless
a component-specific rule overrides it.

## Contents

1. Scope and global rules
2. Button
3. Input
4. Dropdown
5. Search field
6. Checkbox
7. Radio
8. Toggle
9. Avatar
10. Badge / Tag
11. Tabs
12. Breadcrumbs
13. Slider
14. Progress indicator
15. Tooltip
16. Divider
17. Wave 2 atoms
18. Quality gate

---

## 1. Scope and global rules

### What belongs here

```text
Wave 1 (core, build and review these first)
Button + Icon Button
Input
Checkbox
Divider

Wave 2 (the rest of Layer 2)
Dropdown with expanded list
Search field
Radio
Toggle (Switch)
Avatar
Badge / Tag
Tabs
Breadcrumbs
Slider
Progress indicator
Tooltip
```

Layout compositions, cards, forms, sidebars, dialogs, tables and screens are not
atoms. They belong to Layer 3 and Layer 4.

### Variables are mandatory

Every configurable visual property comes from a variable:

- fill and stroke colour
- font family, weight, size, line height, letter spacing
- width, height, min-height, icon size
- padding, gap, item spacing
- corner radius
- border width
- opacity
- elevation, via an effect style

Never type a raw hex, spacing value, radius, font size, opacity or border width
into a component. Never create a local style to work around a missing variable.

Approved sources only:

```text
Colour       → 02_ColorTokens (semantic only, never 01_Primitives)
Typography   → 04_Typography + the typography/* Text styles
Dimensions   → 03_Dimensions
Elevation    → elevation/* effect styles
Icons        → the approved icon set only
```

If a needed token does not exist, **stop and raise it**. Do not improvise a
hard-coded substitute; that single value will propagate through every molecule
and template built on top.

### External and internal geometry

Every atom has two geometry layers, and confusing them is the most common
structural failure in a design system.

**External** — the footprint in a parent layout: overall width and height,
minimum target area, resizing behaviour, and the spacing around it.

**Internal** — the space inside: padding from edge to content, gaps between
icon, label, helper text and indicator, alignment, and space reserved for
optional parts.

1. The atom defines its internal padding and its own minimum dimensions.
2. The parent defines external margin, gap and placement. External margin is
   never baked into an atom.
3. An atom must stay visually correct in a parent Auto Layout at any valid gap.
4. No invisible spacer rectangles. Auto Layout plus spacing variables.
5. Fixed width only where the specification requires it. Otherwise content-driven
   width or Fill container.

### Accessibility baseline

1. Validate the **final rendered** foreground/background pair, not the individual
   variables. A token that passes on white can fail on a subtle surface.
2. Normal text: at least 4.5:1 against its rendered background.
3. Large text may use 3:1 only when it genuinely meets the large-text
   definition. Button labels usually do not qualify.
4. Essential control boundaries, selection indicators and focus indicators: at
   least 3:1 against adjacent colours. When a border is the only thing marking a
   control, use `border/interactive`.
5. Never communicate error, selected, active, success or disabled state by
   colour alone. Add an indicator, icon, label, position, value or shape.
6. Every keyboard-focusable component has a visible focus state. A subtle fill
   change is not a focus state.
7. Disabled components must look unavailable and must never be the only route to
   critical information.
8. Nothing essential is exposed only on hover.
9. Respect `size/target/minimum`. A visually small control gets a larger
   transparent hit area.

### Naming

```text
Component / Property=value / Property=value
```

```text
Button / Type=Primary / Size=Medium / State=Default
Input / Size=Medium / State=Focus / Leading=On / Trailing=Off
Checkbox / Selection=Checked / Status=Error / State=Default
Tabs / Size=Medium / State=Default / Divider=On
```

Separate **selection** from **interaction state**. `Checked` is what the control
holds; `Hover` is what the pointer is doing. Merging them into one property
produces names like `Checked-hover-error` and makes the variant matrix
unmanageable.

---

## 2. Button

### Sizes

| Size | Height token | Value |
|---|---|---:|
| `Xlarge` | `size/control/xlarge` | 48 |
| `Large` | `size/control/large` | 40 |
| `Medium` | `size/control/medium` | 32 |
| `Small` | `size/control/small` | 28 |
| `Xsmall` | `size/control/xsmall` | 24 |

### Properties

```text
Type:          Primary, Secondary, Tertiary, Destructive
Size:          Xlarge, Large, Medium, Small, Xsmall
State:         Default, Hover, Focus, Active, Disabled, Loading
Leading icon:  On, Off
Trailing icon: On, Off
Label:         Text property
Width:         Hug content, Fill container
```

Plus a separate square icon-only component:

```text
Icon Button
Type:  Primary, Secondary, Tertiary, Destructive
Size:  Xlarge, Large, Medium, Small, Xsmall
State: Default, Hover, Focus, Active, Disabled, Loading
Icon:  Instance swap property
```

### Construction

1. Horizontal Auto Layout, content vertically centred.
2. Content order: leading icon → label → trailing icon.
3. Leading and trailing icons are independent Boolean properties.
4. Icon-to-label gap is a spacing variable. When an icon is off, its gap goes
   with it.
5. Text button uses horizontal internal padding from a spacing variable. The
   icon-only button is square with equal padding on all sides.
6. Icon-only button width equals its height at every size.
7. Icons are instances from the approved set via Instance Swap.
8. Icon size follows the pairing table in `04` §3. The icon must not read heavier
   than the label.
9. Label stays on one line. No automatic multiline button labels at this layer.
10. For long labels the parent decides width; the button grows with content, or
    truncates only in a documented fixed-width case.
11. Loading replaces the actionable content with a progress indicator while
    keeping external dimensions identical. The button must not jump.
12. In Loading, do not also show an actionable leading/trailing icon.
13. Focus shows the `border/focus` ring at `border-width/focus` with
    `border-width/focus-offset`, in addition to a clear button boundary.
14. Default / Hover / Active use `action/*` tokens. Disabled uses the shared
    `action/background/disabled` and `action/foreground/disabled`. Never change
    state through opacity alone.
15. Solid Primary and Destructive use `text/on-*` and `icon/on-*`. A solid
    warning-coloured button uses `text/on-warning`, not automatic white.
16. Tertiary/ghost buttons have no resting background. Hover and pressed use
    `action/tertiary/background/*`, which resolves to overlay tokens so the
    control works over any surface.

**Button has no `Error` state.** A failed submission is communicated by an Alert
or by field-level error treatment, not by recolouring the button that triggered
it. Destructive intent is a `Type`, not a state.

### Text styles

| Button size | Text style |
|---|---|
| Xlarge | `typography/label/large` |
| Large | `typography/label/default` |
| Medium | `typography/label/default` |
| Small | `typography/label/small` |
| Xsmall | `typography/label/small` |

Xsmall uses `label/small` (12 px), not `label/xsmall` (10 px). See
`03-typography.md` §3 for why.

---

## 3. Input

### Properties

```text
Size:        Xlarge, Large, Medium, Small, Xsmall
State:       Default, Hover, Focus, Disabled
Content:     Empty, Filled
Status:      Default, Error
Leading:     None, Icon, Prefix
Trailing:    None, Icon, Clear, Password visibility
Label:       On, Off
Hint:        On, Off
Multiline:   Off, On
Value:       Text property
Placeholder: Text property
```

`Filled` is a content state and `Error` is a validation status. Keeping them off
the `State` axis stops the variant matrix from exploding and lets an input be
focused *and* invalid at the same time, which is exactly what happens in
practice.

`Multiline=On` is the textarea. Building it here rather than leaving it as a
"missing dependency" saves the Contact template from inventing an ungoverned
local textarea later.

### Construction

1. The full field is a vertical Auto Layout component: optional label, the input
   control, optional hint or error message.
2. The input control itself is a nested horizontal Auto Layout frame.
3. The control owns internal padding, icon gap, radius, fill and stroke. Its
   parent owns spacing between fields.
4. Minimum height comes from `size/control/*`. Never a manual height.
5. Placeholder and value share the text style; only colour differs —
   `text/placeholder` and `text/primary`.
6. Leading and trailing content is optional and collapses its gap when removed.
7. A clear button, password-visibility toggle or trailing action is a nested Icon
   Button instance, not a drawn icon.
8. Focus uses `border/focus`. Error uses `border/error`. When focused and
   invalid, both must remain readable — do not let focus hide the error.
9. The resting border uses `border/interactive` when the field's fill matches the
   page surface, which is the usual Light-mode case. `border/default` is only
   enough when the field surface differs from the page.
10. Error text is a sibling below the control, spaced by a variable. It is not
    part of the control's inner padding.
11. A red border alone is not an error. Pair it with a message or an error icon.
12. Disabled uses `surface/disabled`, `border/disabled` and `text/disabled`, and
    must not look identical to a read-only field. If read-only is needed later,
    add it as its own state rather than reusing Disabled.
13. Single-line values scroll or truncate per platform behaviour; multiline wraps
    and grows to a documented maximum.

---

## 4. Dropdown

### Properties

```text
Size:          Xlarge, Large, Medium, Small, Xsmall
State:         Default, Hover, Focus, Disabled
Selection:     Placeholder, Selected
Status:        Default, Error
List:          Closed, Expanded
Leading icon:  On, Off
Supporting text: On, Off
```

### Trigger

1. Same geometric principles as Input, but a separate component. An Input
   instance pretending to be a Dropdown is not a Dropdown.
2. The trigger shows the selected value or placeholder plus a persistent trailing
   chevron from the approved set.
3. Chevron direction changes only in Expanded. Use the matching icon from the
   set; rotate a vector only if the icon system supports it.
4. Same states as Input: default, hover, focus, disabled, error.
5. Selected value uses `text/primary`; placeholder uses `text/placeholder`.

### Expanded list

1. The list is a separate nested or linked overlay component, never a copied
   list inside every Dropdown variant.
2. It aligns to the trigger's start and matches its width unless documented
   otherwise.
3. It uses `surface/raised`, `elevation/2`, a border token and an approved
   radius.
4. External placement is the parent's or overlay's job. No fixed page offsets
   inside the component.
5. Each option is a reusable `Dropdown Option` atom with Auto Layout, padding
   variables and a documented minimum height.
6. Option states: `Default`, `Hover`, `Selected`, `Disabled`, plus `Focused` if
   keyboard navigation is represented.
7. A selected option is distinguishable without colour: a check icon, a
   selection marker or a clear structural indicator.
8. Option label and secondary text use text styles, never local settings.
9. Long lists have a maximum height token and a vertical scroll behaviour. A list
   never grows past the intended viewport just because it has many options.
10. Empty, loading and no-results are separate optional list contents.
11. Focused options need a visible keyboard focus treatment.

---

## 5. Search field

```text
Size:         Xlarge, Large, Medium, Small, Xsmall
State:        Default, Hover, Focus, Disabled, Loading
Content:      Empty, Filled
Clear button: On, Off
Value:        Text property
Placeholder:  Text property
```

1. Separate component even though it shares geometry with Input. Its leading
   search icon is mandatory and fixed, not an arbitrary Instance Swap.
2. The trailing clear control appears only when a value exists and the field is
   enabled. It is an Icon Button instance with a proper hit area.
3. Loading shows a progress indication in the trailing area and preserves the
   field's dimensions.
4. Placeholder copy is a Text property; "Search" is only the default example.
5. Results, suggestions and filters are not part of this atom. Build them as a
   composite or overlay.
6. Add an error status only if a search query can genuinely be invalid in this
   product. An empty query is not an error.

---

## 6. Checkbox

```text
Selection:   Unchecked, Checked, Indeterminate
State:       Default, Hover, Focus, Disabled
Status:      Default, Error
Label:       On, Off
Description: On, Off
```

1. The control is square. Its visual size and its hit target both come from
   `03_Dimensions`; if the visual box is smaller than `size/target/minimum`, add
   a transparent hit area.
2. Use the approved check and indeterminate/minus icons. Never draw a custom
   checkmark.
3. Labelled checkbox is horizontal Auto Layout: control, then text block.
4. The text block holds a label and optional description in vertical Auto Layout.
5. The parent owns external spacing; the checkbox owns the gap between control
   and text.
6. Checked and Indeterminate stay visually distinct.
7. Error adds an error border, with the message at group level. Never colour only
   the label red.
8. Disabled uses disabled tokens for box, mark and text, and must not look
   selectable.
9. The focus ring surrounds the control and its hit target, not the whole label
   by default.
10. Never paste a checked glyph as a static vector. Use a nested icon instance.

---

## 7. Radio

```text
Selection:   Unselected, Selected
State:       Default, Hover, Focus, Disabled
Status:      Default, Error
Label:       On, Off
Description: On, Off
```

1. Circular control with a selected inner dot, never a checkmark.
2. Horizontal Auto Layout: control, then optional text block.
3. Same label/description structure and spacing logic as Checkbox.
4. A single Radio does not enforce group selection. `Radio Group` is a molecule
   that owns vertical spacing, group label, helper text and error message.
5. Selected needs a visible dot plus the selected semantic colour. Not colour
   alone.
6. Same focus and disabled principles as Checkbox.
7. Never use Radio for independent multiple selection.

---

## 8. Toggle (Switch)

```text
Selection:   Off, On
State:       Default, Hover, Focus, Disabled
Label:       On, Off
Description: On, Off
```

Selection and state are separate axes. The original single-axis list
(`Off-hover`, `On-focus`, …) multiplies out into unmaintainable names and makes
`Disabled` ambiguous about which position it is disabled in.

1. Track and thumb, both built from variables for dimension, radius, fill and
   border.
2. The thumb moves between Off and On; the component's external dimensions never
   change.
3. Use Auto Layout or controlled positioning that resizes predictably. Never a
   manually dragged thumb.
4. Labelled Toggle is horizontal Auto Layout with a label/description block.
   Control-before-text or text-before-control: pick one default, document it,
   stay consistent.
5. On and Off differ by both thumb position and colour.
6. The focus ring wraps the interactive track and hit area.
7. Disabled-On and Disabled-Off both preserve the underlying state visually while
   clearly reading as unavailable.
8. Never use a Toggle for something that needs an explicit Save. A switch applies
   immediately.

---

## 9. Avatar

```text
Size:    Xlarge, Large, Medium, Small, Xsmall
Content: Image, Initials, Icon
Status:  None, Online, Offline, Busy, Away
Badge:   On, Off
```

1. Square or circular per the global avatar shape rule, using a radius variable.
   Never a manual `50%` or `999`.
2. Image fill covers the frame. Use a stable placeholder in the master.
3. No image → initials, as a Text property, one or two characters.
4. No initials → an approved person icon.
5. Initials use typography and semantic colour variables only.
6. The status indicator is a nested element in a consistent position, with an
   outline separating it from the image behind it.
7. Status is supplementary. Where status meaning is critical, it needs a text
   equivalent elsewhere.
8. No external margins. The parent controls avatar-to-text spacing.
9. Never stretch. 1:1 aspect ratio always.

---

## 10. Badge / Tag

```text
Type:            Badge, Tag
Tone:            Neutral, Brand, Success, Warning, Error
Emphasis:        Subtle, Solid, Outline
Size:            Medium, Small
State:           Default, Hover, Focus, Active, Disabled
Leading icon:    On, Off
Trailing action: None, Remove
Label:           Text property
```

1. Horizontal Auto Layout: leading icon → label → optional remove action.
2. Internal padding and gaps from spacing variables.
3. Badge is informational and normally not removable. Tag represents a selected
   or filterable value and may expose Remove.
4. A removable Tag uses a nested icon button or a documented remove hit target,
   not a decorative X vector.
5. Do not make the whole Tag clickable just because it has a remove icon. Click
   and remove are separate behaviours, defined at a higher level.
6. Solid tones use `text/on-*` and `icon/on-*`. Solid warning uses
   `text/on-warning` and `icon/on-warning`.
7. Subtle tones use `surface/*-subtle` with matching text, icon and border
   tokens.
8. Outline uses a transparent or default surface with role-specific border and
   text tokens.
9. The label is one line. Truncation for long tag names is decided at the
   composite level.
10. A Badge is not interactive unless its specification explicitly allows it.

---

## 11. Tabs

```text
Size:    Large, Medium, Small
State:   Default, Hover, Focus, Active, Disabled
Content: Text, Text with icon
Badge:   On, Off
Layout:  Horizontal
```

1. Build a `Tab Item` atom and a separate `Tab List` composite. Never one giant
   component with every tab drawn by hand.
2. Tab Item is horizontal Auto Layout with optional leading icon, label and
   optional badge.
3. Active includes an indicator, not only a colour change — normally an underline
   or a selected surface.
4. The active indicator has its own height and colour variables and aligns
   consistently across items.
5. Tab List owns the gap or divider between items. Tab Item owns only its
   internal padding and content gap.
6. One resizing model per master: Hug for compact tabs, Fill for evenly
   distributed tabs. Do not mix without a property.
7. Horizontal overflow and scrolling belong to Tab List.
8. A disabled tab stays distinguishable and never looks active.
9. Focus is visible independently of Active.

---

## 12. Breadcrumbs

```text
Size:       Default, Small
Item state: Default, Hover, Focus, Current, Disabled
Home icon:  On, Off
Overflow:   None, Collapsed
Separator:  Chevron, Slash
```

1. `Breadcrumb Item` and `Breadcrumb Separator` are separate atoms; the trail is
   a composite.
2. The current page is not a link. It uses `text/primary`; ancestors use
   `text/link`.
3. Separators are decorative, using `icon/tertiary`. They must not compete with
   labels.
4. Auto Layout for the trail; the parent controls item-to-separator gap.
5. Long paths need a documented overflow variant with an ellipsis item. A trail
   must not wrap unpredictably by default.
6. The ellipsis is interactive only if it opens hidden ancestors.
7. The current item stays identifiable without colour — through non-link
   behaviour and a stronger text role.

---

## 13. Slider

```text
Size:        Default, Small
State:       Default, Hover, Focus, Active, Disabled
Status:      Default, Error
Value state: Minimum, Default, Maximum
Markers:     Off, On
Value label: Off, On
```

1. Track, filled range, thumb, optional markers and value label.
2. Variables for track height, thumb size, radius, colours and every internal
   distance.
3. The visual thumb may be small; the interactive hit area must meet
   `size/target/minimum`.
4. Filled range and thumb stay visible against the unfilled track and the
   surrounding surface.
5. Default, Hover, Focus and Active differ through semantic tokens and/or thumb
   geometry. Focus is always separately visible.
6. Error is only for a genuinely invalid selected value or range.
7. The value label is supplementary. If exact values matter, it is not the only
   way to read them.
8. Range Slider with two thumbs is a distinct component, not a duplicated
   single-thumb instance.
9. Never treat a hard-coded thumb x-position as the source of truth. Show a
   neutral default and document that the real position is data-driven.

---

## 14. Progress indicator

```text
Type:   Linear, Circular
Size:   Large, Medium, Small
State:  Determinate, Indeterminate, Success, Error
Label:  On, Off
Value:  Text property
```

1. Linear and Circular are separate component families under one group.
2. Linear has track and indicator fill; Circular has track and progress arc.
3. Standard progress uses the brand/action colour. Success and error roles only
   when the state genuinely means that.
4. Indeterminate never displays a fixed percentage.
5. Determinate may show a percentage label as a Text property.
6. Progress colour alone cannot carry a critical success or error outcome. Pair
   it with a label, icon or message at the parent level.
7. External size stays identical across states.
8. Rounded ends only if a radius variable specifies them.

---

## 15. Tooltip

```text
Tone:      Default, Inverse, Error
Placement: Top, Right, Bottom, Left
Arrow:     On, Off
Content:   Text
```

1. Content container plus optional arrow, sharing one surface token.
2. Default pattern is `surface/inverse` with `text/inverse`, unless the product
   defines another tooltip tone.
3. Content uses `typography/body/xsmall`.
4. Width hugs content up to a documented maximum, then wraps. It never grows
   indefinitely.
5. Tooltips are supplementary. Essential instructions, destructive consequences
   and validation messages never live only in a tooltip.
6. Placement is the overlay's or parent's job. No page-specific offsets inside
   the atom.
7. The arrow is decorative and does not change content padding.
8. An error tooltip explains context concisely; a field error still needs its
   inline treatment.
9. Elevation: `elevation/5`. Stacking: `z/tooltip`.

---

## 16. Divider

```text
Orientation: Horizontal, Vertical
Tone:        Subtle, Default, Strong
Inset:       None, Start, End, Both
```

1. A single semantic stroke or fill line built from border variables. Never a
   typed hex.
2. Horizontal fills available width; thickness comes from `border-width/*`.
3. Vertical fills available height only when the parent gives it a meaningful
   height.
4. A Divider owns no external margin. The parent defines the space around it.
5. Inset variants use spacing variables applied to the line, not invisible outer
   margins.
6. `border/subtle` by default. `border/default` or `border/strong` only when
   hierarchy genuinely needs more separation.
7. Never use a Divider as a substitute for spacing, grouping or a card boundary.

---

## 17. Wave 2 atoms

These are referenced by the molecule and template layers. Build them when the
layer that needs them is reached, and record them as known dependencies until
then rather than inventing local versions.

| Atom | Needed by | Note |
|---|---|---|
| `Skeleton` | Table, Drawer, Modal, every Loading state | Shape primitive: line, block, circle. Uses `surface/sunken`, no content, no text. |
| `Link` | Breadcrumbs, Cell / Link, legal copy | Inline text link with Default, Hover, Focus, Visited, Disabled. If Visited is built, create `text/link-visited`. |
| `Menu` | Cell / Actions, Header Nav overflow | Overflow menu built on the Dropdown expanded-list pattern; do not fork the list component. |
| `Toast` | Alert's non-blocking counterpart | Transient status message. Distinct from Alert, which persists in layout. Uses `z/toast`. |
| `Segmented control` | Date/Time picker, compact filters | Only if the product needs it; otherwise use Tabs or Radio. |

---

## 18. Quality gate

Before publishing any atom:

- [ ] Built with Auto Layout.
- [ ] Every colour, text style, radius, stroke, dimension, padding and gap is a
      variable or approved style.
- [ ] No raw hex, ad-hoc local style, typed spacing, arbitrary radius or
      unapproved icon.
- [ ] No external spacing baked into the component.
- [ ] Internal padding and gaps controlled by variables.
- [ ] All specified sizes, states and optional-content properties exist.
- [ ] Optional icons and content toggle off without leaving orphan gaps.
- [ ] Icons are instances from the approved set, with Instance Swap where the
      icon can vary.
- [ ] Text uses an approved `typography/*` style.
- [ ] Text and icon colours use the semantic token appropriate to the surface
      they sit on.
- [ ] Solid brand, success, warning and error surfaces use matching `text/on-*`
      and `icon/on-*`.
- [ ] Final contrast verified for every state, in Light and Dark.
- [ ] Focus is visible and distinct from Hover, Active and Selected.
- [ ] Disabled is distinct and does not rely only on lowered opacity.
- [ ] Error carries meaning beyond colour.
- [ ] External geometry stays stable across Default, Hover, Focus, Error and
      Loading.
- [ ] Layer names, component name, properties and values follow the naming rules.
- [ ] Description documents purpose, limits and exclusions.
- [ ] Tested at Hug contents and Fill container where relevant.
