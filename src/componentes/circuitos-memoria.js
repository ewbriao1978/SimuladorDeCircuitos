// Circuitos com memória, porta a porta. Convenções das notas de aula:
// latch = sensível a nível; flip-flop = sensível a borda; Qm = saída do mestre.
import { g } from './ajudas.js';
import { MUX_2 } from './selecao.js';
import { MEIO_SOMADOR } from './aritmetica.js';

const QQ = [{ q: 'Q', nq: 'nQ' }], SAIDAS = ['Q', 'nQ'];
export const usar = (circuito, id, entradas, saidas, extra = {}) => ({ id, tipo: 'BLOCO', circuito, entradas, saidas, ...extra });
const cruzadas = [g('n1', 'NAND', ['sn', 'nQ'], 'Q'), g('n2', 'NAND', ['Q', 'rn'], 'nQ')];

// ---------- latches ----------
export const C_SR_NOR = { umBit: true, memoria: QQ, entradas: ['R', 'S'], saidas: SAIDAS,
  portas: [g('n1', 'NOR', ['R', 'nQ'], 'Q'), g('n2', 'NOR', ['Q', 'S'], 'nQ')] };
export const C_SR_NAND = { umBit: true, memoria: QQ, entradas: ['Sn', 'Rn'], saidas: SAIDAS,
  portas: [g('n1', 'NAND', ['Sn', 'nQ'], 'Q'), g('n2', 'NAND', ['Q', 'Rn'], 'nQ')] };
export const C_SR_CK = { umBit: true, memoria: QQ, entradas: ['S', 'CK', 'R'], saidas: SAIDAS,
  portas: [g('g1', 'NAND', ['S', 'CK'], 'sn'), g('g2', 'NAND', ['CK', 'R'], 'rn'), ...cruzadas] };
export const C_LATCH_D = { umBit: true, memoria: QQ, entradas: ['D', 'CK'], saidas: SAIDAS,
  portas: [g('inv', 'NOT', ['D'], 'nD'), g('g1', 'NAND', ['D', 'CK'], 'sn'), g('g2', 'NAND', ['CK', 'nD'], 'rn'), ...cruzadas] };
/** Latch D com Limpa ativa em 0: CL = 0 impõe Q = 0 seja qual for o clock. */
const C_LATCH_D_CL = { umBit: true, memoria: QQ, entradas: ['D', 'CK', 'CL'], saidas: SAIDAS,
  portas: [g('inv', 'NOT', ['D'], 'nD'), g('g1', 'NAND', ['D', 'CK', 'CL'], 'sn'), g('g2', 'NAND', ['CK', 'nD'], 'rn'),
    g('n1', 'NAND', ['sn', 'nQ'], 'Q'), g('n2', 'NAND', ['Q', 'rn', 'CL'], 'nQ')] };

// ---------- flip-flops mestre-escravo ----------
/** D: inversor no mestre. Captura na subida, como os registradores dos slides. */
const comD = (latch, cl) => ({ umBit: true, entradas: ['D', 'CK', ...cl], saidas: SAIDAS, portas: [
  g('inv', 'NOT', ['CK'], 'nCK'),
  usar(latch, 'mestre', { D: 'D', CK: 'nCK', ...Object.fromEntries(cl.map((c) => [c, c])) }, { Q: 'Qm' }, { titulo: 'Mestre', nome: 'mestre, um latch D', ficha: cl.length ? undefined : 'latch-d' }),
  usar(latch, 'escravo', { D: 'Qm', CK: 'CK', ...Object.fromEntries(cl.map((c) => [c, c])) }, { Q: 'Q', nQ: 'nQ' }, { titulo: 'Escravo', nome: 'escravo, um latch D', ficha: cl.length ? undefined : 'latch-d' })] });
export const C_FF_D = comD(C_LATCH_D, []);
export const C_FF_D_CL = comD(C_LATCH_D_CL, ['CL']);
/** SR e JK: inversor no escravo. A saída muda na descida, como nas notas. */
const escravo = [g('inv', 'NOT', ['CK'], 'nCK'),
  usar(C_LATCH_D, 'escravo', { D: 'Qm', CK: 'nCK' }, { Q: 'Q', nQ: 'nQ' }, { titulo: 'Escravo', nome: 'escravo, um latch D', ficha: 'latch-d' })];
const mestreSR = (S, R) => usar(C_SR_CK, 'mestre', { S, CK: 'CK', R }, { Q: 'Qm' }, { titulo: 'Mestre', nome: 'mestre, um latch SR com clock', ficha: 'latch-sr-ck' });
export const C_FF_SR = { umBit: true, entradas: ['S', 'R', 'CK'], saidas: SAIDAS, portas: [mestreSR('S', 'R'), ...escravo] };
export const C_FF_JK = { umBit: true, entradas: ['J', 'K', 'CK'], saidas: SAIDAS,
  portas: [g('eJ', 'AND', ['nQ', 'J'], 's'), g('eK', 'AND', ['K', 'Q'], 'r'), mestreSR('s', 'r'), ...escravo] };
