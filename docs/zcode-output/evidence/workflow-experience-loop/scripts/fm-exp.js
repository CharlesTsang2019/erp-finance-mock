#!/usr/bin/env node
/**
 * fm-exp.js —— 经验账本只读校验工具（无依赖，Node ≥ 22；不写任何文件）。
 *
 * 用法：
 *   node fm-exp.js lint <账本> [--memory-dir <记忆目录>]
 *   node fm-exp.js stats <账本> [--inbox <收件箱>]
 *   node fm-exp.js hot <账本>
 * 退出码：0＝通过；1＝lint 有未通过项；2＝用法错误或账本结构错误。
 *
 * 账本格式：一行一条；单元格内不换行、不使用竖线；列数与表头一致。
 * 问题行格式：✗ <编号> 行<N>：<说明>；同一行同一编号的多条说明合并成一行。
 * L10 只管条目表自身的编号格式与重复；「退役编号不得仍在条目表」由 L24 在退役表行上报。
 * 「自上次复盘起」＝日期严格晚于「上次复盘」的日期（上次复盘为「无」时取全部行）。
 * L19 校验验证记录片段格式；非法片段不参与 L14 计数。元信息行重复时取值保留首现，L01 报错。
 * stats／hot 输出前先过元信息预检（口径同 L01），不过按结构错误退出 2，不输出任何内容。
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const EXIT_LINT = 1;
const EXIT_USAGE = 2;
const RETRO_CAUSE_TIMES = 2;
const RETRO_TASK_COUNT = 5;

const SECTION_ORDER = ['条目', '流程性发现', '结算记录', '流程修订记录', '退役'];
const TABLE_HEADERS = {
  条目: [
    '编号',
    '标题',
    '类型',
    '成熟度',
    '触发与适用边界',
    '去向',
    '证据',
    '验证记录',
    '最近验证',
  ],
  流程性发现: ['日期', '任务', '根因类别', '摘要', '关联条目'],
  结算记录: ['日期', '任务', '批次', '新增', '晋升', '退役', '被引用', '复盘触发'],
  流程修订记录: ['日期', '任务', '改了什么', '依据条目', '批准'],
  退役: ['编号', '标题', '退役日期', '原因'],
};
const ENTRY = {
  id: 0,
  title: 1,
  type: 2,
  maturity: 3,
  trigger: 4,
  dest: 5,
  evidence: 6,
  verified: 7,
  last: 8,
};
const FINDING = { date: 0, cause: 2, link: 4 };
const SETTLE = { date: 0, task: 1, counts: [3, 4, 5, 6], trigger: 7 };
const SETTLE_COUNT_NAMES = ['新增', '晋升', '退役', '被引用'];
const RETIRE = { id: 0, date: 2 };
const SECTION = {
  entries: '条目',
  findings: '流程性发现',
  settlements: '结算记录',
  retired: '退役',
};

const TYPES = new Set(['事实', '规则', '流程', '陷阱']);
const MATURITY = new Set(['S1', 'S2', 'S3', 'S4']);
const GOOD_TASKS_REQUIRED = { S1: 0, S2: 1, S3: 2, S4: 2 };
const ROOT_CAUSES = new Set(['方案缺口', '规则缺失', '闸漏放', '工具陷阱', '模型能力']);
const DEST_PREFIXES = ['记忆', 'AGENTS.md', '技能', '脚本', '钩子', '命令'];
const RESIDENT_PREFIXES = ['记忆', 'AGENTS.md'];
const S4_DEST_PREFIXES = ['脚本', '钩子', '技能'];
const RECORD_ONLY = '仅记录';
const NO_LEDGER = '账本不存在';
const NONE = '无';
const NEVER = '-';
const LINK_FREE_VALUES = new Set([NONE, NO_LEDGER]);
const MEMORY_PREFIX = '记忆:';
const FORCE_MARK = '（需强制化）';
const USAGE = '用法：fm-exp.js lint|stats|hot <账本>（lint 可带 --memory-dir，stats 可带 --inbox）';

const HEADING_RE = /^## (.+)$/;
const SEPARATOR_CELL_RE = /^:?-+:?$/;
const ENTRY_ID_RE = /^E-\d{3}$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DEST_RE = /^(仅记录|(记忆|AGENTS\.md|技能|脚本|钩子|命令):.+)$/;
const LINK_RE = /^(无|账本不存在|E-\d{3})(（需强制化）)?$/;
const REVIEW_RE = /^(\d{4}-\d{2}-\d{2})／(.+)$/;
const POSITIVE_INT_RE = /^[1-9]\d*$/;
const NON_NEGATIVE_INT_RE = /^\d+$/;
const VERIFIED_ITEM_RE = /^(.+?)[:：]\s*([好坏])$/;
const META_REVIEW_RE = /^- 上次复盘[:：](.*)$/;
const META_RESIDENT_RE = /^- 常驻规则上限[:：](.*)$/;
const META_ACTIVE_RE = /^- 活动条目上限[:：](.*)$/;
const COMMAND_FLAGS = { lint: ['--memory-dir'], stats: ['--inbox'], hot: [] };
const FLAG_KEYS = { '--memory-dir': 'memoryDir', '--inbox': 'inbox' };

function emit(line) {
  process.stdout.write(line + '\n');
}

function stopUsage(message) {
  process.stderr.write('fm-exp: ' + message + '\n');
  process.exit(EXIT_USAGE);
}

function readText(file) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch (error) {
    return stopUsage(`读不到文件 ${file}（${error.code || error.message}）`);
  }
}

function readLines(file) {
  return readText(file).replaceAll('\r\n', '\n').split('\n');
}

function pad2(value) {
  return String(value).padStart(2, '0');
}

function localToday() {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

/** 解析 YYYY-MM-DD；格式对但不是真实日历日期（如 2026-02-30）也算不合法。 */
function parseDate(value) {
  const match = DATE_RE.exec(value);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  const sameDay =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return sameDay ? value : null;
}

