#!/bin/sh
# Compila e roda testes e verificação no navegador ao mesmo tempo.
# Uso: sh tools/conferir.sh [pasta-de-capturas]
cd "$(dirname "$0")/.." || exit 1
node tools/build.mjs || exit 1
t="${TMPDIR:-/tmp}/lad-testes.txt"; v="${TMPDIR:-/tmp}/lad-navegador.txt"
node --test tests/*.test.js >"$t" 2>&1 & a=$!
timeout 60 node tools/verificar-site.mjs "$@" >"$v" 2>&1 & b=$!
wait $a; ra=$?; wait $b; rb=$?
grep -E '^(not ok|# (pass|fail))|error:' "$t"; grep -A4 -E '✗|Error|Nenhum' "$v"
[ $ra -eq 0 ] && [ $rb -eq 0 ]
