import test from 'node:test';
import assert from 'node:assert/strict';
import { criarSessao, memorias } from '../src/nucleo/sessao.js';
import { validarNetlist } from '../src/nucleo/netlist.js';
import * as C from '../src/componentes/circuitos-memoria.js';
import { CATALOGO_SEQ, fichaSeq, estadoDe } from '../src/componentes/catalogo-sequencial.js';
import { fichaDe } from '../src/componentes/catalogo.js';
import { TITULOS_TEXTOS } from '../src/ui/comum.js';
import { desenhoSimbolo } from '../src/ui/desenho-memoria.js';
import { desenharCircuito } from '../src/ui/desenho.js';
import { svgTempo, lerSinal } from '../src/ui/tempo.js';
import { conferirDesenho, conferirLigacoes } from './geometria.js';

const X = 'X';
let semente = 11;
const sorteio = (n) => { semente = (semente * 1103515245 + 12345) % 2147483648; return Math.floor(semente / 65536) % n; };
const zeradas = (c) => Object.fromEntries(c.entradas.map((e) => [e, 0]));

/** Compara o circuito, porta a porta, com um modelo de comportamento escrito à parte. */
function comparar(circuito, modelo, { passos = 3000, inicio = {}, permitido = () => true, peso = {} } = {}) {
  assert.deepEqual(validarNetlist(circuito), []);
  const nomes = circuito.entradas.flatMap((e) => Array(peso[e] ?? 1).fill(e));
  const s = criarSessao(circuito, { ...zeradas(circuito), ...inicio });
  modelo.iniciar?.(s.entradas);
  for (let i = 0; i < passos; i++) {
    const e = nomes[sorteio(nomes.length)], novo = 1 - s.entradas[e];
    if (!permitido({ ...s.entradas, [e]: novo }, e, s.entradas)) continue;
    const antes = { ...s.entradas };
    s.mudar({ [e]: novo });
    const certo = modelo.passo(s.entradas, antes);
    for (const k of Object.keys(certo)) assert.equal(s.valores[k], certo[k], `passo ${i}, ${e}=${novo}: ${k} em ${JSON.stringify(s.entradas)}`);
  }
}
const nao = (q) => (q === X ? X : 1 - q);

test('Latch SR com NOR e com NAND: todas as entradas, uma de cada vez', () => {
  let q = 0;
  comparar(C.C_SR_NOR, { passo: ({ S, R }) => { if (S && R) return { Q: 0, nQ: 0 }; if (S) q = 1; if (R) q = 0; return { Q: q, nQ: nao(q) }; } });
  let p = 0;
  comparar(C.C_SR_NAND, { passo: ({ Sn, Rn }) => { if (!Sn && !Rn) return { Q: 1, nQ: 1 }; if (!Sn) p = 1; if (!Rn) p = 0; return { Q: p, nQ: nao(p) }; } }, { inicio: { Sn: 1, Rn: 1 } });
});

test('Latch SR: soltar as duas entradas juntas deixa o estado indeterminado, até o próximo set', () => {
  for (const [c, [s1, r1], ativo] of [[C.C_SR_NOR, ['S', 'R'], 1], [C.C_SR_NAND, ['Sn', 'Rn'], 0]]) {
    const s = criarSessao(c, { [s1]: 1 - ativo, [r1]: 1 - ativo });
    s.mudar({ [s1]: ativo, [r1]: ativo }).mudar({ [s1]: 1 - ativo, [r1]: 1 - ativo });
    assert.deepEqual([s.valores.Q, s.valores.nQ, s.evento.oscilou], [X, X, true]);
    s.mudar({ [s1]: ativo });
    assert.deepEqual([s.valores.Q, s.valores.nQ], [1, 0]);
  }
});

test('Latch SR com clock: só responde com CK = 1; CK caindo com S = R = 1 dá X', () => {
  let q = 0;
  comparar(C.C_SR_CK, { passo: ({ S, R, CK }, a) => {
    if (CK) { if (S && R) return { Q: 1, nQ: 1 }; if (S) q = 1; if (R) q = 0; } else if (a.CK && S && R) q = X;
    return { Q: q, nQ: nao(q) };
  } });
});

test('Latch D: transparente com CK = 1, guarda com CK = 0', () => {
  let q = 0;
  comparar(C.C_LATCH_D, { passo: ({ D, CK }) => { if (CK) q = D; return { Q: q, nQ: nao(q) }; } });
});

