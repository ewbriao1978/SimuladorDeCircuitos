// Circuitos de n bits feitos de células iguais em cadeia: cada bit é um bloco,
// e um ou dois fios passam de célula em célula (o vai-um, por exemplo).
// Bit mais significativo sempre à esquerda, como se escreve no papel.
//
// spec: {
//   n, celula: { circuito, titulo, ficha, nome },
//   fluxo: 'esquerda' (soma: do bit 0 para cima) | 'direita' (comparação: do MSB para baixo),
//   elos: [{ entra, sai, inicio }]   pinos encadeados; `inicio` = fio que alimenta a 1ª célula
//   barramentos: ['A','B'], negaB, porBit: 'S' (pino de saída por célula),
//   entradas, saidas, constantes, extras: portas depois da cadeia
//   passo: distância entre células; medeElo: mostra o valor de cada elo interno
//   overflow: 'V' acrescenta a XOR dos dois últimos vai-uns
// }

import { pontaSaida, recuoEntrada } from './disposicao.js';

export function circuitoCadeia(spec) {
  const { n, celula, fluxo, elos, barramentos, negaB, porBit } = spec;
  const portas = [];
  const ordem = Array.from({ length: n }, (_, k) => (fluxo === 'esquerda' ? k : n - 1 - k));
  const fioElo = (e, k) => (k === 0 ? e.inicio : k === n ? e.fim : `${e.sai}${k}`);
  ordem.forEach((bit, k) => {
    if (negaB) portas.push({ id: `inv${bit}`, tipo: 'NOT', entradas: [`B${bit}`], saida: `nB${bit}` });
    const entradas = {};
    for (const e of elos) entradas[e.entra] = fioElo(e, k);
    for (const b of barramentos) entradas[b] = b === 'B' && negaB ? `nB${bit}` : `${b}${bit}`;
    const saidas = Object.fromEntries(elos.map((e) => [e.sai, fioElo(e, k + 1)]));
    if (porBit) saidas[porBit] = `${porBit}${bit}`;
    portas.push({ id: `bit${bit}`, tipo: 'BLOCO', circuito: celula.circuito, titulo: celula.titulo, ficha: celula.ficha,
      nome: `${celula.nome} do bit ${bit}`, entradas, saidas });
  });
  const bits = (b) => Array.from({ length: n }, (_, i) => `${b}${n - 1 - i}`);
  return {
    entradas: [...barramentos.flatMap(bits), ...(spec.entradas ?? [])],
    saidas: [...(spec.saidasAntes ?? []), ...(porBit ? bits(porBit) : []), ...(spec.saidas ?? [])],
    constantes: spec.constantes, portas: [...portas, ...(spec.extras ?? [])],
  };
}

const YELO = 277, T = 28;

