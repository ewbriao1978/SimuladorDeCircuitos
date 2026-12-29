import test from 'node:test';
import assert from 'node:assert/strict';
import { criarMemoria, criarUso, quadrosDe, redimensionar, capacidade, LIMITES, PASSOS } from '../src/nucleo/memoria.js';
import { formatar, lerNumero } from '../src/nucleo/numeros.js';
import { criarPar, CICLO_MS } from '../src/nucleo/celulas.js';
import { EXEMPLOS } from '../src/componentes/exemplos-memoria.js';
import { CATALOGO_MEM, C_CELULA, saidaDaCelula } from '../src/componentes/catalogo-memoria.js';
import { criarSessao } from '../src/nucleo/sessao.js';
import { desenhoMemoria, valoresMemoria, janelaDe } from '../src/ui/desenho-matriz.js';

let semente = 5;
const sorteio = (n) => { semente = (semente * 1103515245 + 12345) % 2147483648; return Math.floor(semente / 65536) % n; };

test('Capacidade: endereço, bits e bytes, inclusive nos extremos', () => {
  for (const [p, b, e, t, by] of [[16, 8, 4, 128, 16], [256, 8, 8, 2048, 256], [64, 16, 6, 1024, 128], [2, 1, 1, 2, 0.25], [256, 16, 8, 4096, 512]])
    assert.deepEqual(capacidade(criarMemoria(p, b)), { endereco: e, total: t, bytes: by });
  for (const [p, b] of [[15, 8], [512, 8], [16, 0], [16, 17], [16, 1.5]]) assert.throws(() => criarMemoria(p, b), RangeError);
});

test('Sequência longa de operações igual a um vetor simples', () => {
  const u = criarUso(criarMemoria(16, 8));
  let vetor = Array(16).fill(0), bits = 8, copia = null;
  for (let k = 0; k < 6000; k++) {
    const sorte = sorteio(100), endereco = sorteio(vetor.length);
    if (sorte < 45) { const dado = sorteio(2 ** bits); u.iniciar({ op: 'WRITE', endereco, dado }).irPara(PASSOS); vetor[endereco] = dado; assert.equal(u.quadro.dados[endereco], dado); }
    else if (sorte < 88) { u.iniciar({ op: 'READ', endereco }).irPara(PASSOS); assert.equal(u.quadro.mdr, vetor[endereco]); }
    else if (sorte < 93) { u.iniciar({ op: 'WRITE', endereco, dado: 0 }).irPara(1 + sorteio(4)); assert.equal(u.fechar(), true); } // cancelada: nada muda
    else if (sorte < 95) { copia = [vetor, bits]; u.trocar(criarMemoria(vetor.length, bits)); vetor = vetor.map(() => 0); }
    else if (sorte < 97) { u.fechar(); if (u.desfazer()) [vetor, bits] = copia; }
    else {
      u.fechar();
      const p = LIMITES.posicoes[sorteio(8)], b = 1 + sorteio(16), r = redimensionar(u.memoria, p, b);
      const novo = Array.from({ length: p }, (_, i) => (vetor[i] ?? 0) % 2 ** b);
      assert.deepEqual(r.perdas, vetor.flatMap((v, i) => ((novo[i] ?? 0) !== v ? [i] : [])));
      copia = [vetor, bits]; u.trocar(r.memoria); vetor = novo; bits = b;
    }
    assert.deepEqual(u.quadro.dados, vetor, `operação ${k}`);
    vetor = [...vetor];
  }
});

