# B02 证据目录：五条 ZCode 命令最小改造

- 任务：ERP 工作流阶段三 B02（2026-12-25，基线 main ＝`4dbbab3`）
- 说明：被改造的五条命令位于仓库本地 `.zcode/commands/`（`.git/info/exclude` 排除，不入库）。本目录以「快照间 unified diff」形式公开其改造内容；diff 由本地快照与实文件逐字节生成。
- 配套报告（同一分支，均为 DRAFT）：
  - v1：`docs/zcode-output/reports/20261225_INFRA_WORKFLOW_STAGE3_B02_COMMAND_MINIMAL_RETROFIT_v1.md`（全文保留不改）
  - v1.1：同名 `_v1.1.md`（第一轮独立复审定向修订：P-01a／P-01b／impl 机制核实）
  - r2：`docs/zcode-output/reports/20261225_INFRA_WORKFLOW_STAGE3_B02_PR20_R2_REVISION_REPORT_v1.md`（第二轮独立复审定向修订：P1-02 远端引用刷新＋ P1-03 实例补证＋ P2 口径修正）
  - r3：`docs/zcode-output/reports/20261225_INFRA_WORKFLOW_STAGE3_B02_PR20_R3_REVISION_REPORT_v1.md`（第三轮独立复审定向修订：P1-02 审查目标全程绑定开始 SHA＋ P1-03 实例证据结论降级＋ P2 核验算法口径）
  - r4：`docs/zcode-output/reports/20261226_INFRA_WORKFLOW_STAGE3_B02_PR20_R4_REVISION_REPORT_v1.md`（第四轮独立复审定向修订：P1-02 剩余问题——读 diff 前刷新远端引用、查询失败失败关闭、diff 两端固定提交）
  - r5：`docs/zcode-output/reports/20261226_INFRA_WORKFLOW_STAGE3_B02_PR20_R5_REVISION_REPORT_v1.md`（第五轮独立复审定向修订：P1-02 最后边界问题——远端分支目标改为 `git ls-remote --exit-code` 直查远端，fetch＋本地跟踪引用不再作核对证据；**其 §2.8 关于「分支名含通配字符」的场景说明已由 r6 更正**——Git 合法分支名不含 `*`、`?`、`[`，真正的边界情形是 ls-remote 的尾部匹配，见 r6 修订报告 §2.7；原件按历史版保留不改）
  - r6：`docs/zcode-output/reports/20261226_INFRA_WORKFLOW_STAGE3_B02_PR20_R6_REVISION_REPORT_v1.md`（第六轮独立复审定向修订：P1-02 远端 ref 精确匹配问题——ls-remote 直查增加第二列严格匹配，返回的 ref 名须整串等于 `refs/heads/<分支>`，不匹配＝远端查询失败、失败关闭）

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
| `diffs/r3/review.r3.diff` | 第三轮定向修订增量 diff（r2→r3：/review 审查目标全程绑定开始 SHA，P1-02） |
| `diffs/r3/{verify,impl,dispatch,survey}.r3.diff` | 0 字节＝ r3 未改证明（self-check cmp 断言背书） |
| `diffs/r4/review.r4.diff` | 第四轮定向修订增量 diff（r3→r4：/review 读 diff 前先刷新远端引用再比对、查询失败失败关闭、diff 两端固定提交，P1-02） |
| `diffs/r4/{verify,impl,dispatch,survey}.r4.diff` | 0 字节＝ r4 未改证明（self-check cmp 断言背书） |
| `diffs/r5/review.r5.diff` | 第五轮定向修订增量 diff（r4→r5：/review 远端分支目标的读 diff 前核对与结束核对改为 `git ls-remote --exit-code origin refs/heads/<分支>` 直查远端、四种失败情形全部失败关闭、fetch 不再作核对手段，P1-02 最后边界问题） |
| `diffs/r5/{verify,impl,dispatch,survey}.r5.diff` | 0 字节＝ r5 未改证明（self-check cmp 断言背书） |
| `diffs/r6/review.r6.diff` | 第六轮定向修订增量 diff（r5→r6：/review 远端直查的取值条件由三条增为四条——第二列（ref 名）严格等于 `refs/heads/<分支>`，读 diff 前核对与结束核对用完全相同的四条；第二列不匹配＝情形⑤，失败关闭；改动面第 2／4 条共 2 行，P1-02 远端 ref 精确匹配问题） |
| `diffs/r6/{verify,impl,dispatch,survey}.r6.diff` | 0 字节＝ r6 未改证明（self-check cmp 断言背书） |
| `demo/run-log.txt` | 临时仓演示的执行日志（真实完整 SHA 与每步输出） |
| `demo/page-B1*.md` 等 7 份 | v1 期演示判定记录（P-01/P-02/P-03/D-003） |
| `demo2/run-log-r1.txt` | r1 期临时仓演示执行日志（真实完整 SHA） |
| `demo2/v-*.md` 4 份 | r1 演示判定记录：/verify 干净／脏区／HEAD 变化／忽略文件边界 |
| `demo2/r-*.md` 3 份 | r1 演示判定记录：/review 目标不变／目标变化／已合并范围口径 |
| `demo3/run-log-r3.txt` | r3 临时仓演示执行日志（「`$` 命令 → 输出」实录：/review 审查目标绑定开始 SHA） |
| `demo3/r-4-target-binding.md` | r3 演示判定记录：本地分支落后／领先、开工后远端前进三场景＋对照（其场景 C 的结论已被 r4 修订报告 §2.8 取代：该演示在核对前先做了 fetch） |
| `demo4/run-log-r4.txt` | r4 临时仓演示执行日志（「`$` 命令 → 输出」实录，stderr 已并入：/review 读 diff 前刷新远端引用＋diff 两端固定提交，四场景） |
| `demo4/r-5-remote-refresh.md` | r4 演示判定记录：远端未变化／远端已变化但本地跟踪引用过旧／审查期间远端变化／远端查询失败（其「fetch＋本地跟踪引用」的核对方式已被 r5 取代：在远端分支删除与受限 fetch refspec 下会假通过，见 r5 修订报告 §2.9；场景 A～D 的结论在普通克隆里仍成立） |
| `demo5/run-log-r5.txt` | r5 临时仓演示执行日志（「`$` 命令 → 输出」实录，stderr 已并入：/review 远端分支目标直查远端，八场景——含远端分支被删除而本地跟踪引用仍在、受限 fetch refspec、审查期间分支被删除的结束核对、桩模拟异常输出） |
| `demo5/r-6-remote-direct-query.md` | r5 演示判定记录：远端未变化／远端已前进（普通克隆）／审查期间远端前进／远端查询失败／远端分支被删除（读 diff 前）／受限 fetch refspec／审查期间远端分支被删除（结束核对）／桩模拟异常输出（其「三条取值条件」已被 r6 取代：目标分支不存在而远端另有一个尾部匹配的 ref 时会错取 SHA，见 r6 修订报告 §2.9；八个场景在远端没有尾部匹配 ref 时结论仍成立，r6 已原样重跑、回归一致） |
| `demo6/run-log-r6.txt` | r6 临时仓演示执行日志（「`$` 命令 → 输出」实录，stderr 已并入：/review 远端直查增加第二列严格匹配，十三场景——A～H 为 r5 八场景的回归对照，I～K 为目标分支不存在（或已被删除）而远端另有尾部匹配的 ref，L 为目标分支与尾部 ref 并存，M 为 ls-remote 尾部匹配规则与分支名合法性的对照） |
| `demo6/r-7-remote-ref-exact-match.md` | r6 演示判定记录：回归对照 A～H／读 diff 前错取 SHA（指向别的提交、恰好等于开始 SHA 两种）／结束核对假通过／目标与尾部 ref 并存／尾部匹配规则与分支名合法性对照 |
| `self-check.txt` | v1 自动检查输出（41 个 PASS 断言行，exit=0；v1 报告「36 项」系口径偏差，v1.1 §五已勘误） |
| `self-check-r1.txt` | r1 自动检查输出（62 项＝ v1 41 重跑＋ r1 新增 21，全 PASS） |
| `self-check-r2.txt` | r2 自动检查输出（73 项＝ v1 41 ＋ r1 21 重跑＋ r2 新增 11，全 PASS） |
| `self-check-r3.txt` | r3 自动检查输出（95 项＝ v1 41 ＋ r1 21 ＋ r2 11 重跑＋ r3 新增 22，全 PASS） |
| `self-check-r4.txt` | r4 自动检查输出（122 项＝ v1 41 ＋ r1 21 ＋ r2 11 ＋ r3 22 中仍有效的 18 重跑＋ r4 新增 31，全 PASS；r3 段 4 项被 r4 取代，对照见 r4 修订报告 §2.5） |
| `self-check-r4-reverse.txt` | 反向验证：同一套断言指向 r3 态快照，r4 段 26 项 FAIL、exit=1（断言能抓到旧写法，不是恒真） |
| `self-check-r5.txt` | r5 自动检查输出（157 项＝ v1 41 ＋ r1 21 ＋ r2 9 ＋ r3 18 ＋ r4 22 重跑＋r5 新增 46，全 PASS；r2 段 2 项、r4 段 9 项被 r5 取代，对照见 r5 修订报告 §2.6） |
| `self-check-r5-reverse.txt` | 反向验证：同一套断言指向 r4 态快照，r5 段 38 项 FAIL、exit=1（4 项对 r4 态同样成立，属「未改」与「合法用法」类断言） |
| `self-check-r6.txt` | r6 自动检查输出（179 项＝ v1 41 ＋ r1 21 ＋ r2 9 ＋ r3 18 ＋ r4 22 ＋ r5 42 重跑＋r6 新增 26，全 PASS；r5 段 4 项被 r6 取代，对照见 r6 修订报告 §2.5） |
| `self-check-r6-reverse.txt` | 反向验证：同一套断言指向 r5 态快照，r6 段 15 项 FAIL、exit=1（7 项对 r5 态同样成立，属「未改」「命令未改」与「合法用法」类断言） |
| `manifest.txt`／`manifest-r1.txt`／`manifest-r2.txt` | 证据目录 SHA-256 内容摘要清单（v1／r1／r2 时点；算法与时点见「核验算法口径」节） |
| `publish-sha256-compare.txt`／`-r1.txt` | 发布一致性核验（**Git blob 对象 ID 比对，非 SHA-256**；本地 blob ↔ 远端分支指定提交 blob；**核验绑定各文件头注的提交，不外推到其后提交**；文件名系沿用 v1 的历史命名，见「核验算法口径」节） |
| `impl-sha-evidence-r2.md` | R2-02 补证：/impl 最终交付 SHA 机制的真实任务实例证据链（D3 批 PR #17）。**其结论等级以 `impl-sha-evidence-r3.md` 为准** |
| `publish-sha256-compare-r2.txt` | r2 发布一致性核验（Git blob 对象 ID 比对，44/44 一致；绑定提交 `94aaaf3`，见文件头注与「核验算法口径」节） |
| `impl-sha-evidence-r3.md` | 第三轮复审 P1-03：实例证据结论等级修订——三类证据分开（公开报告记载的历史执行记录／Git 对象库提交关系／本轮独立执行），结论降为「可追溯，未达原始证据完整、可独立复验」 |
| `publish-blob-id-compare-r3.txt` | r3 发布一致性核验（Git blob 对象 ID 比对，55/55 一致；绑定 r3 内容提交 `e8bb623`＝C2，算法与两侧取值见文件头注） |
| `publish-blob-id-compare-r4.txt` | r4 发布一致性核验（Git blob 对象 ID 比对，66/66 一致；绑定 r4 内容提交 `b244841`，完整 SHA 与两侧取值见文件头注） |
| `publish-blob-id-compare-r5.txt` | r5 发布一致性核验（Git blob 对象 ID 比对，77/77 一致；绑定 r5 内容提交 `a96c7dd`，完整 SHA 与两侧取值见文件头注） |
| `publish-blob-id-compare-r6.txt` | r6 发布一致性核验（Git blob 对象 ID 比对，88/88 一致；绑定 r6 内容提交 `95c28e4`，完整 SHA 与两侧取值见文件头注） |

