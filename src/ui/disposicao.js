// Desenhista automático: transforma uma netlist em posições e fios.
//
// 1. Cada porta fica o mais perto possível de quem usa a sua saída, sempre
//    depois das suas entradas. Assim, portas irmãs ficam na mesma coluna.
// 2. Fio que pula colunas ganha um ponto de passagem em cada uma, com lugar
//    reservado: assim nenhum fio passa por cima de uma porta.
// 3. A ordem vertical é melhorada por trocas, contando cruzamentos.
// 4. Entre colunas, cada fio tem a sua própria faixa vertical; a ordem das
//    faixas evita trechos sobrepostos de fios diferentes.
// O resultado tem o mesmo formato dos desenhos feitos à mão (ver desenho.js).

const NEGADAS = ['NOT', 'NAND', 'NOR', 'XNOR'];
const raioBolha = (w) => (w > 100 ? 9 : w > 40 ? 6 : 4);

/** Distância da borda esquerda da porta até a ponta da saída. */
export const pontaSaida = (tipo, w) => w + (NEGADAS.includes(tipo) ? 2 * raioBolha(w) + 2 : 0);

/** Onde o fio de entrada encosta: portas OR e XOR têm as costas curvas. */
export function recuoEntrada(tipo, w, h, dy) {
  if (!['OR', 'NOR', 'XOR', 'XNOR'].includes(tipo)) return 0;
  const t = (dy + h) / (2 * h);
  return 2 * t * (1 - t) * w * 0.28 - (tipo.startsWith('X') ? recuoXor(w) : 0);
}
const recuoXor = (w) => 4 + w / 12;

/** Contorno das portas (símbolos distintivos); origem no meio da borda esquerda. */
export function corpoPorta(tipo, w, h) {
  const costas = (x) => `M${x} ${-h}Q${x + w * 0.28} 0 ${x} ${h}`;
  const base = tipo.replace('XNOR', 'XOR').replace('NAND', 'AND').replace(/^NOR$/, 'OR').replace('NOT', 'BUFFER');
  const rx = Math.min(h, w * 0.52);
  const forma = {
    AND: `M0 ${-h}H${w - rx}A${rx} ${h} 0 0 1 ${w - rx} ${h}H0Z`,
    BUFFER: `M0 ${-h}L${w} 0L0 ${h}Z`,
    OR: `${costas(0)}Q${w * 0.62} ${h} ${w} 0Q${w * 0.62} ${-h} 0 ${-h}Z`,
  };
  forma.XOR = forma.OR;
  const r = raioBolha(w), traco = w > 100 ? 4 : w > 40 ? 3 : 2.5;
  return `<path class="corpo" style="stroke-width:${traco}" d="${forma[base]}"/>`
    + (base === 'XOR' ? `<path class="corpo vazado" style="stroke-width:${traco}" d="${costas(-recuoXor(w))}"/>` : '')
    + (NEGADAS.includes(tipo) ? `<circle class="corpo" style="stroke-width:${traco}" cx="${w + r + 1}" cy="0" r="${r}"/>` : '');
}

/** Posições mais próximas das desejadas, mantendo a ordem e a distância mínima. */
export function acomodar(desejadas, distancias) {
  const soma = [0];
  for (const d of distancias) soma.push(soma.at(-1) + d);
  const grupos = [];
  desejadas.forEach((y, i) => {
    let g = { total: y - soma[i], n: 1 };
    while (grupos.length && grupos.at(-1).total / grupos.at(-1).n > g.total / g.n) {
      const a = grupos.pop();
      g = { total: a.total + g.total, n: a.n + g.n };
    }
    grupos.push(g);
  });
  return grupos.flatMap((g) => Array(g.n).fill(g.total / g.n)).map((z, i) => z + soma[i]);
}