function isValidDate(value) {
  return parseDate(value) !== null;
}

// ---------- 解析 ----------

function splitRow(line) {
  const inner = line.replace(/^\|/, '').replace(/\|$/, '');
  return inner.split('|').map((cell) => cell.trim());
}

function isSeparatorRow(line) {
  const cells = splitRow(line);
  return cells.length > 0 && cells.every((cell) => SEPARATOR_CELL_RE.test(cell));
}

function setMeta(meta, key, lineKey, label, value, number) {
  if (meta[key] === null) {
    meta[key] = value;
    meta[lineKey] = number;
  } else {
    meta.duplicates.push({ label, line: number, firstLine: meta[lineKey] });
  }
}

function readMetaLine(line, number, meta) {
  const review = META_REVIEW_RE.exec(line);
  const resident = META_RESIDENT_RE.exec(line);
  const active = META_ACTIVE_RE.exec(line);
  if (review) {
    setMeta(meta, 'lastReview', 'lastReviewLine', '上次复盘', review[1].trim(), number);
  } else if (resident) {
    setMeta(meta, 'residentLimit', 'residentLine', '常驻规则上限', resident[1].trim(), number);
  } else if (active) {
    setMeta(meta, 'activeLimit', 'activeLine', '活动条目上限', active[1].trim(), number);
  }
}

function appendTableLine(section, line, number) {
  if (section.header === null) {
    section.header = splitRow(line);
    section.headerLine = number;
  } else if (!section.separatorSeen && isSeparatorRow(line)) {
    section.separatorSeen = true;
  } else {
    section.rows.push({ line: number, cells: splitRow(line) });
  }
}

function parseLedger(file) {
  const meta = {
    lastReview: null,
    lastReviewLine: 1,
    residentLimit: null,
    residentLine: 1,
    activeLimit: null,
    activeLine: 1,
    duplicates: [],
  };
  const sections = [];
  let current = null;
  readLines(file).forEach((raw, index) => {
    const number = index + 1;
    const line = raw.trim();
    const heading = HEADING_RE.exec(line);
    if (heading) {
      current = {
        name: heading[1].trim(),
        line: number,
        header: null,
        headerLine: number,
        separatorSeen: false,
        rows: [],
      };
      sections.push(current);
    } else if (current === null) {
      readMetaLine(line, number, meta);
    } else if (line.startsWith('|')) {
      appendTableLine(current, line, number);
    }
  });
  return { file, meta, sections };
}

