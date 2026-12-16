"""Rebuild the Atari 100k explorer with uv run --with pandas python scripts/dreamer.py [cache]."""
from hashlib import sha256
from pathlib import Path
from types import SimpleNamespace
from urllib.request import urlopen
import gzip
import json
import sys
import numpy as np
import pandas as pd

REV = 'e01491fad6434b2245a3b8ca201dd7faedcc458c'
HASHES = {
    'dreamerv3': 'c839ef2fd28a5c4b7c6f36151a8d16cb41d4d2fb72338c265850b2b4dd5b5e15',
    'ppo_fixhp': '8794eee54b57e8ddf65035d2fcbf4a5c8d84918b67cb6949f83d28a4ce47a9f4',
}

# Verbatim from danijar/dreamerv3 plot.py L88–111 at REV, (c) 2024 Danijar Hafner.
# MIT notice and conditions: ../public/experiments/dreamer/LICENSE.txt
def bin_runs(df, args):
  print('Binning runs...')
  if args.xlim:
    df['xlim'] = args.xlim
  else:
    xlim = df.groupby('task')['xs'].agg(lambda xs: max(max(x) for x in xs))
    df = pd.merge(df, xlim.rename('xlim'), on='task', how='left')
  if args.binsize:
    df['xlim'] = df['xlim'].max()
    df['binsize'] = args.binsize
  else:
    assert args.bins <= 1000, args.bins
    df['binsize'] = df['xlim'].apply(lambda x: x / args.bins)
  def binning(row):
    bins = np.arange(0, row['xlim'] + 0.99 * row['binsize'], row['binsize'])
    sums = np.histogram(row['xs'], bins=bins, weights=row['ys'])[0]
    nums = np.histogram(row['xs'], bins=bins)[0]
    xs = bins[1:]
    ys = np.divide(sums, nums, out=np.full(len(xs), np.nan), where=(nums != 0))
    return xs, ys
  df['xs'], df['ys'] = zip(*df.apply(binning, axis=1))
  df = df.drop(columns=['xlim', 'binsize'])
  assert len(df['xs'].apply(len).unique()) == 1
  return df


def read_scores(name, cache):
    filename = f'atari100k-{name}.json.gz'
    if cache:
        data = (cache / filename).read_bytes()
    else:
        url = f'https://raw.githubusercontent.com/danijar/dreamerv3/{REV}/scores/{filename}'
        with urlopen(url, timeout=30) as res:
            data = res.read()
    if sha256(data).hexdigest() != HASHES[name]:
        raise ValueError(f'Unverified input: {filename}')
    runs = json.loads(gzip.decompress(data))
    for r in runs:
        if r['method'] != name or len(r['xs']) != len(r['ys']) or not np.isfinite(r['ys']).all():
            raise ValueError(f'Invalid score record: {filename}')
    return pd.DataFrame(runs)


def build(cache=None):
    runs = pd.concat([read_scores(k, cache) for k in HASHES], ignore_index=True)
    if len(runs) != 260 or runs.duplicated(['task','method','seed']).any():
        raise ValueError('Unexpected or duplicate runs')
    binned = bin_runs(runs, SimpleNamespace(xlim=400000, binsize=20000))
    tasks = []
    for task, group in binned.groupby('task'):
        result = {'task': task.removeprefix('atari_')}
        for k in HASHES:
            table = group[group.method == k].sort_values('seed')
            if table.seed.tolist() != list(range(5)):
                raise ValueError('Unexpected seed set')
            result[k] = [[round(float(v), 6) if np.isfinite(v) else None for v in row]
                         for row in table.ys]
        tasks.append(result)
    if len(tasks) != 26:
        raise ValueError('Unexpected task count')
    return dict(revision=REV, hashes=HASHES, ends=list(range(20000,400001,20000)), tasks=tasks)


if __name__ == '__main__':
    result = build(Path(sys.argv[1]) if len(sys.argv)>1 else None)
    target = Path(__file__).resolve().parents[1] / 'public/experiments/dreamer/atari.json'
    target.write_text(json.dumps(result, allow_nan=False, separators=(',',':'))+'\n')
    print(len(result['tasks']), 'tasks:', sha256(target.read_bytes()).hexdigest())
