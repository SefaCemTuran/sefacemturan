#!/usr/bin/env python3
"""Render a GitHub contribution calendar as a neural spike raster (SVG).

Rows are weekdays, columns are weeks. Every active day becomes a short burst
of spikes (more contributions -> more spikes, brighter), and a PSTH-style
trace above the raster shows the smoothed weekly rate, the way firing
activity is summarised in electrophysiology figures.

Data comes from the GitHub GraphQL contribution calendar (needs a token in
GITHUB_TOKEN) or from a JSON file given with --input. Without data, pass
--placeholder to draw an empty recording. Standard library only.

    python3 scripts/activity_raster.py --user SefaCemTuran \
        --out assets/generated/activity-raster.svg
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import math
import os
import sys
import urllib.request
from html import escape
from pathlib import Path

W, H = 960, 336
X0, X1 = 92, 912  # plotting area, shared by PSTH and raster
PSTH_TOP, PSTH_BOTTOM = 66, 118
RASTER_TOP, ROW_H = 136, 17
AXIS_Y = RASTER_TOP + 7 * ROW_H + 18
STATS_Y = 316
WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

QUERY = """
query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount weekday } }
      }
    }
  }
}
"""


# ---------------------------------------------------------------- data

def fetch_calendar(user: str, token: str) -> dict:
    body = json.dumps({"query": QUERY, "variables": {"login": user}}).encode()
    req = urllib.request.Request(
        "https://api.github.com/graphql",
        data=body,
        headers={
            "Authorization": f"bearer {token}",
            "Content-Type": "application/json",
            "User-Agent": "activity-raster",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        payload = json.load(resp)
    if payload.get("errors"):
        raise SystemExit(f"GraphQL error: {payload['errors']}")
    user_node = (payload.get("data") or {}).get("user")
    if not user_node:
        raise SystemExit(f"GitHub user not found: {user}")
    return user_node["contributionsCollection"]["contributionCalendar"]


def load_calendar(path: Path) -> dict:
    """Accept either a full GraphQL response or the bare calendar object."""
    data = json.loads(path.read_text(encoding="utf-8"))
    if "weeks" not in data:
        data = data["data"]["user"]["contributionsCollection"]["contributionCalendar"]
    return data


def to_weeks(calendar: dict) -> list[list[tuple[dt.date, int, int]]]:
    weeks = []
    for week in calendar["weeks"]:
        days = []
        for day in week["contributionDays"]:
            date = dt.date.fromisoformat(day["date"])
            weekday = day.get("weekday")
            if weekday is None:
                weekday = (date.weekday() + 1) % 7  # Python Monday=0 -> GitHub Sunday=0
            days.append((date, int(weekday), int(day["contributionCount"])))
        if days:
            weeks.append(days)
    return weeks


# ---------------------------------------------------------------- stats

def summarise(weeks):
    days = sorted((d for w in weeks for d in w), key=lambda d: d[0])
    counts = [c for _, _, c in days]
    total = sum(counts)
    active = sum(1 for c in counts if c > 0)

    longest = run = 0
    for c in counts:
        run = run + 1 if c > 0 else 0
        longest = max(longest, run)

    # Current streak: allow today to still be empty.
    current = 0
    tail = counts[:-1] if counts and counts[-1] == 0 else counts
    for c in reversed(tail):
        if c == 0:
            break
        current += 1

    per_weekday = [0] * 7
    for _, wd, c in days:
        per_weekday[wd] += c
    busiest = WEEKDAYS[per_weekday.index(max(per_weekday))] if total else "—"

    weekly = [sum(c for _, _, c in w) for w in weeks]
    return {
        "total": total,
        "active": active,
        "longest": longest,
        "current": current,
        "busiest": busiest,
        "peak_week": max(weekly) if weekly else 0,
        "weekly": weekly,
        "start": days[0][0] if days else None,
        "end": days[-1][0] if days else None,
    }


def burst_thresholds(weeks) -> list[int]:
    """Quartile cut-offs of the non-zero daily counts (GitHub-style levels)."""
    nz = sorted(c for w in weeks for _, _, c in w if c > 0)
    if not nz:
        return [1, 1, 1]
    q = lambda p: nz[min(len(nz) - 1, int(p * (len(nz) - 1)))]
    return [q(0.25), q(0.5), q(0.75)]


def level(count: int, cuts: list[int]) -> int:
    if count <= 0:
        return 0
    return 1 + sum(count > c for c in cuts)  # 1..4


def smooth(values: list[float], sigma: float = 1.2) -> list[float]:
    if not values:
        return []
    radius = max(1, int(3 * sigma))
    kernel = [math.exp(-(k * k) / (2 * sigma * sigma)) for k in range(-radius, radius + 1)]
    out = []
    for i in range(len(values)):
        acc = wsum = 0.0
        for k, wk in zip(range(-radius, radius + 1), kernel):
            j = i + k
            if 0 <= j < len(values):
                acc += values[j] * wk
                wsum += wk
        out.append(acc / wsum)
    return out


def catmull_rom(points: list[tuple[float, float]]) -> str:
    if len(points) < 2:
        return ""
    d = [f"M{points[0][0]:.1f} {points[0][1]:.1f}"]
    for i in range(len(points) - 1):
        p0 = points[i - 1] if i else points[i]
        p1, p2 = points[i], points[i + 1]
        p3 = points[i + 2] if i + 2 < len(points) else p2
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d.append(
            f"C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}"
        )
    return "".join(d)


# ---------------------------------------------------------------- svg

STYLE = """
 .t{font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif}
 .m{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace}
 .lab{font-size:10px;fill:#6f8ba3}
 .row{stroke:#8ac6df;stroke-opacity:.08}
 .sp{stroke-linecap:round;stroke-width:1.3}
 .l1{stroke:#2dd4bf;stroke-opacity:.55}.l2{stroke:#5eead4;stroke-opacity:.75}
 .l3{stroke:#99f6e4;stroke-opacity:.9}.l4{stroke:#ccfbf1}
 .bar{fill:#38bdf8;fill-opacity:.22}
 .rate{fill:none;stroke:#7dd3fc;stroke-width:1.8;stroke-linejoin:round}
 .reveal{transform-box:fill-box;transform-origin:left center;animation:reveal 2.6s cubic-bezier(.2,.7,.2,1) both}
 @keyframes reveal{from{transform:scaleX(0)}to{transform:scaleX(1)}}
 .sweep{animation:sweep 10s linear 2.6s infinite both}
 @keyframes sweep{from{transform:translateX(0)}to{transform:translateX(%(span)spx)}}
 @media (prefers-reduced-motion:reduce){.reveal{animation:none}.sweep{display:none}}
"""


def fmt(n: int) -> str:
    return f"{n:,}"


def render(weeks, user: str, placeholder: bool = False) -> str:
    n_weeks = max(len(weeks), 1) if weeks else 53
    cw = (X1 - X0) / n_weeks
    stats = summarise(weeks) if weeks else None
    out: list[str] = []
    a = out.append

    if placeholder or not stats:
        desc = "Empty spike raster awaiting its first recording; it is generated weekly by a GitHub Actions workflow."
    else:
        desc = (
            f"Spike raster of GitHub activity for {escape(user)} from {stats['start']} to {stats['end']}: "
            f"{fmt(stats['total'])} contributions on {stats['active']} active days, longest streak "
            f"{stats['longest']} days, busiest weekday {stats['busiest']}."
        )

    a(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-labelledby="title desc">')
    a('<title id="title">Fig. 3 — GitHub activity as a spike raster</title>')
    a(f'<desc id="desc">{desc}</desc>')
    a("<defs>")
    a(' <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#0b1426"/><stop offset="1" stop-color="#122a3c"/></linearGradient>')
    a(' <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="#8ac6df" stroke-opacity=".07"/></pattern>')
    a(' <linearGradient id="cursor" x1="0" x2="1"><stop stop-color="#5eead4" stop-opacity="0"/><stop offset="1" stop-color="#5eead4" stop-opacity=".22"/></linearGradient>')
    a(f' <clipPath id="clip"><rect class="reveal" x="{X0 - 4}" y="{PSTH_TOP - 6}" width="{X1 - X0 + 8}" height="{AXIS_Y - PSTH_TOP}"/></clipPath>')
    a("</defs>")
    a("<style>" + STYLE.replace("%(span)s", f"{X1 - X0:.0f}") + "</style>")
    a(f'<rect width="{W}" height="{H}" rx="14" fill="url(#bg)"/>')
    a(f'<rect width="{W}" height="{H}" rx="14" fill="url(#grid)"/>')

    # header
    a('<text class="t" x="40" y="40" font-size="12" font-weight="700" letter-spacing="2.6" fill="#85d8df">FIG. 3 · ACTIVITY RECORDING</text>')
    if stats:
        span = f"{stats['start']:%d %b %Y} → {stats['end']:%d %b %Y}"
        a(f'<text class="m" x="{X1}" y="40" font-size="11" fill="#6f8ba3" text-anchor="end">github.com/{escape(user)} · {span}</text>')

    # axes and row baselines
    a(f'<text class="m lab" x="{X0 - 12}" y="{PSTH_TOP + 8}" text-anchor="end">rate</text>')
    a(f'<text class="m lab" x="{X0 - 12}" y="{PSTH_BOTTOM}" text-anchor="end">0</text>')
    a(f'<line x1="{X0}" y1="{PSTH_BOTTOM + 0.5}" x2="{X1}" y2="{PSTH_BOTTOM + 0.5}" stroke="#8ac6df" stroke-opacity=".25"/>')
    for r, name in enumerate(WEEKDAYS):
        y = RASTER_TOP + r * ROW_H + ROW_H / 2
        a(f'<line class="row" x1="{X0}" y1="{y:.1f}" x2="{X1}" y2="{y:.1f}"/>')
        if r % 2 == 1:
            a(f'<text class="m lab" x="{X0 - 12}" y="{y + 3.5:.1f}" text-anchor="end">{name}</text>')

    if stats:
        # month ticks
        last_x = -1e9
        prev_month = None
        for w, days in enumerate(weeks):
            first = days[0][0]
            if first.month != prev_month:
                x = X0 + w * cw
                if prev_month is not None and x - last_x >= 30:
                    label = MONTHS[first.month - 1] + (f" '{first:%y}" if first.month == 1 else "")
                    a(f'<line x1="{x:.1f}" y1="{AXIS_Y - 12}" x2="{x:.1f}" y2="{AXIS_Y - 7}" stroke="#8ac6df" stroke-opacity=".35"/>')
                    a(f'<text class="m lab" x="{x:.1f}" y="{AXIS_Y + 4}">{label}</text>')
                    last_x = x
                prev_month = first.month

        a('<g clip-path="url(#clip)">')
        # PSTH: weekly bars + smoothed rate
        peak = max(stats["weekly"]) or 1
        scale = (PSTH_BOTTOM - PSTH_TOP) / peak
        for w, total in enumerate(stats["weekly"]):
            if total:
                h = total * scale
                a(f'<rect class="bar" x="{X0 + w * cw + 1.5:.1f}" y="{PSTH_BOTTOM - h:.1f}" width="{cw - 3:.1f}" height="{h:.1f}" rx="1"/>')
        rate = smooth([float(v) for v in stats["weekly"]])
        pts = [(X0 + (w + 0.5) * cw, PSTH_BOTTOM - v * scale) for w, v in enumerate(rate)]
        a(f'<path class="rate" d="{catmull_rom(pts)}"/>')

        # raster
        cuts = burst_thresholds(weeks)
        groups: dict[int, list[str]] = {1: [], 2: [], 3: [], 4: []}
        for w, days in enumerate(weeks):
            cx = X0 + (w + 0.5) * cw
            for _, wd, count in days:
                lv = level(count, cuts)
                if not lv:
                    continue
                y = RASTER_TOP + wd * ROW_H + ROW_H / 2
                gap = 2.7
                start = cx - gap * (lv - 1) / 2
                for k in range(lv):
                    x = start + k * gap
                    groups[lv].append(f"M{x:.1f} {y - 6:.1f}v12")
        for lv, segs in groups.items():
            if segs:
                a(f'<path class="sp l{lv}" d="{"".join(segs)}"/>')
        a("</g>")

        # sweep cursor
        a(f'<g class="sweep"><rect x="{X0 - 24}" y="{PSTH_TOP - 6}" width="24" height="{AXIS_Y - PSTH_TOP - 6}" fill="url(#cursor)"/>'
          f'<line x1="{X0}" y1="{PSTH_TOP - 6}" x2="{X0}" y2="{AXIS_Y - 12}" stroke="#5eead4" stroke-opacity=".55"/></g>')

        # stats strip
        a(f'<line x1="40" y1="{STATS_Y - 22}" x2="{X1}" y2="{STATS_Y - 22}" stroke="#8ac6df" stroke-opacity=".15"/>')
        items = [
            ("N", fmt(stats["total"]), "events"),
            ("active", str(stats["active"]), "days"),
            ("longest burst", str(stats["longest"]), "d"),
            ("current", str(stats["current"]), "d"),
            ("peak week", fmt(stats["peak_week"]), ""),
            ("busiest", stats["busiest"], ""),
        ]
        parts = []
        for i, (k, v, unit) in enumerate(items):
            sep = '<tspan fill="#3d5a73">  ·  </tspan>' if i else ""
            u = f" {unit}" if unit else ""
            parts.append(f'{sep}<tspan fill="#6f8ba3">{k} </tspan><tspan fill="#e2f3f8" font-weight="700">{v}</tspan><tspan fill="#6f8ba3">{u}</tspan>')
        a(f'<text class="m" x="40" y="{STATS_Y}" font-size="11.5">{"".join(parts)}</text>')
        a(f'<text class="m" x="{X1}" y="{STATS_Y}" font-size="10" fill="#3d5a73" text-anchor="end">regenerated weekly</text>')
    else:
        mid = RASTER_TOP + 3.5 * ROW_H
        a(f'<text class="t" x="{(X0 + X1) / 2}" y="{mid - 4}" font-size="15" font-weight="700" fill="#c3d2e3" text-anchor="middle">No recording yet</text>')
        a(f'<text class="m" x="{(X0 + X1) / 2}" y="{mid + 18}" font-size="11" fill="#6f8ba3" text-anchor="middle">This figure is generated by a GitHub Actions workflow and appears after its first run.</text>')

    a("</svg>")
    return "\n".join(out) + "\n"


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--user", required=True, help="GitHub login")
    ap.add_argument("--out", required=True, type=Path, help="output SVG path")
    ap.add_argument("--input", type=Path, help="calendar JSON instead of calling the API")
    ap.add_argument("--placeholder", action="store_true", help="draw an empty recording")
    args = ap.parse_args(argv)

    weeks = []
    if not args.placeholder:
        if args.input:
            calendar = load_calendar(args.input)
        else:
            token = os.environ.get("GITHUB_TOKEN")
            if not token:
                print("GITHUB_TOKEN is not set; use --input or --placeholder", file=sys.stderr)
                return 2
            calendar = fetch_calendar(args.user, token)
        weeks = to_weeks(calendar)

    svg = render(weeks, args.user, placeholder=args.placeholder)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(svg, encoding="utf-8")
    print(f"wrote {args.out} ({len(weeks)} weeks)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
