// Funções comuns às fichas de circuitos compostos.
export const g = (id, tipo, entradas, saida) => ({ id, tipo, entradas, saida });

export const bloco = (ficha, id, titulo, nome, entradas, saidas) => ({ id, tipo: 'BLOCO', circuito: ficha.circuito, ficha: ficha.id, titulo, nome, entradas, saidas });

/** ['A3','A2','A1','A0'] para barramento('A', 4). */
export const barramento = (nome, n) => Array.from({ length: n }, (_, i) => `${nome}${n - 1 - i}`);
export const numero = (v, fios) => fios.reduce((s, f) => s * 2 + v[f], 0);
export const palavra = (v, fios) => fios.map((f) => v[f]).join('');

/** Bits de um número, do mais significativo ao menos. */
export const bitsDe = (x, n) => Array.from({ length: n }, (_, i) => (x >> (n - 1 - i)) & 1);
