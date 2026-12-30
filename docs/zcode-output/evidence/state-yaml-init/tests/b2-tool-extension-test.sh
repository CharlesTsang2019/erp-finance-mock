#!/usr/bin/env bash
# B2 工具扩展批的行为测试（state.yaml 首次初始化机制；实施方案 §4.3 与 §6.2 的 B2 验收）。
#   A 新键 lint：含合法新键的 V2.0 state ＝ LINT_OK；每个新键的畸形取值＝LINT_FAIL 并指明位置；旧工具对同一批文件全部 LINT_OK
#     （旧 lint 对新键无感知——这些是新增行为，不是回归）；新旧错误并存时新键的 finding 排在最后。
#   B 差分（真实语料）：B03 试点的真实 state 快照＋含合法新键的 V2.0 文件，新旧工具各跑 7 组，标准输出＋标准错误＋退出码须逐一相同；
#     真实快照另加一组对真实仓库的 check-git（提交号真实存在的代码路径）。
#   C init-verify 正向：合成 V2.0 任务目录＋临时 git 仓库里的 Tree 快照，各种调用组合与等价写法全部通过。
#   D init-verify 反向：逐项破坏（契约机器字段、任务 ID、镜像、批次清单、依赖、凭证、初始值、Tree 锚点、用法），每项都被拦下并指明原因。
#   E 只读断言：四个子命令（含 --expect-initial、--repo 与被拦下的调用）跑过之后，任务目录、临时仓库（工作树、索引、引用、对象库）
#     与真实仓库的状态逐字节零变化；工具源码不含写文件调用，git 子命令只有四个只读动词；选项注入的 ref 不落到 git。
#   F 定向整改（独立审查 Q-001～Q-003）：Q-001 引用最终解析到的 tree 与 tree_oid 全等（直指、经提交／带注解标签／符号引用间接锚定、
#     blob、降级）；Q-002 契约版本、计划版本、对应契约版本、目标分支按规范字段行比对（不一致、缺失、多行、空值、不全文搜索、源分支不核）；
#     Q-003 INITIALIZED 证据三项（缺失、空数组、null、空白串、路径、文件名写错、文件不在、只核 INITIALIZED 那一条）。
# 用法：bash b2-tool-extension-test.sh [基线提交号] [仓库根] [被测的 fm-state.js 路径]
#   基线提交号＝B2 改前的 main（取它的旧工具做对照）；仓库根只用来借解析器、读基线版本与真实快照，Tree 快照建在脚本自建的临时 git 仓库里。
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
BASE=${1:-5cf058e4edd404ac6e9310a9e0d03191e878e217}
REPO=${2:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}
NEW=${3:-$HERE/../scripts/fm-state.js}
NODE=$(command -v node)
OLD_TOOL_PATH=docs/zcode-output/evidence/b03-pilot-wiring/scripts/fm-state.js
SNAPSHOT_PATH=docs/zcode-output/evidence/b03-pilot-wiring/state.yaml.snapshot
T=$(mktemp -d /tmp/init-b2-XXXXXX)
PASS=0; FAIL=0; SAME=0; DIFF_BAD=0
IV=init-verify; TD_OPT=--task-dir; EI=--expect-initial; REPO_OPT=--repo; P_OPT=--parsers
OK_LINE=INIT_VERIFY_OK; NG_LINE=INIT_VERIFY_FAIL; LINT_OK=LINT_OK
REF_OK=refs/zcode/task-baselines/synth-001/R1
ok() { local label=$1; PASS=$((PASS + 1)); echo "PASS $label"; }
ng() { local label=$1 detail=$2; FAIL=$((FAIL + 1)); echo "FAIL $label :: $detail"; }
# shorten <字符数>：把每行截到指定字符数（按字符不按字节），只用于失败时的摘要
shorten() { local n=$1; LC_ALL=C.UTF-8 sed -E 's/^(.{'"$n"'}).*$/\1…/'; }
# run <标签> <期望退出码> <须含（ERE，可空）> <不得含（ERE，可空）> <命令…>：跑一个命令并断言，输出留 $T/out.txt
run() {
  local label=$1 want=$2 must=$3 mustnot=$4; shift 4
  "$@" >"$T/out.txt" 2>&1; local got=$?
  local why=""
  if [[ "$got" != "$want" ]]; then why="exit=$got want=$want"; fi
  if [[ -n "$must" ]] && ! grep -q -E -- "$must" "$T/out.txt"; then why="$why 缺[$must]"; fi
  if [[ -n "$mustnot" ]] && grep -q -E -- "$mustnot" "$T/out.txt"; then why="$why 不得出现[$mustnot]"; fi
  if [[ -z "$why" ]]; then ok "$label"; else ng "$label" "$why :: $(head -4 "$T/out.txt" | shorten 170 | tr '\n' ' ')"; fi
}
# lint <标签> <工具> <文件> <期望退出码> <须含>
lint() {
  local label=$1 tool=$2 f=$3 want=$4 must=$5
  run "$label" "$want" "$must" "" "$NODE" "$tool" lint "$f" "$P_OPT" "$REPO"
}
# iv <标签> <state.yaml> <任务目录> <期望退出码> <须含> <不得含> <init-verify 其余参数…>
iv() {
  local label=$1 st=$2 td=$3 want=$4 must=$5 mustnot=$6; shift 6
  run "$label" "$want" "$must" "$mustnot" "$NODE" "$NEW" "$IV" "$st" "$TD_OPT" "$td" "$P_OPT" "$REPO" "$@"
}
# same <标签> <参数…>：新旧工具各跑一次，标准输出＋标准错误＋退出码合并后须完全相同（未捕获异常的位置信息剔除后再比）
same() {
  local label=$1; shift
  local k
  for k in old new; do
    { "$NODE" "$T/$k.js" "$@" 2>&1; echo "EXIT=$?"; } | sed -e "s#$T/$k\.js#<tool>#g" -e '\#^\(<tool>\|node:[a-z_/]*\):[0-9][0-9]*$#{N;N;N;d}' -e '/^[[:space:]]\{1,\}at /d' >"$T/out.$k"
  done
  SAME=$((SAME + 1))
  if cmp -s "$T/out.old" "$T/out.new"; then return 0; fi
  DIFF_BAD=$((DIFF_BAD + 1))
  ng "差分 · $label" "$(diff "$T/out.old" "$T/out.new" | head -6 | shorten 200 | tr '\n' ' ')"
  return 0
}
# 两个定点编辑器（锚点须恰好出现一次，否则退出 3——fail-fast，不绕过）
# rep.py <文件> <旧串> <新串>：整串替换
# block.py <文件> <块首行前缀> <替换行>：把「块首行＋其后缩进更深的行」整体换成一行（替换行为空＝删除）
cat >"$T/rep.py" <<'PY'
import sys

p, old, new = sys.argv[1:4]
s = open(p, encoding='utf-8').read()
n = s.count(old)
if n != 1:
    raise SystemExit(f'ANCHOR_NOT_UNIQUE({n}): {old!r}')
with open(p, 'w', encoding='utf-8') as fh:
    fh.write(s.replace(old, new))
PY
cat >"$T/block.py" <<'PY'
import sys

p, prefix, repl = sys.argv[1:4]
lines = open(p, encoding='utf-8').read().split('\n')
hits = [i for i, l in enumerate(lines) if l.startswith(prefix)]
if len(hits) != 1:
    raise SystemExit(f'ANCHOR({len(hits)}): {prefix!r}')
i = hits[0]
indent = len(prefix) - len(prefix.lstrip())
j = i + 1
while j < len(lines) and lines[j].strip() and len(lines[j]) - len(lines[j].lstrip()) > indent:
    j += 1
out = lines[:i] + ([repl] if repl else []) + lines[j:]
with open(p, 'w', encoding='utf-8') as fh:
    fh.write('\n'.join(out))
PY
sub() {
  local f=$1 oldtxt=$2
  python3 -I "$T/rep.py" "$@" || ng "定点替换 $f" "锚点不唯一：$oldtxt"
}
block() {
  local f=$1 prefix=$2
  python3 -I "$T/block.py" "$@" || ng "块替换 $f" "锚点不唯一：$prefix"
}
# variant <名字>：复制一份任务目录（含 state.yaml 与三份资料）供破坏；输出新目录路径
variant() { local name=$1; cp -r "$TD" "$T/v-$name"; echo "$T/v-$name"; }
# snap <目录>：目录下全部普通文件（含 .git 内部）的 sha256＋相对路径，按路径排序
snap() { local d=$1; (cd "$d" && find . -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum); }

echo "== 环境：临时目录 $T；Node $("$NODE" --version)；git $(git --version | cut -d' ' -f3)"
# ---------- 工具两份：B2 改前（基线提交的入库副本）与被测工具 ----------
git -C "$REPO" show "$BASE:$OLD_TOOL_PATH" >"$T/old.js" || { echo "取不到基线版本：$BASE:$OLD_TOOL_PATH"; exit 2; }
cp "$NEW" "$T/new.js"
echo "基线提交 $BASE：改前工具 sha256 $(sha256sum "$T/old.js" | cut -c1-64)"
echo "被测工具 sha256 $(sha256sum "$T/new.js" | cut -c1-64)"

# ---------- 临时 git 仓库：main 上一个提交，其上建 Tree 快照与引用 ----------
G=$T/repo
git init -q -b main "$G"
git -C "$G" config user.name tester
git -C "$G" config user.email t@localhost
echo base >"$G/a.txt"
git -C "$G" add a.txt
git -C "$G" commit -q -m base
C0=$(git -C "$G" rev-parse HEAD)

