# r5 演示判定记录：/review 远端分支目标直查远端（git ls-remote --exit-code）（r-6）

- 对应：`run-log-r5.txt`（命令与输出实录，stderr 已并入）；规则改动：`diffs/r5/review.r5.diff`；第五轮独立复审 P1-02 最后边界问题
- 环境：一次性临时仓（项目工作区之外，用后即删）；Git 2.47.3；2026-12-26
- 拓扑：每个场景一套独立的远端仓与两个克隆——`<场景>-other`＝别处的推送者，`<场景>-review`＝审查所在仓。主干 B0 → 分支 `feat/x` 上 C1（开工时的远端分支尖＝START_SHA）；X1＝别处推送到同一分支的新提交
- 对照：修订前＝r4 规则第 2／4 条（先 `git fetch origin` 刷新远端引用、再重跑 `git rev-parse origin/feat/x` 比对；结束核对再次 fetch 后同样比对）；修订后＝r5 规则第 2／4 条（`git ls-remote --exit-code origin refs/heads/feat/x` 直接问远端；退出码 0、输出恰一行、首列是完整提交号才算取到，其余一律失败关闭）
- 标记：读 diff 前核对通过并读了 diff 才写 old／new 标记；结束核对记了「一致」才写 endold／endnew 标记。标记有无＝是否读了 diff／是否记了「一致」的客观记录
- 可复现性：提交时间戳为固定占位值，同机连续两次运行（抹去临时目录名与生成时间后）逐字节一致

## 八个场景

| 场景 | START_SHA ／ START_BASE_SHA | 远端实际 | 本地跟踪引用（核对前） | 修订前（r4） | 修订后（r5） | 结束核对 |
| --- | --- | --- | --- | --- | --- | --- |
| A 远端未变化 | `dc4b2dd…` ／ `e67f61c…` | ＝START | ＝START | fetch 成功；相等 → 读 diff（标记有） | 直查退出码 0、输出一行；相等 → 读 diff（标记有） | r4：再次 fetch 后＝START → 一致（标记有）；r5：直查＝START → 一致（标记有） |
| B 远端已变化、本地跟踪引用仍旧（普通克隆） | `9cddcba…` ／ `568f4c1…` | `30bcc3e…`（X1，≠START） | `9cddcba…`（＝START，过旧） | fetch 把引用刷新到 X1 → 不等，不读 diff（标记无）——普通克隆里 r4 写法有效 | 直查读到 X1 ≠ START → 不读 diff（标记无） | ——已在读 diff 前停止 |
| C 审查期间远端前进 | `b1d547b…` ／ `3814825…` | 读 diff 前＝START；之后 `9c5e5e8…`（X1） | `b1d547b…` | 相等 → 读 diff（标记有） | 相等 → 读 diff（标记有） | r4：fetch 后读到 `9c5e5e8…` → 目标变了（标记无）；r5：直查 `9c5e5e8…` → 目标变了（标记无） |
| D 远端查询失败（退出码 128） | `acfca39…` ／ `333c67a…` | 查询失败（退出码 128） | `acfca39…`（＝START） | fetch 退出码 128 → 失败关闭（标记无） | 直查退出码 128 → 情形③ → 失败关闭（标记无） | （对照）恢复地址后远端仍＝START：停止只因为查询失败 |
| E 远端分支被删除、本地跟踪引用仍在（读 diff 前） | `ac950d5…` ／ `2a2a944…` | 分支不存在（`ls-remote --heads` 只剩 main） | `ac950d5…`（＝START，过旧） | **fetch 退出码 0、引用仍在 → 相等 → 读 diff（标记有）＝假通过** | **直查退出码 2 → 情形① → 失败关闭，不读 diff（标记无）** | ——已在读 diff 前停止 |
| F 受限 fetch refspec、远端已前进 | `737c974…` ／ `40a77cc…` | `d8989a7…`（X1，≠START） | `737c974…`（＝START，过旧） | **fetch 退出码 0、没有更新目标引用 → 相等 → 读 diff（标记有）＝假通过** | **直查读到 X1 ≠ START → 不读 diff（标记无）** | ——已在读 diff 前停止 |
| G 审查期间远端分支被删除（结束核对发现） | `cf59948…` ／ `0c59250…` | 读 diff 前＝START；之后分支不存在 | `cf59948…` | 相等 → 读 diff（标记有） | 相等 → 读 diff（标记有） | **r4：再次 fetch 退出码 0、引用仍在 → ＝START → 记「一致」（标记有）＝假通过**；**r5：直查退出码 2 → 情形① → 「结束核对：远端查询失败」，失败关闭（标记无）** |
| H 桩模拟异常输出 | `c577bec…` ／ `4cd166b…` | （桩）退出码 0：无输出／两行／首列 `not-a-full-sha` | `c577bec…`（＝START） | 不适用（r4 写法不使用 ls-remote） | passthru（垫片转交真实 git）→ 相等 → 读 diff（标记有）；empty → 情形②；two → 情形②；bad → 情形④——三种都不读 diff（标记无） | —— |

完整提交号（取自 `run-log-r5.txt`）：

