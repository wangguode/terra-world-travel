"""Build TERRA 089 from pinned PBench-Real sources. Never fetch model weights."""
import hashlib
import json
import math
import os
from pathlib import Path
import subprocess
import sys

import duckdb

REVISION = '67f2def131a87093743a9be6e2e9642709c93d14'
BASE = 'https://huggingface.co/datasets/PBench/PBench-Real'
OUTPUT = Path(__file__).resolve().parents[1] / 'public/experiments/089'
CACHE = OUTPUT.parents[2] / 'temp/tabletop'
HASHES = {
    'desk01': ('86c98343815038cbca3cd56dbb545c9ebe2cd088c67c258a37032030d1933ba6',
               'dacee231e2c4401cf2364a4ad152920ec9e7771d9ac793ca78841ac8d11262fc'),
    'tic_tac_toe': ('a251a0f26a5c3649b1a993585db8b875378ed33b0ae0e2b463920cd5a85c7cab',
                    'e960f22d82a2e6739daa76446b53e7c9b764f9beb606f0d1f900addf4b33e235'),
    'microwave': ('9d526af76f645aaafc9d9b530d8b58b4124ad52f0a2e8c4ebc55dd93adc86e91',
                  'f420b66359db93c2505a71f8de2e614f0816661a58b24df6b253c55f3fd78294'),
    'toaster': ('6a3f23ea9f9dbe523a0050bcc9884b9321a789814914fb73d7c91555ca2ce479',
                'f2ec4578c45d8bc5bd21804c57fcf3a7dc784214b85f810bf70d4bbdc8385ff1'),
}


def source(scene, folder, ext, digest):
    target = CACHE / f'{scene}.{ext}'
    if not target.exists():
        host = os.environ.get('HF_ENDPOINT', 'https://huggingface.co')
        url = f'{host}/datasets/PBench/PBench-Real/resolve/{REVISION}/{scene}/{folder}/episode_000000.{ext}'
        subprocess.run(['curl', '-fsSL', '--retry', '2', url, '-o', target], check=True)
    if hashlib.sha256(target.read_bytes()).hexdigest() != digest:
        raise ValueError(f'Unexpected SHA-256 for {target}')
    return target


def check_video(path, n):
    times = subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0',
                                     '-show_entries', 'frame=pts_time', '-of', 'json', path])
    frames = json.loads(times)['frames']
    if len(frames) != n or any(abs(float(f['pts_time']) - i / 30) > 1e-5 for i, f in enumerate(frames)):
        raise ValueError(f'Frame mismatch in {path}')


def prepare(check_only):
    CACHE.mkdir(parents=True, exist_ok=True)
    episodes = {}
    for scene, (data_hash, video_hash) in HASHES.items():
        parquet = source(scene, 'data/chunk-000', 'parquet', data_hash)
        video = source(scene, 'videos/chunk-000/observation.images.right_rear', 'mp4', video_hash)
        rows = duckdb.execute('''SELECT frame_index, timestamp, task_index, episode_index,
            "observation.eef_state", eef_action FROM read_parquet(?) ORDER BY frame_index''', [str(parquet)]).fetchall()
        samples = []
        for i, (index, time, task, episode, state, action) in enumerate(rows):
            xyz = state[:3] + action[:3]
            if (index, task, episode) != (i, 0, 0) or abs(time - i / 30) > 1e-5 or not all(map(math.isfinite, xyz)):
                raise ValueError(f'Bad row: {scene}/{i}')
            samples.append([round(v * 1000, 3) for v in xyz])
        episodes[scene] = samples
        check_video(video, len(samples))
        dest = OUTPUT / f'{scene}.mp4'
        if not check_only:
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', video, '-an', '-c:v', 'libx264',
                            '-crf', '23', '-g', '15', '-movflags', '+faststart', '-metadata',
                            f'comment=TERRA transcode of PBench-Real {scene} EP0 right_rear; Xia et al. Apache-2.0', dest], check=True)
            poster = {'desk01': 202, 'tic_tac_toe': 180, 'microwave': 237, 'toaster': 166}[scene]
            stills = {poster: scene}
            if scene == 'desk01':
                stills.update({187: 'desk01-187', 188: 'desk01-188'})
            for frame, name in stills.items():
                subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', dest, '-vf',
                                rf'select=eq(n\,{frame})', '-frames:v', '1', '-q:v', '3', OUTPUT / f'{name}.jpg'], check=True)
        check_video(dest, len(samples))
        print(scene, len(samples), 'aligned frames')
    data = {'notice': 'TERRA XYZ extract of PBench-Real, Xia et al. Apache-2.0; see LICENSE.txt',
            'source': BASE, 'revision': REVISION, 'episode': 0, 'fps': 30,
            'columns_mm': ['observed_x', 'observed_y', 'observed_z', 'target_x', 'target_y', 'target_z'],
            'episodes': episodes}
    path = OUTPUT / 'trajectories.json'
    if check_only:
        if json.loads(path.read_text()) != data:
            raise ValueError('Trajectory mismatch')
    else:
        path.write_text(json.dumps(data, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    prepare('--check' in sys.argv)
