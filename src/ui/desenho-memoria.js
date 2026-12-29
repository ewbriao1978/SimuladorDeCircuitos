// Desenhos dos circuitos com memória. A realimentação é feita à mão, com o
// cruzamento em diagonal, como nas notas de aula.
import { pontaSaida, recuoEntrada } from './disposicao.js';

const novo = () => ({ fios: [], nos: [], portas: [], blocos: [], entradas: [], saidas: [], etiquetas: [], medidores: [] });
const fio = (d, net, caminho, ordem = 0) => d.fios.push({ net, d: caminho, ordem });
const no = (d, net, x, y) => d.nos.push({ net, x, y });
const entrada = (d, net, x, y, rotulo = 'cima') => d.entradas.push({ net, x, y, rotulo });
const saida = (d, net, x, y, rotulo = 'cima') => d.saidas.push({ net, x, y, rotulo });
/** Coloca uma porta e devolve onde ligar os fios. */
function peca(d, tipo, x, y, w = 84, h = 28, dy = 14) {
  d.portas.push({ tipo, x, y, w, h });
  return { ponta: x + pontaSaida(tipo, w), entra: x + recuoEntrada(tipo, w, h, dy), cima: y - dy, baixo: y + dy };
}
const blocoDe = (circuito, id, x, y, w, h, extra = {}) => ({ ...circuito.portas.find((p) => p.id === id), x, y, w, h, simples: true, ...extra });

/** Par realimentado: a saída de cada porta volta para a entrada da outra. */
function par(d, tipo, x, y1, y2, ordem) {
  const a = peca(d, tipo, x, y1), b = peca(d, tipo, x, y2), volta = a.ponta + 40, fim = a.ponta + 130;
  fio(d, 'Q', `M${a.ponta} ${y1}H${fim - 31}`, ordem);
  fio(d, 'Q', `M${volta} ${y1}V${y1 + 45}L${x - 34} ${y2 - 45}V${b.cima}H${b.entra}`, ordem);
  fio(d, 'nQ', `M${b.ponta} ${y2}H${fim - 31}`, ordem + 1);
  fio(d, 'nQ', `M${volta} ${y2}V${y2 - 45}L${x - 34} ${y1 + 45}V${a.baixo}H${a.entra}`, ordem + 1);
  no(d, 'Q', volta, y1); no(d, 'nQ', volta, y2);
  saida(d, 'Q', fim, y1); saida(d, 'nQ', fim, y2);
  return { a, b, fim };
}

/** Latch SR de duas portas: `tipo` NOR (R em cima) ou NAND (S' em cima). */
export function desenhoLatchSR(tipo, cima, baixo) {
  const d = novo(), { a, b, fim } = par(d, tipo, 190, 100, 270, 1);
  entrada(d, cima, 50, a.cima); entrada(d, baixo, 50, b.baixo);
  fio(d, cima, `M81 ${a.cima}H${a.entra}`); fio(d, baixo, `M81 ${b.baixo}H${b.entra}`);
  d.caixa = [10, 16, fim + 28, 312];
  return d;
}

/** Duas NANDs de entrada, abertas pelo clock, e o par realimentado. */
export function desenhoLatchClock(comD) {
  const d = novo(), xg = comD ? 212 : 160, xl = xg + 178;
  const { a, b, fim } = par(d, 'NAND', xl, 104, 256, comD ? 3 : 2);
  const g1 = peca(d, 'NAND', xg, a.cima), g2 = peca(d, 'NAND', xg, b.baixo), xm = (g1.ponta + xl - 34) / 2;
  fio(d, 'sn', `M${g1.ponta} ${a.cima}H${a.entra}`, 1); fio(d, 'rn', `M${g2.ponta} ${b.baixo}H${b.entra}`, comD ? 2 : 1);
  d.medidores.push({ net: 'sn', x: xm, y: a.cima, nome: "S'" }, { net: 'rn', x: xm, y: b.baixo, nome: "R'", embaixo: true });
  const xc = xg - 32;
  entrada(d, 'CK', 50, 180);
  fio(d, 'CK', `M81 180H${xc}V${g1.baixo}H${g1.entra}`); fio(d, 'CK', `M${xc} 180V${g2.cima}H${g2.entra}`); no(d, 'CK', xc, 180);
  if (comD) {
    entrada(d, 'D', 50, g1.cima);
    fio(d, 'D', `M81 ${g1.cima}H${g1.entra}`);
    const inv = peca(d, 'NOT', 126, g2.baixo, 40, 20, 0);
    fio(d, 'D', `M102 ${g1.cima}V${g2.baixo}H126`); no(d, 'D', 102, g1.cima);
    fio(d, 'nD', `M${inv.ponta} ${g2.baixo}H${g2.entra}`, 1);
  } else {
    entrada(d, 'S', 50, g1.cima); entrada(d, 'R', 50, g2.baixo);
    fio(d, 'S', `M81 ${g1.cima}H${g1.entra}`); fio(d, 'R', `M81 ${g2.baixo}H${g2.entra}`);
  }
  d.caixa = [10, 8, fim + 28, 326];
  return d;
}

