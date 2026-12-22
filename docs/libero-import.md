# LeRobot / LIBERO-Spatial 任务 0：离线核对 10 个初始状态

**当前没有随仓库发布的运行结果。** 这个工具只检查一次仿真评估的记录是否自洽。它不运行策略，不下载模型，不上传文件，也不读写 089 的真机录像、轨迹或评分。10 个初始状态只用于验证流程，不能代表整个 LIBERO 套件或真机表现。

## 从仓库根目录运行

只需 Python 3.10+ 标准库。没有真实导出时只运行第一条命令。测试会在系统临时目录构造输入，结束后删除，不保存或展示测试成绩。

```sh
python3 scripts/verify-libero.py -v

# 有同一次运行的 manifest.json 和 eval_info.json 后：
python3 scripts/import-libero.py temp/libero/run-01
```

把原件保存在本机，例如 Git 已忽略的 `temp/libero/run-01/`，不要放进 `public/`。校验通过时，命令向标准输出写一份 JSON，退出码为 0。输入不全、格式不符或数值矛盾时，错误写入标准错误，退出码为 1，标准输出为空。脚本不写文件。

## 两份输入

**`eval_info.json`** 是 `lerobot-eval` 的原始导出，不能只截取汇总表或从多任务输出里挑选回合。检查范围对照 [LeRobot v0.7.0 评估器](https://github.com/huggingface/lerobot/blob/v0.7.0/src/lerobot/scripts/lerobot_eval.py)：

- `per_task` 仅一项，`task_group` 为 `libero_spatial`、`task_id` 为整数 `0`。`metrics.successes` 必须是 10 个布尔值；`sum_rewards` 和 `max_rewards` 各含 10 个有限数，顺序一致。若有 `metrics.per_episode`，还会逐项核对回合编号、seed、成功标记、奖励和其中提供的 `init_state_id`。
- `per_group` 仅含 `libero_spatial`。任务、组和 `overall` 的 `n_episodes`、`n_success`、`pc_success`、`pc_success_ci95` 必须与逐回合复算值一致。组和总体还要核对两种奖励的均值。百分数按 0–100 计，区间用 [95% Wilson 方法](https://github.com/huggingface/lerobot/blob/v0.7.0/src/lerobot/utils/eval_stats.py)。旧版若缺必需字段，不要手填。

**`manifest.json`** 是 TERRA 要求的同次运行清单，LeRobot 不会自动生成它。下方仅示意字段，`null` 和单行 `episodes` 故意不能通过校验。用运行配置和 reset 日志填写，不要抄写或推测成绩。

```json
{
  "schema": "terra.libero-spatial-0.v1",
  "task_group": "libero_spatial",
  "task_id": 0,
  "n_episodes": 10,
  "init_states": true,
  "policy_id": null,
  "policy_revision": null,
  "lerobot_version": null,
  "libero_version": null,
  "control_mode": null,
  "hard_reset": null,
  "batch_size": null,
  "seed": null,
  "eval_info_sha256": null,
  "episodes": [
    {"episode_ix": 0, "seed": null, "init_state_id": null}
  ]
}
```

1. 记录策略标识、固定版本（40 位提交号或 64 位 SHA-256，小写十六进制）、LeRobot 和 LIBERO 的实际版本。`control_mode` 为 `relative` 或 `absolute`，`hard_reset` 为布尔值，`batch_size` 为 1–10 的整数。复核时保留相同的[评估设置](https://huggingface.co/docs/lerobot/v0.7.0/en/libero)。
2. 在[环境 reset](https://github.com/huggingface/lerobot/blob/v0.7.0/src/lerobot/sim/integrations/libero.py) 调用 `set_init_state` 时，记录实际选中的数组下标（取模后、计数器递增前）及该回合 seed。并行时按评估器输出顺序关联，不能按日志到达顺序拼接。`episodes` 按 `episode_ix` 0–9 排列，回合 seed 等于起始 `seed` 加回合编号，均为无符号 32 位整数。`init_state_id` 必须覆盖 0–9 各一次。**seed 和回合序号都不能证明状态编号。没有 reset 记录就停止导入。**
3. 导出结束后，用 `shasum -a 256 temp/libero/run-01/eval_info.json` 计算原始文件摘要，填入 `eval_info_sha256`。保留原件和日志；重新格式化 JSON 也会改变摘要。两份输入都应为 UTF-8 JSON，禁止重复键和非有限数。清单只接受上列字段。

## 怎么读核对报告

`status: workflow_check_only` 表示输入通过一致性检查。`run` 保留配置，`episodes` 将清单与原始指标逐回合对齐，`recomputed` 从布尔标记复算成功次数、百分比和区间。`manifest_sha256` 和 `eval_info_sha256` 用于让另一位复核者确认收到的是同一份输入。

摘要不能证明来源真实，脚本也无法独立证明仿真器确实加载了清单中的状态。复核者仍需对照原始 reset 日志和版本记录。报告不推算未记录的碰撞、动作延迟或完成时间，不参与站点排名。
