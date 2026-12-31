# TERRA · World Models & Spatial Intelligence

Experiment 089 asks whether recorded gripper commands predict the next half-second of SO-101 motion better than holding still. TERRA replays four real recordings offline and scores two fixed rules; no VLA inference runs. On desk01 at 15 frames (500 ms), action tracking averages **12.12 mm** error versus **36.16 mm** for holding still, across 550 overlapping windows. These four clips are not a dataset-wide benchmark, and the windows are not independent trials.

[089 results](https://terra.statementflow.win/#evaluation) · [Reproducibility notes](https://terra.statementflow.win/docs/reproducibility) · [GitHub profile](https://github.com/wangguode)

**What can we observe, and what can we predict?** Rotate Earth, inspect an astronaut photograph, change one action in a simulation, then test a prediction against a recorded robot motion. Experiment 089 scores two fixed rules against four real recordings in your browser. No VLA inference runs here.

[![Live](https://img.shields.io/badge/live-terra.statementflow.win-2563eb?style=flat-square)](https://terra.statementflow.win/)
![Next.js](https://img.shields.io/badge/Next.js-black?style=flat-square&logo=nextdotjs)
![License MIT](https://img.shields.io/badge/license-MIT-2563eb?style=flat-square)

[**Explore TERRA**](https://terra.statementflow.win/) · [Run the simulation](https://terra.statementflow.win/#simulate) · [Try a prediction](https://terra.statementflow.win/#guide) · [Applications](https://terra.statementflow.win/#applications) · [Comparison](https://terra.statementflow.win/#compare) · [Method](https://terra.statementflow.win/#method) · [For teams](https://terra.statementflow.win/#teams) · [Docs](https://terra.statementflow.win/docs) · [Reproducibility](https://terra.statementflow.win/docs/reproducibility) · [Archive](https://terra.statementflow.win/research) · [Verify 089](#verify-089) · [Run locally](#run-locally) · [Author profile](https://github.com/wangguode)

[![TERRA · Earth observations and robot motion evaluation](./docs/terra-089.jpg)](https://terra.statementflow.win/)

**[Observe Earth](https://terra.statementflow.win/#earth)** — Rotate NASA’s Blue Marble, open a dated ISS photograph, then fly over [Mount Fuji](https://terra.statementflow.win/earth?flight=fuji), [Venice](https://terra.statementflow.win/earth?flight=venice) or [Manhattan](https://terra.statementflow.win/earth?flight=manhattan). Flights project separate imagery onto elevation data. Manhattan, Venice and [Hong Kong](https://terra.statementflow.win/earth?flight=hongkong) start with building outlines on. Heights from OpenFreeMap may be estimated; only features with usable heights appear, with more detail as you zoom in. The layer toggle remembers your choice per location until you leave the explorer. Moving the camera is not a prediction or a live feed. [Image sources and credits](./public/atlas/CREDITS.md).

Desktop flight controls: W/A/S/D to move, Q/E to turn, Space/F to climb or descend. Terrain needs WebGL and network access; the homepage does not need WebGL. Legacy links `/?flight=matterhorn` and `#hero-3d-world` redirect to `/earth`.

**What is a world model?** It learns how an environment evolves. A policy proposes a move; an action-conditioned world model predicts its consequences. A planner can use those predictions to compare moves before acting. Explore examples in robotics, interactive environments and driving simulation.

### [Can one degree change the outcome?](https://terra.statementflow.win/#simulate)

[![Two simulated launches, one glancing collision and one direct hit](./docs/terra-push.jpg)](https://terra.statementflow.win/#simulate)

The browser runs [a frictionless cannon-es scene](./src/lib/push.ts) on demand. Launch a 1 kg ball with a 1 N·s impulse. The dashed forecast assumes constant velocity; the simulator checks collisions at 120 Hz. Compare the ball’s center after one second with the forecast **and** with the target. These are different tests:

| Angle | First contact step | Forecast error | Center inside target |
| --- | ---: | ---: | --- |
| 14° | 63 | 38.3 cm | No |
| 15° | None | < 0.01 cm | Yes |
| 20° | None | < 0.01 cm | No |

Export the last two distinct runs as JSON, including the scene, 121 positions per run and the first contact step. These results describe this particular geometry and time step, not a trained predictor or a physical robot.

### Real robot recordings

**[Try it in two steps](https://terra.statementflow.win/#guide)** — Start at frame 187. Guess which rule is closer after half a second, then after one frame. Reveal the recorded endpoints and open the exact window in the replay. The rules illustrate how to check a prediction; they are **not** learned world models. The recordings cannot tell us what a different command would have done.

**世界模型入门**：先转动地球，查看空间站实拍和同一地点的地形。接着在物理仿真中把发射角从 14° 改为 15°，观察小球是擦到挡板还是穿过空隙。再从同一帧真机录像出发，猜半秒后和下一帧的夹爪位置，再用真机记录核对。了解机器人规划、交互环境与驾驶仿真的不同用法，区分「选择动作」与「预测动作的后果」。

**089 · `/`** — Replay four recorded SO-101 tabletop tasks. Compare action tracking with holding still at 1, 6, 15 and 30 frames. Scrub the video or error plot, jump to the largest tracking error, and export every window as CSV. Switch between English and 中文 in the header.

The homepage also includes an interactive comparison explorer at `/#compare`. Pick a clip and horizon to see ground-truth, tracking and hold gripper paths, plus the mean endpoint errors already scored from `public/experiments/089/trajectories.json`. Holding still wins at 1 frame on all four clips; tracking wins at 15 frames. These are the same published means as the replay, including desk01 **12.12 / 36.16 mm** at 15 frames.

**桌面操作评测台**：在首页切换积木分拣、方块摆放、打开炉门和按下按钮。录像是真机记录，曲线是浏览器用已记录指令复算的夹爪位置误差。**没有运行 VLA、生成视频或控制真机**，不评估物体运动、策略成功率或闭环性能。对比浏览器见 `/#compare`，方法见 `/#method`，团队试点见 `/#teams`，复现说明见 `/docs/reproducibility`。

### [Held-out clips · 跨场景验证](https://terra.statementflow.win/#transfer)

Can one tracking rate transfer to a different task? Hold out a complete recording. On the other three, pool all XYZ transitions, set `x = target(t) − observed(t)` and `y = observed(t+1) − observed(t)`, and fit `g = clamp(Σxy / Σx², 0, 1)`. Rotate the test recording four ways. Use each fit unchanged at all horizons, with the same commands and windows as the fixed baselines. No intermediate observations enter the forecast.

On these four clips the fit beats both fixed rules at 1 and 6 frames, but trails 0.35 tracking at 15 and 30. For **desk01**, fitted vs fixed error goes from **8.64 vs 11.19 mm** at 200 ms to **13.20 vs 12.22 mm** at 1 s. This is an offline test of recorded motion, not a policy rollout. Download all 16 comparisons as CSV or open the worst fitted frame in the original replay (its scores remain the fixed baselines).

### What the numbers mean

- [PBench-Real, Xia et al. (pinned revision)](https://huggingface.co/datasets/PBench/PBench-Real/tree/67f2def131a87093743a9be6e2e9642709c93d14) · [Apache-2.0](./public/experiments/089/LICENSE.txt). Episode 0 per scene, 1,707 frames at 30 Hz. TERRA transcoded the right-rear recordings without audio and [extracted XYZ](./public/experiments/089/trajectories.json) from `observation.eef_state` and `eef_action` (metres → mm, rounded to 0.001 mm). The video shows the endpoint, not a model input.
- [Scoring code](./public/experiments/089/score.mjs): initialize both predictions at observed XYZ at `t`. Hold stays there. Tracking applies `p ← p + 0.35 × (target − p)` for recorded targets `t … t+h−1`, without reading intermediate observations. Average the Euclidean distance to observed XYZ at `t+h` over all `N−h` overlapping windows (stride 1). These windows are not independent trials.
- **积木分拣 / desk01**：预测 15 帧（500 ms）时，550 个窗口的平均终点误差为动作跟随 **12.12 mm**、位置保持 **36.16 mm**。改为 1 帧则是 **4.26 mm** 和 **2.57 mm**。四段样本均出现排名反转，不能外推到整个数据集。

### Verify 089

```sh
node --test scripts/verify-089.mjs  # offline: independent check of all 6,620 windows
# With Chrome and npm run dev running in another terminal:
WORLD_URL=http://localhost:3000 node scripts/verify-push.mjs
WORLD_URL=http://localhost:3000 node scripts/verify-tabletop.mjs
WORLD_URL=http://localhost:3000 node scripts/verify-transfer.mjs
WORLD_URL=http://localhost:3000 node scripts/verify-flight-start.mjs
WORLD_URL=http://localhost:3000 node scripts/verify-atlas.mjs
WORLD_URL=http://localhost:3000 node scripts/verify-world.mjs
# Optional source audit: uv, curl, ffprobe and network on first run
uv run --with duckdb python scripts/prepare-089.py --check
```

The [preparation script](./scripts/prepare-089.py) caches only source Parquet and MP4 files in `temp/tabletop/`. It checks pinned SHA-256 digests, frame indices, timestamps, video frame times and extracted data. Set `HF_ENDPOINT=https://hf-mirror.com` if the upstream host is unreachable. Omit `--check` to regenerate with FFmpeg and libx264. No model downloads.

The [reproducibility notes](https://terra.statementflow.win/docs/reproducibility) list the same commands, the fixed seeds and dataset revisions, and the failure modes already present in the published outputs.

**Team pilot / 团队试点**：一个任务、两个策略版本。拟交付指令与观测对齐审计、分版本和步长的均值与 P95、高误差片段、CSV 与复算脚本。联系 [hello@statementflow.win](mailto:hello@statementflow.win)，先说明日志字段、采样率和误差容限，确认报价和数据处理方式前请勿发送私有轨迹。

## Offline workflow check · LIBERO

[LeRobot / LIBERO-Spatial task 0](./docs/libero-import.md) · Validate a local export and its reset log manifest for 10 initial states. Run `python3 scripts/verify-libero.py` to test the importer offline. No policy runs or benchmark results are included. This check is separate from 089.

## Research archive

[Archive index](https://terra.statementflow.win/research) · [Compare DreamerV3 and PPO](https://terra.statementflow.win/research/dreamer) · [Test spatial memory](https://terra.statementflow.win/research/rollouts) · [Replay 088](https://terra.statementflow.win/research/observation) · [Reading list](https://terra.statementflow.win/research#reading)

**What happens when an agent learns from imagined experience?** Pick a game, move the slider and inspect the runs behind each point. Start with [Alien](https://terra.statementflow.win/research/dreamer#alien), then try [Freeway](https://terra.statementflow.win/research/dreamer#freeway), where the ranking changes. These curves compare whole algorithms. They do not isolate the effect of imagination.

[![Atari 100k: mean score by training interval and seed coverage for Alien](./docs/atari100k.png)](https://terra.statementflow.win/research/dreamer)

## One last look before departure · 088

[![Two routes diverge at step nine in a synthetic replay](./docs/observation-088.png)](https://terra.statementflow.win/research/observation)

[Spend the last observation](https://terra.statementflow.win/research/observation) on a disputed turn or keep the original schedule. In the replay, the check finds a change on a road this trip never takes. Across the same 64 synthetic worlds as 087, giving equal weight to persistent and temporary detours, the full-path hit rate was 71.29% with targeted checks, 66.60% with random checks and 64.82% with fixed sampling. The targeted advantage over fixed sampling was 6.47 percentage points (paired world bootstrap, 95% interval 4.74–8.13). Without a detour it was −0.34 points (−1.76 to 0.98). This is exploratory reuse of known worlds, not held-out navigation. [Per-world results](./public/experiments/088.json) · [Generator](./public/experiments/run-088.mjs)

## Archive evidence

- **Published benchmark.** The [DreamerV3 authors](https://github.com/danijar/dreamerv3/tree/e01491fad6434b2245a3b8ca201dd7faedcc458c/scores) released Atari 100k scores. This viewer reuses their `bin_runs` function, not their model weights. Each point averages observations within a 20,000-frame interval per seed, then averages the available seeds. Of 26 games × 2 methods × 5 seeds × 20 intervals, 29 intervals had no observation and remain `null`. Check [Up n Down](https://terra.statementflow.win/research/dreamer#up_n_down) before comparing means. These are neither new training runs nor a reproduction of the paper’s overall benchmark statistic. Alien’s last interval is **1,007.7** vs **275.4**. [Paper](https://arxiv.org/abs/2301.04104) · [Data](./public/experiments/dreamer/atari.json) · [Upstream MIT notice](./public/experiments/dreamer/LICENSE.txt)
- **Synthetic experiments.** In [085](https://terra.statementflow.win/research/rollouts), two routes changed in each of 64 worlds. With noisy labels and new observations, recent-first voting got 1,592 of 2,048 paths entirely right, versus 1,070 for pooled voting. Without fresh evidence it did not win. [086](https://terra.statementflow.win/research/rollouts#sampling) varies the observation budget. [087](https://terra.statementflow.win/research/rollouts#timing) fixes it at 64 observations. Late sampling beat spaced sampling when a midway detour persisted (+9.13 percentage points), but lost when it reverted (−5.42). The [standalone generator](./public/experiments/run-087.mjs) creates new seeded worlds rather than reconstructing 085. These are symbolic tasks, not real navigation tests. The [audit](./docs/085-audit.md) checks aggregate counts, not the unpublished environment generator.

**中文入口**：[飞越马特洪峰](https://terra.statementflow.win/earth?flight=matterhorn)用真实影像和高程渲染地形；[公开基准](https://terra.statementflow.win/research/dreamer)可切换 26 款游戏、查看同一时间段内有多少次运行留下了记录；[路线改道实验](https://terra.statementflow.win/research/rollouts)检验旧记忆何时会误导判断。[采样时机实验](https://terra.statementflow.win/research/rollouts#timing)比较同等预算下早采、隔步采和晚采的差异。[第 088 号实验](https://terra.statementflow.win/research/observation)用最后一次采样换取一次主动复查，展示为什么查到了改道也可能帮不上这趟行程。合成实验不代表实地导航。

## Verify the archived scores

From the repository root, using Python 3.10+ and network access. Both scripts accept a directory with the two upstream `.json.gz` files as their optional first argument. Inputs are checked against SHA-256 digests.

```sh
python3 scripts/verify-dreamer-data.py     # independent check, standard library only
uv run --with pandas python scripts/dreamer.py  # rebuild with upstream binning
python3 scripts/verify-dreamer-data.py
node public/experiments/audit-085.mjs
node --test scripts/verify-rollouts-087.mjs
node public/experiments/run-087.mjs | cmp - public/experiments/087.json
node --test scripts/verify-rollouts-088.mjs
node public/experiments/run-088.mjs | cmp - public/experiments/088.json
```

## Citation

```bibtex
@software{wangguode2026terra,
  author  = {Wang Guo},
  title   = {TERRA: Tabletop Robot Motion Prediction},
  year    = {2026},
  url     = {https://terra.statementflow.win/},
  note    = {Offline replay of PBench-Real episode 0 SO-101 trajectories. No VLA inference.}
}
```

## Tech stack

Next.js, React, Tailwind CSS and Recharts for the evaluation UI. MapLibre GL, three.js and Spark power the Earth viewer and 3D scenes. Deployed with Cloudflare Workers (`wrangler.json`). Verification scripts are Node.js and Python.

## Run locally

Node.js 20 (see `.nvmrc`).

```sh
npm ci
npm run check
npm run dev
# In another terminal, with Chrome installed:
WORLD_URL=http://localhost:3000 node scripts/verify-dreamer.mjs
```

[MIT](./LICENSE) covers project code. Third-party assets and data retain their own terms. Map credits: [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9), [Mapterhorn DEM](https://mapterhorn.com/attribution/), [OpenFreeMap](https://openfreemap.org/) and [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

See also: [LaunchPulse](https://pulse.statementflow.win) · [StatementFlow](https://statementflow.win) · [Profile](https://github.com/wangguode)