function montarColunas(circuito, larg) {
  const nos = new Map(), colunaDoFio = {}, origem = {}, consumo = {};
  const criar = (n) => { nos.set(n.id, n); return n; };
  circuito.entradas.forEach((e) => {
    colunaDoFio[e] = 0; origem[e] = `e:${e}`;
    criar({ id: `e:${e}`, especie: 'entrada', coluna: 0, h: 72, w: 31, entra: [], sai: [{ net: e, dy: 0 }] });
  });
  const pendentes = [...circuito.portas];
  while (pendentes.length) {
    const i = pendentes.findIndex((p) => Object.values(p.entradas).every((e) => e in colunaDoFio));
    if (i < 0) throw new Error('O desenho automático não aceita realimentação nem entrada solta.');
    const [p] = pendentes.splice(i, 1);
    const coluna = 1 + Math.max(...Object.values(p.entradas).map((e) => colunaDoFio[e]));
    let n;
    if (p.tipo === 'BLOCO') {
      const pe = Object.entries(p.entradas), ps = Object.entries(p.saidas), h = Math.max(pe.length, ps.length) * 30 + 40;
      const pinos = (l) => l.map(([pino, net], k) => ({ pino, net, dy: (k - (l.length - 1) / 2) * 30 + 12 }));
      n = { id: p.id, especie: 'bloco', porta: p, coluna, h, w: larg.bloco, entra: pinos(pe), sai: pinos(ps) };
    } else {
      const q = p.entradas.length, passo = q > 4 ? 20 : 24, h = q === 1 ? 40 : Math.max(56, q * passo + 10);
      n = { id: p.id, especie: 'porta', porta: p, coluna, h, w: q === 1 ? larg.porta * 0.55 : larg.porta, trocavel: true,
        entra: p.entradas.map((net, k) => ({ net, dy: (k - (q - 1) / 2) * passo })), sai: [{ net: p.saida, dy: 0 }] };
    }
    criar(n);
    for (const s of n.sai) { colunaDoFio[s.net] = coluna; origem[s.net] = n.id; }
  }
  // recua para a direita: coluna = a do primeiro consumidor, menos um
  const pecas = [...nos.values()].filter((n) => n.porta).reverse();
  const fim = Math.max(...pecas.map((n) => n.coluna));
  const usos = (n) => pecas.filter((m) => m.entra.some((e) => n.sai.some((s) => s.net === e.net))).map((m) => m.coluna);
  for (let mudou = true; mudou;) {
    mudou = false;
    for (const n of pecas) {
      const c = Math.min(fim + 1, ...usos(n)) - 1;
      if (c !== n.coluna) { n.coluna = c; mudou = true; }
    }
  }
  for (const n of pecas) for (const s of n.sai) colunaDoFio[s.net] = n.coluna;
  const ultima = 1 + Math.max(...[...nos.values()].map((n) => n.coluna));
  circuito.saidas.forEach((s) => criar({ id: `s:${s}`, especie: 'saida', coluna: ultima, h: 72, w: 31, entra: [{ net: s, dy: 0 }], sai: [] }));
  for (const n of [...nos.values()]) for (const e of n.entra) consumo[e.net] = Math.max(consumo[e.net] ?? 0, n.coluna);
  for (const [net, fim] of Object.entries(consumo)) {
    for (let c = colunaDoFio[net] + 1; c < fim; c++) criar({ id: `p:${net}:${c}`, especie: 'passa', coluna: c, h: 0, w: 0, entra: [{ net, dy: 0 }], sai: [{ net, dy: 0 }] });
  }
  const colunas = Array.from({ length: ultima + 1 }, (_, c) => [...nos.values()].filter((n) => n.coluna === c));
  return colunas;
}

const vizinhos = (a, b, folga) => (a.especie === 'passa' && b.especie === 'passa' ? 18 : (a.h + b.h) / 2 + (a.especie === 'entrada' || a.especie === 'saida' ? 0 : folga));

