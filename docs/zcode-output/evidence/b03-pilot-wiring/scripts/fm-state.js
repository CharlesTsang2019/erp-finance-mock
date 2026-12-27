#!/usr/bin/env node
// fm-state.js —— 工作流任务状态文件（state.yaml）只读校验工具
//
// 用法：
//   node fm-state.js lint       <state.yaml> [--parsers <目录>]
//   node fm-state.js diff-check <before.yaml> <after.yaml> --expect <路径1,路径2,...> [--parsers <目录>]
//   node fm-state.js check-git  <state.yaml> --repo <仓库根> --ref <当前目标> [--parsers <目录>]
//   --repo    要对账的 git 仓库根（check-git 必填）
//   --ref     当前目标提交（check-git 必填）：被验分支当前 HEAD 的提交号或分支名（取法如 `git -C <仓库根> rev-parse HEAD`；已合并批次传 origin/main）。
//             只认这个值，不回退到 implementation_head／merge_commit 等历史记录里的提交号；缺它直接报错（退出 2），不给 CURRENT。
//   --parsers 解析器查找起点目录（沿目录向上找 node_modules/.pnpm/node_modules），默认同 --repo，否则取当前目录
//
// 只读：本脚本不写 state.yaml。history 的追加由 /impl 用 Edit 定点完成，写后再跑本脚本。
// 解析器从仓库的 pnpm 隐藏提升层借用（js-yaml 与 yaml 双引擎，交叉验证），不新增依赖。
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
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const TASK_STATUS = ['PLANNING', 'PENDING_APPROVAL', 'READY', 'IN_PROGRESS', 'BLOCKED', 'READY_TO_MERGE', 'MERGED', 'CLOSED', 'CANCELLED'];
const BATCH_STATUS = ['PENDING', 'READY', 'IMPLEMENTING', 'IMPLEMENTED', 'VERIFYING', 'REVIEWING', 'REWORK', 'BLOCKED', 'READY_TO_MERGE', 'MERGED', 'CLOSED', 'CANCELLED'];
const GATE_STATUS = ['NOT_REQUIRED', 'PENDING', 'RUNNING', 'PASSED', 'FAILED', 'BLOCKED', 'STALE'];
const MERGE_APPROVAL = ['PENDING', 'APPROVED', 'REJECTED', 'NOT_REQUIRED'];
const GIT_KEYS = ['baseline_commit', 'implementation_head', 'validated_commit', 'reviewed_commit', 'merge_commit'];
const REPORT_KEYS = ['implementation', 'verification', 'review'];
const GATE_KEYS = ['implementation', 'verification', 'review', 'post_merge'];
const HISTORY_KEYS = ['timestamp', 'actor', 'action', 'description', 'evidence'];
const SHA_RE = /^[0-9a-f]{40}$/;
const BATCH_KEY_RE = /^B\d{2,3}$/;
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
  const opt = { _: [], repo: null, expect: null, ref: null, parsers: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--repo') opt.repo = argv[++i];
    else if (a === '--expect') opt.expect = argv[++i];
    else if (a === '--ref') opt.ref = argv[++i];
    else if (a === '--parsers') opt.parsers = argv[++i];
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
  require('module').Module._initPaths();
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
function lintState(doc) {
  if (doc === null || typeof doc !== 'object' || Array.isArray(doc)) { bad('$', '顶层须为映射'); return; }
  for (const k of ['schema_version', 'task', 'batches', 'history']) if (!(k in doc)) bad('$', '缺少顶层键 ' + k);
  if (findings.length) return;
  if (doc.schema_version !== '1.0') bad('schema_version', '须为 "1.0"');

  const t = doc.task;
  if (!t || typeof t !== 'object') { bad('task', '须为映射'); return; }
  for (const k of ['id', 'name', 'contract_version', 'plan_version', 'status', 'risk_level', 'source_branch', 'target_branch', 'current_batch', 'blockers', 'next_action']) {
    if (!(k in t)) bad('task', '缺少键 ' + k);
  }
  if (!TASK_STATUS.includes(t.status)) bad('task.status', '不在枚举内：' + t.status);
  if (!['R1', 'R2', 'R3'].includes(t.risk_level)) bad('task.risk_level', '不在枚举内：' + t.risk_level);
  if (!Array.isArray(t.blockers)) bad('task.blockers', '须为数组');
  if (t.status === 'BLOCKED' && !(t.blockers && t.blockers.length)) bad('task.blockers', '任务 BLOCKED 时不得为空');

  const bs = doc.batches;
  if (!bs || typeof bs !== 'object' || Array.isArray(bs) || !Object.keys(bs).length) { bad('batches', '须为非空映射'); return; }
  const keys = Object.keys(bs);
  keys.forEach((id) => { if (!BATCH_KEY_RE.test(id)) bad('batches.' + id, '批次键须形如 B01'); });
  if (t.current_batch !== null && !keys.includes(t.current_batch)) bad('task.current_batch', '不是已定义的批次：' + t.current_batch);
  const cur = t.current_batch !== null ? bs[t.current_batch] : null;
  if (t.status === 'READY' && cur && cur.status !== 'READY') bad('task.status', '任务 READY 时当前批次须为 READY，实际 ' + cur.status);
  if (t.status === 'IN_PROGRESS' && (!cur || !['IMPLEMENTING', 'IMPLEMENTED', 'VERIFYING', 'REVIEWING', 'REWORK', 'BLOCKED', 'READY_TO_MERGE'].includes(cur.status))) {
    bad('task.status', '任务 IN_PROGRESS 时当前批次须在执行中，实际 ' + (cur ? cur.status : '无当前批次'));
  }
  if (['MERGED', 'CLOSED'].includes(t.status)) {
    keys.forEach((id) => { if (!['MERGED', 'CANCELLED', 'CLOSED'].includes(bs[id].status)) bad('batches.' + id + '.status', '任务已 ' + t.status + '，批次仍是 ' + bs[id].status); });
  }

  keys.forEach((id) => {
    const w = 'batches.' + id; const b = bs[id];
    if (!b || typeof b !== 'object' || Array.isArray(b)) { bad(w, '须为映射'); return; }
    for (const k of ['name', 'status', 'dependencies', 'git', 'reports', 'quality_gates', 'blockers', 'outstanding_issues']) if (!(k in b)) bad(w, '缺少键 ' + k);
    if (!BATCH_STATUS.includes(b.status)) bad(w + '.status', '不在枚举内：' + b.status);
    if (!Array.isArray(b.dependencies)) bad(w + '.dependencies', '须为数组');
    else b.dependencies.forEach((d) => { if (!keys.includes(d)) bad(w + '.dependencies', '依赖了未定义的批次：' + d); });
    if (!Array.isArray(b.blockers)) bad(w + '.blockers', '须为数组');
    else if (b.status === 'BLOCKED' && !b.blockers.length) bad(w + '.blockers', '批次 BLOCKED 时不得为空');
    if (!Array.isArray(b.outstanding_issues)) bad(w + '.outstanding_issues', '须为数组');
    for (const k of ['baseline_commit', 'implementation_head', 'validated_commit', 'reviewed_commit', 'merge_commit']) if (!(k in (b.git || {}))) bad(w + '.git', '缺少键 ' + k);
    for (const k of GIT_KEYS) {
      const v = b.git && b.git[k];
      if (v !== null && !(typeof v === 'string' && SHA_RE.test(v))) bad(w + '.git.' + k, '须为 null 或 40 位小写十六进制提交号');
    }
    if (['IMPLEMENTED', 'VERIFYING', 'REVIEWING', 'READY_TO_MERGE', 'MERGED', 'CLOSED'].includes(b.status) && !b.git.implementation_head) bad(w + '.git.implementation_head', '批次已 ' + b.status + '，实施完成提交号不得为空');
    if (['MERGED', 'CLOSED'].includes(b.status) && !b.git.merge_commit) bad(w + '.git.merge_commit', '批次已 ' + b.status + '，合并提交号不得为空');
    for (const k of REPORT_KEYS) if (!Array.isArray(b.reports && b.reports[k])) bad(w + '.reports.' + k, '须为数组');
    const g = b.quality_gates || {};
    for (const k of GATE_KEYS) if (!(k in g)) bad(w + '.quality_gates', '缺少键 ' + k);
    for (const k of ['implementation', 'verification', 'review', 'post_merge']) if (!GATE_STATUS.includes(g[k])) bad(w + '.quality_gates.' + k, '不在枚举内：' + g[k]);
    if (!MERGE_APPROVAL.includes(g.merge_approval)) bad(w + '.quality_gates.merge_approval', '不在枚举内：' + g.merge_approval);
    if (g.implementation === 'PASSED' && !b.git.implementation_head) bad(w + '.quality_gates.implementation', 'PASSED 但 implementation_head 为空');
    if (g.verification === 'PASSED' && !b.git.validated_commit) bad(w + '.quality_gates.verification', 'PASSED 但 validated_commit 为空');
    if (g.review === 'PASSED' && !b.git.reviewed_commit) bad(w + '.quality_gates.review', 'PASSED 但 reviewed_commit 为空');
    if (g.merge_approval === 'APPROVED' && !b.git.merge_commit) bad(w + '.quality_gates.merge_approval', 'APPROVED 但 merge_commit 为空（批准后合并完才登记）');
  });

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

// ---- diff-check ----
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
  const changed = Object.keys(fa).concat(Object.keys(fb)).filter((v, i, a) => a.indexOf(v) === i).sort()
    .filter((k) => stable(k in fa ? fa[k] : '<absent>') !== stable(k in fb ? fb[k] : '<absent>'));
  const nBefore = Array.isArray(ha) ? ha.length : 0;
  let appended = 0; const extra = []; const met = new Set();
  changed.forEach((k) => {
    const m = /^history\[(\d+)\]/.exec(k);
    if (m) { if (Number(m[1]) >= nBefore) appended++; return; }
    const w = want.find((x) => x.raw === k || (x.prefix && k.startsWith(x.prefix)));
    if (w) met.add(w.raw); else extra.push(k);
  });
  extra.forEach((k) => bad(k, '计划外变更：' + stable(k in fa ? fa[k] : '<absent>') + ' → ' + stable(k in fb ? fb[k] : '<absent>')));
  want.filter((x) => !met.has(x.raw)).forEach((x) => out('NOTE 计划路径实际未变化：' + x.raw));
  out('CHANGED_PATHS = ' + changed.length + '（history 新增 ' + appended + ' 条，非 history 变更 ' + (changed.length - appended) + ' 处）');
  summary('DIFF');
}

// ---- check-git ----
function git(repo, args) {
  const r = spawnSync('git', ['-C', repo].concat(args), { encoding: 'utf8' });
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

// ---- 入口 ----
const opt = parseArgs(process.argv.slice(2));
opt.parsers = opt.parsers || opt.repo;
const [cmd, f1, f2] = opt._;
if (cmd === 'lint' && f1) { const P = loadParsers(opt.parsers); lintState(dualParse(f1, P).doc); out('PARSERS js-yaml + yaml（双解析一致）'); summary('LINT'); }
else if (cmd === 'diff-check' && f1 && f2 && opt.expect !== null) { const P = loadParsers(opt.parsers); diffCheck(f1, f2, opt.expect.split(',').map((s) => s.trim()).filter(Boolean), P); }
else if (cmd === 'check-git' && f1) { const P = loadParsers(opt.parsers); checkGit(f1, path.resolve(opt.repo), opt.ref, P); }
else fail('用法见文件头注释');
