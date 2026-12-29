import test from 'node:test';
import assert from 'node:assert/strict';
import { combinacoes } from '../src/nucleo/logica.js';
import { validarNetlist, simular } from '../src/nucleo/netlist.js';
import { resolverChaves } from '../src/nucleo/chaves.js';
import { CATALOGO, TITULOS_TEXTOS, fichaDe } from '../src/componentes/catalogo.js';
import { explicarPorta, explicarCmos } from '../src/combinacionais/explicacao.js';
import { htmlTabela } from '../src/combinacionais/tabela.js';
import { dispor } from '../src/ui/disposicao.js';

// Comportamento esperado, escrito com aritmética comum e não com portas.
const n = (v, b, k) => Array.from({ length: k }, (_, i) => v[`${b}${i}`] * 2 ** i).reduce((a, c) => a + c, 0);
const bits = (x, b, k) => Object.fromEntries(Array.from({ length: k }, (_, i) => [`${b}${i}`, Math.floor(x / 2 ** i) % 2]));
/** V: a soma dos valores COM sinal sai da faixa de k bits. */
const soma = (v, k) => {
  const [a, b] = [n(v, 'A', k), n(v, 'B', k)], t = a + b + v.Cin, sinal = (x) => (x < 2 ** (k - 1) ? x : x - 2 ** k), st = sinal(a) + sinal(b) + v.Cin;
  return { ...bits(t % 2 ** k, 'S', k), Cout: Number(t >= 2 ** k), V: Number(st < -(2 ** (k - 1)) || st >= 2 ** (k - 1)) };
};
const s = (x) => ({ S: Number(x) });
const ESPERADO = {
  not: (v) => s(!v.A), and: (v) => s(v.A + v.B === 2), or: (v) => s(v.A + v.B > 0), nand: (v) => s(v.A + v.B < 2), nor: (v) => s(v.A + v.B === 0),
  xor: (v) => s(v.A !== v.B), xnor: (v) => s(v.A === v.B), buffer: (v) => s(v.A),
  'meio-somador': (v) => ({ S: (v.A + v.B) % 2, Cout: Number(v.A + v.B > 1) }),
  'somador-completo': (v) => ({ S: (v.A + v.B + v.Cin) % 2, Cout: Number(v.A + v.B + v.Cin > 1) }),
  'somador-4': (v) => soma(v, 4), 'somador-8': (v) => soma(v, 8),
  'subtrator-4': (v) => { const t = n(v, 'A', 4) - n(v, 'B', 4); return { ...bits((t + 16) % 16, 'S', 4), Cout: Number(t >= 0) }; },
  'incremento-4': (v) => { const t = n(v, 'A', 4) + 1; return { ...bits(t % 16, 'S', 4), Cout: Number(t > 15) }; },
  igualdade: (v, k) => ({ I: Number(n(v, 'A', k) === n(v, 'B', k)) }),
  magnitude: (v, k) => { const [a, b] = [n(v, 'A', k), n(v, 'B', k)]; return { G: Number(a > b), I: Number(a === b), L: Number(a < b) }; },
  'celula-igualdade': (v) => ({ Io: Number(v.Ii === 1 && v.A === v.B) }),
  'celula-magnitude': (v) => { const empate = !v.Gi && !v.Li; return { Go: Number(v.Gi || (empate && v.A > v.B)), Lo: Number(v.Li || (empate && v.A < v.B)) }; },
  'mux-2': (v) => ({ Y: v[`D${v.S}`] }), 'mux-4': (v) => ({ Y: v[`D${n(v, 'S', 2)}`] }), 'mux-8': (v) => ({ Y: v[`D${n(v, 'S', 3)}`] }),
  'demux-2': (v) => ({ Y0: 0, Y1: 0, [`Y${v.S}`]: v.D }), 'demux-4': (v) => ({ Y0: 0, Y1: 0, Y2: 0, Y3: 0, [`Y${n(v, 'S', 2)}`]: v.D }),
  decodificador: (v) => ({ Y0: 0, Y1: 0, Y2: 0, Y3: 0, [`Y${n(v, 'A', 2)}`]: 1 }),
  codificador: (v) => { const m = [3, 2, 1, 0].find((i) => v[`D${i}`]); return { ...bits(m ?? 0, 'Y', 2), V: Number(m !== undefined) }; },
  'xor-com-nand': (v) => s(v.A !== v.B), maioria: (v) => s(v.A + v.B + v.C >= 2), alarme: (v) => s(v.L && (v.O || v.J)),
  display: (v) => { const aceso = ['abcdef', 'bc', 'abdeg', 'abcdg'][n(v, 'A', 2)]; return Object.fromEntries([...'acefg'].map((l) => [l, Number(aceso.includes(l))])); },
  paridade: (v) => ({ P: (v.D2 + v.D1 + v.D0) % 2, E: v.N }),
};