const pinos = (w, lista) => lista.map(([texto, lado, y]) => ({ texto, x: lado * (w / 2 - 8), y: y + 6 }));
/** Flip-flop D: mestre aberto com CK = 0, escravo aberto com CK = 1. */
export function desenhoFFD(circuito, comLimpa = false) {
  const d = novo(), yCK = 268;
  const marcas = (tipo) => [...pinos(130, [['D', -1, -20], ['CK', -1, 30], ['Q', 1, -20], ...(tipo ? [["Q'", 1, 30]] : [])]), ...(comLimpa ? [{ texto: 'CL', x: 0, y: 58, meio: true }] : [])];
  d.blocos.push(blocoDe(circuito, 'mestre', 270, 130, 130, 130, { tituloY: -44, marcas: marcas(false) }), blocoDe(circuito, 'escravo', 490, 130, 130, 130, { tituloY: -44, marcas: marcas(true) }));
  entrada(d, 'D', 50, 110); fio(d, 'D', 'M81 110H205');
  entrada(d, 'CK', 50, yCK);
  const inv = peca(d, 'NOT', 138, 160, 38, 18, 0);
  fio(d, 'CK', `M81 ${yCK}H112V160H138`); fio(d, 'CK', `M112 ${yCK}H396V160H425`); no(d, 'CK', 112, yCK);
  fio(d, 'nCK', `M${inv.ponta} 160H205`, 1);
  fio(d, 'Qm', 'M335 110H425', 2); d.medidores.push({ net: 'Qm', x: 367, y: 110, nome: 'Qm' });
  fio(d, 'Q', 'M555 110H659', 3); saida(d, 'Q', 690, 110);
  fio(d, 'nQ', 'M555 160H600V215H659', 3); saida(d, 'nQ', 690, 215);
  if (comLimpa) {
    entrada(d, 'CL', 50, 374);
    fio(d, 'CL', 'M81 374H270V195'); fio(d, 'CL', 'M270 374H490V195'); no(d, 'CL', 270, 374);
  }
  d.caixa = [0, 44, 740, comLimpa ? 372 : 266];
  return d;
}

/** Mestre SR e escravo D com o inversor no escravo: a saída muda na descida. */
export function desenhoFFSR(circuito) {
  const d = novo();
  d.blocos.push(blocoDe(circuito, 'mestre', 280, 150, 130, 180, { tituloY: -68, marcas: pinos(130, [['S', -1, -50], ['CK', -1, 0], ['R', -1, 50], ['Q', 1, -50]]) }),
    blocoDe(circuito, 'escravo', 500, 120, 130, 120, { tituloY: -38, marcas: pinos(130, [['D', -1, -20], ['CK', -1, 30], ['Q', 1, -20], ["Q'", 1, 30]]) }));
  entrada(d, 'S', 50, 100); fio(d, 'S', 'M81 100H215');
  entrada(d, 'R', 50, 200); fio(d, 'R', 'M81 200H215');
  entrada(d, 'CK', 50, 302);
  fio(d, 'CK', 'M81 302H160V150H215'); fio(d, 'CK', 'M160 302H345'); no(d, 'CK', 160, 302);
  const inv = peca(d, 'NOT', 345, 302, 40, 20, 0);
  fio(d, 'nCK', `M${inv.ponta} 302H412V150H435`, 1);
  fio(d, 'Qm', 'M345 100H435', 2); d.medidores.push({ net: 'Qm', x: 385, y: 100, nome: 'Qm' });
  fio(d, 'Q', 'M565 100H669', 3); saida(d, 'Q', 700, 100);
  fio(d, 'nQ', 'M565 150H610V206H669', 3); saida(d, 'nQ', 700, 206);
  d.caixa = [0, 34, 750, 310];
  return d;
}

