"""Audit a local LeRobot export. See docs/libero-import.md for the sidecar contract."""
import argparse
from hashlib import sha256
import json
import math
from pathlib import Path
import re
from statistics import NormalDist, fmean
import sys

SUITE = 'libero_spatial'
N = 10
RUN_FIELDS = ('task_group', 'task_id', 'policy_id', 'policy_revision', 'lerobot_version',
              'libero_version', 'control_mode', 'init_states', 'hard_reset', 'batch_size',
              'seed', 'n_episodes')


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unique_keys(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, f'duplicate JSON key: {key}')
        result[key] = value
    return result


def finite(value, label='JSON'):
    require(type(value) in (int, float) and math.isfinite(value), f'{label}: expected a finite number')
    return value


def read_input(path):
    data = path.read_bytes()
    try:
        obj = json.loads(data.decode('utf-8'), object_pairs_hook=unique_keys,
                         parse_constant=finite, parse_float=lambda value: finite(float(value)))
        require(isinstance(obj, dict), 'expected a JSON object')
    except ValueError as error:
        raise ValueError(f'{path.name}: {error}') from error
    return obj, sha256(data).hexdigest()


def match(obj, expected, label):
    for key, value in expected.items():
        actual = obj.get(key)
        # bool subclasses int in Python; false must not pass as task 0 (or 1 as success).
        require(type(actual) is type(value) and actual == value, f'{label}.{key}: expected {value!r}')


def rows(value, label, count=N):
    require(isinstance(value, list) and len(value) == count, f'{label}: expected {count} entries')
    return value


def check_manifest(manifest, digest):
    match(manifest, {'schema': 'terra.libero-spatial-0.v1', 'task_group': SUITE, 'task_id': 0,
                     'init_states': True, 'n_episodes': N, 'eval_info_sha256': digest}, 'manifest')
    extra = set(manifest) - {*RUN_FIELDS, 'schema', 'eval_info_sha256', 'episodes'}
    require(not extra, f'manifest: unexpected fields {sorted(extra)}')
    for key in ('policy_id', 'lerobot_version', 'libero_version'):
        text = manifest.get(key)
        require(isinstance(text, str) and text.strip() and text.lower().strip() not in
                ('main', 'latest', 'unknown'), f'manifest.{key}: missing or unpinned')
    revision = manifest.get('policy_revision')
    require(isinstance(revision, str) and re.fullmatch(r'[0-9a-f]{40}|[0-9a-f]{64}', revision),
            'manifest.policy_revision: expected a full commit or SHA-256')
    require(manifest.get('control_mode') in ('relative', 'absolute'), 'manifest.control_mode')
    require(type(manifest.get('hard_reset')) is bool, 'manifest.hard_reset')
    batch = manifest.get('batch_size')
    require(type(batch) is int and 1 <= batch <= N, 'manifest.batch_size')
    seed = manifest.get('seed')
    require(type(seed) is int and 0 <= seed <= 2**32 - N, 'manifest.seed')

    # The state index must come from reset logging, not the seed or the array position.
    states = set()
    episodes = []
    for i, row in enumerate(rows(manifest.get('episodes'), 'manifest.episodes')):
        label = f'manifest.episodes[{i}]'
        require(isinstance(row, dict), f'{label}: expected an object')
        match(row, {'episode_ix': i, 'seed': seed + i}, label)
        require(set(row) == {'episode_ix', 'seed', 'init_state_id'},
                f'{label}: expected only episode_ix, seed, init_state_id')
        state = row.get('init_state_id')
        require(type(state) is int and state in range(N) and state not in states,
                f'{label}.init_state_id: expected an unused index from 0 to 9')
        states.add(state)
        episodes.append({'episode_ix': i, 'seed': row['seed'], 'init_state_id': state})
    return episodes


