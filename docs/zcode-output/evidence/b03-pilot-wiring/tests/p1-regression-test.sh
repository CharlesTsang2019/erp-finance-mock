#!/usr/bin/env bash
# P1 定向修订的反向测试：对应 PR #22 独立审查的两项 P1。
#   P1-01  check-git 的当前目标只认显式传入的 --ref，不回退到 implementation_head／merge_commit；
#          证据提交须在当前目标的历史内，且针对当前实施版本（T01～T08）。
#   P1-02  纯文档白名单只认 *.md 文件，不按 plans/、docs/ 等目录放行；混合差异里只要有一个非白名单文件，整体就不是 WHITELIST（T09～T19）。
# 每条都走 check-git 端到端（临时 git 仓库＋合成 state.yaml），断言最终状态行与汇总行，不停留在函数返回值。
# 表外补充用例以「Txx（补充）」标出：yml 扩展名、多文件全 .md、多文件里只混一个脚本、证据早于实施提交、--ref 取不到提交号。
# 用法：bash p1-regression-test.sh [fm-state.js 路径] [仓库根（只借解析器；对账用的是脚本自建的临时 git 仓库）]
# 两个参数都可省：fm-state.js 路径默认取 state-yaml-init 证据目录的正本（自本目录上两级，即 docs/zcode-output/evidence/state-yaml-init/scripts/fm-state.js），仓库根取当前目录所在的仓库。
set -u
F=${1:-$(cd "$(dirname "$0")/../../state-yaml-init/scripts" && pwd)/fm-state.js}
REPO=${2:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}
T=$(mktemp -d /tmp/b03-p1-XXXXXX)
PASS=0; FAIL=0
NOW=$(date +%s); ts() { date -d "@$((NOW - 3600))" '+%Y-%m-%dT%H:%M:%S%:z'; }
ok() { PASS=$((PASS + 1)); echo "PASS $1"; }
ng() { FAIL=$((FAIL + 1)); echo "FAIL $1 :: $2"; }