test('Micropassos: uma linha por vez, sinais no momento certo e gravação só com WRITE = 1', () => {
  const m = criarMemoria(16, 8, [9, 8, 7, 6]);
  const r = quadrosDe(m, { mar: 0, mdr: 0 }, { op: 'READ', endereco: 2 }), w = quadrosDe(m, { mar: 0, mdr: 0 }, { op: 'WRITE', endereco: 2, dado: 200 });
  for (const q of [r, w]) assert.equal(q.length, PASSOS + 1);
  assert.deepEqual(r.map((q) => q.fase), ['repouso', 'endereco', 'decodificador', 'linha', 'celulas', 'registro']);
  assert.ok(r.every((q) => q.dados === m.dados && !q.escrita), 'ler nunca altera');
  assert.deepEqual(r.map((q) => q.mdr), [0, 0, 0, 0, 0, 7]);
  assert.deepEqual(w.map((q) => q.dados[2]), [7, 7, 7, 7, 200, 200]);
  assert.deepEqual(w.map((q) => q.escrita), [0, 0, 0, 0, 1, 0]);
  for (const q of [...r, ...w]) {
    assert.ok(!(q.leitura && q.escrita));
    if (q.leitura || q.escrita) assert.equal(q.linha, 2, 'só há acesso com a linha ativa');
    if (q.colunas !== null) assert.equal(q.colunas, q.dados[q.linha]);
    if (q.linha !== null) assert.equal(q.linha, q.mar);
  }
  assert.throws(() => quadrosDe(m, {}, { op: 'READ', endereco: 16 }), RangeError);
  assert.throws(() => quadrosDe(m, {}, { op: 'WRITE', endereco: 0, dado: 256 }), RangeError);
});

test('Voltar os passos desfaz a gravação', () => {
  const u = criarUso(criarMemoria(8, 4, [3]));
  u.iniciar({ op: 'WRITE', endereco: 0, dado: 12 }).irPara(PASSOS);
  assert.equal(u.quadro.dados[0], 12);
  u.irPara(3); assert.equal(u.quadro.dados[0], 3);
  assert.equal(u.fechar(), true); assert.equal(u.memoria.dados[0], 3);
});

test('Números: três bases, prefixos e erros explicados', () => {
  assert.deepEqual([formatar(5, 8, 'bin'), formatar(5, 8, 'dec'), formatar(5, 8, 'hex'), formatar(5, 5, 'hex')], ['00000101', '5', '05', '05']);
  for (const b of ['bin', 'dec', 'hex']) for (let v = 0; v < 256; v++) assert.equal(lerNumero(formatar(v, 8, b), 8, b).valor, v);
  assert.equal(lerNumero('0xff', 8, 'dec').valor, 255); assert.equal(lerNumero('0b101', 8, 'dec').valor, 5); assert.equal(lerNumero('0000 0101', 8, 'bin').valor, 5);
  assert.equal(lerNumero('0b', 8, 'hex').valor, 11);
  assert.match(lerNumero('256', 8, 'dec').erro, /maior valor é 255/);
  for (const [t, b] of [['', 'dec'], ['-1', 'dec'], ['12', 'bin'], ['5a', 'dec'], ['xyz', 'hex'], ['1.5', 'dec']]) assert.ok(lerNumero(t, 8, b).erro, t);
});

test('Exemplos cabem na capacidade que pedem; o programa do Neander soma 5 + 3', () => {
  for (const e of EXEMPLOS) { const d = e.gerar(); assert.ok(d.length <= e.posicoes && d.every((v) => v >= 0 && v < 2 ** e.bits), e.id); }
  const mem = [...EXEMPLOS.find((e) => e.id === 'programa').gerar(), 0, 0]; let pc = 0, ac = 0;
  for (;;) { const op = mem[pc++]; if (op === 0xf0) break; const a = mem[pc++]; if (op === 0x20) ac = mem[a]; else if (op === 0x30) ac += mem[a]; else if (op === 0x10) mem[a] = ac; else assert.fail('instrução'); }
  assert.equal(mem[10], 8);
});

test('SRAM × DRAM: a carga dura 64 ms, some aos 80 ms e o refresh a mantém', () => {
  const p = criarPar(); p.gravar(1);
  for (let i = 0; i < 4; i++) p.passar();
  assert.deepEqual([p.t, p.bitDram()], [64, 1]); p.passar();
  assert.deepEqual([p.t, p.bitDram(), p.sram], [80, 0, 1]);
  p.refresh(); assert.equal(p.carga, 0, 'refresh tardio não recupera o bit');
  p.gravar(1); p.automatico = true; const t0 = p.t;
  while (p.t - t0 < 20 * CICLO_MS) { p.passar(); assert.equal(p.bitDram(), 1); }
  p.automatico = false; p.passar(); p.ler(); assert.deepEqual([p.lido, p.carga], [{ sram: 1, dram: 1 }, 1]);
  p.faltarEnergia(); assert.deepEqual([p.sram, p.bitDram()], ['X', 0]);
});

