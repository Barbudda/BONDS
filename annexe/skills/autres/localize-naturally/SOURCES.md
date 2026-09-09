# Sources and attribution

This skill was developed in the maintainer's local workflows, generalized, and
reviewed against the following alternative on 2026-09-09. The decision below is
implemented in the skill; it is not a claim of measured superiority or adoption.

| Our skill | Similar skill inspected | License observed | Applied change | Deliberately not adopted |
| --- | --- | --- | --- | --- |
| Localize Naturally | [daymade i18n-expert](https://github.com/daymade/claude-code-skills/blob/84fa87b1d6ce0b39291b7ea2778f0c3048a5955b/i18n-expert/SKILL.md) | MIT, daymade | Dynamic-key review, localized error fallbacks and accessibility/non-page surfaces | Assuming English/Chinese are the complete locale set or installing a framework for a wording task |

No upstream helper script or complete skill was copied during that comparison.
Unavailable licenses are not permission to redistribute source. Referenced works
retain their own terms and do not endorse this project.

## Existing localization references

Locale profiles already cited Mozilla, Zulip, Angular, Unicode CLDR, W3C and
language-specific skills before this release. Their per-profile links are retained.
See [attribution and CC BY 4.0 terms](references/locales/ATTRIBUTION.md).
GitHub metadata confirmed Mozilla's CC BY 4.0, Zulip's Apache-2.0 and Angular's MIT;
no license was identified for w00ing/skills, so its linked skills are not reusable
source material. Registry listings are not proof of original authorship.

## Runtime dependencies

The ICU checker installs `@formatjs/icu-messageformat-parser` 3.5.17 and its
locked dependency `@formatjs/icu-skeleton-parser`. Both package license fields are
MIT. They are installed through `npm ci`; no node_modules files are distributed.
Their package notices remain with installed packages. Python helpers use the
standard library only. Test keys and domains are deliberately fictional.
