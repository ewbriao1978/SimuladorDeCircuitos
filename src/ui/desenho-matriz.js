// A memória em SVG, por fora e por dentro. As duas vistas têm a mesma geometria:
// endereço entra pelo alto à esquerda, dado passa por baixo.
import { formatar } from '../nucleo/numeros.js';

export const LINHAS_VISIVEIS = 8;
/** Primeira linha da janela de 8 que contém o endereço. */
export const janelaDe = (endereco) => endereco - (endereco % LINHAS_VISIVEIS);

const texto = (t, x, y, classe, ancora = 'middle') => `<text class="${classe}" x="${x}" y="${y}" style="text-anchor:${ancora}">${t}</text>`;
const caixaBit = (net, x, y, w, h, extra = '') => `<g class="bit" data-net="${net}" ${extra}transform="translate(${x} ${y})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="4"/><text class="valor" y="6"></text></g>`;

/** Bits mostrados, do mais ao menos significativo. Em tela estreita, no máximo 8 por vez. */
export function bitsVisiveis(bits, estreito, metade) {
  if (!estreito || bits <= 8) return Array.from({ length: bits }, (_, i) => bits - 1 - i);
  return metade === 'alta' ? Array.from({ length: bits - 8 }, (_, i) => bits - 1 - i) : [7, 6, 5, 4, 3, 2, 1, 0];
}

