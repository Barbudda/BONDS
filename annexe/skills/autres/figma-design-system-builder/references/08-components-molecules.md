# 08 — Layer 3: Molecules

Molecules combine Layer 2 atoms into coherent patterns. They may have their own
layout, state and behaviour. They must never recreate the visual logic of their
children.

## Contents

1. Global molecule rules
2. Pagination
3. Alert
4. Table
5. Sidebar Nav
6. Header Nav
7. Drawer
8. Modal
9. Date/Time Picker
10. Quality gate

---

## 1. Global molecule rules

### Composition first

1. Before drawing anything, check whether an existing atom already does the job.
2. Use atoms as nested instances. Typical dependencies:

```text
Pagination        → Button / Icon Button, Input, Dropdown
Alert             → Icon, Button / Icon Button, typography/* styles
Table             → Checkbox, Radio, Badge/Tag, Avatar, Input, Dropdown,
                     Button, Icon Button, Tooltip, Divider, Skeleton
Sidebar Nav       → Icon, Badge/Tag, Avatar, Button / Icon Button, Tooltip
Header Nav        → Button, Icon Button, Avatar, Badge/Tag, Search field
Drawer            → Button, Icon Button, Divider, typography/* styles
Modal             → Button, Icon Button, Input, Dropdown, Search field,
                     Checkbox, Radio, Toggle, Divider, Progress indicator
Date/Time Picker  → Input, Button, Icon Button, Tabs, Dropdown, Tooltip
```

3. Never redraw an atom inside a molecule. A Modal's close control is an Icon
   Button instance, not a drawn X.
4. Never detach an atom instance.
5. If an atom lacks a property a molecule needs, add it to the atom first. A
   local fork for one molecule is how a system starts to fragment.

### Variables and styles

1. Variables for every molecule-level colour, gap, padding, radius, border,
   dimension, opacity and elevation.
2. Text styles for every text layer.
3. Semantic colour only. A primitive assigned on a molecule is a bug.
4. A molecule may apply a surface, border, overlay or elevation token to its own
   container. Nested atoms keep their own state tokens.
5. No external margins. The parent layout owns outer spacing.

### Internal and external geometry

1. The molecule owns its internal sections and their gaps — Modal
   header/body/footer spacing, Table cell padding.
2. The page, layout or parent composite owns placement, page margins and the
   relationship to neighbouring molecules.
3. Auto Layout for all content-driven areas.
4. Constraints and min/max dimensions for responsive behaviour. Never fixed x/y
   positions faking a responsive layout.
5. Separate the visual frame, the scrollable content area and the fixed controls
   when the pattern needs it.

### State model

1. State belongs to the narrowest component that can own it.
2. A Modal can be Loading while its submit button is separately Loading or
   Disabled.
3. A Table can be Loading while individual rows are Selected, Disabled or Error.
4. No state is carried by colour change alone. Provide structural feedback: a
   focus outline, a selection indicator, a loading indicator, a message, an icon.
5. External size stays stable across states. A loading button, selected row or
   errored field must not cause layout jumps.

### Naming

```text
Modal / Type=Form / Size=Medium / State=Default / Footer=On
Table / Density=Medium / Selection=Multiple / State=Loaded
Drawer / Placement=Right / Size=Medium / State=Open
Pagination / Type=Numbered / Size=Medium / State=Default
```

### Accessibility baseline

1. Check contrast of every final text, icon, border and surface combination.
2. Interactive molecules and their nested interactive atoms need visible focus.
3. Nothing essential is available only via hover, tooltip, colour, or an icon
   with no label.
4. Layer hierarchy matches keyboard order: header before body before footer;
   table header before rows; drawer title before nav items.
5. Define empty, loading, error and disabled treatments wherever the molecule
   presents asynchronous data or interactive choices.
6. A destructive action is visually and textually clear. A red icon is not
   enough.

---

## 2. Pagination

Navigation among discrete pages of a known result set. Not a substitute for
lazy-loading or infinite scroll.

