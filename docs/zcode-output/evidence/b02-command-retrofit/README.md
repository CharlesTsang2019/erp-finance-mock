# B02 证据目录：五条 ZCode 命令最小改造

- 任务：ERP 工作流阶段三 B02（2026-12-25，基线 main ＝`4dbbab3`）
- 说明：被改造的五条命令位于仓库本地 `.zcode/commands/`（`.git/info/exclude` 排除，不入库）。本目录以「快照间 unified diff」形式公开其改造内容；diff 由本地快照与实文件逐字节生成。
- 配套报告（同一分支，均为 DRAFT）：
  - v1：`docs/zcode-output/reports/20261225_INFRA_WORKFLOW_STAGE3_B02_COMMAND_MINIMAL_RETROFIT_v1.md`（全文保留不改）
  - v1.1：同名 `_v1.1.md`（第一轮独立复审定向修订：P-01a／P-01b／impl 机制核实）
  - r2：`docs/zcode-output/reports/20261225_INFRA_WORKFLOW_STAGE3_B02_PR20_R2_REVISION_REPORT_v1.md`（第二轮独立复审定向修订：P1-02 远端引用刷新＋ P1-03 实例补证＋ P2 口径修正）

## 清单

| 路径 | 内容 |
| --- | --- |
| `diffs/verify.after.diff` | /verify 改造全文 diff（before→v1：P-01 target_commit ＋ P-03 防覆盖轮次＋有效性判定） |
| `diffs/review.after.diff` | /review 改造全文 diff（before→v1：P-02 报告落盘＋轮次＋白名单口径） |
| `diffs/impl.after.diff` | /impl 改造全文 diff（before→v1：B01 YAML 写入护栏整节，纯新增） |
| `diffs/dispatch.after.diff` | /dispatch 改造全文 diff（before→v1：证据有效性核对） |
| `diffs/survey.after.diff` | /survey diff（before→v1，0 字节＝未改） |
| `diffs/r1/verify.r1.diff` | 第一轮定向修订增量 diff（v1→r1：P-01a 工作区/HEAD 一致性） |
| `diffs/r1/review.r1.diff` | 同上（v1→r1：P-01b 开始/结束 SHA 核对＋已合并范围两口径） |
| `diffs/r1/{impl,dispatch,survey}.r1.diff` | 0 字节＝ r1 未改证明（self-check cmp 断言背书） |
| `diffs/r2/review.r2.diff` | 第二轮定向修订增量 diff（r1→r2：P-01b 远端引用刷新，R2-01） |
| `diffs/r2/{verify,impl,dispatch,survey}.r2.diff` | 0 字节＝ r2 未改证明（self-check cmp 断言背书） |
| `demo/run-log.txt` | 临时仓演示的执行日志（真实完整 SHA 与每步输出） |
| `demo/page-B1*.md` 等 7 份 | v1 期演示判定记录（P-01/P-02/P-03/D-003） |
| `demo2/run-log-r1.txt` | r1 期临时仓演示执行日志（真实完整 SHA） |
| `demo2/v-*.md` 4 份 | r1 演示判定记录：/verify 干净／脏区／HEAD 变化／忽略文件边界 |
| `demo2/r-*.md` 3 份 | r1 演示判定记录：/review 目标不变／目标变化／已合并范围口径 |
| `self-check.txt` | v1 自动检查输出（41 个 PASS 断言行，exit=0；v1 报告「36 项」系口径偏差，v1.1 §五已勘误） |
| `self-check-r1.txt` | r1 自动检查输出（62 项＝ v1 41 重跑＋ r1 新增 21，全 PASS） |
| `self-check-r2.txt` | r2 自动检查输出（73 项＝ v1 41 ＋ r1 21 重跑＋ r2 新增 11，全 PASS） |
| `manifest.txt`／`manifest-r1.txt` | 证据目录 SHA256 清单（v1／r1 时点） |
| `publish-sha256-compare.txt`／`-r1.txt` | 发布一致性核验（本地 blob ↔ 远端分支指定提交 blob；**核验绑定各自行注明的提交，不外推到其后提交**） |
| `impl-sha-evidence-r2.md` | R2-02 补证：/impl 最终交付 SHA 机制的真实任务实例证据链（D3 批 PR #17） |
| `publish-sha256-compare-r2.txt` | r2 发布一致性核验（44/44 一致，绑定 r2 内容提交尖 `94aaaf3`，见文件头注） |

## 演示可复现性口径（R2-05 修正）

演示环境＝一次性 Git 临时仓（/tmp，项目工作区之外）。**已随 PR 发布的是演示执行日志与判定记录（`demo/`、`demo2/`）；演示驱动脚本保留在本地 `plans/` 目录，未随本 PR 发布——第三方目前不能仅从 PR 独立重放演示。**报告表述以本节为准。

## 一致性核验时点口径（R2-03 修正）

各 `publish-sha256-compare*.txt` 的核验对象与范围以**该文件头注绑定的提交号与文件清单**为准，只证明该时点所列文件本地与远端一致；其后新增的提交（核验文件本身、发布登记回填等）不在此核验范围内，以其提交记录逐笔可查。r2 核验绑定 r2 内容提交尖 `94aaaf3`（完整 SHA 见文件头注），本行与本节所在提交即为其后提交之一。