def success_summary(count):
    p = count / N
    z = NormalDist().inv_cdf(0.975)
    centre = (count + z**2 / 2) / (N + z**2)
    radius = z * math.sqrt(N * p * (1 - p) + z**2 / 4) / (N + z**2)
    return {'n_episodes': N, 'n_success': count, 'pc_success': 100 * p,
            'pc_success_ci95': [100 * max(0, centre - radius), 100 * min(1, centre + radius)]}


def check_summary(obj, expected, label):
    require(isinstance(obj, dict), f'{label}: expected an object')
    for key, target in expected.items():
        if type(target) is int:
            match(obj, {key: target}, label)
            continue
        actual = obj.get(key)
        if key == 'pc_success_ci95':
            actual = rows(actual, f'{label}.{key}', 2)
        else:
            actual, target = [actual], [target]
        for value, reference in zip(actual, target):
            require(math.isclose(finite(value, f'{label}.{key}'), reference, rel_tol=1e-10, abs_tol=1e-9),
                    f'{label}.{key}: inconsistent with episodes')


def audit(directory):
    manifest, manifest_hash = read_input(directory / 'manifest.json')
    info, eval_hash = read_input(directory / 'eval_info.json')
    episodes = check_manifest(manifest, eval_hash)
    task, = rows(info.get('per_task'), 'per_task', 1)
    require(isinstance(task, dict), 'per_task[0]: expected an object')
    match(task, {'task_group': SUITE, 'task_id': 0}, 'per_task[0]')
    metrics = task.get('metrics')
    require(isinstance(metrics, dict), 'per_task[0].metrics: expected an object')
    flags = rows(metrics.get('successes'), 'metrics.successes')
    require(all(type(flag) is bool for flag in flags), 'metrics.successes: expected booleans')
    sums = rows(metrics.get('sum_rewards'), 'metrics.sum_rewards')
    maxima = rows(metrics.get('max_rewards'), 'metrics.max_rewards')
    for i, ep in enumerate(episodes):
        ep.update(success=flags[i], sum_reward=finite(sums[i], f'metrics.sum_rewards[{i}]'),
                  max_reward=finite(maxima[i], f'metrics.max_rewards[{i}]'))

    # Some LeRobot exports additionally preserve the individual episode records.
    if 'per_episode' in metrics:
        for i, row in enumerate(rows(metrics['per_episode'], 'metrics.per_episode')):
            label = f'metrics.per_episode[{i}]'
            require(isinstance(row, dict), f'{label}: expected an object')
            ep = episodes[i]
            match(row, {k: ep[k] for k in ('episode_ix', 'seed', 'success')}, label)
            if 'init_state_id' in row:
                match(row, {'init_state_id': ep['init_state_id']}, label)
            for key in ('sum_reward', 'max_reward'):
                require(finite(row.get(key), f'{label}.{key}') == ep[key],
                        f'{label}.{key}: inconsistent with arrays')

    summary = success_summary(sum(flags))
    check_summary(task, summary, 'per_task[0]')
    groups = info.get('per_group')
    require(isinstance(groups, dict) and set(groups) == {SUITE}, 'per_group: expected only libero_spatial')
    averages = dict(summary, avg_sum_reward=fmean(sums), avg_max_reward=fmean(maxima))
    check_summary(groups[SUITE], averages, f'per_group.{SUITE}')
    check_summary(info.get('overall'), averages, 'overall')
    return {
        'schema': 'terra.libero-spatial-0.audit.v1', 'status': 'workflow_check_only',
        'manifest_sha256': manifest_hash, 'eval_info_sha256': eval_hash,
        'run': {k: manifest[k] for k in RUN_FIELDS},
        'episodes': episodes, 'recomputed': summary,
    }


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path, help='contains manifest.json and eval_info.json')
    args = parser.parse_args()
    try:
        print(json.dumps(audit(args.directory), indent=2, allow_nan=False))
    except (OSError, ValueError, OverflowError, RecursionError) as error:
        print(f'LIBERO import rejected: {error}', file=sys.stderr)
        sys.exit(1)