## 演示可复现性口径（R2-05 修正）

演示环境＝一次性 Git 临时仓（/tmp，项目工作区之外）。**已随 PR 发布的是演示执行日志与判定记录（`demo/`、`demo2/`、`demo3/`、`demo4/`、`demo5/`、`demo6/`）；演示驱动脚本保留在本地 `plans/` 目录，未随本 PR 发布——`demo/`、`demo2/` 第三方目前不能仅从 PR 独立重放。**`demo3/run-log-r3.txt` 是「`$` 命令 → 输出」逐步实录，可照日志重放。`demo4/run-log-r4.txt` 同为逐步实录（stderr 已并入；提交时间戳为固定占位值，同机连续两次运行逐字节一致），可照日志重放。`demo5/run-log-r5.txt` 同为逐步实录（stderr 已并入；提交时间戳为固定占位值，同机连续两次运行逐字节一致），可照日志重放；其中场景 H 的三种异常输出由只拦截 `ls-remote` 的 git 垫片产生，属桩模拟，不是 git 的真实行为。`demo6/run-log-r6.txt` 同为逐步实录（stderr 已并入；提交时间戳为固定占位值，同机连续三次运行逐字节一致），可照日志重放；其中 A～H 八个场景的提交号与 `demo5/run-log-r5.txt` 相同，场景 H 的三种异常输出同样来自只拦截 `ls-remote` 的 git 垫片（桩模拟），其余场景（含尾部匹配的 ref）都是 git 的真实行为。报告表述以本节为准。