# ---------- 合成 V2.0 任务目录：三份资料（按模板固定格式）＋初始 state.yaml ----------
TD=$T/task
S=$TD/state.yaml
mkdir -p "$TD"
cat >"$TD/task-contract.md" <<'MD'
# 任务契约

> 文件：`task-contract.md`
> 创建：`/survey`
> 状态：`APPROVED`
> 契约版本：`1.0`
> 工作流版本：`2.0`
> 任务资料修订号：`R1`
> 未经用户批准，不得将草案视为执行授权。

```yaml
# /init 机器识别字段（键名勿改；workflow_version 是工作流版本，≠ state.yaml 的 schema_version）
workflow_version: "2.0"
task_revision: "R1"
```

## 1. 基本信息

- 任务 ID：synth-001
- 任务名称：合成 V2.0 任务（init-verify 测试夹具）
- 风险等级：`R1`

## 6. 技术与实施约束

```yaml
risk_level: "R1" # 文首之后另有 yaml 块：机器识别字段只取文首第一个
```

## 12. 批准记录

- 审批状态：`APPROVED`
- 批准的工作流版本/资料修订号：2.0 / R1
MD
cat >"$TD/batch-plan.md" <<'MD'
# 批次计划

## 1. 计划信息

- 任务 ID：synth-001
- 计划版本：`1.0`
- 对应契约版本：`1.0`

## 2. 批次总览

| 批次 | 名称 | 目标 | 依赖 | 风险 | 交付物 | 验收条件 |
|---|---|---|---|---|---|---|
| B01 | 第一批 | 目标一 | 无 | R1 | 交付一 | AC-001 |
| B02 | 第二批 | 目标二 | B01 | R1 | 交付二 | AC-002 |
| B03 | 第三批 | 目标三 | B01、B02 | R2 | 交付三 | AC-003 |
| B04 | 第四批 | 目标四 | B03 | R1 | 交付四 | AC-004 |

## 3. 批次详细定义

### B01 - 第一批

- 目标：略

## 7. 批准记录

- 审批状态：`APPROVED`
MD
cat >"$TD/decisions.md" <<'MD'
# 决策记录

## 决策索引

| 决策 ID | 标题 | 状态 | 提出日期 | 批准日期 | 替代决策 |
|---|---|---|---|---|---|
| D-001 | 合成决策 | APPROVED | 2026-12-29 | 2026-12-29 |  |
MD
# Tree 快照：独立临时 index 收集三份资料（--work-tree 指向任务目录，三份资料落在树的顶层），不动仓库的常规 index，不建 commit
IDX=$T/tmp-index
GIT_INDEX_FILE=$IDX git --git-dir="$G/.git" --work-tree="$TD" read-tree --empty
GIT_INDEX_FILE=$IDX git --git-dir="$G/.git" --work-tree="$TD" update-index --add task-contract.md batch-plan.md decisions.md
TREE=$(GIT_INDEX_FILE=$IDX git --git-dir="$G/.git" --work-tree="$TD" write-tree)
rm -f "$IDX"
git -C "$G" update-ref "$REF_OK" "$TREE"
echo "Tree 快照 $TREE（引用 $REF_OK）；提交 C0=$C0"
TS=$(date -d '-10 minutes' '+%Y-%m-%dT%H:%M:%S%:z')
TS2=$(date -d '-5 minutes' '+%Y-%m-%dT%H:%M:%S%:z')
cat >"$S" <<EOF
# 唯一权威运行状态文件
# 修改规则：单写入者；每次变更追加 history；不得凭计划推断执行结果。

schema_version: "1.0"

task:
  id: "synth-001"
  name: "合成 V2.0 任务"
  contract_version: "1.0"
  plan_version: "1.0"
  status: "READY" # PLANNING | PENDING_APPROVAL | READY | IN_PROGRESS | BLOCKED | READY_TO_MERGE | MERGED | CLOSED | CANCELLED
  risk_level: "R1" # R1 | R2 | R3
  source_branch: "feat/synth-001"
  target_branch: "main"
  current_batch: "B01"
  workflow_version: "2.0"
  revision: "R1"
  baseline_tree:
    ref: "$REF_OK"
    tree_oid: "$TREE"
  blockers: []
  next_action: "开工 B01"

batches:
  B01:
    name: "第一批"
    status: "READY" # PENDING | READY | IMPLEMENTING | IMPLEMENTED | VERIFYING | REVIEWING | REWORK | BLOCKED | READY_TO_MERGE | MERGED | CLOSED | CANCELLED
    dependencies: []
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
  B02:
    name: "第二批"
    status: "PENDING"
    dependencies: [ "B01" ]
    git: { baseline_commit: null, implementation_head: null, validated_commit: null, reviewed_commit: null, merge_commit: null }
    reports: { implementation: [], verification: [], review: [] }
    quality_gates: { implementation: "PENDING", verification: "PENDING", review: "PENDING", merge_approval: "PENDING", post_merge: "PENDING" }
    blockers: []
    outstanding_issues: []
  B03:
    name: "第三批"
    status: "PENDING"
    dependencies: [ "B02", "B01" ]
    git: { baseline_commit: null, implementation_head: null, validated_commit: null, reviewed_commit: null, merge_commit: null }
    reports: { implementation: [], verification: [], review: [] }
    quality_gates: { implementation: "PENDING", verification: "PENDING", review: "PENDING", merge_approval: "PENDING", post_merge: "PENDING" }
    blockers: []
    outstanding_issues: []
  B04:
    name: "第四批"
    status: "PENDING"
    dependencies: [ "B03" ]
    git: { baseline_commit: null, implementation_head: null, validated_commit: null, reviewed_commit: null, merge_commit: null }
    reports: { implementation: [], verification: [], review: [] }
    quality_gates: { implementation: "PENDING", verification: "PENDING", review: "PENDING", merge_approval: "PENDING", post_merge: "PENDING" }
    blockers: []
    outstanding_issues: []

history:
  - timestamp: "$TS"
    actor: "zcode-command"
    action: "INITIALIZED"
    description: "初始化任务状态文件"
    evidence:
      - "task-contract.md"
      - "batch-plan.md"
      - "decisions.md"
EOF

# ---------- A 新键 lint ----------
echo "== A 新键 lint（合法＝OK；畸形＝FAIL 且指明位置；旧工具对同一批畸形文件 OK）"
C=$T/corpus; mkdir -p "$C"
cp "$S" "$C/base.yaml"
WV='  workflow_version: "2.0"'; REV='  revision: "R1"'; BTREE='  baseline_tree:'; TREE_OID='    tree_oid: "'; REF_LINE='    ref: "'
mk() { local name=$1; cp "$S" "$C/$name.yaml"; echo "$C/$name.yaml"; }
f=$(mk wv-10); sub "$f" "$WV" '  workflow_version: "1.0"'
lint "A01 workflow_version 为 \"1.0\"：FAIL 并指明位置" "$T/new.js" "$f" 1 'LINT_FAIL task\.workflow_version: 须为字符串 "2\.0"'
lint "A01（对照）旧工具：OK" "$T/old.js" "$f" 0 "$LINT_OK"
f=$(mk wv-num); sub "$f" "$WV" '  workflow_version: 2.0'
lint "A02 workflow_version 不带引号（数字）：FAIL" "$T/new.js" "$f" 1 'LINT_FAIL task\.workflow_version: '
lint "A02（对照）旧工具：OK" "$T/old.js" "$f" 0 "$LINT_OK"
f=$(mk wv-null); sub "$f" "$WV" '  workflow_version:'
lint "A03 workflow_version 显式为空：FAIL（失败关闭）" "$T/new.js" "$f" 1 'LINT_FAIL task\.workflow_version: '
lint "A03（对照）旧工具：OK" "$T/old.js" "$f" 0 "$LINT_OK"
f=$(mk rev-r); sub "$f" "$REV" '  revision: "R"'
lint "A04 revision 为 \"R\"：FAIL" "$T/new.js" "$f" 1 'LINT_FAIL task\.revision: 须形如 R1'
lint "A04（对照）旧工具：OK" "$T/old.js" "$f" 0 "$LINT_OK"
f=$(mk rev-num); sub "$f" "$REV" '  revision: 1'
lint "A05 revision 为数字：FAIL" "$T/new.js" "$f" 1 'LINT_FAIL task\.revision: '
lint "A05（对照）旧工具：OK" "$T/old.js" "$f" 0 "$LINT_OK"
f=$(mk rev-lower); sub "$f" "$REV" '  revision: "r1"'
lint "A06 revision 小写：FAIL" "$T/new.js" "$f" 1 'LINT_FAIL task\.revision: '
lint "A06（对照）旧工具：OK" "$T/old.js" "$f" 0 "$LINT_OK"
f=$(mk rev-r12); sub "$f" "$REV" '  revision: "R12"'
lint "A07 revision 为 R12：OK" "$T/new.js" "$f" 0 "$LINT_OK"
f=$(mk bt-null); block "$f" "$BTREE" '  baseline_tree: null'
lint "A08 baseline_tree 为 null：FAIL 须为映射" "$T/new.js" "$f" 1 'LINT_FAIL task\.baseline_tree: 须为映射'
lint "A08（对照）旧工具：OK" "$T/old.js" "$f" 0 "$LINT_OK"
f=$(mk bt-str); block "$f" "$BTREE" '  baseline_tree: "x"'
lint "A09 baseline_tree 为字符串：FAIL 须为映射" "$T/new.js" "$f" 1 'LINT_FAIL task\.baseline_tree: 须为映射'
lint "A09（对照）旧工具：OK" "$T/old.js" "$f" 0 "$LINT_OK"
f=$(mk bt-no-ref); block "$f" "$REF_LINE" ''
lint "A10 baseline_tree 缺 ref 键：FAIL 缺少键" "$T/new.js" "$f" 1 'LINT_FAIL task\.baseline_tree: 缺少键 ref'
lint "A10（对照）旧工具：OK" "$T/old.js" "$f" 0 "$LINT_OK"
f=$(mk oid-upper); sub "$f" "$TREE_OID$TREE\"" "$TREE_OID${TREE^^}\""
lint "A11 tree_oid 大写：FAIL" "$T/new.js" "$f" 1 'LINT_FAIL task\.baseline_tree\.tree_oid: 须为 40 位'
lint "A11（对照）旧工具：OK" "$T/old.js" "$f" 0 "$LINT_OK"
f=$(mk oid-short); sub "$f" "$TREE_OID$TREE\"" "$TREE_OID${TREE:0:39}\""
lint "A12 tree_oid 39 位：FAIL" "$T/new.js" "$f" 1 'LINT_FAIL task\.baseline_tree\.tree_oid: '
lint "A12（对照）旧工具：OK" "$T/old.js" "$f" 0 "$LINT_OK"
f=$(mk oid-placeholder); sub "$f" "$TREE_OID$TREE\"" "$TREE_OID<40 位小写十六进制 tree 对象号>\""
lint "A13 tree_oid 是模板占位串：FAIL" "$T/new.js" "$f" 1 'LINT_FAIL task\.baseline_tree\.tree_oid: '
lint "A13（对照）旧工具：OK" "$T/old.js" "$f" 0 "$LINT_OK"
f=$(mk ref-num); sub "$f" "$REF_LINE$REF_OK\"" '    ref: 123'
lint "A14 ref 为数字：FAIL 须为字符串或 null" "$T/new.js" "$f" 1 'LINT_FAIL task\.baseline_tree\.ref: 须为字符串或 null'
lint "A14（对照）旧工具：OK" "$T/old.js" "$f" 0 "$LINT_OK"
f=$(mk ref-null); sub "$f" "$REF_LINE$REF_OK\"" '    ref: null'
lint "A15 ref 为 null（引用建立失败的降级形态）：OK" "$T/new.js" "$f" 0 "$LINT_OK"
f=$(mk order); sub "$f" '  status: "READY" # PLANNING' '  status: "BUSY" # PLANNING'
sub "$f" "$WV" '  workflow_version: "x"'
"$NODE" "$T/new.js" lint "$f" "$P_OPT" "$REPO" >"$T/out.txt" 2>&1; got=$?
if [[ "$got" = 1 && "$(sed -n '2p' "$T/out.txt")" = 'LINT_FAIL task.status: 不在枚举内：BUSY' && "$(sed -n '3p' "$T/out.txt")" = 'LINT_FAIL task.workflow_version: 须为字符串 "2.0"（YAML 里要带引号）：x' && "$(sed -n '4p' "$T/out.txt")" = 'LINT_FAIL 2' ]]; then
  ok "A16 新旧错误并存：先旧 finding、后新键 finding、末行条数"