function knownSections(ledger) {
  return ledger.sections.filter((section) => SECTION_ORDER.includes(section.name));
}

function sectionOf(ledger, name) {
  return ledger.sections.find((section) => section.name === name);
}

/** 列数与表头一致的数据行；列数不符的行只由 L03 上报，不再参与逐行检查。 */
function wellFormed(section) {
  return section.rows.filter((row) => row.cells.length === section.header.length);
}

function cellsOf(ledger, name) {
  return wellFormed(sectionOf(ledger, name)).map((row) => row.cells);
}

function sameHeader(actual, expected) {
  return (
    actual.length === expected.length && actual.every((cell, index) => cell === expected[index])
  );
}

function validateStructure(ledger) {
  const known = knownSections(ledger);
  const names = new Set(known.map((section) => section.name));
  const missing = SECTION_ORDER.filter((name) => !names.has(name));
  if (missing.length) {
    stopUsage(`缺少二级标题「${missing.join('／')}」（账本结构错误）`);
  }
  if (known.length !== SECTION_ORDER.length) {
    stopUsage('五个二级标题须各出现一次，现有重复（账本结构错误）');
  }
  known.forEach((section) => {
    const expected = TABLE_HEADERS[section.name];
    if (section.header === null || !section.separatorSeen) {
      stopUsage(`「${section.name}」缺少表格表头或表头分隔行（账本结构错误）`);
    }
    if (!sameHeader(section.header, expected)) {
      stopUsage(`「${section.name}」表头应为「${expected.join('｜')}」（账本结构错误）`);
    }
  });
}

// ---------- lint ----------

function addIssue(issues, code, line, message) {
  const existing = issues.find((item) => item.code === code && item.line === line);
  if (existing) {
    existing.message += '；' + message;
  } else {
    issues.push({ code, line, message });
  }
}

function reviewProblem(value) {
  if (value === null) {
    return '缺少「上次复盘」行';
  }
  if (value === NONE) {
    return null;
  }
  const match = REVIEW_RE.exec(value);
  if (!match || !isValidDate(match[1])) {
    return `「上次复盘」须为「无」或「YYYY-MM-DD／任务名」，现为「${value}」`;
  }
  return null;
}

function limitProblem(value, label) {
  if (value === null) {
    return `缺少「${label}」行`;
  }
  return POSITIVE_INT_RE.test(value) ? null : `「${label}」须为正整数，现为「${value}」`;
}

function checkMeta(ledger, issues) {
  const { meta } = ledger;
  const review = reviewProblem(meta.lastReview);
  if (review) {
    addIssue(issues, 'L01', meta.lastReviewLine, review);
  }
  const resident = limitProblem(meta.residentLimit, '常驻规则上限');
  if (resident) {
    addIssue(issues, 'L01', meta.residentLine, resident);
  }
  const active = limitProblem(meta.activeLimit, '活动条目上限');
  if (active) {
    addIssue(issues, 'L01', meta.activeLine, active);
  }
  meta.duplicates.forEach((dup) => {
    addIssue(
      issues,
      'L01',
      dup.line,
      `「${dup.label}」重复（首现行 ${dup.firstLine}），取值保留首现`,
    );
  });
}

/** stats／hot 元信息预检：口径同 L01；不过按结构错误退出 2，不输出任何内容。 */
function validateMeta(ledger) {
  const { meta } = ledger;
  const problems = [
    reviewProblem(meta.lastReview),
    limitProblem(meta.residentLimit, '常驻规则上限'),
    limitProblem(meta.activeLimit, '活动条目上限'),
  ].filter(Boolean);
  meta.duplicates.forEach((dup) => {
    problems.push(`「${dup.label}」重复（首现行 ${dup.firstLine}）`);
  });
  if (problems.length) {
    stopUsage(`${problems.join('；')}（账本结构错误）`);
  }
}

