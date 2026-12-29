import test from 'node:test';
import assert from 'node:assert/strict';
import { PORTAS, X, combinacoes } from '../src/nucleo/logica.js';
import { simular, tabelaVerdade, validarNetlist } from '../src/nucleo/netlist.js';
import { resolverChaves } from '../src/nucleo/chaves.js';

test('portas de duas entradas conferem com tabelas escritas à mão', () => {
  const esperado = { AND: '0001', OR: '0111', NAND: '1110', NOR: '1000', XOR: '0110', XNOR: '1001' };
  for (const [tipo, bits] of Object.entries(esperado)) {
    assert.equal(combinacoes(2).map((c) => PORTAS[tipo](c)).join(''), bits, tipo);
  }
  assert.deepEqual([0, 1].map((a) => PORTAS.NOT([a])), [1, 0]);
  assert.deepEqual([0, 1].map((a) => PORTAS.BUFFER([a])), [0, 1]);
});

test('X só se propaga quando muda o resultado', () => {
  assert.equal(PORTAS.AND([0, X]), 0);
  assert.equal(PORTAS.AND([1, X]), X);
  assert.equal(PORTAS.OR([1, X]), 1);
  assert.equal(PORTAS.NAND([0, X]), 1);
  assert.equal(PORTAS.XOR([1, X]), X);
});

test('XOR feita só com NAND', () => {
  const c = { entradas: ['A', 'B'], saidas: ['S'], portas: [
    { id: '1', tipo: 'NAND', entradas: ['A', 'B'], saida: 'm' },
    { id: '2', tipo: 'NAND', entradas: ['A', 'm'], saida: 'p' },
    { id: '3', tipo: 'NAND', entradas: ['B', 'm'], saida: 'q' },
    { id: '4', tipo: 'NAND', entradas: ['p', 'q'], saida: 'S' }] };
  assert.deepEqual(validarNetlist(c), []);
  assert.equal(tabelaVerdade(c).map((l) => l.saidas.S).join(''), '0110');
});

test('validação aponta entrada solta e saída em conflito', () => {
  const erros = validarNetlist({ entradas: ['A'], saidas: ['S'], portas: [
    { id: 'g1', tipo: 'AND', entradas: ['A', 'B'], saida: 'S' },
    { id: 'g2', tipo: 'NOT', entradas: ['A'], saida: 'S' }] });
  assert.equal(erros.length, 2);
});

test('latch SR com NOR: guarda, erro lógico e soltura simultânea', () => {
  const sr = { portas: [
    { id: 'n1', tipo: 'NOR', entradas: ['R', 'nQ'], saida: 'Q' },
    { id: 'n2', tipo: 'NOR', entradas: ['S', 'Q'], saida: 'nQ' }] };
  let r = simular(sr, { S: 1, R: 0 });
  assert.deepEqual([r.valores.Q, r.valores.nQ], [1, 0]);
  r = simular(sr, { S: 0, R: 0 }, r.valores);
  assert.deepEqual([r.valores.Q, r.valores.nQ], [1, 0]);
  r = simular(sr, { S: 1, R: 1 }, r.valores);
  assert.deepEqual([r.valores.Q, r.valores.nQ], [0, 0]);
  r = simular(sr, { S: 0, R: 0 }, r.valores);
  assert.equal(r.oscilou, true);
  assert.deepEqual([r.valores.Q, r.valores.nQ], [X, X]);
  r = simular(sr, { S: 0, R: 1 }, r.valores);
  assert.deepEqual([r.valores.Q, r.valores.nQ], [0, 1]);
});

test('modelo de chaves resolve dois estágios (AND = NAND + inversor)', () => {
  const and = { saida: 'S', transistores: [
    { id: 'P1', tipo: 'P', porta: 'A', a: 'VDD', b: 'Y' }, { id: 'P2', tipo: 'P', porta: 'B', a: 'VDD', b: 'Y' },
    { id: 'N1', tipo: 'N', porta: 'A', a: 'Y', b: 'M' }, { id: 'N2', tipo: 'N', porta: 'B', a: 'M', b: 'GND' },
    { id: 'P3', tipo: 'P', porta: 'Y', a: 'VDD', b: 'S' }, { id: 'N3', tipo: 'N', porta: 'Y', a: 'S', b: 'GND' }] };
  assert.equal(combinacoes(2).map(([A, B]) => resolverChaves(and, { A, B }).valores.S).join(''), '0001');
});

test('modelo de chaves denuncia curto e saída flutuante', () => {
  const ruim = { saida: 'S', transistores: [
    { id: 'P', tipo: 'P', porta: 'A', a: 'VDD', b: 'S' }, { id: 'N', tipo: 'N', porta: 'B', a: 'S', b: 'GND' }] };
  assert.deepEqual(resolverChaves(ruim, { A: 0, B: 1 }).curtos, ['S']);
  assert.equal(resolverChaves(ruim, { A: 1, B: 0 }).valores.S, 'Z');
});