/** Todas as combinações até 11 entradas; acima disso (8 bits), casos sorteados de forma repetível. */
function amostras(circuito) {
  const k = circuito.entradas.length;
  const nomear = (b) => Object.fromEntries(circuito.entradas.map((e, i) => [e, b[i]]));
  if (k <= 11) return combinacoes(k).map(nomear);
  let semente = 7;
  const m = Math.floor(k / 2);
  const lista = Array.from({ length: 1500 }, (_, i) => {
    const b = Array.from({ length: k }, () => { semente = (semente * 1103515245 + 12345) % 2147483648; return semente > 1073741824 ? 1 : 0; });
    if (i % 2) for (let j = 0; j < m; j++) if (j !== i % m) b[j + m] = b[j]; // números quase iguais
    if (i % 10 === 0) for (let j = 0; j < m; j++) b[j + m] = b[j];
    return nomear(b);
  });
  return [...lista, nomear(Array(k).fill(0)), nomear(Array(k).fill(1))];
}

const RUIM = /undefined|NaN|\[object/;
for (const base of CATALOGO) for (const largura of base.larguras ?? [0]) {
  const f = fichaDe(base.id, largura), { circuito, cmos } = f, nome = `${f.nome}${largura ? ` (${largura} bits)` : ''}`;

  test(`${nome}: função correta`, () => {
    assert.ok(ESPERADO[f.id], 'falta a função esperada');
    assert.deepEqual(validarNetlist(circuito), []);
    for (const e of amostras(circuito)) {
      const { valores, oscilou } = simular(circuito, e), certo = ESPERADO[f.id](e, largura);
      assert.equal(oscilou, false);
      assert.deepEqual(Object.keys(certo).sort(), [...circuito.saidas].sort());
      for (const k of circuito.saidas) assert.equal(valores[k], certo[k], `${k} em ${JSON.stringify(e)}`);
      assert.doesNotMatch(explicarPorta(f, valores), RUIM);
    }
  });

  test(`${nome}: ficha completa e desafio com solução`, () => {
    assert.equal(f.textos.length, TITULOS_TEXTOS.length);
    assert.ok(f.textos.every((t) => t.length > 15) && f.expressao && f.expressaoFalada && f.menu && f.familia);
    for (const c of [f.inicial, ...(f.casos ?? [])]) if (c) assert.equal(c.length, circuito.entradas.length);
    assert.doesNotMatch(htmlTabela(f, false, f.inicial ?? circuito.entradas.map(() => 0)), RUIM);
    for (const p of f.desafio) {
      const testar = (e) => { const c = cmos && resolverChaves(cmos, e); const v = p.visao === 'transistores' ? c.valores : simular(circuito, e).valores;
        const ok = !!p.certo(v, c); if (!ok) assert.doesNotMatch(p.erro?.(v, c) ?? p.dica, RUIM); return ok; };
      assert.equal(p.inicial.length, circuito.entradas.length, p.pedido);
      assert.equal(testar(Object.fromEntries(circuito.entradas.map((e, i) => [e, p.inicial[i]]))), false, `${p.pedido}: já começa resolvido`);
      const k = circuito.entradas.length;
      const universo = k <= 11 ? amostras(circuito) : [...amostras(circuito), Object.fromEntries(circuito.entradas.map((e) => [e, e === 'A0' ? 1 : 0])),
        ...(p.solucao ? [Object.fromEntries(circuito.entradas.map((e, i) => [e, p.solucao[i]]))] : [])];
      assert.ok(universo.some(testar), `${p.pedido}: sem solução`);
    }
  });

  for (const estreito of [false, true]) test(`${nome}: desenho ${estreito ? 'estreito' : 'largo'} fiel ao circuito`, () => {
    const d = typeof f.desenho === 'function' ? f.desenho(estreito) : f.desenho ?? dispor(circuito, estreito, f.rotulos);
    conferirDesenho(d, circuito);
  });

  if (cmos) test(`${nome}: CMOS igual à porta, sem curto e sem flutuar`, () => {
    for (const e of amostras(circuito)) {
      const r = resolverChaves(cmos, e);
      assert.equal(r.valores.S, ESPERADO[f.id](e).S, JSON.stringify(e));
      assert.deepEqual(r.curtos, []);
      for (const i of cmos.internas ?? []) assert.ok([0, 1].includes(r.valores[i]));
      assert.ok(r.ateVDD.length > 0 !== r.ateGND.length > 0, 'exatamente uma rede conduz');
      const frase = explicarCmos(r, cmos, f.rotulos);
      assert.doesNotMatch(frase, RUIM);
    }
    for (const estreito of [false, true]) {
      const d = cmos.desenho(estreito), ids = cmos.transistores.map((t) => t.id);
      assert.deepEqual(d.transistores.map((t) => t.id).sort(), [...ids].sort());
      for (const x of d.fios) for (const t of x.ramo ?? []) assert.ok(ids.includes(t), t);
      conferirCmos(d, cmos);
    }
  });
}

test('Subtrator: a frase diz a verdade nas 256 contas', () => {
  const f = fichaDe('subtrator-4');
  for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) {
    const { valores } = simular(f.circuito, { ...bits(a, 'A', 4), ...bits(b, 'B', 4) }), frase = f.leitura(valores).replace(/<[^>]+>/g, '');
    const dif = a - b, d4 = ((dif + 16) % 16).toString(2).padStart(4, '0');
    assert.ok(frase.startsWith(`${a} − ${b} = ${dif}.`), frase);
    assert.equal(frase.includes('não houve empréstimo'), dif >= 0, frase);
    assert.equal(/(?<!não )houve empréstimo/.test(frase), dif < 0, frase);
    if (dif < 0) assert.ok(frase.includes(`D = ${d4}`), frase);
    assert.equal(frase.includes('em complemento de dois'), dif < 0 && dif >= -8, frase);
    if (dif < -8) assert.ok(frase.includes(`de ${(dif + 32).toString(2)}.`), frase);
  }
});

