"""Synthetic fixed-venue disclosure benchmark; no network or private data.

Run: python paper/revision/experiments/disclosure_benchmark.py
Outputs seed-level CSV, bootstrap summaries, checks and reproducibility metadata.
All distances are Euclidean metres on a plane. This is NOT city or pilot data.
"""
from pathlib import Path
import csv
import hashlib
import json
import math
import platform
import time
import numpy as np

OUT = Path(__file__).resolve().parents[1] / 'results'
SEEDS = list(range(20261013, 20261033))
TRIALS = 200
SIDE = 4000.0
COUNTS = [25, 100, 400]
GRIDS = [250, 500, 1000]
RADII = [100, 250, 500]
REPEATS = [1, 5, 10]
METRICS = ['attack_success', 'posterior_max', 'entropy_bits', 'displacement_m',
           'near50', 'top5_overlap', 'selection_regret_m']

def noise(rng, shape, eps):
    r = rng.gamma(2.0, 1.0 / eps, size=shape)
    angle = rng.uniform(0, 2 * math.pi, size=shape)
    return np.stack([r * np.cos(angle), r * np.sin(angle)], axis=-1)

def venues(rng, n, layout):
    if layout == 'uniform':
        return rng.uniform(0, SIDE, (n, 2))
    centres = np.array([[1000., 1000.], [1000., 3000.],
                        [3000., 1000.], [3000., 3000.]])
    # Equal component weights; rejection rather than boundary clipping.
    result = centres[rng.integers(0, 4, n)] + rng.normal(0, 250, (n, 2))
    bad = np.any((result < 0) | (result > SIDE), axis=1)
    while bad.any():
        k = int(bad.sum())
        result[bad] = centres[rng.integers(0, 4, k)] + rng.normal(0, 250, (k, 2))
        bad = np.any((result < 0) | (result > SIDE), axis=1)
    return result

def posterior_metrics(p, identities):
    best = p.max(axis=1, keepdims=True)
    ties = np.isclose(p, best, rtol=1e-12, atol=1e-15)
    success = ties[np.arange(len(identities)), identities] / ties.sum(axis=1)
    entropy = -(p * np.log2(np.maximum(p, 1e-300))).sum(axis=1)
    return float(success.mean()), float(best.mean()), float(entropy.mean())

def utility(x, z, queries, tie_priority):
    true_d = np.linalg.norm(x[None, :, :] - queries[:, None, :], axis=2)
    shown_d = np.linalg.norm(z - queries[:, None, :], axis=2)
    # Random tie order independent of true distance, shared across mechanisms.
    true_order = np.argsort(true_d, axis=1)
    shown_order = np.lexsort((tie_priority, shown_d), axis=1)
    overlaps = (shown_order[:, :5, None] == true_order[:, None, :5]).any(axis=2).mean(axis=1)
    regret = true_d[np.arange(len(queries)), shown_order[:, 0]] - true_d.min(axis=1)
    return float(overlaps.mean()), float(regret.mean())

