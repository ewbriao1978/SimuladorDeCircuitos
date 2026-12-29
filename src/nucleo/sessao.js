// Circuitos com memória: estado inicial, clock e histórico. Sem DOM e sem
// relógio do computador: o tempo avança uma unidade por evento.
//
// Um circuito com memória declara `memoria: [{ q, nq }]`, os pares de fios
// realimentados. `umBit: true` diz que tudo o que ele guarda por dentro (mestre
// e escravo, por exemplo) representa o bit da sua saída Q.
import { expandir, simular } from './netlist.js';

/** Pares realimentados do circuito inteiro: { q, nq, bit }, com `bit` = fio Q externo. */
export function memorias(circuito) {
  const lista = (circuito.memoria ?? []).map((m) => ({ ...m, bit: m.q }));
  for (const p of circuito.portas) {
    if (p.tipo !== 'BLOCO') continue;
    const fio = (f) => p.entradas[f] ?? p.saidas[f] ?? `${p.id}.${f}`;
    for (const m of memorias(p.circuito)) lista.push({ q: fio(m.q), nq: fio(m.nq), bit: fio(m.bit) });
  }
  return circuito.umBit ? lista.map((m) => ({ ...m, bit: 'Q' })) : lista;
}

/**
 * Valores de todos os fios com o estado pedido já guardado. Segura os pares
 * realimentados, estabiliza o resto e solta: sem isso, um JK ligado em X nunca
 * sairia de X. `estado` = { Q: 1 } ou { Q3: 0, Q2: 1, ... }; o que faltar vale 0.
 * O mestre começa igual à saída, a menos que venha com o próprio nome: { Q: 0, Qm: 1 }.
 */
export function estadoInicial(circuito, entradas, estado = {}) {
  const plano = expandir(circuito), presos = {};
  for (const { q, nq, bit } of memorias(circuito)) { presos[q] = (estado[q] ?? estado[bit]) ? 1 : 0; presos[nq] = 1 - presos[q]; }
  const parado = { ...plano, portas: plano.portas.filter((p) => !(p.saida in presos)), constantes: { ...plano.constantes, ...presos } };
  return simular(circuito, entradas, simular(parado, entradas).valores).valores;
}

const LIMITE = 240;

/** Uma sessão de uso: guarda valores, último evento e as amostras do diagrama. */
export function criarSessao(circuito, entradas, estado = {}) {
  const s = {
    entradas: { ...entradas }, valores: estadoInicial(circuito, entradas, estado),
    t: 0, amostras: [], bordas: { subida: 0, descida: 0 }, evento: null, antes: null,
    /** Muda uma ou mais entradas no mesmo instante. */
    mudar(novas) {
      const mudou = Object.keys(novas).filter((k) => novas[k] !== s.entradas[k]);
      if (!mudou.length) return s;
      const ck = mudou.includes('CK') ? (novas.CK ? 'subida' : 'descida') : null;
      Object.assign(s.entradas, novas);
      s.antes = s.valores;
      const r = simular(circuito, s.entradas, s.antes);
      s.valores = r.valores;
      s.t += 1;
      if (ck) s.bordas[ck] += 1;
      s.evento = { fios: mudou, borda: ck, oscilou: r.oscilou };
      s.amostras.push({ t: s.t, v: s.valores, borda: ck });
      if (s.amostras.length > LIMITE) s.amostras.shift();
      return s;
    },
    /** Subida e descida vistas como um só acontecimento: `antes` fica anterior ao pulso. */
    pulso(borda, aCadaBorda = () => {}) {
      const antes = s.valores;
      s.clock(); aCadaBorda(); s.clock();
      if (borda) { s.antes = antes; s.evento = { ...s.evento, borda }; }
      return s;
    },
    clock() { return s.mudar({ CK: s.entradas.CK ? 0 : 1 }); },
    /** Algum momento desde o início satisfez a condição? */
    viu: (f) => s.amostras.some((a) => f(a.v)),
  };
  s.antes = s.valores;
  s.amostras.push({ t: 0, v: s.valores, borda: null });
  return s;
}