export function desenhoCadeia(spec, circuito, estreito = false) {
  const { n, fluxo, elos, barramentos, negaB, porBit } = spec;
  const PASSO = spec.passo ?? 104;
  const porLinha = estreito ? Math.min(4, n) : n, linhas = Math.ceil(n / porLinha);
  const d = { fios: [], nos: [], portas: [], blocos: [], entradas: [], saidas: [], etiquetas: [], medidores: [] };
  const direita = fluxo === 'direita', altLinha = 366;
  const xe = 0, xd = porLinha * PASSO, vao = PASSO / 2 - 42; // bordas da faixa de células
  const yElo = (i) => (elos.length === 1 ? YELO : YELO - 15 + 30 * i);
  const celulas = circuito.portas.filter((p) => p.tipo === 'BLOCO');

  celulas.forEach((bloco, k) => {
    const bit = Number(bloco.id.slice(3)), pos = n - 1 - bit;
    const linha = Math.floor(pos / porLinha), cx = xe + (pos % porLinha + 0.5) * PASSO, y0 = linha * altLinha;
    d.blocos.push({ ...bloco, x: cx, y: y0 + YELO, w: 84, h: 74, simples: true });
    if (barramentos.length === 2) {
      d.entradas.push({ net: `A${bit}`, x: cx - 14, y: y0 + 60, t: T, rotulo: 'cadeia' }, { net: `B${bit}`, x: cx + 14, y: y0 + 150, t: T, rotulo: 'cadeia' });
      d.fios.push({ net: `A${bit}`, d: `M${cx - 30} ${y0 + 88}V${y0 + 240}` }, { net: `B${bit}`, d: `M${cx + 14} ${y0 + 178}V${y0 + (negaB ? 192 : 240)}` });
      if (negaB) {
        d.portas.push({ tipo: 'NOT', x: cx + 14, y: y0 + 192, w: 26, h: 14, gira: 90 });
        d.fios.push({ net: `nB${bit}`, d: `M${cx + 14} ${y0 + 228}V${y0 + 240}` });
      }
    } else {
      d.entradas.push({ net: `A${bit}`, x: cx, y: y0 + 150, t: T, rotulo: 'cadeia' });
      d.fios.push({ net: `A${bit}`, d: `M${cx} ${y0 + 178}V${y0 + 240}` });
    }
    if (porBit) {
      d.fios.push({ net: `${porBit}${bit}`, d: `M${cx} ${y0 + 314}V${y0 + 344}`, ordem: k + 1 });
      d.saidas.push({ net: `${porBit}${bit}`, x: cx, y: y0 + 372, t: T, rotulo: 'baixo' });
    }
    if (k === 0) return;
    elos.forEach((e, i) => { // elo que chega da célula anterior
      const net = bloco.entradas[e.entra], y = yElo(i);
      if (!direita) d.fios.push({ net, d: `M${cx + PASSO - 42} ${y}H${cx + 42}`, ordem: k });
      else if (pos % porLinha) d.fios.push({ net, d: `M${cx - PASSO + 42} ${y0 + y}H${cx - 42}`, ordem: k });
      else { // vira a linha sem cruzar: por fora à direita, por baixo e de volta à esquerda
        const ultimo = i === elos.length - 1, a = y0 - altLinha;
        const fora = xd + (ultimo ? 6 : 22), baixo = a + (ultimo ? 334 : 350), volta = xe - (ultimo && i ? 22 : 6);
        d.fios.push({ net, d: `M${xd - vao} ${a + y}H${fora}V${baixo}H${volta}V${y0 + y}H${cx - 42}`, ordem: k });
      }
    });
  });

  // pontas da cadeia
  const yFim = (linhas - 1) * altLinha, inicioX = direita ? xe + vao : xd - vao, sinal = direita ? -1 : 1;
  elos.forEach((e, i) => {
    const x = inicioX + sinal * 36;
    if (e.inicio in (spec.constantes ?? {})) {
      d.fios.push({ net: e.inicio, d: `M${x} ${yElo(i)}H${inicioX}` });
      d.etiquetas.push({ net: e.inicio, x: x + sinal * 16, y: yElo(i), texto: String(spec.constantes[e.inicio]) });
    } else {
      d.entradas.push({ net: e.inicio, x: inicioX + sinal * 74, y: yElo(i), t: T, rotulo: 'cadeia' });
      d.fios.push({ net: e.inicio, d: `M${inicioX + sinal * 46} ${yElo(i)}H${inicioX}` });
    }
  });
  const fimX = direita ? xd - vao : xe + vao, ponta = (net, x, y) => d.saidas.push({ net, x, y, t: T, rotulo: 'cima' });
  let xMax = xd + (direita ? 30 : 100);
  if (elos.length === 1) {
    d.fios.push({ net: elos[0].fim, d: `M${fimX} ${yFim + YELO}H${fimX - sinal * 46}`, ordem: n });
    ponta(elos[0].fim, fimX - sinal * 74, yFim + YELO);
    if (direita) xMax = fimX + 110;
  } else { // comparador: maior (em cima), igual (NOR no meio), menor (embaixo)
    const [maior, menor] = elos.map((e) => e.fim), y = yFim + YELO, xt = fimX + 158, alto = y - 98, baixo = y + 98;
    d.fios.push({ net: maior, d: `M${fimX} ${y - 15}H${fimX + 60}`, ordem: n }, { net: maior, d: `M${fimX + 32} ${y - 15}V${alto}H${xt - T}`, ordem: n },
      { net: menor, d: `M${fimX} ${y + 15}H${fimX + 60}`, ordem: n }, { net: menor, d: `M${fimX + 32} ${y + 15}V${baixo}H${xt - T}`, ordem: n },
      { net: spec.extras[0].saida, d: `M${fimX + 108} ${y}H${xt - T}`, ordem: n + 1 });
    d.nos.push({ net: maior, x: fimX + 32, y: y - 15 }, { net: menor, x: fimX + 32, y: y + 15 });
    d.portas.push({ tipo: 'NOR', x: fimX + 54, y, w: 41, h: 28 });
    ponta(maior, xt, alto); ponta(spec.extras[0].saida, xt, y); ponta(menor, xt, baixo);
    xMax = xt + 40;
  }
  if (spec.medeElo) celulas.slice(1).forEach((b, k) => d.medidores.push({ net: b.entradas[elos[0].entra], x: xd - (k + 1) * PASSO, y: YELO, nome: `C${k + 1}` }));
  if (spec.overflow) { // V = XOR do vai-um que entra no último bit com o que sai dele
    const cx = PASSO / 2, w = 52, h = 28, y = 462, [entra, sai] = [celulas.at(-1).entradas[elos[0].entra], elos[0].fim];
    const alvoY = y + recuoEntrada('XOR', w, h, 14), fim = y + pontaSaida('XOR', w) + 6;
    d.fios.push({ net: sai, d: `M-13 ${YELO}V448H${cx - 14}V${alvoY}`, ordem: n + 1 }, { net: entra, d: `M${PASSO} ${YELO}V448H${cx + 14}V${alvoY}`, ordem: n + 1 },
      { net: spec.overflow, d: `M${cx} ${fim - 6}V${fim}H${PASSO * 1.5 - T}`, ordem: n + 2 });
    d.nos.push({ net: sai, x: -13, y: YELO });
    d.portas.push({ tipo: 'XOR', x: cx, y, w, h, gira: 90 });
    d.saidas.push({ net: spec.overflow, x: PASSO * 1.5, y: fim, t: T, rotulo: 'lado' });
  }
  const topo = barramentos.length === 2 ? 8 : 98;
  const xMin = direita ? -72 : -100;
  d.caixa = [xMin, topo, xMax - xMin, yFim + (spec.overflow ? 560 : porBit ? 432 : elos.length === 2 ? 416 : 326) - topo];
  return d;
}

