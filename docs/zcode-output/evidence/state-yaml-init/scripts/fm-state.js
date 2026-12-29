#!/usr/bin/env node
// fm-state.js —— 工作流任务状态文件（state.yaml）只读校验工具
//
// 用法：
//   node fm-state.js lint       <state.yaml> [--parsers <目录>]
//   node fm-state.js diff-check <before.yaml> <after.yaml> --expect <路径1,路径2,...> [--parsers <目录>]
//   node fm-state.js check-git  <state.yaml> --repo <仓库根> --ref <当前目标> [--parsers <目录>]
//   node fm-state.js init-verify <state.yaml> --task-dir <任务目录> [--repo <仓库根>] [--expect-initial] [--parsers <目录>]
//   --repo    要对账的 git 仓库根（check-git 必填；init-verify 传了才核对 baseline_tree）
//   --ref     当前目标提交（check-git 必填）：被验分支当前 HEAD 的提交号或分支名（取法如 `git -C <仓库根> rev-parse HEAD`；已合并批次传 origin/main）。
//             只认这个值，不回退到 implementation_head／merge_commit 等历史记录里的提交号；缺它直接报错（退出 2），不给 CURRENT。
//   --task-dir     V2.0 任务资料目录（init-verify 必填）：须含 task-contract.md、batch-plan.md 与 decisions.md
//   --expect-initial  init-verify 专用：另验首次初始化的初始值（/init 写完临时文件与正式文件后各跑一次）
//   --parsers 解析器查找起点目录（沿目录向上找 node_modules/.pnpm/node_modules），默认同 --repo，否则取当前目录
//
// 只读：本脚本不写 state.yaml，也不写任何别的文件；四个子命令调用的 git 子命令都是只读的（cat-file、rev-parse、merge-base、diff）。
//      history 的追加由 /impl 用 Edit 定点完成，写后再跑本脚本。
// 解析器从仓库的 pnpm 隐藏提升层借用（js-yaml 与 yaml 双引擎，交叉验证），不新增依赖。
// git：调用时用 git 可执行文件的绝对路径——启动时只在 PATH 的绝对路径目录里找（跳过空项与相对项），取第一个当前用户可执行的，
//      不交给系统按 PATH 查找；解析不到时 check-git 报错退出（退出 2）。lint 与 diff-check 不调用 git，不受影响；
//      init-verify 只在传了 --repo 且 state 有 baseline_tree 时调用 git。
//
// lint 的加性可选字段（V2.0 任务才有；键不出现＝旧文件，不报，行为与以前完全一样）：
//   task.workflow_version  出现时须为 "2.0"
//   task.revision          出现时须形如 R1（^R\d+$）
//   task.baseline_tree     出现时须为映射，且含 tree_oid（40 位小写十六进制）与 ref（字符串或 null）
//
// init-verify 的核对（V2.0 任务 state 与任务资料互核；退出码同 lint：0＝通过，1＝有不符，2＝state 解析错误或用法错误）：
//   身份  task-contract.md 文首 yaml 代码块里的 workflow_version／task_revision ↔ task.workflow_version／task.revision；
//         task-contract.md 的「- 任务 ID：」行 ↔ task.id。state 缺镜像字段按不符报（init-verify 只服务 V2.0 任务）。
//   版本  按规范字段行取值比对，不做全文搜索：task-contract.md 文首引用块「> 契约版本：」↔ task.contract_version；
//         batch-plan.md「- 计划版本：」↔ task.plan_version；batch-plan.md「- 对应契约版本：」↔ task.contract_version。
//         三行都是模板固定行，须恰好一行且取值非空。
//   分支  只在契约载明了规范字段时核：task-contract.md「- 目标分支：」至多一行，取分支名记号（到首个空白或括号为止，
//         其后是说明）↔ task.target_branch，全等比较；该行不存在则不核。契约模板没有源分支字段，source_branch 不核。
//   批次  batch-plan.md「批次总览」表的批次键与依赖 ↔ state 的批次键集合与每批依赖（按集合比，不看顺序）。
//   凭证  history 里 action 为 INITIALIZED 的条目恰好一条，其 evidence 须含 task-contract.md、batch-plan.md、decisions.md
//         三份资料的有效证据（条目恰为文件名，且文件在任务目录里）；其余条目（分支名、提交号、Tree 引用等）须非空。
//   --expect-initial  task.status 为 READY；批次总览顺序里第一个依赖为空的批次 READY、其余批次 PENDING；
//                     各批 git 五项全 null、reports 三个数组全空、quality_gates 五项全 PENDING；history 恰一条；baseline_tree 存在。
//   --repo            baseline_tree.tree_oid 在仓库里存在且是 tree 对象；ref 非 null 时须能解析到，且最终解析到的 tree
//                     与 tree_oid 全等（直指 tree 的引用即本身；经 tag／commit 间接锚定的取其 tree）。ref 为 null 时不核引用。
// 任务资料读不到、取不到或解析失败，一律记为核对不符（INIT_VERIFY_FAIL 逐行给原因），不记为解析错误。
//
// check-git 的输出与判定：
//   TARGET 行＝当前目标 SHA；每批一行 BATCH（状态与四个提交号）；每份已登记的验证／审查证据一行 EVIDENCE <批次>.<字段> <结论>（理由）。
//   CURRENT    证据提交＝当前目标，或两者树相同。
//   WHITELIST  证据提交在当前目标的历史内，且与目标只差 *.md 文件；沿用须用户批准并在 history 留痕，不是自动通过。
//   STALE      证据提交不在当前目标的历史内；或早于／不含 implementation_head（不是针对当前实施版本）；或与目标有非白名单差异。
//   UNKNOWN    无法可靠判断（如 implementation_head 不在当前目标的历史内、证据提交在仓库中不存在、--ref 取不到提交号）。
//   merge_commit 只用来核对合并事实（在不在 origin/main 的历史内），不参与证据时效的判定。
// 退出码：0＝结构与提交号核对通过（证据时效看 EVIDENCE 行，STALE／WHITELIST／UNKNOWN 不改变退出码）；1＝核对有不符；2＝用法或解析错误。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const TASK_STATUS = new Set(['PLANNING', 'PENDING_APPROVAL', 'READY', 'IN_PROGRESS', 'BLOCKED', 'READY_TO_MERGE', 'MERGED', 'CLOSED', 'CANCELLED']);
const BATCH_STATUS = new Set(['PENDING', 'READY', 'IMPLEMENTING', 'IMPLEMENTED', 'VERIFYING', 'REVIEWING', 'REWORK', 'BLOCKED', 'READY_TO_MERGE', 'MERGED', 'CLOSED', 'CANCELLED']);
const GATE_STATUS = new Set(['NOT_REQUIRED', 'PENDING', 'RUNNING', 'PASSED', 'FAILED', 'BLOCKED', 'STALE']);
const MERGE_APPROVAL = new Set(['PENDING', 'APPROVED', 'REJECTED', 'NOT_REQUIRED']);
const GIT_KEYS = ['baseline_commit', 'implementation_head', 'validated_commit', 'reviewed_commit', 'merge_commit'];
const REPORT_KEYS = ['implementation', 'verification', 'review'];
const GATE_KEYS = ['implementation', 'verification', 'review', 'post_merge'];
const HISTORY_KEYS = ['timestamp', 'actor', 'action', 'description', 'evidence'];
const SHA_RE = /^[0-9a-f]{40}$/;
const BATCH_KEY_RE = /^B\d{2,3}$/;
// V2.0 加性可选字段的形态与 init-verify 锚定的两份任务资料
const WORKFLOW_VERSION = '2.0';
const REVISION_RE = /^R\d+$/;
const INITIALIZED = 'INITIALIZED';
const INITIAL_STATUS = 'PENDING';
const CONTRACT_FILE = 'task-contract.md';
const PLAN_FILE = 'batch-plan.md';
const DECISIONS_FILE = 'decisions.md';
// INITIALIZED 凭证的 evidence 须引用的三份任务资料（按文件名，相对任务目录）
const REQUIRED_EVIDENCE = [CONTRACT_FILE, PLAN_FILE, DECISIONS_FILE];
// 纯文档白名单（D-003 首条；范围按 D-010 收紧）：只认 Markdown 文件本身，不按 plans/、docs/ 等目录放行——
// 目录里也有 .js／.sh／.json／.yaml 等会影响运行与验证的文件。要放行其他文件须走明确的文件路径白名单并单独决策。
const DOC_WHITELIST = (p) => /\.md$/i.test(p);