/** Calcula os y de todas as colunas e devolve o custo (cruzamentos + comprimento). */
function posicionar(colunas, reordenar, { folga, desvio }) {
  let custo = 0;
  const topo = (colunas[0].length - 1) / 2;
  colunas[0].forEach((n, i) => { n.y = (i - topo) * 72; });
  for (let c = 1; c < colunas.length; c++) {
    const fonte = {};
    for (const n of colunas[c - 1]) for (const s of n.sai) fonte[s.net] = n.y + s.dy;
    const col = colunas[c];
    for (const n of col) {
      const ys = n.entra.map((e) => fonte[e.net] - (n.trocavel ? 0 : e.dy));
      n.quer = ys.reduce((a, b) => a + b, 0) / ys.length + (n.especie === 'porta' && ys.length === 1 ? desvio : 0);
    }
    if (reordenar && c < colunas.length - 1) col.sort((a, b) => a.quer - b.quer);
    const ys = acomodar(col.map((n) => n.quer), col.slice(1).map((n, i) => vizinhos(col[i], n, folga)));
    const ligacoes = [];
    col.forEach((n, i) => {
      n.y = ys[i];
      if (n.trocavel) { // a ordem das entradas de uma porta não muda o resultado: evita cruzamentos
        const dys = n.entra.map((e) => e.dy).sort((a, b) => a - b);
        n.entra.sort((a, b) => fonte[a.net] - fonte[b.net]).forEach((e, k) => { e.dy = dys[k]; });
      }
      for (const e of n.entra) ligacoes.push({ net: e.net, de: fonte[e.net], para: n.y + e.dy });
    });
    ligacoes.forEach((a, i) => {
      custo += Math.abs(a.de - a.para) * 0.004;
      for (let j = 0; j < i; j++) { const b = ligacoes[j]; if (a.net !== b.net && (a.de - b.de) * (a.para - b.para) < 0) custo += 1; }
    });
  }
  return custo;
}

/** Troca vizinhos de coluna enquanto isso reduzir o custo. Entradas e saídas mantêm a ordem da ficha. */
function melhorarOrdem(colunas, custo, espaco) {
  for (let volta = 0, mudou = true; mudou && volta < 10; volta++) {
    mudou = false;
    for (const col of colunas.slice(1, -1)) for (let i = 0; i + 1 < col.length; i++) {
      [col[i], col[i + 1]] = [col[i + 1], col[i]];
      const novo = posicionar(colunas, false, espaco);
      if (novo < custo - 1e-6) { custo = novo; mudou = true; } else [col[i], col[i + 1]] = [col[i + 1], col[i]];
    }
  }
  return custo;
}

/** Custo de uma ordem de faixas: cruzamentos, e penalidade alta para sobreposição. */
function custoFaixas(ordem) {
  let custo = 0;
  ordem.forEach((a, ia) => ordem.forEach((b, ib) => {
    if (a === b) return;
    if (ia < ib) {
      if (a.para.some((y) => Math.abs(y - b.de) < 5)) custo += 40; // chegada de `a` sobre a saída de `b`
      else if (b.de > a.min - 5 && b.de < a.max + 5) custo += b.de > a.min + 5 && b.de < a.max - 5 ? 1 : 40;
    } else {
      for (const y of b.para) if (y > a.min - 5 && y < a.max + 5) custo += y > a.min + 5 && y < a.max - 5 ? 1 : 40;
    }
  }));
  return custo;
}
function ordenarFaixas(fios) {
  let ordem = [...fios].sort((a, b) => b.de - a.de), melhor = custoFaixas(ordem), mudou = true;
  while (mudou) {
    mudou = false;
    for (let i = 0; i < ordem.length; i++) for (let j = i + 1; j < ordem.length; j++) {
      const t = [...ordem]; [t[i], t[j]] = [t[j], t[i]];
      const c = custoFaixas(t);
      if (c < melhor) { ordem = t; melhor = c; mudou = true; }
    }
  }
  return ordem;
}

/**
 * Netlist -> desenho. `estreito` aproxima as peças para caber num celular.
 * Se dois fios ficarem um sobre o outro, tenta deslocar os inversores e, depois,
 * outra distância entre as peças.
 */
export function dispor(circuito, estreito = false, rotulos = {}) {
  let melhor;
  for (const [folga, desvio] of [[16, 0], [16, 12], [16, -12], [22, 0], [22, 12], [22, -12], [30, 0], [30, 16]]) {
    const tentativa = tentarDispor(circuito, estreito, { folga, desvio }, rotulos);
    if (!melhor || tentativa.sobrepostos < melhor.sobrepostos) melhor = tentativa;
    if (!melhor.sobrepostos) break;
  }
  return melhor;
}

