#!/bin/sh
# Compila e roda testes e verificação no navegador ao mesmo tempo.
# Uso: sh tools/conferir.sh [pasta-de-capturas]
cd "$(dirname "$0")/.." || exit 1
node tools/build.mjs || exit 1
d="${TMPDIR:-/tmp}"
node --test tests/*.test.js >"$d/lad-testes.txt" 2>&1 & a=$!
timeout 90 node tools/verificar-site.mjs combinacionais "$@" >"$d/lad-combinacionais.txt" 2>&1 & b=$!
timeout 90 node tools/verificar-site.mjs sequenciais "$@" >"$d/lad-sequenciais.txt" 2>&1 & c=$!
wait $a; ra=$?; wait $b; rb=$?; wait $c; rc=$?
grep -E '^(not ok|# (pass|fail))|error:' "$d/lad-testes.txt"
for p in combinacionais sequenciais; do echo "$p:"; grep -A12 -E '✗|Error|Nenhum' "$d/lad-$p.txt"; done
[ $ra -eq 0 ] && [ $rb -eq 0 ] && [ $rc -eq 0 ]