```text
Type:                 Numbered, Simple, Compact
Size:                 Large, Medium, Small
State:                Default, Disabled
Current page:         Number property
Total pages:          Number property
First/Last controls:  On, Off
Previous/Next:        On, Off
Page-size selector:   On, Off
Page-size:            Text or Number property
Overflow:             On, Off
```

```text
Pagination
├── Previous control     → Icon Button or Button instance
├── First-page control   → Icon Button instance, optional
├── Page item            → Pagination Item molecule
├── Ellipsis item        → non-interactive text/visual item
├── Next control         → Icon Button or Button instance
├── Last-page control    → Icon Button instance, optional
└── Page-size selector   → Dropdown instance, optional
```

1. `Pagination Item` is a reusable molecule with Default, Hover, Focus, Active
   and Disabled.
2. The current page is structurally identifiable, not colour-only.
3. Previous/Next use approved directional icons and are disabled at the first and
   last page.
4. Never show page numbers for pages that do not exist.
5. Ellipsis marks an omitted range. It is not a page button unless a documented
   interaction makes it one.
6. Active-page item dimensions stay stable relative to inactive items.
7. When space is tight use `Compact`: previous, "page X of Y", next. Numbered
   pagination never silently wraps to two lines.
8. The page-size selector is a separate Auto Layout sibling, outside the numbered
   sequence.
9. Labels like "Previous", "Next", "Page 3 of 12" use text styles and are Text
   properties where appropriate.
10. Prototype order is logical: Previous → page items → Next.

---

## 3. Alert

An important contextual status, feedback, warning or error that persists in the
layout until dismissed or resolved. Transient messages are Toast, not Alert.

```text
Tone:        Neutral, Brand, Success, Warning, Error
Emphasis:    Subtle, Solid, Outline
Size:        Default, Compact
State:       Default, Loading
Icon:        Auto, On, Off
Title:       On, Off
Description: On, Off
Action:      None, Primary, Secondary
Dismiss:     On, Off
```

```text
Alert
├── Status icon      → approved Icon instance, optional
├── Content block
│   ├── Title        → text style, optional
│   └── Description  → text style, optional
├── Action group     → Button instance, optional
└── Dismiss control  → Icon Button instance, optional
```

1. Horizontal Auto Layout: a content block that can grow, an action area that
   stays aligned.
2. The content block is vertical Auto Layout: title, then optional description.
3. The Alert owns internal padding and its icon/content/action gaps. The parent
   owns spacing around it.
4. Token roles by emphasis:

```text
Subtle  → surface/{tone}-subtle + border/{tone}-subtle + text/{tone} + icon/{tone}
Solid   → surface/{tone} + text/on-{tone} + icon/on-{tone}
Outline → surface/default + border/{tone} + text/{tone} + icon/{tone}
```

5. Neutral uses the neutral equivalents: `surface/default`, `border/default`,
   `text/primary`, `icon/primary`.
6. Solid warning uses `text/on-warning` and `icon/on-warning`, not white.
7. `Icon=Auto` selects the tone-appropriate status icon. Colour is never the only
   carrier of meaning.
8. Dismiss is an Icon Button with a documented accessible label.
9. `Dismissed` is not a visual variant. Dismissal is a prototype interaction or
   documented behaviour — a permanently hidden variant is dead weight in the
   file.
10. Actions are Button atoms. Two at most.
11. Loading is only for a status area awaiting resolution, and does not replace
    existing important information with a spinner.
12. Long instructions, complex form controls and multiple unrelated actions
    belong in a Drawer or Modal, not an Alert.

---

## 4. Table

Structured, comparable data in rows and columns. It is a composite system, not
one monolithic frame.

### Table-level properties

```text
Density:        Comfortable, Medium, Compact
State:          Loaded, Loading, Empty, Error
Selection:      None, Single, Multiple
Header:         On, Off
Footer:         None, Summary, Pagination
Borders:        None, Horizontal, Full
Row interaction: None, Hover, Selectable, Clickable
Sticky header:  On, Off
Column resize:  On, Off
```