function tentarDispor(circuito, estreito, espaco, rotulos) {
  const larg = estreito ? { porta: 60, bloco: 96 } : { porta: 84, bloco: 116 };
  const [passo, margem] = estreito ? [9, 14] : [15, 26];
  let colunas, custo = Infinity;
  for (const reordenar of [false, true]) { // dois pontos de partida; fica o de menos cruzamentos
    const cols = montarColunas(circuito, larg);
    const c = melhorarOrdem(cols, posicionar(cols, reordenar, espaco), espaco);
    if (c < custo - 1e-6) { colunas = cols; custo = c; }
  }
  posicionar(colunas, false, espaco);

  const desenho = { fios: [], nos: [], portas: [], blocos: [], entradas: [], saidas: [], sobrepostos: 0 };
  let x = 0;
  colunas.forEach((col, c) => {
    const larguraColuna = Math.max(...col.map((n) => (n.especie === 'porta' ? pontaSaida(n.porta.tipo, n.w) : n.w)));
    for (const n of col) {
      n.x = n.especie === 'saida' ? x + 31 : x;
      n.fim = n.especie === 'porta' ? x + pontaSaida(n.porta.tipo, n.w) : n.especie === 'entrada' ? x + 31 : n.especie === 'passa' ? x : x + n.w;
      if (n.especie === 'porta') desenho.portas.push({ id: n.id, tipo: n.porta.tipo, x, y: n.y, w: n.w, h: n.h / 2 - (n.entra.length > 1 ? 0 : 2) });
      if (n.especie === 'bloco') desenho.blocos.push({ ...n.porta, x: x + n.w / 2, y: n.y, w: n.w, h: n.h, entra: n.entra, sai: n.sai });
      if (n.especie === 'entrada' || n.especie === 'saida') desenho[`${n.especie}s`].push({ net: (n.sai[0] ?? n.entra[0]).net, x: n.x, y: n.y, rotulo: 'lado' });
    }
    if (c === colunas.length - 1) return;
    // canal entre esta coluna e a próxima
    const inicio = x + larguraColuna, canal = new Map();
    for (const n of col) for (const s of n.sai) canal.set(s.net, { net: s.net, x: n.fim, de: n.y + s.dy, para: [], alvos: [] });
    for (const n of colunas[c + 1]) for (const e of n.entra) {
      const f = canal.get(e.net);
      f.para.push(n.y + e.dy);
      f.alvos.push({ n, dy: e.dy });
    }
    const fios = [...canal.values()].filter((f) => f.para.length);
    for (const f of fios) { f.min = Math.min(f.de, ...f.para); f.max = Math.max(f.de, ...f.para); }
    const dobrados = ordenarFaixas(fios.filter((f) => f.max - f.min > 0.5));
    if (custoFaixas(dobrados) >= 40) desenho.sobrepostos++;
    dobrados.forEach((f, i) => { f.faixa = inicio + margem + i * passo; });
    x = inicio + 2 * margem + Math.max(0, dobrados.length - 1) * passo;
    for (const f of fios) {
      f.alvos.forEach(({ n, dy }, i) => {
        const y = f.para[i];
        const xf = x + (n.especie === 'porta' ? recuoEntrada(n.porta.tipo, n.w, n.h / 2, dy) : 0);
        desenho.fios.push({ net: f.net, d: f.faixa === undefined || Math.abs(y - f.de) < 0.5 ? `M${f.x} ${f.de}H${xf}` : `M${f.x} ${f.de}H${f.faixa}V${y}H${xf}`, ordem: c });
      });
      if (f.faixa === undefined) continue;
      for (const y of new Set([f.de, ...f.para])) {
        const grau = (y === f.de) + f.para.includes(y) + (y > f.min) + (y < f.max);
        if (grau >= 3) desenho.nos.push({ net: f.net, x: f.faixa, y });
      }
    }
  });
  const ys = colunas.flatMap((c) => c.flatMap((n) => [n.y - n.h / 2, n.y + n.h / 2]));
  const [cima, baixo] = [Math.min(...ys), Math.max(...ys)];
  const margem2 = (fios) => Math.max(74, ...fios.map((f) => 48 + (rotulos[f] ?? f).length * 12.5));
  const [esq, dir] = [margem2(circuito.entradas), margem2(circuito.saidas)];
  desenho.caixa = [-esq, cima - 6, esq + x + 31 + dir, baixo - cima + 12];
  return desenho;
}