## 一致性核验时点口径（R2-03 修正）

各 `publish-sha256-compare*.txt` 的核验对象与范围以**该文件头注绑定的提交号与文件清单**为准，只证明该时点所列文件本地与远端一致；其后新增的提交（核验文件本身、发布登记回填等）不在此核验范围内，以其提交记录逐笔可查。r2 核验绑定 r2 内容提交尖 `94aaaf3`（完整 SHA 见文件头注），本行与本节所在提交即为其后提交之一。r3 核验（`publish-blob-id-compare-r3.txt`）同理绑定 r3 内容提交 `e8bb623`（完整 SHA 见文件头注），其后提交不在其覆盖内。r4 核验（`publish-blob-id-compare-r4.txt`）同理绑定 r4 内容提交 `b244841`（完整 SHA 见文件头注），其后提交不在其覆盖内。r5 核验（`publish-blob-id-compare-r5.txt`）同理绑定 r5 内容提交（完整 SHA 见文件头注），其后提交不在其覆盖内。r6 核验（`publish-blob-id-compare-r6.txt`）同理绑定 r6 内容提交（完整 SHA 见文件头注），其后提交不在其覆盖内。

## 核验算法口径（第三轮复审 P2 修正）

本目录有两类名字相近、算法不同的核验材料，不能互相替代，也不能互相外推：