- A：START_SHA `dc4b2dd954ad7765f673e1d1c18ca9fffe42819c`；START_BASE_SHA `e67f61ccaa5c99f7c47515eb7ef6bd70bbb0f627`
- B：START_SHA `9cddcba538f85c99b41672d48ef1c110191fbb70`；START_BASE_SHA `568f4c174a26f4408e9fdc721aa1fd93049bdf1e`；X1 `30bcc3e12cfd85e7a5962a02fb18a33664ef424f`
- C：START_SHA `b1d547b48451a72748f0e18c2c3b1895ad36cbbe`；START_BASE_SHA `3814825fb8f52594c9ca43508828b03e28020099`；END_SHA `9c5e5e8ce545beef04fadec7bd52a446fdf70389`
- D：START_SHA `acfca39f1acebaf2ac5ce6c82944b64efea63679`；START_BASE_SHA `333c67a9b6baf22839116c83d94617ca49cef55e`
- E：START_SHA `ac950d593b45ac7d4e2f6a037b61656649742399`；START_BASE_SHA `2a2a944bed451bc98acc6d4126b75169f225d2f3`
- F：START_SHA `737c974b29053d52b0728f854ce9333213b4a3dd`；START_BASE_SHA `40a77ccb92489ebace05ffa8d27a7512d3bfe373`；X1 `d8989a73e74766581a3eac7bde540858d9ae9610`
- G：START_SHA `cf599480bef8ba090c1a7cc2d31a232dbd2923d2`；START_BASE_SHA `0c592504e5a0a60e9c729add2f3f5f042fca7f60`
- H：START_SHA `c577becd9aee8a8813fbb87181e576de44a2ce80`；START_BASE_SHA `4cd166be1328aed3dce5f644054fd14e789ef804`

## 说明

- **场景 E 是第五轮复审点名要求的证明**：远端分支 `feat/x` 被删除后，审查仓的 `refs/remotes/origin/feat/x` 还在（`git for-each-ref` 可见）。r4 写法执行 `git fetch origin`——退出码 0、输出里没有任何与 `feat/x` 相关的行、跟踪引用原样保留——随后 `git rev-parse origin/feat/x` 读到 START_SHA，判「相等」并读了 diff（old 标记有），而远端上这个分支已经不存在。r5 写法 `git ls-remote --exit-code origin refs/heads/feat/x` 退出码 2、无输出 → 情形① → 失败关闭，不读 diff（new 标记无）。停止后本地跟踪引用的值仍等于 START_SHA（日志有对照行）——退回本地引用会得到「相等」，规则禁止这样做。
- **场景 F 是受限 fetch refspec 的证明**：审查仓是单分支克隆（`remote.origin.fetch`＝`+refs/heads/main:refs/remotes/origin/main`），`origin/feat/x` 由一次带显式目标的 fetch 建立。远端前进到 X1 后，r4 写法的 `git fetch origin` 退出码 0 但不会碰 `origin/feat/x`，`rev-parse` 读到 START_SHA → 判「相等」并读了 diff（假通过）。r5 写法直查读到 X1 ≠ START → 不读 diff。远端新尖 X1 的提交对象此时在审查仓本地根本不存在（`git cat-file` 退出码 128）。
- **场景 G 说明结束核对同样受影响**：diff 读完之后远端分支被删除。r4 写法「再次 fetch 后重跑 rev-parse」读到过旧引用 → 记「一致」（假通过）；r5 写法用同一条直查命令，退出码 2 → 「结束核对：远端查询失败」，失败关闭，不记「一致」。
- **场景 E 对照一**（删除先于开工）：此时第 1 条 `git rev-parse origin/feat/x` 仍能取到过旧的值并把它记成 START_SHA；随后的读 diff 前核对同样退出码 2 → 停止。开始 SHA 取自过旧引用时，结果是「停」而不是「错审」——第 1 条取值方式因此未改（见修订报告 §2.3）。
- **为什么不保留 `git fetch origin` 作为替代写法**（E 对照二、F 对照）：E 里带 `--prune` 的 fetch 输出 `- [已删除] （无） -> origin/feat/x`，清掉旧引用后 `rev-parse` 退出码 128；F 里同样的 `git fetch --prune origin` 退出码 0，`origin/feat/x` 既没被更新也没被清理。能否清掉、能否更新，取决于 fetch refspec 是否覆盖目标分支与 prune 配置，都不是 fetch 退出码能说明的——所以 r5 不保留 fetch（含 `--prune`）作为核对手段。
- **场景 H 是桩模拟，不是 git 的真实行为**：git 自身的 ls-remote 不会在 `--exit-code` 下输出空而退出 0，也不会输出畸形的 SHA；三种异常输出由一个只拦截 `ls-remote` 的 git 垫片产生，用来验证取值规则对异常输出失败关闭。同一垫片 passthru 模式（原样转交真实 git）判相等并读了 diff，说明 H 的停止来自异常输出而不是垫片失灵。
- **场景 A～D 是 r4 四个场景在新写法下的回归对照**：r4 写法在普通克隆里对它们本来就判对；r5 写法结论与之一致（A 读 diff 且结束一致、B 停止、C 结束核对判目标变了、D 失败关闭）。diff 两端写法本轮未动（A 里两种写法读到的 diff 摘要同为 `dee812c85c683202`）。
- 失败关闭的两种写法（r4 的 fetch 形式与 r5 的直查形式）在演示里都靠按规则转写的取值函数判退出码与输出，没有机械强制，依赖执行者照规则判读。
- 本演示验证的是规则里命令的机械行为，不替代真实会话里对规则的遵循（仍待真实任务试点）。
- 演示驱动脚本保留本地（同 v1／r1／r3／r4 口径）；本日志为「`$` 命令 → 输出」实录，可照日志逐步重放。
