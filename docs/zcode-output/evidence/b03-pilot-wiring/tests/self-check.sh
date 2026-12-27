#!/usr/bin/env bash
# 命令文本自检：证明本轮改动只增不改——/verify、/review 零变化；/impl 纯插入；/survey、/dispatch 只在行尾追加；
# AGENTS.md §1~8 本体零变化；新增条文含必需关键词；发布用的 diff 不含本机路径。
# 用法：bash self-check.sh <改前快照目录> <仓库根> [diff 输出目录]
# 红线模式不写在本脚本里（写进来等于把内部标识放进公开仓）：由环境变量 FM_REDLINE_PATTERN_FILE 指向本地模式文件（首行＝ERE）；未提供时该节跳过。
set -u
B=$1; R=$2; D=${3:-$(mktemp -d)}; C=$R/.zcode/commands
PASS=0; FAIL=0
ok() { PASS=$((PASS + 1)); echo "PASS $1"; }
ng() { FAIL=$((FAIL + 1)); echo "FAIL $1 :: $2"; }
t() { local label=$1; shift; if "$@" >/dev/null 2>&1; then ok "$label"; else ng "$label" "$*"; fi; }
mkdir -p "$D"
# 标签用仓库相对路径＋版本括注（B02 证据目录的约定）：diff 头不带本机绝对路径；未改的命令 diff 为 0 字节＝未改证明
dels() { grep -E '^-' "$1" | grep -v -E '^--- '; }
for c in survey impl dispatch verify review; do diff -u --label ".zcode/commands/$c.md	(B02 终态，改前)" --label ".zcode/commands/$c.md	(B03 试点接线)" "$B/$c.md" "$C/$c.md" >"$D/$c.b03.diff"; done
echo "== 1 零变化与纯插入"
t "命令数量仍为 5" test "$(ls "$C"/*.md | wc -l)" = 5
t "/verify 与改前逐字节一致" cmp -s "$B/verify.md" "$C/verify.md"
t "/review 与改前逐字节一致" cmp -s "$B/review.md" "$C/review.md"
t "/impl：diff 无删除行（纯插入）" test "$(dels "$D/impl.b03.diff" | wc -l)" = 0
t "/survey：删除行恰 2 行（两处行尾追加／拆行）" test "$(dels "$D/survey.b03.diff" | wc -l)" = 2
t "/dispatch：删除行恰 1 行（一处行尾追加）" test "$(dels "$D/dispatch.b03.diff" | wc -l)" = 1
t "/verify：diff 为 0 字节（未改证明）" test "$(wc -c <"$D/verify.b03.diff")" = 0
t "/review：diff 为 0 字节（未改证明）" test "$(wc -c <"$D/review.b03.diff")" = 0
for c in survey impl dispatch verify review; do
  t "/$c：frontmatter（前 4 行）未动" diff -q <(head -4 "$B/$c.md") <(head -4 "$C/$c.md")
done
# 被改的旧行必须原样保留：要么是某条新行的前缀（只在行尾追加），要么等于连续几条新行首尾相接（只拆行，不改写）
kept() {  # kept <命令>：diff 里的每条删除行都要在现行文件里找到上述关系
  python3 -I "$(dirname "$0")/kept.py" "$1" "$D/$1.b03.diff" "$C/$1.md" && ok "/$1：被改旧行原样保留（行尾追加或拆行，无改写）" || ng "/$1：被改旧行" "有改写"
}
kept survey; kept dispatch
echo "== 2 B02 已复审条文原样（按 B02 证据目录的 r6 终态逐字节核对）"
E=$R/docs/zcode-output/evidence/b02-command-retrofit
if [ -d "$E/diffs" ]; then
  # B02 证据目录里 impl-sha-evidence／review 等改动面的关键句，逐句在现行命令中定位
  while IFS= read -r key; do
    grep -qF -- "$key" "$C/impl.md" && ok "/impl：B02 护栏句原样" || ng "/impl：B02 护栏句缺失" "$key"
  done <<'K'
【state.yaml 写入护栏（B01 已实测通过
- 写前：完整 Read 全文
- 写入：只用 Edit 定点修改
- 写后（四项全过才算成功）
- 失败恢复：任一项不过或写入中断
- 校验未全部通过，不得在任何报告或对话里声称
K
else ng "B02 证据目录" "不存在 $E/diffs"; fi
echo "== 3 新增条文含必需关键词"
kw() { local f=$1 label=$2; shift 2; local miss=0; for k in "$@"; do grep -qF -- "$k" "$C/$f.md" || { miss=1; ng "$label 缺关键词" "$k"; }; done; [ $miss = 0 ] && ok "$label 关键词齐"; }
kw survey "/survey" "任务资料目录（试点接入）" "zcode-workflow-templates-v1.0" "task-contract.md" "batch-plan.md" "decisions.md" "state.yaml" "handoff.md" "PENDING_APPROVAL" "APPROVED" "D-001" "D-002" "state.yaml 写入护栏" "风险等级 R1／R2／R3"
kw impl "/impl" "state.yaml 运行机制" "写入点只有四处" "补记上批" "开工核对" "lint" "diff-check" "check-git" "BATCH_IMPLEMENTING" "BATCH_MERGED" "TASK_CLOSED" "NOT_REQUIRED" "handoff.md" "D-004"
kw dispatch "/dispatch" "只读不写（D-001）" "check-git" "CURRENT" "WHITELIST" "STALE" "补记上批" "CLOSED"
echo "== 4 AGENTS.md：§1~8 本体零变化，改动只在 §9／§12"
n=$(grep -n '^## 9\. ' "$B/AGENTS.md" | head -1 | cut -d: -f1)
t "§1~8（改前第 1 行到 §9 标题前）逐行一致" diff -q <(head -n $((n - 1)) "$B/AGENTS.md") <(head -n $((n - 1)) "$R/AGENTS.md")
git diff --no-index --no-color "$B/AGENTS.md" "$R/AGENTS.md" >"$D/AGENTS.local.diff" 2>/dev/null
t "AGENTS.md 改动行数 ≤ 12（4 处小改）" test "$(grep -c '^[-+][^-+]' "$D/AGENTS.local.diff")" -le 12
grep -q 'fm-state.js' "$R/AGENTS.md" && ok "AGENTS.md §9 已登记校验脚本" || ng "AGENTS.md 校验脚本" "未登记"
echo "== 5 发布内容红线（命令 diff 与工具副本不含本机路径／内部标识；模式来自本地文件，不入库）"
S=${FM_STATE_JS:-$(dirname "$0")/../scripts/fm-state.js}
node --check "$S" && ok "fm-state.js 语法检查通过" || ng "fm-state.js 语法" "node --check 失败"
PF=${FM_REDLINE_PATTERN_FILE:-}
if [ -n "$PF" ] && [ -f "$PF" ]; then
  PAT=$(head -1 "$PF")
  hits=$(cat "$D"/*.b03.diff "$S" | grep -c -E -- "$PAT")
  t "命令 diff＋工具副本：红线特征 0 命中" test "$hits" = 0
  [ "$hits" = 0 ] || cat "$D"/*.b03.diff "$S" | grep -n -E -- "$PAT" | cut -c1-80 | head -5
else
  echo "NOTE 红线模式文件未提供，本节跳过（本地运行记录见 self-check.txt）"
fi
echo "== 改动规模"
wc -c "$B"/{survey,impl,dispatch,verify,review}.md "$C"/{survey,impl,dispatch,verify,review}.md | sed "s#$R/##g"
echo "RESULT PASS=$PASS FAIL=$FAIL TOTAL=$((PASS + FAIL))"
exit "$FAIL"
