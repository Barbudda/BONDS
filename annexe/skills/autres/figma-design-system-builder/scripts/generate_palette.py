#!/usr/bin/env python3
"""
generate_palette.py — build the primitive colour scale and audit contrast.

Why this exists
---------------
The design system's primitive scale (120 -> white) has to be generated the same
way every time, in a perceptually even manner, and every semantic pair has to be
checked against WCAG before anyone writes a variable into Figma. Doing that by
eye, or by asking a model to invent hex codes, produces uneven ramps and silent
contrast failures. This script does it deterministically in OKLab.

No third-party dependencies. Python 3.8+.

Usage
-----
    python generate_palette.py --base "#101418" --brand "#2563EB"
    python generate_palette.py --base "#101418" --brand "#2563EB" \
        --success "#16A34A" --warning "#F59E0B" --error "#DC2626" \
        --success-follows-brand false \
        --out ./palette.json --report ./palette.md

Output
------
    palette.json  machine-readable, feed this straight into the Figma
                  variable-creation calls
    palette.md    human-readable ramp tables + the WCAG audit table

Read the audit table before creating any variables. Any FAIL has to be resolved
with the user (adjust the source colour, or re-map that one semantic token)
rather than silently accepted.
"""

from __future__ import annotations

import argparse
import json
import math
import sys

# ----------------------------------------------------------------------------
# Scale definition
# ----------------------------------------------------------------------------

# Steps lighter than the source colour, in scale order.
LIGHTER_STEPS = [95, 90, 85, 80, 75, 70, 65, 60, 55, 50,
                 45, 40, 35, 30, 25, 20, 15, 10, 5, 3]

# How light step 3 is allowed to get. Never pure white: `white` is its own step.
L_TOP = 0.985

# Chroma retained at the very top of the ramp, as a fraction of the source
# chroma. A little tint left in the lightest steps keeps pale surfaces from
# looking like flat grey.
C_FLOOR_RATIO = 0.12

# Darker steps, as multipliers of the source lightness.
DARK_STEPS = {110: 0.85, 120: 0.70}

# Minimum lightness delta between 100 / 110 / 120 before we warn: below this the
# hover and pressed states are not perceivable.
MIN_STATE_DELTA = 0.030

# Defaults chosen so that white-on-solid (success, error) and dark-on-solid
# (warning) clear 4.5:1 out of the box. Override them freely; the audit will
# tell you if the replacement still passes.
DEFAULTS = {
    "success": "#15803D",
    "warning": "#E8A317",
    "error": "#C62828",
}


# ----------------------------------------------------------------------------
# Colour maths: sRGB <-> linear <-> OKLab <-> OKLCh
# ----------------------------------------------------------------------------

def hex_to_rgb(value: str):
    v = value.strip().lstrip("#")
    if len(v) == 3:
        v = "".join(c * 2 for c in v)
    if len(v) != 6:
        raise ValueError(f"'{value}' is not a 6-digit hex colour")
    return tuple(int(v[i:i + 2], 16) / 255 for i in (0, 2, 4))


def rgb_to_hex(rgb):
    return "#" + "".join(f"{round(max(0.0, min(1.0, c)) * 255):02X}" for c in rgb)


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def linear_to_srgb(c):
    if c <= 0.0031308:
        return 12.92 * c
    return 1.055 * (c ** (1 / 2.4)) - 0.055


def rgb_to_oklab(rgb):
    r, g, b = (srgb_to_linear(c) for c in rgb)
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l_, m_, s_ = (math.copysign(abs(v) ** (1 / 3), v) for v in (l, m, s))
    return (
        0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
        1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
        0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_,
    )


def oklab_to_rgb(lab):
    L, a, b = lab
    l_ = L + 0.3963377774 * a + 0.2158037573 * b
    m_ = L - 0.1055613458 * a - 0.0638541728 * b
    s_ = L - 0.0894841775 * a - 1.2914855480 * b
    l, m, s = (v ** 3 for v in (l_, m_, s_))
    lr = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
    lg = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    lb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    return tuple(linear_to_srgb(c) for c in (lr, lg, lb))


def oklab_to_oklch(lab):
    L, a, b = lab
    return L, math.hypot(a, b), math.atan2(b, a)