/** JK como nos slides: duas ANDs realimentadas, mestre SR, escravo D. */
export function desenhoFFJK(circuito) {
  const d = novo();
  d.blocos.push(blocoDe(circuito, 'mestre', 335, 160, 124, 190, { tituloY: -74, marcas: pinos(124, [['S', -1, -50], ['CK', -1, 0], ['R', -1, 66], ['Q', 1, -50]]) }),
    blocoDe(circuito, 'escravo', 540, 130, 120, 120, { tituloY: -38, marcas: pinos(120, [['D', -1, -20], ['CK', -1, 30], ['Q', 1, -20], ["Q'", 1, 30]]) }));
  const j = peca(d, 'AND', 150, 110, 56, 26, 13), k = peca(d, 'AND', 150, 226, 56, 26, 13);
  entrada(d, 'J', 48, 123, 'ladoAlto'); fio(d, 'J', 'M79 123H150');
  entrada(d, 'K', 48, 213, 'ladoAlto'); fio(d, 'K', 'M79 213H150');
  entrada(d, 'CK', 48, 330, 'ladoAlto');
  fio(d, 's', `M${j.ponta} 110H273`, 1); fio(d, 'r', `M${k.ponta} 226H273`, 1);
  fio(d, 'CK', 'M79 330H240V160H273'); fio(d, 'CK', 'M240 330H380'); no(d, 'CK', 240, 330);
  const inv = peca(d, 'NOT', 380, 330, 40, 20, 0);
  fio(d, 'nCK', `M${inv.ponta} 330H454V160H480`, 1);
  fio(d, 'Qm', 'M397 110H480', 2); d.medidores.push({ net: 'Qm', x: 430, y: 110, nome: 'Qm' });
  fio(d, 'Q', 'M600 110H699', 3); saida(d, 'Q', 730, 110);
  fio(d, 'nQ', 'M600 160H652V218H699', 3); saida(d, 'nQ', 730, 218);
  fio(d, 'nQ', 'M652 160V46H128V97H150', 4); no(d, 'nQ', 652, 160);
  fio(d, 'Q', 'M626 110V284H128V239H150', 4); no(d, 'Q', 626, 110);
  d.caixa = [-38, 34, 812, 340];
  return d;
}

export function desenhoFFT(circuito) {
  const d = novo();
  d.blocos.push(blocoDe(circuito, 'jk', 320, 160, 170, 180, { tituloY: 7, clockPino: { lado: 'esquerda', pos: 0, bolha: true }, marcas: pinos(170, [['J', -1, -60], ['K', -1, 60], ['Q', 1, -60], ["Q'", 1, 60]]) }));
  entrada(d, 'T', 50, 100); fio(d, 'T', 'M81 100H235'); fio(d, 'T', 'M140 100V220H235'); no(d, 'T', 140, 100);
  entrada(d, 'CK', 50, 290); fio(d, 'CK', 'M81 290H180V160H235');
  fio(d, 'Q', 'M405 100H499', 3); saida(d, 'Q', 530, 100);
  fio(d, 'nQ', 'M405 220H499', 3); saida(d, 'nQ', 530, 220);
  d.caixa = [0, 34, 580, 304];
  return d;
}

/** Símbolo: um retângulo com os pinos. `borda`: 'subida', 'descida' ou nada (nível). */
export function desenhoSimbolo(circuito, rotulos, borda) {
  const d = novo(), n = circuito.entradas.length, passo = 104, h = Math.max(200, n * passo - 10), meio = 40 + h / 2, w = 180;
  const nome = (f) => rotulos[f] ?? f, marcas = [];
  let clockPino;
  circuito.entradas.forEach((e, i) => {
    const dy = (i - (n - 1) / 2) * passo;
    entrada(d, e, 80, meio + dy, 'lado'); fio(d, e, `M111 ${meio + dy}H200`);
    if (e === 'CK' && borda) clockPino = { lado: 'esquerda', pos: dy, bolha: borda === 'descida' };
    marcas.push({ texto: nome(e), x: -w / 2 + (e === 'CK' && borda ? 24 : 10), y: dy + 8 });
  });
  for (const [s, dy] of [['Q', -52], ['nQ', 52]]) {
    fio(d, s, `M380 ${meio + dy}H469`, 1); saida(d, s, 500, meio + dy, 'lado');
    marcas.push({ texto: nome(s), x: w / 2 - 10, y: dy + 8 });
  }
  d.blocos.push({ id: 'simbolo', nome: 'ver por dentro', titulo: '', entradas: Object.fromEntries(circuito.entradas.map((e) => [e, e])), saidas: { Q: 'Q', nQ: 'nQ' },
    x: 290, y: meio, w, h, simples: true, grande: true, clockPino, marcas });
  const folga = Math.max(...circuito.entradas.map((e) => nome(e).length)) > 2 ? 46 : 0; // rótulo por extenso
  d.caixa = [-24 - folga, 26, 624 + folga, h + 28];
  return d;
}

