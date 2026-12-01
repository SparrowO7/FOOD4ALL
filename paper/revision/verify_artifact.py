"""Validate research outputs and optionally check deterministic rerun equality."""
from pathlib import Path
import csv
import hashlib
import json
import re
import subprocess
import sys
import numpy as np

ROOT=Path(__file__).resolve().parent
script=ROOT/'experiments/disclosure_benchmark.py'
csv_path=ROOT/'results/seed_metrics.csv'
def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
report={}
if '--rerun' in sys.argv:
    before=digest(csv_path)
    subprocess.run([sys.executable,str(script)],check=True)
    after=digest(csv_path)
    assert before==after, 'Seed CSV changed on an identical rerun'
    report['deterministic_seed_csv_sha256']=after
rows=list(csv.DictReader(csv_path.open()))
assert len(rows)==2520
summary=json.loads((ROOT/'results/summary.json').read_text())
assert len(summary)==126
for r in summary:
    subset=[x for x in rows if all(str(x[k])==str(r[k]) for k in ['layout','venues','mechanism','scale_m','releases'])]
    assert len(subset)==20
    for metric in ['attack_success','top5_overlap','selection_regret_m']:
        assert abs(np.mean([float(x[metric]) for x in subset])-r[metric])<1e-12
metadata=json.loads((ROOT/'results/metadata.json').read_text())
assert metadata['script_sha256']==digest(script)
assert metadata['checks']['status']=='passed'
text=(ROOT/'Food4All_Research_Manuscript.md').read_text(encoding='utf-8')
assert not re.search(r'TODO|CITE-CHECK|\{\{',text)
assert len(re.findall(r'^\[\d+\]',text,re.M))==11
abstract=text.split('## Abstract')[1].split('**Keywords:**')[0]
assert 150<=len(abstract.split())<=250
report.update(status='passed',seed_rows=len(rows),configurations=len(summary),
              abstract_words=len(abstract.split()),manuscript_words=len(text.split()),
              source_sha256=digest(script),note='Content checks do not replace visual or independent scientific review.')
(ROOT/'results/verification.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
repo=ROOT.parents[1]
files=list((repo/'supabase/migrations').glob('*.sql'))+[repo/'src/lib/actions.ts',repo/'src/app/donations/page.tsx',repo/'package.json']
manifest={str(p.relative_to(repo)).replace('\\','/'):digest(p) for p in files}
(ROOT/'results/source_snapshot_hashes.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
print(json.dumps(report,indent=2))
