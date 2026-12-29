import test from 'node:test';
import assert from 'node:assert/strict';
import { MISSOES, urlMissao } from '../src/aprender/trilha.js';
import { OPCOES_XOR, avaliarXor, avaliarBits, PERGUNTAS_BITS } from '../src/aprender/atividades.js';
import { fichaDe } from '../src/componentes/catalogo.js';
import { criarSessao } from '../src/nucleo/sessao.js';
import { fichaSeq, estadoDe } from '../src/componentes/catalogo-sequencial.js';
import { topico } from '../src/componentes/catalogo-memoria.js';
import { simular } from '../src/nucleo/netlist.js';
import { combinacoes } from '../src/nucleo/logica.js';

test('Trilha: cada missão aponta para uma tarefa que existe', () => {
  assert.equal(new Set(MISSOES.map((m) => m.id)).size, MISSOES.length);
  const buscar = { combinacionais: fichaDe, sequenciais: (id) => fichaSeq(id, () => null), memoria: topico };
  for (const m of MISSOES) {
    assert.ok(m.titulo && m.resumo && urlMissao(m).startsWith('../'), m.id);
    if (m.pagina === 'aprender') continue;
    const f = buscar[m.pagina](m.ficha), t = f?.desafio[m.etapa];
    assert.ok(t, m.id); assert.ok(m.erro || t.erro || t.dica, m.id);
    if (m.visao) assert.equal(t.visao, m.visao, m.id);
  }
});
test('Trilha: explicações de erro dos combinacionais em todas as entradas', () => {
  for (const m of MISSOES.filter((x) => x.pagina === 'combinacionais' && x.erro)) {
    const { circuito, desafio } = fichaDe(m.ficha);
    for (const b of combinacoes(circuito.entradas.length)) {
      const v = simular(circuito, Object.fromEntries(circuito.entradas.map((e, i) => [e, b[i]]))).valores;
      if (!desafio[m.etapa].certo(v)) assert.doesNotMatch(m.erro(v), /undefined|NaN/, m.id);
      if (m.id === 'overflow' && v.V && !v.Cout) assert.ok(desafio[m.etapa].certo(v));
    }
  }
});
test('Trilha: explicações dos sequenciais em qualquer sequência de cliques', () => {
  let semente = 3; const sorteio = (n) => { semente = (semente * 1103515245 + 12345) % 2147483648; return Math.floor(semente / 65536) % n; };
  for (const m of MISSOES.filter((x) => x.pagina === 'sequenciais')) {
    const f = fichaSeq(m.ficha, () => null), t = f.desafio[m.etapa], nova = () => criarSessao(f.circuito, t.inicial, estadoDe(f, t.estado));
    let s = nova();
    for (let k = 0; k < 400; k++) {
      const e = f.circuito.entradas[sorteio(f.circuito.entradas.length)]; s.mudar({ [e]: 1 - s.entradas[e] });
      const v = s.valores;
      if (t.certo(v, s)) { s = nova(); continue; }
      assert.doesNotMatch(m.erro(v), /undefined|NaN/);
      // quando a frase diz que falta só um passo, esse passo resolve
      const passo = m.id === 'nivel-borda' && m.erro(v).includes('falta mudar') ? { D: 1 } : m.id === 'flip-flop' && m.erro(v).includes('Falta a borda') ? { CK: 1 } : m.id === 'latch' && m.erro(v).includes('Volte S') ? { S: 0 } : null;
      if (passo) { const x = criarSessao(f.circuito, s.entradas, {}); x.valores = s.valores; x.mudar(passo); assert.ok(t.certo(x.valores, x), `${m.id}: ${m.erro(v)}`); }
    }
  }
});
test('Montar a XOR: só aceita quem tem a tabela da XOR', () => {
  const certas = OPCOES_XOR.flatMap((a) => OPCOES_XOR.flatMap((b) => OPCOES_XOR.map((c) => [a, b, c]))).filter((e) => avaliarXor(e).certo);
  const f = { AND: (x, y) => x & y, OR: (x, y) => x | y, NAND: (x, y) => 1 - (x & y), NOR: (x, y) => 1 - (x | y) };
  const esperadas = OPCOES_XOR.flatMap((a) => OPCOES_XOR.flatMap((b) => OPCOES_XOR.map((c) => [a, b, c]))).filter(([a, b, c]) => [0, 1, 2, 3].every((i) => f[c](f[a](i >> 1, i & 1), f[b](i >> 1, i & 1)) === ((i >> 1) ^ (i & 1))));
  assert.deepEqual(certas, esperadas); assert.ok(certas.length > 1);
});
test('Bits de endereço: uma só resposta certa por pergunta', () => {
  for (const p of PERGUNTAS_BITS) assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].filter((b) => avaliarBits(p, b).certo), [Math.ceil(Math.log2(p))]);
});