### Child components

```text
Table
├── Table Header Row
│   └── Table Header Cell
├── Table Body
│   └── Table Row
│       ├── Cell / Select      ├── Cell / Dropdown
│       ├── Cell / Text        ├── Cell / Checkbox
│       ├── Cell / Numeric     ├── Cell / Radio
│       ├── Cell / Icon        ├── Cell / Switch
│       ├── Cell / Avatar      ├── Cell / Date
│       ├── Cell / Badge       ├── Cell / Progress
│       ├── Cell / Link        ├── Cell / Actions
│       ├── Cell / Input       └── Cell / Empty
├── Table Empty State
├── Table Loading State
├── Table Error State
└── Table Footer
    ├── Table Summary, optional
    └── Pagination instance, optional
```

### Table frame

1. Vertical Auto Layout containing Header, Body and optional Footer.
2. A separate horizontal Auto Layout frame per row.
3. Every row uses the same column width contract. Never drag cells until they
   look aligned.
4. Each column declares one width mode:

```text
Fixed    → known width from a size variable
Hug      → content width with defined min/max
Fill     → distributes available width
Min/Max  → fluid, constrained by variables
```

5. Document the column model in the component description or an adjacent spec.
6. The Table owns cell padding, row height, dividers and header/body hierarchy.
   The parent owns external spacing.
7. Density tokens change row height and cell padding. Never hand-edit each cell.
8. Header and body cell alignment is identical per column.
9. Tables wider than their parent use a scroll container or a documented overflow
   rule. Never shrink text and controls below usable size to avoid a scrollbar.
10. A sticky header keeps its surface and border/elevation when detached from
    the scrolling rows. Stacking uses `z/sticky`.

### Table row

```text
State:       Default, Hover, Focus, Selected, Disabled, Error, Loading
Interaction: None, Clickable, Selectable
Density:     Comfortable, Medium, Compact
```

1. Hover, Focus and Selected exist only on interactive or selectable rows.
2. Selected means more than a background wash: include a selected Checkbox/Radio
   or another explicit mechanism. The wash itself uses `overlay/selected`.
3. If the row is clickable, do not also make every cell a competing action
   without a documented interaction hierarchy.
4. Buttons, Icon Buttons, Inputs and Dropdowns inside a row must be visually
   distinct from row selection.
5. Row dividers use `border/subtle` or documented table border tokens.
6. Loading uses Skeleton or Progress while keeping the row's height and column
   structure.
7. Error is a row-level load/save failure: an error icon or message, not a red
   row fill.
8. Disabled rows are rare. Use only when the data or action is unavailable, and
   keep the text readable.

### Header cell

```text
Alignment: Start, Center, End
Sort:      None, Ascending, Descending
Selection: None, Checkbox
Content:   Text, Text with tooltip, Text with action
```

1. `typography/label/small` with `text/secondary`.
2. Numeric columns align End in both header and body.
3. Sort affordance uses an approved icon and never appears on unsortable columns.
4. Sortable headers have Default, Hover, Focus and Active states.
5. Tooltips for truncated or abbreviated headers. Essential column meaning is
   never icon-only.
6. The selection header uses a Checkbox atom supporting unchecked, checked and
   indeterminate.

### Cell contract

Every cell shares:

```text
Alignment: Start, Center, End
Overflow:  Wrap, Truncate, Clip
State:     Default, Hover, Focus, Error, Disabled
Density:   Comfortable, Medium, Compact
```

1. The cell owns internal padding from variables.
2. The cell follows the table's density contract and never sets its own row
   height.
3. Content is vertically centred by default. Multi-line text follows the
   documented alignment rule and must not break row alignment.
4. Choose overflow per column deliberately: truncate for single-line operational
   tables, wrap only where row growth is acceptable.
5. Truncated text needs a Tooltip or another route to the full value when the
   value matters.
6. One primary interaction per cell. More than one → `Cell / Actions`.
7. Never place raw icons, badges or manually styled text directly in a row.