else
  ng "A16 新旧错误并存" "exit=$got :: $(tr '\n' ' ' <"$T/out.txt")"
fi

# ---------- B 差分（真实语料） ----------
echo "== B 差分：B03 真实快照与含合法新键的 V2.0 文件，每份 7 组；真实快照另加一组对真实仓库的 check-git"
cp "$REPO/$SNAPSHOT_PATH" "$C/b03-snapshot.yaml"
for f in "$C/b03-snapshot.yaml" "$C/base.yaml"; do
  n=$(basename "$f" .yaml)
  same "lint · $n" lint "$f" "$P_OPT" "$REPO"
  same "diff-check · 快照→$n" diff-check "$C/b03-snapshot.yaml" "$f" --expect task "$P_OPT" "$REPO"
  same "diff-check · $n→快照" diff-check "$f" "$C/b03-snapshot.yaml" --expect task "$P_OPT" "$REPO"
  for r in "$C0" refs/heads/main refs/heads/no-such; do
    same "check-git · $n · --ref=${r:0:8}" check-git "$f" "$REPO_OPT" "$G" "$P_OPT" "$REPO" --ref "$r"
  done
  same "check-git · $n · 缺 --ref" check-git "$f" "$REPO_OPT" "$G" "$P_OPT" "$REPO"
done
same "check-git · b03-snapshot · 真实仓库 origin/main" check-git "$C/b03-snapshot.yaml" "$REPO_OPT" "$REPO" --ref origin/main
echo "差分比较 $SAME 组，输出与退出码不同 $DIFF_BAD 组"

# ---------- C init-verify 正向 ----------
echo "== C init-verify 正向"
iv "C01 基本：身份、批次、凭证全对" "$S" "$TD" 0 "$OK_LINE" "$NG_LINE"
if grep -q -E '^INIT_VERIFY task=synth-001 workflow_version=2\.0 revision=R1 batches=B01,B02,B03,B04 first_executable=B01 history=1 expect_initial=no baseline_tree=skipped$' "$T/out.txt"; then
  ok "C01 结论行：任务身份、批次、首个可执行批次、参数开关如实"
else
  ng "C01 结论行" "$(head -3 "$T/out.txt" | tr '\n' ' ')"
fi
iv "C02 --repo：tree_oid 与 ref 都在仓库里" "$S" "$TD" 0 "$OK_LINE" "$NG_LINE" "$REPO_OPT" "$G"
grep -q -E 'baseline_tree=checked$' "$T/out.txt" && ok "C02 结论行：baseline_tree=checked" || ng "C02 结论行" "$(head -3 "$T/out.txt" | tr '\n' ' ')"
iv "C03 --expect-initial：§3.4 初始值全对" "$S" "$TD" 0 "$OK_LINE" "$NG_LINE" "$EI"
iv "C04 --expect-initial --repo：/init 安装后的调用组合" "$S" "$TD" 0 "$OK_LINE" "$NG_LINE" "$EI" "$REPO_OPT" "$G"
# 首个可执行批次不是 B01：B01 依赖 B02，批次总览顺序里第一个依赖为空的是 B02
v=$(variant first-b02)
sub "$v/batch-plan.md" '| B01 | 第一批 | 目标一 | 无 |' '| B01 | 第一批 | 目标一 | B02 |'
sub "$v/batch-plan.md" '| B02 | 第二批 | 目标二 | B01 |' '| B02 | 第二批 | 目标二 | 无 |'
sub "$v/batch-plan.md" '| B03 | 第三批 | 目标三 | B01、B02 |' '| B03 | 第三批 | 目标三 | B02 |'
sub "$v/state.yaml" '  current_batch: "B01"' '  current_batch: "B02"'
sub "$v/state.yaml" '  B01:
    name: "第一批"
    status: "READY"' '  B01:
    name: "第一批"
    status: "PENDING"'
sub "$v/state.yaml" '  B02:
    name: "第二批"
    status: "PENDING"' '  B02:
    name: "第二批"
    status: "READY"'
sub "$v/state.yaml" '    dependencies: []' '    dependencies: [ "B02" ]'
sub "$v/state.yaml" '    dependencies: [ "B01" ]' '    dependencies: []'
sub "$v/state.yaml" '    dependencies: [ "B02", "B01" ]' '    dependencies: [ "B02" ]'
iv "C05 首个可执行批次是 B02（不假定 B01）" "$v/state.yaml" "$v" 0 "$OK_LINE" "$NG_LINE" "$EI" "$REPO_OPT" "$G"
grep -q -E 'first_executable=B02 ' "$T/out.txt" && ok "C05 结论行：first_executable=B02" || ng "C05 结论行" "$(head -3 "$T/out.txt" | tr '\n' ' ')"
v=$(variant degraded)
sub "$v/state.yaml" "$REF_LINE$REF_OK\"" '    ref: null'
iv "C06 引用建立失败的降级形态（ref 为 null，tree_oid 仍有效）" "$v/state.yaml" "$v" 0 "$OK_LINE" "$NG_LINE" "$EI" "$REPO_OPT" "$G"
v=$(variant no-tree)
block "$v/state.yaml" "$BTREE" ''
iv "C07 无 baseline_tree 的 V2.0 state：--repo 下给 NOTE、不算错" "$v/state.yaml" "$v" 0 "$OK_LINE" "$NG_LINE" "$REPO_OPT" "$G"
grep -q -F 'NOTE task.baseline_tree 缺失，未做 Tree 锚点核对' "$T/out.txt" && ok "C07 NOTE 行如实说明未核对" || ng "C07 NOTE 行" "$(head -3 "$T/out.txt" | tr '\n' ' ')"
# 初始化之后的状态：B01 实施中、已登记基线提交、history 追加——基本核对仍通过，但不再是初始值
v=$(variant progressed)
sub "$v/state.yaml" '  status: "READY" # PLANNING' '  status: "IN_PROGRESS" # PLANNING'
sub "$v/state.yaml" '  B01:
    name: "第一批"
    status: "READY"' '  B01:
    name: "第一批"
    status: "IMPLEMENTING"'
sub "$v/state.yaml" '    dependencies: []
    git:
      baseline_commit: null' "    dependencies: []
    git:
      baseline_commit: \"$C0\""
cat >>"$v/state.yaml" <<EOF
  - timestamp: "$TS2"
    actor: "zcode-command"
    action: "BATCH_IMPLEMENTING"
    description: "开工 B01"
    evidence:
      - "feat/synth-001"
