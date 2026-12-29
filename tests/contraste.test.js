import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../estilos/tokens.css', import.meta.url), 'utf8');
const blocos = [...css.matchAll(/^:root(?:\[data-tema="(\w+)"\])?\s*\{([^}]*)\}/gm)];
const luz = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
const razao = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('são três temas', () => assert.equal(blocos.length, 3));
for (const [, tema = 'claro', corpo] of blocos) {
  test(`contraste WCAG AA no tema ${tema}`, () => {
    const c = Object.fromEntries([...corpo.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
    const texto = [['tinta', 'fundo'], ['tinta', 'painel'], ['tinta', 'painel2'], ['suave', 'fundo'], ['suave', 'painel'], ['ok', 'painel'],
      ['um', 'um-fundo'], ['zero', 'zero-fundo'], ['x', 'x-fundo']];
    for (const [a, b] of texto) assert.ok(razao(c[a], c[b]) >= 4.5, `${a}/${b}: ${razao(c[a], c[b]).toFixed(2)}`);
    for (const a of ['um', 'zero', 'x', 'peca']) assert.ok(razao(c[a], c.painel) >= 3, `${a}/painel`);
  });
}
