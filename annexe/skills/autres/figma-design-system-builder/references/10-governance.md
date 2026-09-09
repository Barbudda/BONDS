# 10 — Release audit, contribution and handoff

Per-layer checklists live in `07`, `08` and `09`. This file covers the
system-level audit, and the parts that decide whether the system survives
contact with a real team.

## 1. System release audit

Run this once the agreed scope is built, before telling the user it is done.

### Tokens

- [ ] Every semantic colour token is an alias. No raw value in `02_ColorTokens`.
- [ ] Every variable has scopes set. No `ALL_SCOPES` anywhere.
- [ ] Every variable has code syntax set.
- [ ] Light and Dark modes both resolve for every semantic token.
- [ ] The primitive collection has exactly one mode.
- [ ] No orphan tokens: every token is used by at least one style or component,
      or is documented as intentionally reserved.
- [ ] No duplicate tokens with different names holding the same role.

### Styles

- [ ] Every text style binds all five typography fields to variables.
- [ ] No text style carries a colour.
- [ ] Six elevation effect styles exist, none above 24% opacity.

### Components

- [ ] No detached instances anywhere in the library.
- [ ] No component contains a raw hex, typed spacing, arbitrary radius or manual
      font setting.
- [ ] Every component has a description.
- [ ] Every component page carries its variant grid, do's and don'ts, and
      accessibility notes.
- [ ] Naming is consistent: no `v2`, `copy`, `final`, `test`, dates or ticket
      IDs.
- [ ] No unnamed layers (`Frame 427`, `Group 12`) in a published component.

### Accessibility

- [ ] The contrast audit has been re-run against final values and every required
      pair passes, in Light and Dark.
- [ ] Every interactive component has a visible focus state distinct from hover
      and selected.
- [ ] Every state that carries meaning has a non-colour carrier.
- [ ] Every interactive target meets `size/target/minimum`, with transparent hit
      areas where the visual control is smaller.
- [ ] Every icon-only control has a Tooltip and a documented accessible label.
- [ ] Reduced-motion behaviour is documented for every motion token.

### Documentation

- [ ] Foundations pages exist for colour, typography, spacing, elevation, motion
      and icons.
- [ ] The contrast report is attached to the colour page.
- [ ] The decision log is on the Getting started page.
- [ ] Every deviation from this specification is recorded with its reason.

## 2. How to actually validate contrast

Reading a token name tells you nothing about contrast. Validate the rendered
pair.

1. Resolve the token to its final hex in the relevant mode.
2. Compute the WCAG contrast ratio against the surface it actually sits on — not
   against white by default.
3. Compare to the requirement: 4.5:1 for normal text, 3:1 for large text that
   genuinely qualifies, 3:1 for essential boundaries and focus indicators.
4. Text inside a disabled control is exempt (WCAG 1.4.3, incidental content). It
   still has to read as unavailable.

`scripts/generate_palette.py` does steps 1–3 for the standard semantic pairs.
For a component-specific pair it does not cover — a status Badge on a subtle
surface, a focus ring on a raised panel — compute it explicitly before shipping
the component. Do not eyeball it.

When a pair fails, the acceptable fixes, in order of preference:

1. Step the token one position along its ramp (`text/tertiary` from `base/60` to
   `base/65`).
2. Change the surface the content sits on.
3. Adjust the source colour with the user.

Never fix a contrast failure by adding a shadow, an outline "to help", or by
declaring the text large.

## 3. Contribution model

Design it in from the start, or teams will fork the system quietly and it will
be unusable within two quarters.

**Three request types**

| Type | Example | Path |
|---|---|---|
| Variant | A new Button size, a new Alert tone | Lightweight review: does an existing variant cover it? Does it fit the token scale? One reviewer, days not weeks. |
| Component | A new molecule | Proposal with use cases, at least two real consumers, and the atoms it composes. Reviewed against the "do we already have this" test. |
| Foundation | A new token, a new scale step | Highest bar. Foundations changes affect everything. Requires a written reason and an impact list. |

**Rules that keep it honest**

1. A team blocked by a missing variant gets a fast answer. Slow review is the
   main cause of forking.
2. Every accepted contribution updates the documentation in the same change.
3. Rejected requests get a reason and an alternative, recorded where others can
   read it.
4. Two teams asking for the same thing is a signal that the system is missing
   something, not that the teams are wrong.

## 4. Versioning

1. Semantic versioning on the library: breaking / additive / fix.
2. Breaking changes are renames, removals, and any change to what a token means.
   Adding a token or a variant is additive.
3. Never repurpose a token name. Deprecate the old one, add the new one, and
   remove the old one in a later breaking release.
4. Keep a changelog on the Getting started page: what changed, why, and what
   consumers must do.

## 5. Handoff to engineering

The system is not finished when it looks right in Figma.

1. Publish the library and confirm the variables and styles resolve for a
   consumer file.
2. Export the token set in a form engineering can consume, with names matching
   the code syntax values.
3. Document the responsive rules, the breakpoints and the density model — these
   are the parts most often lost between design and code.
4. Document motion durations, easing and reduced-motion behaviour. Figma cannot
   demonstrate them; the documentation is the only carrier.
5. List every known gap and deferred component explicitly, so nobody discovers
   them mid-sprint.
6. Where Code Connect is available, map components to their code counterparts
   while the build context is still fresh.

## 6. What "done" is not

- Not "all the components exist". A component that no product screen has used is
  untested.
- Not "the contrast tokens are correct". Correct tokens can still render a
  failing pair.
- Not "it looks like Material / Fluent". A borrowed appearance without the
  underlying decisions is a skin, not a system.
- Not "we can add documentation later". Undocumented components get used wrong,
  and the misuse becomes the de facto standard.
