# 🛡️ Security Audit Skill for Claude Code

An automated **19-point DevSecOps and Security Audit Skill** for [Claude Code](https://docs.anthropic.com/en/docs/agents-and-tools/claude-code/overview) and `SKILL.md`-compatible AI agents.

It trains Claude Code to perform end-to-end security audits across codebases—detecting secrets, OWASP vulnerabilities, misconfigurations, and dependency flaws.

---

## 🎯 What It Audits

| Module | Covers |
|---|---|
| **1. Dependencies & Package Health** | Unused packages, outdated or vulnerable versions |
| **2. Secrets & Environment Management** | Hardcoded keys/tokens, exposed `.env` values, files that belong in `.gitignore` |
| **3. Authentication & Access Control** | Session/token handling, password hashing, RBAC/ABAC, admin route protection |
| **4. API & Endpoint Protection** | Auth on endpoints, rate limiting, CORS, SQL/NoSQL injection |
| **5. Input Handling & Frontend Security** | Server-side validation, XSS (`dangerouslySetInnerHTML`, `eval`, `innerHTML`) |
| **6. System Configuration & Hardening** | Debug mode in production, security response headers |

19 individual checkpoints across these 6 modules — see [`SKILL.md`](SKILL.md) for the full list.

---

## ⚡ Quick Installation

### Option 1: Global Installation (available across all your projects)

Run this in your terminal:

```bash
mkdir -p ~/.claude/skills/security-audit
curl -o ~/.claude/skills/security-audit/SKILL.md https://raw.githubusercontent.com/alimansoor2003/claude-security-audit-skill/main/SKILL.md
```

### Option 2: Project-Specific Installation (local to one repo)

Run this inside your target project directory:

```bash
mkdir -p .claude/skills/security-audit
curl -o .claude/skills/security-audit/SKILL.md https://raw.githubusercontent.com/alimansoor2003/claude-security-audit-skill/main/SKILL.md
```

### ⚙️ Requirements

- [Claude Code](https://docs.anthropic.com/en/docs/agents-and-tools/claude-code/overview)
- Nothing else is required. If `npm audit`, `pip-audit`, `cargo audit`, or `trufflehog` are already available in your project, the skill uses them for deeper dependency and secret scanning — it runs fine without them, just with narrower coverage on those specific checks.

### 🗑️ Uninstall

```bash
rm -rf ~/.claude/skills/security-audit        # global install
rm -rf .claude/skills/security-audit          # project install
```

---

## 🚀 How to Use

Once installed, start a Claude Code session in any project repository and run:

```
claude "Run a /security-audit on this repository"
```

Or trigger it naturally with prompts like:

- Perform a full security check on our codebase.
- Audit my authentication and environment variables for secrets.
- Check my API routes for OWASP top 10 risks.

---

## 📋 Example Output

```markdown
# 🛡️ Security Audit Findings

## Executive Summary
- **Total Issues Found:** 7
- **Risk Breakdown:** 🔴 Critical: 1 | 🟠 High: 2 | 🟡 Medium: 3 | 🟢 Low: 1

## 🔴 Critical & High Vulnerabilities

### 1. Hardcoded API key committed to source
- **Category:** Secrets Exposure / Module 2
- **File:** `api/config.js:14`
- **Impact:** Key is readable by anyone with repo access and is present in git history.
- **Remediation:** Move to an environment variable, rotate the key, and scrub it from history.
```

The full report groups every finding by severity, cites exact file/line locations, and proposes a concrete fix for each — see [`SKILL.md`](SKILL.md#-output-format) for the complete format.

---

## ⚠️ Safety & Ground Rules

This skill audits and reports. It does not modify your code on its own.

- **No fabricated findings** — every issue cites a real file and line; anything that can't be verified is marked as such rather than guessed.
- **No silent auto-fixes** — it proposes remediations and asks before touching anything security-critical (auth, database, payment code).
- **Secrets are never printed** — a discovered credential is reported by location only, with its value redacted in the output.

---

## 🤝 Contributing & Issues

Found a bug, a false positive, or a checkpoint worth adding? Open an [issue](https://github.com/alimansoor2003/claude-security-audit-skill/issues) or a pull request.

---

Licensed under the MIT License.
