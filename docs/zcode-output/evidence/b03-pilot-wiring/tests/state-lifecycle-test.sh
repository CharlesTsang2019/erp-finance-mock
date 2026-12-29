#!/usr/bin/env bash
# state.yaml 生命周期测试（工作流试点接入的机制测试）
# 合成任务＋临时 git 仓库：按 /impl 的写入点走完 定稿→开工→收尾→证据时效→返工→补记→合并→次批→关闭，
# 每次写入后跑 diff-check（变更路径与意图一一对应＋history 只追加＋注释保留）与 lint；
# 末尾是反向用例（篡改历史、计划外路径、枚举写错、注释丢失、提交号不存在等，期望全部被拦下）。
# 用法：bash state-lifecycle-test.sh [fm-state.js 路径] [仓库根（只借解析器；对账用的是脚本自建的临时 git 仓库）]
# 两个参数都可省：fm-state.js 路径默认取 state-yaml-init 证据目录的正本（自本目录上两级，即 docs/zcode-output/evidence/state-yaml-init/scripts/fm-state.js），仓库根取当前目录所在的仓库。
set -u
F=${1:-$(cd "$(dirname "$0")/../../state-yaml-init/scripts" && pwd)/fm-state.js}
REPO=${2:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}
T=$(mktemp -d /tmp/b03-state-XXXXXX)
S=$T/state.yaml
PASS=0; FAIL=0
# 反复用作定点编辑锚点的串提成常量（内容＝state.yaml 里的原样文本）
SEC_B01='  B01:'; SEC_B02='  B02:'
ST_READY='status: "READY"'; ST_IN_PROGRESS='status: "IN_PROGRESS"'; ST_CLOSED='status: "CLOSED"'
# 时间戳相对当前时钟（起点＝3 小时前，每 10 分钟一档），测试结果与何时运行无关
NOW=$(date +%s); ts() { local n=$1; date -d "@$((NOW - 10800 + n * 60))" '+%Y-%m-%dT%H:%M:%S%:z'; }
ok() { PASS=$((PASS + 1)); echo "PASS $1"; }
ng() { FAIL=$((FAIL + 1)); echo "FAIL $1 :: $2"; }
# check <标签> <期望退出码> <命令…>：比对退出码，输出留 $T/out.txt
check() {
  local label=$1 want=$2; shift 2
  "$@" >"$T/out.txt" 2>&1; local got=$?
  if [[ "$got" = "$want" ]]; then ok "$label"; else ng "$label" "exit=$got want=$want :: $(tail -3 "$T/out.txt" | tr '\n' ' ')"; fi
}
# has <标签> <关键字>：上一次 check 的输出须含关键字
has() { local label=$1 needle=$2; if grep -q -- "$needle" "$T/out.txt"; then ok "$label"; else ng "$label" "输出不含 $needle :: $(tail -3 "$T/out.txt" | tr '\n' ' ')"; fi; }
# 定点编辑器：模拟 Edit 工具——锚点必须唯一，否则退出 3（fail-fast，不绕过）
cat >"$T/pe.py" <<'PY'
import sys, re
mode, p = sys.argv[1], sys.argv[2]
s = open(p, encoding='utf-8').read()
if mode == 'sec':  # pe.py sec <file> <节头> <old> <new>：只在节内找锚点
    sec, old, new = sys.argv[3:6]
    m = [x.start() for x in re.finditer(r'(?m)^' + re.escape(sec) + r'\s*$', s)]
    if len(m) != 1: print(f'SECTION({len(m)}) {sec}'); sys.exit(3)
    indent = len(sec) - len(sec.lstrip(' '))
    nxt = re.compile(r'(?m)^ {0,' + str(indent) + r'}\S').search(s, m[0] + len(sec))
    end = nxt.start() if nxt else len(s)
    body = s[m[0]:end]; n = body.count(old)
    if n != 1: print(f'ANCHOR_NOT_UNIQUE({n}) in {sec}: {old!r}'); sys.exit(3)
    s = s[:m[0]] + body.replace(old, new) + s[end:]