/** Latch, flip-flop de subida e de descida ligados ao mesmo D e ao mesmo clock. */
export function desenhoNivelBorda(circuito) {
  const d = novo();
  entrada(d, 'D', 50, 120); entrada(d, 'CK', 50, 300);
  [['latch', 'QL'], ['subida', 'QS'], ['descida', 'QD']].forEach(([id, q], i) => {
    const y = 80 + i * 130, b = blocoDe(circuito, id, 340, y, 150, 104, { tituloY: 7 });
    d.blocos.push({ ...b, clockPino: b.clock && { lado: 'esquerda', pos: 26, bolha: b.clock === 'descida' }, marcas: [{ texto: 'D', x: -67, y: -20 }, { texto: 'CK', x: b.clock ? -54 : -67, y: 32 }, { texto: 'Q', x: 67, y: -20 }] });
    fio(d, 'D', i ? `M150 120V${y - 26}H265` : `M81 120H150V${y - 26}H265`); fio(d, 'CK', i ? `M200 ${i === 1 ? 300 : 300}V${y + 26}H265` : `M81 300H200V${y + 26}H265`);
    fio(d, q, `M415 ${y - 26}H519`, 1); saida(d, q, 550, y - 26, 'lado');
  });
  no(d, 'D', 150, 120); no(d, 'CK', 200, 300); no(d, 'CK', 200, 236); no(d, 'D', 150, 184);
  d.caixa = [0, 16, 790, 390];
  return d;
}

/**
 * Registrador e contadores: uma coluna por bit, com um bloco em cima (MUX ou
 * soma), o flip-flop embaixo e a saída Q voltando para o bloco de cima.
 */
export function desenhoColunas(circuito, { n, registra = false, modulo = 0 }, estreito = false) {
  const d = novo(), P = 128, porLinha = estreito ? 4 : n, ALT = 510, E = modulo ? 72 : 0, linhas = Math.ceil(n / porLinha);
  const xd = porLinha * P, yCarga = 180, yCK = 306 + E, yCL = 330 + E, yFF = 246 + E;
  const bloco = (id, x, y, w, h, extra) => d.blocos.push(blocoDe(circuito, id, x, y, w, h, extra));
  for (let i = 0; i < n; i++) {
    const b = n - 1 - i, y0 = Math.floor(i / porLinha) * ALT, cx = (i % porLinha + 0.5) * P, topo = registra ? `mux${b}` : `soma${b}`;
    bloco(topo, cx, y0 + 130, 92, 50, {});
    bloco(`ff${b}`, cx, y0 + yFF, 92, 68, { tituloY: 2, clockPino: { lado: 'baixo', pos: 22 }, marcas: registra ? [{ texto: 'CL', x: 38, y: -2 }] : [] });
    if (registra) {
      d.entradas.push({ net: `D${b}`, x: cx + 22, y: y0 + 24, t: 28, rotulo: 'cima' });
      fio(d, `D${b}`, `M${cx + 22} ${y0 + 52}V${y0 + 105}`);
      fio(d, 'Carga', `M${cx + 30} ${y0 + yCarga}V${y0 + 155}`); no(d, 'Carga', cx + 30, y0 + yCarga);
      fio(d, 'CL', `M${cx + 38} ${y0 + yCL}V${y0 + yFF + 34}`); no(d, 'CL', cx + 38, y0 + yCL);
    } else { // vai-um de coluna em coluna, da direita para a esquerda
      const chega = b ? `c${b}` : 'um';
      fio(d, chega, `M${b ? cx + P - 46 : xd + 16} 130H${cx + 46}`, b);
    }
    if (modulo) {
      fio(d, `s${b}`, `M${cx - 12} 155V200`, b + 1); fio(d, 'segue', `M${cx + 12} 180V200`, 5); no(d, 'segue', cx + 12, 180);
      d.portas.push({ tipo: 'AND', x: cx, y: 200, w: 46, h: 24, gira: 90 });
      fio(d, `d${b}`, `M${cx} ${200 + pontaSaida('AND', 46)}V${yFF - 34}`, 6);
    } else fio(d, `d${b}`, `M${cx} ${y0 + 155}V${y0 + yFF - 34}`, 1);
    fio(d, 'CK', `M${cx + 22} ${y0 + yCK}V${y0 + yFF + 34}`); no(d, 'CK', cx + 22, y0 + yCK);
    fio(d, `Q${b}`, `M${cx} ${y0 + yFF + 34}V${y0 + 376 + E}`, 2);
    fio(d, `Q${b}`, `M${cx} ${y0 + 354 + E}H${cx - 58}V${y0 + 84}H${cx - 22}V${y0 + 105}`, 3); no(d, `Q${b}`, cx, y0 + 354 + E);
    d.saidas.push({ net: `Q${b}`, x: cx, y: y0 + 404 + E, t: 28, rotulo: 'baixo' });
  }
  // linhas comuns a todos os bits
  const barra = (net, y, x0, ate) => { // entra à esquerda na primeira linha e desce para as outras
    for (let l = 0; l < linhas; l++) fio(d, net, `M${l ? x0 : -46} ${l * ALT + y}H${xd - 64 + ate}`);
    if (linhas > 1) { fio(d, net, `M${x0} ${y}V${ALT + y}`); no(d, net, x0, y); }
  };
  if (registra) {
    d.entradas.push({ net: 'Carga', x: -74, y: yCarga, t: 28, rotulo: 'cima' }, { net: 'CK', x: -74, y: yCK, t: 28, rotulo: 'cima' }, { net: 'CL', x: -74, y: 432, t: 28, rotulo: 'cima' });
    barra('Carga', yCarga, -30, 30); barra('CK', yCK, -20, 22);
    for (let l = 0; l < linhas; l++) fio(d, 'CL', `M${l ? -10 : -46} ${l ? ALT + yCL : 432}${l ? '' : `H-10V${yCL}`}H${xd - 26}`);
    if (linhas > 1) { fio(d, 'CL', `M-10 432V${ALT + yCL}`); no(d, 'CL', -10, 432); }
  } else {
    d.entradas.push({ net: 'CK', x: -74, y: yCK, t: 28, rotulo: 'cima' });
    barra('CK', yCK, -20, 22);
    d.etiquetas.push({ net: 'um', x: xd + 32, y: 130, texto: '1' });
  }
  if (modulo) {
    const uns = Object.keys(circuito.portas.find((p) => p.id === 'detector').entradas);
    bloco('detector', -114, 180, 100, 150, { tituloY: 6 });
    uns.forEach((q, i) => { const y = 180 + (i - (uns.length - 1) / 2) * 36; d.etiquetas.push({ net: q, x: -206, y }); fio(d, q, `M-188 ${y}H-164`, 4); });
    fio(d, 'segue', `M-64 180H${xd - 52}`, 5);
    d.medidores.push({ net: 'segue', x: -26, y: 180, nome: 'segue', embaixo: true });
  }
  const xe = modulo ? -228 : -122, topo = registra ? -36 : 64;
  d.caixa = [xe, topo, xd + (registra ? 6 : 54) - xe, (linhas - 1) * ALT + 468 + E - topo];
  return d;
}

