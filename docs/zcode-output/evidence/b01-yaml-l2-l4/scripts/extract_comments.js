// 提取全部注释行（独立注释＋行内注释，带引号状态跟踪）——用法: node extract_comments.js <file>
// 已知局限：块标量(|)内部以 # 开头的行会被误判为注释（本实验样本不含此形态）。
const fs = require('fs');
const lines = fs.readFileSync(process.argv[2], 'utf8').split('\n');
const res = [];
lines.forEach((ln, i) => {
  const t = ln.trimStart();
  if (t.startsWith('#')) { res.push((i + 1) + ': ' + ln.trim()); return; }
  let inS = false, inD = false;
  for (let j = 0; j < ln.length; j++) {
    const c = ln[j];
    if (inS) { if (c === "'") { if (ln[j + 1] === "'") j++; else inS = false; } continue; }
    if (inD) { if (c === '\\') { j++; continue; } if (c === '"') inD = false; continue; }
    if (c === "'") { inS = true; continue; }
    if (c === '"') { inD = true; continue; }
    if (c === '#' && (j === 0 || /\s/.test(ln[j - 1]))) { res.push((i + 1) + ': ' + ln.slice(j).trim()); break; }
  }
});
console.log(res.join('\n') || '(无注释)');
