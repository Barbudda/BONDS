# 09 — Layer 4: Page templates

Ready-to-configure pages built from atoms and molecules. They define page
structure, layout regions, responsive behaviour, states and content slots. They
never recreate lower-level UI.

Covered templates: Login / Sign-up, Contact, 404, 500, User profile.

## Contents

1. Global rules
2. Login / Sign-up
3. Contact page
4. 404 page
5. 500 page
6. User profile page
7. Quality gate

---

## 1. Global rules

### The hierarchy is mandatory

```text
Layer 1 — Foundations / variables
    ↓
Layer 2 — Atoms
    ↓
Layer 3 — Molecules
    ↓
Layer 4 — Page template
```

1. Before creating any UI element, look for an atom or molecule that already
   serves the purpose.
2. Use them as nested instances.
3. Never redraw, detach, flatten or locally fork an atom or molecule in a
   template.
4. If a needed atom or molecule does not exist, document it as a missing
   dependency before creating any placeholder. Never silently create an
   ungoverned replacement.
5. Templates may use simple layout frames and content slots, but every control
   and reusable pattern comes from the libraries.

### Variables and styles

1. Semantic colour tokens only, on every container, text and indicator.
2. Text styles on every text layer.
3. Variables for page padding, grid gap, max width, section spacing, radius,
   border, elevation and all dimensions.
4. No raw hex, manual font settings, arbitrary spacing, radius, opacity or
   shadow values.
5. No primitives on a page. Templates use semantic tokens; semantic tokens
   resolve to primitives.

### External and internal

```text
Page template → page-level grid, padding, max width, regions
Section       → spacing among its direct child molecules
Molecule      → its own internal structure and padding
Atom          → its own internal padding and minimum dimensions
```

1. Templates define page-level and section-level spacing through variables.
2. They never override internal spacing inside nested components unless a
   documented property allows it.
3. No arbitrary margin layers to force alignment. Parent Auto Layout, grid and
   spacing variables only.
4. Components stay correctly aligned when content length changes, error messages
   appear, or a translation expands the text.

### Template properties

Expose properties that affect reusable structure, not page-specific content.

```text
Theme:    Light, Dark
Viewport: Desktop, Tablet, Mobile
Header:   None, Minimal, Full
Sidebar:  None, Expanded, Collapsed
State:    Default, Loading, Empty, Error
```

Text properties for copy that naturally varies:

```text
Title
Subtitle
Primary action label
Secondary action label
Help/contact copy
```

Instance Swap properties for approved illustrations, brand mark variants and
social icons — only where those variants belong to the design system.

### Responsive

1. Build Desktop, Tablet and Mobile as explicit variants or frames governed by a
   documented responsive rule. Design frame widths: 1440 / 834 / 390.
2. Auto Layout and constraints before device-specific copies.
3. On small layouts, content stacks in a logical reading order. Never just scale
   desktop proportions down.
4. Header navigation overflow uses the documented Drawer or Header Nav pattern,
   never manually hidden items.
5. Full-width form controls are fine on small screens; minimum targets never
   shrink.
6. No horizontal page scrolling except in components designed for it — a wide
   Table, horizontal Tabs.
7. Text reflows without overlap, clipping or hard line breaks inserted for one
   viewport.

### Template states

```text
Default
Loading
Empty
Field validation error
Server / network error
Success
Unauthenticated / restricted, where relevant
```

1. Preserve user input on validation and server errors.
2. Page-level and form-level status uses the Alert molecule.
3. Field-specific errors use the Input/Dropdown error states.
4. Loading uses Progress Indicator or Skeleton. Never simulate loading by dimming
   the whole page with no explanation.
5. Never use colour alone to indicate a state.

### Naming

```text
Page / Template=<name> / Viewport=<viewport> / State=<state>
```

```text
Page / Template=Login / Viewport=Desktop / State=Default
Page / Template=Sign-up / Viewport=Mobile / State=Validation error
Page / Template=Profile / Viewport=Desktop / Sidebar=Expanded / State=Loading
```

---

## 2. Login / Sign-up

Login and Sign-up share form geometry, hierarchy and state treatment while
keeping separate content and actions.

