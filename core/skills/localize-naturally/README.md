# Localize Naturally

A localization skill for Codex and Claude Code: natural UI wording, printf and ICU validation, terminology consistency, and 12 starter locale profiles.

## Install

From your project directory, choose the command for your agent. Existing destinations
are not overwritten by `git clone`.

**Codex:**

```sh
git clone https://github.com/ShiYuPro/localize-naturally.git .agents/skills/localize-naturally
```

**Claude Code:**

```sh
git clone https://github.com/ShiYuPro/localize-naturally.git .claude/skills/localize-naturally
```

Invoke `$localize-naturally` in a new task. Discovery depends on your host's support for
`SKILL.md`; installation does not change project policy or grant external permissions.

## First use

```sh
python3 scripts/check_placeholders.py --source 'Remaining: %d' --target 'fr=Restant : %d'
```

Run helper commands from the installed skill directory or this repository root.
See [setup and examples](references/setup.md) and the [full skill](SKILL.md).

## Requirements

Python 3.9+. ICU validation also requires Node.js 20+ with full ICU; run `npm ci --ignore-scripts` in `scripts/`.

## Verify locally

```sh
python3 scripts/check.py
```

Tests use temporary fixtures and mocked responses. They do not clean your project,
call paid model APIs, or deploy a production service.

## Boundaries

A valid placeholder or ICU message does not prove natural wording or correct rendered layout. Profiles are starting points, not native-speaker certification. Check the actual locales and surfaces used by your project.

## Sources and license

See [SOURCES.md](SOURCES.md) for reviewed alternatives and adaptation decisions,
and [LICENSE](LICENSE) for terms. This standalone repository was split from
[Agent Workflow Skills](https://github.com/ShiYuPro/agent-workflow-skills).
Future changes for this skill belong here.
