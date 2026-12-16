"""Independent check: python3 scripts/verify-dreamer-data.py [upstream scores directory]."""
import gzip
from hashlib import sha256
import json
from pathlib import Path
from statistics import fmean
import sys
from urllib.request import urlopen

scores = json.loads((Path(__file__).resolve().parents[1] / 'public/experiments/dreamer/atari.json').read_text())
tasks = {r['task']: r for r in scores['tasks']}
assert len(tasks) == 26 and scores['ends'] == list(range(20000, 400001, 20000))
seen = set()
missing = 0
for method, digest in scores['hashes'].items():
    filename = f'atari100k-{method}.json.gz'
    if len(sys.argv) > 1:
        data = (Path(sys.argv[1]) / filename).read_bytes()
    else:
        url = f"https://raw.githubusercontent.com/danijar/dreamerv3/{scores['revision']}/scores/{filename}"
        with urlopen(url, timeout=30) as response:
            data = response.read()
    assert sha256(data).hexdigest() == digest
    for run in json.loads(gzip.decompress(data)):
        task, seed = run['task'].removeprefix('atari_'), run['seed']
        key = (method, task, seed)
        assert key not in seen and seed in range(5) and method == run['method']
        seen.add(key)
        bins = [[] for _ in range(20)]
        for x, y in zip(run['xs'], run['ys'], strict=True):
            if 0 <= x <= 400000:
                bins[min(19, int(x // 20000))].append(y)
        for bucket, actual in zip(bins, tasks[task][method][seed], strict=True):
            if bucket:
                assert abs(fmean(bucket) - actual) <= 0.00000051, key
            else:
                assert actual is None, key
                missing += 1
assert len(seen) == 260
print('PASS 5200 seed intervals;', missing, 'empty intervals explicitly null')
