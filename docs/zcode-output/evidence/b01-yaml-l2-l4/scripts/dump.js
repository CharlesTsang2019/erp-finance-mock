// 全量标量路径转储（L2 层级交叉验证用）——用法: node dump.js <file>
const fs = require('fs');
const yaml = require('js-yaml');
const doc = yaml.load(fs.readFileSync(process.argv[2], 'utf8'));
const out = [];
function flat(o, pre) {
  if (o === null || o === undefined) { out.push(pre + ' = null'); return; }
  if (Array.isArray(o)) {
    if (o.length === 0) { out.push(pre + ' = []'); return; }
    o.forEach((v, i) => flat(v, pre + '[' + i + ']'));
    return;
  }
  if (typeof o === 'object') {
    const ks = Object.keys(o);
    if (ks.length === 0) { out.push(pre + ' = {}'); return; }
    ks.forEach(k => flat(o[k], pre ? pre + '.' + k : k));
    return;
  }
  out.push(pre + ' = ' + JSON.stringify(o));
}
flat(doc, '');
console.log(out.join('\n'));