```text
Template:              Login, Sign-up, Password reset, Email verification
Viewport:              Desktop, Tablet, Mobile
State:                 Default, Loading, Validation error, Server error,
                       Success, Restricted
Brand area:            On, Off
Social authentication: None, One provider, Multiple providers
Password visibility:   On, Off
Remember me:           On, Off
Legal copy:            On, Off
```

```text
Auth Page
├── Optional header / minimal brand area
├── Main auth region
│   ├── Auth Card or centred form region
│   │   ├── Brand mark / approved illustration, optional
│   │   ├── Title and subtitle
│   │   ├── Form-level Alert, optional
│   │   ├── Form fields
│   │   │   ├── Input / Email
│   │   │   ├── Input / Password
│   │   │   ├── Input / Confirm password        (Sign-up)
│   │   │   ├── Checkbox / Remember me, optional
│   │   │   └── Checkbox / Terms acceptance     (Sign-up, where required)
│   │   ├── Primary Button
│   │   ├── Divider + social authentication buttons, optional
│   │   └── Auth navigation link
│   └── Supporting/help region, optional
└── Footer / legal links, optional
```

Dependencies — atoms: Button, Input, Checkbox, Divider, Icon Button, Link,
Tooltip. Molecules: Alert; Modal for exceptional recovery flows.

### Rules

1. Input atom instances for every field. Never a drawn email or password field.
2. Use the Input trailing password-visibility option, not a raw eye icon.
3. Email, password and confirmation fields use the label, helper and error
   behaviour defined by the Input atom.
4. Field validation sits immediately below its field, through the Input's error
   treatment.
5. Cross-field, authentication-service and network errors go in an Alert above
   the fields. Never colour the whole auth card red.
6. Login has at least email/username and password slots, a primary submit
   Button, and a route to Sign-up where self-registration exists.
7. Sign-up has a primary account-creation action, a route to Login, and
   terms/privacy acknowledgement where legally required.
8. A terms link is a semantic Link, not plain text styled to look brand-coloured.
9. Social authentication buttons are Button instances with the provider icon from
   an approved source. Each provider is a separate named action; never an
   unlabelled icon-only social control.
10. The divider before social sign-in is the Divider atom with optional "or"
    text, never a drawn line.
11. The submit Button enters Loading during submit, preserving its dimensions and
    preventing duplicate submission.
12. Preserve field values after a server error. Clear the password only where
    security requirements demand it.
13. "Forgot password?" must not visually compete with the primary submit. Use a
    Link or a documented tertiary action.
14. A multi-step sign-up needs a stepper/wizard molecule. Never stack unrelated
    steps in one tall static form with no progress context.
15. Success is never communicated by green alone. Use explicit confirmation copy
    and, where useful, a success icon or Alert.

### Layout

1. Desktop content is centred within a max-width region from
   `layout/max-width/form`.
2. One-column form by default. Two columns are prohibited without a clear tested
   reason.
3. Fields Fill container; in compact auth forms the primary action normally does
   too.
4. The form or card owns its internal padding; the page owns outer padding and
   vertical centring.
5. On mobile, fields and controls stay full-width inside the page padding. Never
   shrink text to fit.
6. Use `surface/default` or `surface/raised` for a card only where hierarchy
   genuinely needs one. An auth page does not automatically require a card.

---

## 3. Contact page

Clear ways to contact the organisation, send an enquiry and find support context.
A page template, not a marketing collage.

```text
Viewport:        Desktop, Tablet, Mobile
Layout:          Form-first, Details-first, Two-column
Contact methods: Email, Phone, Address, Social, Support link
Form:            On, Off
Map/location:    On, Off
Office hours:    On, Off
State:           Default, Loading, Validation error, Server error, Success
```

```text
Contact Page
├── Header Nav, optional
├── Page heading region
│   ├── Eyebrow/overline, optional
│   ├── Page title
│   └── Supporting description
├── Main contact region
│   ├── Contact Form, optional
│   │   ├── Input / Name
│   │   ├── Input / Email
│   │   ├── Dropdown / Topic, optional
│   │   ├── Input / Message  (Multiline=On)
│   │   ├── Checkbox / Consent, optional
│   │   ├── Form Alert, optional
│   │   └── Primary Button
│   └── Contact Details
│       ├── Contact method item
│       ├── Office-hours item, optional
│       ├── Address item, optional
│       └── Support / FAQ action, optional
├── Location/map region, optional
└── Footer, optional
```