let findings = [];

function out(line) { console.log(line); }
function fail(msg) { console.error('fm-state: ' + msg); process.exit(2); }
function bad(where, msg) { findings.push(where + ': ' + msg); }
function summary(tag) {
  if (findings.length) { findings.forEach((f) => out(tag + '_FAIL ' + f)); out(tag + '_FAIL ' + findings.length); process.exit(1); }
  out(tag + '_OK'); process.exit(0);
}

// ---- 参数解析 ----
function parseArgs(argv) {
  // repoGiven：调用者是否显式传了 --repo（repo 本身总会被缺省成当前目录，不能拿它判断）；init-verify 据此决定要不要核对 baseline_tree
  const opt = { _: [], repo: null, repoGiven: false, expect: null, ref: null, parsers: null, taskDir: null, expectInitial: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--repo') { opt.repo = argv[++i]; opt.repoGiven = true; }
    else if (a === '--expect') opt.expect = argv[++i];
    else if (a === '--ref') opt.ref = argv[++i];
    else if (a === '--parsers') opt.parsers = argv[++i];
    else if (a === '--task-dir') opt.taskDir = argv[++i];
    else if (a === '--expect-initial') opt.expectInitial = true;
    else if (a === undefined) fail('选项缺少取值：' + a);
    else opt._.push(a);
  }
  if (!opt.repo) opt.repo = process.cwd();
  return opt;
}

// ---- 解析器装载：沿目录向上找 pnpm 隐藏提升层 ----
function loadParsers(repo) {
  const cands = [];
  let d = path.resolve(repo);
  for (let i = 0; i < 15; i++) {
    cands.push(path.join(d, 'node_modules/.pnpm/node_modules'));
    const p = path.dirname(d);
    if (p === d) break;
    d = p;
  }
  const hit = cands.find((c) => fs.existsSync(path.join(c, 'js-yaml')) && fs.existsSync(path.join(c, 'yaml')));
  if (!hit) fail('找不到 js-yaml 与 yaml（pnpm 隐藏提升层），请用 --parsers 指向含 node_modules 的目录');
  process.env.NODE_PATH = hit;
  require('node:module').Module._initPaths();
  return { jsYaml: require('js-yaml'), Yaml: require('yaml'), where: hit };
}

// ---- 解析级工具 ----
function flatten(o, pre, acc) {
  if (o === null || o === undefined) { acc[pre] = null; return; }
  if (Array.isArray(o)) {
    if (!o.length) { acc[pre] = []; return; }
    o.forEach((v, i) => flatten(v, pre + '[' + i + ']', acc));
    return;
  }
  if (typeof o === 'object') {
    const ks = Object.keys(o);
    if (!ks.length) { acc[pre] = {}; return; }
    ks.forEach((k) => flatten(o[k], pre ? pre + '.' + k : k, acc));
    return;
  }
  acc[pre] = o;
}
function stable(v) { return JSON.stringify(v, (_k, x) => (x instanceof Date ? x.toISOString() : x)); }
function dualParse(file, P) {
  const text = fs.readFileSync(file, 'utf8');
  let a; let b;
  try { a = P.jsYaml.load(text, { schema: P.jsYaml.DEFAULT_SCHEMA }); } catch (e) { fail(file + ' 解析失败（js-yaml）：' + String(e.message).split('\n')[0]); }
  try { b = P.Yaml.parse(text); } catch (e) { fail(file + ' 解析失败（yaml）：' + String(e.message).split('\n')[0]); }
  if (stable(a) !== stable(b)) fail(file + ' 双解析器结果不一致');
  return { doc: a, text };
}
function commentLines(text) { return text.split('\n').filter((l) => l.trim().startsWith('#')); }

