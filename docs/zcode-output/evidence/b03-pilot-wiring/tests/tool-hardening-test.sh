#!/usr/bin/env bash
# 校验工具加固的行为测试（质量门禁整改轮）。
#   A 差分：整改后的 fm-state.js 与整改前的入库副本（基线提交里的版本）喂同一批输入，标准输出＋标准错误＋退出码须逐一相同——
#     证明清掉静态检查问题、改为用绝对路径调用 git 之后，lint／diff-check／check-git 的既有行为（含两项 P1 的修复）没有变。
#   B 新行为（只跑整改后的工具）：找不到 git 时明确报错退出 2；PATH 里的相对路径项、无执行权限的同名文件、同名目录都会被跳过；
#     靠前的绝对路径目录里的同名可执行文件仍会被选用——这是加固的边界，如实断言。另用整改前的工具复现「相对路径项」那一种 PATH 劫持作对照。
# 用法：bash tool-hardening-test.sh [基线提交号] [整改后的 fm-state.js 路径] [仓库根]
#   基线提交号默认取整改前的 Q-105 修订提交；仓库根只用来借解析器与读取基线版本，对账用的是本脚本自建的临时 git 仓库。
#   fm-state.js 路径默认取 state-yaml-init 证据目录的正本（自本目录上两级，即 docs/zcode-output/evidence/state-yaml-init/scripts/fm-state.js）。
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
BASE=${1:-f05e784fab46ecb94ec5ab2bf70b20a6c11b0de8}
NEW=${2:-$HERE/../../state-yaml-init/scripts/fm-state.js}
REPO=${3:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}
NODE=$(command -v node)
# 旧副本在基线提交里的路径：该副本此后已从工作树删除，只从提交对象里取
TOOL_PATH=docs/zcode-output/evidence/b03-pilot-wiring/scripts/fm-state.js
T=$(mktemp -d /tmp/b03-harden-XXXXXX)
PASS=0; FAIL=0; SAME=0; DIFF_BAD=0
ok() { local label=$1; PASS=$((PASS + 1)); echo "PASS $label"; }
ng() { local label=$1 detail=$2; FAIL=$((FAIL + 1)); echo "FAIL $label :: $detail"; }
# shorten <字符数>：把每行截到指定字符数。按字符不按字节（cut -c 在本机按字节截，会把中文截成半个），且不受运行环境的 locale 影响；只用于失败时的摘要
shorten() { local n=$1; LC_ALL=C.UTF-8 sed -E 's/^(.{'"$n"'}).*$/\1…/'; }
# same <标签> <参数…>：新旧工具各跑一次，标准输出＋标准错误＋退出码合并后须完全相同。
# 未捕获异常的头部与堆栈帧因新旧代码行不同而不同（位置行、出错源码行与指示符、堆栈帧），比较前剔除；异常类型与文案、其余输出逐字节比较。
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
# expect <标签> <期望退出码> <须含（ERE，可空）> <不得含（ERE，可空）> <命令…>：单跑一个工具的断言
expect() {
  local label=$1 want=$2 must=$3 mustnot=$4; shift 4
  "$@" >"$T/out.txt" 2>&1; local got=$?
  local why=""
  if [[ "$got" != "$want" ]]; then why="exit=$got want=$want"; fi
  if [[ -n "$must" ]] && ! grep -q -E -- "$must" "$T/out.txt"; then why="$why 缺[$must]"; fi
  if [[ -n "$mustnot" ]] && grep -q -E -- "$mustnot" "$T/out.txt"; then why="$why 不得出现[$mustnot]"; fi
  if [[ -z "$why" ]]; then ok "$label"; else ng "$label" "$why :: $(head -3 "$T/out.txt" | shorten 160 | tr '\n' ' ')"; fi
}
# ran <标签> <yes|no>：上一条跑完后，假 git 的痕迹文件应当存在（yes）或不存在（no）；核对后清掉，免得下一条混用
ran() {
  local label=$1 want=$2
  local have=no
  if [[ -f "$RAN" ]]; then have=yes; fi
  if [[ "$have" = "$want" ]]; then ok "$label"; else ng "$label" "期望假 git 被执行＝$want，实际痕迹文件存在＝$have"; fi
  rm -f "$RAN"
}