echo "== 环境：临时目录 $T；工具 fm-state.js（默认取 state-yaml-init 证据目录的正本；可用参数指定）；Node $(node -v)、git $(git --version | cut -d' ' -f3)"
# ---------- 临时 git 仓库 ----------
G=$T/repo; git init -q -b main "$G"; git -C "$G" config user.name tester; git -C "$G" config user.email t@localhost
cmt() { local msg=$1; git -C "$G" add -A; git -C "$G" commit -q -m "$msg"; git -C "$G" rev-parse HEAD; }
# one <提交说明> <路径=内容>…：从 FROM（默认 A）切出一个提交，只写所列文件（保证「证据提交 → 目标」的差异恰为这些文件）
one() {
  git -C "$G" switch -q --detach "${FROM:-$A}"
  local msg=$1 spec p c; shift
  for spec in "$@"; do p=${spec%%=*}; c=${spec#*=}; mkdir -p "$G/$(dirname "$p")"; printf '%s\n' "$c" >"$G/$p"; done
  cmt "$msg"
}
echo base >"$G/a.txt"; git -C "$G" add a.txt; C0=$(cmt "base")
git -C "$G" switch -q -c feat/p; echo v1 >"$G/src.js"; A=$(cmt "feat: 实施提交 A")
git -C "$G" switch -q --detach "$A"; echo v2 >"$G/src.js"; B=$(cmt "feat: 实施提交 A 之后的代码提交 B")
git -C "$G" switch -q --detach "$A"; echo z >"$G/z.js"; Z=$(cmt "chore: 旁支提交 Z（不并入任何目标）")
# T05：A 合入 main（合并提交 M），其后 main 又有代码提交 B2；origin/main 指向 B2
git -C "$G" switch -q main; git -C "$G" merge -q --no-ff "$A" -m "merge: 首批"; M=$(git -C "$G" rev-parse HEAD)
echo v2 >"$G/src.js"; B2=$(cmt "feat: 合并后的新代码提交 B2")
git -C "$G" update-ref refs/remotes/origin/main "$B2"
D=$(one "docs: 实施之后只加一个 Markdown" "docs/plan.md=doc")
echo "提交：C0=$C0 A=$A B=$B Z=$Z M=$M B2=$B2 D=$D（Z 不在 A／B／M／B2 的历史内）"

# mkstate <输出文件> <任务状态> <批次状态> <implementation_head> <validated_commit> <reviewed_commit> <merge_commit>（写 null 表示空）
q() { local v=$1; if [[ "$v" = null ]]; then echo null; else echo "\"$v\""; fi; }
mkstate() {
  local out=$1 task_status=$2 batch_status=$3 impl=$4 validated=$5 reviewed=$6 merged=$7
  cat >"$out" <<EOF
# 唯一权威运行状态文件
# 修改规则：单写入者；每次变更追加 history；不得凭计划推断执行结果。

schema_version: "1.0"

task:
  id: "p1-regression"
  name: "P1 定向修订反向测试"
  contract_version: "1.0"
  plan_version: "1.0"
  status: "$task_status"
  risk_level: "R1"
  source_branch: "feat/p"
  target_branch: "main"
  current_batch: "B01"
  blockers: []
  next_action: "跑反向用例"

batches:
  B01:
    name: "首批"
    status: "$batch_status"
    dependencies: []
    git:
      baseline_commit: "$C0"
      implementation_head: $(q "$impl")
      validated_commit: $(q "$validated")
      reviewed_commit: $(q "$reviewed")
      merge_commit: $(q "$merged")
    reports:
      implementation: []
      verification: []
      review: []
    quality_gates:
      implementation: "NOT_REQUIRED"
      verification: "NOT_REQUIRED"
      review: "NOT_REQUIRED"
      merge_approval: "PENDING"
      post_merge: "PENDING"
    blockers: []
    outstanding_issues: []

history:
  - timestamp: "$(ts)"
    actor: "zcode-command"
    action: "INITIALIZED"
    description: "合成状态，供反向用例使用"
    evidence:
      - "p1-regression-test.sh"
EOF
}
S=$T/state.yaml
# 汇总行的几种固定形态（T03、T05、T08 与下面 P1-02 各段共用）
WL='EVIDENCE_SUMMARY CURRENT=0 WHITELIST=2 STALE=0 UNKNOWN=0$'; SL='EVIDENCE_SUMMARY CURRENT=0 WHITELIST=0 STALE=2 UNKNOWN=0$'
NOWL='WHITELIST（'

# run <标签> <期望退出码> <须含（ERE）> <不得含（ERE，可空）> <state.yaml> <--ref 取值，- 表示不传> [更多须含（ERE）…]
# 退出码、须含、不得含全对才算过；每条 PASS 行下面缩进打印实际的状态行，日志本身可复核
run() {
  local label=$1 want=$2 must=$3 mustnot=$4 st=$5 ref=$6; shift 6
  local args=(); if [[ "$ref" != "-" ]]; then args=(--ref "$ref"); fi
  node "$F" check-git "$st" --repo "$G" ${args[@]+"${args[@]}"} --parsers "$REPO" >"$T/out.txt" 2>&1; local got=$?
  local why="" m
  if [[ "$got" != "$want" ]]; then why="exit=$got want=$want"; fi
  grep -q -E -- "$must" "$T/out.txt" || why="$why 缺[$must]"
  if [[ -n "$mustnot" ]] && grep -q -E -- "$mustnot" "$T/out.txt"; then why="$why 不得出现[$mustnot]"; fi
  for m in "$@"; do grep -q -E -- "$m" "$T/out.txt" || why="$why 缺[$m]"; done
  if [[ -z "$why" ]]; then ok "$label"; else ng "$label" "$why"; fi
  grep -E '^(TARGET|EVIDENCE|EVIDENCE_SUMMARY|GIT_FAIL|fm-state: )' "$T/out.txt" | sed -E -e 's/^TARGET ([0-9a-f]{8})[0-9a-f]{32}/     TARGET \1/' -e 's/^(EVIDENCE |EVIDENCE_SUMMARY |GIT_FAIL |fm-state: )/     \1/' -e 's/batches\.B01\./B01./g' | cut -c1-190
}

# ---------- P1-01：当前目标与证据有效性（T01～T08） ----------
echo "== P1-01 当前目标只认 --ref，不回退到历史记录里的提交号"
mkstate "$S" IN_PROGRESS IMPLEMENTED "$A" "$A" "$A" null
run "T01 缺 --ref：报错退出 2，提示要当前任务分支 HEAD，不给 CURRENT" 2 "HEAD" "CURRENT|WHITELIST" "$S" -
mkstate "$S" MERGED MERGED "$A" "$M" "$M" "$M"
run "T01（补充）已登记 merge_commit 但缺 --ref：同样报错，不拿 merge_commit 顶替当前目标" 2 "HEAD" "CURRENT|WHITELIST" "$S" -
mkstate "$S" IN_PROGRESS IMPLEMENTED "$A" "$A" "$A" null
run "T02 实施 A，验证与审查都针对 A，当前 HEAD＝A：CURRENT" 0 'EVIDENCE_SUMMARY CURRENT=2 WHITELIST=0 STALE=0 UNKNOWN=0$' "WHITELIST（|STALE（" "$S" "$A" 'TARGET '"$A"
run "T03 实施后又产生代码提交 B，验证与审查仍针对 A，当前 HEAD＝B：STALE" 0 "$SL" 'CURRENT$|CURRENT（|WHITELIST（' "$S" "$B" 'validated_commit STALE（与目标 differ 1 个文件，含非白名单改动：src\.js）'
mkstate "$S" IN_PROGRESS IMPLEMENTED "$B" "$B" "$B" null
run "T04 实施、验证、审查均针对 B，当前 HEAD＝B：CURRENT" 0 'EVIDENCE_SUMMARY CURRENT=2 WHITELIST=0 STALE=0 UNKNOWN=0$' "WHITELIST（|STALE（" "$S" "$B"
mkstate "$S" MERGED MERGED "$A" "$M" "$M" "$M"
run "T05① merge_commit＝M（证据也在 M），合并后又有新代码提交 B2，当前 HEAD＝B2：STALE，不得因 merge_commit 而 CURRENT" 0 "$SL" 'CURRENT$|CURRENT（|WHITELIST（' "$S" "$B2" 'MERGE batches\.B01 '"${M:0:8}"' IN origin/main'
mkstate "$S" MERGED MERGED "$A" "$A" "$A" "$A"
run "T05② merge_commit＝A、证据＝A（修订说明字面场景），当前 HEAD＝B2：STALE" 0 "$SL" 'CURRENT$|CURRENT（|WHITELIST（' "$S" "$B2"
mkstate "$S" MERGED MERGED "$A" "$M" "$M" "$M"
run "T05（对照）同一状态、当前 HEAD＝M：CURRENT（目标随 --ref 变，结论跟着变）" 0 'EVIDENCE_SUMMARY CURRENT=2 WHITELIST=0 STALE=0 UNKNOWN=0$' "WHITELIST（|STALE（" "$S" "$M"
mkstate "$S" IN_PROGRESS IMPLEMENTED "$A" "$Z" "$A" null
run "T06 verification_head（validated_commit＝Z）不属于当前目标的历史：STALE 并写明原因" 0 'EVIDENCE_SUMMARY CURRENT=1 WHITELIST=0 STALE=1 UNKNOWN=0$' "WHITELIST（" "$S" "$A" 'validated_commit STALE（证据提交 '"${Z:0:8}"' 不在当前目标 '"${A:0:8}"' 的历史内）' 'reviewed_commit CURRENT$'
mkstate "$S" IN_PROGRESS IMPLEMENTED "$A" "$A" "$Z" null
run "T07 review_head（reviewed_commit＝Z）不属于当前目标的历史：STALE 并写明原因" 0 'EVIDENCE_SUMMARY CURRENT=1 WHITELIST=0 STALE=1 UNKNOWN=0$' "WHITELIST（" "$S" "$A" 'reviewed_commit STALE（证据提交 '"${Z:0:8}"' 不在当前目标 '"${A:0:8}"' 的历史内）'
mkstate "$S" IN_PROGRESS IMPLEMENTED "$Z" "$A" null null
run "T08 implementation_head（Z）不属于当前目标的历史：核对失败（退出 1），证据只能 UNKNOWN" 1 'EVIDENCE_SUMMARY CURRENT=0 WHITELIST=0 STALE=0 UNKNOWN=1$' 'CURRENT$|CURRENT（|WHITELIST（|STALE（' "$S" "$A" 'GIT_FAIL batches\.B01\.git\.implementation_head: 不在当前目标 '"${A:0:8}"' 的历史内' 'validated_commit UNKNOWN（implementation_head '"${Z:0:8}"' 不在当前目标'
mkstate "$S" IN_PROGRESS IMPLEMENTED "$A" "$A" "$A" null
run "T08（补充）--ref 取不到提交号：核对失败（退出 1），全部 UNKNOWN，不回退到 implementation_head" 1 'EVIDENCE_SUMMARY CURRENT=0 WHITELIST=0 STALE=0 UNKNOWN=2$' 'CURRENT$|CURRENT（|WHITELIST（|STALE（' "$S" refs/heads/no-such-branch
mkstate "$S" IN_PROGRESS IMPLEMENTED "$D" "$A" "$A" null
run "T08（补充）证据早于实施提交（实施＝D、证据＝A，两者只差一个 .md）：按保守判 STALE，不给 WHITELIST" 0 "$SL" 'CURRENT$|CURRENT（|WHITELIST（' "$S" "$D" 'validated_commit STALE（证据提交 '"${A:0:8}"' 早于／不含 implementation_head '"${D:0:8}"

# ---------- P1-02：纯文档白名单只认 *.md（T09～T19） ----------
echo "== P1-02 纯文档白名单只认 *.md 文件，不按目录放行"
wl() {  # wl <标签> <目标提交>：实施 A、证据 A，目标＝只多出所列文件的那个提交
  local label=$1 tgt=$2
  mkstate "$S" IN_PROGRESS IMPLEMENTED "$A" "$A" "$A" null
  run "$label" 0 "$WL" 'STALE（' "$S" "$tgt" 'WHITELIST（与目标只差 \*\.md 文件 [0-9]+ 个；沿用须用户批准并在 history 留痕）'
}
st() {  # st <标签> <目标提交> [须含（ERE）…]
  mkstate "$S" IN_PROGRESS IMPLEMENTED "$A" "$A" "$A" null
  local label=$1 tgt=$2; shift 2
  run "$label" 0 "$SL" "$NOWL" "$S" "$tgt" "$@"
}
wl "T09 README.md：WHITELIST（仍须用户批准）" "$(one "docs: README.md" "README.md=doc")"
wl "T10 plans/example.md：WHITELIST" "$(one "docs: plans/example.md" "plans/example.md=doc")"
wl "T11 docs/example.md：WHITELIST" "$(one "docs: docs/example.md" "docs/example.md=doc")"
st "T12 docs/example.js：不允许" "$(one "chore: docs/example.js" "docs/example.js=x")" '含非白名单改动：docs/example\.js'
st "T13 docs/example.sh：不允许" "$(one "chore: docs/example.sh" "docs/example.sh=x")" '含非白名单改动：docs/example\.sh'
st "T14 docs/example.json：不允许" "$(one "chore: docs/example.json" "docs/example.json={}")" '含非白名单改动：docs/example\.json'
st "T15 docs/example.yaml：不允许" "$(one "chore: docs/example.yaml" "docs/example.yaml=a: 1")" '含非白名单改动：docs/example\.yaml'
st "T15（补充）docs/example.yml：不允许" "$(one "chore: docs/example.yml" "docs/example.yml=a: 1")" '含非白名单改动：docs/example\.yml'
st "T16 plans/example.js：不允许" "$(one "chore: plans/example.js" "plans/example.js=x")" '含非白名单改动：plans/example\.js'
st "T17 plans/example.sh：不允许" "$(one "chore: plans/example.sh" "plans/example.sh=x")" '含非白名单改动：plans/example\.sh'
st "T18 plans/example.yaml：不允许" "$(one "chore: plans/example.yaml" "plans/example.yaml=a: 1")" '含非白名单改动：plans/example\.yaml'
st "T19 README.md＋docs/check.js 混合差异：整体不允许 WHITELIST" "$(one "chore: README.md + docs/check.js" "README.md=doc" "docs/check.js=x")" 'differ 2 个文件，含非白名单改动：docs/check\.js'
wl "T19（对照）README.md＋docs/example.md，多文件全 .md：WHITELIST" "$(one "docs: README.md + docs/example.md" "README.md=doc" "docs/example.md=doc")"
st "T19（补充）四个 .md 里只混一个 docs/run.sh：整体不允许 WHITELIST" "$(one "chore: md 里混一个脚本" "README.md=doc" "docs/a.md=doc" "plans/b.md=doc" "docs/run.sh=x")" 'differ 4 个文件，含非白名单改动：docs/run\.sh'
mkstate "$S" IN_PROGRESS IMPLEMENTED "$A" "$D" null null
run "T19（对照）证据在实施之后、其后只多 *.md 提交（实施 A、证据 D、目标＝D 之上再加 .md）：WHITELIST" 0 'EVIDENCE_SUMMARY CURRENT=0 WHITELIST=1 STALE=0 UNKNOWN=0$' "STALE（" "$S" "$(FROM=$D one "docs: 证据之后再加 .md" "docs/after.md=doc")"

echo "RESULT PASS=$PASS FAIL=$FAIL TOTAL=$((PASS + FAIL))"
if [[ "$FAIL" = 0 ]]; then rm -rf "$T"; else echo "（临时目录保留供排查：$T）"; fi
exit "$FAIL"