export function desenhoDeslocamento(circuito, n, estreito = false) {
  const d = novo(), P = 140, porLinha = estreito ? 4 : n, ALT = 290, xd = porLinha * P, linhas = Math.ceil(n / porLinha);
  for (let i = 0; i < n; i++) {
    const b = n - 1 - i, l = Math.floor(i / porLinha), y0 = l * ALT, col = i % porLinha, cx = 60 + col * P, meio = cx + 70;
    d.blocos.push(blocoDe(circuito, `ff${b}`, cx, y0 + 160, 92, 80, { tituloY: 8, clockPino: { lado: 'baixo', pos: 0 } }));
    fio(d, 'CK', `M${cx} ${y0 + 238}V${y0 + 200}`); no(d, 'CK', cx, y0 + 238);
    const q = `Q${b}`, ultimo = i === n - 1;
    fio(d, q, `M${cx + 46} ${y0 + 140}H${ultimo ? meio : col === porLinha - 1 ? meio + 22 : cx + P - 46}${col === porLinha - 1 && !ultimo ? `V${y0 + 268}H-6V${y0 + ALT + 140}H14` : ''}`, 1);
    fio(d, q, `M${meio} ${y0 + 140}V${y0 + 78}`, 1); if (!ultimo) no(d, q, meio, y0 + 140);
    d.saidas.push({ net: q, x: meio, y: y0 + 50, t: 28, rotulo: 'cima' });
  }
  d.entradas.push({ net: 'E', x: -76, y: 140, t: 28, rotulo: 'cima' }, { net: 'CK', x: -76, y: 238, t: 28, rotulo: 'cima' });
  fio(d, 'E', 'M-48 140H14');
  for (let l = 0; l < linhas; l++) fio(d, 'CK', `M${l ? -22 : -48} ${l * ALT + 238}H${60 + (porLinha - 1) * P}`);
  if (linhas > 1) { fio(d, 'CK', `M-22 238V${ALT + 238}`); no(d, 'CK', -22, 238); }
  d.caixa = [-124, -8, xd + 172, (linhas - 1) * ALT + 288];
  return d;
}
