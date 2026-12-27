# 配套 self-check.sh 的 kept()：diff 里每条删除行须原样保留在现行文件中。允许的两种形态——
#   (a) 某条新行以它开头（只在行尾追加）；(b) 在某一点拆成两半，两半各自原样起一行，中间只隔整行插入（只拆行不改写）。
# 其他一切（改字、删字、中间夹半行）都算改写。
import re
import sys

name, d, new = sys.argv[1:4]
old = [l[1:] for l in open(d, encoding='utf-8').read().split('\n') if l.startswith('-') and not l.startswith('--- ')]
text = open(new, encoding='utf-8').read()
lines = text.split('\n')
bad = 0
for o in old:
    if any(n.startswith(o) for n in lines):
        continue  # (a)
    hit = False
    for p in range(1, len(o)):  # (b)
        pat = r'(?m)^' + re.escape(o[:p]) + r'\n(?:[^\n]*\n)*?' + re.escape(o[p:])
        if re.search(pat, text):
            hit = True
            break
    if not hit:
        bad += 1
        print('改写：' + o[:60])
print(f'{name}: 删除行 {len(old)}，原样保留 {len(old) - bad}')
sys.exit(1 if bad else 0)