def run():
    OUT.mkdir(parents=True, exist_ok=True)
    rows = []
    started = time.perf_counter()
    for li, layout in enumerate(['uniform', 'clustered']):
        for n in COUNTS:
            for seed in SEEDS:
                rng = np.random.default_rng(np.random.SeedSequence([seed, li, n]))
                x = venues(rng, n, layout)
                ids = rng.integers(0, n, TRIALS)
                queries = rng.uniform(0, SIDE, (TRIALS, 2))
                priority = rng.random((TRIALS, n))
                # Random grid phase prevents cluster centres favouring one alignment.
                grid_origin = rng.uniform(0, 1000, 2)
                def record(mechanism, scale, repeats, p, published, board):
                    attack, confidence, entropy = posterior_metrics(p, ids)
                    displacement = np.linalg.norm(published - x[ids], axis=1)
                    overlap, regret = utility(x, board, queries, priority)
                    vals = [attack, confidence, entropy, float(displacement.mean()),
                            float((displacement < 50).mean()), overlap, regret]
                    rows.append(dict(layout=layout, venues=n, seed=seed, mechanism=mechanism,
                                     scale_m=scale, releases=repeats, **dict(zip(METRICS, vals))))
                for g in GRIDS:
                    cells = np.floor((x-grid_origin) / g + .5).astype(int)
                    matching = (cells[ids, None, :] == cells[None, :, :]).all(axis=2)
                    p = matching / matching.sum(axis=1, keepdims=True)
                    z = grid_origin + cells * g
                    record('grid', g, 1, p, z[ids], np.broadcast_to(z, (TRIALS, n, 2)))
                for r in RADII:
                    eps = math.log(4) / r
                    # Shared first release makes fresh vs memoized exactly paired.
                    board = x[None, :, :] + noise(rng, (TRIALS, n), eps)
                    z0 = board[np.arange(TRIALS), ids]
                    z = np.concatenate([z0[:, None, :],
                        x[ids, None, :] + noise(rng, (TRIALS, max(REPEATS)-1), eps)], axis=1)
                    distances = np.linalg.norm(z[:, :, None, :] - x[None, None, :, :], axis=3)
                    cumulative = np.cumsum(distances, axis=1)
                    first = None
                    for k in REPEATS:
                        ll = -eps * cumulative[:, k-1, :]
                        ll -= ll.max(axis=1, keepdims=True)
                        p = np.exp(ll)
                        p /= p.sum(axis=1, keepdims=True)
                        if k == 1:
                            first = p.copy()
                        # Utility always uses the first public board, not averaged coordinates.
                        record('fresh_laplace', r, k, p, z0, board)
                        record('memoized_laplace', r, k, first, z0, board)
            print(f'Completed {layout}, {n} venues', flush=True)
    with (OUT / 'seed_metrics.csv').open('w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]))
        writer.writeheader(); writer.writerows(rows)
    grouped = {}
    for row in rows:
        key = tuple(row[k] for k in ['layout','venues','mechanism','scale_m','releases'])
        grouped.setdefault(key, []).append(row)
    summaries = []
    boot = np.random.default_rng(431)
    indices = boot.integers(0, len(SEEDS), (5000, len(SEEDS)))
    for key, group in grouped.items():
        result = dict(zip(['layout','venues','mechanism','scale_m','releases'], key))
        for metric in METRICS:
            a = np.array([row[metric] for row in group])
            lo, hi = np.quantile(a[indices].mean(axis=1), [.025, .975])
            result[metric] = float(a.mean())
            result[metric+'_lo'] = float(lo)
            result[metric+'_hi'] = float(hi)
        summaries.append(result)
    (OUT / 'summary.json').write_text(json.dumps(summaries, indent=2), encoding='utf-8')
    with (OUT / 'summary.csv').open('w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=list(summaries[0]))
        writer.writeheader(); writer.writerows(summaries)
    checks = validate(rows)
    metadata = dict(seed_count=len(SEEDS), seeds=SEEDS, trials_per_seed=TRIALS,
                    configurations=len(summaries), seed_rows=len(rows),
                    layout_area_km2=16, bootstrap_samples=5000, bootstrap_seed=431,
                    python=platform.python_version(), numpy=np.__version__,
                    seconds=round(time.perf_counter()-started, 3), checks=checks,
                    script_sha256=hashlib.sha256(Path(__file__).read_bytes()).hexdigest())
    (OUT / 'metadata.json').write_text(json.dumps(metadata, indent=2), encoding='utf-8')
    print(json.dumps(metadata, indent=2))

def validate(rows):
    rng = np.random.default_rng(11)
    eps = math.log(4) / 250
    radii = np.linalg.norm(noise(rng, (200000,), eps), axis=1)
    expected = 2 / eps
    assert abs(radii.mean()/expected - 1) < .01
    cdf50 = 1-math.exp(-eps*50)*(1+eps*50)
    assert abs((radii < 50).mean()-cdf50) < .002
    bykey = {(r['layout'],r['venues'],r['seed'],r['mechanism'],r['scale_m'],r['releases']):r for r in rows}
    for key, row in bykey.items():
        assert 0 <= row['attack_success'] <= 1
        assert 0 <= row['top5_overlap'] <= 1
        assert row['selection_regret_m'] >= -1e-9
        if row['mechanism']=='memoized_laplace':
            first = bykey[key[:3]+('fresh_laplace',key[4],1)]
            assert all(abs(row[m]-first[m]) < 1e-12 for m in METRICS)
    # Hand-check grid collisions: two candidates share one cell, one is unique.
    cells = np.array([[0,0],[0,0],[1,1]])
    matches = (cells[:,None,:] == cells[None,:,:]).all(axis=2)
    p = matches/matches.sum(axis=1,keepdims=True)
    assert abs(posterior_metrics(p,np.arange(3))[0] - 2/3) < 1e-12
    x = np.array([[0.,0.],[1.,0.],[2.,0.],[3.,0.],[4.,0.],[5.,0.]])
    overlap, regret = utility(x,x[None,:,:],np.array([[.1,0.]]),np.zeros((1,6)))
    assert overlap == 1 and regret == 0
    return dict(status='passed', gamma_mean_m=float(radii.mean()), theoretical_mean_m=expected,
                near50_observed=float((radii<50).mean()), near50_theoretical=cdf50,
                checks=['radial_mean','radial_cdf','metric_bounds','memoization_invariance',
                        'first_release_pairing','grid_tie_example','exact_board_utility'])

if __name__ == '__main__':
    run()
