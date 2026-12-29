// Circuitos CMOS das portas: transistores (topologia) e desenho (geometria).
// O desenho é montado por partes; cada parte devolve { fios, nos, transistores, fixos... }.
// Um transistor em (cx, y) tem canal em x = cx+18, terminais em y±40 e porta em cx-40.

const juntar = (...partes) => {
  const d = { fios: [], nos: [], transistores: [], etiquetas: [], entradas: [], saidas: [], fixos: '' };
  for (const p of partes) for (const [k, v] of Object.entries(p)) d[k] = k === 'fixos' ? d.fixos + v : Array.isArray(d[k]) ? [...d[k], ...v] : v;
  return d;
};
const trilhoVdd = (x1, x2, y, texto) => `<path class="trilho" d="M${x1} ${y}H${x2}"/><text class="trilho-rotulo" x="${x2 + 12}" y="${y + 6}">${texto}</text>`;
const simboloGnd = (x, y, texto) => `<path class="trilho" d="M${x - 26} ${y}H${x + 26}M${x - 16} ${y + 11}H${x + 16}M${x - 6} ${y + 22}H${x + 6}"/><text class="trilho-rotulo" x="${x + 40}" y="${y + 18}">${texto}</text>`;
const VDD1 = 'VDD (nível 1)', GND0 = 'GND (nível 0)';

/** Inversor com canal em x e VDD em y; a entrada chega em (x-90, y+130). */
function inversor({ x, y, p, n, e, s, saida, longo = false, ordem = 1 }) {
  const f = (net, d, ramo, mao) => ({ net, d, ramo, mao, estagio: s, ordem });
  return {
    fios: [
      { net: e, d: `M${x - 90} ${y + 130}V${y + 70}H${x - 58}`, ordem: ordem - 1 }, { net: e, d: `M${x - 90} ${y + 130}V${y + 190}H${x - 58}`, ordem: ordem - 1 },
      f('VDD', `M${x} ${y}V${y + 30}`, [p]), f(s, `M${x} ${y + 110}V${y + 130}`, [p]), f(s, `M${x} ${y + 130}H${x + saida}`, [p, n], 'dupla'),
      f(s, `M${x} ${y + 130}V${y + 150}`, [n]), f('GND', `M${x} ${y + 230}V${y + 250}`, [n]),
    ],
    nos: [{ net: e, x: x - 90, y: y + 130 }, { net: s, x, y: y + 130 }],
    transistores: [{ id: p, x: x - 18, y: y + 70 }, { id: n, x: x - 18, y: y + 190 }],
    fixos: trilhoVdd(x - 28, x + 28, y, longo ? VDD1 : 'VDD') + simboloGnd(x, y + 252, longo ? GND0 : 'GND'),
  };
}
const transistoresInversor = (p, n, e, s) => [{ id: p, tipo: 'P', porta: e, a: 'VDD', b: s }, { id: n, tipo: 'N', porta: e, a: s, b: 'GND' }];

/** Rede da NAND: P em paralelo, N em série. A saída termina em (398, 200). */
function redeNand(s) {
  const f = (net, d, ramo, mao) => ({ net, d, ramo, mao, estagio: s, ordem: 1 });
  return {
    entradas: [{ net: 'A', x: 44, y: 120 }, { net: 'B', x: 44, y: 370 }],
    fios: [
      { net: 'A', d: 'M75 120H120' }, { net: 'A', d: 'M98 120V270H262' }, { net: 'B', d: 'M75 370H262' }, { net: 'B', d: 'M140 370V235H296V120H340' },
      f('VDD', 'M178 40V80', ['P1']), f('VDD', 'M398 40V80', ['P2']), f(s, 'M178 160V200H320', ['P1']), f(s, 'M398 160V200', ['P2']),
      f(s, 'M320 200H398', ['P1', 'N1'], 'dupla'), f(s, 'M320 200V230', ['N1']), f('M', 'M320 310V330', ['N1']), f('GND', 'M320 410V440', ['N2']),
    ],
    nos: [{ net: 'A', x: 98, y: 120 }, { net: 'B', x: 140, y: 370 }, { net: s, x: 320, y: 200 }, { net: s, x: 398, y: 200 }],
    transistores: [{ id: 'P1', x: 160, y: 120 }, { id: 'P2', x: 380, y: 120 }, { id: 'N1', x: 302, y: 270 }, { id: 'N2', x: 302, y: 370 }],
    fixos: trilhoVdd(150, 430, 40, VDD1) + simboloGnd(320, 442, GND0),
  };
}
const transistoresNand = (s) => [
  { id: 'P1', tipo: 'P', porta: 'A', a: 'VDD', b: s }, { id: 'P2', tipo: 'P', porta: 'B', a: 'VDD', b: s },
  { id: 'N1', tipo: 'N', porta: 'A', a: s, b: 'M' }, { id: 'N2', tipo: 'N', porta: 'B', a: 'M', b: 'GND' }];

