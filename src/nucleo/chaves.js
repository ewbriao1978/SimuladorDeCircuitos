// Modelo de chaves para circuitos CMOS. Sem DOM.
//
// Cada transistor é uma chave entre os fios `a` e `b`, comandada pelo fio `porta`:
//   N conduz com a porta em 1; P conduz com a porta em 0.
// O valor de um fio NÃO vem de tabela-verdade: vem dos caminhos de chaves
// fechadas até VDD e até GND.
//   só VDD -> 1 | só GND -> 0 | nenhum -> 'Z' (flutuante) | os dois -> curto
// Aproximações: não há tensões, correntes, tempos nem níveis degradados.
import { X } from './logica.js';

const ALIMENTACAO = { VDD: 1, GND: 0 };

/** true (fechada), false (aberta) ou 'X' (comando indeterminado). */
export function conduz(tipo, comando) {
  if (comando !== 0 && comando !== 1) return X;
  return tipo === 'N' ? comando === 1 : comando === 0;
}

/** Fios alcançáveis a partir de `inicio`, sem atravessar a outra alimentação. */
function alcance(transistores, inicio, passa) {
  const vistos = new Set([inicio]);
  const fila = [inicio];
  while (fila.length) {
    const fio = fila.shift();
    for (const t of transistores) {
      if (!passa(t) || (t.a !== fio && t.b !== fio)) continue;
      const outro = t.a === fio ? t.b : t.a;
      if (outro in ALIMENTACAO || vistos.has(outro)) continue;
      vistos.add(outro);
      fila.push(outro);
    }
  }
  return vistos;
}

/** Caminhos simples de chaves fechadas entre `de` e `ate` (listas de ids). */
function caminhos(transistores, fechado, de, ate) {
  const achados = [];
  const andar = (fio, usados, visitados) => {
    if (fio === ate) { achados.push(usados); return; }
    if (fio in ALIMENTACAO && fio !== de) return;
    for (const t of transistores) {
      if (!fechado(t) || (t.a !== fio && t.b !== fio)) continue;
      const outro = t.a === fio ? t.b : t.a;
      if (!visitados.has(outro)) andar(outro, [...usados, t.id], new Set([...visitados, outro]));
    }
  };
  andar(de, [], new Set([de]));
  return achados;
}

/**
 * Resolve o circuito. Portas com mais de um estágio (NAND + inversor) se
 * resolvem por repetição: o fio de um estágio comanda as chaves do seguinte.
 */
export function resolverChaves({ transistores, saida, internas = [] }, entradas) {
  let valores = { ...entradas, ...ALIMENTACAO };
  const internos = [...new Set(transistores.flatMap((t) => [t.a, t.b]))].filter((f) => !(f in valores));
  for (const f of internos) valores[f] = X;
  let estados = {};
  let curtos = [];

  for (let i = 0; i <= transistores.length + 1; i++) {
    estados = Object.fromEntries(transistores.map((t) => [t.id, conduz(t.tipo, valores[t.porta])]));
    const certo = (t) => estados[t.id] === true;
    const possivel = (t) => estados[t.id] !== false;
    const vdd = alcance(transistores, 'VDD', certo), gnd = alcance(transistores, 'GND', certo);
    const talvezVdd = alcance(transistores, 'VDD', possivel), talvezGnd = alcance(transistores, 'GND', possivel);
    const novo = { ...valores };
    curtos = [];
    for (const f of internos) {
      if (vdd.has(f) && gnd.has(f)) { novo[f] = X; curtos.push(f); }
      else if (vdd.has(f) && !talvezGnd.has(f)) novo[f] = 1;
      else if (gnd.has(f) && !talvezVdd.has(f)) novo[f] = 0;
      else if (!talvezVdd.has(f) && !talvezGnd.has(f)) novo[f] = 'Z';
      else novo[f] = X;
    }
    const estavel = internos.every((f) => novo[f] === valores[f]);
    valores = novo;
    if (estavel) break;
  }

  const fechado = (t) => estados[t.id] === true;
  // Transistores que ligam a saída de algum estágio (internas + saída) a VDD ou GND.
  const ativos = new Set([...internas, saida].flatMap((s) =>
    [...caminhos(transistores, fechado, 'VDD', s), ...caminhos(transistores, fechado, 'GND', s)].flat()));
  return {
    ativos,
    valores,
    estados,
    curtos,
    ateVDD: caminhos(transistores, fechado, 'VDD', saida),
    ateGND: caminhos(transistores, fechado, 'GND', saida).map((c) => c.reverse()) /* da saída ao GND */,
  };
}