else:  # pe.py all <file> <old> <new>
    old, new = sys.argv[3:5]; n = s.count(old)
    if n != 1: print(f'ANCHOR_NOT_UNIQUE({n}): {old!r}'); sys.exit(3)
    s = s.replace(old, new)
open(p, 'w', encoding='utf-8').write(s)
PY
pe() { python3 -I "$T/pe.py" "$@" || ng "定点编辑 $*" "exit=$?"; }
# hist <时间> <action> <说明> <证据…>：history 只在末尾追加一条
hist() {
  local at=$1 action=$2 desc=$3
  { echo "  - timestamp: \"$at\""; echo "    actor: \"zcode-command\""; echo "    action: \"$action\""; echo "    description: \"$desc\""
    echo "    evidence:"; shift 3; for e in "$@"; do echo "      - \"$e\""; done; } >>"$S"
}
STEP=; EXP=
step() { local name=$1; STEP=$name; cp "$S" "$S.bak"; EXP=; }
exp() { local path=$1; EXP="$EXP${EXP:+,}$path"; }
wrote() {  # 一次写入完成：diff-check ＋ lint
  check "$STEP · diff-check" 0 node "$F" diff-check "$S.bak" "$S" --expect "$EXP" --repo "$REPO"
  check "$STEP · lint" 0 node "$F" lint "$S" --repo "$REPO"
}
batch() {  # <批号> <名称> <状态> <依赖>
  local id=$1 title=$2 status=$3 deps=$4
  echo "  ${id}:"
  cat <<EOF
    name: "$title"
    status: "$status" # PENDING | READY | IMPLEMENTING | IMPLEMENTED | VERIFYING | REVIEWING | REWORK | BLOCKED | READY_TO_MERGE | MERGED | CLOSED | CANCELLED
    dependencies: $deps
    git:
      baseline_commit: null
      implementation_head: null
      validated_commit: null
      reviewed_commit: null
      merge_commit: null
    reports:
      implementation: []
      verification: []
      review: []
    quality_gates:
      implementation: "PENDING" # NOT_REQUIRED | PENDING | RUNNING | PASSED | FAILED | BLOCKED | STALE
      verification: "PENDING"
      review: "PENDING"
      merge_approval: "PENDING" # PENDING | APPROVED | REJECTED | NOT_REQUIRED
      post_merge: "PENDING"
    blockers: []
    outstanding_issues: []
EOF
}

echo "== 环境：临时目录 $T；工具 fm-state.js（默认取 state-yaml-init 证据目录的正本；可用参数指定）"
# ---------- 临时 git 仓库 ----------
G=$T/repo; git init -q -b main "$G"; git -C "$G" config user.name tester; git -C "$G" config user.email t@localhost
echo base >"$G/a.txt"; git -C "$G" add a.txt; git -C "$G" commit -q -m base; A0=$(git -C "$G" rev-parse HEAD)
git -C "$G" switch -q -c feat/x
echo v1 >"$G/src.js"; git -C "$G" add src.js; git -C "$G" commit -q -m "feat: 首批代码"; A1=$(git -C "$G" rev-parse HEAD)
echo doc >"$G/README.md"; git -C "$G" add README.md; git -C "$G" commit -q -m "docs: 纯文档提交"; A2=$(git -C "$G" rev-parse HEAD)
echo v2 >"$G/src.js"; git -C "$G" commit -q -am "feat: 又一处代码"; A3=$(git -C "$G" rev-parse HEAD)
echo v3 >"$G/src.js"; git -C "$G" commit -q -am "fix: 返工修复"; A4=$(git -C "$G" rev-parse HEAD)
git -C "$G" switch -q main; git -C "$G" merge -q --no-ff feat/x -m "merge: 首批"; M=$(git -C "$G" rev-parse HEAD)
git -C "$G" update-ref refs/remotes/origin/main "$M"
git -C "$G" switch -q -c feat/y; echo v4 >"$G/src.js"; git -C "$G" commit -q -am "feat: 次批代码"; A5=$(git -C "$G" rev-parse HEAD)
git -C "$G" switch -q main; git -C "$G" merge -q --no-ff feat/y -m "merge: 次批"; M2=$(git -C "$G" rev-parse HEAD)
git -C "$G" update-ref refs/remotes/origin/main "$M2"
git -C "$G" switch -q -c feat/z "$A4"; echo z >"$G/z.js"; git -C "$G" add z.js; git -C "$G" commit -q -m "chore: 未合并提交"; Z=$(git -C "$G" rev-parse HEAD); git -C "$G" switch -q main
echo "提交：A0=$A0 A1=$A1 A2=$A2 A3=$A3 A4=$A4 M=$M A5=$A5 M2=$M2 Z=$Z（Z 不在 origin/main 历史）"