**Cell / Text** — `Content: Primary, Secondary, Two-line`, `Emphasis: Default,
Strong, Muted`, `Overflow: Wrap, Truncate`. Approved text styles with
`text/primary`, `text/secondary` or `text/tertiary`. Two-line is vertical Auto
Layout: value, then supporting text. Colour never carries a relationship on its
own.

**Cell / Numeric** — `Format: Number, Currency, Percent, Date-time, Duration`,
`Trend: None, Positive, Negative, Neutral`. Align End. Use tabular numerals if
the font supports them. Trend icon and colour are supplementary: include `+`,
`−`, a label or an unambiguous value change. Never red/green alone.

**Cell / Icon** — `State: Default, Muted, Status`, `Tooltip: On, Off`. Approved
icon instances only. Decorative icons use `icon/tertiary`. Functional or
ambiguous icons need a Tooltip and a documented label.

**Cell / Avatar** — `Avatar: Image, Initials, Icon`, `Text: None, Name, Name with
secondary`. Nested Avatar atom. With a name, use the `Cell / Text` structure
beside it with a spacing variable. The Avatar is not a separate action unless
documented.

**Cell / Badge** — `Tone`, `Emphasis` as per the Badge atom, nested as an
instance. A Badge is never the only indication of critical status where a text
equivalent is needed.

**Cell / Link** — `State: Default, Hover, Focus, Visited, Disabled`,
`Icon: None, Leading, Trailing`. Semantic link colour, clear focus. Use only when
the value navigates. If Visited is built, `text/link-visited` must exist.

**Cell / Input** — `State: Default, Focus, Filled, Error, Disabled`. Input atom
instance. Inline editing preserves row height; pick a density that fits the Input
size. Validation errors surface through the Input's error state plus a documented
cell/row error pattern.

**Cell / Dropdown** — `State: Default, Focus, Filled, Error, Disabled`. Dropdown
atom instance. The expanded list is an overlay that renders above neighbouring
rows and must not be clipped by the row frame.

**Cell / Checkbox and Cell / Radio** — atoms only, centre-aligned unless the
column rule says otherwise. Selection cells use a dedicated narrow column; do not
mix a selection control with a text value in one cell by default.

**Cell / Switch** — Toggle atom only. A switch in a table applies immediately. If
a save step is needed, use a different editing pattern.

**Cell / Date** — `typography/body/small` or the documented table style.
Consistent formatting across the whole table. Alignment follows the table's
convention.

**Cell / Progress** — `Type: Linear, Value, Linear with value`, `State: Default,
Success, Error`. Progress Indicator atom. Include a text value where exact
progress must be understood.

**Cell / Actions** — `Type: Inline, Overflow menu`, `Actions: 1, 2, 3+,
Disabled`. Button or Icon Button instances. Prefer an overflow menu beyond two
secondary actions. A destructive action is never the visually dominant default.
Icon-only controls need Tooltips.

**Cell / Select and Cell / Empty** — Select holds the table-selection Checkbox or
Radio. Empty preserves grid width and row height with no interactive content;
never delete the cell frame and break alignment.

### Empty, loading and error

1. Empty is a full-width content row: clear title, supporting text, optional
   action Button.
2. Loading uses Skeleton rows replicating column geometry, or a centred Progress
   Indicator for a small table. Never show fake data as loading content.
3. Error uses an Alert or a full-width error row with a retry Button where retry
   is possible.
4. Keep the Header visible in Empty and Error states when it explains what data
   is expected.

### Footer

1. Optional: summary data, selected-row actions or Pagination.
2. Uses a surface/border treatment separating it from the body where needed.
3. Pagination is always the Pagination molecule, never hand-made page controls.
4. Bulk actions for selected rows live in a documented bulk-action bar or footer
   variant, never scattered inside body rows.

---

## 5. Sidebar Nav

Persistent or contextual navigation through major product areas.

