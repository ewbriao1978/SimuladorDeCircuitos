// Diagrama temporal em SVG. Cada coluna é um acontecimento (uma borda do clock
// ou uma mudança de entrada), e não um intervalo de tempo fixo.
const texto = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** Valor de um sinal na amostra: 0, 1, X ou, para um grupo de fios, o número. */
export function lerSinal(s, v) {
  if (!s.fios) return v[s.net];
  const bits = s.fios.map((f) => v[f]).join('');
  return bits.includes('X') ? 'X' : s.binario ? bits : parseInt(bits, 2);
}

/**
 * sinais: { net, nome? } ou { fios, nome, binario? }.
 * largura e rem em px; borda: 'subida' | 'descida' marca as capturas;
 * nivel: sombreia as colunas em que CK = 1 (latch aberto).
 */
export function svgTempo(sinais, amostras, { largura, rem, borda, nivel }) {
  const nomes = sinais.map((s) => s.nome ?? s.net);
  const x0 = Math.ceil((Math.max(...nomes.map((n) => n.length)) * 0.56 + 1) * rem), col = (sinais.some((s) => s.binario) ? 2.4 : 1.9) * rem, alt = 1.6 * rem, topo = 1.05 * rem, amp = 1.0 * rem;
  const cabem = Math.max(2, Math.floor((largura - x0 - 4) / col)), vistas = amostras.slice(-cabem), n = vistas.length;
  const altura = topo + sinais.length * alt + 0.2 * rem, x = (i) => (x0 + i * col).toFixed(1);
  const partes = [];
  if (nivel) vistas.forEach((a, i) => { if (a.v.CK === 1) partes.push(`<rect class="aberto" x="${x(i)}" y="0" width="${(col + 0.5).toFixed(1)}" height="${altura}"/>`); });
  if (borda) vistas.forEach((a, i) => { if (a.borda === borda) partes.push(`<path class="captura" d="M${x(i)} ${topo * 0.9}V${altura}"/><text class="seta" x="${x(i)}" y="${topo * 0.8}">${borda === 'subida' ? '↑' : '↓'}</text>`); });
  sinais.forEach((s, k) => {
    const cima = topo + k * alt + 0.3 * rem, baixo = cima + amp, meio = (cima + baixo) / 2;
    const y = (v) => (v === 1 ? cima : v === 0 ? baixo : meio);
    partes.push(`<text class="nome" x="${x0 - 0.5 * rem}" y="${(meio + 0.3 * rem).toFixed(1)}">${texto(nomes[k])}</text>`);
    // junta colunas vizinhas de mesmo valor em um só trecho
    const trechos = [];
    vistas.forEach((a, i) => { const v = lerSinal(s, a.v), u = trechos.at(-1); if (u && u.v === v) u.ate = i + 1; else trechos.push({ v, de: i, ate: i + 1 }); });
    trechos.forEach((t, i) => {
      const a = x(t.de), b = x(t.ate);
      if (s.fios) {
        const rotulo = String(t.v), cabe = rotulo.length * 0.5 * rem < (t.ate - t.de) * col - 0.4 * rem, d = 0.2 * rem, xa = Number(a), xb = Number(b);
        partes.push(`<path class="palavra" ${t.v === 'X' ? 'data-v="X"' : ''} d="M${a} ${meio}L${xa + d} ${cima}H${xb - d}L${b} ${meio}L${xb - d} ${baixo}H${xa + d}Z"/>${cabe ? `<text class="numero" x="${((xa + xb) / 2).toFixed(1)}" y="${(meio + 0.28 * rem).toFixed(1)}">${rotulo}</text>` : ''}`);
        return;
      }
      if (i) partes.push(`<path class="salto" d="M${a} ${y(trechos[i - 1].v)}V${y(t.v)}"/>`);
      if (t.v === 'X') partes.push(`<rect class="indefinido" x="${a}" y="${cima}" width="${(b - a).toFixed(1)}" height="${amp}"/><text class="numero" x="${((Number(a) + Number(b)) / 2).toFixed(1)}" y="${(meio + 0.28 * rem).toFixed(1)}">X</text>`);
      else partes.push(`<path class="onda" data-v="${t.v}" d="M${a} ${y(t.v)}H${b}"/>`);
    });
  });
  const agora = sinais.map((s, k) => `${nomes[k]} ${lerSinal(s, vistas[n - 1].v)}`).join(', ');
  return `<svg class="tempo" style="font-size:${rem.toFixed(1)}px" viewBox="0 0 ${largura} ${altura.toFixed(1)}" width="${largura}" height="${altura.toFixed(1)}" role="img" aria-label="Diagrama temporal. Valores atuais: ${texto(agora)}">${partes.join('')}</svg>`;
}
