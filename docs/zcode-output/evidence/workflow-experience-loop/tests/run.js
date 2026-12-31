#!/usr/bin/env node
/**
 * fm-exp.js 测试：对每个夹具跑 lint，比对退出码与问题编号集合；合法夹具另比对 stats／hot 输出。
 * 用法：node tests/run.js　退出码 0＝全过，1＝有不通过。
 * 夹具与期望全部合成；临时记忆目录建在系统临时目录，跑完即删；本脚本不改任何夹具与期望文件。
 */
'use strict';

const { spawnSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SCRIPT = path.join(ROOT, 'scripts', 'fm-exp.js');
const FIXTURES = path.join(__dirname, 'fixtures');
const EXPECTED = path.join(__dirname, 'expected');
const ISSUE_LINE_RE = /^✗ (L\d+) 行([1-9]\d*)：\S/;
const LINT_OK = 'LINT_OK';
const STDERR_PREFIX = 'fm-exp: ';
/** 静态断言用：node:fs 写侧方法名表；stdout／stderr 的 write 不在 fs 上下文，不会命中。 */
const WRITE_METHODS = new Set([
  'writeFile',
  'appendFile',
  'write',
  'writev',
  'truncate',
  'ftruncate',
  'unlink',
  'rm',
  'rmdir',
  'mkdir',
  'mkdtemp',
  'rename',
  'copyFile',
  'cp',
  'symlink',
  'link',
  'chmod',
  'chown',
  'utimes',
  'futimes',
  'open',
  'opendir',
  'createWriteStream',
]);
/**
 * 捕获 fs 成员调用与 Sync 后缀调用，方法名交给 WRITE_METHODS 判定，避免超长交替正则。
 * 覆盖边界：只认字面量 fs.／fs.promises. 成员调用与 *Sync( 后缀调用；
 * 漏检：解构赋值、别名、require('node:fs').xxx 直调、shell 重定向（execSync('… > f')）；
 * 误报：fs.openSync(p,'r') 等只读调用（open／opendir 在方法表，不区分读写模式）。
 * 对脚本现有写法（const fs = require('node:fs') ＋ fs.xxxSync）够用；回归保护靠 WRITE_CALL_SAMPLES 自检样例。
 */
const CALL_RE = /\bfs(?:\.promises)?\.([A-Za-z]+)\s*\(|\b([A-Za-z]+Sync)\s*\(/g;

function findWriteCalls(source) {
  const hits = [];
  for (const match of source.matchAll(CALL_RE)) {
    const name = match[1] || match[2];
    const base = name.endsWith('Sync') ? name.slice(0, -4) : name;
    if (WRITE_METHODS.has(base)) hits.push(name);
  }
  return hits;
}

/** 自检样例（两写一读）：防日后改正则或方法表后断言空转仍报 PASS。 */
const WRITE_CALL_SAMPLES = [
  { source: "fs.writeFileSync('x', 'y');", hits: ['writeFileSync'] },
  { source: "fs.promises.writeFile('x', 'y');", hits: ['writeFile'] },
  { source: "const text = fs.readFileSync('x', 'utf8');", hits: [] },
];

function fixture(name) {
  return path.join(FIXTURES, name);
}

const LINT_CASES = [
  { name: 'valid-empty', fixture: 'valid-empty.md', exit: 0, codes: [], golden: true },
  {
    name: 'valid-full',
    fixture: 'valid-full.md',
    exit: 0,
    codes: [],
    golden: true,
    memory: ['sample-rule-a'],
    inbox: 'inbox-sample.md',
  },
  { name: 'col-count', fixture: 'col-count.md', exit: 1, codes: ['L03'] },
  { name: 'enum-invalid', fixture: 'enum-invalid.md', exit: 1, codes: ['L11', 'L20', 'L22'] },
  { name: 'evidence-empty', fixture: 'evidence-empty.md', exit: 1, codes: ['L12'] },
  { name: 'resident-over-limit', fixture: 'resident-over-limit.md', exit: 1, codes: ['L16'] },
  { name: 'active-over-limit', fixture: 'active-over-limit.md', exit: 1, codes: ['L17'] },
  { name: 'maturity-mismatch', fixture: 'maturity-mismatch.md', exit: 1, codes: ['L14'] },
  { name: 'dup-and-retired', fixture: 'dup-and-retired.md', exit: 1, codes: ['L10', 'L24'] },
  { name: 'future-date', fixture: 'future-date.md', exit: 1, codes: ['L15'] },
  { name: 'dest-format', fixture: 'dest-format.md', exit: 1, codes: ['L13'] },
  { name: 'memory-missing', fixture: 'memory-missing.md', exit: 1, codes: ['L18'], memory: [] },
  { name: 'meta-invalid', fixture: 'meta-invalid.md', exit: 1, codes: ['L01'] },
  { name: 'heading-order', fixture: 'heading-order.md', exit: 1, codes: ['L02'] },
  { name: 'finding-invalid', fixture: 'finding-invalid.md', exit: 1, codes: ['L20'] },
  { name: 'settle-invalid', fixture: 'settle-invalid.md', exit: 1, codes: ['L22'] },
  { name: 'missing-heading', fixture: 'missing-heading.md', exit: 2 },
  { name: 'meta-dup', fixture: 'meta-dup.md', exit: 1, codes: ['L01'] },
  { name: 'verified-format', fixture: 'verified-format.md', exit: 1, codes: ['L14', 'L19'] },
];
const USAGE_CASES = [
  { name: 'usage-no-args', args: [], exit: 2 },
  { name: 'usage-unknown-command', args: ['check', fixture('valid-empty.md')], exit: 2 },
  {
    name: 'usage-unknown-option',
    args: ['lint', fixture('valid-empty.md'), '--today', '2026-01-01'],
    exit: 2,
  },
  {
    name: 'usage-flag-not-allowed',
    args: ['hot', fixture('valid-empty.md'), '--inbox', 'x'],
    exit: 2,
  },
  { name: 'usage-ledger-missing', args: ['lint', fixture('no-such-file.md')], exit: 2 },
];
const META_GUARD_CASES = [
  { name: 'meta-guard-invalid', fixture: 'meta-invalid.md' },
  { name: 'meta-guard-dup', fixture: 'meta-dup.md' },
];

function emit(line) {
  process.stdout.write(line + '\n');
}

function runScript(args) {
  const result = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function withTempMemory(names, run) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fm-exp-test-'));
  names.forEach((name) => fs.writeFileSync(path.join(dir, `${name}.md`), `# ${name}\n`));
  try {
    return run(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function parseIssues(stdout) {
  const lines = stdout.split('\n').filter(Boolean);
  const summary = lines[lines.length - 1] || '';
  const body = lines.slice(0, -1);
  const malformed = body.filter((line) => !ISSUE_LINE_RE.test(line));
  const codes = [
    ...new Set(body.map((line) => ISSUE_LINE_RE.exec(line)?.[1]).filter(Boolean)),
  ].sort(compareText);
  return { summary, malformed, codes };
}

/** 字符串升序比较函数，显式给出以免依赖默认排序的隐式转换；相等返回 0。 */
function compareText(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function sorted(values) {
  return values.slice().sort(compareText);
}

function describe(values) {
  return values.join(',') || '无';
}

function checkLint(testCase) {
  const run = (memoryDir) => {
    const args = ['lint', fixture(testCase.fixture)];
    if (memoryDir) {
      args.push('--memory-dir', memoryDir);
    }
    return runScript(args);
  };
  const result = testCase.memory ? withTempMemory(testCase.memory, run) : run(null);
  const problems = [];
  if (result.status !== testCase.exit) {
    problems.push(`退出码 ${result.status}≠${testCase.exit}`);
    return problems;
  }
  if (testCase.exit === 2) {
    if (!result.stderr.startsWith(STDERR_PREFIX))
      problems.push('结构错误应写 stderr 且以 fm-exp: 起头');
    return problems;
  }
  const parsed = parseIssues(result.stdout);
  if (parsed.malformed.length) problems.push(`问题行格式不符：${parsed.malformed[0]}`);
  if (parsed.codes.join(',') !== sorted(testCase.codes).join(',')) {
    problems.push(`问题编号 ${describe(parsed.codes)}≠${describe(sorted(testCase.codes))}`);
  }
  const summary = testCase.exit === 0 ? LINT_OK : 'LINT_FAIL';
  if (!parsed.summary.startsWith(summary))
    problems.push(`汇总行「${parsed.summary}」不以 ${summary} 起头`);
  return problems;
}

function readExpected(name) {
  return fs.readFileSync(path.join(EXPECTED, name), 'utf8').replace(/\n$/, '');
}

function checkGolden(testCase) {
  const statsArgs = ['stats', fixture(testCase.fixture)];
  if (testCase.inbox) statsArgs.push('--inbox', fixture(testCase.inbox));
  const stats = runScript(statsArgs);
  const hot = runScript(['hot', fixture(testCase.fixture)]);
  if (stats.status !== 0 || hot.status !== 0) {
    return [`stats／hot 退出码 ${stats.status}／${hot.status}≠0`];
  }
  const problems = [];
  const statsText = stats.stdout.replace(/\n$/, '');
  const hotText = hot.stdout.replace(/\n$/, '');
  if (statsText !== readExpected(`${testCase.name}.stats.txt`)) {
    problems.push(`stats 输出与期望不一致：\n${statsText}`);
  }
  if (hotText !== readExpected(`${testCase.name}.hot.txt`)) {
    problems.push(`hot 输出与期望不一致：\n${hotText}`);
  }
  return problems;
}

function checkUsage(testCase) {
  const result = runScript(testCase.args);
  if (result.status !== testCase.exit) return [`退出码 ${result.status}≠${testCase.exit}`];
  if (!result.stderr.startsWith(STDERR_PREFIX)) return ['用法错误应写 stderr 且以 fm-exp: 起头'];
  return [];
}

/** 元信息守卫：元信息不合法或重复时，stats／hot 须退出 2、stderr 带前缀且 stdout 为空。 */
function checkMetaGuard(testCase) {
  const problems = [];
  ['stats', 'hot'].forEach((command) => {
    const result = runScript([command, fixture(testCase.fixture)]);
    if (result.status !== 2) {
      problems.push(`${command} 退出码 ${result.status}≠2`);
      return;
    }
    if (!result.stderr.startsWith(STDERR_PREFIX))
      problems.push(`${command} 结构错误应写 stderr 且以 fm-exp: 起头`);
    if (result.stdout !== '') problems.push(`${command} 结构错误时不应有 stdout 输出`);
  });
  return problems;
}

/** 目录内全部文件的 sha256 汇总，用来断言测试没有改动夹具与期望。 */
function treeDigest(dir) {
  const parts = [];
  const walk = (current) => {
    fs.readdirSync(current, { withFileTypes: true })
      .sort((a, b) => compareText(a.name, b.name))
      .forEach((entry) => {
        const full = path.join(current, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else {
          parts.push(crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex'));
        }
      });
  };
  walk(dir);
  return crypto.createHash('sha256').update(parts.join('\n')).digest('hex');
}

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function report(results) {
  results.forEach((result) => {
    if (result.problems.length) {
      emit(`FAIL ${result.name}`);
      result.problems.forEach((problem) => emit(`    ${problem}`));
    } else {
      emit(`PASS ${result.name}`);
    }
  });
  const passed = results.filter((result) => !result.problems.length).length;
  emit(`Tests: ${passed}/${results.length}`);
  emit(passed === results.length ? 'RESULT: ALL_PASS' : 'RESULT: HAS_FAIL');
  return passed === results.length ? 0 : 1;
}

function main() {
  const testsDir = path.join(ROOT, 'tests');
  const digestBefore = treeDigest(testsDir);
  const results = [];
  emit(`script: ${path.relative(ROOT, SCRIPT)}`);
  emit(`sha256: ${sha256(SCRIPT)}`);
  emit(`node: ${process.version}`);
  LINT_CASES.forEach((testCase) => {
    let problems = checkLint(testCase);
    if (!problems.length && testCase.golden) problems = checkGolden(testCase);
    results.push({ name: testCase.name, problems });
  });
  USAGE_CASES.forEach((testCase) => {
    results.push({ name: testCase.name, problems: checkUsage(testCase) });
  });
  META_GUARD_CASES.forEach((testCase) => {
    results.push({ name: testCase.name, problems: checkMetaGuard(testCase) });
  });
  const unchanged = treeDigest(testsDir) === digestBefore;
  results.push({
    name: 'read-only（夹具与期望文件跑前跑后 sha256 一致）',
    problems: unchanged ? [] : ['测试改动了 tests/ 目录下的文件'],
  });
  const writeCalls = findWriteCalls(fs.readFileSync(SCRIPT, 'utf8'));
  const sourceProblems = writeCalls.length
    ? [`脚本源码含疑似写文件调用：${writeCalls.join('、')}`]
    : [];
  WRITE_CALL_SAMPLES.forEach((sample) => {
    const hits = findWriteCalls(sample.source);
    if (hits.join(',') !== sample.hits.join(',')) {
      sourceProblems.push(
        `静态断言自检样例不符：「${sample.source}」期望 ${
          sample.hits.join(',') || '无命中'
        }，实际 ${hits.join(',') || '无命中'}`,
      );
    }
  });
  results.push({
    name: 'read-only-source（脚本源码静态扫描无写文件调用）',
    problems: sourceProblems,
  });
  process.exit(report(results));
}

main();