echo "== 环境：临时目录 $T；Node $("$NODE" --version)；git $(git --version | cut -d' ' -f3)"
# ---------- 工具两份：整改前（基线提交的入库副本）与整改后 ----------
C=$T/corpus; mkdir -p "$C"
git -C "$REPO" show "$BASE:$TOOL_PATH" >"$T/old.js" || { echo "取不到基线版本：$BASE:$TOOL_PATH"; exit 2; }
cp "$NEW" "$T/new.js"
echo "基线提交 $BASE：整改前工具 sha256 $(sha256sum "$T/old.js" | cut -c1-64)"
echo "整改后工具 sha256 $(sha256sum "$T/new.js" | cut -c1-64)"
# ---------- 临时 git 仓库：A＝实施提交，B＝其后的代码提交，D＝其后的纯文档提交，Z＝不在目标历史内的旁支提交 ----------
G=$T/repo
git init -q -b main "$G"
git -C "$G" config user.name tester
git -C "$G" config user.email t@localhost
echo base >"$G/a.txt"
git -C "$G" add a.txt; git -C "$G" commit -q -m base; C0=$(git -C "$G" rev-parse HEAD)
git -C "$G" switch -q -c feat/p
echo v1 >"$G/src.js"; git -C "$G" add src.js; git -C "$G" commit -q -m "feat: 实施提交 A"; A=$(git -C "$G" rev-parse HEAD)
echo v2 >"$G/src.js"; git -C "$G" commit -q -am "feat: 实施之后的代码提交 B"; B=$(git -C "$G" rev-parse HEAD)
git -C "$G" switch -q --detach "$A"
echo doc >"$G/README.md"; git -C "$G" add README.md; git -C "$G" commit -q -m "docs: 实施之后的纯文档提交 D"; D=$(git -C "$G" rev-parse HEAD)
git -C "$G" switch -q --detach "$C0"
echo z >"$G/z.js"; git -C "$G" add z.js; git -C "$G" commit -q -m "chore: 旁支提交 Z"; Z=$(git -C "$G" rev-parse HEAD)
echo "提交：C0=$C0 A=$A B=$B D=$D Z=$Z"

# ---------- 语料：一份基线 state.yaml ＋ 定点变体（每处锚点须恰好出现一次，否则生成器直接报错） ----------
cat >"$T/gen.py" <<'PY'
import datetime
import sys

out_dir, c0, a, b, d, z = sys.argv[1:7]
now = datetime.datetime.now().astimezone()


def ts(minutes_ago):
    s = (now - datetime.timedelta(minutes=minutes_ago)).strftime('%Y-%m-%dT%H:%M:%S%z')
    return s[:-2] + ':' + s[-2:]


T60, T30 = ts(60), ts(30)
BASE = f'''# differential base
# second comment line
schema_version: "1.0"
task:
  id: "diff-001"
  name: "differential corpus"
  contract_version: "1.0"
  plan_version: "1.0"
  status: "IN_PROGRESS"
  risk_level: "R1"
  source_branch: "feat/d"
  target_branch: "main"
  current_batch: "B01"
  blockers: []
  next_action: "none"

batches:
  B01:
    name: "first"
    status: "IMPLEMENTED"
    dependencies: []
    git:
      baseline_commit: "{c0}"
      implementation_head: "{a}"
      validated_commit: "{a}"
      reviewed_commit: null
      merge_commit: null
    reports:
      implementation: []
      verification: []
      review: []
    quality_gates:
      implementation: "PASSED"
      verification: "PASSED"
      review: "PENDING"
      merge_approval: "PENDING"
      post_merge: "PENDING"
    blockers: []
    outstanding_issues: []
  B02:
    name: "second"
    status: "PENDING"
    dependencies: [ "B01" ]
    git: {{ baseline_commit: null, implementation_head: null, validated_commit: null, reviewed_commit: null, merge_commit: null }}
    reports: {{ implementation: [], verification: [], review: [] }}
    quality_gates: {{ implementation: "PENDING", verification: "PENDING", review: "PENDING", merge_approval: "PENDING", post_merge: "PENDING" }}
    blockers: []
    outstanding_issues: []

history:
  - timestamp: "{T60}"
    actor: "zcode-command"
    action: "INITIALIZED"
    description: "init"
    evidence: [ "task-contract.md" ]
  - timestamp: "{T30}"
    actor: "zcode-command"
    action: "BATCH_IMPLEMENTED"
    description: "implemented"
    evidence:
      - "plan.md"
      - "{a}"
'''


def rep(text, old, new):
    n = text.count(old)
    if n != 1:
        raise SystemExit(f'ANCHOR({n}): {old!r}')
    return text.replace(old, new)


