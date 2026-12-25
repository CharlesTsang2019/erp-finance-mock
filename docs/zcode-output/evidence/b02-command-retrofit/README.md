# B02 证据目录：五条 ZCode 命令最小改造

- 任务：ERP 工作流阶段三 B02（2026-12-25，基线 main＝`4dbbab3`）
- 说明：被改造的五条命令位于仓库本地 `.zcode/commands/`（`.git/info/exclude` 排除，不入库）。本目录以「改造前/改造后全文的 unified diff」形式公开其改造内容；diff 由改造前快照与改造后实文件逐字节生成。
- 配套报告：`docs/zcode-output/reports/20261225_INFRA_WORKFLOW_STAGE3_B02_COMMAND_MINIMAL_RETROFIT_v1.md`

## 清单

| 路径 | 内容 |
|---|---|
| `diffs/verify.after.diff` | /verify 改造全文 diff（P-01 target_commit＋P-03 防覆盖轮次＋有效性判定） |
| `diffs/review.after.diff` | /review 改造全文 diff（P-02 报告落盘＋轮次＋白名单口径） |
| `diffs/impl.after.diff` | /impl 改造全文 diff（B01 YAML 写入护栏整节，纯新增） |
| `diffs/dispatch.after.diff` | /dispatch 改造全文 diff（证据有效性核对） |
| `diffs/survey.after.diff` | /survey diff（0 字节＝未改，判定不改，报告 §二） |
| `demo/run-log.txt` | 临时仓演示的执行日志（真实完整 SHA 与每步输出） |
| `demo/page-B1.md` | 演示：第 1 轮验证报告（绑 SHA_A，P-01 首轮命名） |
| `demo/page-B1-r2.md` | 演示：第 2 轮验证报告（绑 SHA_C，r2 命名＋替代声明，P-03） |
| `demo/review-B1-r1.md` | 演示：第 1 轮审查报告落盘（绑 SHA_C，P-02） |
| `demo/review-B1-r2.md` | 演示：第 2 轮复审报告落盘（绑 SHA_D，替代 r1） |
| `demo/stale-mark-B1-r1.md` | 演示：证据失效（STALE）判定记录（D-003 从严默认） |
| `demo/whitelist-exempt-B.md` | 演示：D-003 白名单豁免留痕样例（理由＋文件清单＋批准者） |
| `demo/validity-final.md` | 演示：终态「当前有效 vs 历史失效」判定表（含白名单豁免的有效报告） |
| `self-check.txt` | 自动检查 36 项断言输出（全部 PASS，exit=0） |
| `manifest.txt` | 本目录全部文件 SHA256 清单 |

演示环境：一次性 Git 临时仓（/tmp，位于本项目工作区之外），五个演示提交 A～E 的完整 SHA 见 run-log.txt 与报告 §六。