def oklch_to_oklab(lch):
    L, C, h = lch
    return L, C * math.cos(h), C * math.sin(h)


def in_gamut(rgb, eps=1e-4):
    return all(-eps <= c <= 1 + eps for c in rgb)


def oklch_to_hex(L, C, h):
    """Convert OKLCh to hex, reducing chroma until the colour fits sRGB."""
    L = max(0.0, min(1.0, L))
    lo, hi = 0.0, C
    rgb = oklab_to_rgb(oklch_to_oklab((L, C, h)))
    if not in_gamut(rgb):
        for _ in range(28):
            mid = (lo + hi) / 2
            rgb = oklab_to_rgb(oklch_to_oklab((L, mid, h)))
            if in_gamut(rgb):
                lo = mid
            else:
                hi = mid
        rgb = oklab_to_rgb(oklch_to_oklab((L, lo, h)))
    return rgb_to_hex(rgb)


# ----------------------------------------------------------------------------
# WCAG contrast
# ----------------------------------------------------------------------------

def relative_luminance(rgb):
    r, g, b = (srgb_to_linear(c) for c in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast_ratio(hex_a: str, hex_b: str) -> float:
    la = relative_luminance(hex_to_rgb(hex_a))
    lb = relative_luminance(hex_to_rgb(hex_b))
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


# ----------------------------------------------------------------------------
# Ramp construction
# ----------------------------------------------------------------------------

def build_ramp(source_hex: str, name: str):
    """Return ({step: hex}, [warnings]) for one primitive family."""
    warnings = []
    L100, C100, h100 = oklab_to_oklch(rgb_to_oklab(hex_to_rgb(source_hex)))

    ramp = {"100": rgb_to_hex(hex_to_rgb(source_hex))}

    for step, factor in DARK_STEPS.items():
        L = max(L100 * factor, 0.02)
        ramp[str(step)] = oklch_to_hex(L, C100, h100)

    span = 100 - 3
    for step in LIGHTER_STEPS:
        t = (100 - step) / span
        L = L100 + (L_TOP - L100) * (t ** 0.85)
        C = C100 * (1 - (1 - C_FLOOR_RATIO) * t)
        ramp[str(step)] = oklch_to_hex(L, C, h100)

    ramp["white"] = "#FFFFFF"

    # Sanity checks the agent must surface to the user rather than swallow.
    if L100 > 0.80:
        warnings.append(
            f"{name}: source lightness is {L100:.2f}. The lighter half of the "
            f"ramp will be crowded and low-contrast. Consider a darker source."
        )
    L110 = oklab_to_oklch(rgb_to_oklab(hex_to_rgb(ramp['110'])))[0]
    L120 = oklab_to_oklch(rgb_to_oklab(hex_to_rgb(ramp['120'])))[0]
    # Only families that drive interactive states need a readable 100/110/120
    # split. The base family is used for surfaces and text, not for hover.
    if name != "color/base" and (
            (L100 - L110) < MIN_STATE_DELTA or (L110 - L120) < MIN_STATE_DELTA):
        warnings.append(
            f"{name}: 100/110/120 are nearly identical (L {L100:.2f}/"
            f"{L110:.2f}/{L120:.2f}). Hover and pressed states will not read. "
            f"Pick a lighter source, or define 110/120 manually."
        )
    return ramp, warnings


# ----------------------------------------------------------------------------
# Contrast audit of the semantic mapping
# ----------------------------------------------------------------------------
# (label, foreground ref, background ref, ratio[, level])
# level defaults to "required". "advisory" pairs are reported but do not fail
# the run: WCAG 1.4.3 exempts text that is part of an inactive control, so a
# disabled state that reads as unavailable is allowed to sit below 3:1.
# Refs are "family/step"; they mirror references/02-color-tokens.md exactly.

LIGHT_PAIRS = [
    ("text/primary on surface/canvas",         "base/100",    "base/white",  4.5),
    ("text/primary on surface/sunken",         "base/100",    "base/3",      4.5),
    ("text/secondary on surface/default",      "base/80",     "base/white",  4.5),
    ("text/tertiary on surface/default",       "base/60",     "base/white",  4.5),
    ("text/placeholder on surface/default",    "base/60",     "base/white",  4.5),
    ("text/disabled on surface/default",       "base/40",     "base/white",  3.0, "advisory"),
    ("text/link on surface/default",           "brand/100",   "base/white",  4.5),
    ("text/error on surface/default",          "error/110",   "base/white",  4.5),
    ("text/warning on surface/default",        "warning/120", "base/white",  4.5),
    ("text/success on surface/default",        "success/110", "base/white",  4.5),
    ("text/error on surface/error-subtle",     "error/110",   "error/10",    4.5),
    ("text/warning on surface/warning-subtle", "warning/120", "warning/10",  4.5),
    ("text/success on surface/success-subtle", "success/110", "success/10",  4.5),
    ("text/on-brand on surface/brand",         "base/white",  "brand/100",   4.5),
    ("text/on-brand on action hover",          "base/white",  "brand/110",   4.5),
    ("text/on-error on surface/error",         "base/white",  "error/100",   4.5),
    ("text/on-success on surface/success",     "base/white",  "success/100", 4.5),
    ("text/on-warning on surface/warning",     "base/100",    "warning/100", 4.5),
    ("border/interactive on surface/default",  "base/50",     "base/white",  3.0),
    ("border/focus on surface/canvas",         "brand/100",   "base/white",  3.0),
    ("surface/brand edge on canvas",           "brand/100",   "base/white",  3.0),
    ("surface/error edge on canvas",           "error/100",   "base/white",  3.0),
]

DARK_PAIRS = [
    ("text/primary on surface/canvas",         "base/3",      "base/100",    4.5),
    ("text/primary on surface/default",        "base/3",      "base/90",     4.5),
    ("text/primary on surface/raised",         "base/3",      "base/80",     4.5),
    ("text/secondary on surface/default",      "base/20",     "base/90",     4.5),
    ("text/tertiary on surface/default",       "base/30",     "base/90",     4.5),
    ("text/placeholder on surface/default",    "base/30",     "base/90",     4.5),
    ("text/disabled on surface/default",       "base/60",     "base/90",     3.0, "advisory"),
    ("text/link on surface/default",           "brand/40",    "base/90",     4.5),
    ("text/error on surface/error-subtle",     "error/40",    "base/80",     4.5),
    ("text/warning on surface/warning-subtle", "warning/40",  "base/80",     4.5),
    ("text/success on surface/success-subtle", "success/40",  "base/80",     4.5),
    ("text/on-brand on surface/brand",         "base/white",  "brand/100",   4.5),
    ("text/on-error on surface/error",         "base/white",  "error/100",   4.5),
    ("text/on-success on surface/success",     "base/white",  "success/100", 4.5),
    ("text/on-warning on surface/warning",     "base/100",    "warning/100", 4.5),
    ("border/interactive on surface/default",  "base/50",     "base/90",     3.0),
    ("border/focus on surface/canvas",         "brand/40",    "base/100",    3.0),
]


def resolve(ref: str, palette) -> str:
    family, step = ref.split("/")
    if family in ("success", "warning", "error"):
        return palette["system"][family][step]
    return palette[family][step]


def audit(palette, pairs, mode_name):
    rows, failures = [], 0
    for pair in pairs:
        label, fg, bg, need = pair[:4]
        level = pair[4] if len(pair) > 4 else "required"
        fg_hex, bg_hex = resolve(fg, palette), resolve(bg, palette)
        ratio = contrast_ratio(fg_hex, bg_hex)
        ok = ratio >= need
        if level == "required":
            result = "PASS" if ok else "FAIL"
            failures += 0 if ok else 1
        else:
            result = "PASS" if ok else "ADVISORY"
        rows.append({
            "mode": mode_name, "pair": label, "level": level,
            "foreground": fg, "foreground_hex": fg_hex,
            "background": bg, "background_hex": bg_hex,
            "ratio": round(ratio, 2), "required": need,
            "result": result,
        })
    return rows, failures


# ----------------------------------------------------------------------------
# Reporting
# ----------------------------------------------------------------------------

SCALE_ORDER = ["120", "110", "100"] + [str(s) for s in LIGHTER_STEPS] + ["white"]


def ramp_table(name, ramp):
    lines = [f"### {name}", "", "| Step | Hex |", "|---|---|"]
    lines += [f"| `{s}` | `{ramp[s]}` |" for s in SCALE_ORDER]
    lines.append("")
    return lines


def write_report(path, palette, audit_rows, warnings):
    out = ["# Generated primitive palette", "",
           "Produced by `scripts/generate_palette.py`. Every value below is an "
           "sRGB hex string ready to be written into Figma variables.", ""]

    if warnings:
        out += ["## Warnings", ""] + [f"- {w}" for w in warnings] + [""]

    out += ["## Ramps", ""]
    out += ramp_table("color/base", palette["base"])
    out += ramp_table("color/brand", palette["brand"])
    for fam in ("success", "warning", "error"):
        out += ramp_table(f"color/system/{fam}", palette["system"][fam])

    out += ["## WCAG audit of the semantic mapping", "",
            "Normal text needs 4.5:1. Non-text boundaries and focus rings need "
            "3:1. Anything marked FAIL must be resolved with the user before "
            "variables are created.", "",
            "`ADVISORY` marks pairs that WCAG exempts (inactive controls); "
            "review them by eye rather than treating them as blockers.", "",
            "| Mode | Pair | Ratio | Target | Result |",
            "|---|---|---:|---:|---|"]
    for r in audit_rows:
        out.append(f"| {r['mode']} | {r['pair']} | {r['ratio']} | "
                   f"{r['required']} | {r['result']} |")
    out.append("")

    with open(path, "w", encoding="utf-8") as f:
        f.write("\n".join(out))


def str2bool(v):
    return str(v).strip().lower() in ("1", "true", "yes", "y", "on")


def main():
    p = argparse.ArgumentParser(description="Generate the primitive colour "
                                            "scale and audit WCAG contrast.")
    p.add_argument("--base", required=True,
                   help="Base/neutral source colour, hex. Drives surfaces, "
                        "text and borders.")
    p.add_argument("--brand", required=True,
                   help="Brand/accent source colour, hex. Drives actions, "
                        "links and focus.")
    p.add_argument("--success", default=DEFAULTS["success"])
    p.add_argument("--warning", default=DEFAULTS["warning"])
    p.add_argument("--error", default=DEFAULTS["error"])
    p.add_argument("--success-follows-brand", default="false",
                   help="If true, color/system/success mirrors the brand hue. "
                        "Semantic roles stay separate either way.")
    p.add_argument("--out", default="palette.json")
    p.add_argument("--report", default="palette.md")
    args = p.parse_args()

    warnings = []
    palette = {"system": {}}

    for key, src in (("base", args.base), ("brand", args.brand)):
        ramp, w = build_ramp(src, f"color/{key}")
        palette[key] = ramp
        warnings += w

    success_src = args.brand if str2bool(args.success_follows_brand) else args.success
    for fam, src in (("success", success_src),
                     ("warning", args.warning),
                     ("error", args.error)):
        ramp, w = build_ramp(src, f"color/system/{fam}")
        palette["system"][fam] = ramp
        warnings += w

    light_rows, light_fail = audit(palette, LIGHT_PAIRS, "Light")
    dark_rows, dark_fail = audit(palette, DARK_PAIRS, "Dark")
    rows = light_rows + dark_rows

    with open(args.out, "w", encoding="utf-8") as f:
        json.dump({"palette": palette, "audit": rows, "warnings": warnings},
                  f, indent=2)
    write_report(args.report, palette, rows, warnings)

    print(f"Palette written to {args.out}")
    print(f"Report written to  {args.report}")
    for w in warnings:
        print(f"WARNING: {w}")
    total_fail = light_fail + dark_fail
    if total_fail:
        print(f"\n{total_fail} contrast pair(s) FAILED. "
              f"Resolve them with the user before creating variables:")
        for r in rows:
            if r["result"] == "FAIL":
                print(f"  [{r['mode']}] {r['pair']}: "
                      f"{r['ratio']} < {r['required']}")
        return 1
    print("\nAll audited contrast pairs pass.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