function checkHeadingOrder(ledger, issues) {
  const misplaced = knownSections(ledger).find(
    (section, index) => section.name !== SECTION_ORDER[index],
  );
  if (misplaced) {
    addIssue(issues, 'L02', misplaced.line, `二级标题顺序不符，应为 ${SECTION_ORDER.join('／')}`);
  }
}

function checkColumnCounts(ledger, issues) {
  knownSections(ledger).forEach((section) => {
    section.rows.forEach((row) => {
      if (row.cells.length !== section.header.length) {
        addIssue(issues, 'L03', row.line, `列数 ${row.cells.length}≠表头 ${section.header.length}`);
      }
    });
  });
}

/** 验证记录单元格：「任务名:好／坏」用「；」分隔；「-」表示尚无验证。 */
function verifiedItems(text) {
  if (!text || text === NEVER) {
    return [];
  }
  return text
    .split(/[；;]\s*/)
    .map((item) => VERIFIED_ITEM_RE.exec(item.trim()))
    .filter(Boolean)
    .map((match) => ({ task: match[1].trim(), good: match[2] === '好' }));
}

/** L19：验证记录片段格式；「-」或空＝尚无验证，空片段忽略，非法片段逐个上报。 */
function verifiedFormatProblem(text) {
  if (!text || text === NEVER) {
    return null;
  }
  const bad = text
    .split(/[；;]\s*/)
    .map((item) => item.trim())
    .filter((item) => item && !VERIFIED_ITEM_RE.test(item));
  return bad.length ? `验证记录片段「${bad.join('」「')}」须为「任务名:好／坏」` : null;
}

function destStartsWith(dest, prefixes) {
  return prefixes.some((prefix) => dest.startsWith(prefix + ':'));
}

function maturityProblem(maturity, verified, dest) {
  const goodTasks = new Set(
    verifiedItems(verified)
      .filter((item) => item.good)
      .map((item) => item.task),
  );
  const required = GOOD_TASKS_REQUIRED[maturity] || 0;
  if (goodTasks.size < required) {
    return `成熟度 ${maturity} 须有 ${required} 个不同任务记「好」，现有 ${goodTasks.size} 个`;
  }
  if (maturity === 'S4' && !destStartsWith(dest, S4_DEST_PREFIXES)) {
    return 'S4 的去向须为脚本／钩子／技能';
  }
  return null;
}

function lastVerifiedProblem(value) {
  if (value === NEVER) {
    return null;
  }
  if (!isValidDate(value)) {
    return `最近验证「${value}」须为「-」或 YYYY-MM-DD`;
  }
  return value > localToday() ? `最近验证「${value}」晚于今天` : null;
}

function checkEntryRow(row, seen, issues) {
  const cells = row.cells;
  const id = cells[ENTRY.id];
  if (!ENTRY_ID_RE.test(id)) {
    addIssue(issues, 'L10', row.line, `编号「${id}」须形如 E-三位数字`);
  } else if (seen.has(id)) {
    addIssue(issues, 'L10', row.line, `编号 ${id} 重复`);
  } else {
    seen.add(id);
  }
  if (!TYPES.has(cells[ENTRY.type])) {
    addIssue(issues, 'L11', row.line, `类型「${cells[ENTRY.type]}」不在枚举内`);
  }
  if (!MATURITY.has(cells[ENTRY.maturity])) {
    addIssue(
      issues,
      'L11',
      row.line,
      `成熟度「${cells[ENTRY.maturity]}」不在枚举内（只允许 S1～S4）`,
    );
  }
  if (!cells[ENTRY.evidence]) {
    addIssue(issues, 'L12', row.line, '证据为空');
  }
  if (!DEST_RE.test(cells[ENTRY.dest])) {
    addIssue(issues, 'L13', row.line, `去向「${cells[ENTRY.dest]}」格式不合法`);
  }
  const verifiedFormat = verifiedFormatProblem(cells[ENTRY.verified]);
  if (verifiedFormat) {
    addIssue(issues, 'L19', row.line, verifiedFormat);
  }
  const maturity = maturityProblem(cells[ENTRY.maturity], cells[ENTRY.verified], cells[ENTRY.dest]);
  if (maturity) {
    addIssue(issues, 'L14', row.line, maturity);
  }
  const last = lastVerifiedProblem(cells[ENTRY.last]);
  if (last) {
    addIssue(issues, 'L15', row.line, last);
  }
}