Dependencies — atoms: Input, Dropdown, Checkbox, Button, Icon Button, Link,
Badge/Tag, Divider, Tooltip. Molecules: Header Nav, Alert; Drawer or Modal only
where an extra workflow is genuinely needed.

### Rules

1. The form uses nested Input, Dropdown, Checkbox and Button atoms. No custom
   contact controls.
2. The message field is the Input atom with `Multiline=On`. Never an ungoverned
   local textarea.
3. The topic selector is the Dropdown atom, never styled text links as fake
   options.
4. Field errors through Input/Dropdown states; form-level errors and success
   through Alert.
5. Name, Email and Message are separate Text properties with clear labels. A
   placeholder is never the only label.
6. The consent Checkbox appears only where a legitimate legal requirement exists,
   with policy terms linked semantically.
7. The submit Button uses Loading during submission and preserves its size.
8. Contact details are reusable Contact Method items: approved icon, label,
   value/link, optional supporting detail. Never a decorative icon with no text
   label for email or phone.
9. Email and phone values are selectable readable text, not only icon buttons.
10. A map goes in a dedicated media slot with a descriptive text alternative in
    implementation. A non-functional screenshot is not location information.
11. In a two-column layout, form and details are peers in one parent grid or Auto
    Layout. On mobile they stack in a documented order.
12. No unrelated marketing cards, newsletter signups or extra CTA groups.

---

## 4. 404 page

Shown when a requested page cannot be found. It must help the user recover, not
merely state an error.

```text
Viewport:         Desktop, Tablet, Mobile
Header:           None, Minimal, Full
Search:           On, Off
Primary action:   Home, Back, Custom
Secondary action: None, Contact support, Browse content
Illustration:     On, Off
```

```text
404 Page
├── Header Nav, optional
└── Recovery region
    ├── Error code: 404
    ├── Title
    ├── Explanation text
    ├── Primary Button
    ├── Secondary action, optional
    ├── Search field, optional
    └── Approved illustration, optional
```

Dependencies — atoms: Button, Search field, Icon Button, Link, Tooltip.
Molecules: Header Nav.

### Rules

1. The recovery region is a focused, single-purpose block. A 404 is not a
   dashboard.
2. Error code, title and explanation use approved text styles.
3. One clear primary recovery action, labelled with its destination — "Go to
   home", not "Continue".
4. An optional secondary action may link to support, the previous page or a
   content index. Not a set of competing actions.
5. Include the Search field only if product search actually exists. Never a
   decorative search field with no route.
6. The illustration is supplementary. The explanation and recovery must be
   complete without it.
7. **Do not use `text/error`, `surface/error` or destructive styling.** A 404 is
   an information and recovery state, not a destructive failure.
8. If a header is included, it is the Header Nav molecule. Never locally
   reproduced navigation links.
9. On mobile, action buttons stack per the documented button-group spacing and
   never compress below target size.

---

## 5. 500 page

Shown when the service cannot complete a request because of an internal failure.
It must explain the temporary failure, preserve confidence and offer recovery.

```text
Viewport:         Desktop, Tablet, Mobile
Header:           None, Minimal, Full
Status:           Generic error, Maintenance, Retry available
Primary action:   Retry, Home, Back
Secondary action: Contact support, Status page, None
Request ID:       On, Off
Illustration:     On, Off
```

```text
500 Page
├── Header Nav, optional
└── Recovery region
    ├── Error code: 500
    ├── Title
    ├── Explanation text
    ├── Status Alert, optional
    ├── Primary retry/recovery Button
    ├── Secondary support/status action, optional
    ├── Request ID / technical reference, optional
    └── Approved illustration, optional
```

Dependencies — atoms: Button, Icon Button, Link, Tooltip, Badge/Tag where status
is shown. Molecules: Header Nav, Alert.

### Rules

1. Recovery and information hierarchy, not a destructive deletion pattern.
2. Retry is the default primary action only when retry can plausibly succeed.
   Otherwise use a safe route: Home or Back.
3. The retry Button has a Loading state and does not resize while loading.
4. Use an Alert only for genuine extra system context, maintenance information or
   service status. Never duplicate the title and explanation inside an Alert.