def cut(text, start, end, replacement):
    """把 start 起、到 end（start 之后第一次出现）之前的内容换成 replacement。"""
    if text.count(start) != 1:
        raise SystemExit(f'ANCHOR({text.count(start)}): {start!r}')
    i = text.index(start)
    j = text.index(end, i + len(start))
    return text[:i] + replacement + text[j:]


HISTORY = '\nhistory:\n'
B01_STATUS = '    status: "IMPLEMENTED"\n'
B01_TAIL = '      post_merge: "PENDING"\n    blockers: []\n    outstanding_issues: []\n  B02:\n'  # B01 的末尾（B02 的末尾后面是空行）
B01_GIT_START = '    git:\n      baseline_commit: "' + c0 + '"\n'
B01_GATES = '    quality_gates:\n      implementation: "PASSED"\n'
B01_REPORTS = '    reports:\n      implementation: []\n      verification: []\n      review: []\n' + B01_GATES  # B01 的 reports 节＋quality_gates 节（B02 写成流式，文本不同）
B01_GIT_END = '      reviewed_commit: null\n      merge_commit: null\n' + B01_REPORTS
B01_VALIDATED = '      validated_commit: "' + a + '"\n'  # B01 独有（B02 的 validated_commit 是 null）
GIT_TAIL = '      reviewed_commit: null\n      merge_commit: null\n'
HIST_2 = ('  - timestamp: "' + T30 + '"\n    actor: "zcode-command"\n    action: "BATCH_IMPLEMENTED"\n'
          '    description: "implemented"\n    evidence:\n      - "plan.md"\n      - "' + a + '"\n')
ZERO = '0' * 40


def evidence(sha):
    return lambda s: rep(s, 'validated_commit: "' + a + '"', 'validated_commit: "' + sha + '"')


