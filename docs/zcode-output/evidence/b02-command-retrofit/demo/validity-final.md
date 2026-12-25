# 当前有效 vs 历史失效判定表（终态 HEAD=a1173f8170160bcdc1b710d92c89896525e8582c）

判定规则（改造后 /verify 报告节）：target_commit＝当前 HEAD，或与当前 HEAD 只差纯文档提交（D-003 白名单）→ 当前有效；否则 STALE。

| 报告 | target_commit | 到 HEAD 的间隔提交 | 间隔涉及文件 | 判定 |
|---|---|---|---|---|
| page-B1.md（r1） | f3fbd59acce57a3aa1146f1546ef77243fb7259f | B,C,D,E | README.md（文档）＋app.txt×2（代码）＋NOTES.md | STALE（历史，已被 r2 替代） |
| page-B1-r2.md（r2） | 63436d5d0782ee3ac38e34ec7d0fcfe24fc92bdd | D,E | app.txt（代码）＋NOTES.md | STALE（代码变了，需第 3 轮） |
| review-B1-r1.md（r1） | 63436d5d0782ee3ac38e34ec7d0fcfe24fc92bdd | D,E | app.txt（代码）＋NOTES.md | STALE（已被 r2 替代） |
| review-B1-r2.md（r2） | e4a29c30b269f9e1c433a213a1ff033a24c2e947 | E | 仅 NOTES.md（纯文档） | **当前有效**（D-003 白名单豁免沿用，留痕＝本表＋理由「纯文档」＋批准者 demo） |

完整历史保留：四份报告＋失效判定记录全部在案，未删改任何一份。