test('Flip-flop D: captura só na subida', () => {
  let q = 0;
  comparar(C.C_FF_D, { passo: ({ D, CK }, a) => { if (CK && !a.CK) q = D; return { Q: q, nQ: nao(q) }; } });
});

test('Flip-flop D com Limpa: CL = 0 zera na hora; em 1, captura na subida', () => {
  let q = 0;
  comparar(C.C_FF_D_CL, { passo: ({ D, CK, CL }, a) => { if (!CL) q = 0; else if (CK && !a.CK) q = D; return { Q: q, nQ: nao(q) }; } }, { inicio: { CL: 1 }, peso: { CL: 1, D: 3, CK: 4 } });
});

/** Mestre-escravo: o mestre acompanha com CK = 1; a saída muda na descida. */
const mestreEscravo = (mestre) => { let m = 0, q = 0;
  return { passo: (e, a) => {
    if (e.CK) m = mestre(e, m, q); else if (a.CK) q = m === 'ambos' ? X : m;
    if (!e.CK && a.CK) m = q;
    return { Q: q, nQ: nao(q) };
  } }; };
const SR = ({ S, R }, m) => (S && R ? 'ambos' : S ? 1 : R ? 0 : m === 'ambos' ? X : m);
const JK = ({ J, K }, m, q) => (J && !q ? 1 : K && q ? 0 : m);

test('Flip-flops SR, JK e T: iguais ao mestre-escravo, inclusive com entradas mudando em CK = 1', () => {
  comparar(C.C_FF_SR, mestreEscravo(SR));
  comparar(C.C_FF_JK, mestreEscravo(JK));
  comparar(C.C_FF_T, mestreEscravo(({ T, ...e }, m, q) => JK({ J: T, K: T }, m, q)));
});

test('Com entradas mudando só em CK = 0, valem as equações características', () => {
  const eq = { SR: ({ S, R }, q) => (S ? 1 : R ? 0 : q), JK: ({ J, K }, q) => (J && !q) || (!K && q) ? 1 : 0, T: ({ T }, q) => T ^ q };
  for (const nome of ['SR', 'JK', 'T']) { let q = 0;
    comparar(C[`C_FF_${nome}`], { passo: (e, a) => { if (a.CK && !e.CK) q = eq[nome](e, q); return { Q: q }; } },
      { permitido: (e, qual, a) => (qual === 'CK' || !a.CK) && !(e.S && e.R), peso: { CK: 3 } }); }
});

test('Mestre com bit diferente da saída pode ser recuperado e chega a Q na descida', () => {
  for (const [c, e, fio] of [[C.C_FF_JK, { J: 0, K: 0 }, 'Qm'], [C.C_FF_SR, { S: 0, R: 0 }, 'Qm'], [C.C_FF_T, { T: 0 }, 'jk.Qm']]) {
    const s = criarSessao(c, { ...e, CK: 1 }, { Q: 0, [fio]: 1 });
    assert.deepEqual([s.valores.Q, s.valores[fio]], [0, 1]);
    assert.equal(s.clock().valores.Q, 1);
  }
});

test('Pulso inteiro: antes e agora mostram a mudança da borda ativa', () => {
  const s = criarSessao(C.C_FF_D, { D: 1, CK: 0 }).pulso('subida');
  assert.deepEqual([s.antes.Q, s.valores.Q, s.evento.borda, s.entradas.CK, s.amostras.length], [0, 1, 'subida', 0, 3]);
});

test('Nível × borda: três comportamentos com o mesmo D e o mesmo clock', () => {
  let l = 0, s = 0, d = 0;
  comparar(C.C_NIVEL_BORDA, { passo: ({ D, CK }, a) => { if (CK) l = D; if (CK && !a.CK) s = D; if (!CK && a.CK) d = D; return { QL: l, QS: s, QD: d }; } });
});

const valor = (v, n) => Array.from({ length: n }, (_, b) => v[`Q${b}`] * 2 ** b).reduce((a, b) => a + b, 0);
const emBits = (x, n, nome = 'Q') => Object.fromEntries(Array.from({ length: n }, (_, b) => [`${nome}${b}`, (x >> b) & 1]));

