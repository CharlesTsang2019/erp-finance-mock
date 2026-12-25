# 开工检查记录：脏工作区停止（/verify P-01a）

| 项 | 值 |
|---|---|
| 检查命令 | git status --porcelain |
| 输出 | M task/app.txt；?? task/note.txt |
| 判定 | 输出非空＝脏工作区 → 停止验证，报告具体状态，不自行 stash/reset/checkout/clean/提交 |
| 影响 | 此时实际运行内容＝HEAD＋未提交改动，超出 target_commit 所指提交，验证证据不能严格归属该提交 |
| 处置 | 等用户处理工作区后重新开工；演示环境随后恢复现场（git checkout -- task/app.txt; rm task/note.txt）仅为本仓继续后续场景 |
