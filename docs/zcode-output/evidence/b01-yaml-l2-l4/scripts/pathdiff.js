// 两个 YAML 文件的解析级差异（只列变化的标量路径）——用法: node pathdiff.js <before> <after>
const fs = require('fs');
const yaml = require('js-yaml');
function flat(o, pre, acc) {
  if (o === null || o === undefined) { acc[pre] = null; return; }
  if (Array.isArray(o)) {
    if (!o.length) { acc[pre] = []; return; }
    o.forEach((v, i) => flat(v, pre + '[' + i + ']', acc));
    return;
  }
  if (typeof o === 'object') {
    const ks = Object.keys(o);
    if (!ks.length) { acc[pre] = {}; return; }
    ks.forEach(k => flat(o[k], pre ? pre + '.' + k : k, acc));
    return;
  }
  acc[pre] = o;
}
function load(p) { const acc = {}; flat(yaml.load(fs.readFileSync(p, 'utf8')), '', acc); return acc; }
const A = load(process.argv[2]);
const B = load(process.argv[3]);
const keys = Object.keys(A).concat(Object.keys(B)).filter((v, i, a) => a.indexOf(v) === i).sort();
let n = 0;
for (const k of keys) {
  const a = k in A ? A[k] : '<absent>';
  const b = k in B ? B[k] : '<absent>';
  if (JSON.stringify(a) !== JSON.stringify(b)) {
    n++;
    console.log('CHANGE ' + k);
    console.log('  before: ' + JSON.stringify(a));
    console.log('  after : ' + JSON.stringify(b));
  }
}
console.log('CHANGED_PATHS = ' + n);