for (const n of [4, 8]) {
  test(`Registrador de ${n} bits: carrega, mantém e limpa`, () => {
    let q = 0;
    comparar(C.circuitoRegistrador(n), { passo: (e, a) => {
      if (!e.CL) q = 0; else if (e.CK && !a.CK && e.Carga) q = Array.from({ length: n }, (_, b) => e[`D${b}`] * 2 ** b).reduce((x, y) => x + y, 0);
      return emBits(q, n);
    } }, { passos: n === 4 ? 2500 : 1500, inicio: { CL: 1 }, peso: { CK: 6, Carga: 2 } });
  });
  test(`Deslocamento de ${n} bits: entra à esquerda e anda para a direita`, () => {
    let q = 0;
    comparar(C.circuitoDeslocamento(n), { passo: (e, a) => { if (e.CK && !a.CK) q = (q >> 1) | (e.E << (n - 1)); return emBits(q, n); } }, { passos: 1500 });
  });
}

test('Contadores: ciclo completo, a partir de cada estado', () => {
  const conferir = (circuito, proximo, max) => {
    assert.deepEqual(validarNetlist(circuito), []);
    for (let ini = 0; ini < max; ini++) {
      const s = criarSessao(circuito, { CK: 0 }, emBits(ini, 4));
      assert.equal(valor(s.valores, 4), ini, 'estado inicial');
      let q = ini;
      for (let i = 0; i < 5; i++) { s.clock(); q = proximo(q); assert.equal(valor(s.valores, 4), q, `de ${ini}`); s.clock(); assert.equal(valor(s.valores, 4), q, 'a descida não muda nada'); }
    }
  };
  conferir(C.circuitoContador(), (q) => (q + 1) % 16, 16);
  conferir(C.circuitoContador({ desce: true }), (q) => (q + 15) % 16, 16);
  for (let m = 2; m <= 16; m++) conferir(C.circuitoContador({ modulo: m }), (q) => (q + 1) % m, m);
});

test('Estado inicial: qualquer valor pode ser semeado, com o clock em 0 ou em 1', () => {
  for (const c of [C.C_LATCH_D, C.C_FF_D, C.C_FF_SR, C.C_FF_JK, C.C_FF_T]) for (const CK of [0, 1]) for (const Q of [0, 1]) {
    const s = criarSessao(c, { ...zeradas(c), D: Q, CK }, { Q });
    assert.deepEqual([s.valores.Q, s.valores.nQ], [Q, 1 - Q]);
    assert.ok(Object.values(s.valores).every((v) => v !== X));
  }
  assert.equal(memorias(C.circuitoRegistrador(4)).length, 8);
});