# ---------- W0 /survey 新建（推荐确认后，待定稿） ----------
{ cat <<EOF
# 唯一权威运行状态文件
# 修改规则：单写入者；每次变更追加 history；不得凭计划推断执行结果。

schema_version: "1.0"

task:
  id: "T-001"
  name: "生命周期测试任务"
  contract_version: "1.0"
  plan_version: "1.0"
  status: "PENDING_APPROVAL" # PLANNING | PENDING_APPROVAL | READY | IN_PROGRESS | BLOCKED | READY_TO_MERGE | MERGED | CLOSED | CANCELLED
  risk_level: "R2" # R1 | R2 | R3
  source_branch: "feat/x"
  target_branch: "main"
  current_batch: "B01"
  blockers: []
  next_action: "等用户定稿"

batches:
EOF
  batch B01 首批 PENDING '[]'; batch B02 次批 PENDING '[ "B01" ]'
  cat <<EOF

history:
  - timestamp: "$(ts 0)"
    actor: "zcode-command"
    action: "INITIALIZED"
    description: "调研完成，契约与计划草案落盘，待用户定稿"
    evidence:
      - "task-contract.md"
      - "batch-plan.md"
EOF
} >"$S"
check "W0 新建 · lint" 0 node "$F" lint "$S" --repo "$REPO"
check "W0 新建 · check-git（提交号全空；--ref 传当前目标＝基点）" 0 node "$F" check-git "$S" --repo "$G" --ref "$A0" --parsers "$REPO"

# ---------- 定稿：/survey 的第二次（最后一次）写入 ----------
step "定稿"
pe sec "$S" "task:" 'status: "PENDING_APPROVAL"' "$ST_READY"; exp task.status
pe sec "$S" "task:" 'next_action: "等用户定稿"' 'next_action: "首批开工：建分支认领"'; exp task.next_action
pe sec "$S" "$SEC_B01" 'status: "PENDING"' "$ST_READY"; exp batches.B01.status
hist "$(ts 10)" APPROVED "用户定稿：批准任务契约、批次计划与状态初值" "plans/t001-test/task-contract.md#12" "plans/t001-test/t001-test-plan.md"
wrote

# ---------- W1 /impl 开工（建分支认领后） ----------
step "W1 开工"
pe sec "$S" "task:" "$ST_READY" "$ST_IN_PROGRESS"; exp task.status
pe sec "$S" "task:" 'next_action: "首批开工：建分支认领"' 'next_action: "首批实施中"'; exp task.next_action
pe sec "$S" "$SEC_B01" "$ST_READY" 'status: "IMPLEMENTING"'; exp batches.B01.status
pe sec "$S" "$SEC_B01" 'baseline_commit: null' "baseline_commit: \"$A0\""; exp batches.B01.git.baseline_commit
hist "$(ts 20)" BATCH_IMPLEMENTING "首批开工：建分支 feat/x 并认领登记" "feat/x" "$A0"
wrote
check "W1 · check-git（基点存在）" 0 node "$F" check-git "$S" --repo "$G" --ref feat/x --parsers "$REPO"