EOF
iv "C08 初始化之后的状态：基本核对通过（INITIALIZED 仍恰一条）" "$v/state.yaml" "$v" 0 "$OK_LINE" "$NG_LINE" "$REPO_OPT" "$G"
iv "C08 同一状态加 --expect-initial：不再是初始值，FAIL" "$v/state.yaml" "$v" 1 'INIT_VERIFY_FAIL task\.status: 初始须为 READY' "" "$EI"
# 等价写法：列序互换、依赖集合相同但顺序不同、任务 ID 带反引号、CRLF 行尾、依赖列带反引号与半角逗号、三位批次键
v=$(variant reorder)
sub "$v/batch-plan.md" '| 批次 | 名称 | 目标 | 依赖 | 风险 | 交付物 | 验收条件 |' '| 依赖 | 批次 | 名称 | 目标 | 风险 | 交付物 | 验收条件 |'
cat >"$T/reorder.py" <<'PY'
import sys

p = sys.argv[1]
out = []
for l in open(p, encoding='utf-8').read().split('\n'):
    # 只重排数据行（表头已手工改成「依赖」在前）
    if l.startswith('| ') and l.count('|') == 8 and not l.startswith('|---') and '依赖' not in l:
        c = [x.strip() for x in l.strip().strip('|').split('|')]
        l = '| ' + ' | '.join([c[3], c[0], c[1], c[2], c[4], c[5], c[6]]) + ' |'
    out.append(l)
with open(p, 'w', encoding='utf-8') as fh:
    fh.write('\n'.join(out))
PY
python3 -I "$T/reorder.py" "$v/batch-plan.md" || ng "C09 列序互换夹具" "生成失败"
iv "C09 批次总览列序互换（依赖列在前）：按表头列名定位，仍通过" "$S" "$v" 0 "$OK_LINE" "$NG_LINE"
v=$(variant set-deps)
sub "$v/state.yaml" '    dependencies: [ "B02", "B01" ]' '    dependencies: [ "B01", "B02" ]'
iv "C10 依赖按集合比（state 与计划顺序不同）：通过" "$v/state.yaml" "$TD" 0 "$OK_LINE" "$NG_LINE"
v=$(variant ticked)
sub "$v/task-contract.md" '- 任务 ID：synth-001' '- 任务 ID：`synth-001`'
iv "C11 契约任务 ID 带反引号：去排版后再比，通过" "$S" "$v" 0 "$OK_LINE" "$NG_LINE"
v=$(variant crlf)
sed -i 's/$/\r/' "$v/task-contract.md" "$v/batch-plan.md"
iv "C12 任务资料为 CRLF 行尾：通过" "$S" "$v" 0 "$OK_LINE" "$NG_LINE"
v=$(variant ticked-deps)
sub "$v/batch-plan.md" '| B03 | 第三批 | 目标三 | B01、B02 |' '| B03 | 第三批 | 目标三 | `B01`, `B02` |'
iv "C13 依赖列带反引号与半角逗号：通过" "$S" "$v" 0 "$OK_LINE" "$NG_LINE"
v=$(variant three-digit)
sub "$v/batch-plan.md" '| B04 | 第四批 | 目标四 | B03 |' '| B104 | 第四批 | 目标四 | B103 |'
sub "$v/batch-plan.md" '| B03 | 第三批 | 目标三 | B01、B02 |' '| B103 | 第三批 | 目标三 | B01、B02 |'
sub "$v/state.yaml" '  B04:' '  B104:'
sub "$v/state.yaml" '  B03:' '  B103:'
sub "$v/state.yaml" '    dependencies: [ "B03" ]' '    dependencies: [ "B103" ]'
iv "C14 三位批次键 B103／B104：通过" "$v/state.yaml" "$v" 0 "$OK_LINE" "$NG_LINE"