// ---------- fichas: tabelas, textos, desafios e desenhos ----------
const RUIM = /undefined|NaN|\[object/;
const lerQ = (f, v) => f.bits.reduce((t, b) => t * 2 + v[b], 0);
/** Aplica as entradas com o clock em repouso e dá um pulso, que passa pela borda ativa. */
function pulsar(f, entradas, estado) {
  const s = criarSessao(f.circuito, { ...f.inicial, ...entradas, CK: 0 }, estado);
  return s.clock().clock();
}
for (const base of CATALOGO_SEQ) for (const opcao of base.opcoes?.valores ?? [0]) {
  const f = fichaSeq(base.id, () => opcao), nome = `${f.nome}${opcao ? ` (${f.opcoes.texto(opcao)})` : ''}`;
  const comBorda = f.borda && f.id !== 'nivel-borda';

  test(`${nome}: tabelas iguais ao circuito`, () => {
    const coluna = f.tabela.colunas.indexOf('Qf');
    for (const l of f.tabela.linhas) {
      if (l.estado !== undefined) { assert.equal(lerQ(f, pulsar(f, {}, estadoDe(f, l.estado)).valores), l.celulas[coluna]); assert.equal(parseInt(l.celulas[1], 2), l.estado); continue; }
      if (!l.quando || coluna < 0) continue;
      // cada célula de entrada mostra o mesmo valor que a linha aplica
      for (const [e, x] of Object.entries(l.quando)) assert.equal(l.celulas[f.tabela.colunas.indexOf(f.rotulos[e] ?? e)], x, e);
      for (const qa of f.bits.length > 1 ? [0, 5, 10] : [0, 1]) {
        const s = comBorda ? pulsar(f, l.quando, estadoDe(f, qa)) : criarSessao(f.circuito, f.inicial.CK === undefined ? f.inicial : { ...f.inicial, CK: 0 }, estadoDe(f, qa)).mudar(l.quando);
        const c = l.celulas[coluna], v = s.valores;
        if (c === '*') assert.ok(comBorda ? v.Q === X : v.Q === v.nQ, 'erro lógico');
        else assert.equal(lerQ(f, v), c === 'Qa' ? qa : c === "Qa'" ? 1 - qa : c === 'D' ? lerQ({ bits: f.bits.map((b) => b.replace('Q', 'D')) }, v) : c, `linha ${l.celulas} com Qa = ${qa}`);
      }
    }
    // toda combinação de entradas acende uma única linha
    if (f.tabela.linhas[0].quando) for (let i = 0; i < 2 ** Math.min(6, f.circuito.entradas.length); i++) {
      const e = Object.fromEntries(f.circuito.entradas.slice(-6).map((n, j) => [n, (i >> j) & 1]));
      assert.equal(f.tabela.linhas.filter((l) => Object.entries(l.quando).every(([k, x]) => e[k] === x)).length, 1, JSON.stringify(e));
    }
    for (const [qa, qf, ...entradas] of f.excitacao?.linhas ?? []) for (const livre of [0, 1]) {
      const e = Object.fromEntries(entradas.map((x, i) => [f.excitacao.colunas[i + 2], x === '–' ? livre : x]));
      assert.equal(pulsar(f, e, { Q: qa }).valores.Q, qf, `${qa} → ${qf} com ${JSON.stringify(e)}`);
    }
  });

  test(`${nome}: ficha, frases e desafio`, () => {
    assert.equal(f.textos.length, TITULOS_TEXTOS.length);
    assert.ok(f.textos.every((t) => t.length > 15) && f.expressao && f.expressaoFalada && f.menu && f.familia);
    assert.deepEqual(Object.keys(f.inicial).sort(), [...f.circuito.entradas].sort());
    const s = criarSessao(f.circuito, f.inicial, estadoDe(f, 0));
    for (let i = 0; i < 150; i++) {
      assert.doesNotMatch(f.leitura(s.valores, s), RUIM);
      s.mudar({ [f.circuito.entradas[sorteio(f.circuito.entradas.length)]]: sorteio(2) });
      if (i % 3 && 'CK' in s.entradas) s.clock();
    }
    for (const x of f.sinais) assert.ok([0, 1, X].includes(lerSinal(x, s.valores)) || x.fios, x.net);
    assert.doesNotMatch(svgTempo(f.sinais, s.amostras, { largura: 700, rem: 16, borda: f.borda, nivel: f.nivel }), RUIM);
    for (const p of f.desafio) {
      assert.ok(p.solucao && p.pedido && p.dica && p.acerto);
      const t = criarSessao(f.circuito, p.inicial, estadoDe(f, p.estado));
      assert.ok(!p.certo(t.valores, t), `${p.pedido}: já começa resolvido`);
      assert.ok(p.solucao.some((e) => { t.mudar(e); return p.certo(t.valores, t); }), `${p.pedido}: a solução não funciona`);
      assert.ok(p.certo(t.valores, t), `${p.pedido}: a solução passa do ponto`);
    }
  });

  for (const estreito of [false, true]) test(`${nome}: desenho ${estreito ? 'estreito' : 'largo'} fiel ao circuito`, () => {
    const d = f.dentro(estreito);
    conferirDesenho(d, f.circuito, /^contador/.test(f.id) ? ['c4'] : []);
    conferirLigacoes(d, f.circuito);
    assert.doesNotMatch(desenharCircuito(d, { titulo: f.nome, rotulos: f.rotulos }), RUIM);
    for (const b of d.blocos.filter((x) => x.ficha)) { // o bloco abre uma ficha que tem os mesmos pinos
      const alvo = b.pagina ? fichaDe(b.ficha) : fichaSeq(b.ficha);
      assert.deepEqual(Object.keys(b.entradas).sort(), [...alvo.circuito.entradas].sort(), b.nome);
    }
  });
  if (!f.umaVisao) test(`${nome}: símbolo com todos os pinos`, () => {
    conferirDesenho(desenhoSimbolo(f.circuito, f.rotulos, f.borda), { ...f.circuito, constantes: {}, portas: [{ saidas: { Q: 'Q', nQ: 'nQ' } }] });
  });
}