function checkEntries(section, issues) {
  const seen = new Set();
  wellFormed(section).forEach((row) => checkEntryRow(row, seen, issues));
}

function isResident(dest) {
  return destStartsWith(dest, RESIDENT_PREFIXES);
}

function checkLimits(ledger, issues) {
  const { meta } = ledger;
  const section = sectionOf(ledger, SECTION.entries);
  if (POSITIVE_INT_RE.test(meta.residentLimit || '')) {
    const resident = wellFormed(section).filter((row) => isResident(row.cells[ENTRY.dest])).length;
    if (resident > Number(meta.residentLimit)) {
      addIssue(
        issues,
        'L16',
        meta.residentLine,
        `常驻规则 ${resident} 条，超过上限 ${meta.residentLimit}`,
      );
    }
  }
  if (POSITIVE_INT_RE.test(meta.activeLimit || '')) {
    if (section.rows.length > Number(meta.activeLimit)) {
      addIssue(
        issues,
        'L17',
        meta.activeLine,
        `活动条目 ${section.rows.length} 条，超过上限 ${meta.activeLimit}`,
      );
    }
  }
}

function checkMemoryFiles(section, memoryDir, issues) {
  wellFormed(section).forEach((row) => {
    const dest = row.cells[ENTRY.dest];
    if (!dest.startsWith(MEMORY_PREFIX)) {
      return;
    }
    const name = dest.slice(MEMORY_PREFIX.length);
    if (!fs.existsSync(path.join(memoryDir, `${name}.md`))) {
      addIssue(issues, 'L18', row.line, `记忆文件不存在：${name}.md`);
    }
  });
}

function linkProblem(link, knownIds) {
  const match = LINK_RE.exec(link);
  if (!match) {
    return `关联条目「${link}」须为「无」「账本不存在」或已存在的 E 编号，可带「${FORCE_MARK}」`;
  }
  const known = LINK_FREE_VALUES.has(match[1]) || knownIds.has(match[1]);
  return known ? null : `关联条目 ${match[1]} 不在条目表`;
}

function checkFindings(section, knownIds, issues) {
  wellFormed(section).forEach((row) => {
    const cells = row.cells;
    if (!isValidDate(cells[FINDING.date])) {
      addIssue(issues, 'L20', row.line, `日期「${cells[FINDING.date]}」不合法`);
    }
    if (!ROOT_CAUSES.has(cells[FINDING.cause])) {
      addIssue(issues, 'L20', row.line, `根因类别「${cells[FINDING.cause]}」不在枚举内`);
    }
    const link = linkProblem(cells[FINDING.link], knownIds);
    if (link) {
      addIssue(issues, 'L20', row.line, link);
    }
  });
}

function checkSettlements(section, issues) {
  wellFormed(section).forEach((row) => {
    const cells = row.cells;
    if (!isValidDate(cells[SETTLE.date])) {
      addIssue(issues, 'L22', row.line, `日期「${cells[SETTLE.date]}」不合法`);
    }
    SETTLE.counts.forEach((index, position) => {
      const value = cells[index];
      if (!NON_NEGATIVE_INT_RE.test(value)) {
        addIssue(
          issues,
          'L22',
          row.line,
          `${SETTLE_COUNT_NAMES[position]}「${value}」须为非负整数`,
        );
      }
    });
    if (cells[SETTLE.trigger] !== '是' && cells[SETTLE.trigger] !== '否') {
      addIssue(issues, 'L22', row.line, `复盘触发「${cells[SETTLE.trigger]}」须为「是」或「否」`);
    }
  });
}