test('Célula porta a porta: grava, guarda e se desliga da coluna', () => {
  for (const Q of [0, 1]) for (let i = 0; i < 8; i++) {
    const e = { Linha: i >> 2 & 1, Dado: i >> 1 & 1, Escrever: i & 1 };
    const s = criarSessao(C_CELULA, { Linha: 0, Dado: e.Dado, Escrever: e.Escrever }, { Q }); s.mudar(e);
    const espera = e.Linha && e.Escrever ? e.Dado : Q;
    assert.equal(s.valores.Q, espera); assert.equal(saidaDaCelula(s.valores), e.Linha ? espera : 'Z');
    s.mudar({ Linha: 0 }); s.mudar({ Dado: 1 - e.Dado }); assert.equal(s.valores.Q, espera, 'guarda com a linha em 0');
  }
});

test('Desafios: aceitam a solução, recusam a resposta errada e não começam resolvidos', () => {
  const executar = (t, d, passos) => {
    const uso = criarUso(criarMemoria(16, 8, d.cena.dados)), par = criarPar(), s = criarSessao(C_CELULA, d.cena.entradas ?? { Linha: 0, Dado: 0, Escrever: 0 }, { Q: d.cena.Q ?? 0 });
    for (const x of passos) {
      if (t.cena === 'celula') s.mudar(x);
      else if (t.cena === 'par') par[x[0]](...x.slice(1));
      else if (x.posicoes) uso.trocar(redimensionar(uso.memoria, x.posicoes, 8).memoria);
      else uso.iniciar(x).irPara(x.passo ?? PASSOS);
    }
    return !!d.certo({ uso, par, v: { ...s.valores, Saida: saidaDaCelula(s.valores) }, parado: true });
  };
  for (const t of CATALOGO_MEM) { assert.equal(t.textos.length, 6, t.id); for (const d of t.desafio) {
    assert.equal(executar(t, d, []), false, `começa resolvido: ${d.pedido}`);
    assert.equal(executar(t, d, d.errada), false, `aceita a errada: ${d.pedido}`);
    assert.equal(executar(t, d, d.solucao), true, d.pedido);
  } }
});

test('Escritas do usuário: contam só WRITE concluído, e trocar o conteúdo zera', () => {
  const u = criarUso(criarMemoria(16, 8));
  u.iniciar({ op: 'WRITE', endereco: 5, dado: 9 }).irPara(3); assert.ok(!u.escreveu(5)); u.fechar(); assert.ok(!u.escreveu(5));
  u.iniciar({ op: 'WRITE', endereco: 5, dado: 9 }).irPara(PASSOS); assert.ok(u.escreveu(5)); u.irPara(2); assert.ok(!u.escreveu(5));
  u.irPara(PASSOS); u.iniciar({ op: 'READ', endereco: 5 }); assert.ok(u.escreveu(5) && !u.escreveu(4));
  u.trocar(criarMemoria(16, 8, [1, 2, 3, 4, 5, 6])); assert.ok(!u.escreveu(5));
});

test('Desenho da matriz: mostra os valores da memória em todas as capacidades', () => {
  for (const posicoes of LIMITES.posicoes) for (const bits of [1, 4, 8, 16]) for (const estreito of [false, true]) for (const dentro of [false, true]) {
    const endereco = posicoes - 1, m = criarMemoria(posicoes, bits, Array.from({ length: posicoes }, (_, i) => i * 37));
    const d = desenhoMemoria({ posicoes, bits, inicio: janelaDe(endereco), dentro, estreito, metade: 'baixa' });
    for (const q of quadrosDe(m, { mar: 0, mdr: 0 }, { op: 'READ', endereco })) {
      const v = valoresMemoria({ ...q, janela: endereco }, { posicoes, bits, base: 'bin' });
      const nets = [...d.fios, ...d.medidores].map((x) => x.net).concat([...(d.fixos + d.frente).matchAll(/data-net="([^"]+)"/g)].map((x) => x[1]));
      for (const n of nets) assert.ok(v[n] !== undefined, `${posicoes}×${bits}: ${n}`);
      const ligadas = Object.keys(v).filter((k) => k.startsWith('linha') && v[k] === 1);
      assert.deepEqual(ligadas, q.linha === null ? [] : [`linha${endereco}`]);
      if (dentro) assert.equal([...d.fixos.matchAll(/data-celula/g)].length, Math.min(8, posicoes) * Math.min(bits, estreito ? 8 : 16));
    }
  }
});
