// Simulador de portas ligadas por fios (nets). Sem DOM, determinístico.
//
// Tempo: atraso unitário. A cada passo, TODAS as portas leem os valores do
// passo anterior e só então escrevem as saídas. Assim a realimentação funciona:
// o estado anterior dos fios é a memória do circuito.
//
// Oscilação: se um conjunto de valores se repete sem estabilizar, os fios que
// ainda mudavam passam a 'X' — é o que acontece num latch SR quando as duas
// entradas são soltas ao mesmo tempo.
import { PORTAS, X, combinacoes } from './logica.js';

// Hierarquia: uma porta { tipo: 'BLOCO', circuito, entradas: {pino: fio}, saidas: {pino: fio} }
// contém outro circuito. Antes de simular, os blocos viram portas comuns; os
// fios internos ganham o prefixo do bloco ("fa2.x1").
const expandidos = new WeakMap();
export function expandir(circuito) {
  if (expandidos.has(circuito)) return expandidos.get(circuito);
  const portas = circuito.portas.flatMap((p) => {
    if (p.tipo !== 'BLOCO') return [p];
    const dentro = expandir(p.circuito);
    const constantes = Object.keys(dentro.constantes ?? {});
    if (constantes.length) throw new Error(`Bloco ${p.id}: constantes internas não são suportadas.`);
    const fio = (f) => p.entradas[f] ?? p.saidas[f] ?? `${p.id}.${f}`;
    return dentro.portas.map((q) => ({ id: `${p.id}.${q.id}`, tipo: q.tipo, entradas: q.entradas.map(fio), saida: fio(q.saida) }));
  });
  const plano = { ...circuito, portas };
  expandidos.set(circuito, plano);
  return plano;
}

/** Confere a netlist e devolve a lista de problemas (vazia se estiver correta). */
export function validarNetlist(circuito) {
  const { entradas, saidas, portas, constantes = {} } = expandir(circuito);
  const erros = [];
  const origem = new Map([...entradas, ...Object.keys(constantes)].map((e) => [e, 'entrada']));
  for (const p of portas) {
    if (!PORTAS[p.tipo]) erros.push(`Porta ${p.id}: tipo desconhecido "${p.tipo}".`);
    const unaria = p.tipo === 'NOT' || p.tipo === 'BUFFER';
    if (unaria ? p.entradas.length !== 1 : p.entradas.length < 2) erros.push(`Porta ${p.id}: número de entradas inválido.`);
    if (origem.has(p.saida)) erros.push(`O fio ${p.saida} recebe duas saídas.`);
    origem.set(p.saida, p.id);
  }
  for (const p of portas) for (const e of p.entradas) if (!origem.has(e)) erros.push(`Porta ${p.id}: a entrada ${e} não está conectada.`);
  for (const s of saidas) if (!origem.has(s)) erros.push(`A saída ${s} não está conectada.`);
  return erros;
}

/**
 * Aplica as entradas e avança até estabilizar.
 * @param anterior valores dos fios antes da mudança (a memória do circuito)
 * @returns {{valores, passos, oscilou}} `passos` traz os fios a cada atraso de porta
 */
export function simular(circuito, entradas, anterior = {}) {
  const { portas, constantes } = expandir(circuito);
  const inicial = {};
  for (const p of portas) inicial[p.saida] = anterior[p.saida] ?? X;
  let atual = { ...inicial, ...constantes, ...entradas };
  const passos = [atual];
  const vistos = new Map([[JSON.stringify(atual), 0]]);

  for (;;) {
    const novo = { ...atual };
    for (const p of portas) novo[p.saida] = PORTAS[p.tipo](p.entradas.map((e) => atual[e] ?? X));
    const chave = JSON.stringify(novo);
    if (chave === JSON.stringify(atual)) return { valores: atual, passos, oscilou: false };
    if (vistos.has(chave)) {
      const ciclo = passos.slice(vistos.get(chave));
      const valores = { ...novo };
      for (const f of Object.keys(valores)) if (ciclo.some((c) => c[f] !== valores[f])) valores[f] = X;
      return { valores, passos, oscilou: true };
    }
    vistos.set(chave, passos.length);
    passos.push(novo);
    atual = novo;
  }
}

/** Tabela-verdade calculada pela simulação (só para circuitos combinacionais). */
export function tabelaVerdade(circuito) {
  return combinacoes(circuito.entradas.length).map((bits) => {
    const entradas = Object.fromEntries(circuito.entradas.map((e, i) => [e, bits[i]]));
    const { valores } = simular(circuito, entradas);
    return { entradas, saidas: Object.fromEntries(circuito.saidas.map((s) => [s, valores[s]])) };
  });
}