/** Rede da NOR: P em série, N em paralelo. A saída termina em (398, 290). */
function redeNor(s) {
  const f = (net, d, ramo, mao) => ({ net, d, ramo, mao, estagio: s, ordem: 1 });
  return {
    entradas: [{ net: 'A', x: 44, y: 110 }, { net: 'B', x: 44, y: 220 }],
    fios: [
      { net: 'A', d: 'M75 110H262' }, { net: 'A', d: 'M98 110V370H120' }, { net: 'B', d: 'M75 220H140V210H262' }, { net: 'B', d: 'M140 220V255H296V370H340' },
      f('VDD', 'M320 40V70', ['P1']), f('M', 'M320 150V170', ['P2']), f(s, 'M320 250V290', ['P2']),
      f(s, 'M320 290H398', ['P2', 'N1'], 'dupla'), f(s, 'M320 290H178V330', ['N1']), f(s, 'M398 290V330', ['N2']),
      f('GND', 'M178 410V440', ['N1']), f('GND', 'M398 410V440', ['N2']),
    ],
    nos: [{ net: 'A', x: 98, y: 110 }, { net: 'B', x: 140, y: 220 }, { net: s, x: 320, y: 290 }, { net: s, x: 398, y: 290 }],
    transistores: [{ id: 'P1', x: 302, y: 110 }, { id: 'P2', x: 302, y: 210 }, { id: 'N1', x: 160, y: 370 }, { id: 'N2', x: 380, y: 370 }],
    fixos: `${trilhoVdd(290, 350, 40, VDD1)}<path class="trilho" d="M150 442H430"/><text class="trilho-rotulo" x="150" y="470">${GND0}</text>`,
  };
}
const transistoresNor = (s) => [
  { id: 'P1', tipo: 'P', porta: 'A', a: 'VDD', b: 'M' }, { id: 'P2', tipo: 'P', porta: 'B', a: 'M', b: s },
  { id: 'N1', tipo: 'N', porta: 'A', a: s, b: 'GND' }, { id: 'N2', tipo: 'N', porta: 'B', a: s, b: 'GND' }];

const saidaDaRede = (s, d, ramo) => ({ fios: [{ net: s, d, ramo, mao: 'dupla', estagio: s, ordem: 1 }] });

export const CMOS_NOT = {
  saida: 'S', transistores: transistoresInversor('P1', 'N1', 'A', 'S'),
  desenho: () => juntar(inversor({ x: 320, y: 40, p: 'P1', n: 'N1', e: 'A', s: 'S', saida: 199, longo: true }), {
    caixa: [6, 10, 582, 318], entradas: [{ net: 'A', x: 44, y: 170 }], saidas: [{ net: 'S', x: 550, y: 170 }], fios: [{ net: 'A', d: 'M75 170H230' }] }),
};
export const CMOS_NAND = {
  saida: 'S', transistores: transistoresNand('S'),
  desenho: () => juntar(redeNand('S'), saidaDaRede('S', 'M398 200H519', ['P1', 'P2', 'N1']), { caixa: [6, 10, 582, 468], saidas: [{ net: 'S', x: 550, y: 200 }] }),
};
export const CMOS_NOR = {
  saida: 'S', transistores: transistoresNor('S'),
  desenho: () => juntar(redeNor('S'), saidaDaRede('S', 'M398 290H519', ['P2', 'N1', 'N2']), { caixa: [6, 10, 582, 474], saidas: [{ net: 'S', x: 550, y: 290 }] }),
};

/** AND e OR: rede inversora + inversor, ao lado (tela larga) ou abaixo (celular). */
const doisEstagios = (rede, transistores, ramo, yS) => ({
  saida: 'S', internas: ['Y'], transistores: [...transistores('Y'), ...transistoresInversor('P3', 'N3', 'Y', 'S')],
  desenho: (estreito) => (estreito
    ? juntar(rede('Y'), saidaDaRede('Y', `M398 ${yS}H562V490H230V650`, ramo), inversor({ x: 320, y: 520, p: 'P3', n: 'N3', e: 'Y', s: 'S', saida: 199, ordem: 2 }),
      { caixa: [6, 10, 582, 800], saidas: [{ net: 'S', x: 550, y: 650 }] })
    : juntar(rede('Y'), saidaDaRede('Y', `M398 ${yS}H530`, ramo), inversor({ x: 620, y: yS - 130, p: 'P3', n: 'N3', e: 'Y', s: 'S', saida: 109, ordem: 2 }),
      { caixa: [6, 10, 792, 474], saidas: [{ net: 'S', x: 760, y: yS }] })),
});
export const CMOS_AND = doisEstagios(redeNand, transistoresNand, ['P1', 'P2', 'N1'], 200);
export const CMOS_OR = doisEstagios(redeNor, transistoresNor, ['P2', 'N1', 'N2'], 290);