# ---------- W2 /impl 收尾（批次报告写完后） ----------
step "W2 收尾"
pe sec "$S" "$SEC_B01" 'status: "IMPLEMENTING"' 'status: "IMPLEMENTED"'; exp batches.B01.status
pe sec "$S" "$SEC_B01" 'implementation_head: null' "implementation_head: \"$A1\""; exp batches.B01.git.implementation_head
pe sec "$S" "$SEC_B01" '      implementation: []' "      implementation: [ \"t001-test-plan.md#批次报告 @$A1\" ]"; exp 'batches.B01.reports.implementation*'
pe sec "$S" "$SEC_B01" '      implementation: "PENDING"' '      implementation: "PASSED"'; exp batches.B01.quality_gates.implementation
pe sec "$S" "task:" 'next_action: "首批实施中"' 'next_action: "等 /verify 与 /review"'; exp task.next_action
hist "$(ts 40)" BATCH_IMPLEMENTED "首批实施完成，批次报告已写，闸全绿" "t001-test-plan.md#批次报告" "$A1"
wrote
check "W2 · check-git（实施提交＝分支尖）" 0 node "$F" check-git "$S" --repo "$G" --ref feat/x --parsers "$REPO"

# ---------- 证据时效（D-003）：验证报告绑定 A1，分支尖先后前进到纯文档提交、代码提交 ----------
step "补记验证通过"
pe sec "$S" "$SEC_B01" 'validated_commit: null' "validated_commit: \"$A1\""; exp batches.B01.git.validated_commit
pe sec "$S" "$SEC_B01" '      verification: "PENDING"' '      verification: "PASSED"'; exp batches.B01.quality_gates.verification
pe sec "$S" "$SEC_B01" '      verification: []' "      verification: [ \".verify/t001-test/page-1.md @$A1 通过\" ]"; exp 'batches.B01.reports.verification*'
hist "$(ts 50)" BATCH_VALIDATED "页面验证通过（报告 target_commit 记入）" ".verify/t001-test/page-1.md" "$A1"
wrote
check "证据 · 分支尖＝A1" 0 node "$F" check-git "$S" --repo "$G" --ref "$A1" --parsers "$REPO"; has "证据 · A1 时 CURRENT" "validated_commit CURRENT"
check "证据 · 分支尖＝A2（纯文档）" 0 node "$F" check-git "$S" --repo "$G" --ref "$A2" --parsers "$REPO"; has "证据 · A2 时 WHITELIST" "validated_commit WHITELIST"
check "证据 · 分支尖＝A3（代码）" 0 node "$F" check-git "$S" --repo "$G" --ref "$A3" --parsers "$REPO"; has "证据 · A3 时 STALE" "validated_commit STALE"

