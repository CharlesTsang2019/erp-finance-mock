# 结束一致性检查记录：验证期间 HEAD 变化（/verify P-01a）

| 项 | 值 |
|---|---|
| 开始 SHA（target_commit） | b226cdcf9480388a80772d5ffb9bb1a15e97dcc2 |
| 结束 SHA | e9920228f0c3984e2dfe5f5e2a8b7fd50be0dc72 |
| 结束 git status --porcelain | （空，工作区无变化） |
| 判定 | 结束 SHA ≠ 开始 SHA → 本轮不得标记为针对当前 HEAD 的有效通过结果 |
| 处置 | 停止并说明差异，待用户处理后重新验证；两时点值如实写进报告「SHA 与工作区一致性」字段 |
| 依据 | /verify 收尾首条：两者均无变化才可声明本轮结论对 target_commit 有效 |