5. The Request ID is optional technical metadata using `typography/technical` or
   `typography/caption`, selectable in implementation, and never exposing
   sensitive diagnostic detail.
6. A support or status link is a clear semantic Link or tertiary action.
7. Never claim data was saved, deleted or unchanged unless the product can
   verify that.
8. The illustration is supplementary and never replaces clear recovery copy.
9. Do not reuse the 404 message. 404 means the resource is missing; 500 means the
   service failed while handling the request.

---

## 6. User profile page

View and edit account details, preferences, security information and
profile-related data.

```text
Viewport:      Desktop, Tablet, Mobile
Header:        None, Minimal, Full
Sidebar:       None, Expanded, Collapsed
Profile state: Own profile, Other user, Restricted
Mode:          View, Edit
Section:       Overview, Personal details, Preferences, Security, Notifications
State:         Default, Loading, Empty, Validation error, Server error, Success
Avatar:        Image, Initials, Icon
```

```text
User Profile Page
├── Header Nav, optional
├── Sidebar Nav, optional
└── Main profile region
    ├── Page header
    │   ├── Avatar instance
    │   ├── Profile identity block
    │   │   ├── Name
    │   │   ├── Email / username / role, optional
    │   │   └── Badge/Tag status, optional
    │   └── Profile actions
    │       ├── Button / Edit profile, optional
    │       └── Overflow / Icon Button, optional
    ├── Tabs, optional
    ├── Profile content area
    │   ├── Overview section
    │   ├── Details form section
    │   ├── Preferences section
    │   ├── Security section
    │   └── Notifications section
    ├── Status Alert, optional
    └── Modal/Drawer triggers, optional
```

Dependencies — atoms: Avatar, Button, Icon Button, Input, Dropdown, Search field,
Checkbox, Radio, Toggle, Badge/Tag, Tabs, Divider, Link, Tooltip, Progress
indicator, Skeleton. Molecules: Header Nav, Sidebar Nav, Alert, Drawer, Modal,
Date/Time Picker; Table and Pagination only where profile data genuinely needs a
tabular display.

### Profile header

1. Build the page header as a reusable profile-header molecule before composing
   the page.
2. Avatar as a nested atom instance. Never redraw image/initials/icon logic.
3. Identity block uses text styles: name in a heading style, metadata in
   body/label/caption styles with semantic colours.
4. A status Badge/Tag only where it represents a meaningful persistent status —
   role, verification, subscription. Not decoration.
5. Edit Profile is a Button atom. Compact and overflow actions are Icon Buttons
   with Tooltip and label requirements.
6. On mobile, identity and actions stack or wrap through documented Auto Layout
   rules without overlapping the Avatar.
7. No page-level external spacing attached to the profile header. The content
   region controls placement.

### Navigation

1. Tabs for a small number of peer profile sections in a local content context.
2. Sidebar Nav for a larger account/settings information architecture or
   persistent cross-page navigation.
3. Never show Tabs and Sidebar for the same destinations unless they serve
   different, documented hierarchy levels.
4. Active Tabs and Nav items use their existing active states. No local active
   styling.
5. On mobile, sidebar navigation uses the documented Drawer pattern where needed.

### View and edit

1. View mode uses structured information groups, never disabled Inputs
   masquerading as read-only text.
2. Edit mode uses Input, Dropdown, Date/Time Picker, Checkbox, Radio and Toggle
   as nested instances.
3. Keep Edit local to a clearly defined section where possible. Never make the
   whole page editable without a clear save/cancel model.
4. Action model:

```text
Section edit              → Cancel + Save changes
Immediate preference      → Toggle with immediate confirmation/status feedback
Destructive action        → Modal / Type=Destructive
```

5. Field errors use atom-level treatment. Server and form errors use a
   section-level Alert and preserve entered data.
6. The Save Button uses Loading while saving and prevents duplicate submission.
7. Successful save shows a clear success Alert or status message. Never rely on
   an error simply disappearing.
8. Avoid a permanently disabled Save with no explanation of why it is
   unavailable.

### Sections

**Overview** — identity details, optional profile completion/status, optional
recent activity, optional account summary. Simple information groups with
Dividers where meaningful. Table only for genuinely comparable structured data —
not for two or three facts that read better as labelled text. Badge/Tag for
concise status, never paragraph-length information.