| 材料 | 实际算法 | 对象 | 绑定时点 |
| --- | --- | --- | --- |
| `manifest*.txt` | **SHA-256**：`sha256sum` 对文件内容求摘要 | 本地文件内容 | 各清单生成时点 |
| `publish-sha256-compare*.txt`（v1／r1／r2） | **Git blob 对象 ID 比对，不是 SHA-256**。本仓对象格式为 SHA-1，blob ID＝对「`blob <字节数>\0`＋文件内容」求 SHA-1；两侧 ID 相等⇔内容逐字节相等 | 本地 blob ↔ `origin/feat/b02-command-minimal-retrofit@<头注提交>` 的 blob | 各文件头注的提交 |
| `publish-blob-id-compare-r3.txt`（r3 起） | 同上；文件名按实际算法命名 | 同上 | 头注提交 |
| `publish-blob-id-compare-r4.txt` | 同上 | 同上 | 头注提交（r4 内容提交） |
| `publish-blob-id-compare-r5.txt` | 同上 | 同上 | 头注提交（r5 内容提交） |
| `publish-blob-id-compare-r6.txt` | 同上 | 同上 | 头注提交（r6 内容提交） |

- **命名更正**：v1／r1／r2 三份 compare 文件的文件名带 `sha256`，与其实际输出（`blob=<40 位十六进制>`）不符，属沿用 v1 的历史命名。原件不改名，**算法以各文件头注与本节为准**；r3 起新记录按实际算法命名。
- **两种摘要并存的事实**（r3 实测，同一文件 `demo2/r-1-stable.md`）：Git blob 对象 ID＝`0c06b2bbc826bcf1c9a8df495655b152ece07cec`（与 `git hash-object` 及 `sha1('blob <字节数>\0'＋内容)` 一致，compare 文件记的是它）；`sha256sum`＝`33dce280e6201095be0195d85ca2a3b3a27e8a4a14f70de9cb2ca87578232302`（`manifest-r2.txt` 首条记的是它）。
- **「44/44」的准确含义**：`publish-sha256-compare-r2.txt` 的 44/44 一致＝在 **C1＝`94aaaf3e4cc55f92075a7aab9df5de61087019e0`** 这一个提交时点，清单内 44 个文件的 Git blob 对象 ID 本地与远端一致（r3 复核：44 条记录值与 `git rev-parse 94aaaf3:<路径>` 逐一相等）。它**不是对最新 HEAD 的全量核验，也不是 SHA-256 核验**。r3 实测：C1 之后的提交 `dac948b` 改动了这 44 个文件中的 2 个（本 README、第二轮修订报告），到 `dac948b` 时点 blob 仍与 C1 相同的是 42 个；其后各提交同样不在其覆盖内。
- **`manifest-r2.txt` 的时点早于 C1**：该清单 36 条，对已提交内容重算 `sha256sum` 有 34 条一致、2 条不同（`impl-sha-evidence-r2.md`、本 README）——前者在该清单生成之后、内容提交 `94aaaf3` 之前又有改动，后者是 `94aaaf3` 之后被改。清单只对其生成时点负责。