# ---------- 返工：审查打回 → 修复 → 复审通过；旧报告条目保留 ----------
step "审查打回"
pe sec "$S" "$SEC_B01" 'reviewed_commit: null' "reviewed_commit: \"$A3\""; exp batches.B01.git.reviewed_commit
pe sec "$S" "$SEC_B01" 'status: "IMPLEMENTED"' 'status: "REWORK"'; exp batches.B01.status
pe sec "$S" "$SEC_B01" '      review: "PENDING"' '      review: "FAILED"'; exp batches.B01.quality_gates.review
pe sec "$S" "$SEC_B01" '      verification: "PASSED"' '      verification: "STALE"'; exp batches.B01.quality_gates.verification
pe sec "$S" "$SEC_B01" '      review: []' "      review: [ \".verify/t001-test/review-1-r1.md @$A3 打回\" ]"; exp 'batches.B01.reports.review*'
pe sec "$S" "$SEC_B01" '    outstanding_issues: []' '    outstanding_issues: [ "F-001 P1 src.js:1 边界未处理" ]'; exp 'batches.B01.outstanding_issues*'
pe sec "$S" "task:" 'next_action: "等 /verify 与 /review"' 'next_action: "返工：修 F-001 后复审、复验"'; exp task.next_action
hist "$(ts 60)" BATCH_REWORK "审查打回（F-001）；分支尖已到 A3，旧验证结论按 STALE" ".verify/t001-test/review-1-r1.md" "$A3"
wrote
step "复审通过"
pe sec "$S" "$SEC_B01" "reviewed_commit: \"$A3\"" "reviewed_commit: \"$A4\""; exp batches.B01.git.reviewed_commit
pe sec "$S" "$SEC_B01" 'status: "REWORK"' 'status: "READY_TO_MERGE"'; exp batches.B01.status
pe sec "$S" "$SEC_B01" '      review: "FAILED"' '      review: "PASSED"'; exp batches.B01.quality_gates.review
pe sec "$S" "$SEC_B01" "@$A3 打回\" ]" "@$A3 打回\", \".verify/t001-test/review-1-r2.md @$A4 通过\" ]"; exp 'batches.B01.reports.review*'
pe sec "$S" "$SEC_B01" '    outstanding_issues: [ "F-001 P1 src.js:1 边界未处理" ]' '    outstanding_issues: []'; exp 'batches.B01.outstanding_issues*'
pe sec "$S" "task:" 'next_action: "返工：修 F-001 后复审、复验"' 'next_action: "复验通过后报合并"'; exp task.next_action
hist "$(ts 70)" BATCH_REVIEWED "返工修复后复审通过（第 2 轮，第 1 轮报告保留）" ".verify/t001-test/review-1-r2.md" "$A4"
wrote
if grep -q 'review-1-r1.md @'"$A3"' 打回' "$S"; then ok "返工历史保留 · 第 1 轮打回报告仍在 reports.review"; else ng "返工历史保留 · 第 1 轮打回报告仍在 reports.review" "被覆盖"; fi
if [[ "$(grep -c '^    action: "' "$S")" = 7 ]]; then ok "返工历史保留 · history 共 7 条（INITIALIZED／APPROVED／IMPLEMENTING／IMPLEMENTED／VALIDATED／REWORK／REVIEWED 全在）"; else ng "history 条数" "$(grep -c '^    action: "' "$S")"; fi
step "复验通过"
pe sec "$S" "$SEC_B01" "validated_commit: \"$A1\"" "validated_commit: \"$A4\""; exp batches.B01.git.validated_commit
pe sec "$S" "$SEC_B01" '      verification: "STALE"' '      verification: "PASSED"'; exp batches.B01.quality_gates.verification
pe sec "$S" "$SEC_B01" "@$A1 通过\" ]" "@$A1 通过\", \".verify/t001-test/page-1-r2.md @$A4 通过\" ]"; exp 'batches.B01.reports.verification*'
hist "$(ts 80)" BATCH_VALIDATED "返工后复验通过（第 2 轮，第 1 轮报告保留）" ".verify/t001-test/page-1-r2.md" "$A4"
wrote
check "复验 · 证据＝分支尖 A4" 0 node "$F" check-git "$S" --repo "$G" --ref "$A4" --parsers "$REPO"; has "复验 · A4 时 CURRENT" "validated_commit CURRENT"

# ---------- W4 合并终态登记（回读核验后） ----------
step "W4 合并"
pe sec "$S" "$SEC_B01" 'status: "READY_TO_MERGE"' 'status: "MERGED"'; exp batches.B01.status
pe sec "$S" "$SEC_B01" 'merge_commit: null' "merge_commit: \"$M\""; exp batches.B01.git.merge_commit
pe sec "$S" "$SEC_B01" '      merge_approval: "PENDING"' '      merge_approval: "APPROVED"'; exp batches.B01.quality_gates.merge_approval
pe sec "$S" "task:" 'current_batch: "B01"' 'current_batch: "B02"'; exp task.current_batch
pe sec "$S" "task:" "$ST_IN_PROGRESS" "$ST_READY"; exp task.status
pe sec "$S" "task:" 'next_action: "复验通过后报合并"' 'next_action: "次批开工"'; exp task.next_action
pe sec "$S" "$SEC_B02" 'status: "PENDING"' "$ST_READY"; exp batches.B02.status
hist "$(ts 90)" BATCH_MERGED "首批合并回读核验通过（state=MERGED，合并提交在 origin/main）" "pull request" "$M"
wrote
check "W4 · check-git（--ref 传合并提交 M；M 在 origin/main，验证证据对合并树仍 CURRENT）" 0 node "$F" check-git "$S" --repo "$G" --ref "$M" --parsers "$REPO"; has "W4 · 合并提交在 origin/main" "IN origin/main"; has "W4 · 验证证据 CURRENT" "validated_commit CURRENT"

# ---------- 次批（纯文档批）：没有报告的闸记 NOT_REQUIRED 并写适用理由 ----------
step "次批无报告闸"
pe sec "$S" "task:" "$ST_READY" "$ST_IN_PROGRESS"; exp task.status
pe sec "$S" "$SEC_B02" "$ST_READY" 'status: "IMPLEMENTING"'; exp batches.B02.status
pe sec "$S" "$SEC_B02" 'baseline_commit: null' "baseline_commit: \"$M\""; exp batches.B02.git.baseline_commit
pe sec "$S" "$SEC_B02" '      verification: "PENDING"' '      verification: "NOT_REQUIRED"'; exp batches.B02.quality_gates.verification
pe sec "$S" "task:" 'next_action: "次批开工"' 'next_action: "次批实施中"'; exp task.next_action
hist "$(ts 100)" BATCH_IMPLEMENTING "次批开工；纯文档批次无页面，页面验证闸记 NOT_REQUIRED" "task-contract.md#8" "$M"
wrote
step "次批合并与任务关闭"
pe sec "$S" "$SEC_B02" 'status: "IMPLEMENTING"' 'status: "MERGED"'; exp batches.B02.status
pe sec "$S" "$SEC_B02" 'implementation_head: null' "implementation_head: \"$A5\""; exp batches.B02.git.implementation_head
pe sec "$S" "$SEC_B02" 'merge_commit: null' "merge_commit: \"$M2\""; exp batches.B02.git.merge_commit
pe sec "$S" "$SEC_B02" '      implementation: "PENDING"' '      implementation: "PASSED"'; exp batches.B02.quality_gates.implementation
pe sec "$S" "$SEC_B02" '      review: "PENDING"' '      review: "PASSED"'; exp batches.B02.quality_gates.review
pe sec "$S" "$SEC_B02" 'reviewed_commit: null' "reviewed_commit: \"$A5\""; exp batches.B02.git.reviewed_commit
pe sec "$S" "$SEC_B02" '      merge_approval: "PENDING"' '      merge_approval: "APPROVED"'; exp batches.B02.quality_gates.merge_approval
pe sec "$S" "task:" "$ST_IN_PROGRESS" "$ST_CLOSED"; exp task.status
pe sec "$S" "task:" 'next_action: "次批实施中"' 'next_action: "任务关闭，无遗留"'; exp task.next_action
hist "$(ts 120)" TASK_CLOSED "末批合并并经收口审查，任务关闭" "$M2"
wrote
check "关闭 · check-git（--ref 传次批合并后的 origin/main＝M2；两批合并提交均在 origin/main）" 0 node "$F" check-git "$S" --repo "$G" --ref "$M2" --parsers "$REPO"

# ---------- 反向用例：每个都应被拦下 ----------
GOOD=$T/good.yaml; cp "$S" "$GOOD"
neg() {  # <标签> <期望退出码> <命令…>
  local label=$1 want=$2; shift 2
  "$@" >"$T/out.txt" 2>&1; local got=$?
  if [[ "$got" = "$want" ]]; then ok "反向 · $label"; else ng "反向 · $label" "exit=$got want=$want :: $(tail -2 "$T/out.txt" | tr '\n' ' ')"; fi
}
cp "$GOOD" "$S"
pe all "$S" 'INITIALIZED' 'INITIALIZED_X'
neg "改写旧 history 条目（diff-check 拦下）" 1 node "$F" diff-check "$GOOD" "$S" --expect "task.status" --repo "$REPO"
cp "$GOOD" "$S"; pe sec "$S" "$SEC_B02" 'status: "MERGED"' "$ST_CLOSED"
neg "计划外路径变更（diff-check 拦下）" 1 node "$F" diff-check "$GOOD" "$S" --expect "task.status" --repo "$REPO"
cp "$GOOD" "$S"; pe sec "$S" "task:" "$ST_CLOSED" 'status: "IN-PROGRESS"'
neg "任务状态枚举写错（lint 拦下）" 1 node "$F" lint "$S" --repo "$REPO"
cp "$GOOD" "$S"; pe sec "$S" "$SEC_B02" "merge_commit: \"$M2\"" "merge_commit: \"${M2:0:39}\""
neg "提交号少一位（lint 拦下）" 1 node "$F" lint "$S" --repo "$REPO"
cp "$GOOD" "$S"; python3 -I -c 'import sys;p=sys.argv[1];s=open(p,encoding="utf-8").read();s=s.replace("# 修改规则：单写入者；每次变更追加 history；不得凭计划推断执行结果。\n","",1);open(p,"w",encoding="utf-8").write(s)' "$S"
neg "整行注释被删（diff-check 拦下）" 1 node "$F" diff-check "$GOOD" "$S" --expect "task.status" --repo "$REPO"
cp "$GOOD" "$S"; pe sec "$S" "$SEC_B01" "validated_commit: \"$A4\"" "validated_commit: null"
neg "验证闸 PASSED 但 validated_commit 为空（lint 拦下）" 1 node "$F" lint "$S" --repo "$REPO"
cp "$GOOD" "$S"; pe all "$S" "timestamp: \"$(ts 80)\"" "timestamp: \"$(ts -30)\""
neg "history 时间倒序（lint 拦下）" 1 node "$F" lint "$S" --repo "$REPO"
cp "$GOOD" "$S"; pe all "$S" "timestamp: \"$(ts 120)\"" "timestamp: \"$(date -d '+5 minutes' '+%Y-%m-%dT%H:%M:%S%:z')\""
neg "history 时间戳在未来（估写，lint 拦下）" 1 node "$F" lint "$S" --repo "$REPO"
cp "$GOOD" "$S"; pe all "$S" 'next_action: "任务关闭，无遗留"' 'next_action: "任务关闭，无遗留'
neg "YAML 引号未闭合（解析失败，退出 2）" 2 node "$F" lint "$S" --repo "$REPO"
cp "$GOOD" "$S"; pe sec "$S" "$SEC_B01" "validated_commit: \"$A4\"" "validated_commit: \"0000000000000000000000000000000000000000\""
neg "提交号格式对但仓库里不存在（check-git 拦下）" 1 node "$F" check-git "$S" --repo "$G" --ref "$M2" --parsers "$REPO"
cp "$GOOD" "$S"; pe sec "$S" "task:" "$ST_CLOSED" "$ST_IN_PROGRESS"; pe sec "$S" "task:" 'current_batch: "B02"' 'current_batch: "B01"'
neg "任务 IN_PROGRESS 而当前批次已 MERGED（lint 拦下）" 1 node "$F" lint "$S" --repo "$REPO"
neg "锚点在全文出现两次（定点编辑 fail-fast，退出 3）" 3 python3 -I "$T/pe.py" all "$S" 'status: "MERGED"' "$ST_CLOSED"
python3 -I -c 'import sys;p=sys.argv[1];s=open(p,encoding="utf-8").read();i=s.rindex("  - timestamp:");open(p,"w",encoding="utf-8").write(s[:i])' "$S"
neg "history 条数减少（diff-check 拦下）" 1 node "$F" diff-check "$GOOD" "$S" --expect "task.status" --repo "$REPO"
cp "$GOOD" "$S"
neg "check-git 的 --ref 不存在" 1 node "$F" check-git "$S" --repo "$G" --ref refs/heads/no-such-branch --parsers "$REPO"
cp "$GOOD" "$S"; pe sec "$S" "$SEC_B02" "merge_commit: \"$M2\"" "merge_commit: \"$Z\""
neg "合并提交不在 origin/main（check-git 拦下）" 1 node "$F" check-git "$S" --repo "$G" --ref "$M2" --parsers "$REPO"
cp "$GOOD" "$S"
neg "check-git 缺 --ref（不回退到 merge_commit／implementation_head，报错退出 2）" 2 node "$F" check-git "$S" --repo "$G" --parsers "$REPO"
if grep -q -E 'CURRENT|WHITELIST' "$T/out.txt"; then ng "反向 · 缺 --ref 时不得给出任何证据结论" "$(tail -2 "$T/out.txt" | tr '\n' ' ')"; else ok "反向 · 缺 --ref 时没有任何证据结论行"; fi

echo "RESULT PASS=$PASS FAIL=$FAIL TOTAL=$((PASS + FAIL))"
if [[ "$FAIL" = 0 ]]; then rm -rf "$T"; else echo "（临时目录保留供排查：$T）"; fi
exit "$FAIL"
