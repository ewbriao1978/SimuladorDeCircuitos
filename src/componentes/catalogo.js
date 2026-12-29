// Catálogo dos circuitos combinacionais. Componente novo: crie a ficha e
// inclua-a aqui; menu, tabela, desenho e testes a encontram sozinhos.
import { PORTAS_LOGICAS } from './portas.js';
import { MEIO_SOMADOR, SOMADOR_COMPLETO, SOMADOR_4, SOMADOR_8, SUBTRATOR_4, INCREMENTO_4 } from './aritmetica.js';
import { COMPARADOR_IGUALDADE, COMPARADOR_MAGNITUDE, CELULA_IGUALDADE, CELULA_MAGNITUDE } from './comparadores.js';
import { MUX_2, MUX_4, MUX_8, DEMUX_2, DEMUX_4, DECODIFICADOR, CODIFICADOR } from './selecao.js';
import { XOR_COM_NAND, MAIORIA, ALARME, DISPLAY, PARIDADE } from './prontos.js';

export const CATALOGO = [...PORTAS_LOGICAS, MEIO_SOMADOR, SOMADOR_COMPLETO, SOMADOR_4, SOMADOR_8, SUBTRATOR_4, INCREMENTO_4,
  COMPARADOR_IGUALDADE, COMPARADOR_MAGNITUDE, CELULA_IGUALDADE, CELULA_MAGNITUDE,
  MUX_2, MUX_4, MUX_8, DEMUX_2, DEMUX_4, DECODIFICADOR, CODIFICADOR, XOR_COM_NAND, MAIORIA, ALARME, DISPLAY, PARIDADE];

export const TITULOS_TEXTOS = ['O que é?', 'Para que serve?', 'Como funciona?', 'Como é construído?', 'Exemplo prático', 'Exercício sugerido'];

const prontas = new Map();
/** Ficha pronta para uso. Fichas com várias larguras são criadas para `bits`. */
export function fichaDe(id, bits) {
  const base = CATALOGO.find((f) => f.id === id);
  if (!base?.larguras) return base;
  const n = base.larguras.includes(bits) ? bits : base.larguraInicial;
  const chave = `${id}/${n}`;
  if (!prontas.has(chave)) prontas.set(chave, { ...base, ...base.criar(n), bits: n });
  return prontas.get(chave);
}