export function desenhoMemoria({ posicoes, bits, inicio, dentro, estreito, metade }) {
  const nEnd = Math.log2(posicoes), cols = bitsVisiveis(bits, estreito, metade), linhas = Math.min(LINHAS_VISIVEIS, posicoes), n = cols.length;
  const d = { fios: [], nos: [], portas: [], blocos: [], entradas: [], saidas: [], medidores: [], etiquetas: [] }, f = [], frente = [];
  const fio = (net, caminho, ordem = 0) => d.fios.push({ net, d: caminho, ordem });
  // Tela estreita: barramentos em cima e embaixo. Tela larga: dos lados, e o desenho aproveita a largura.
  const cw = estreito ? (n > 4 ? 37 : 56) : n > 8 ? 42 : n > 4 ? 58 : 70, ch = 34, larg = Math.max(n * cw, estreito ? 200 : 240);
  const wd = estreito ? 128 : 196, xd = estreito ? 74 : 290, xm = xd + wd / 2 + (estreito ? 8 : 30), x0 = xm + (larg - n * cw) / 2, fim = xm + larg + 12;
  const ymar = estreito ? 65 : 24, topo = estreito ? 100 : 66, y0 = topo + 32, yl = (i) => y0 + i * ch + ch / 2, xc = (i) => x0 + i * cw + cw / 2;
  const fundo = y0 + linhas * ch, yrw = fundo + 26, ymdr = dentro ? yrw + 54 : fundo + 54, meio = xm + larg / 2, wb = Math.min(24, (wd + 8) / nEnd);
  const pilula = (net, x, y, w) => `<g class="numero-barra" data-net="${net}" transform="translate(${x} ${y})"><rect x="${-w / 2}" y="-17" width="${w}" height="34" rx="17"/><text class="valor" y="7"></text></g>`;
  const wDado = Math.max(112, bits * 12 + 28);

  // endereço: barramento, MAR e o caminho até a memória
  const marE = xd - (nEnd * wb) / 2, topoMem = dentro ? topo : topo + 18;
  if (estreito) {
    fio('barEnd', `M${xd} 34V50`);
    f.push(pilula('numEnd', xd, 17, 124), texto('endereço', xd + 68, 23, 'nota-svg', 'start'));
  } else {
    fio('barEnd', `M142 ${ymar}H${marE}`);
    f.push(pilula('numEnd', 78, ymar, 128), texto('barramento', 78, ymar + 40, 'nota-svg'), texto('de endereços', 78, ymar + 60, 'nota-svg'));
  }
  fio('mar>', `M${xd} ${ymar + 15}V${topoMem}`, 1);
  f.push('<g class="registrador" data-parte="mar" role="button" tabindex="0" aria-label="MAR: o que é">', ...Array.from({ length: nEnd }, (_, i) => caixaBit(`mar${nEnd - 1 - i}`, marE + (i + 0.5) * wb, ymar, wb, 30)), '</g>',
    texto('MAR', marE + nEnd * wb + 8, ymar + 7, 'sigla', 'start'));

  if (dentro) {
    const h = fundo + 6 - topo, no = (k) => k * 20 - 14;
    d.blocos.push({ id: 'decodificador', nome: 'decodificador 2:4, nos circuitos combinacionais', ficha: 'decodificador', titulo: 'Decodificador', x: xd, y: topo + h / 2, w: wd, h, simples: true, tituloY: -h / 2 + 22,
      marcas: estreito ? [] : [`${nEnd} ${nEnd === 1 ? 'bit' : 'bits'}`, '↓', `${posicoes} linhas`].map((t, k) => ({ texto: t, x: -wd / 2 + 10, y: no(k) })) });
    cols.forEach((b, i) => {
      f.push(texto(b, xc(i), y0 - 9, 'nota-svg'));
      fio(`col${b}`, `M${xc(i)} ${y0}V${yrw - 14}`, 0); fio(`col${b}`, `M${xc(i)} ${yrw + 14}V${ymdr - 17}`, 1);
    });
    if (!estreito) f.push(texto('coluna', x0 + n * cw + 10, y0 - 9, 'nota-svg', 'start'));
    f.push(`<rect class="corpo" style="stroke-width:3" x="${x0 - 4}" y="${yrw - 14}" width="${n * cw + 8}" height="28" rx="4"/>`, texto(n * cw > 230 ? 'leitura e escrita das colunas' : 'leitura/escrita', x0 + (n * cw) / 2, yrw + 6, 'nota-svg forte'));
  } else {
    f.push(`<rect class="corpo" style="stroke-width:3" x="${xd - wd / 2}" y="${topoMem}" width="${fim - xd + wd / 2}" height="${fundo + 8 - topoMem}" rx="8"/>`, texto(`Memória ${posicoes} × ${bits}`, fim, topoMem - 12, 'sigla', 'end'));
    fio('barMem', `M${meio} ${fundo + 8}V${ymdr - 17}`);
  }
  for (let i = 0; i < linhas; i++) {
    const k = inicio + i, y = yl(i), nome = formatar(k, nEnd, 'bin');
    if (dentro) {
      frente.push(`<g class="saida-dec" data-net="linha${k}">${texto(nome, xd + wd / 2 - 7, y + 6, 'endereco', 'end')}</g>`);
      fio(`linha${k}`, `M${xd + wd / 2} ${y}H${fim}`, 0);
      f.push(`<g class="fila" data-fila="${k}">`, ...cols.map((b, j) => caixaBit(`cel${k}.${b}`, xc(j), y, cw - 10, ch - 8, `data-celula="${k}.${b}" role="button" tabindex="-1" aria-label="Linha ${nome}, bit ${b}" `)), '</g>');
    } else {
      f.push(`<g class="posicao" data-fila="${k}" data-endereco="${k}" role="button" tabindex="-1" aria-label="Selecionar o endereço ${nome}"><rect x="${xd - wd / 2 + 6}" y="${y - ch / 2 + 2}" width="${fim - xd + wd / 2 - 12}" height="${ch - 4}" rx="4"/>`
        + texto(nome, xd - wd / 2 + 18, y + 7, 'endereco', 'start') + `<g data-net="pal${k}"><text class="valor palavra-svg" x="${fim - 18}" y="${y + 7}" style="text-anchor:end"></text></g></g>`);
    }
  }
  if (posicoes > linhas) {
    const faixa = estreito ? `${inicio}–${inicio + linhas - 1} de ${posicoes}` : `posições ${inicio} a ${inicio + linhas - 1} de ${posicoes}`;
    f.push(texto(faixa, dentro || estreito ? fim : meio, estreito ? 71 : ymar + 7, 'nota-svg', dentro || estreito ? 'end' : 'middle'));
  }

  // dado: MDR alinhado às colunas e barramento
  const mdrD = x0 + n * cw;
  f.push('<g class="registrador" data-parte="mdr" role="button" tabindex="0" aria-label="MDR: o que é">', ...cols.map((b, i) => caixaBit(`mdr${b}`, xc(i), ymdr, cw, 34)), '</g>');
  if (estreito) {
    f.push(texto('MDR', mdrD + 8, ymdr + 6, 'sigla', 'start'), pilula('numDados', meio, ymdr + 53, 192), texto('dados', meio - 104, ymdr + 59, 'nota-svg', 'end'));
    fio('barDados', `M${meio} ${ymdr + 17}V${ymdr + 36}`, 2);
  } else {
    const xp = Math.max(fim, mdrD) + 32 + wDado / 2;
    f.push(texto('MDR', x0 - 10, ymdr + 7, 'sigla', 'end'), pilula('numDados', xp, ymdr, wDado), texto('barramento', xp, ymdr - 48, 'nota-svg'), texto('de dados', xp, ymdr - 28, 'nota-svg'));
    fio('barDados', `M${mdrD} ${ymdr}H${xp - wDado / 2}`, 2);
  }

  // sinais de controle
  const xs = estreito ? [xd - 34, xd + 34] : [46, 120], ys = estreito ? ymdr + 6 : ymdr - 14;
  [['leitura', 'READ'], ['escrita', 'WRITE']].forEach(([net, nome], i) => {
    d.medidores.push({ net, x: xs[i], y: ys, nome, embaixo: true });
    if (dentro) fio(net, `M${xs[i]} ${ys - 16}V${yrw - 6 + (1 - i) * 12}H${x0 - 4}`);
    else if (estreito) fio(net, `M${xs[i]} ${ys - 16}V${fundo + 8}`);
    else fio(net, `M${xs[i]} ${ys - 16}V${fundo - 14 - i * 20}H${xd - wd / 2}`);
  });
  d.fixos = f.join(''); d.frente = frente.join('');
  const esq = estreito ? 2 : 4, dir = estreito ? Math.max(fim, mdrD + 52) : Math.max(fim, mdrD) + 32 + wDado;
  d.caixa = [esq, estreito ? -2 : 4, dir - esq + 8, estreito ? ymdr + 76 : ymdr + 28];
  return d;
}