**Personal details** — read-only view or editable form: Name Input, Email Input,
Date/Time Picker for a birth date only if required, locale/time-zone Dropdown
only if required, Save/Cancel Button group. Do not ask for personal data with no
product purpose. Use a Date/Time Picker only where a real date is editable, never
a decorative calendar icon beside plain text. Explain immutable fields or route
the user to the correct change workflow.

**Preferences and notifications** — group label and explanation, Toggle /
Checkbox / Radio controls, optional Dropdown, optional status Alert. Toggle means
an immediate on/off change; Checkbox means multiple independent options saved
together; Radio means mutually exclusive choices. Every group has a visible label
and a supporting description where the effect is not obvious. Never colour alone
to indicate an enabled preference.

**Security** — password change action, MFA status/action, optional
sessions/devices Table or list, optional recovery methods, optional delete
account action. Password change opens a dedicated Form Modal/Drawer or a
dedicated security flow; never expose password fields in an unrelated overview
section by default. Destructive actions such as Delete account use
`Modal / Type=Destructive`. Sessions and devices use a Table only where there are
multiple comparable entries; otherwise a structured list. Sensitive actions need
clear consequence copy and explicit action labels.

### States

| State | Required treatment |
|---|---|
| Loading | Preserve page structure; Skeleton or Progress inside the relevant section; keep navigation and header |
| Empty | Explain the missing optional data and offer a relevant action, e.g. "Add profile photo" |
| Validation error | Field-level errors plus section/form-level explanation where needed |
| Server error | Alert with a retry or correction route; preserve input where possible |
| Success | Clear success status message or Alert; never green colour alone |
| Restricted | Explain the access limitation, disable or hide actions intentionally, provide a route where available |

### Data display

1. Table for multi-row, multi-column comparable data: active sessions, invoices,
   API keys, team memberships.
2. Pagination only where the dataset genuinely has multiple pages, nested per the
   Pagination molecule rules.
3. Badge/Tag tones communicate role and status but always carry text meaning:
   "Admin", "Active", "Expired".
4. Tooltip for unfamiliar icon-only actions or truncated values. Critical
   security explanation never lives only in a Tooltip.

---

## 7. Quality gate

### Reuse and structure

- [ ] Existing atoms and molecules are nested instances wherever possible.
- [ ] Nothing has been redrawn, detached or locally duplicated.
- [ ] Missing dependencies are documented, not silently replaced by local UI.
- [ ] Page regions, sections and slots use clear Auto Layout or grid structure.
- [ ] Layer hierarchy follows visual and keyboard reading order.
- [ ] No component carries an embedded external margin meant for its parent.

### Tokens and visual consistency

- [ ] All page-level fills, strokes, dimensions, gaps, radii, opacity and
      elevation use variables.
- [ ] All text uses approved `typography/*` styles.
- [ ] All colours are semantic tokens; no raw hex and no direct primitive use.
- [ ] All icons come from the approved set.
- [ ] Semantic colour roles match the final surfaces, especially `text/on-brand`,
      `text/on-warning`, `text/on-success` and `text/on-error`.

### States and accessibility

- [ ] Default, loading, empty, error, validation and success states exist where
      relevant.
- [ ] User input is preserved after validation and server errors.
- [ ] Focus is visible for every interactive child.
- [ ] Final contrast checked for text, icons, borders and status content, in
      both modes.
- [ ] Status, selection and error meaning is never colour alone.
- [ ] Icon-only actions have a Tooltip and label requirement.
- [ ] Mobile layout preserves target size and does not overlap or clip content.

### Template-specific

- [ ] Auth forms use Input/Button/Checkbox/Alert; no local form controls.
- [ ] The contact form uses labelled controls and clear submission feedback.
- [ ] 404 offers an explicit recovery action and uses no destructive styling.
- [ ] 500 distinguishes a service failure from a missing page and offers
      appropriate retry or recovery.
- [ ] Profile view mode does not misuse disabled Inputs as static content.
- [ ] Profile edit forms use atomic controls, field-level validation and
      section-level save/error feedback.
- [ ] Destructive account actions use `Modal / Type=Destructive`.
