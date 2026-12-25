// YAML 格式校验（解析器①：js-yaml）——用法: node validate.js <file>
const fs = require('fs');
const yaml = require('js-yaml');
const p = process.argv[2];
try {
  yaml.load(fs.readFileSync(p, 'utf8'), { schema: yaml.DEFAULT_SCHEMA });
  console.log('YAML_OK (js-yaml ' + require('js-yaml/package.json').version + ')');
} catch (e) {
  console.log('YAML_ERROR: ' + e.name);
  console.log(e.message);
  if (e.mark) console.log('位置: line=' + (e.mark.line + 1) + ' column=' + (e.mark.column + 1));
  process.exit(2);
}