VARIANTS = [
    # ---- lint：结构、枚举、必填项、history ----
    ('top-list', lambda s: '- a\n- b\n'),
    ('top-missing-history', lambda s: s[:s.index(HISTORY)] + '\n'),
    ('schema-version', lambda s: rep(s, 'schema_version: "1.0"', 'schema_version: "1.1"')),
    ('task-not-mapping', lambda s: cut(s, 'task:\n', 'batches:\n', 'task: "str"\n')),
    ('task-missing-blockers', lambda s: rep(s, '\n  blockers: []\n', '\n')),
    ('task-status-enum', lambda s: rep(s, '  status: "IN_PROGRESS"', '  status: "BUSY"')),
    ('risk-level', lambda s: rep(s, 'risk_level: "R1"', 'risk_level: "R9"')),
    ('blockers-not-array', lambda s: rep(s, '\n  blockers: []\n', '\n  blockers: "x"\n')),
    ('task-blocked-empty', lambda s: rep(s, '  status: "IN_PROGRESS"', '  status: "BLOCKED"')),
    ('task-blocked-null', lambda s: rep(rep(s, '  status: "IN_PROGRESS"', '  status: "BLOCKED"'), '\n  blockers: []\n', '\n  blockers: null\n')),
    ('batches-empty', lambda s: cut(s, 'batches:\n', HISTORY, 'batches: {}\n')),
    ('batches-list', lambda s: cut(s, 'batches:\n', HISTORY, 'batches:\n  - x\n')),
    ('batch-key-form', lambda s: rep(s, '  B01:\n', '  B1:\n')),
    ('current-batch-undefined', lambda s: rep(s, 'current_batch: "B01"', 'current_batch: "B09"')),
    ('ready-but-batch-not-ready', lambda s: rep(s, '  status: "IN_PROGRESS"', '  status: "READY"')),
    ('in-progress-but-batch-pending', lambda s: rep(s, B01_STATUS, '    status: "PENDING"\n')),
    ('current-batch-null', lambda s: rep(s, 'current_batch: "B01"', 'current_batch: null')),
    ('merged-but-batch-open', lambda s: rep(s, '  status: "IN_PROGRESS"', '  status: "MERGED"')),
    ('b02-not-mapping', lambda s: cut(s, '  B02:\n', HISTORY, '  B02: "str"\n')),
    # ---- lint：批次内的 git／reports／quality_gates ----
    ('b01-missing-git', lambda s: cut(s, B01_GIT_START, '    reports:\n', '')),
    ('git-null', lambda s: cut(s, B01_GIT_START, '    reports:\n', '    git: null\n')),
    # git 为 null、批次与闸都没记通过：工具不会中途崩溃，能走到「git 取值为 null 不算错」那段判定（改成可选链会把它变成 undefined 而多报）
    ('git-null-observable', lambda s: rep(rep(rep(cut(s, B01_GIT_START, '    reports:\n', '    git: null\n'),
        B01_STATUS, '    status: "REWORK"\n'), '      implementation: "PASSED"\n', '      implementation: "PENDING"\n'),
        '      verification: "PASSED"\n', '      verification: "PENDING"\n')),
    ('git-missing-key', lambda s: rep(s, '      reviewed_commit: null\n      merge_commit: null\n' + B01_REPORTS, '      merge_commit: null\n' + B01_REPORTS)),
    ('git-short-sha', lambda s: rep(s, 'baseline_commit: "' + c0 + '"', 'baseline_commit: "' + c0[:-1] + '"')),
    ('git-uppercase-sha', lambda s: rep(s, 'implementation_head: "' + a + '"', 'implementation_head: "' + a.upper() + '"')),
    ('implemented-without-head', lambda s: rep(s, 'implementation_head: "' + a + '"', 'implementation_head: null')),
    ('merged-without-merge-commit', lambda s: rep(s, B01_STATUS, '    status: "MERGED"\n')),
    ('reports-null', lambda s: rep(s, B01_VALIDATED + B01_GIT_END, B01_VALIDATED + GIT_TAIL + '    reports: null\n' + B01_GATES)),
    ('reports-key-missing', lambda s: rep(s, B01_REPORTS, '    reports:\n      implementation: []\n      review: []\n' + B01_GATES)),
    ('reports-not-array', lambda s: rep(s, '      review: []\n' + B01_GATES, '      review: "x"\n' + B01_GATES)),
    ('gates-missing-post-merge', lambda s: rep(s, B01_TAIL, B01_TAIL.replace('      post_merge: "PENDING"\n', ''))),
    ('gate-enum', lambda s: rep(s, '      review: "PENDING"\n      merge_approval: "PENDING"\n' + B01_TAIL, '      review: "OK"\n      merge_approval: "PENDING"\n' + B01_TAIL)),
    ('merge-approval-enum', lambda s: rep(s, '      merge_approval: "PENDING"\n' + B01_TAIL, '      merge_approval: "YES"\n' + B01_TAIL)),
    ('gate-passed-no-commit', lambda s: rep(s, 'validated_commit: "' + a + '"', 'validated_commit: null')),
    ('approval-without-merge-commit', lambda s: rep(s, '      merge_approval: "PENDING"\n' + B01_TAIL, '      merge_approval: "APPROVED"\n' + B01_TAIL)),
    ('deps-not-array', lambda s: rep(s, '    dependencies: []\n' + B01_GIT_START, '    dependencies: "B02"\n' + B01_GIT_START)),
    ('deps-undefined-batch', lambda s: rep(s, 'dependencies: [ "B01" ]', 'dependencies: [ "B09" ]')),
    ('b01-blocked-empty', lambda s: rep(s, B01_STATUS, '    status: "BLOCKED"\n')),
    ('b01-blockers-not-array', lambda s: rep(s, B01_TAIL, B01_TAIL.replace('    blockers: []\n', '    blockers: "x"\n'))),
    ('outstanding-not-array', lambda s: rep(s, B01_TAIL, B01_TAIL.replace('    outstanding_issues: []\n', '    outstanding_issues: "x"\n'))),
    # ---- lint：history ----
    ('history-empty', lambda s: s[:s.index(HISTORY)] + '\nhistory: []\n'),
    ('history-not-array', lambda s: s[:s.index(HISTORY)] + '\nhistory: "x"\n'),
    ('history-entry-not-mapping', lambda s: rep(s, HIST_2, '  - "just a string"\n')),
    ('history-missing-key', lambda s: rep(s, '    description: "implemented"\n', '')),
    ('history-timestamp-invalid', lambda s: rep(s, '  - timestamp: "' + T30 + '"', '  - timestamp: "yesterday"')),
    ('history-decreasing', lambda s: rep(s, '  - timestamp: "' + T30 + '"', '  - timestamp: "' + ts(120) + '"')),
    ('history-future', lambda s: rep(s, '  - timestamp: "' + T30 + '"', '  - timestamp: "' + ts(-5) + '"')),
    ('history-actor-empty', lambda s: rep(s, '    actor: "zcode-command"\n    action: "BATCH_IMPLEMENTED"', '    actor: "   "\n    action: "BATCH_IMPLEMENTED"')),
    ('history-action-case', lambda s: rep(s, 'action: "BATCH_IMPLEMENTED"', 'action: "batch_implemented"')),
    ('history-description-blank', lambda s: rep(s, 'description: "implemented"', 'description: " "')),
    ('history-evidence-not-array', lambda s: rep(s, '    evidence:\n      - "plan.md"\n      - "' + a + '"\n', '    evidence: "plan.md"\n')),
    ('history-evidence-non-string', lambda s: rep(s, '      - "plan.md"\n', '      - 42\n')),
    ('many-problems', lambda s: rep(rep(rep(rep(rep(s,
        '  status: "IN_PROGRESS"', '  status: "BLOCKED"'),   # 任务 BLOCKED
        '\n  blockers: []\n', '\n'),                          # …且 blockers 键缺失
        B01_STATUS, '    status: "DONE"\n'),                 # 批次状态枚举错
        '      merge_approval: "PENDING"\n' + B01_TAIL, '      merge_approval: "YES"\n' + B01_TAIL),
        '  - timestamp: "' + T30 + '"', '  - timestamp: "yesterday"')),
    ('yaml-broken', lambda s: s + '  - [unclosed\n'),
    # ---- check-git：证据提交、实施提交、合并提交与目标的各种关系 ----
    ('git-evidence-b', evidence(b)),
    ('git-evidence-d', evidence(d)),
    ('git-evidence-side-branch', evidence(z)),
    ('git-evidence-missing', evidence(ZERO)),
    ('git-reviewed-set', lambda s: rep(s, B01_GIT_END, B01_GIT_END.replace('reviewed_commit: null', 'reviewed_commit: "' + d + '"', 1))),
    ('git-merge-not-in-main', lambda s: rep(s, '      merge_commit: null\n' + B01_REPORTS, '      merge_commit: "' + z + '"\n' + B01_REPORTS)),
    ('git-impl-side-branch', lambda s: rep(s, 'implementation_head: "' + a + '"', 'implementation_head: "' + z + '"')),
    ('git-baseline-after-impl', lambda s: rep(s, 'baseline_commit: "' + c0 + '"', 'baseline_commit: "' + b + '"')),
]
AFTER = [
    ('after-planned', lambda s: rep(s, 'next_action: "none"', 'next_action: "next"')
        + '  - timestamp: "' + ts(10) + '"\n    actor: "zcode-command"\n    action: "BATCH_VALIDATED"\n'
          '    description: "validated"\n    evidence:\n      - "page-1.md"\n'),
    ('after-unplanned', lambda s: rep(rep(s, '  status: "IN_PROGRESS"', '  status: "BLOCKED"'), '\n  blockers: []\n', '\n  blockers: [ "x" ]\n')),
    ('after-history-rewritten', lambda s: rep(s, 'description: "init"', 'description: "edited"')),
    ('after-history-shrunk', lambda s: rep(s, HIST_2, '')),
    ('after-comment-removed', lambda s: rep(s, '# differential base\n', '')),
]

