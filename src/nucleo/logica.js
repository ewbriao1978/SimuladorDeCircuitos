// Lógica de três valores: 0, 1 e 'X' (indeterminado). Sem DOM.
// 'X' só se propaga quando realmente importa: 0 E X = 0, mas 1 E X = X.

export const X = 'X';

export const nao = (a) => (a === X ? X : a ? 0 : 1);
export const conjuncao = (vs) => (vs.includes(0) ? 0 : vs.includes(X) ? X : 1);
export const disjuncao = (vs) => (vs.includes(1) ? 1 : vs.includes(X) ? X : 0);
export const paridade = (vs) => (vs.includes(X) ? X : vs.reduce((s, v) => s ^ v, 0));

/** Função de cada porta: recebe a lista de entradas e devolve a saída. */
export const PORTAS = {
  BUFFER: (vs) => vs[0],
  NOT: (vs) => nao(vs[0]),
  AND: conjuncao,
  OR: disjuncao,
  NAND: (vs) => nao(conjuncao(vs)),
  NOR: (vs) => nao(disjuncao(vs)),
  XOR: paridade,
  XNOR: (vs) => nao(paridade(vs)),
};

/** Todas as combinações de n entradas, na ordem da contagem binária. */
export function combinacoes(n) {
  return Array.from({ length: 2 ** n }, (_, i) =>
    Array.from({ length: n }, (_, b) => (i >> (n - 1 - b)) & 1));
}
