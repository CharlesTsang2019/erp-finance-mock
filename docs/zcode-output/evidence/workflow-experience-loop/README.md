# 经验沉淀环校验脚本 `fm-exp.js`：证据目录说明

> 任务：工作流经验沉淀环（建环批次）　编制日期：2026-12-31　内容全部合成，不含真实任务名、内部标识、长数字串或邮箱。
> 设计说明见 `docs/zcode-output/proposals/20261231_INFRA_WORKFLOW_EXPERIENCE_LOOP_DESIGN_SPEC_v1.md` 第 5 节。

## 1. 用途

经验账本（本地 Markdown，不入库）的只读校验工具：`lint` 查格式与一致性，`stats` 出账本统计与复盘触发状态，`hot` 打印常驻规则条目。无依赖、不写任何文件；Node 22 及以上。

本目录的 `scripts/fm-exp.js` 是入库正本；本机另有一份运行副本供本地命令调用，二者 sha256 一致（见下表与 `logs/tests.txt` 首部）。

## 2. 文件清单（sha256 列前 16 位，完整值可用 `sha256sum` 现算）

| 文件 | 说明 | sha256（前 16 位） |
|---|---|---|
| `scripts/fm-exp.js` | 校验脚本正本，765 行 | `98aad4a449a94ed4` |
| `tests/run.js` | 测试运行器：逐夹具比对退出码与问题编号集合，合法夹具另比对 `stats`／`hot` 输出；含两项只读断言与元信息守卫用例 | `e8f863bc7eedcdd3` |
| `tests/fixtures/valid-empty.md` | 合法夹具：空表 | `5570e4c3f1b7c600` |
| `tests/fixtures/valid-full.md` | 合法夹具：满形态（S1～S4、各去向、五表均有数据、上次复盘已设） | `2dbc3b82392d9ed3` |
| `tests/fixtures/inbox-sample.md` | 收件箱样例（2 行），供 `stats --inbox` 比对 | `ebb5395f1b2369e1` |
| `tests/fixtures/col-count.md` | 列数不符 → L03 | `92ff87fb53bcf92e` |
| `tests/fixtures/enum-invalid.md` | 枚举非法 → L11、L20、L22 | `a88f2fc9288a9720` |
| `tests/fixtures/evidence-empty.md` | 证据为空 → L12 | `28cd2a980290d674` |
| `tests/fixtures/resident-over-limit.md` | 常驻规则超限 → L16 | `95bb50404a4014ce` |
| `tests/fixtures/active-over-limit.md` | 活动条目超限 → L17 | `39f33ecc34b4df6d` |
| `tests/fixtures/maturity-mismatch.md` | 成熟度与验证记录不符 → L14 | `9bc0c5111882824f` |
| `tests/fixtures/dup-and-retired.md` | 编号重复、编号格式错、退役后仍在条目表、退役日期非法 → L10、L24 | `29986ec90a87e507` |
| `tests/fixtures/future-date.md` | 最近验证为未来日期 → L15 | `d8bdc997cc1a2230` |
| `tests/fixtures/dest-format.md` | 去向格式不合法 → L13 | `c7f68dfa5102eda5` |
| `tests/fixtures/memory-missing.md` | 记忆文件不存在 → L18（配合 `--memory-dir`） | `ac21d3a240dd34c1` |
| `tests/fixtures/meta-invalid.md` | 元信息三行不合法 → L01 | `0ece55d10d19125e` |
| `tests/fixtures/heading-order.md` | 二级标题顺序不符 → L02 | `aff0d113909ca509` |
| `tests/fixtures/finding-invalid.md` | 流程性发现行日期与关联条目不合法 → L20 | `7557591cd14f9093` |
| `tests/fixtures/settle-invalid.md` | 结算记录行日期与计数列不合法 → L22 | `f1e719934fa0aacc` |
| `tests/fixtures/missing-heading.md` | 缺二级标题 → 结构错误，退出 2 | `c7c13fbaad1841bf` |
| `tests/fixtures/meta-dup.md` | 元信息重复 → L01；stats／hot 退出 2 | `11684e835e20fac5` |
| `tests/fixtures/verified-format.md` | 验证记录格式非法 → L19（可与 L14 并发） | `76b768ca6ea243f0` |
| `tests/expected/valid-empty.stats.txt` | 空表夹具的 `stats` 期望输出 | `f441e9f4b1f2948f` |
| `tests/expected/valid-empty.hot.txt` | 空表夹具的 `hot` 期望输出 | `22952d6da5082a73` |
| `tests/expected/valid-full.stats.txt` | 满形态夹具的 `stats` 期望输出（含收件箱行数） | `b8cb02ca57ca2444` |
| `tests/expected/valid-full.hot.txt` | 满形态夹具的 `hot` 期望输出 | `00bc866e2fdb2a5f` |
| `logs/tests.txt` | 最近一次测试日志 | `63aa91f0322a833c` |
| `logs/first-run/stats.txt` | 首跑结算后的账本 stats 输出（B02） | `804b348bed3e7ec9` |
| `logs/first-run/lint.txt` | 首跑结算后的账本 lint 输出（B02） | `00f8027709ba9692` |
| `logs/first-run/disposition-summary.md` | 首跑处置摘要（类别与计数，B02） | `0a4495d82ce7c3b2` |
| `logs/first-run/memory-index-baseline.txt` | 记忆索引改前改后基线（B02，验收③） | `5f5af952b4fbd3ef` |

## 3. 用法（在仓库根执行；`<账本>` 是本地文件路径）

```bash
node docs/zcode-output/evidence/workflow-experience-loop/scripts/fm-exp.js lint  <账本> [--memory-dir <记忆目录>]
node docs/zcode-output/evidence/workflow-experience-loop/scripts/fm-exp.js stats <账本> [--inbox <收件箱>]
node docs/zcode-output/evidence/workflow-experience-loop/scripts/fm-exp.js hot   <账本>
node docs/zcode-output/evidence/workflow-experience-loop/tests/run.js
```

退出码：0＝通过；1＝lint 有未通过项；2＝用法错误或账本结构错误。检查项编号表与实现口径见设计稿第 5 节。

## 4. 测试结果摘要

- 环境：Node v22.23.1；2026-12-31 执行，日志 `logs/tests.txt`。
- 结果：28 项全过（19 项 lint 夹具、5 项用法错误、2 项只读断言、2 项元信息守卫）。
- 只读断言（两项均为 `run.js` 的机器断言）：①夹具与期望文件在测试前后的摘要一致；②脚本源码静态扫描无写文件调用（短正则 `CALL_RE` 捕获 fs 成员调用与 Sync 后缀调用，方法名对照写侧方法表 `WRITE_METHODS` 判定；stdout／stderr 输出不在 fs 上下文、不计；不用超长交替正则，避免正则复杂度超标）。
- 静态检查：项目 prettier 配置通过；ESLint（显式指定项目配置）0 问题；Sonar 片段自查在修正 4 类问题后脚本自身 0 条。
