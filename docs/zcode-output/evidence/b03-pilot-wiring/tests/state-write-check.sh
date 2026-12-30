#!/usr/bin/env bash
# state.yaml 写入护栏的写后核对（/impl「state.yaml 运行机制」）：一次写入完成后跑——
#   写前备份与写后文件的 sha256 与行数；lint；diff-check（变更路径须与意图一一对应、history 只追加、整行注释不丢）；
#   unified diff（看是否只动意图行）；check-git 对账（--ref 传当前 HEAD，不回退到历史记录里的提交号）。
# 用法：bash state-write-check.sh <标签> <改前备份.yaml> <改后.yaml> <意图路径,逗号分隔> [fm-state.js 路径] [仓库根]
# 两个可选参数都可省：fm-state.js 路径默认取 state-yaml-init 证据目录的正本（自本目录上两级），仓库根取当前目录所在的仓库。
set -u
L=$1; BAK=$2; S=$3; EXP=$4
F=${5:-$(cd "$(dirname "$0")/../../state-yaml-init/scripts" && pwd)/fm-state.js}
R=$(cd "${6:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}" && pwd)
case $BAK in /*) ;; *) BAK=$PWD/$BAK;; esac
case $S in /*) ;; *) S=$PWD/$S;; esac
cd "$R"
echo "== $L（$(date '+%Y-%m-%dT%H:%M:%S%:z')）"
echo "写前备份：$(sha256sum "$BAK" | cut -c1-64)  $(wc -l <"$BAK") 行"
echo "写后文件：$(sha256sum "$S" | cut -c1-64)  $(wc -l <"$S") 行"
node "$F" lint "$S" --repo "$R"; echo "lint exit=$?"
node "$F" diff-check "$BAK" "$S" --expect "$EXP" --repo "$R"; echo "diff-check exit=$?"
echo "unified diff（应只动意图行）："
diff -u "$BAK" "$S" | grep -E '^[-+@]' | grep -v -E '^(---|\+\+\+) ' | cut -c1-220
H=$(git rev-parse HEAD)
echo "对账（--ref＝当前 HEAD $H）："
node "$F" check-git "$S" --repo "$R" --ref "$H" 2>&1; echo "check-git exit=$?"