names = set()


def write(name, text):
    if name in names:
        raise SystemExit('DUP ' + name)
    names.add(name)
    with open(f'{out_dir}/{name}.yaml', 'w', encoding='utf-8') as fh:
        fh.write(text)


write('base', BASE)
errors = []
for i, (name, fn) in enumerate(VARIANTS, 1):
    try:
        write(f'{i:02d}-{name}', fn(BASE))
    except SystemExit as e:  # 锚点找不到或不唯一：记下来，与其余变体的问题一起报
        errors.append(f'{name}: {e}')
for name, fn in AFTER:
    try:
        write(name, fn(BASE))
    except SystemExit as e:
        errors.append(f'{name}: {e}')
if errors:
    raise SystemExit('语料锚点有误（逐条列出）：\n  ' + '\n  '.join(errors))
print(f'语料：基线 1 份＋变体 {len(VARIANTS)} 份＋diff-check 用的改后文件 {len(AFTER)} 份')
PY
python3 -I "$T/gen.py" "$C" "$C0" "$A" "$B" "$D" "$Z" || exit 2

# ---------- A 差分：每份语料跑 lint、两个方向的 diff-check、四种 --ref 的 check-git ----------
echo "== A 差分：每份语料 7 组（lint；diff-check 基线→文件、文件→基线；check-git 的 --ref＝A／D／不存在的分支／不传）"
for f in "$C"/*.yaml; do
  n=$(basename "$f" .yaml)
  same "lint · $n" lint "$f" --parsers "$REPO"
  same "diff-check · 基线→$n" diff-check "$C/base.yaml" "$f" --expect task.status --parsers "$REPO"
  same "diff-check · $n→基线" diff-check "$f" "$C/base.yaml" --expect 'batches.*' --parsers "$REPO"
  for r in "$A" "$D" refs/heads/no-such; do
    same "check-git · $n · --ref=${r:0:8}" check-git "$f" --repo "$G" --parsers "$REPO" --ref "$r"
  done
  same "check-git · $n · 缺 --ref" check-git "$f" --repo "$G" --parsers "$REPO"
done
echo "差分比较 $SAME 组，输出与退出码不同 $DIFF_BAD 组"

# ---------- B 新行为与边界：当前目录放进一个带同名 git 的目录（模拟仓库目录里被植入可执行文件），再按条改 PATH ----------
GITDIR=$(cd "$(dirname "$(command -v git)")" && pwd)
echo "== B 新行为与边界（各条的 PATH 都以真 git 所在目录 $GITDIR 收尾）"
# 假 git：被执行时在同目录留一个痕迹文件（ran.txt，断言看它），再输出一行不是提交号的内容
FAKE=$T/fake; mkdir -p "$FAKE"
cat >"$FAKE/git" <<'FAKEGIT'
#!/bin/sh
echo ran >>"$(dirname "$0")/ran.txt"
echo not-a-sha
exit 0
FAKEGIT
chmod +x "$FAKE/git"
RAN=$FAKE/ran.txt
NOEXEC=$T/noexec; mkdir -p "$NOEXEC"; echo x >"$NOEXEC/git"
ADIR=$T/adir; mkdir -p "$ADIR/git"
S0=$(ls "$C"/[0-9][0-9]-git-reviewed-set.yaml)  # 语料文件名带序号前缀
ORIG=$PWD
cd "$FAKE" || exit 2
expect "PATH 里没有 git：报错退出 2，不给任何证据结论" 2 "找不到 git 可执行文件" "EVIDENCE|TARGET|GIT_OK" env "PATH=" "$NODE" "$T/new.js" check-git "$S0" --repo "$G" --parsers "$REPO" --ref "$A"
expect "相对路径项「.」里有同名 git：被跳过，用后面目录里的真 git" 0 "TARGET $A" "GIT_FAIL" env "PATH=.:$GITDIR" "$NODE" "$T/new.js" check-git "$S0" --repo "$G" --parsers "$REPO" --ref "$A"
ran "上一条：当前目录里的同名 git 没有被执行" no
expect "靠前目录里的 git 没有执行权限：被跳过" 0 "TARGET $A" "GIT_FAIL" env "PATH=$NOEXEC:$GITDIR" "$NODE" "$T/new.js" check-git "$S0" --repo "$G" --parsers "$REPO" --ref "$A"
ran "上一条：没有执行权限的同名文件没有被执行" no
expect "靠前目录里的 git 是个目录：被跳过" 0 "TARGET $A" "GIT_FAIL" env "PATH=$ADIR:$GITDIR" "$NODE" "$T/new.js" check-git "$S0" --repo "$G" --parsers "$REPO" --ref "$A"
ran "上一条：同名目录没有被执行" no
expect "边界：PATH 靠前的绝对路径目录里放了可执行的同名 git，仍会被选用（加固不覆盖 PATH 目录本身的可信性）" 1 "取不到提交号" "TARGET" env "PATH=$FAKE:$GITDIR" "$NODE" "$T/new.js" check-git "$S0" --repo "$G" --parsers "$REPO" --ref "$A"
ran "上一条：那个同名 git 确实被执行了" yes
expect "对照（整改前的工具）：同一 PATH 下会执行「.」里的同名 git——相对路径项的 PATH 劫持可复现" 1 "取不到提交号" "TARGET" env "PATH=.:$GITDIR" "$NODE" "$T/old.js" check-git "$S0" --repo "$G" --parsers "$REPO" --ref "$A"
ran "上一条：当前目录里的同名 git 确实被执行了" yes
cd "$ORIG" || exit 2

echo "RESULT PASS=$PASS FAIL=$FAIL DIFF=$SAME DIFF_MISMATCH=$DIFF_BAD"
if [[ "$FAIL" = 0 && "$DIFF_BAD" = 0 ]]; then rm -rf "$T"; else echo "（临时目录保留供排查：$T）"; exit 1; fi
