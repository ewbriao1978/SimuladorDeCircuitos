// Célula de 1 bit dos slides e as células físicas SRAM e DRAM.
import { pontaSaida } from './disposicao.js';

export function desenhoCelula(circuito) {
  const latch = circuito.portas.find((p) => p.id === 'latch'), sai = 180 + pontaSaida('AND', 64);
  const t = (net, x, y) => ({ net, x, y, rotulo: 'cima' });
  return {
    caixa: [0, 6, 730, 350],
    entradas: [t('Linha', 70, 76), t('Dado', 70, 180), t('Escrever', 70, 296)], saidas: [{ net: 'Saida', x: 670, y: 180 }],
    portas: [{ tipo: 'AND', x: 180, y: 282, w: 64, h: 27 }],
    blocos: [{ ...latch, x: 400, y: 200, w: 140, h: 130, simples: true, tituloY: -22, marcas: [{ texto: 'D', x: -62, y: -14 }, { texto: 'CK', x: -62, y: 46 }, { texto: 'Q', x: 62, y: -14 }] }],
    fios: [{ net: 'Dado', d: 'M101 180H330' }, { net: 'Escrever', d: 'M101 296H180' }, { net: 'Linha', d: 'M101 76H565V165' }, { net: 'Linha', d: 'M140 76V268H180' },
      { net: 'c', d: `M${sai} 282H290V240H330`, ordem: 1 }, { net: 'Q', d: 'M470 180H540', ordem: 2 }, { net: 'Saida', d: 'M592 180H639', ordem: 3 }],
    nos: [{ net: 'Linha', x: 140, y: 76 }],
    medidores: [{ net: 'Q', x: 400, y: 240, nome: 'guarda' }],
    fixos: '<path class="corpo" d="M540 154V206L592 180Z"/><text class="nota-svg" x="566" y="232" style="text-anchor:middle">buffer</text>',
  };
}

/** Transistor de acesso: conduz quando a linha está em 1. */
const acesso = (x, y, net) => `<g class="mos acesso" data-net="${net}"><path d="M${x - 17} ${y}V${y - 12}M${x + 17} ${y}V${y - 12}M${x - 22} ${y - 12}H${x + 22}M${x - 17} ${y - 20}H${x + 17}"/></g>`;

export function desenhoPar(estreito) {
  const d = { fios: [], nos: [], portas: [], blocos: [], entradas: [], saidas: [], medidores: [] }, f = [];
  const fio = (net, c, ordem = 0) => d.fios.push({ net, d: c, ordem }), t = (s, x, y, k = 'nota-svg', a = 'middle') => f.push(`<text class="${k}" x="${x}" y="${y}" style="text-anchor:${a}">${s}</text>`);
  // SRAM: dois inversores em laço e dois transistores de acesso
  t('SRAM', 190, 24, 'sigla'); t('linha', 6, 66, 'nota-svg', 'start');
  fio('linha', 'M56 60H350'); fio('linha', 'M85 60V165'); fio('linha', 'M295 60V165');
  fio('bs', 'M40 84V290'); fio('bs', 'M40 185H68'); fio('bsn', 'M340 84V290'); fio('bsn', 'M340 185H312');
  f.push(acesso(85, 185, 'linha'), acesso(295, 185, 'linha'));
  d.portas.push({ tipo: 'NOT', x: 168, y: 140, w: 44, h: 22 }, { tipo: 'NOT', x: 212, y: 230, w: 44, h: 22, gira: 180 });
  const p = 168 + pontaSaida('NOT', 44), q = 212 - pontaSaida('NOT', 44);
  fio('s', `M${q} 230H130V140H168`, 1); fio('s', 'M130 185H102', 1); fio('sn', `M${p} 140H250V230H212`, 2); fio('sn', 'M250 185H278', 2);
  d.nos.push({ net: 's', x: 130, y: 185 }, { net: 'sn', x: 250, y: 185 }, { net: 'bs', x: 40, y: 185 }, { net: 'bsn', x: 340, y: 185 }, { net: 'linha', x: 85, y: 60 }, { net: 'linha', x: 295, y: 60 });
  d.medidores.push({ net: 's', x: 130, y: 268, nome: 'bit', embaixo: true }); fio('s', 'M130 230V252', 1);
  t('coluna', 40, 312); t("coluna'", 340, 312); t('6 transistores', 190, 332, 'nota-svg forte');
  // DRAM: um transistor e um capacitor
  const ox = estreito ? 40 : 440, oy = estreito ? 350 : 0, X = (x) => ox + x, Y = (y) => oy + y;
  t('DRAM', X(130), Y(24), 'sigla'); t('linha', X(-34), Y(66), 'nota-svg', 'start');
  fio('linhaD', `M${X(18)} ${Y(60)}H${X(240)}`); fio('linhaD', `M${X(75)} ${Y(60)}V${Y(105)}`); d.nos.push({ net: 'linhaD', x: X(75), y: Y(60) });
  fio('bd', `M${X(20)} ${Y(84)}V${Y(290)}`); fio('bd', `M${X(20)} ${Y(125)}H${X(58)}`); d.nos.push({ net: 'bd', x: X(20), y: Y(125) });
  f.push(acesso(X(75), Y(125), 'linhaD'));
  fio('cap', `M${X(92)} ${Y(125)}H${X(150)}V${Y(160)}`, 1);
  f.push(`<rect class="corpo" style="stroke-width:3" x="${X(110)}" y="${Y(160)}" width="80" height="100" rx="4"/><rect id="carga" class="carga" x="${X(113)}" y="${Y(163)}" width="74" height="94"/>`,
    `<path class="limiar" d="M${X(104)} ${Y(210)}H${X(196)}"/>`, `<text class="valor-carga" id="carga-texto" x="${X(150)}" y="${Y(204)}" style="text-anchor:middle"></text>`,
    `<path class="corpo vazado" style="stroke-width:3" d="M${X(150)} ${Y(260)}V${Y(280)}M${X(134)} ${Y(280)}H${X(166)}M${X(140)} ${Y(286)}H${X(160)}M${X(146)} ${Y(292)}H${X(154)}"/>`);
  t('limite', X(202), Y(207), 'nota-svg', 'start'); t('de leitura', X(202), Y(224), 'nota-svg', 'start'); t('coluna', X(20), Y(312)); t('1 transistor + 1 capacitor', X(130), Y(332), 'nota-svg forte');
  d.fixos = f.join('');
  d.caixa = estreito ? [0, 0, 380, 694] : [0, 0, 730, 344];
  return d;
}