```text
Mode:          Expanded, Collapsed
Width:         Default, Compact
State:         Default, Loading
Header:        On, Off
Footer:        On, Off
Groups:        Single, Multiple
Nav item type: Link, Expandable, Action
```

```text
Sidebar Nav
├── Brand/header area, optional
├── Scrollable navigation area
│   ├── Nav Group, optional
│   │   ├── Group label
│   │   └── Nav Item
│   └── Nav Item
└── Footer area, optional
    ├── Divider
    ├── Profile/Avatar pattern
    └── Secondary action
```

Nav Item:

```text
State:      Default, Hover, Focus, Active, Disabled
Content:    Icon, Icon with label, Icon with label and badge
Hierarchy:  Level 1, Level 2
Expandable: On, Off
Expanded:   On, Off
```

1. Build `Sidebar Nav Item` and `Sidebar Nav Group` before the Sidebar itself.
2. Approved icon instances. Collapsed icon-only navigation requires a Tooltip on
   hover and focus, plus an accessible label.
3. The active item uses an indicator, selected surface or typography change in
   addition to colour.
4. Expanded and Collapsed never change the semantic order of items.
5. Collapsed hides labels visually only; icon order and Tooltips preserve
   discoverability.
6. One dedicated scrollable nav region. Header and Footer sit outside it when
   they must stay fixed.
7. Groups own their label/item spacing. The Sidebar owns spacing between groups
   and its overall internal padding.
8. Nested items indent using spacing variables, never blank layers.
9. The expandable chevron is an approved icon with its own expanded state.
10. No page content controls, marketing content or unstructured cards in a core
    Sidebar Nav.
11. Mobile sidebar behaviour is a Drawer composition, built as a separate
    responsive pattern rather than by stretching the desktop component.
12. Stacking uses `z/navigation`.

---

## 6. Header Nav

Global navigation and account actions in a horizontal top bar.

```text
Size:               Default, Compact
State:              Default, Loading
Brand:              On, Off
Primary navigation: On, Off
Search:             On, Off
Actions:            None, 1, 2, 3+
Profile:            On, Off
Divider:            On, Off
```

```text
Header Nav
├── Start area
│   ├── Brand/logo, optional
│   └── Primary navigation items, optional
├── Centre area
│   └── Search field, optional
└── End area
    ├── Action Icon Buttons
    ├── Badge/notification indicator, optional
    └── Avatar/profile trigger, optional
```

1. One horizontal Auto Layout parent with start, centre and end groups. Centre
   may Fill; start and end Hug.
2. Navigation overflow uses a layout property or a separate responsive pattern.
   Nav items never overlap account actions.
3. Header nav items are reusable child molecules with Default, Hover, Focus,
   Active and Disabled.
4. Active state is distinct through indicator, typography or surface, not colour
   alone.
5. Every icon-only header action is an Icon Button with a Tooltip and an
   accessible label.
6. Notification counts use the Badge atom, never a drawn circle with text.
7. The profile control is the Avatar atom or a profile-trigger molecule built
   from it.
8. The Header owns internal padding, height and group gaps. The page layout owns
   the space below it.
9. Content is vertically centred; every nested action keeps its minimum target.
10. On small layouts, excess nav and actions move into an approved overflow menu
    or Drawer. The header does not wrap to a second line unless designed to.
11. Elevation `elevation/3`, stacking `z/navigation`.

---

## 7. Drawer

A contextual panel sliding from a screen edge, for navigation, details, filters
or secondary workflows that do not need a blocking modal.

```text
Placement:     Left, Right, Bottom
Size:          Small, Medium, Large
State:         Open, Loading, Error
Header:        On, Off
Footer:        On, Off
Overlay:       On, Off
Close control: On, Off
Content:       Empty, Text, Form, Navigation, Filter
```

```text
Drawer
├── Scrim/overlay, optional
└── Drawer panel
    ├── Header, optional
    │   ├── Title/subtitle block
    │   └── Close Icon Button
    ├── Scrollable body
    └── Footer, optional
        ├── Divider
        └── Button group
```

