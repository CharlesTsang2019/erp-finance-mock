// YAML 格式校验（解析器②：yaml@1.x，独立实现交叉验证）——用法: node validate2.js <file>
const fs = require('fs');
const YAML = require('yaml');
try {
  YAML.parse(fs.readFileSync(process.argv[2], 'utf8'));
  console.log('YAML_OK (yaml@1.10.3，独立实现交叉验证)');
} catch (e) {
  console.log('YAML_ERROR (yaml pkg): ' + String(e.message).split('\n')[0]);
  process.exit(2);
}