export const C_FF_T = { umBit: true, entradas: ['T', 'CK'], saidas: SAIDAS,
  portas: [usar(C_FF_JK, 'jk', { J: 'T', K: 'T', CK: 'CK' }, { Q: 'Q', nQ: 'nQ' }, { titulo: 'Flip-flop JK', nome: 'flip-flop JK', ficha: 'ff-jk' })] };
const C_FF_D_DESCIDA = { umBit: true, entradas: ['D', 'CK'], saidas: ['Q'], portas: [g('inv', 'NOT', ['CK'], 'c'), usar(C_FF_D, 'ff', { D: 'D', CK: 'c' }, { Q: 'Q' })] };
export const C_NIVEL_BORDA = { entradas: ['D', 'CK'], saidas: ['QL', 'QS', 'QD'], portas: [
  usar(C_LATCH_D, 'latch', { D: 'D', CK: 'CK' }, { Q: 'QL' }, { titulo: 'Latch', nome: 'latch D', ficha: 'latch-d' }),
  usar(C_FF_D, 'subida', { D: 'D', CK: 'CK' }, { Q: 'QS' }, { titulo: 'Subida', nome: 'flip-flop D de subida', ficha: 'ff-d', clock: 'subida' }),
  usar(C_FF_D_DESCIDA, 'descida', { D: 'D', CK: 'CK' }, { Q: 'QD' }, { titulo: 'Descida', nome: 'flip-flop D de descida', clock: 'descida' })] };

// ---------- registradores e contadores ----------
const indices = (n) => Array.from({ length: n }, (_, i) => n - 1 - i); // n-1 ... 0
const ffBit = (b, D, cl) => usar(cl ? C_FF_D_CL : C_FF_D, `ff${b}`, { D, CK: 'CK', ...(cl ? { CL: 'CL' } : {}) }, { Q: `Q${b}` },
  { titulo: 'D', nome: `flip-flop D do bit ${b}`, ficha: cl ? 'ff-d-limpa' : 'ff-d' });

export const circuitoRegistrador = (n) => ({ entradas: [...indices(n).map((b) => `D${b}`), 'Carga', 'CK', 'CL'], saidas: indices(n).map((b) => `Q${b}`),
  portas: indices(n).flatMap((b) => [
    usar(MUX_2.circuito, `mux${b}`, { D0: `Q${b}`, D1: `D${b}`, S: 'Carga' }, { Y: `d${b}` }, { titulo: 'MUX', nome: `multiplexador do bit ${b}`, ficha: 'mux-2', pagina: 'combinacionais' }),
    ffBit(b, `d${b}`, true)]) });

/** Entra pela esquerda (bit mais significativo) e anda para a direita. */
export const circuitoDeslocamento = (n) => ({ entradas: ['E', 'CK'], saidas: indices(n).map((b) => `Q${b}`),
  portas: indices(n).map((b) => ffBit(b, b === n - 1 ? 'E' : `Q${b + 1}`, false)) });

const C_MENOS_UM = { entradas: ['A', 'B'], saidas: ['Cout', 'S'], portas: [g('x', 'XOR', ['A', 'B'], 'S'), g('n', 'NOT', ['A'], 'nA'), g('e', 'AND', ['nA', 'B'], 'Cout')] };
/** Contador síncrono de 4 bits. Com `modulo`, volta a 0 depois de modulo - 1. */
export function circuitoContador({ desce = false, modulo = 0 } = {}) {
  const portas = [0, 1, 2, 3].flatMap((b) => [
    usar(desce ? C_MENOS_UM : MEIO_SOMADOR.circuito, `soma${b}`, { A: `Q${b}`, B: b ? `c${b}` : 'um' }, { S: modulo ? `s${b}` : `d${b}`, Cout: `c${b + 1}` },
      desce ? { titulo: '−1', nome: `subtrai 1 no bit ${b}` } : { titulo: '½Σ', nome: `meio somador do bit ${b}`, ficha: 'meio-somador', pagina: 'combinacionais' }),
    ...(modulo ? [g(`e${b}`, 'AND', [`s${b}`, 'segue'], `d${b}`)] : []),
    ffBit(b, `d${b}`, false)]);
  if (modulo) {
    const uns = [3, 2, 1, 0].filter((b) => ((modulo - 1) >> b) & 1).map((b) => `Q${b}`);
    const detector = { entradas: uns, saidas: ['segue'], portas: [g('fim', uns.length > 1 ? 'NAND' : 'NOT', uns, 'segue')] };
    portas.push(usar(detector, 'detector', Object.fromEntries(uns.map((q) => [q, q])), { segue: 'segue' }, { titulo: `Q = ${modulo - 1}?`, nome: `detector do valor ${modulo - 1}` }));
  }
  return { entradas: ['CK'], saidas: ['Q3', 'Q2', 'Q1', 'Q0'], constantes: { um: 1 }, portas };
}