1. Scrim and panel are separate layers. The scrim uses `overlay/scrim` and is
   never baked into the panel's fill.
2. The panel uses `surface/raised`, `elevation/4`, approved radius rules and
   border tokens.
3. Header and footer stay fixed while long body content scrolls.
4. The body is a vertical Auto Layout container using nested atoms for forms,
   navigation and filters.
5. The close control is an Icon Button instance following the atom's target rule.
6. Footer buttons are Button instances: secondary first, primary last in LTR,
   unless platform standards say otherwise.
7. Do not use a Drawer for a short binary confirmation — that is a Modal. Do not
   use it for a tooltip-sized explanation.
8. Error shows an Alert or a dedicated error body with an optional retry. Never
   turn the whole panel red.
9. Loading keeps panel chrome and dimensions stable, with Skeleton or Progress in
   the body.
10. Left/Right width and Bottom height come from size variables, never a
    page-specific hard-coded width.
11. Placement determines entrance direction and border/radius rules. Never
    rotate a side drawer frame to make a bottom drawer.
12. Stacking: scrim `z/scrim`, panel `z/dialog`.

---

## 8. Modal

Blocks interaction with the page until the user completes, cancels or dismisses a
focused task. A stable shell with flexible body slots.

```text
Type:              Confirmation, Information, Form, Upload, Selection,
                   Destructive, Full-screen
Size:              Xsmall, Small, Medium, Large, Xlarge, Full-screen
State:             Default, Loading, Success, Error, Empty
Header:            On, Off
Footer:            None, Single action, Two actions, Three actions
Close control:     On, Off
Dismiss behaviour: Dismissible, Non-dismissible
Scroll:            Body only, Whole modal, None
```

```text
Modal
├── Scrim
└── Dialog panel
    ├── Header, optional
    │   ├── Icon/illustration, optional
    │   ├── Title and subtitle block
    │   └── Close Icon Button, optional
    ├── Scrollable body slot
    └── Footer, optional
        ├── Divider
        └── Button group
```

### Shell

1. Build the shell separately from body patterns. Every Modal type reuses the
   same shell rather than being redrawn.
2. The scrim is separate and uses `overlay/scrim`.
3. The panel uses `surface/raised`, `elevation/4`, semantic border tokens and
   approved radius variables.
4. Vertical Auto Layout panel with Header, Body and Footer as explicit children.
5. The Modal owns header/body/footer padding and internal gaps. The screen owns
   no external modal margin — use constraints and max-width instead.
6. Long content scrolls inside the Body by default, with Header and Footer fixed
   when the action must stay reachable.
7. Title uses a heading style, body uses body styles. No local typography.
8. The close control is an Icon Button instance, and is absent when a modal is
   deliberately non-dismissible.
9. Close and Cancel are not duplicates: Cancel is an explicit non-destructive
   choice, close is a dismissal affordance.
10. If both exist, their outcome is identical and documented.
11. Footer buttons are atom instances and keep stable placement in Loading.
12. The primary action's Loading replaces its content with an indicator while
    keeping button size stable and preventing duplicate submission.
13. Never use a Modal for navigation, several unrelated tasks, or long
    unstructured content that needs page-level browsing.

### Body patterns

**Type=Confirmation** — body: title plus optional explanation; footer: Cancel and
a primary confirm. One clear consequence. Destructive confirmation uses an
explicit label such as "Delete project", never generic "Confirm". A checkbox is
not a way to make a simple confirmation feel more serious. Default focus and
emphasis must not lead to accidental destructive confirmation.

**Type=Information** — body: title, description, optional illustration and link;
footer: a single acknowledgement or none. For concise blocking information only.
Non-blocking content belongs in an Alert, Tooltip or Toast. No form inputs, no
large action sets.

**Type=Form** — body: grouped fields, helper text, validation messages; footer:
Cancel plus a primary submit. States: Default, Validation error, Submitting,
Server error, Success.

