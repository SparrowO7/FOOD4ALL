#!/usr/bin/env python3
"""Displacement characteristics of coordinate rounding vs the planar Laplace mechanism.

This is the evaluation harness for the paper's privacy section. It needs no deployment
and no user data: the question "what does round(lat, 2) actually do to a point" is a
property of the arithmetic and the latitude, so it can be answered exactly by sampling
uniformly over a city bounding box.

Two mechanisms are compared at four Indian latitudes:

  rounding      published = (round(lat, 2), round(lng, 2))      -- what platforms ship
  planar Laplace published = true + (r, theta), theta ~ U[0, 2pi),
                r ~ Gamma(shape=2, scale=1/eps)                  -- geo-indistinguishability

The Gamma(2, 1/eps) radius is exactly the polar form of the planar Laplace density
(eps^2 / 2pi) * exp(-eps * d), so no Lambert W evaluation is required to sample it --
the inverse-CDF route via the W_{-1} branch and this gamma draw are the same
distribution. Using the gamma draw keeps the harness dependency-free.

Reported per mechanism, in metres:
  min  -- the number that matters most. A mechanism whose minimum is ~0 sometimes
          publishes the true location.
  p05, median, mean, p95, max
  P(d < 50 m) -- rate of effectively-unmasked disclosures
  distinct published points over repeated disclosure of ONE venue, which is the
          linkability result: deterministic mechanisms score 1.

    python paper/eval/rounding_vs_laplace.py            # 200k samples per city
    python paper/eval/rounding_vs_laplace.py 1000000    # more
"""

from __future__ import annotations

import math
import random
import sys

EARTH_R_M = 6_371_008.8  # IUGG mean radius, metres

# (name, centre lat, centre lng, half-extent in degrees) -- boxes roughly cover the
# built-up area of each city, which is where donating venues are.
CITIES = [
    ("Delhi",      28.6139, 77.2090, 0.18),
    ("Mumbai",     19.0760, 72.8777, 0.12),
    ("Bengaluru",  12.9716, 77.5946, 0.15),
    ("Coimbatore", 11.0168, 76.9558, 0.10),
]

# Privacy radii to report, in metres. eps is fixed by requiring ln(4)
# indistinguishability within radius r, i.e. eps = ln(4) / r, following the
# convention used in the geo-indistinguishability literature.
RADII_M = [200.0, 500.0, 1000.0]


def haversine_m(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = p2 - p1
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * EARTH_R_M * math.asin(math.sqrt(a))


def offset_m(lat: float, lng: float, dist_m: float, bearing_rad: float):
    """Move a point dist_m along bearing_rad on a sphere."""
    p1 = math.radians(lat)
    l1 = math.radians(lng)
    d = dist_m / EARTH_R_M
    p2 = math.asin(math.sin(p1) * math.cos(d) + math.cos(p1) * math.sin(d) * math.cos(bearing_rad))
    l2 = l1 + math.atan2(
        math.sin(bearing_rad) * math.sin(d) * math.cos(p1),
        math.cos(d) - math.sin(p1) * math.sin(p2),
    )
    return math.degrees(p2), math.degrees(l2)


def stats(xs: list[float]) -> dict:
    xs = sorted(xs)
    n = len(xs)

    def pct(q: float) -> float:
        return xs[min(n - 1, max(0, int(q * n)))]

    return {
        "min": xs[0],
        "p05": pct(0.05),
        "median": pct(0.50),
        "mean": sum(xs) / n,
        "p95": pct(0.95),
        "max": xs[-1],
        "under50": sum(1 for x in xs if x < 50.0) / n,
    }


def row(label: str, s: dict) -> str:
    return (
        f"| {label:<22} | {s['min']:7.1f} | {s['p05']:7.1f} | {s['median']:8.1f} "
        f"| {s['mean']:7.1f} | {s['p95']:8.1f} | {s['max']:8.1f} | {100 * s['under50']:6.2f}% |"
    )


HEADER = (
    "| mechanism              |     min |     p05 |   median |    mean |     p95 |     max | <50 m  |\n"
    "|------------------------|---------|---------|----------|---------|---------|---------|--------|"
)


def main() -> None:
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 200_000
    rng = random.Random(20261004)  # fixed seed: the table in the paper must be reproducible

    print(f"samples per city: {n:,}   seed: 20261004   earth radius: {EARTH_R_M:.1f} m")

    for name, clat, clng, half in CITIES:
        print(f"\n### {name}  (centre {clat:.4f}, {clng:.4f}; box +/-{half} deg)")
        print(f"grid cell at this latitude: "
              f"{haversine_m(clat, clng, clat + 0.01, clng):.0f} m N-S x "
              f"{haversine_m(clat, clng, clat, clng + 0.01):.0f} m E-W")
        print()
        print(HEADER)

        pts = [
            (clat + rng.uniform(-half, half), clng + rng.uniform(-half, half))
            for _ in range(n)
        ]

        rounded = [haversine_m(la, ln, round(la, 2), round(ln, 2)) for la, ln in pts]
        print(row("rounding (2 dp)", stats(rounded)))

        for r_m in RADII_M:
            eps_per_m = math.log(4.0) / r_m
            ds = []
            for la, ln in pts:
                rad = rng.gammavariate(2.0, 1.0 / eps_per_m)
                th = rng.uniform(0.0, 2 * math.pi)
                nla, nln = offset_m(la, ln, rad, th)
                ds.append(haversine_m(la, ln, nla, nln))
            print(row(f"Laplace eps=ln4/{r_m:.0f}m", stats(ds)))

    # Linkability: one venue, disclosed many times. This is the G3 result.
    print("\n### Linkability under repeated disclosure of a single venue (1,000 disclosures)")
    la, ln = 28.6139, 77.2090
    det = {(round(la, 2), round(ln, 2)) for _ in range(1000)}
    eps = math.log(4.0) / 500.0
    lap = set()
    for _ in range(1000):
        rad = rng.gammavariate(2.0, 1.0 / eps)
        th = rng.uniform(0.0, 2 * math.pi)
        p = offset_m(la, ln, rad, th)
        lap.add((round(p[0], 6), round(p[1], 6)))
    print(f"distinct published points -- rounding: {len(det)}   Laplace(eps=ln4/500m): {len(lap)}")
    print("A deterministic mechanism publishes one stable point, which is a pseudonymous")
    print("identifier for the venue. That is the linkage an adversary pursuing goal G3 needs.")


if __name__ == "__main__":
    main()
