// Catálogo dos circuitos sequenciais.
import { LATCHES_E_FFS } from './latches.js';
import { REGISTRADORES_E_CONTADORES } from './registradores.js';

export const CATALOGO_SEQ = [...LATCHES_E_FFS, ...REGISTRADORES_E_CONTADORES];

const montadas = new Map();
/** Ficha pronta. `escolha(param)` devolve o valor pedido para a opção da ficha (bits, módulo). */
export function fichaSeq(id, escolha = () => undefined) {
  const base = CATALOGO_SEQ.find((f) => f.id === id);
  if (!base) return undefined;
  if (!base.opcoes) return { bits: ['Q'], ...base };
  const { param, valores, inicial } = base.opcoes, pedido = Number(escolha(param)), n = valores.includes(pedido) ? pedido : inicial;
  const chave = `${id}/${n}`;
  if (!montadas.has(chave)) montadas.set(chave, { ...base, ...base.criar(n), opcao: n });
  return montadas.get(chave);
}
/** Número -> valores dos bits de estado da ficha. */
export const estadoDe = (ficha, x = 0) => Object.fromEntries(ficha.bits.map((b, i) => [b, (x >> (ficha.bits.length - 1 - i)) & 1]));
