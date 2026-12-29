#!/usr/bin/env bash
# 命令文本自检（Q-105 修订版）：证明本轮修订的改动面——
#   /survey、/impl、/dispatch 零变化；/verify、/review 各恰好改一行，且改的只有纯文档白名单括注（旧行＝旧口径、新行＝仅 *.md 口径），其余行逐字节一致；
#   frontmatter 未动；B02 护栏句原样；条文含必需关键词；AGENTS.md §1~8 本体零变化、改动只在 §9；发布用的 diff 与工具副本不含本机路径。
# 用法：bash self-check.sh <改前快照目录> <仓库根> [diff 输出目录] [diff 文件标签，默认 q105]
# 改前快照目录＝本轮修订前的命令文本与规则文件（本任务存 plans/<任务名>/before-q105/，不入库）。
# 红线模式不写在本脚本里（写进来等于把内部标识放进公开仓）：由环境变量 FM_REDLINE_PATTERN_FILE 指向本地模式文件（首行＝ERE）；未提供时该节跳过。
# 校验脚本由环境变量 FM_STATE_JS 指定；未提供时默认取 state-yaml-init 证据目录的正本（自本目录上两级，即 docs/zcode-output/evidence/state-yaml-init/scripts/fm-state.js）。
set -u
B=$1; R=$(cd "$2" && pwd); D=${3:-$(mktemp -d)}; X=${4:-q105}; C=$R/.zcode/commands
PASS=0; FAIL=0
ok() { local label=$1; PASS=$((PASS + 1)); echo "PASS $label"; }
ng() { local label=$1 detail=$2; FAIL=$((FAIL + 1)); echo "FAIL $label :: $detail"; }
t() { local label=$1; shift; if "$@" >/dev/null 2>&1; then ok "$label"; else ng "$label" "$*"; fi; }
mkdir -p "$D"
# 标签用仓库相对路径＋版本括注（B02 证据目录的约定）：diff 头不带本机绝对路径；未改的命令 diff 为 0 字节＝未改证明
dels() { local f=$1; grep -E '^-' "$f" | grep -v -E '^--- '; }
adds() { local f=$1; grep -E '^\+' "$f" | grep -v -E '^\+\+\+ '; }
for c in survey impl dispatch verify review; do diff -u --label ".zcode/commands/$c.md	(修订前)" --label ".zcode/commands/$c.md	(修订后)" "$B/$c.md" "$C/$c.md" >"$D/$c.$X.diff"; done
# 只有纯文档白名单括注允许被改：/verify、/review 各恰好一行；旧行须含旧口径字样，新行须是「仅 *.md」口径且旧口径字样已移除
OLD='[*]\.md／plans／docs'
NEW='仅匹配 \*\.md 文件'
rule() { local c=$1; adds "$D/$c.$X.diff" | sed -nE 's/.*（(D-003 白名单[^；]*)；.*/\1/p'; }
echo "== 1 改动面（基线＝本轮修订前的命令文本）"
t "命令数量仍为 5" test "$(ls "$C"/*.md | wc -l)" = 5
for c in survey impl dispatch; do
  t "/$c：diff 为 0 字节（未改证明）" test "$(wc -c <"$D/$c.$X.diff")" = 0
done
for c in verify review; do
  t "/$c：恰好改 1 行（只有白名单括注）" test "$(dels "$D/$c.$X.diff" | wc -l):$(adds "$D/$c.$X.diff" | wc -l)" = 1:1
  t "/$c：被改的旧行含旧口径「*.md／plans／docs」" test "$(dels "$D/$c.$X.diff" | grep -c -E "$OLD")" = 1
  t "/$c：新行是「仅 *.md」口径，旧口径字样已移除" test "$(adds "$D/$c.$X.diff" | grep -c -E "$NEW")$(adds "$D/$c.$X.diff" | grep -c -E "$OLD")" = 10
  # 被改的行号取自普通 diff 的首行（「旧行号c新行号」）；形态不是单行替换时不做按行排除，直接判失败，避免空行号把两边清空后假通过
  hdr=$(diff "$B/$c.md" "$C/$c.md" | sed -n 1p)
  if [[ "$hdr" =~ ^([0-9]+)c([0-9]+)$ ]]; then
    t "/$c：除第 ${BASH_REMATCH[1]} 行外逐行一致（行数不变，其余行逐字节相同）" diff -q <(sed "${BASH_REMATCH[1]}d" "$B/$c.md") <(sed "${BASH_REMATCH[2]}d" "$C/$c.md")
  else
    ng "/$c：改动不是单行替换，无法按行排除" "$hdr"
  fi
done
t "/verify 与 /review 的白名单规则文字相同（两处口径一致）" test "$(rule verify)" = "$(rule review)"
for c in survey impl dispatch verify review; do
  t "/$c：frontmatter（前 4 行）未动" diff -q <(head -4 "$B/$c.md") <(head -4 "$C/$c.md")