/** Núcleo da XOR. As portas dos transistores são ligadas por nome (etiquetas). */
function nucleoXor(dx, dy) {
  const f = (net, d, ramo, mao) => ({ net, d, ramo, mao, estagio: 'S', ordem: 2 });
  const [x1, x2] = [dx + 178, dx + 398], y = (v) => dy + v;
  const postos = [['P1', x1, 110, 'nA'], ['P2', x1, 210, 'B'], ['P3', x2, 110, 'A'], ['P4', x2, 210, 'nB'],
    ['N1', x1, 330, 'A'], ['N2', x1, 430, 'B'], ['N3', x2, 330, 'nA'], ['N4', x2, 430, 'nB']];
  const coluna = (x, [pa, pb, na, nb], [m, k]) => [
    f('VDD', `M${x} ${y(40)}V${y(70)}`, [pa]), f(m, `M${x} ${y(150)}V${y(170)}`, [pb]), f('S', `M${x} ${y(250)}V${y(270)}`, [pb]),
    f('S', `M${x} ${y(270)}V${y(290)}`, [na]), f(k, `M${x} ${y(370)}V${y(390)}`, [na]), f('GND', `M${x} ${y(470)}V${y(500)}`, [nb])];
  return {
    fios: [...coluna(x1, ['P1', 'P2', 'N1', 'N2'], ['M1', 'M3']), ...coluna(x2, ['P3', 'P4', 'N3', 'N4'], ['M2', 'M4']),
      f('S', `M${x1} ${y(270)}H${x2}`, ['P2', 'N1'], 'dupla'), f('S', `M${x2} ${y(270)}H${dx + 489}`, ['P2', 'P4', 'N1', 'N3'], 'dupla'),
      ...postos.map(([, x, yy, net]) => ({ net, d: `M${x - 84} ${y(yy)}H${x - 58}`, ordem: 1 }))],
    nos: [{ net: 'S', x: x1, y: y(270) }, { net: 'S', x: x2, y: y(270) }],
    transistores: postos.map(([id, x, yy]) => ({ id, x: x - 18, y: y(yy) })),
    etiquetas: postos.map(([, x, yy, net]) => ({ net, x: x - 102, y: y(yy) })),
    saidas: [{ net: 'S', x: dx + 520, y: y(270) }],
    fixos: `${trilhoVdd(dx + 150, dx + 430, y(40), 'VDD')}<path class="trilho" d="M${dx + 150} ${y(502)}H${dx + 430}"/><text class="trilho-rotulo" x="${dx + 442}" y="${y(508)}">GND</text>`,
  };
}
const inversorXor = (x, y, p, n, e, s, xEntrada) => juntar(inversor({ x, y, p, n, e, s, saida: 44 }), {
  entradas: [{ net: e, x: xEntrada, y: y + 130 }], fios: [{ net: e, d: `M${xEntrada + 31} ${y + 130}H${x - 90}` }], etiquetas: [{ net: s, x: x + 62, y: y + 130 }] });
export const CMOS_XOR = {
  saida: 'S', internas: ['nA', 'nB'],
  transistores: [
    ...transistoresInversor('P5', 'N5', 'A', 'nA'), ...transistoresInversor('P6', 'N6', 'B', 'nB'),
    { id: 'P1', tipo: 'P', porta: 'nA', a: 'VDD', b: 'M1' }, { id: 'P2', tipo: 'P', porta: 'B', a: 'M1', b: 'S' },
    { id: 'P3', tipo: 'P', porta: 'A', a: 'VDD', b: 'M2' }, { id: 'P4', tipo: 'P', porta: 'nB', a: 'M2', b: 'S' },
    { id: 'N1', tipo: 'N', porta: 'A', a: 'S', b: 'M3' }, { id: 'N2', tipo: 'N', porta: 'B', a: 'M3', b: 'GND' },
    { id: 'N3', tipo: 'N', porta: 'nA', a: 'S', b: 'M4' }, { id: 'N4', tipo: 'N', porta: 'nB', a: 'M4', b: 'GND' }],
  desenho: (estreito) => (estreito
    ? juntar(inversorXor(180, 40, 'P5', 'N5', 'A', 'nA', 40), inversorXor(478, 40, 'P6', 'N6', 'B', 'nB', 334), nucleoXor(0, 310), { caixa: [2, 10, 588, 824] })
    : juntar(inversorXor(190, 40, 'P5', 'N5', 'A', 'nA', 44), inversorXor(190, 350, 'P6', 'N6', 'B', 'nB', 44), nucleoXor(280, 40), { caixa: [6, 10, 836, 630] })),
};