test('Somadores: a frase separa vai-um de overflow com sinal', () => {
  for (const [id, k, contas] of [['somador-4', 4, [[2, 3, 0, 0, 0], [5, 3, 0, 0, 1], [15, 1, 0, 1, 0], [8, 8, 0, 1, 1], [7, 0, 1, 0, 1]]], ['somador-8', 8, [[127, 1, 0, 0, 1], [255, 1, 0, 1, 0], [128, 128, 0, 1, 1], [15, 1, 0, 0, 0]]]]) {
    const f = fichaDe(id);
    for (const [a, b, Cin, cout, v] of contas) {
      const { valores } = simular(f.circuito, { ...bits(a, 'A', k), ...bits(b, 'B', k), Cin }), frase = f.leitura(valores).replace(/<[^>]+>/g, '');
      assert.ok(frase.includes(`(Cout = ${cout})`) && frase.includes(`(V = ${v})`) && frase.includes(` = ${a + b + Cin}.`), frase);
    }
  }
  assert.match(fichaDe('somador-4').leitura(simular(fichaDe('somador-4').circuito, { ...bits(5, 'A', 4), ...bits(3, 'B', 4), Cin: 0 }).valores), /Σ parece −8/);
});

test('Display: os segmentos desenhados formam 0, 1, 2 e 3', () => {
  const f = fichaDe('display');
  ['a, b, c, d, e, f', 'b, c', 'a, b, d, e, g', 'a, b, c, d, g'].forEach((acesos, i) => {
    const { valores } = simular(f.circuito, bits(i, 'A', 2));
    assert.ok(f.leitura(valores).includes(`<b>${i}</b>`) && f.leitura(valores).includes(`<b>${acesos}</b>`));
    const desenhados = [...f.desenho(false).fixos.matchAll(/class="segmento" (?:data-net="(\w)"|data-v="1")[^]*?<text y="5">(\w)</g)].filter(([, fio]) => !fio || valores[fio]).map((m) => m[2]);
    assert.equal(desenhados.join(', '), acesos);
  });
});