function checkRetired(section, knownIds, issues) {
  wellFormed(section).forEach((row) => {
    const cells = row.cells;
    if (knownIds.has(cells[RETIRE.id])) {
      addIssue(issues, 'L24', row.line, `退役编号 ${cells[RETIRE.id]} 仍在条目表`);
    }
    if (!isValidDate(cells[RETIRE.date])) {
      addIssue(issues, 'L24', row.line, `退役日期「${cells[RETIRE.date]}」不合法`);
    }
  });
}

function knownEntryIds(section) {
  return new Set(
    wellFormed(section)
      .map((row) => row.cells[ENTRY.id])
      .filter((id) => ENTRY_ID_RE.test(id)),
  );
}

function runLint(ledger, memoryDir) {
  const issues = [];
  checkMeta(ledger, issues);
  checkHeadingOrder(ledger, issues);
  checkColumnCounts(ledger, issues);
  const entries = sectionOf(ledger, SECTION.entries);
  checkEntries(entries, issues);
  checkLimits(ledger, issues);
  if (memoryDir) {
    checkMemoryFiles(entries, memoryDir, issues);
  }
  const knownIds = knownEntryIds(entries);
  checkFindings(sectionOf(ledger, SECTION.findings), knownIds, issues);
  checkSettlements(sectionOf(ledger, SECTION.settlements), issues);
  checkRetired(sectionOf(ledger, SECTION.retired), knownIds, issues);
  return issues.sort((a, b) => a.line - b.line || (a.code < b.code ? -1 : 1));
}

// ---------- stats／hot ----------

function countBy(values, options) {
  const counted = [...options].map(
    (option) => `${option} ${values.filter((value) => value === option).length}`,
  );
  return counted.join('／');
}

function destPrefix(dest) {
  if (dest === RECORD_ONLY) {
    return dest;
  }
  return DEST_PREFIXES.find((prefix) => dest.startsWith(prefix + ':')) || '';
}

function lastReviewDate(meta) {
  if (meta.lastReview === NONE || meta.lastReview === null) {
    return null;
  }
  const match = REVIEW_RE.exec(meta.lastReview);
  return match ? match[1] : null;
}

/** 「自上次复盘起」的行；上次复盘为「无」时取全部行。 */
function rowsSince(rows, dateIndex, since) {
  if (since === null) {
    return rows;
  }
  return rows.filter((cells) => cells[dateIndex] > since);
}

function retroVerdict(causeCounts, taskCount) {
  const reasons = [];
  ROOT_CAUSES.forEach((cause) => {
    if (causeCounts[cause] >= RETRO_CAUSE_TIMES) {
      reasons.push(`根因类别「${cause}」出现 ${causeCounts[cause]} 次`);
    }
  });
  if (taskCount >= RETRO_TASK_COUNT) {
    reasons.push(`结算过不同任务 ${taskCount} 个`);
  }
  if (reasons.length) {
    return `是（${reasons.join('；')}）`;
  }
  const most = Math.max(0, ...Object.values(causeCounts));
  return `否（根因类别最高出现 ${most} 次＜${RETRO_CAUSE_TIMES}；结算过不同任务 ${taskCount} 个＜${RETRO_TASK_COUNT}）`;
}

function countTableRows(file) {
  const pipeLines = readLines(file)
    .map((line) => line.trim())
    .filter((line) => line.startsWith('|'));
  return pipeLines.slice(1).filter((line) => !isSeparatorRow(line)).length;
}