/** Valor de cada elemento do desenho em um quadro da operação. */
export function valoresMemoria(q, { posicoes, bits, base }) {
  const nEnd = Math.log2(posicoes), v = {}, bit = (x, i) => Math.floor(x / 2 ** i) % 2;
  const barra = (x) => (x === null ? 'Z' : 'bus');
  v.barEnd = barra(q.barEnd); v['mar>'] = q.decodificando || q.linha !== null ? 'bus' : 'Z';
  v.barDados = barra(q.barDados); v.barMem = barra(q.colunas);
  v.numEnd = q.barEnd === null ? '—' : formatar(q.barEnd, nEnd, 'bin'); v.numDados = q.barDados === null ? '—' : formatar(q.barDados, bits, base);
  v.leitura = q.leitura; v.escrita = q.escrita;
  for (let i = 0; i < nEnd; i++) v[`mar${i}`] = bit(q.mar, i);
  for (let i = 0; i < bits; i++) { v[`mdr${i}`] = bit(q.mdr, i); v[`col${i}`] = q.colunas === null ? 'Z' : bit(q.colunas, i); }
  const ini = janelaDe(q.janela ?? 0);
  for (let k = ini; k < Math.min(ini + LINHAS_VISIVEIS, posicoes); k++) {
    v[`linha${k}`] = q.linha === k ? 1 : 0; v[`pal${k}`] = formatar(q.dados[k], bits, base);
    for (let i = 0; i < bits; i++) v[`cel${k}.${i}`] = bit(q.dados[k], i);
  }
  return v;
}