// ---------- geometria ----------
function segmentos(d) {
  return d.fios.flatMap((f) => {
    const out = []; let x, y;
    for (const [, c, a, b] of f.d.matchAll(/([MHV])(-?[\d.]+)(?: (-?[\d.]+))?/g)) {
      const de = [x, y];
      if (c === 'M') { x = +a; y = +b; continue; }
      if (c === 'H') x = +a; else y = +a;
      out.push({ net: f.net, x1: Math.min(de[0], x), x2: Math.max(de[0], x), y1: Math.min(de[1], y), y2: Math.max(de[1], y) });
    }
    return out;
  });
}
/** Fios diferentes podem se cruzar, mas nunca correr um sobre o outro. */
function semSobreposicao(segs) {
  segs.forEach((a, i) => segs.slice(i + 1).forEach((b) => {
    if (a.net === b.net) return;
    const h = a.y1 === a.y2 && b.y1 === b.y2 && Math.abs(a.y1 - b.y1) < 4 && Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1) > 1;
    const v = a.x1 === a.x2 && b.x1 === b.x2 && Math.abs(a.x1 - b.x1) < 4 && Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1) > 1;
    assert.ok(!h && !v, `${a.net} corre sobre ${b.net}: ${JSON.stringify([a, b])}`);
  }));
}
function dentroDaCaixa(d, segs) {
  const [x, y, l, a] = d.caixa;
  for (const g of segs) assert.ok(g.x1 >= x && g.x2 <= x + l && g.y1 >= y && g.y2 <= y + a, `fio ${g.net} fora do quadro`);
  for (const t of [...d.entradas, ...d.saidas]) assert.ok(t.x - 28 >= x && t.x + 28 <= x + l && t.y - 28 >= y && t.y + 28 <= y + a, `${t.net} fora do quadro`);
}
const ehCadeia = (d) => !!d.etiquetas; // cadeias distribuem os bits na horizontal
function conferirDesenho(d, circuito) {
  const segs = segmentos(d);
  semSobreposicao(segs);
  dentroDaCaixa(d, segs);
  assert.deepEqual(d.entradas.map((t) => t.net).sort(), [...circuito.entradas].sort());
  assert.deepEqual(d.saidas.map((t) => t.net).sort(), [...circuito.saidas].sort());
  if (!ehCadeia(d)) for (const lado of ['entradas', 'saidas']) { // de cima para baixo, na ordem da ficha
    const ys = circuito[lado].map((x) => d[lado].find((t) => t.net === x).y);
    assert.deepEqual(ys, [...ys].sort((a, b) => a - b), `${lado} fora de ordem`);
  }
  assert.equal(d.portas.length + (d.blocos?.length ?? 0), circuito.portas.length);
  const fios = new Set([...circuito.entradas, ...Object.keys(circuito.constantes ?? {}), ...circuito.portas.flatMap((p) => (p.saida ? [p.saida] : Object.values(p.saidas)))]);
  assert.deepEqual(new Set(d.fios.map((f) => f.net)), fios);
  // todo pino de bloco tem um fio do seu sinal encostado na borda
  for (const b of d.blocos ?? []) for (const net of [...Object.values(b.entradas), ...Object.values(b.saidas)]) {
    const [l, r, t, u] = [b.x - b.w / 2, b.x + b.w / 2, b.y - b.h / 2, b.y + b.h / 2];
    assert.ok(segs.some((g) => g.net === net && g.x2 >= l - 1 && g.x1 <= r + 1 && g.y2 >= t - 1 && g.y1 <= u + 1), `${net} não encosta em ${b.id}`);
  }
  // nenhum fio atravessa o interior de uma porta ou de um bloco
  const caixas = [...d.portas.filter((p) => !p.gira).map((p) => [p.x + p.w * 0.3, p.x + p.w * 0.9, p.y - p.h * 0.3, p.y + p.h * 0.3]),
    ...(d.blocos ?? []).map((b) => [b.x - b.w / 2 + 3, b.x + b.w / 2 - 3, b.y - b.h / 2 + 3, b.y + b.h / 2 - 3])];
  for (const [x1, x2, y1, y2] of caixas) for (const g of segs) assert.ok(g.x2 <= x1 || g.x1 >= x2 || g.y2 <= y1 || g.y1 >= y2, `${g.net} atravessa uma peça`);
}
/** Cada terminal de transistor precisa tocar um fio (ou etiqueta) do sinal correto. */
function conferirCmos(d, cmos) {
  const segs = segmentos(d);
  semSobreposicao(segs);
  dentroDaCaixa(d, segs);
  const toca = (net, x, y) => segs.some((g) => g.net === net && x >= g.x1 - 0.1 && x <= g.x2 + 0.1 && y >= g.y1 - 0.1 && y <= g.y2 + 0.1);
  for (const t of cmos.transistores) {
    const { x, y } = d.transistores.find((p) => p.id === t.id);
    assert.ok(toca(t.porta, x - 40, y), `porta de ${t.id} em ${t.porta}`);
    assert.ok(toca(t.a, x + 18, y - 40), `cima de ${t.id} em ${t.a}`);
    assert.ok(toca(t.b, x + 18, y + 40), `baixo de ${t.id} em ${t.b}`);
  }
}