1. Input, Dropdown, Search field, Checkbox, Radio and Toggle as nested instances.
2. Group fields in vertical Auto Layout with spacing variables.
3. Each field keeps its own label, helper and error pattern from the atom.
4. Modal-level server errors appear above the form or in an Alert. Do not put
   every field into error without a field-specific reason.
5. Validation errors preserve entered values.
6. Submit stays disabled only per a documented rule. Disabled is not validation
   feedback after a submission attempt.
7. Long forms scroll the body while the footer stays available.
8. One primary submit action in the footer.

**Type=Upload** — body: Dropzone, constraints, optional file list, progress, file
errors; footer: Cancel plus upload/continue where required. States: Empty,
Drag-over, File selected, Uploading, Success, Error, Disabled.

1. The Dropzone is a reusable nested molecule, not a dashed rectangle drawn
   inside one Modal.
2. It contains an approved upload icon, a title, descriptive constraints, an
   optional secondary Button for file selection, and an optional file-type hint.
3. Default, Drag-over, Focus, Disabled and Error are visually distinct.
   Drag-over and focus need a visible border or focus treatment, not a subtle
   background shift.
4. Semantic surface/border/text/icon tokens throughout. Error includes a message,
   not only a red border.
5. Selected files become a reusable `Upload File Item`: file icon or thumbnail,
   name, metadata, progress, error text, and a Remove Icon Button where allowed.
6. File actions use Icon Button atoms, never a drawn X.
7. Uploading uses the Progress Indicator atom and preserves list geometry.
8. The Dropzone's external size comes from a size/min-height token; the Modal
   body controls only its placement.

**Type=Selection** — body: Search field, filter controls, a selectable list or
table, plus empty/loading/error results; footer: Cancel and Apply/Select where
required. `Selection: Single, Multiple`. Single selection uses Radio or a clear
selected-item treatment; multiple uses Checkbox. Selection count and the Apply
action update as a documented property or prototype state. Empty and no-results
are explicit body variants.

**Type=Destructive** — body: clear title, consequence description, optional
irreversible-data detail; footer: Cancel plus a destructive Button. Optional
typed acknowledgement only when product risk requires it. Uses
`action/destructive/*`. The dangerous action must not look identical to a generic
primary action. Typed confirmation uses an Input atom with the expected text
documented.

**Type=Full-screen** — only when the workflow cannot fit an ordinary modal:
complex editor, multi-step task, dense selection, mobile form. Header action
hierarchy and close/cancel behaviour stay explicit. The body may be more complex
but still composes atoms and molecules. Not a substitute for a normal page route
without a product reason.

### Modal states

| State | Required treatment |
|---|---|
| Default | Fully interactive body and actions |
| Loading | Shell preserved; Progress or Skeleton in body, or a loading primary action |
| Success | Clear success icon/message and a next action; never green fill alone |
| Error | Alert or contextual errors, user data preserved, a retry or correction path |
| Empty | Clear empty-state message and an optional action |

---

## 9. Date/Time Picker

A field trigger plus an expanded calendar/time overlay. The overlay is a reusable
molecule; never build a one-off calendar inside a form.

```text
Type:             Date, Time, Date-time, Date range
Size:             Xlarge, Large, Medium, Small, Xsmall
State:            Default, Hover, Focus, Disabled, Expanded
Status:           Default, Error
Selection:        Empty, Single date, Range start, Range end, Range complete
Date constraints: None, Past disabled, Future disabled, Min/Max range
Time format:      24-hour, 12-hour
Footer:           None, Apply/Cancel, Clear/Apply
```

```text
Date/Time Picker
├── Field trigger        → Date Picker Field molecule
│   ├── Label/helper/error pattern, optional
│   ├── Selected value or placeholder
│   └── Calendar/clock icon
└── Expanded overlay
    ├── Calendar header
    │   ├── Previous month Icon Button
    │   ├── Month/year selector
    │   └── Next month Icon Button
    ├── Weekday row
    ├── Calendar grid
    │   └── Date Cell
    ├── Time selector, optional
    └── Footer actions, optional
```