/**
 * Dois somadores de 4 bits ligados: o Cout do de baixo alimenta o Cin do de cima.
 * No celular, o somador dos bits 7 a 4 fica na linha de cima.
 */
export function desenhoDoisSomadores(circuito, estreito = false) {
  const P = 92, L = 4 * P, VAO = 104, ALT = 470;
  const d = { fios: [], nos: [], portas: [], blocos: [], entradas: [], saidas: [], etiquetas: [], medidores: [] };
  const partes = [{ id: 'alto', base: 4, x0: 0, y0: 0 }, { id: 'baixo', base: 0, x0: estreito ? 0 : L + VAO, y0: estreito ? ALT : 0 }];
  for (const { id, base, x0, y0 } of partes) {
    const w = L - 8, borda = w / 2 - 9;
    d.blocos.push({ ...circuito.portas.find((p) => p.id === id), x: x0 + L / 2, y: y0 + YELO, w, h: 82, simples: true,
      marcas: [{ texto: 'Cin', x: borda, y: 6 }, ...(base ? [{ texto: 'Cout', x: -borda, y: -16 }, { texto: 'V', x: -borda, y: 28 }] : [{ texto: 'Cout', x: -borda, y: 6 }])] });
    for (let i = 0; i < 4; i++) {
      const bit = base + 3 - i, cx = x0 + (i + 0.5) * P;
      d.entradas.push({ net: `A${bit}`, x: cx - 14, y: y0 + 60, t: T, rotulo: 'cadeia' }, { net: `B${bit}`, x: cx + 14, y: y0 + 150, t: T, rotulo: 'cadeia' });
      d.fios.push({ net: `A${bit}`, d: `M${cx - 30} ${y0 + 88}V${y0 + 236}` }, { net: `B${bit}`, d: `M${cx + 14} ${y0 + 178}V${y0 + 236}` },
        { net: `S${bit}`, d: `M${cx} ${y0 + 318}V${y0 + 344}`, ordem: base ? 2 : 1 });
      d.saidas.push({ net: `S${bit}`, x: cx, y: y0 + 372, t: T, rotulo: 'baixo' });
    }
  }
  const { x0: bx, y0: by } = partes[1], fimX = bx + L;
  d.entradas.push({ net: 'Cin', x: fimX + 60, y: by + YELO, t: T, rotulo: 'cadeia' });
  d.fios.push({ net: 'Cin', d: `M${fimX + 32} ${by + YELO}H${fimX - 4}` });
  if (estreito) {
    d.fios.push({ net: 'C4', d: `M4 ${by + YELO}H-34V450H${L + 34}V${YELO}H${L - 4}`, ordem: 1 });
    d.medidores.push({ net: 'C4', x: L / 2, y: 450, nome: 'C4' });
  } else {
    d.fios.push({ net: 'C4', d: `M${bx + 4} ${YELO}H${L - 4}`, ordem: 1 });
    d.medidores.push({ net: 'C4', x: L + VAO / 2, y: YELO, nome: 'C4' });
  }
  for (const [net, pino, y] of [['Cout', 255, 236], ['V', 299, 340]]) {
    d.fios.push({ net, d: `M4 ${pino}H-14V${y}H-34`, ordem: 2 });
    d.saidas.push({ net, x: -62, y, t: T, rotulo: 'cima' });
  }
  d.caixa = [-102, 8, fimX + 104 + 102, (estreito ? ALT : 0) + 432 - 8];
  return d;
}