function runStats(ledger, inboxFile) {
  const { meta } = ledger;
  const entries = cellsOf(ledger, SECTION.entries);
  const since = lastReviewDate(meta);
  const findings = rowsSince(cellsOf(ledger, SECTION.findings), FINDING.date, since);
  const settlements = rowsSince(cellsOf(ledger, SECTION.settlements), SETTLE.date, since);
  const causeCounts = {};
  ROOT_CAUSES.forEach((cause) => {
    causeCounts[cause] = findings.filter((cells) => cells[FINDING.cause] === cause).length;
  });
  const taskCount = new Set(settlements.map((cells) => cells[SETTLE.task])).size;
  emit(
    `条目数：合计 ${entries.length}（${countBy(
      entries.map((c) => c[ENTRY.type]),
      TYPES,
    )}）`,
  );
  emit(
    `成熟度分布：${countBy(
      entries.map((c) => c[ENTRY.maturity]),
      MATURITY,
    )}`,
  );
  const dests = entries.map((cells) => destPrefix(cells[ENTRY.dest]));
  emit(`去向分布：${countBy(dests, [RECORD_ONLY, ...DEST_PREFIXES])}`);
  emit(
    `常驻规则：${entries.filter((cells) => isResident(cells[ENTRY.dest])).length}/${
      meta.residentLimit
    }`,
  );
  emit(`活动条目：${sectionOf(ledger, SECTION.entries).rows.length}/${meta.activeLimit}`);
  emit(`上次复盘：${meta.lastReview}`);
  emit(`自上次复盘起结算过的不同任务数：${taskCount}`);
  emit(
    `自上次复盘起各根因类别次数：${countBy(
      findings.map((c) => c[FINDING.cause]),
      ROOT_CAUSES,
    )}`,
  );
  emit(
    `需强制化条数：${findings.filter((cells) => cells[FINDING.link].includes(FORCE_MARK)).length}`,
  );
  emit(`复盘触发：${retroVerdict(causeCounts, taskCount)}`);
  if (inboxFile) {
    emit(`收件箱行数：${countTableRows(inboxFile)}`);
  }
}

function runHot(ledger) {
  const resident = cellsOf(ledger, SECTION.entries).filter((cells) =>
    isResident(cells[ENTRY.dest]),
  );
  if (!resident.length) {
    emit('（无常驻规则）');
    return;
  }
  resident.forEach((cells) => {
    emit([cells[ENTRY.id], cells[ENTRY.title], cells[ENTRY.dest], cells[ENTRY.trigger]].join('｜'));
  });
}

// ---------- 命令行 ----------

function applyFlag(cli, command, flag, value) {
  if (!COMMAND_FLAGS[command].includes(flag)) {
    stopUsage(`子命令 ${command} 不接受 ${flag}`);
  }
  if (value === undefined) {
    stopUsage(`${flag} 缺少取值`);
  }
  cli[FLAG_KEYS[flag]] = value;
}

function readCli(argv) {
  const [command, ...rest] = argv;
  if (!Object.hasOwn(COMMAND_FLAGS, command)) {
    stopUsage(USAGE);
  }
  const cli = { command, ledger: null, memoryDir: null, inbox: null };
  for (let index = 0; index < rest.length; index++) {
    const arg = rest[index];
    if (Object.hasOwn(FLAG_KEYS, arg)) {
      applyFlag(cli, command, arg, rest[index + 1]);
      index++;
    } else if (arg.startsWith('--')) {
      stopUsage(`未知选项 ${arg}`);
    } else if (cli.ledger === null) {
      cli.ledger = arg;
    } else {
      stopUsage(`多余参数 ${arg}`);
    }
  }
  if (!cli.ledger) {
    stopUsage('缺少账本路径');
  }
  return cli;
}

function main() {
  const cli = readCli(process.argv.slice(2));
  const ledger = parseLedger(cli.ledger);
  validateStructure(ledger);
  if (cli.command === 'lint') {
    const issues = runLint(ledger, cli.memoryDir);
    issues.forEach((item) => emit(`✗ ${item.code} 行${item.line}：${item.message}`));
    emit(issues.length ? `LINT_FAIL ${issues.length}` : 'LINT_OK');
    process.exit(issues.length ? EXIT_LINT : 0);
  }
  validateMeta(ledger);
  if (cli.command === 'stats') {
    runStats(ledger, cli.inbox);
  } else {
    runHot(ledger);
  }
}

main();