### Field trigger

1. Its own molecule, using Input's geometry and validation principles. Not a
   generic Input instance without date-specific properties.
2. Placeholder, filled, focus, disabled and error tokens consistent with Input.
3. An approved calendar or clock icon.
4. Selected value `text/primary`, placeholder `text/placeholder`.
5. The value is a Text property for design examples; runtime formatting is
   implementation-controlled but must follow a documented format.
6. Range values have a documented single-line display format and truncation rule.

### Calendar overlay

1. `surface/raised`, `elevation/2`, border and radius variables, aligned to the
   trigger per a documented placement rule. Stacking `z/dropdown`.
2. The overlay owns its internal padding and section gaps. The parent form does
   not supply calendar spacing.
3. Month navigation uses Icon Button instances, disabled at min/max boundaries.
4. Month/year selectors are Dropdown instances or a documented picker molecule.
   Never draw a non-interactive fake selector where selection is required.
5. Weekday labels use a compact label or caption style, aligned to the columns.
6. `Date Cell` is a reusable child:

```text
State:   Default, Hover, Focus, Selected, Today, Disabled,
         In-range, Range-start, Range-end
Content: Day number
```

7. Date Cell uses a consistent square or circular hit target from size variables.
8. Selected, Today and Focus are distinguishable without colour: a selected
   surface or indicator, a Today outline treatment, a focus ring.
9. Disabled dates never look selectable and stay distinguishable from available
   ones.
10. Ranges use explicit start and end caps with a continuous in-range treatment.
    A range is never two disconnected selected dates.
11. The grid keeps seven columns. Empty leading and trailing slots stay
    structurally present where alignment needs them.
12. Never hard-code weekday names or locale formats into a generic master. Use
    example content and document that localisation changes labels, order and
    format.

### Time selector

1. Present in Time-only and Date-time variants.
2. Hour, minute and optional AM/PM controls built from approved Dropdown, Input
   or segmented-control patterns. Never typed values in the master.
3. 24-hour and 12-hour are explicit variants; never mix AM/PM into a 24-hour
   pattern.
4. Invalid or unavailable times get a visible error or helper treatment.
5. Time zone is a higher-level form requirement — a labelled Dropdown or text
   context, never an unexplained offset.

### States

1. `Expanded` means trigger plus overlay, with the trigger visibly associated
   through its focus/border state.
2. `Error` means an invalid value or range, explained in text.
3. `Loading` only where availability data is asynchronous; overlay dimensions
   stay stable with a loading pattern in the relevant region.
4. Date range shows Clear/Apply only where the product uses deferred
   confirmation. Immediate selection needs no Apply button.
5. The overlay must not be clipped by a parent frame. Document its layering
   explicitly.

---

## 10. Quality gate

Before publishing a molecule:

- [ ] Composes existing atoms as nested instances wherever an atom exists.
- [ ] Does not redraw Button, Input, Icon Button, Checkbox, Dropdown, Avatar,
      Badge, Tooltip, Divider, Skeleton or any other available atom.
- [ ] All molecule-level visual properties use variables and approved styles.
- [ ] No raw hex, manual radius, arbitrary spacing, local typography or
      unapproved icon.
- [ ] No external margin; the parent owns placement.
- [ ] Internal sections use Auto Layout and spacing variables.
- [ ] All required properties, states, and empty/loading/error treatments exist.
- [ ] Focus, selected, disabled and error do not rely on colour alone.
- [ ] Nested controls keep their own states and hit-target rules.
- [ ] Long-content, scroll, truncation and overlay behaviours are documented.
- [ ] Modal/Drawer/Table state changes cause no uncontrolled geometry jumps.
- [ ] Table children share one column-width and row-density contract.
- [ ] Every icon-only actionable control has a Tooltip and label requirement.
- [ ] Layer hierarchy matches keyboard and reading order.
- [ ] Name, properties and values follow the naming convention.
- [ ] Description records purpose, intended use, exclusions and atom
      dependencies.
