# r4 演示判定记录：/review 读 diff 前刷新远端引用＋diff 两端固定提交（r-5）

- 对应：`run-log-r4.txt`（命令与输出实录，stderr 已并入）；规则改动：`diffs/r4/review.r4.diff`；第四轮独立复审 P1-02
- 环境：一次性临时仓（项目工作区之外，用后即删）；Git 2.47.3；2026-12-26
- 拓扑：每个场景一套独立的远端仓与两个克隆——`<场景>-other`＝别处的推送者，`<场景>-review`＝审查所在仓。主干 B0 → 分支 `feat/x` 上 C1（开工时的远端分支尖＝START_SHA）；X1＝别处推送到同一分支的新提交
- 对照：修订前＝r3 规则第 2 条（只重跑 `git rev-parse origin/feat/x`，不刷新远端引用）；修订后＝r4 规则第 2 条（先 `git fetch origin` 刷新远端引用、再比对；查询失败失败关闭）
- 「已读 diff」标记：两种写法各自只有在核对通过后才写标记文件；标记有无＝是否读了 diff 的客观记录
- 可复现性：提交时间戳为固定占位值，同机连续两次运行（抹去临时目录名与生成时间后）逐字节一致

## 四个场景

| 场景 | START_SHA ／ START_BASE_SHA | 远端实际 | 本地跟踪引用（核对前） | 修订前（r3） | 修订后（r4） | 结束核对（END_SHA） |
| --- | --- | --- | --- | --- | --- | --- |
| A 远端未变化 | `dc4b2dd…` ／ `e67f61c…` | `dc4b2dd…`（＝START） | `dc4b2dd…` | 相等 → 读 diff（标记有） | fetch 成功；相等 → 读 diff（标记有）；diff 两端＝`e67f61c..dc4b2dd` | 再次 fetch 后 `dc4b2dd…`＝START → 一致 |
| B 远端已变化、本地跟踪引用仍旧 | `9cddcba…` ／ `568f4c1…` | `30bcc3e…`（X1，≠START） | `9cddcba…`（＝START，过旧） | 相等 → 读 diff（标记有）＝**假通过** | fetch 有更新行 `9cddcba..30bcc3e feat/x -> origin/feat/x`；读到 `30bcc3e…` ≠ START → 不读 diff（标记无） | ——审查已在读 diff 前停止 |
| C 审查期间远端变化 | `b1d547b…` ／ `3814825…` | 读 diff 前 `b1d547b…`；之后 `9c5e5e8…`（X1） | `b1d547b…` | 相等 → 读 diff（标记有） | fetch 成功；相等 → 读 diff（标记有）；此后别处推送 X1 | 再次 fetch 后 `9c5e5e8…` ≠ START → 判「目标变了」：不得描述为新 SHA 的有效审查，停下问用户 |
| D 远端查询失败 | `acfca39…` ／ `333c67a…` | 查询失败（退出码 128） | `acfca39…`（＝START） | 相等 → 读 diff（标记有）＝**假通过** | `git fetch origin` 退出码 128 → 远端查询失败 → 失败关闭，不读 diff（标记无）；`git ls-remote` 同样退出码 128 | （对照）恢复地址后远端仍＝START：停止只因为查询失败 |

完整提交号（取自 `run-log-r4.txt`）：

- A：START_SHA `dc4b2dd954ad7765f673e1d1c18ca9fffe42819c`；START_BASE_SHA `e67f61ccaa5c99f7c47515eb7ef6bd70bbb0f627`
- B：START_SHA `9cddcba538f85c99b41672d48ef1c110191fbb70`；START_BASE_SHA `568f4c174a26f4408e9fdc721aa1fd93049bdf1e`；X1 `30bcc3e12cfd85e7a5962a02fb18a33664ef424f`
- C：START_SHA `b1d547b48451a72748f0e18c2c3b1895ad36cbbe`；START_BASE_SHA `3814825fb8f52594c9ca43508828b03e28020099`；END_SHA `9c5e5e8ce545beef04fadec7bd52a446fdf70389`
- D：START_SHA `acfca39f1acebaf2ac5ce6c82944b64efea63679`；START_BASE_SHA `333c67a9b6baf22839116c83d94617ca49cef55e`

## 说明

- **场景 B 是第四轮复审点名要求的证明**：远端已变化（`git ls-remote` 读到 X1）、本地 `origin/feat/x` 仍旧（＝START_SHA）时，r3 写法只重跑 `git rev-parse` 得到「相等」并读了 diff（假通过）；r4 写法先 `git fetch origin`（日志有更新行 `9cddcba..30bcc3e feat/x -> origin/feat/x`），再比对得到「不等」，在读取 diff 前停止（new 标记无）。
- r3 演示的场景 C 在核对前先做了 fetch，没有暴露这个缺口；本轮演示的审查仓在修订前核对之前不 fetch，变化来自另一个克隆的推送。
- 场景 D 中本地跟踪引用恰好等于 START_SHA——若失败后退回本地引用核对，会得到「相等」；r4 规则要求失败关闭。场景 D 的远端实际并未变化，停止只因为查询失败。
- diff 两端固定：场景 A 中 r3 三点写法与 r4 两点写法在开工时点摘要相同（`dee812c85c683202`）＝此刻等价；补充对照显示分支合入主干后三点写法读到 0 行，固定两端写法摘要不变（仍可按报告里的两个提交号原样重放）。
- 等价写法：场景 A／B 的实录里 `git ls-remote origin refs/heads/feat/x` 与刷新后的本地引用一致（A 相等、B 不等）；场景 D 中同样失败（退出码 128）。
- 本演示验证的是规则里命令的机械行为，不替代真实会话里对规则的遵循（仍待真实任务试点）。
- 演示驱动脚本保留本地（同 v1／r1／r3 口径）；本日志为「`$` 命令 → 输出」实录，可照日志逐步重放。
