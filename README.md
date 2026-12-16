# TERRA-OASIS · Earth and world models

[Fly over the Matterhorn](https://terra.statementflow.win/?flight=matterhorn) · [Compare DreamerV3 and PPO](https://terra.statementflow.win/research/dreamer) · [Test spatial memory](https://terra.statementflow.win/research/rollouts) · [Replay 088](https://terra.statementflow.win/research/observation) · [Reading list](https://terra.statementflow.win/research)

**What happens when an agent learns from imagined experience?** Pick a game, move the slider and inspect the runs behind each point. Start with [Alien](https://terra.statementflow.win/research/dreamer#alien), then try [Freeway](https://terra.statementflow.win/research/dreamer#freeway), where the ranking changes. These curves compare whole algorithms. They do not isolate the effect of imagination.

[![Atari 100k: mean score by training interval and seed coverage for Alien](./docs/atari100k.png)](https://terra.statementflow.win/research/dreamer)

## One last look before departure · 088

[![Two routes diverge at step nine in a synthetic replay](./docs/observation-088.png)](https://terra.statementflow.win/research/observation)

[Spend the last observation](https://terra.statementflow.win/research/observation) on a disputed turn or keep the original schedule. In the replay, the check finds a change on a road this trip never takes. Across the same 64 synthetic worlds as 087, giving equal weight to persistent and temporary detours, the full-path hit rate was 71.29% with targeted checks, 66.60% with random checks and 64.82% with fixed sampling. The targeted advantage over fixed sampling was 6.47 percentage points (paired world bootstrap, 95% interval 4.74–8.13). Without a detour it was −0.34 points (−1.76 to 0.98). This is exploratory reuse of known worlds, not held-out navigation. [Per-world results](./public/experiments/088.json) · [Generator](./public/experiments/run-088.mjs)

## Three different kinds of evidence

- **Published benchmark.** The [DreamerV3 authors](https://github.com/danijar/dreamerv3/tree/e01491fad6434b2245a3b8ca201dd7faedcc458c/scores) released Atari 100k scores. This viewer reuses their `bin_runs` function, not their model weights. Each point averages observations within a 20,000-frame interval per seed, then averages the available seeds. Of 26 games × 2 methods × 5 seeds × 20 intervals, 29 intervals had no observation and remain `null`. Check [Up n Down](https://terra.statementflow.win/research/dreamer#up_n_down) before comparing means. These are neither new training runs nor a reproduction of the paper’s overall benchmark statistic. [Paper](https://arxiv.org/abs/2301.04104) · [Data](./public/experiments/dreamer/atari.json) · [Upstream MIT notice](./public/experiments/dreamer/LICENSE.txt)
- **Synthetic experiments.** In [085](https://terra.statementflow.win/research/rollouts), two routes changed in each of 64 worlds. With noisy labels and new observations, recent-first voting got 1,592 of 2,048 paths entirely right, versus 1,070 for pooled voting. Without fresh evidence it did not win. [086](https://terra.statementflow.win/research/rollouts#sampling) varies the observation budget. [087](https://terra.statementflow.win/research/rollouts#timing) fixes it at 64 observations. Late sampling beat spaced sampling when a midway detour persisted (+9.13 percentage points), but lost when it reverted (−5.42). The [standalone generator](./public/experiments/run-087.mjs) creates new seeded worlds rather than reconstructing 085. These are symbolic tasks, not real navigation tests. The [audit](./docs/085-audit.md) checks aggregate counts, not the unpublished environment generator.
- **Earth viewer.** MapLibre renders satellite imagery and elevation tiles. The flight is not neural video generation. Desktop: W/A/S/D to fly, Q/E to turn, Space/F to climb or descend. Terrain requires WebGL and network access. The benchmark works without 3D.

**中文入口**：[飞越马特洪峰](https://terra.statementflow.win/?flight=matterhorn)用真实影像和高程渲染地形；[公开基准](https://terra.statementflow.win/research/dreamer)可切换 26 款游戏、查看同一时间段内有多少次运行留下了记录；[路线改道实验](https://terra.statementflow.win/research/rollouts)检验旧记忆何时会误导判断。[采样时机实验](https://terra.statementflow.win/research/rollouts#timing)比较同等预算下早采、隔步采和晚采的差异。[第 088 号实验](https://terra.statementflow.win/research/observation)用最后一次采样换取一次主动复查，展示为什么查到了改道也可能帮不上这趟行程。合成实验不代表实地导航。

## Verify the scores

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

## Run locally

```sh
npm ci
npm run check
npm run dev
# In another terminal, with Chrome installed:
WORLD_URL=http://localhost:3000 node scripts/verify-dreamer.mjs
```

[MIT](./LICENSE) covers project code. Third-party assets and data retain their own terms. Map credits: [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9), [Mapterhorn DEM](https://mapterhorn.com/attribution/), [OpenFreeMap](https://openfreemap.org/) and [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
