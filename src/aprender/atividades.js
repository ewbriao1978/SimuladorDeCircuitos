// Lógica das atividades próprias da trilha, sem DOM.
import { g } from '../componentes/ajudas.js';
import { simular } from '../nucleo/netlist.js';

export const OPCOES_XOR = ['AND', 'OR', 'NAND', 'NOR'];
/** Duas portas recebem A e B; a terceira junta as respostas. */
export const circuitoXor = ([p1, p2, p3]) => ({ entradas: ['A', 'B'], saidas: ['S'],
  portas: [g('g1', p1, ['A', 'B'], 'X1'), g('g2', p2, ['A', 'B'], 'X2'), g('g3', p3, ['X1', 'X2'], 'S')] });

export function avaliarXor(escolha) {
  const c = circuitoXor(escolha);
  const linhas = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([A, B]) => { const { X1, X2, S } = simular(c, { A, B }).valores; return { A, B, X1, X2, S, quer: A ^ B }; });
  const ruim = linhas.find((l) => l.S !== l.quer), certas = linhas.filter((l) => l.S === l.quer).length;
  return { linhas, certo: !ruim, retorno: !ruim ? 'As quatro linhas coincidem: o seu circuito é uma XOR.'
    : `${certas ? `${certas} ${certas === 1 ? 'linha certa' : 'linhas certas'} de 4` : 'Nenhuma linha certa'}. Com A = ${ruim.A} e B = ${ruim.B}, o seu circuito dá ${ruim.S}, e a XOR dá ${ruim.quer}.` };
}

export const PERGUNTAS_BITS = [64, 100];
export function avaliarBits(posicoes, bits) {
  const total = 2 ** bits, conta = `Com ${bits} ${bits === 1 ? 'bit' : 'bits'} há 2<sup>${bits}</sup> = ${total} endereços`;
  if (total < posicoes) return { certo: false, retorno: `${conta}: ${posicoes - total} das ${posicoes} posições ficariam sem número.` };
  if (total / 2 >= posicoes) return { certo: false, retorno: `${conta}: cabe, mas sobra. Dá para usar um bit a menos?` };
  return { certo: true, retorno: total === posicoes ? `${conta}, exatamente um para cada posição.` : `${conta}. Com um bit a menos seriam ${total / 2}, e faltariam ${posicoes - total / 2}.` };
}