// ---- lint ----
// 检查按节点拆成小函数，findings 的产生顺序与拆分前一致（先顶层、task、batches 及其每个批次，最后 history）。
function isMapping(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function requireKeys(where, obj, keys) { for (const k of keys) if (!(k in obj)) bad(where, '缺少键 ' + k); }
function isShaOrNull(v) { return v === null || (typeof v === 'string' && SHA_RE.test(v)); }
// 顶层：返回 false＝顶层不是映射或缺顶层键，后面的检查没有意义
function lintTop(doc) {
  if (!isMapping(doc)) { bad('$', '顶层须为映射'); return false; }
  for (const k of ['schema_version', 'task', 'batches', 'history']) if (!(k in doc)) bad('$', '缺少顶层键 ' + k);
  if (findings.length) return false;
  if (doc.schema_version !== '1.0') bad('schema_version', '须为 "1.0"');
  return true;
}
// task 节：返回 false＝task 不是映射，后面的检查要用它的字段
function lintTask(doc) {
  const t = doc.task;
  if (!t || typeof t !== 'object') { bad('task', '须为映射'); return false; }
  requireKeys('task', t, ['id', 'name', 'contract_version', 'plan_version', 'status', 'risk_level', 'source_branch', 'target_branch', 'current_batch', 'blockers', 'next_action']);
  if (!TASK_STATUS.has(t.status)) bad('task.status', '不在枚举内：' + t.status);
  if (!['R1', 'R2', 'R3'].includes(t.risk_level)) bad('task.risk_level', '不在枚举内：' + t.risk_level);
  if (!Array.isArray(t.blockers)) bad('task.blockers', '须为数组');
  if (t.status === 'BLOCKED' && !(t.blockers?.length)) bad('task.blockers', '任务 BLOCKED 时不得为空');
  lintTaskOptional(t);
  return true;
}
// V2.0 加性可选字段（不新增必填键）：键不出现＝旧文件，不报；出现即校验取值形态（显式写 null／空值也算不符，失败关闭）。
// 放在 task 检查的最后：旧文件不产生任何 finding，findings 的顺序与以前一致
function lintTaskOptional(t) {
  if ('workflow_version' in t && t.workflow_version !== WORKFLOW_VERSION) bad('task.workflow_version', '须为字符串 "2.0"（YAML 里要带引号）：' + t.workflow_version);
  if ('revision' in t && !(typeof t.revision === 'string' && REVISION_RE.test(t.revision))) bad('task.revision', '须形如 R1：' + t.revision);
  if ('baseline_tree' in t) lintBaselineTree(t.baseline_tree);
}
function isTreeOid(v) { return typeof v === 'string' && SHA_RE.test(v); }
function lintBaselineTree(bt) {
  if (!isMapping(bt)) { bad('task.baseline_tree', '须为映射'); return; }
  requireKeys('task.baseline_tree', bt, ['tree_oid', 'ref']);
  if ('tree_oid' in bt && !isTreeOid(bt.tree_oid)) bad('task.baseline_tree.tree_oid', '须为 40 位小写十六进制 tree 对象号');
  if ('ref' in bt && !(bt.ref === null || typeof bt.ref === 'string')) bad('task.baseline_tree.ref', '须为字符串或 null');
}
// batches 节：返回 false＝不是非空映射，后面的检查要按批次键逐个进行
function lintBatches(doc) {
  const bs = doc.batches;
  if (!isMapping(bs) || !Object.keys(bs).length) { bad('batches', '须为非空映射'); return false; }
  const keys = Object.keys(bs);
  keys.forEach((id) => { if (!BATCH_KEY_RE.test(id)) bad('batches.' + id, '批次键须形如 B01'); });
  lintCurrentBatch(doc, keys);
  if (['MERGED', 'CLOSED'].includes(doc.task.status)) {
    keys.forEach((id) => { if (!['MERGED', 'CANCELLED', 'CLOSED'].includes(bs[id].status)) bad('batches.' + id + '.status', '任务已 ' + doc.task.status + '，批次仍是 ' + bs[id].status); });
  }
  keys.forEach((id) => lintBatch('batches.' + id, bs[id], keys));
  return true;
}
// 任务状态与当前批次状态要对得上
function lintCurrentBatch(doc, keys) {
  const t = doc.task; const bs = doc.batches;
  if (t.current_batch !== null && !keys.includes(t.current_batch)) bad('task.current_batch', '不是已定义的批次：' + t.current_batch);
  const cur = t.current_batch !== null ? bs[t.current_batch] : null;
  if (t.status === 'READY' && cur && cur.status !== 'READY') bad('task.status', '任务 READY 时当前批次须为 READY，实际 ' + cur.status);
  if (t.status === 'IN_PROGRESS' && (!cur || !['IMPLEMENTING', 'IMPLEMENTED', 'VERIFYING', 'REVIEWING', 'REWORK', 'BLOCKED', 'READY_TO_MERGE'].includes(cur.status))) {
    bad('task.status', '任务 IN_PROGRESS 时当前批次须在执行中，实际 ' + (cur ? cur.status : '无当前批次'));
  }
}
// 单个批次：形态不对（不是映射）就不再查它的提交号与质量闸
function lintBatch(w, b, keys) {
  if (!isMapping(b)) { bad(w, '须为映射'); return; }
  requireKeys(w, b, ['name', 'status', 'dependencies', 'git', 'reports', 'quality_gates', 'blockers', 'outstanding_issues']);
  if (!BATCH_STATUS.has(b.status)) bad(w + '.status', '不在枚举内：' + b.status);
  if (!Array.isArray(b.dependencies)) bad(w + '.dependencies', '须为数组');
  else b.dependencies.forEach((d) => { if (!keys.includes(d)) bad(w + '.dependencies', '依赖了未定义的批次：' + d); });
  if (!Array.isArray(b.blockers)) bad(w + '.blockers', '须为数组');
  else if (b.status === 'BLOCKED' && !b.blockers.length) bad(w + '.blockers', '批次 BLOCKED 时不得为空');
  if (!Array.isArray(b.outstanding_issues)) bad(w + '.outstanding_issues', '须为数组');
  lintBatchGit(w, b);
  lintBatchGates(w, b);
}
function lintBatchGit(w, b) {
  for (const k of GIT_KEYS) if (!(k in (b.git || {}))) bad(w + '.git', '缺少键 ' + k);
  for (const k of GIT_KEYS) {
    // git 显式为 null 时 v 取 null（不算错）；缺键时 v 为 undefined（算错）。沿用原判定，所以这里不用可选链
    const v = b.git == null ? b.git : b.git[k];
    if (!isShaOrNull(v)) bad(w + '.git.' + k, '须为 null 或 40 位小写十六进制提交号');
  }
  if (['IMPLEMENTED', 'VERIFYING', 'REVIEWING', 'READY_TO_MERGE', 'MERGED', 'CLOSED'].includes(b.status) && !b.git.implementation_head) bad(w + '.git.implementation_head', '批次已 ' + b.status + '，实施完成提交号不得为空');
  if (['MERGED', 'CLOSED'].includes(b.status) && !b.git.merge_commit) bad(w + '.git.merge_commit', '批次已 ' + b.status + '，合并提交号不得为空');
  for (const k of REPORT_KEYS) if (!Array.isArray(b.reports?.[k])) bad(w + '.reports.' + k, '须为数组');
}
// 闸记通过时必须已登记的提交号（闸名 → git 里的键名）
const GATE_COMMIT = [['implementation', 'implementation_head'], ['verification', 'validated_commit'], ['review', 'reviewed_commit']];
function lintBatchGates(w, b) {
  const g = b.quality_gates || {};
  for (const k of GATE_KEYS) if (!(k in g)) bad(w + '.quality_gates', '缺少键 ' + k);
  for (const k of GATE_KEYS) if (!GATE_STATUS.has(g[k])) bad(w + '.quality_gates.' + k, '不在枚举内：' + g[k]);
  if (!MERGE_APPROVAL.has(g.merge_approval)) bad(w + '.quality_gates.merge_approval', '不在枚举内：' + g.merge_approval);
  // 闸记通过／批准时，对应的提交号必须已登记
  GATE_COMMIT.forEach(([gate, key]) => { if (g[gate] === 'PASSED' && !b.git[key]) bad(w + '.quality_gates.' + gate, 'PASSED 但 ' + key + ' 为空'); });
  if (g.merge_approval === 'APPROVED' && !b.git.merge_commit) bad(w + '.quality_gates.merge_approval', 'APPROVED 但 merge_commit 为空（批准后合并完才登记）');
}
function lintHistory(doc) {
  const h = doc.history;
  if (!Array.isArray(h) || !h.length) { bad('history', '须为非空数组'); return; }
  let prev = -Infinity;
  h.forEach((e, i) => {
    const w = 'history[' + i + ']';
    if (!e || typeof e !== 'object' || Array.isArray(e)) { bad(w, '须为映射'); return; }
    for (const k of HISTORY_KEYS) if (!(k in e)) bad(w, '缺少键 ' + k);
    const ms = Date.parse(e.timestamp);
    if (typeof e.timestamp !== 'string' || Number.isNaN(ms)) bad(w + '.timestamp', '不是合法 ISO-8601 时间：' + e.timestamp);
    else if (ms < prev) bad(w + '.timestamp', '早于上一条（history 须按时间只追加）');
    else if (ms > Date.now()) bad(w + '.timestamp', '晚于当前时间（须写实测时间，不估写）');
    else prev = ms;
    if (typeof e.actor !== 'string' || !e.actor.trim()) bad(w + '.actor', '不得为空');
    if (typeof e.action !== 'string' || !/^[A-Z][A-Z0-9_]*$/.test(e.action)) bad(w + '.action', '须为大写标识符：' + e.action);
    if (typeof e.description !== 'string' || !e.description.trim()) bad(w + '.description', '不得为空');
    if (!Array.isArray(e.evidence)) bad(w + '.evidence', '须为数组');
    else e.evidence.forEach((x) => { if (typeof x !== 'string') bad(w + '.evidence', '元素须为字符串'); });
  });
}
function lintState(doc) {
  if (!lintTop(doc)) return;
  if (!lintTask(doc)) return;
  if (!lintBatches(doc)) return;
  lintHistory(doc);
}

// ---- diff-check ----
// 与默认 sort 同序的显式比较函数（按 UTF-16 码元）：排序结果确定，不随运行环境的区域设置变
function byCodeUnit(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}
function diffCheck(beforeFile, afterFile, expect, P) {
  const A = dualParse(beforeFile, P); const B = dualParse(afterFile, P);
  if (findings.length) return;
  lintState(B.doc);
  const fa = {}; const fb = {};
  flatten(A.doc, '', fa); flatten(B.doc, '', fb);
  const ha = A.doc.history; const hb = B.doc.history;
  if (!Array.isArray(ha) || !Array.isArray(hb) || hb.length < ha.length) bad('history', '条数减少：' + ha.length + ' → ' + hb.length);
  else {
    for (let i = 0; i < ha.length; i++) {
      if (stable(ha[i]) !== stable(hb[i])) bad('history[' + i + ']', '旧条目被改写（history 只追加不篡改）');
    }
  }
  const ca = commentLines(A.text); const cb = commentLines(B.text);
  if (ca.length > cb.length || ca.some((l, i) => cb[i] !== l)) bad('$comments', '整行注释丢失或被改（前 ' + ca.length + ' 行，后 ' + cb.length + ' 行）');

  const want = expect.map((p) => (p.endsWith('*') ? { prefix: p.slice(0, -1), raw: p } : { prefix: null, raw: p }));
  const changed = Object.keys(fa).concat(Object.keys(fb)).filter((v, i, a) => a.indexOf(v) === i).sort(byCodeUnit)
    .filter((k) => stable(k in fa ? fa[k] : '<absent>') !== stable(k in fb ? fb[k] : '<absent>'));
  const nBefore = Array.isArray(ha) ? ha.length : 0;
  let appended = 0; const extra = []; const met = new Set();
  changed.forEach((k) => {
    const m = /^history\[(\d+)\]/.exec(k);
    if (m) {
      if (Number(m[1]) >= nBefore) appended++;
      return;
    }
    const w = want.find((x) => x.raw === k || (x.prefix && k.startsWith(x.prefix)));
    if (w) met.add(w.raw); else extra.push(k);
  });
  extra.forEach((k) => bad(k, '计划外变更：' + stable(k in fa ? fa[k] : '<absent>') + ' → ' + stable(k in fb ? fb[k] : '<absent>')));
  want.filter((x) => !met.has(x.raw)).forEach((x) => out('NOTE 计划路径实际未变化：' + x.raw));
  out('CHANGED_PATHS = ' + changed.length + '（history 新增 ' + appended + ' 条，非 history 变更 ' + (changed.length - appended) + ' 处）');
  summary('DIFF');
}

// ---- check-git ----
// git 可执行文件的绝对路径：只在 PATH 里的绝对路径目录中逐个找（空项与相对项——如「.」「bin」——一律跳过，它们随当前目录变化，是路径劫持的入口），
// 取第一个「当前用户可执行且是普通文件」的（符号链接跟随到目标再看）。调用时用这个绝对路径，不交给系统按 PATH 查找；
// 解析不到返回 null，由 git() 报错，不回退成按名字调用。PATH 目录本身是否可信不在本脚本的防护范围内。
// 普通文件？（符号链接跟随到目标再看）；文件不存在或无权访问＝否
function isRegularFile(p) {
  try {
    return fs.statSync(p).isFile();
  } catch (e) {
    return false;
  }
}
// 当前用户可执行？fs.accessSync 没有返回值：不抛异常即有权限
function canExecute(p) {
  try {
    return fs.accessSync(p, fs.constants.X_OK) === undefined;
  } catch (e) {
    return false;
  }
}
function isExecutableFile(p) { return isRegularFile(p) && canExecute(p); }
function resolveGit() {
  const name = process.platform === 'win32' ? 'git.exe' : 'git';
  const dirs = (process.env.PATH || '').split(path.delimiter);
  return dirs.filter(path.isAbsolute).map((d) => path.join(d, name)).find(isExecutableFile) || null;
}
const GIT_BIN = resolveGit();
function git(repo, args) {
  if (!GIT_BIN) fail('找不到 git 可执行文件（按 PATH 顺序没有当前用户可执行的 git），无法对账；请确认 git 已安装且在 PATH 里');
  const r = spawnSync(GIT_BIN, ['-C', repo].concat(args), { encoding: 'utf8' });
  return { status: r.status, out: (r.stdout || '').trim() };
}
function exists(repo, sha) { return git(repo, ['cat-file', '-e', sha + '^{commit}']).status === 0; }
function isAncestor(repo, a, b) { return git(repo, ['merge-base', '--is-ancestor', a, b]).status === 0; }
function short(sha) { return sha.slice(0, 8); }
const EVIDENCE_KEYS = [['validated_commit', 'verification'], ['reviewed_commit', 'review']];
// 单份证据的时效。c＝证据提交；target＝当前目标（只来自 --ref）；impl／implInTarget＝implementation_head 及其是否在当前目标的历史内。
// 前提：c、impl、target 都是仓库里存在的提交。先看血缘（证据在不在目标历史内、是不是针对当前实施版本），再看内容差异。
function evidenceState(repo, c, target, impl, implInTarget) {
  if (!isAncestor(repo, c, target)) return 'STALE（证据提交 ' + short(c) + ' 不在当前目标 ' + short(target) + ' 的历史内）';
  if (!impl) return 'UNKNOWN（未登记 implementation_head，无法确认证据针对哪一版实施）';
  if (implInTarget === false) return 'UNKNOWN（implementation_head ' + short(impl) + ' 不在当前目标 ' + short(target) + ' 的历史内，无法确认证据对应的实施版本）';
  if (!isAncestor(repo, impl, c)) return 'STALE（证据提交 ' + short(c) + ' 早于／不含 implementation_head ' + short(impl) + '，不是针对当前实施版本）';
  if (c === target) return 'CURRENT';
  const files = git(repo, ['diff', '--name-only', c, target]).out.split('\n').filter(Boolean);
  if (!files.length) return 'CURRENT（树相同）';
  if (files.every(DOC_WHITELIST)) return 'WHITELIST（与目标只差 *.md 文件 ' + files.length + ' 个；沿用须用户批准并在 history 留痕）';
  return 'STALE（与目标 differ ' + files.length + ' 个文件，含非白名单改动：' + files.filter((f) => !DOC_WHITELIST(f)).join('、') + '）';
}
// 当前目标只认调用者显式传入的 --ref：不回退到 implementation_head／merge_commit 等历史记录里的提交号，缺 --ref 直接报错，不给任何证据结论。
function checkGit(file, repo, ref, P) {
  const { doc } = dualParse(file, P);
  if (findings.length) return;
  lintState(doc);
  if (findings.length) return;
  if (!ref) fail('check-git 缺当前目标：请传 --ref <被验分支当前 HEAD 的提交号或分支名>（已合并批次传 origin/main）。不回退到 implementation_head／merge_commit 等历史记录，缺 --ref 时不给证据结论');
  const r = git(repo, ['rev-parse', '--verify', '--quiet', ref + '^{commit}']);
  const target = r.status === 0 && SHA_RE.test(r.out) ? r.out : null;
  if (target) out('TARGET ' + target + '（--ref ' + ref + '）'); else bad('--ref', '取不到提交号：' + ref);
  const tally = { CURRENT: 0, WHITELIST: 0, STALE: 0, UNKNOWN: 0 };
  Object.keys(doc.batches).forEach((id) => {
    const w = 'batches.' + id; const b = doc.batches[id]; const g = b.git;
    GIT_KEYS.forEach((k) => { if (g[k] && !exists(repo, g[k])) bad(w + '.git.' + k, '仓库中不存在该提交：' + g[k]); });
    if (g.baseline_commit && g.implementation_head && exists(repo, g.baseline_commit) && exists(repo, g.implementation_head) && !isAncestor(repo, g.baseline_commit, g.implementation_head)) bad(w + '.git.baseline_commit', '不是 implementation_head 的祖先');
    // 实施提交须在当前目标的历史内；merge_commit 只核对合并事实，不作为当前目标
    const impl = g.implementation_head;
    const implInTarget = target && impl && exists(repo, impl) ? isAncestor(repo, impl, target) : null;
    if (implInTarget === false) bad(w + '.git.implementation_head', '不在当前目标 ' + short(target) + ' 的历史内');
    if (g.merge_commit) {
      const inMain = git(repo, ['merge-base', '--is-ancestor', g.merge_commit, 'origin/main']).status === 0;
      out('MERGE ' + w + ' ' + short(g.merge_commit) + ' ' + (inMain ? 'IN origin/main' : 'NOT_IN origin/main'));
      if (!inMain) bad(w + '.git.merge_commit', '不在 origin/main 的历史内');
    }
    out('BATCH ' + w + ' status=' + b.status + ' implementation_head=' + (impl || '-') + ' validated_commit=' + (g.validated_commit || '-') + ' reviewed_commit=' + (g.reviewed_commit || '-') + ' merge_commit=' + (g.merge_commit || '-'));
    EVIDENCE_KEYS.forEach(([k]) => {
      const c = g[k];
      if (!c) return;
      let state;
      if (!target) state = 'UNKNOWN（--ref 取不到提交号，无法判断）';
      else if (!exists(repo, c)) state = 'UNKNOWN（证据提交在仓库中不存在）';
      else if (impl && !exists(repo, impl)) state = 'UNKNOWN（implementation_head 在仓库中不存在，无法确认证据对应的实施版本）';
      else state = evidenceState(repo, c, target, impl, implInTarget);
      tally[state.split('（')[0]] += 1;
      out('EVIDENCE ' + w + '.' + k + ' ' + state);
    });
  });
  out('EVIDENCE_SUMMARY CURRENT=' + tally.CURRENT + ' WHITELIST=' + tally.WHITELIST + ' STALE=' + tally.STALE + ' UNKNOWN=' + tally.UNKNOWN);
  summary('GIT');
}

// ---- init-verify ----
// V2.0 任务 state 与任务资料的只读互核。state 先过 dualParse＋lintState（有问题即止），再按身份与版本、批次、凭证三组核对；
// --expect-initial 另验初始值，--repo 另验 Tree 锚点。任务资料读不到、取不到、解析失败一律记为核对不符（不走 fail），原因逐行给出。
// 读任务目录里的一份资料（行尾统一成 \n）；读不到返回 null
function readTaskFile(taskDir, name) {
  try {
    return fs.readFileSync(path.join(taskDir, name), 'utf8').replace(/\r\n?/g, '\n');
  } catch (e) {
    return null;
  }
}
// 机器识别字段的双解析：与 dualParse 同样两个引擎交叉验证，但失败不退出——返回 null，原因写进 err.msg
function lenientDualParse(text, P, err) {
  let a; let b;
  try { a = P.jsYaml.load(text, { schema: P.jsYaml.DEFAULT_SCHEMA }); } catch (e) { err.msg = 'js-yaml：' + String(e.message).split('\n')[0]; return null; }
  try { b = P.Yaml.parse(text); } catch (e) { err.msg = 'yaml：' + String(e.message).split('\n')[0]; return null; }
  if (stable(a) !== stable(b)) { err.msg = '双解析器结果不一致'; return null; }
  return a;
}
// 契约：文首第一个 yaml 围栏块（机器识别字段）与「- 任务 ID：」行，各自核对、互不短路。返回已取到的字段（取不到的不出现）
const YAML_FENCE_RE = /(?:^|\n)```yaml[ \t]*\n([\s\S]*?)\n```/;
const TASK_ID_LINE_RE = /^- 任务 ID：(.*)$/;
// 值去首尾空白；成对反引号只是排版，去掉后再比
function plain(s) {
  const v = s.trim();
  return v.length > 1 && v.startsWith('`') && v.endsWith('`') ? v.slice(1, -1).trim() : v;
}
// 规范字段行的取值：命中行须恰好一行且去排版后非空，否则记不符并返回 undefined；调用方对 undefined 跳过比对（不重复报）
function fieldValue(file, label, lines, re) {
  const vals = lines.map((l) => re.exec(l)).filter(Boolean).map((m) => plain(m[1]));
  if (vals.length !== 1) { bad(file, '「' + label + '」行须恰好一行，实际 ' + vals.length + ' 行'); return undefined; }
  if (!vals[0]) { bad(file, '「' + label + '」未载明取值'); return undefined; }
  return vals[0];
}
// 文首引用块：文首第一组连续的「>」行（模板的文件／创建／状态／契约版本／工作流版本／修订号六行）
function headQuoteBlock(lines) {
  const i = lines.findIndex((l) => l.startsWith('>'));
  if (i < 0) return [];
  let j = i;
  while (j < lines.length && lines[j].startsWith('>')) j++;
  return lines.slice(i, j);
}
const CONTRACT_VERSION_LINE_RE = /^>\s*契约版本：(.*)$/;
// 目标分支：只在契约载明了规范字段行时核。该行至多一行（多行＝歧义）；分支名取到首个空白或括号为止，
// 其后是说明（如「main（经 PR，Create a merge commit）」），不参与比对。契约模板没有源分支字段，不做全文搜索
const TARGET_BRANCH_LINE_RE = /^- 目标分支：(.*)$/;
function branchToken(s) {
  const m = /^[^\s（）()]+/.exec(s.trim());
  return m ? plain(m[0]) : '';
}
function contractTargetBranch(text) {
  const vals = text.split('\n').map((l) => TARGET_BRANCH_LINE_RE.exec(l)).filter(Boolean).map((m) => m[1]);
  if (!vals.length) return undefined;
  if (vals.length > 1) { bad(CONTRACT_FILE, '「- 目标分支：」行须至多一行，实际 ' + vals.length + ' 行'); return undefined; }
  const name = branchToken(vals[0]);
  if (!name) { bad(CONTRACT_FILE, '「- 目标分支：」未载明分支名'); return undefined; }
  return name;
}
function contractFields(taskDir, P) {
  const text = readTaskFile(taskDir, CONTRACT_FILE);
  if (text === null) { bad(CONTRACT_FILE, '读不到（任务目录须含 ' + CONTRACT_FILE + '）'); return null; }
  const c = {};
  const m = YAML_FENCE_RE.exec(text);
  if (!m) bad(CONTRACT_FILE, '取不到机器识别字段（文首须有 yaml 代码块）');
  else {
    const err = {}; const doc = lenientDualParse(m[1], P, err);
    if (doc === null) bad(CONTRACT_FILE, '机器识别字段解析失败（' + err.msg + '）');
    else if (!isMapping(doc) || typeof doc.workflow_version !== 'string' || typeof doc.task_revision !== 'string') bad(CONTRACT_FILE, '机器识别字段须含字符串键 workflow_version 与 task_revision');
    else { c.workflow_version = doc.workflow_version; c.task_revision = doc.task_revision; }
  }
  const lines = text.split('\n');
  const ids = lines.map((l) => TASK_ID_LINE_RE.exec(l)).filter(Boolean);
  if (ids.length !== 1) bad(CONTRACT_FILE, '「- 任务 ID：」行须恰好一行，实际 ' + ids.length + ' 行');
  else c.task_id = plain(ids[0][1]);
  const cv = fieldValue(CONTRACT_FILE, '> 契约版本：', headQuoteBlock(lines), CONTRACT_VERSION_LINE_RE);
  if (cv !== undefined) c.contract_version = cv;
  const tb = contractTargetBranch(text);
  if (tb !== undefined) c.target_branch = tb;
  return c;
}
// 批次计划：「批次总览」标题下、下一个标题之前的表。按表头列名定位「批次」与「依赖」两列（列序可变）；数据行的批次键须形如 B01 且不重复；
// 依赖列「无」＝无依赖，其余按逗号／顿号／分号／斜杠／空白拆分，每个记号须是批次键，否则该批 deps 记 null（已报不符，不参与比对）
const OVERVIEW_HEADING_RE = /^#{1,6}[ \t]*(?:\d+[.、][ \t]*)?批次总览[ \t]*$/;
const HEADING_RE = /^#{1,6}[ \t]/;
const SEPARATOR_CELL_RE = /^[-: ]*$/;
const DEPS_SPLIT_RE = /[,，、;；/\s]+/;
const NO_DEPS = '无';
function cells(row) { return row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((s) => s.trim()); }
// 批次键与依赖列里的反引号只是排版，去掉后再识别
function untick(s) { return s.replaceAll('`', ''); }
function parseDeps(cell, id) {
  const s = untick(cell).trim();
  if (!s || s === NO_DEPS) return [];
  const toks = s.split(DEPS_SPLIT_RE).filter(Boolean);
  if (!toks.every((x) => BATCH_KEY_RE.test(x))) { bad(PLAN_FILE, '批次 ' + id + ' 的依赖列无法识别（须为「无」或批次键）：' + cell); return null; }
  return toks;
}
// 数据行 → { id, deps }；分隔行（|---|---|）返回 null；批次键不合形记不符并返回 null
function parsePlanRow(kId, kDep) {
  return (row) => {
    const c = cells(row);
    if (c.every((x) => SEPARATOR_CELL_RE.test(x))) return null;
    const id = untick(c[kId] || '').trim();
    if (!BATCH_KEY_RE.test(id)) { bad(PLAN_FILE, '批次总览数据行的批次键须形如 B01：' + (c[kId] || '（空）')); return null; }
    return { id, deps: parseDeps(c[kDep] || '', id) };
  };
}
function planBatches(taskDir) {
  const text = readTaskFile(taskDir, PLAN_FILE);
  if (text === null) { bad(PLAN_FILE, '读不到（任务目录须含 ' + PLAN_FILE + '）'); return null; }
  const lines = text.split('\n');
  const h = lines.findIndex((l) => OVERVIEW_HEADING_RE.test(l));
  if (h < 0) { bad(PLAN_FILE, '找不到「批次总览」标题'); return null; }
  let end = lines.length;
  for (let i = h + 1; i < lines.length; i++) { if (HEADING_RE.test(lines[i])) { end = i; break; } }
  const rows = lines.slice(h + 1, end).filter((l) => l.trim().startsWith('|'));
  if (rows.length < 2) { bad(PLAN_FILE, '批次总览下没有表（须有表头与数据行）'); return null; }
  const head = cells(rows[0]);
  const kId = head.indexOf('批次'); const kDep = head.indexOf('依赖');
  if (kId < 0 || kDep < 0) { bad(PLAN_FILE, '批次总览表头须含「批次」与「依赖」两列'); return null; }
  const plan = rows.slice(1).map(parsePlanRow(kId, kDep)).filter(Boolean);
  if (!plan.length) bad(PLAN_FILE, '批次总览表没有数据行');
  const ids = plan.map((b) => b.id);
  ids.filter((id, i) => ids.indexOf(id) !== i).forEach((id) => bad(PLAN_FILE, '批次总览里批次键重复：' + id));
  return plan;
}
// 计划版本与对应契约版本：batch-plan.md「1. 计划信息」的两行规范字段（模板固定行）。读不到时返回空对象（读不到已由 planBatches 报）
const PLAN_VERSION_LINE_RE = /^- 计划版本：(.*)$/;
const PLAN_CONTRACT_VERSION_LINE_RE = /^- 对应契约版本：(.*)$/;
function planInfo(taskDir) {
  const text = readTaskFile(taskDir, PLAN_FILE);
  const p = {};
  if (text === null) return p;
  const lines = text.split('\n');
  const pv = fieldValue(PLAN_FILE, '- 计划版本：', lines, PLAN_VERSION_LINE_RE);
  if (pv !== undefined) p.plan_version = pv;
  const cv = fieldValue(PLAN_FILE, '- 对应契约版本：', lines, PLAN_CONTRACT_VERSION_LINE_RE);
  if (cv !== undefined) p.contract_version = cv;
  return p;
}
// 取值带引号显示：类型不同（数字 1.0 与字符串 "1.0"）在消息里看得出来
function q(v) { return JSON.stringify(v); }
// 版本与分支：契约／计划的规范字段取到了值的，逐项与 state 比对（取不到的已由取值处报，这里跳过）
function checkVersions(t, c, p) {
  if (c.contract_version !== undefined && t.contract_version !== c.contract_version) bad('task.contract_version', '与契约「契约版本」不一致：state ' + q(t.contract_version) + '，契约 ' + q(c.contract_version));
  if (c.target_branch !== undefined && t.target_branch !== c.target_branch) bad('task.target_branch', '与契约「目标分支」不一致：state ' + q(t.target_branch) + '，契约 ' + q(c.target_branch));
  if (p.plan_version !== undefined && t.plan_version !== p.plan_version) bad('task.plan_version', '与批次计划「计划版本」不一致：state ' + q(t.plan_version) + '，计划 ' + q(p.plan_version));
  if (p.contract_version !== undefined && t.contract_version !== p.contract_version) bad('task.contract_version', '与批次计划「对应契约版本」不一致：state ' + q(t.contract_version) + '，计划 ' + q(p.contract_version));
}
// 身份与版本：state 须含镜像字段，且与契约机器字段、契约任务 ID、契约／计划的版本字段、契约目标分支一致（资料字段取不到的，跳过那一项，不重复报）
function checkIdentity(t, c, p) {
  const hasWv = 'workflow_version' in t; const hasRev = 'revision' in t;
  if (!hasWv) bad('task.workflow_version', '缺失（V2.0 任务 state 须镜像契约的 workflow_version）');
  if (!hasRev) bad('task.revision', '缺失（须镜像契约的 task_revision）');
  if (!c) return;
  if (hasWv && c.workflow_version !== undefined && t.workflow_version !== c.workflow_version) bad('task.workflow_version', '与契约机器字段不一致：state ' + t.workflow_version + '，契约 ' + c.workflow_version);
  if (hasRev && c.task_revision !== undefined && t.revision !== c.task_revision) bad('task.revision', '与契约机器字段 task_revision 不一致：state ' + t.revision + '，契约 ' + c.task_revision);
  if (c.task_id !== undefined && t.id !== c.task_id) bad('task.id', '与契约任务 ID 不一致：state ' + t.id + '，契约 ' + c.task_id);
  checkVersions(t, c, p);
}
// 批次：state 的批次键集合须与批次总览全等；每批依赖按集合相等（不看顺序）
function sameSet(a, b) { const s = new Set(b); return a.length === b.length && a.every((x) => s.has(x)); }
function fmtList(a) { return '[' + a.join(', ') + ']'; }
function checkBatches(doc, plan) {
  if (!plan) return;
  const bs = doc.batches; const ids = new Set(Object.keys(bs)); const planIds = new Set(plan.map((b) => b.id));
  [...ids].filter((id) => !planIds.has(id)).forEach((id) => bad('batches.' + id, '不在批次计划的批次总览里'));
  [...planIds].filter((id) => !ids.has(id)).forEach((id) => bad(PLAN_FILE, '批次 ' + id + ' 在 state 里没有对应批次'));
  plan.forEach((b) => {
    const dep = isMapping(bs[b.id]) ? bs[b.id].dependencies : undefined;
    if (b.deps !== null && Array.isArray(dep) && !sameSet(b.deps, dep)) bad('batches.' + b.id + '.dependencies', '与批次计划不一致：计划 ' + fmtList(b.deps) + '，state ' + fmtList(dep));
  });
}
// 凭证：INITIALIZED 恰好一条（lint 已保证 history 是非空数组、action 是大写标识符、evidence 是字符串数组）。
// 该条的 evidence 须含三份任务资料的有效证据：有效＝去排版后恰是资料文件名，且文件在任务目录里；
// 其余条目（分支名、提交号、Tree 引用等）只须非空。写成路径（plans/<任务名>/decisions.md）不算——凭证按文件名引用
function checkInitialized(doc, taskDir) {
  const inits = doc.history.filter((e) => e.action === INITIALIZED);
  if (inits.length !== 1) { bad('history', 'INITIALIZED 须恰好一条，实际 ' + inits.length + ' 条'); return; }
  const ev = inits[0].evidence;
  if (!Array.isArray(ev)) return;  // lint 已报
  ev.forEach((x, i) => { if (typeof x !== 'string' || !x.trim()) bad('history', 'INITIALIZED 的 evidence[' + i + '] 无效：须为非空字符串'); });
  const named = new Set(ev.filter((x) => typeof x === 'string').map((x) => plain(x)));
  const missing = REQUIRED_EVIDENCE.filter((n) => !named.has(n));
  if (missing.length) bad('history', 'INITIALIZED 的 evidence 缺有效证据：' + fmtList(missing));
  REQUIRED_EVIDENCE.filter((n) => named.has(n) && !isRegularFile(path.join(taskDir, n))).forEach((n) => bad('history', 'INITIALIZED 的 evidence 条目 ' + n + ' 无效：任务目录里没有该文件'));
}
// 首个可执行批次＝批次总览顺序里第一个依赖为空的批次（不假定是 B01）；没有计划或找不到时返回空值
function firstExecutable(plan) { return plan?.find((b) => b.deps?.length === 0); }
// --expect-initial：§3.4 全部初始值＋baseline_tree 存在
const ALL_GATE_KEYS = GATE_KEYS.concat(['merge_approval']);
function checkInitial(doc, plan) {
  const t = doc.task;
  if (t.status !== 'READY') bad('task.status', '初始须为 READY，实际 ' + t.status);
  const first = firstExecutable(plan);
  const readyId = first?.id ?? null;
  if (plan && !first) bad(PLAN_FILE, '没有依赖为空的批次，不存在首个可执行批次');
  if (t.current_batch !== readyId) bad('task.current_batch', '首个可执行批次是 ' + (readyId || '（未定）') + '，实际 ' + t.current_batch);
  Object.keys(doc.batches).forEach((id) => checkInitialBatch('batches.' + id, id, doc.batches[id], readyId));
  if (!('baseline_tree' in t)) bad('task.baseline_tree', '初始 state 须记录初始化资料 Tree 锚点');
  if (doc.history.length !== 1) bad('history', '初始 history 须恰好一条，实际 ' + doc.history.length + ' 条');
}
function checkInitialBatch(w, id, b, readyId) {
  if (!isMapping(b)) return;  // lint 已报
  const want = id === readyId ? 'READY' : INITIAL_STATUS;
  if (b.status !== want) bad(w + '.status', '初始须为 ' + want + '，实际 ' + b.status);
  if (!isMapping(b.git) || GIT_KEYS.some((k) => b.git[k] !== null)) bad(w + '.git', '初始须为映射且五项全 null');
  REPORT_KEYS.forEach((k) => { if (Array.isArray(b.reports?.[k]) && b.reports[k].length) bad(w + '.reports.' + k, '初始须为空数组'); });
  ALL_GATE_KEYS.forEach((k) => { if (b.quality_gates?.[k] !== INITIAL_STATUS) bad(w + '.quality_gates.' + k, '初始须为 PENDING（不得写 ' + b.quality_gates?.[k] + '）'); });
}
// --repo：Tree 锚点。tree_oid 须存在且是 tree 对象；ref 非 null 时须能解析到，且最终解析到的 tree 须与 tree_oid 全等
// （<ref>^{tree}：按实施方案直指 tree 的引用即本身；经 tag／commit 间接锚定的取其 tree；指向 blob 等到不了 tree 的记不符）。
// ref 为 null＝引用建立失败的降级形态，只验 tree_oid，不解析引用。
// ref 来自被校验的文件：形态先过 REF_RE（refs/ 开头、无前导短横与空白）才交给 git——否则以短横开头的取值会被 git 当成选项
// （rev-parse 有 --output=<file> 这类会写文件的选项），只读就守不住了。形态不符直接记不符，不调用 git
const REF_RE = /^refs\/[0-9A-Za-z][0-9A-Za-z/_.-]*$/;
function checkBaselineTree(t, repo) {
  if (!('baseline_tree' in t)) { out('NOTE task.baseline_tree 缺失，未做 Tree 锚点核对'); return; }
  const bt = t.baseline_tree;
  if (!isMapping(bt)) return;  // lint 已报
  if (isTreeOid(bt.tree_oid) && git(repo, ['cat-file', '-t', bt.tree_oid]).out !== 'tree') bad('task.baseline_tree.tree_oid', '仓库中不存在该 tree 对象：' + bt.tree_oid);
  if (bt.ref === null) return;
  if (typeof bt.ref !== 'string' || !REF_RE.test(bt.ref)) bad('task.baseline_tree.ref', '须为 refs/ 开头的完整引用名（只含字母、数字与 / _ . -）：' + bt.ref);
  else if (git(repo, ['rev-parse', '--verify', '--quiet', bt.ref]).status !== 0) bad('task.baseline_tree.ref', '仓库中解析不到该引用：' + bt.ref);
  else {
    const got = git(repo, ['rev-parse', '--verify', '--quiet', bt.ref + '^{tree}']);
    if (got.status !== 0) bad('task.baseline_tree.ref', '该引用解析不到 tree 对象：' + bt.ref);
    else if (got.out !== bt.tree_oid) bad('task.baseline_tree.ref', '引用解析到的 tree 与 tree_oid 不一致：引用 ' + got.out + '，tree_oid ' + bt.tree_oid);
  }
}
function initVerify(file, taskDir, repo, repoGiven, expectInitial, P) {
  if (!taskDir) fail('init-verify 须传 --task-dir <任务目录>');
  const { doc } = dualParse(file, P);  // 解析失败时 dualParse 自己报错退出（2）
  lintState(doc);
  // lint 有 finding 必须走 summary（逐行 INIT_VERIFY_FAIL＋退出 1）——不能直接 return：那样既无输出又退出 0，坏文件会被当成通过
  if (findings.length) { summary('INIT_VERIFY'); return; }
  const dir = path.resolve(taskDir);
  const contract = contractFields(dir, P);
  const plan = planBatches(dir);
  checkIdentity(doc.task, contract, planInfo(dir));
  checkBatches(doc, plan);
  checkInitialized(doc, dir);
  if (expectInitial) checkInitial(doc, plan);
  if (repoGiven) checkBaselineTree(doc.task, repo);
  if (!findings.length) {
    const first = firstExecutable(plan);
    out('INIT_VERIFY task=' + doc.task.id + ' workflow_version=' + doc.task.workflow_version + ' revision=' + doc.task.revision + ' batches=' + Object.keys(doc.batches).join(',') + ' first_executable=' + (first ? first.id : '-') + ' history=' + doc.history.length + ' expect_initial=' + (expectInitial ? 'yes' : 'no') + ' baseline_tree=' + (repoGiven ? 'checked' : 'skipped'));
  }
  summary('INIT_VERIFY');
}

// ---- 入口 ----
const opt = parseArgs(process.argv.slice(2));
opt.parsers = opt.parsers || opt.repo;
const [cmd, f1, f2] = opt._;
if (cmd === 'lint' && f1) { const P = loadParsers(opt.parsers); lintState(dualParse(f1, P).doc); out('PARSERS js-yaml + yaml（双解析一致）'); summary('LINT'); }
else if (cmd === 'diff-check' && f1 && f2 && opt.expect !== null) { const P = loadParsers(opt.parsers); diffCheck(f1, f2, opt.expect.split(',').map((s) => s.trim()).filter(Boolean), P); }
else if (cmd === 'check-git' && f1) { const P = loadParsers(opt.parsers); checkGit(f1, path.resolve(opt.repo), opt.ref, P); }
else if (cmd === 'init-verify' && f1) { const P = loadParsers(opt.parsers); initVerify(f1, opt.taskDir, path.resolve(opt.repo), opt.repoGiven, opt.expectInitial, P); }
else fail('用法见文件头注释');
