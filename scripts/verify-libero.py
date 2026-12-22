"""CLI contract tests only. Synthetic inputs live in a temporary directory, never in public/."""
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

SCRIPT = Path(__file__).with_name('import-libero.py').resolve()


class ImportTest(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.raw = self.root / 'eval_info.json'
        self.sidecar = self.root / 'manifest.json'
        self.manifest = {
            'schema': 'terra.libero-spatial-0.v1', 'task_group': 'libero_spatial', 'task_id': 0,
            'policy_id': 'synthetic-test-only', 'policy_revision': 'a' * 40,
            'lerobot_version': '0.7.0', 'libero_version': '0.0.0', 'init_states': True,
            'hard_reset': True, 'control_mode': 'relative', 'batch_size': 10, 'seed': 42,
            'n_episodes': 10, 'episodes': [
                {'episode_ix': i, 'seed': 42 + i, 'init_state_id': 9 - i} for i in range(10)
            ],
        }
        self.metrics = {'successes': [True, False] * 5, 'sum_rewards': [1, 0] * 5,
                        'max_rewards': [1, 0] * 5, 'video_paths': []}
        summary = {'n_episodes': 10, 'n_success': 5, 'pc_success': 50.0,
                   'pc_success_ci95': [23.6593090512584, 76.3406909487416]}
        avg = dict(summary, avg_sum_reward=0.5, avg_max_reward=0.5)
        self.task = dict(summary, task_group='libero_spatial', task_id=0, metrics=self.metrics)
        self.info = {'per_task': [self.task], 'per_group': {'libero_spatial': avg}, 'overall': avg.copy()}

    def save(self):
        self.raw.write_bytes(json.dumps(self.info).encode())
        self.manifest['eval_info_sha256'] = sha256(self.raw.read_bytes()).hexdigest()
        self.sidecar.write_bytes(json.dumps(self.manifest).encode())

    def cli(self, error=None):
        run = subprocess.run([sys.executable, '-I', str(SCRIPT), str(self.root)], cwd=self.root,
                             text=True, capture_output=True, timeout=10)
        if error is not None:
            self.assertEqual(run.returncode, 1, run.stderr)
            self.assertEqual(run.stdout, '')
            self.assertIn(error, run.stderr)
            self.assertNotIn('Traceback', run.stderr)
        else:
            self.assertEqual(run.returncode, 0, run.stderr)
            self.assertEqual(run.stderr, '')
            return json.loads(run.stdout)

    def test_read_only_and_reproducible(self):
        self.save()
        before = {p: p.read_bytes() for p in self.root.iterdir()}
        report = self.cli()
        self.assertEqual(report, self.cli())
        self.assertEqual(before, {p: p.read_bytes() for p in self.root.iterdir()})
        self.assertEqual(report['status'], 'workflow_check_only')
        self.assertEqual(report['manifest_sha256'], sha256(before[self.sidecar]).hexdigest())
        self.assertEqual(report['eval_info_sha256'], sha256(before[self.raw]).hexdigest())
        self.assertEqual(report['recomputed']['n_success'], 5)
        self.assertEqual(report['recomputed']['pc_success'], 50)
        self.assertEqual([e['init_state_id'] for e in report['episodes']], list(reversed(range(10))))
        self.assertEqual([e['success'] for e in report['episodes']], self.metrics['successes'])

    def test_wilson_boundaries(self):
        for flag, bounds in [(False, [0, 27.75327998629]), (True, [72.24672001371, 100])]:
            with self.subTest(flag=flag):
                self.metrics.update(successes=[flag] * 10, sum_rewards=[int(flag)] * 10,
                                    max_rewards=[int(flag)] * 10)
                for obj in (self.task, self.info['per_group']['libero_spatial'], self.info['overall']):
                    obj.update(n_success=10 * flag, pc_success=100 * flag, pc_success_ci95=bounds)
                    if obj is not self.task:
                        obj.update(avg_sum_reward=int(flag), avg_max_reward=int(flag))
                self.save()
                result = self.cli()['recomputed']
                self.assertEqual(result['n_success'], 10 * flag)
                for value, expected in zip(result['pc_success_ci95'], bounds):
                    self.assertAlmostEqual(value, expected)

    def test_per_episode_cross_check(self):
        self.metrics['per_episode'] = [dict(row, success=i % 2 == 0, sum_reward=1 - i % 2, max_reward=1 - i % 2)
                                       for i, row in enumerate(self.manifest['episodes'])]
        self.save()
        self.cli()
        self.reject_changes(self.metrics['per_episode'][0], [('success', False), ('seed', 43),
                            ('episode_ix', 1), ('init_state_id', 0), ('sum_reward', 0)])

    def reject_changes(self, obj, changes):
        for key, value in changes:
            with self.subTest(field=key, value=value):
                original = obj[key]
                obj[key] = value
                self.save()
                self.cli(key)
                obj[key] = original

    def test_scope_and_provenance(self):
        self.reject_changes(self.manifest, [('task_group', 'libero_goal'), ('task_id', False),
                            ('init_states', False), ('seed', True), ('policy_revision', 'main'),
                            ('lerobot_version', ''), ('n_episodes', 11), ('control_mode', None)])
        self.reject_changes(self.task, [('task_group', 'libero_object'), ('task_id', 1)])
        self.reject_changes(self.info, [('per_task', [self.task, self.task]), ('per_group', {})])
        self.manifest['experiment'] = '089'
        self.save()
        self.cli('unexpected fields')

    def test_incomplete_or_ambiguous_state_log(self):
        episodes = self.manifest['episodes']
        self.reject_changes(self.manifest, [('episodes', episodes[:-1]), ('episodes', episodes*2)])
        self.reject_changes(episodes[0], [('init_state_id', 8), ('init_state_id', 10),
                            ('init_state_id', False), ('episode_ix', 1), ('seed', 43)])
        del episodes[0]['init_state_id']
        self.save()
        self.cli('init_state_id')

    def test_no_aggregate_only_or_coercion(self):
        self.reject_changes(self.metrics, [('successes', [1, 0]*5), ('successes', ['false']*10),
                            ('successes', [False]*9), ('max_rewards', [None]*10), ('sum_rewards', [])])
        del self.task['metrics']
        self.save()
        self.cli('metrics')

    def test_recompute_each_level(self):
        self.reject_changes(self.task, [('n_success', 6), ('pc_success_ci95', [0, 100])])
        self.reject_changes(self.info['per_group']['libero_spatial'], [('pc_success', 0.5)])
        self.reject_changes(self.info['overall'], [('n_episodes', 9), ('avg_sum_reward', 1)])
        self.metrics['successes'][0] = False
        self.save()
        self.cli('n_success')

    def test_missing_corrupt_or_swapped_file(self):
        self.cli('manifest.json')
        self.save()
        self.raw.write_bytes(self.raw.read_bytes() + b'\n')
        self.cli('eval_info_sha256')
        for data in (b'{', b'{"a":0,"a":1}', b'{"a":NaN}', b'{"a":1e999}', b'\xff'):
            self.raw.write_bytes(data)
            self.cli('eval_info.json')
        self.raw.unlink()
        self.cli('eval_info.json')


if __name__ == '__main__':
    unittest.main()
