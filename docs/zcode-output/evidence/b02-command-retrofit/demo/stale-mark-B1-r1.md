# 证据失效判定（记录，不改动原报告文件）

| 项 | 值 |
|---|---|
| 被判定报告 | page-B1.md（target_commit=f3fbd59acce57a3aa1146f1546ef77243fb7259f） |
| 当前 HEAD | 63436d5d0782ee3ac38e34ec7d0fcfe24fc92bdd |
| 间隔提交涉及文件 | app.txt（代码，非纯文档） |
| 判定 | STALE（历史失效） |
| 依据 | 分支尖前进且间隔含非文档提交，不满足 D-003 白名单（*.md／plans／docs） |
| 处置 | 不沿用；重新验证＝第 2 轮 page-B1-r2.md |
| 批准者 | demo（演示） |