# ---------- D init-verify 反向 ----------
echo "== D init-verify 反向（每项都被拦下并指明原因）"
v=$(variant no-contract); rm "$v/task-contract.md"
iv "D01 缺 task-contract.md" "$S" "$v" 1 'INIT_VERIFY_FAIL task-contract\.md: 读不到' "$OK_LINE"
v=$(variant no-block); sub "$v/task-contract.md" '```yaml
# /init 机器识别字段' '```text
# /init 机器识别字段'
sub "$v/task-contract.md" '```yaml
risk_level' '```text
risk_level'
iv "D02 契约没有 yaml 代码块（机器识别字段）" "$S" "$v" 1 'INIT_VERIFY_FAIL task-contract\.md: 取不到机器识别字段' "$OK_LINE"
v=$(variant bad-block); sub "$v/task-contract.md" 'task_revision: "R1"' 'task_revision: [unclosed'
iv "D03 机器识别字段解析失败：记为核对不符（退出 1），不是解析错误" "$S" "$v" 1 'INIT_VERIFY_FAIL task-contract\.md: 机器识别字段解析失败' "$OK_LINE"
v=$(variant list-block); sub "$v/task-contract.md" 'workflow_version: "2.0"
task_revision: "R1"' '- "2.0"'
iv "D04 机器识别字段是列表" "$S" "$v" 1 'INIT_VERIFY_FAIL task-contract\.md: 机器识别字段须含字符串键' "$OK_LINE"
v=$(variant num-wv); sub "$v/task-contract.md" 'workflow_version: "2.0"' 'workflow_version: 2.0'
iv "D05 契约 workflow_version 不带引号（数字）" "$S" "$v" 1 'INIT_VERIFY_FAIL task-contract\.md: 机器识别字段须含字符串键' "$OK_LINE"
v=$(variant no-tr); sub "$v/task-contract.md" 'task_revision: "R1"' '# task_revision: "R1"'
iv "D06 契约缺 task_revision" "$S" "$v" 1 'INIT_VERIFY_FAIL task-contract\.md: 机器识别字段须含字符串键' "$OK_LINE"
v=$(variant wv-10-c); sub "$v/task-contract.md" 'workflow_version: "2.0"' 'workflow_version: "1.0"'
iv "D07 契约 workflow_version 是 \"1.0\"：与 state 镜像不一致" "$S" "$v" 1 'INIT_VERIFY_FAIL task\.workflow_version: 与契约机器字段不一致：state 2\.0，契约 1\.0' "$OK_LINE"
v=$(variant r2); sub "$v/task-contract.md" 'task_revision: "R1"' 'task_revision: "R2"'
iv "D08 契约 task_revision 是 R2" "$S" "$v" 1 'INIT_VERIFY_FAIL task\.revision: 与契约机器字段 task_revision 不一致：state R1，契约 R2' "$OK_LINE"
v=$(variant other-id); sub "$v/task-contract.md" '- 任务 ID：synth-001' '- 任务 ID：synth-002'
iv "D09 契约任务 ID 是别的任务" "$S" "$v" 1 'INIT_VERIFY_FAIL task\.id: 与契约任务 ID 不一致：state synth-001，契约 synth-002' "$OK_LINE"
v=$(variant no-id); sub "$v/task-contract.md" '- 任务 ID：synth-001' '- 任务名称：合成 V2.0 任务'
iv "D10 契约没有任务 ID 行" "$S" "$v" 1 'INIT_VERIFY_FAIL task-contract\.md: 「- 任务 ID：」行须恰好一行，实际 0 行' "$OK_LINE"
v=$(variant dup-id); sub "$v/task-contract.md" '- 任务名称：合成 V2.0 任务' '- 任务名称：合成 V2.0 任务
- 任务 ID：synth-001'
iv "D11 契约任务 ID 行有两行（有歧义）" "$S" "$v" 1 '实际 2 行' "$OK_LINE"
v=$(variant no-plan); rm "$v/batch-plan.md"
iv "D12 缺 batch-plan.md" "$S" "$v" 1 'INIT_VERIFY_FAIL batch-plan\.md: 读不到' "$OK_LINE"
v=$(variant no-heading); sub "$v/batch-plan.md" '## 2. 批次总览' '## 2. 批次一览'
iv "D13 批次计划没有「批次总览」标题" "$S" "$v" 1 'INIT_VERIFY_FAIL batch-plan\.md: 找不到「批次总览」标题' "$OK_LINE"
v=$(variant no-table); sed -i '/^|/d' "$v/batch-plan.md"
iv "D14 批次总览下没有表（表头与数据行都删掉）" "$S" "$v" 1 'INIT_VERIFY_FAIL batch-plan\.md: 批次总览下没有表' "$OK_LINE"
v=$(variant no-dep-col); sub "$v/batch-plan.md" '| 批次 | 名称 | 目标 | 依赖 | 风险 | 交付物 | 验收条件 |' '| 批次 | 名称 | 目标 | 前置 | 风险 | 交付物 | 验收条件 |'
iv "D15 表头没有「依赖」列" "$S" "$v" 1 'INIT_VERIFY_FAIL batch-plan\.md: 批次总览表头须含「批次」与「依赖」两列' "$OK_LINE"
v=$(variant bad-key); sub "$v/batch-plan.md" '| B02 | 第二批 | 目标二 | B01 |' '| B2 | 第二批 | 目标二 | B01 |'
iv "D16 数据行批次键不合形" "$S" "$v" 1 'INIT_VERIFY_FAIL batch-plan\.md: 批次总览数据行的批次键须形如 B01：B2' "$OK_LINE"
v=$(variant dup-key); sub "$v/batch-plan.md" '| B04 | 第四批 | 目标四 | B03 |' '| B01 | 第四批 | 目标四 | B03 |'
iv "D17 批次键重复" "$S" "$v" 1 'INIT_VERIFY_FAIL batch-plan\.md: 批次总览里批次键重复：B01' "$OK_LINE"
v=$(variant bad-dep); sub "$v/batch-plan.md" '| B04 | 第四批 | 目标四 | B03 |' '| B04 | 第四批 | 目标四 | 前一批 |'
iv "D18 依赖列不是批次键（「前一批」）" "$S" "$v" 1 'INIT_VERIFY_FAIL batch-plan\.md: 批次 B04 的依赖列无法识别' "$OK_LINE"
v=$(variant extra-batch); sub "$v/state.yaml" '  B04:' '  B09:'
iv "D19 state 有计划里没有的批次" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL batches\.B09: 不在批次计划的批次总览里' "$OK_LINE"
v=$(variant missing-batch); block "$v/state.yaml" '  B04:' ''
iv "D20 state 缺计划里的批次" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL batch-plan\.md: 批次 B04 在 state 里没有对应批次' "$OK_LINE"
v=$(variant dep-mismatch); sub "$v/state.yaml" '    dependencies: [ "B02", "B01" ]' '    dependencies: []'
iv "D21 state 的依赖与计划不一致" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL batches\.B03\.dependencies: 与批次计划不一致：计划 \[B01, B02\]，state \[\]' "$OK_LINE"
v=$(variant no-init); sub "$v/state.yaml" '    action: "INITIALIZED"' '    action: "BATCH_IMPLEMENTING"'
iv "D22 history 没有 INITIALIZED" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL history: INITIALIZED 须恰好一条，实际 0 条' "$OK_LINE"
v=$(variant twice-init)
cat >"$T/twice.py" <<'PY'
import sys

p = sys.argv[1]
s = open(p, encoding='utf-8').read()
head, hist = s.split('\nhistory:\n', 1)
with open(p, 'w', encoding='utf-8') as fh:
    fh.write(head + '\nhistory:\n' + hist + hist)
PY
python3 -I "$T/twice.py" "$v/state.yaml" || ng "D23 夹具" "生成失败"
iv "D23 history 有两条 INITIALIZED" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL history: INITIALIZED 须恰好一条，实际 2 条' "$OK_LINE"
v=$(variant old-style)
sub "$v/state.yaml" "$WV
$REV
" ''
block "$v/state.yaml" "$BTREE" ''
iv "D24 旧式 state（没有镜像字段）：init-verify 报缺失" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL task\.workflow_version: 缺失' "$OK_LINE"
grep -q -F 'INIT_VERIFY_FAIL task.revision: 缺失' "$T/out.txt" && ok "D24 同时报 revision 缺失" || ng "D24 revision 缺失" "$(head -5 "$T/out.txt" | tr '\n' ' ')"
lint "D24 对照：同一旧式文件 lint 通过（旧文件行为不变）" "$T/new.js" "$v/state.yaml" 0 "$LINT_OK"
v=$(variant bad-wv); sub "$v/state.yaml" "$WV" '  workflow_version: "1.0"'
iv "D25 state 的新键不合形：先被 lint 拦下" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL task\.workflow_version: 须为字符串' "$OK_LINE"
v=$(variant broken-yaml); echo '  - [unclosed' >>"$v/state.yaml"
iv "D26 state 解析失败：退出 2（沿用 dualParse）" "$v/state.yaml" "$TD" 2 '解析失败' "$OK_LINE"
v=$(variant st-pending); sub "$v/state.yaml" '  status: "READY" # PLANNING' '  status: "PENDING_APPROVAL" # PLANNING'
iv "D27 --expect-initial：任务不是 READY" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL task\.status: 初始须为 READY，实际 PENDING_APPROVAL' "$OK_LINE" "$EI"
v=$(variant cur-b02)
sub "$v/state.yaml" '  current_batch: "B01"' '  current_batch: "B02"'
sub "$v/state.yaml" '  B01:
    name: "第一批"
    status: "READY"' '  B01:
    name: "第一批"
    status: "PENDING"'
sub "$v/state.yaml" '  B02:
    name: "第二批"
    status: "PENDING"' '  B02:
    name: "第二批"
    status: "READY"'
iv "D28 --expect-initial：当前批次指向 B02（lint 能过，首个可执行批次其实是 B01）" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL task\.current_batch: 首个可执行批次是 B01，实际 B02' "$OK_LINE" "$EI"
v=$(variant two-ready); sub "$v/state.yaml" '  B02:
    name: "第二批"
    status: "PENDING"' '  B02:
    name: "第二批"
    status: "READY"'
iv "D29 --expect-initial：两个批次 READY" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL batches\.B02\.status: 初始须为 PENDING，实际 READY' "$OK_LINE" "$EI"
v=$(variant sha-set)
sub "$v/state.yaml" '    dependencies: []
    git:
      baseline_commit: null' "    dependencies: []
    git:
      baseline_commit: \"$C0\""
iv "D30 --expect-initial：登记了提交号" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL batches\.B01\.git: 初始须为映射且五项全 null' "$OK_LINE" "$EI"
v=$(variant report-set); sub "$v/state.yaml" '      implementation: []
      verification: []' '      implementation: [ "x.md" ]
      verification: []'
iv "D31 --expect-initial：报告数组非空" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL batches\.B01\.reports\.implementation: 初始须为空数组' "$OK_LINE" "$EI"
v=$(variant gate-nr); sub "$v/state.yaml" '      implementation: "PENDING" # NOT_REQUIRED' '      implementation: "NOT_REQUIRED" # NOT_REQUIRED'
iv "D32 --expect-initial：闸写成 NOT_REQUIRED" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL batches\.B01\.quality_gates\.implementation: 初始须为 PENDING（不得写 NOT_REQUIRED）' "$OK_LINE" "$EI"
v=$(variant gate-approve); sub "$v/state.yaml" '      merge_approval: "PENDING" # PENDING' '      merge_approval: "NOT_REQUIRED" # PENDING'
iv "D33 --expect-initial：merge_approval 写成 NOT_REQUIRED" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL batches\.B01\.quality_gates\.merge_approval: 初始须为 PENDING' "$OK_LINE" "$EI"
v=$(variant hist2)
cat >>"$v/state.yaml" <<EOF
  - timestamp: "$TS2"
    actor: "zcode-command"
    action: "BATCH_IMPLEMENTING"
    description: "开工"
    evidence: []
EOF
iv "D34 --expect-initial：history 有两条" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL history: 初始 history 须恰好一条，实际 2 条' "$OK_LINE" "$EI"
v=$(variant no-tree2); cp "$T/v-no-tree/state.yaml" "$v/state.yaml"
iv "D35 --expect-initial：缺 baseline_tree" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL task\.baseline_tree: 初始 state 须记录初始化资料 Tree 锚点' "$OK_LINE" "$EI"
v=$(variant cycle)
sub "$v/batch-plan.md" '| B01 | 第一批 | 目标一 | 无 |' '| B01 | 第一批 | 目标一 | B02 |'
sub "$v/state.yaml" '    dependencies: []' '    dependencies: [ "B02" ]'
iv "D36 --expect-initial：没有依赖为空的批次（B01 与 B02 互为依赖）" "$v/state.yaml" "$v" 1 'INIT_VERIFY_FAIL batch-plan\.md: 没有依赖为空的批次，不存在首个可执行批次' "$OK_LINE" "$EI"
v=$(variant git-null)
sub "$v/state.yaml" '    git:
      baseline_commit: null
      implementation_head: null
      validated_commit: null
      reviewed_commit: null
      merge_commit: null
    reports:
      implementation: []' '    git: null
    reports:
      implementation: []'
iv "D37 --expect-initial：git 为 null——先被 lint 拦下（缺少键），同样退出 1" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL batches\.B01\.git: 缺少键 baseline_commit' "$OK_LINE" "$EI"
v=$(variant oid-zero); sub "$v/state.yaml" "$TREE_OID$TREE\"" "$TREE_OID$(printf '0%.0s' {1..40})\""
iv "D38 --repo：tree_oid 在仓库里不存在" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL task\.baseline_tree\.tree_oid: 仓库中不存在该 tree 对象' "$OK_LINE" "$REPO_OPT" "$G"
v=$(variant oid-commit); sub "$v/state.yaml" "$TREE_OID$TREE\"" "$TREE_OID$C0\""
iv "D39 --repo：tree_oid 是提交号（不是 tree）" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL task\.baseline_tree\.tree_oid: 仓库中不存在该 tree 对象' "$OK_LINE" "$REPO_OPT" "$G"
v=$(variant ref-missing); sub "$v/state.yaml" "$REF_LINE$REF_OK\"" '    ref: "refs/zcode/task-baselines/synth-001/R9"'
iv "D40 --repo：ref 解析不到" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL task\.baseline_tree\.ref: 仓库中解析不到该引用：refs/zcode/task-baselines/synth-001/R9' "$OK_LINE" "$REPO_OPT" "$G"
INJ=$T/injected.txt
v=$(variant inject); sub "$v/state.yaml" "$REF_LINE$REF_OK\"" "    ref: \"--output=$INJ\""
iv "D41 --repo：ref 是选项形态（--output=<文件>）：形态不符即拦下，不交给 git" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL task\.baseline_tree\.ref: 须为 refs/ 开头的完整引用名' "$OK_LINE" "$REPO_OPT" "$G"
if [[ ! -e "$INJ" ]]; then ok "D41 注入目标文件不存在（工具没有写文件）"; else ng "D41 注入目标文件" "文件被创建：$INJ"; fi
v=$(variant inject-h); sub "$v/state.yaml" "$REF_LINE$REF_OK\"" '    ref: "-h"'
iv "D42 ref 是短横开头（-h）：同样拦下" "$v/state.yaml" "$TD" 1 '须为 refs/ 开头的完整引用名' "$OK_LINE" "$REPO_OPT" "$G"
run "D43 缺 --task-dir：用法错误，退出 2" 2 'init-verify 须传 --task-dir' "$OK_LINE" "$NODE" "$T/new.js" "$IV" "$S" "$P_OPT" "$REPO"
run "D44 缺 state.yaml 参数：用法错误，退出 2" 2 '用法见文件头注释' "$OK_LINE" "$NODE" "$T/new.js" "$IV" "$TD_OPT" "$TD" "$P_OPT" "$REPO"
iv "D45 --repo 指向非 git 目录：tree_oid 核不过（失败关闭）" "$S" "$TD" 1 'INIT_VERIFY_FAIL task\.baseline_tree\.tree_oid: 仓库中不存在该 tree 对象' "$OK_LINE" "$REPO_OPT" "$T" "$EI"
v=$(variant enum-bad); sub "$v/state.yaml" '  status: "READY" # PLANNING' '  status: "BUSY" # PLANNING'
iv "D46 lint 不过的 state（与本命令自己的检查无关的枚举错）：逐行 INIT_VERIFY_FAIL＋退出 1，不得静默退出 0" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL task\.status: 不在枚举内：BUSY' "$OK_LINE" "$EI" "$REPO_OPT" "$G"
v=$(variant no-rows); sed -i '/^| B[0-9]/d' "$v/batch-plan.md"
iv "D47 批次总览只有表头、没有数据行" "$S" "$v" 1 'INIT_VERIFY_FAIL batch-plan\.md: 批次总览表没有数据行' "$OK_LINE"

# ---------- F 定向整改（独立审查 Q-001～Q-003）----------
# F 段在临时仓库里新建的对象与引用都早于 E 段取快照，E03 的零变化断言照样成立
echo "== F 定向整改（Q-001 引用与 tree_oid 一致性；Q-002 版本与目标分支；Q-003 INITIALIZED 证据）"
# count <标签> <条数>：init-verify 失败时末行是汇总（INIT_VERIFY_FAIL <finding 条数>）
count() {
  local label=$1 n=$2
  if grep -q -E "^$NG_LINE $n\$" "$T/out.txt"; then ok "$label"; else ng "$label" "期望 $NG_LINE $n :: $(head -6 "$T/out.txt" | shorten 170 | tr '\n' ' ')"; fi
}
has() {
  local label=$1 text=$2
  if grep -q -F -- "$text" "$T/out.txt"; then ok "$label"; else ng "$label" "缺[$text] :: $(head -6 "$T/out.txt" | shorten 170 | tr '\n' ' ')"; fi
}
TB='INIT_VERIFY_FAIL task\.target_branch: 与契约「目标分支」不一致：state "main"，契约 "develop"'
CVHOLE='INIT_VERIFY_FAIL task-contract\.md: 「> 契约版本：」行须恰好一行，实际 0 行'
EVMISS='INIT_VERIFY_FAIL history: INITIALIZED 的 evidence 缺有效证据'
RISKLINE='- 风险等级：`R1`'   # 契约基本信息里的定位锚点：目标分支用例在它后面插行
EVDLINE='      - "decisions.md"'   # state 里 INITIALIZED 证据的定位锚点：证据用例替换它

# Q-001：ref 非 null 时，最终解析到的 tree 须与 tree_oid 全等；ref 为 null 保留降级规则（只验 tree_oid，不解析引用）
T_MAIN=$(git -C "$G" rev-parse "$C0^{tree}")  # main 提交的 tree（只有 a.txt），与资料 tree 不同
C_IND=$(git -C "$G" commit-tree "$TREE" -p "$C0" -m "indirect anchor")  # tree 恰为资料 tree 的提交
T_BLOB=$(printf 'not-a-tree' | git -C "$G" hash-object -w --stdin)
git -C "$G" update-ref refs/zcode/task-baselines/synth-001/R2 "$T_MAIN"
git -C "$G" update-ref refs/zcode/task-baselines/synth-001/R1c "$C_IND"
git -C "$G" update-ref refs/zcode/task-baselines/synth-001/blob "$T_BLOB"
git -C "$G" tag -a -m snap anchor-tag "$TREE"
git -C "$G" symbolic-ref refs/zcode/task-baselines/synth-001/R1s "$REF_OK"
v=$(variant q1-other-tree); sub "$v/state.yaml" "$REF_LINE$REF_OK\"" '    ref: "refs/zcode/task-baselines/synth-001/R2"'
iv "F01 Q-001 反向：ref 解析到另一棵 tree（能解析，但不是 tree_oid）" "$v/state.yaml" "$TD" 1 "INIT_VERIFY_FAIL task\\.baseline_tree\\.ref: 引用解析到的 tree 与 tree_oid 不一致：引用 $T_MAIN，tree_oid $TREE" "$OK_LINE" "$REPO_OPT" "$G"
count "F01 只报这一条（tree_oid 本身在仓库里）" 1
iv "F02 Q-001 边界：同一文件不传 --repo → 不核 Tree 锚点" "$v/state.yaml" "$TD" 0 "$OK_LINE" "$NG_LINE"
v=$(variant q1-main); sub "$v/state.yaml" "$REF_LINE$REF_OK\"" '    ref: "refs/heads/main"'
iv "F03 Q-001 反向：ref 指向分支 refs/heads/main（提交的 tree 不是资料 tree）" "$v/state.yaml" "$TD" 1 "INIT_VERIFY_FAIL task\\.baseline_tree\\.ref: 引用解析到的 tree 与 tree_oid 不一致：引用 $T_MAIN，tree_oid $TREE" "$OK_LINE" "$REPO_OPT" "$G"
count "F03 恰一条" 1
v=$(variant q1-indirect); sub "$v/state.yaml" "$REF_LINE$REF_OK\"" '    ref: "refs/zcode/task-baselines/synth-001/R1c"'
iv "F04 Q-001 正向：ref 经提交间接锚定，该提交的 tree 恰为 tree_oid → 通过" "$v/state.yaml" "$TD" 0 "$OK_LINE" "$NG_LINE" "$REPO_OPT" "$G"
grep -q -E 'baseline_tree=checked$' "$T/out.txt" && ok "F04 结论行：baseline_tree=checked" || ng "F04 结论行" "$(head -3 "$T/out.txt" | tr '\n' ' ')"
v=$(variant q1-tag); sub "$v/state.yaml" "$REF_LINE$REF_OK\"" '    ref: "refs/tags/anchor-tag"'
iv "F05 Q-001 正向：带注解标签指向 tree（解析到底才是 tree）→ 通过" "$v/state.yaml" "$TD" 0 "$OK_LINE" "$NG_LINE" "$REPO_OPT" "$G"
v=$(variant q1-sym); sub "$v/state.yaml" "$REF_LINE$REF_OK\"" '    ref: "refs/zcode/task-baselines/synth-001/R1s"'
iv "F06 Q-001 正向：符号引用跟随到 tree_oid → 通过" "$v/state.yaml" "$TD" 0 "$OK_LINE" "$NG_LINE" "$REPO_OPT" "$G"
v=$(variant q1-blob); sub "$v/state.yaml" "$REF_LINE$REF_OK\"" '    ref: "refs/zcode/task-baselines/synth-001/blob"'
iv "F07 Q-001 反向：ref 指向 blob（能解析，到不了 tree）" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL task\.baseline_tree\.ref: 该引用解析不到 tree 对象：refs/zcode/task-baselines/synth-001/blob' "$OK_LINE" "$REPO_OPT" "$G"
count "F07 恰一条（不报成「解析不到该引用」）" 1
v=$(variant q1-degraded); sub "$v/state.yaml" "$REF_LINE$REF_OK\"" '    ref: null'
sub "$v/state.yaml" "$TREE_OID$TREE\"" "$TREE_OID$(printf '0%.0s' {1..40})\""
iv "F08 Q-001 降级：ref 为 null 且 tree_oid 不存在 → 只报 tree_oid 一条，不去解析引用" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL task\.baseline_tree\.tree_oid: 仓库中不存在该 tree 对象' "$OK_LINE" "$REPO_OPT" "$G"
count "F08 恰一条（降级规则保留）" 1
v=$(variant q1-bad-oid); sub "$v/state.yaml" "$TREE_OID$TREE\"" "$TREE_OID$(printf '0%.0s' {1..40})\""
iv "F09 Q-001 反向：tree_oid 不存在、引用能解析 → 引用一致性照样核，两条都报" "$v/state.yaml" "$TD" 1 "INIT_VERIFY_FAIL task\\.baseline_tree\\.ref: 引用解析到的 tree 与 tree_oid 不一致：引用 $TREE，tree_oid $(printf '0%.0s' {1..40})" "$OK_LINE" "$REPO_OPT" "$G"
count "F09 两条（tree_oid 不存在＋引用不一致）" 2

# Q-002：版本按规范字段行互核（三行都是模板固定行）；目标分支只在契约载明「- 目标分支：」时核，取分支名记号全等比较；不做全文搜索
v=$(variant q2-cv); sub "$v/task-contract.md" '> 契约版本：`1.0`' '> 契约版本：`2.0`'
iv "F10 Q-002 反向：契约版本 2.0，state 是 1.0" "$S" "$v" 1 'INIT_VERIFY_FAIL task\.contract_version: 与契约「契约版本」不一致：state "1\.0"，契约 "2\.0"' "$OK_LINE"
count "F10 恰一条" 1
v=$(variant q2-cv-num); sub "$v/state.yaml" '  contract_version: "1.0"' '  contract_version: 1.0'
iv "F11 Q-002 反向：state 的 contract_version 是数字（不带引号），资料里是字符串 → 不等，消息里看得出类型" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL task\.contract_version: 与契约「契约版本」不一致：state 1，契约 "1\.0"' "$OK_LINE"
count "F11 两条（契约版本与计划的对应契约版本都核出）" 2
v=$(variant q2-pv); sub "$v/batch-plan.md" '- 计划版本：`1.0`' '- 计划版本：`1.1`'
iv "F12 Q-002 反向：计划版本 1.1，state 是 1.0" "$S" "$v" 1 'INIT_VERIFY_FAIL task\.plan_version: 与批次计划「计划版本」不一致：state "1\.0"，计划 "1\.1"' "$OK_LINE"
count "F12 恰一条" 1
v=$(variant q2-pcv); sub "$v/batch-plan.md" '- 对应契约版本：`1.0`' '- 对应契约版本：`2.0`'
iv "F13 Q-002 反向：计划的对应契约版本 2.0，state 的 contract_version 是 1.0" "$S" "$v" 1 'INIT_VERIFY_FAIL task\.contract_version: 与批次计划「对应契约版本」不一致：state "1\.0"，计划 "2\.0"' "$OK_LINE"
count "F13 恰一条（契约自身的版本行仍一致）" 1
v=$(variant q2-cv-both); sub "$v/task-contract.md" '> 契约版本：`1.0`' '> 契约版本：`2.0`'
sub "$v/batch-plan.md" '- 对应契约版本：`1.0`' '- 对应契约版本：`2.0`'
iv "F14 Q-002 反向：契约与计划一起改成 2.0，state 没跟 → 契约、计划两处都报" "$S" "$v" 1 'INIT_VERIFY_FAIL task\.contract_version: 与批次计划「对应契约版本」不一致' "$OK_LINE"
has "F14 契约版本一处也报" 'INIT_VERIFY_FAIL task.contract_version: 与契约「契约版本」不一致：state "1.0"，契约 "2.0"'
count "F14 两条" 2
v=$(variant q2-cv-up); sub "$v/task-contract.md" '> 契约版本：`1.0`' '> 契约版本：`2.0`'
sub "$v/batch-plan.md" '- 对应契约版本：`1.0`' '- 对应契约版本：`2.0`'
sub "$v/state.yaml" '  contract_version: "1.0"' '  contract_version: "2.0"'
iv "F15 Q-002 正向：契约、计划、state 的契约版本一起改成 2.0 → 通过" "$v/state.yaml" "$v" 0 "$OK_LINE" "$NG_LINE"
v=$(variant q2-cv-missing); sub "$v/task-contract.md" '> 契约版本：`1.0`
' ''
iv "F16 Q-002 反向：契约文首没有「契约版本」行" "$S" "$v" 1 "$CVHOLE" "$OK_LINE"
count "F16 恰一条" 1
v=$(variant q2-cv-outside); sub "$v/task-contract.md" '> 契约版本：`1.0`
' ''
printf '\n> 契约版本：`1.0`\n' >>"$v/task-contract.md"
iv "F17 Q-002 反向：「契约版本」行不在文首引用块（挪到文末）→ 不认（只认规范位置，不全文搜索）" "$S" "$v" 1 "$CVHOLE" "$OK_LINE"
v=$(variant q2-cv-dup); sub "$v/task-contract.md" '> 工作流版本：`2.0`' '> 工作流版本：`2.0`
> 契约版本：`1.0`'
iv "F18 Q-002 反向：文首引用块里「契约版本」有两行（歧义）" "$S" "$v" 1 'INIT_VERIFY_FAIL task-contract\.md: 「> 契约版本：」行须恰好一行，实际 2 行' "$OK_LINE"
v=$(variant q2-cv-empty); sub "$v/task-contract.md" '> 契约版本：`1.0`' '> 契约版本：'
iv "F19 Q-002 反向：「契约版本」取值为空" "$S" "$v" 1 'INIT_VERIFY_FAIL task-contract\.md: 「> 契约版本：」未载明取值' "$OK_LINE"
v=$(variant q2-pv-missing); sub "$v/batch-plan.md" '- 计划版本：`1.0`
' ''
iv "F20 Q-002 反向：计划没有「计划版本」行" "$S" "$v" 1 'INIT_VERIFY_FAIL batch-plan\.md: 「- 计划版本：」行须恰好一行，实际 0 行' "$OK_LINE"
v=$(variant q2-pv-empty); sub "$v/batch-plan.md" '- 计划版本：`1.0`' '- 计划版本：'
iv "F21 Q-002 反向：「计划版本」取值为空" "$S" "$v" 1 'INIT_VERIFY_FAIL batch-plan\.md: 「- 计划版本：」未载明取值' "$OK_LINE"
v=$(variant q2-pcv-missing); sub "$v/batch-plan.md" '- 对应契约版本：`1.0`
' ''
iv "F22 Q-002 反向：计划没有「对应契约版本」行" "$S" "$v" 1 'INIT_VERIFY_FAIL batch-plan\.md: 「- 对应契约版本：」行须恰好一行，实际 0 行' "$OK_LINE"
v=$(variant q2-pcv-empty); sub "$v/batch-plan.md" '- 对应契约版本：`1.0`' '- 对应契约版本：'
iv "F23 Q-002 反向：「对应契约版本」取值为空" "$S" "$v" 1 'INIT_VERIFY_FAIL batch-plan\.md: 「- 对应契约版本：」未载明取值' "$OK_LINE"
v=$(variant q2-tb-annot); sub "$v/task-contract.md" "$RISKLINE" "$RISKLINE
- 目标分支：main（经 PR，Create a merge commit；合并须另行授权）"
iv "F24 Q-002 正向：契约目标分支带括注说明（真实语料写法），分支名与 state 一致 → 通过" "$S" "$v" 0 "$OK_LINE" "$NG_LINE"
v=$(variant q2-tb-tick); sub "$v/task-contract.md" "$RISKLINE" "$RISKLINE"'- 目标分支：`main`'
iv "F25 Q-002 正向：目标分支带反引号排版 → 通过" "$S" "$v" 0 "$OK_LINE" "$NG_LINE"
v=$(variant q2-tb-tick-annot); sub "$v/task-contract.md" "$RISKLINE" "$RISKLINE"'- 目标分支：`main`（经 PR）'
iv "F26 Q-002 正向：反引号后跟括注 → 通过" "$S" "$v" 0 "$OK_LINE" "$NG_LINE"
v=$(variant q2-tb-none); sub "$v/task-contract.md" "$RISKLINE" "$RISKLINE
- 基线分支/提交 SHA：develop @ 0123456789abcdef0123456789abcdef01234567
- 任务分支：feat/some-other-branch"
iv "F27 Q-002 正向：契约没有「- 目标分支：」规范字段 → 目标分支与源分支都不核，正文出现别的分支名也不报" "$S" "$v" 0 "$OK_LINE" "$NG_LINE"
v=$(variant q2-tb-mismatch); sub "$v/task-contract.md" "$RISKLINE" "$RISKLINE
- 目标分支：develop"
iv "F28 Q-002 反向：契约目标分支是 develop，state 是 main" "$S" "$v" 1 "$TB" "$OK_LINE"
count "F28 恰一条" 1
v=$(variant q2-tb-annot-mismatch); sub "$v/task-contract.md" "$RISKLINE" "$RISKLINE
- 目标分支：develop（经 PR，Create a merge commit）"
iv "F29 Q-002 反向：带括注的 develop 仍判不等（括注不参与，分支名才是取值）" "$S" "$v" 1 "$TB" "$OK_LINE"
v=$(variant q2-tb-state); sub "$v/state.yaml" '  target_branch: "main"' '  target_branch: "main（经 PR）"'
iv "F30 Q-002 反向：state 自己把说明写进了分支名 → 与契约的 main 不等" "$v/state.yaml" "$T/v-q2-tb-annot" 1 'INIT_VERIFY_FAIL task\.target_branch: 与契约「目标分支」不一致：state "main（经 PR）"，契约 "main"' "$OK_LINE"
v=$(variant q2-tb-dup); sub "$v/task-contract.md" "$RISKLINE" "$RISKLINE
- 目标分支：main
- 目标分支：main"
iv "F31 Q-002 反向：契约「目标分支」有两行（歧义）" "$S" "$v" 1 'INIT_VERIFY_FAIL task-contract\.md: 「- 目标分支：」行须至多一行，实际 2 行' "$OK_LINE"
v=$(variant q2-tb-empty); sub "$v/task-contract.md" "$RISKLINE" "$RISKLINE
- 目标分支："
iv "F32 Q-002 反向：「目标分支」取值为空（未载明）" "$S" "$v" 1 'INIT_VERIFY_FAIL task-contract\.md: 「- 目标分支：」未载明分支名' "$OK_LINE"
v=$(variant q2-tb-paren); sub "$v/task-contract.md" "$RISKLINE" "$RISKLINE
- 目标分支：（待定）"
iv "F33 Q-002 反向：「目标分支」只有括注、没有分支名" "$S" "$v" 1 'INIT_VERIFY_FAIL task-contract\.md: 「- 目标分支：」未载明分支名' "$OK_LINE"
v=$(variant q2-tb-notext); sub "$v/task-contract.md" "$RISKLINE" "$RISKLINE
- 目标分支：develop
- 基线分支/提交 SHA：main @ 0123456789abcdef0123456789abcdef01234567"
iv "F34 Q-002 反向：正文别处出现 main，但「目标分支」行是 develop → 以字段行为准，报不一致（不全文搜索）" "$S" "$v" 1 "$TB" "$OK_LINE"
count "F34 恰一条" 1

# Q-003：INITIALIZED 的 evidence 须含三份资料的有效证据（恰为文件名，且文件在任务目录里）；其余条目只须非空
v=$(variant q3-extra); sub "$v/state.yaml" '      - "task-contract.md"
      - "batch-plan.md"
      - "decisions.md"' '      - "refs/zcode/task-baselines/synth-001/R1"
      - "decisions.md"
      - "feat/synth-001"
      - "task-contract.md"
      - "batch-plan.md"'
iv "F35 Q-003 正向：三份资料齐全，另有 Tree 引用与分支名，顺序任意 → 通过" "$v/state.yaml" "$v" 0 "$OK_LINE" "$NG_LINE"
v=$(variant q3-tick); sub "$v/state.yaml" "$EVDLINE" '      - "`decisions.md`"'
iv "F36 Q-003 正向：证据条目带反引号排版 → 通过" "$v/state.yaml" "$v" 0 "$OK_LINE" "$NG_LINE"
v=$(variant q3-missing); sub "$v/state.yaml" '      - "decisions.md"
' ''
iv "F37 Q-003 反向：缺 decisions.md" "$v/state.yaml" "$TD" 1 "$EVMISS：\\[decisions\\.md\\]" "$OK_LINE"
count "F37 恰一条" 1
v=$(variant q3-two-missing); sub "$v/state.yaml" '      - "batch-plan.md"
      - "decisions.md"
' ''
iv "F38 Q-003 反向：只剩 task-contract.md → 报缺两份" "$v/state.yaml" "$TD" 1 "$EVMISS：\\[batch-plan\\.md, decisions\\.md\\]" "$OK_LINE"
v=$(variant q3-empty); block "$v/state.yaml" '    evidence:' '    evidence: []'
iv "F39 Q-003 反向：evidence 为空数组 → 三份都缺" "$v/state.yaml" "$TD" 1 "$EVMISS：\\[task-contract\\.md, batch-plan\\.md, decisions\\.md\\]" "$OK_LINE"
v=$(variant q3-null); block "$v/state.yaml" '    evidence:' '    evidence: null'
iv "F40 Q-003 反向：evidence 为 null → 先被 lint 拦下（须为数组），退出 1" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL history\[0\]\.evidence: 须为数组' "$OK_LINE"
v=$(variant q3-blank); sub "$v/state.yaml" "$EVDLINE" '      - "   "'
iv "F41 Q-003 反向：条目是空白串 → 该条无效" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL history: INITIALIZED 的 evidence\[2\] 无效：须为非空字符串' "$OK_LINE"
has "F41 同时报缺 decisions.md" 'INIT_VERIFY_FAIL history: INITIALIZED 的 evidence 缺有效证据：[decisions.md]'
count "F41 两条" 2
v=$(variant q3-path); sub "$v/state.yaml" "$EVDLINE" '      - "plans/synth-001/decisions.md"'
iv "F42 Q-003 反向：写成路径不算（凭证按文件名引用）" "$v/state.yaml" "$TD" 1 "$EVMISS：\\[decisions\\.md\\]" "$OK_LINE"
v=$(variant q3-typo); sub "$v/state.yaml" "$EVDLINE" '      - "decision.md"'
iv "F43 Q-003 反向：文件名写错" "$v/state.yaml" "$TD" 1 "$EVMISS：\\[decisions\\.md\\]" "$OK_LINE"
v=$(variant q3-nofile); rm "$v/decisions.md"
iv "F44 Q-003 反向：证据列了 decisions.md，但任务目录里没有这个文件 → 证据无效" "$S" "$v" 1 'INIT_VERIFY_FAIL history: INITIALIZED 的 evidence 条目 decisions\.md 无效：任务目录里没有该文件' "$OK_LINE"
count "F44 恰一条（列了但文件不在）" 1
v=$(variant q3-nofile-contract); rm "$v/task-contract.md"
iv "F45 Q-003 反向：task-contract.md 不在 → 读不到＋证据无效" "$S" "$v" 1 'INIT_VERIFY_FAIL task-contract\.md: 读不到' "$OK_LINE"
has "F45 证据无效也报" 'INIT_VERIFY_FAIL history: INITIALIZED 的 evidence 条目 task-contract.md 无效：任务目录里没有该文件'
count "F45 两条" 2
v=$(variant q3-other); cat >>"$v/state.yaml" <<EOF
  - timestamp: "$TS2"
    actor: "zcode-command"
    action: "BATCH_IMPLEMENTING"
    description: "开工"
    evidence: []
EOF
iv "F46 Q-003 正向：非 INITIALIZED 条目的 evidence 为空 → 不受检（只核 INITIALIZED）" "$v/state.yaml" "$v" 0 "$OK_LINE" "$NG_LINE"
v=$(variant q3-num); sub "$v/state.yaml" "$EVDLINE" '      - 3'
iv "F47 Q-003 反向：条目不是字符串 → 先被 lint 拦下" "$v/state.yaml" "$TD" 1 'INIT_VERIFY_FAIL history\[0\]\.evidence: 元素须为字符串' "$OK_LINE"

# ---------- E 只读断言 ----------
echo "== E 只读断言：四个子命令跑过之后，任务目录、临时仓库、真实仓库零变化"
snap "$TD" >"$T/snap.task.before"
snap "$G" >"$T/snap.repo.before"
git -C "$REPO" status --porcelain >"$T/real.before"
git -C "$REPO" rev-parse HEAD >>"$T/real.before"
git -C "$REPO" for-each-ref >>"$T/real.before"
# 全部子命令各跑一遍（含失败路径）；退出码不关心
"$NODE" "$T/new.js" lint "$S" "$P_OPT" "$REPO" >/dev/null 2>&1
"$NODE" "$T/new.js" diff-check "$S" "$S" --expect task "$P_OPT" "$REPO" >/dev/null 2>&1
"$NODE" "$T/new.js" check-git "$S" "$REPO_OPT" "$G" "$P_OPT" "$REPO" --ref "$C0" >/dev/null 2>&1
"$NODE" "$T/new.js" "$IV" "$S" "$TD_OPT" "$TD" "$P_OPT" "$REPO" >/dev/null 2>&1
"$NODE" "$T/new.js" "$IV" "$S" "$TD_OPT" "$TD" "$P_OPT" "$REPO" "$REPO_OPT" "$G" >/dev/null 2>&1
"$NODE" "$T/new.js" "$IV" "$S" "$TD_OPT" "$TD" "$P_OPT" "$REPO" "$EI" "$REPO_OPT" "$G" >/dev/null 2>&1
"$NODE" "$T/new.js" "$IV" "$T/v-inject/state.yaml" "$TD_OPT" "$T/v-inject" "$P_OPT" "$REPO" "$REPO_OPT" "$G" >/dev/null 2>&1
"$NODE" "$T/new.js" "$IV" "$T/v-oid-zero/state.yaml" "$TD_OPT" "$T/v-oid-zero" "$P_OPT" "$REPO" "$EI" "$REPO_OPT" "$G" >/dev/null 2>&1
"$NODE" "$T/new.js" "$IV" "$T/v-broken-yaml/state.yaml" "$TD_OPT" "$T/v-broken-yaml" "$P_OPT" "$REPO" >/dev/null 2>&1
"$NODE" "$T/new.js" "$IV" "$S" "$P_OPT" "$REPO" >/dev/null 2>&1
snap "$TD" >"$T/snap.task.after"
snap "$G" >"$T/snap.repo.after"
git -C "$REPO" status --porcelain >"$T/real.after"
git -C "$REPO" rev-parse HEAD >>"$T/real.after"
git -C "$REPO" for-each-ref >>"$T/real.after"
if [[ -s "$T/snap.task.before" ]]; then ok "E01 快照已取：任务目录 $(wc -l <"$T/snap.task.before") 个文件"; else ng "E01 快照" "取不到"; fi
if cmp -s "$T/snap.task.before" "$T/snap.task.after"; then ok "E02 任务目录（state.yaml 与三份资料）逐字节零变化"; else ng "E02 任务目录" "$(diff "$T/snap.task.before" "$T/snap.task.after" | head -4 | tr '\n' ' ')"; fi
if cmp -s "$T/snap.repo.before" "$T/snap.repo.after"; then ok "E03 临时仓库（工作树、索引、引用、对象库，共 $(wc -l <"$T/snap.repo.before") 个文件）逐字节零变化"; else ng "E03 临时仓库" "$(diff "$T/snap.repo.before" "$T/snap.repo.after" | head -4 | tr '\n' ' ')"; fi
if cmp -s "$T/real.before" "$T/real.after"; then ok "E04 真实仓库：工作树状态、HEAD、引用零变化"; else ng "E04 真实仓库" "$(diff "$T/real.before" "$T/real.after" | head -4 | tr '\n' ' ')"; fi
# 源码静态断言：没有写文件的调用；git 子命令只有四个只读动词
writes=$(grep -c -E 'fs\.(writeFile|appendFile|mkdir|unlink|rename|rm|cp|copyFile|link|symlink|chmod|chown|utimes|truncate|createWriteStream|mkdtemp|open|openSync)\b|writeSync' "$T/new.js")
if [[ "$writes" = 0 ]]; then ok "E05 源码不含写文件调用（fs.write*／mkdir／unlink／rename／open 等 0 处）"; else ng "E05 源码写文件调用" "$writes 处"; fi
verbs=$(grep -o -E "git\(repo, \['[a-z-]+'" "$T/new.js" | sed -E "s/.*\['//; s/'$//" | LC_ALL=C sort -u | tr '\n' ' ')
if [[ "$verbs" = 'cat-file diff merge-base rev-parse ' ]]; then ok "E06 git 子命令只有 cat-file、diff、merge-base、rev-parse（全部只读）"; else ng "E06 git 子命令" "实际：$verbs"; fi

echo "RESULT PASS=$PASS FAIL=$FAIL DIFF=$SAME DIFF_MISMATCH=$DIFF_BAD"
if [[ "$FAIL" = 0 && "$DIFF_BAD" = 0 ]]; then rm -rf "$T"; else echo "（临时目录保留供排查：$T）"; exit 1; fi
