// Conferência dos desenhos: ligações corretas, sem sobreposição e dentro do quadro.
import assert from 'node:assert/strict';

function segmentos(d) {
  return d.fios.flatMap((f) => {
    const out = []; let x, y;
    for (const [, c, a, b] of f.d.matchAll(/([MLHV])(-?[\d.]+)(?: (-?[\d.]+))?/g)) {
      const de = [x, y];
      if (c === 'M') { x = +a; y = +b; continue; }
      if (c === 'L') { x = +a; y = +b; } else if (c === 'H') x = +a; else y = +a;
      out.push({ net: f.net, x1: Math.min(de[0], x), x2: Math.max(de[0], x), y1: Math.min(de[1], y), y2: Math.max(de[1], y) });
    }
    return out;
  });
}
/** Fios diferentes podem se cruzar, mas nunca correr um sobre o outro. */
function semSobreposicao(segs) {
  segs.forEach((a, i) => segs.slice(i + 1).forEach((b) => {
    if (a.net === b.net) return;
    const h = a.y1 === a.y2 && b.y1 === b.y2 && Math.abs(a.y1 - b.y1) < 4 && Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1) > 1;
    const v = a.x1 === a.x2 && b.x1 === b.x2 && Math.abs(a.x1 - b.x1) < 4 && Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1) > 1;
    assert.ok(!h && !v, `${a.net} corre sobre ${b.net}: ${JSON.stringify([a, b])}`);
  }));
}
function dentroDaCaixa(d, segs) {
  const [x, y, l, a] = d.caixa;
  for (const g of segs) assert.ok(g.x1 >= x && g.x2 <= x + l && g.y1 >= y && g.y2 <= y + a, `fio ${g.net} fora do quadro`);
  for (const t of [...d.entradas, ...d.saidas]) assert.ok(t.x - 28 >= x && t.x + 28 <= x + l && t.y - 28 >= y && t.y + 28 <= y + a, `${t.net} fora do quadro`);
}
const ehCadeia = (d) => !!d.etiquetas; // cadeias distribuem os bits na horizontal
/** `soltos`: saídas de bloco que o desenho deixa sem fio de propósito. */
export function conferirDesenho(d, circuito, soltos = []) {
  const segs = segmentos(d);
  semSobreposicao(segs);
  dentroDaCaixa(d, segs);
  assert.deepEqual(d.entradas.map((t) => t.net).sort(), [...circuito.entradas].sort());
  assert.deepEqual(d.saidas.map((t) => t.net).sort(), [...circuito.saidas].sort());
  if (!ehCadeia(d)) for (const lado of ['entradas', 'saidas']) { // de cima para baixo, na ordem da ficha
    const ys = circuito[lado].map((x) => d[lado].find((t) => t.net === x).y);
    assert.deepEqual(ys, [...ys].sort((a, b) => a - b), `${lado} fora de ordem`);
  }
  assert.equal(d.portas.length + (d.blocos?.length ?? 0), circuito.portas.length);
  const fios = new Set([...circuito.entradas, ...Object.keys(circuito.constantes ?? {}), ...circuito.portas.flatMap((p) => (p.saida ? [p.saida] : Object.values(p.saidas)))]);
  for (const x of soltos) fios.delete(x);
  assert.deepEqual(new Set(d.fios.map((f) => f.net)), fios);
  // todo pino de bloco tem um fio do seu sinal encostado na borda
  for (const b of d.blocos ?? []) for (const net of [...Object.values(b.entradas), ...Object.values(b.saidas)].filter((x) => !soltos.includes(x))) {
    const [l, r, t, u] = [b.x - b.w / 2, b.x + b.w / 2, b.y - b.h / 2, b.y + b.h / 2];
    assert.ok(segs.some((g) => g.net === net && g.x2 >= l - 1 && g.x1 <= r + 1 && g.y2 >= t - 1 && g.y1 <= u + 1), `${net} não encosta em ${b.id}`);
  }
  // nenhum fio atravessa o interior de uma porta ou de um bloco
  const caixas = [...d.portas.filter((p) => !p.gira).map((p) => [p.x + p.w * 0.3, p.x + p.w * 0.9, p.y - p.h * 0.3, p.y + p.h * 0.3]),
    ...(d.blocos ?? []).map((b) => [b.x - b.w / 2 + 3, b.x + b.w / 2 - 3, b.y - b.h / 2 + 3, b.y + b.h / 2 - 3])];
  for (const [x1, x2, y1, y2] of caixas) for (const g of segs) assert.ok(g.x2 <= x1 || g.x1 >= x2 || g.y2 <= y1 || g.y1 >= y2, `${g.net} atravessa uma peça`);
}
/** Cada terminal de transistor precisa tocar um fio (ou etiqueta) do sinal correto. */
export function conferirCmos(d, cmos) {
  const segs = segmentos(d);
  semSobreposicao(segs);
  dentroDaCaixa(d, segs);
  const toca = (net, x, y) => segs.some((g) => g.net === net && x >= g.x1 - 0.1 && x <= g.x2 + 0.1 && y >= g.y1 - 0.1 && y <= g.y2 + 0.1);
  for (const t of cmos.transistores) {
    const { x, y } = d.transistores.find((p) => p.id === t.id);
    assert.ok(toca(t.porta, x - 40, y), `porta de ${t.id} em ${t.porta}`);
    assert.ok(toca(t.a, x + 18, y - 40), `cima de ${t.id} em ${t.a}`);
    assert.ok(toca(t.b, x + 18, y + 40), `baixo de ${t.id} em ${t.b}`);
  }
}

/** Cada porta desenhada recebe e entrega os fios da porta correspondente do circuito; cada nó está sobre o seu fio. */
export function conferirLigacoes(d, circuito) {
  const segs = segmentos(d);
  const toca = (net, [x1, x2, y1, y2]) => segs.some((g) => g.net === net && g.x2 >= x1 && g.x1 <= x2 && g.y2 >= y1 && g.y1 <= y2);
  for (const p of circuito.portas.filter((q) => q.tipo !== 'BLOCO')) {
    assert.ok(d.portas.some((q) => q.tipo === p.tipo && [...p.entradas, p.saida].every((net) => toca(net, q.gira ? [q.x - q.h, q.x + q.h, q.y - 1, q.y + q.w + 12] : [q.x - 1, q.x + q.w + 18, q.y - q.h, q.y + q.h]))), `${p.id}: ligações não encontradas no desenho`);
  }
  for (const n of d.nos) assert.ok(toca(n.net, [n.x, n.x, n.y, n.y]), `nó de ${n.net} fora do fio`);
}