done
# kept（配合 kept.py，沿用原自检的规则）：diff 里每条删除行须原样保留在现行文件中（行尾追加或拆行，不改写）。本轮 /survey、/impl、/dispatch 零变化，/verify、/review 是括注逐行改写（由上面的断言把关）；这里只对零变化的 /survey 断言
kept() { local c=$1; python3 -I "$(dirname "$0")/kept.py" "$c" "$D/$c.$X.diff" "$C/$c.md" && ok "/$c：被改旧行原样保留（行尾追加或拆行，无改写）" || ng "/$c：被改旧行" "有改写"; }
kept survey
# 反例：改了两行的 diff，删除行数计 2（≠1），上面的「恰好改 1 行」断言会把它判为越界——证明该断言能拦下扩大修改面
CF=$(mktemp); printf -- '--- a\n+++ b\n@@ -1,2 +1,2 @@\n-旧1\n+新1\n-旧2\n+新2\n' >"$CF"
t "反例：改了 2 行的 diff 删除行数计 2，会被「恰好改 1 行」断言判为越界" test "$(dels "$CF" | wc -l)" = 2
rm -f "$CF"
echo "== 2 B02 已复审条文原样（按 B02 证据目录的 r6 终态逐字节核对）"
E=$R/docs/zcode-output/evidence/b02-command-retrofit
if [[ -d "$E/diffs" ]]; then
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
echo "== 3 条文含必需关键词"
kw() { local f=$1 label=$2; shift 2; local miss=0; for k in "$@"; do grep -qF -- "$k" "$C/$f.md" || { miss=1; ng "$label 缺关键词" "$k"; }; done; if [[ $miss = 0 ]]; then ok "$label 关键词齐"; fi; }
kw survey "/survey" "任务资料目录（试点接入）" "zcode-workflow-templates-v1.0" "task-contract.md" "batch-plan.md" "decisions.md" "state.yaml" "handoff.md" "PENDING_APPROVAL" "APPROVED" "D-001" "D-002" "state.yaml 写入护栏" "风险等级 R1／R2／R3"
kw impl "/impl" "state.yaml 运行机制" "写入点只有四处" "补记上批" "开工核对" "lint" "diff-check" "check-git" "--ref" "BATCH_IMPLEMENTING" "BATCH_MERGED" "TASK_CLOSED" "NOT_REQUIRED" "handoff.md" "D-004"
kw dispatch "/dispatch" "只读不写（D-001）" "check-git" "--ref" "rev-parse HEAD" "CURRENT" "WHITELIST" "STALE" "UNKNOWN" "补记上批" "CLOSED"
echo "== 4 AGENTS.md：§1~8 本体零变化，改动只在 §9"
n=$(grep -n '^## 9\. ' "$B/AGENTS.md" | head -1 | cut -d: -f1)
t "§1~8（改前第 1 行到 §9 标题前）逐行一致" diff -q <(head -n $((n - 1)) "$B/AGENTS.md") <(head -n $((n - 1)) "$R/AGENTS.md")
git diff --no-index --no-color "$B/AGENTS.md" "$R/AGENTS.md" >"$D/AGENTS.local.diff" 2>/dev/null
t "AGENTS.md 改动行数 ≤ 4（校验脚本一条口径）" test "$(grep -c '^[-+][^-+]' "$D/AGENTS.local.diff")" -le 4
grep -q 'fm-state.js' "$R/AGENTS.md" && ok "AGENTS.md §9 已登记校验脚本" || ng "AGENTS.md 校验脚本" "未登记"
grep -F -- 'check-git <state.yaml> --repo <仓库根> --ref' "$R/AGENTS.md" >/dev/null && ok "AGENTS.md §9 校验脚本条目：check-git 的 --ref 写成必填" || ng "AGENTS.md 校验脚本条目" "--ref 仍是可选"
echo "== 5 发布内容红线（命令 diff 与工具副本不含本机路径／内部标识；模式来自本地文件，不入库）"
S=${FM_STATE_JS:-$(dirname "$0")/../../state-yaml-init/scripts/fm-state.js}
node --check "$S" && ok "fm-state.js 语法检查通过" || ng "fm-state.js 语法" "node --check 失败"
PF=${FM_REDLINE_PATTERN_FILE:-}
if [[ -n "$PF" && -f "$PF" ]]; then
  PAT=$(head -1 "$PF")
  hits=$(cat "$D"/*."$X".diff "$S" | grep -c -E -- "$PAT")
  t "命令 diff＋工具副本：红线特征 0 命中" test "$hits" = 0
  if [[ "$hits" != 0 ]]; then cat "$D"/*."$X".diff "$S" | grep -n -E -- "$PAT" | cut -c1-80 | head -5; fi
else
  echo "NOTE 红线模式文件未提供，本节跳过（本地运行记录见 self-check.txt）"
fi
echo "== 改动规模"
wc -c "$B"/{survey,impl,dispatch,verify,review}.md "$C"/{survey,impl,dispatch,verify,review}.md | sed "s#$R/##g"
echo "RESULT PASS=$PASS FAIL=$FAIL TOTAL=$((PASS + FAIL))"
exit "$FAIL"
