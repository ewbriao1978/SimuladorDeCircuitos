#!/usr/bin/env node
// Abre site/ no Chrome e confere interação, layout, temas, file:// e iframe.
// Uso: node tools/verificar-site.mjs [pasta-para-capturas]
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { abrirNavegador } from './navegador.mjs';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..', 'site');
const PASTA = process.argv[2];
if (PASTA) mkdirSync(PASTA, { recursive: true });

// Serve em subdiretório, como o GitHub Pages.
const PREFIXO = '/teaching-hub/docs/OC/lab/';
const servidor = createServer((q, r) => {
  const caminho = new URL(q.url, 'http://x').pathname;
  if (caminho === '/moldura.html') return r.end('<!DOCTYPE html><link rel="icon" href="data:,"><style>.palco{color:red}</style>');
  const arq = join(SITE, normalize(caminho.replace(PREFIXO, '/')).replace(/\/$/, '/index.html'));
  if (!caminho.startsWith(PREFIXO) || !existsSync(arq)) { r.statusCode = 404; return r.end(); }
  r.setHeader('Content-Type', { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' }[extname(arq)]);
  r.end(readFileSync(arq));
});
await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
const origem = `http://127.0.0.1:${servidor.address().port}`;
const base = origem + PREFIXO;

let falhas = 0;
const conferir = (ok, nome, extra = '') => { if (!ok) falhas++; console.log(`${ok ? '✓' : '✗'} ${nome}${ok ? '' : ` ${extra}`}`); };
const TELAS = { celular: { largura: 360, altura: 740, toque: true }, tablet: { largura: 768, altura: 1024, toque: true }, notebook: { largura: 1366, altura: 768 }, tv: { largura: 1920, altura: 1080 } };
const SAIDA = `document.querySelector('.terminal[data-net="S"] .valor').textContent`;
const LAB = 'combinacionais/index.html';
const nav = await abrirNavegador();
const salvar = async (p, nome, inteira) => { if (PASTA) writeFileSync(join(PASTA, `${nome}.png`), await p.capturar(inteira)); };

try {
  // As telas são conferidas ao mesmo tempo, cada uma em sua página.
  await Promise.all(Object.entries(TELAS).map(async ([nome, tela]) => {
    const p = await nav.novaPagina(tela);
    for (const [rotulo, url] of [['inicio', 'index.html'], ['porta', LAB], ['transistores', `${LAB}#/nand/transistores?A=1&B=1`]]) {
      await p.abrir(base + url);
      for (const escala of [1, 1.75]) {
        await p.avaliar(`document.documentElement.style.setProperty('--escala', ${escala})`);
        const sobra = await p.avaliar('document.documentElement.scrollWidth - ' + tela.largura);
        conferir(sobra <= 0, `${nome}/${rotulo} a ${escala * 100}%: sem rolagem horizontal`, `(sobram ${sobra}px)`);
      }
      await p.avaliar(`document.documentElement.style.setProperty('--escala', 1)`);
      const alvo = await p.avaliar(`Math.min(...[...document.querySelectorAll('[role=switch] .alvo')].map((r) => r.getBoundingClientRect().width))`);
      conferir(alvo >= 44, `${nome}/${rotulo}: entradas grandes o bastante`, `(${alvo.toFixed(0)}px)`);
      await salvar(p, `${nome}-${rotulo}`, nome === 'celular');
    }
    conferir(p.erros.length === 0, `${nome}: console sem erros`, p.erros.join(' | '));
    conferir(p.pedidos.every((u) => /^(data:|about:)/.test(u) || u.startsWith(origem)), `${nome}: nenhuma requisição externa`);
  }));

  // todos os componentes, em todas as telas
  await Promise.all(Object.entries(TELAS).map(async ([nome, tela]) => {
    const q = await nav.novaPagina(tela);
    await q.abrir(base + LAB);
    const visoes = await q.avaliar(`[...document.querySelectorAll('#menu-lista option')].map((o) => o.value)`);
    visoes.push('not/transistores', 'and/transistores', 'or/transistores', 'nor/transistores', 'xor/transistores', 'igualdade?bits=8', 'magnitude?bits=8', 'magnitude?bits=1');
    const ruins = [];
    let menor = Infinity, menorEm = '';
    for (const escala of [1, 1.75]) for (const v of visoes) {
      await q.avaliar(`document.documentElement.style.setProperty('--escala', ${escala})`);
      await q.avaliar(`new Promise((ok) => { addEventListener('hashchange', () => requestAnimationFrame(() => ok()), { once: true }); location.hash = '#/${v}'; })`);
      const r = await q.avaliar(`(() => {
        const caixa = document.getElementById('quadro').getBoundingClientRect(), svg = document.querySelector('.diagrama');
        const b = svg.getBBox({ stroke: true }), vb = svg.viewBox.baseVal, t = document.getElementById('tabela'), c = t.parentElement;
        const alvos = [...document.querySelectorAll('[role=switch] .alvo')].map((a) => { const r = a.getBoundingClientRect(); return Math.min(r.width, r.height); });
        return { sobra: document.documentElement.scrollWidth - ${tela.largura},
          cortados: (() => {
            const vis = [...document.querySelectorAll('button, select, a, h1, .titulo strong, .expressao span')].filter((e) => e.offsetWidth && !e.closest('.caixa-tabela') && e.textContent !== 'Ir para o conteúdo');
            const saem = vis.filter((e) => { const r = e.getBoundingClientRect(); return r.left < -1 || r.right > ${tela.largura} + 1; }).map((e) => e.textContent.slice(0, 20));
            const t = document.querySelector('.titulo strong'), faixa = document.createRange(); faixa.selectNodeContents(t);
            const a = faixa.getBoundingClientRect();
            const cobre = [...document.querySelectorAll('.topo button, .topo select')].some((e) => { const b = e.getBoundingClientRect(); return b.width && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1; });
            return [...saem, ...(cobre ? ['título coberto'] : [])];
          })(), tabela: t.scrollWidth - c.clientWidth,
          fora: Math.max(vb.x - b.x, vb.y - b.y, b.x + b.width - vb.x - vb.width, b.y + b.height - vb.y - vb.height),
          vaza: document.querySelector('.palco').scrollHeight - document.querySelector('.palco').clientHeight, alto: innerWidth > 1080 && ${escala} === 1 ? document.querySelector('.palco').getBoundingClientRect().bottom + scrollY - innerHeight : 0, alvo: Math.min(...alvos), h1: document.getElementById('nome').textContent };
      })()`);
      if (r.sobra > 0 || r.cortados.length || (escala === 1 && r.tabela > 1) || r.fora > 14 || r.alto > 0 || r.vaza > 1) ruins.push(`${v} a ${escala * 100}% ${JSON.stringify(r)}`);
      if (r.alvo < menor) { menor = r.alvo; menorEm = v; }
      if (escala === 1 || /xor.tr|bits=8|mux-8/.test(v)) { await new Promise((ok) => setTimeout(ok, 60)); await salvar(q, `todos-${nome}-${v.replace(/\W/g, '_')}${escala > 1 ? '-175' : ''}`); }
    }
    conferir(!ruins.length, `${nome}: ${visoes.length} visões cabem na tela`, `\n   ${ruins.join('\n   ')}`);
    conferir(menor >= 36, `${nome}: menor área de clique ${menor.toFixed(0)} px (${menorEm})`);
    conferir(!q.erros.length, `${nome}: componentes sem erros no console`, q.erros.join(' | '));
  }));

  const h = await nav.novaPagina(TELAS.notebook);
  await h.abrir(`${base}${LAB}#/somador-4?A0=1&B0=1`);
  await h.clicar('[data-bloco=bit1]');
  await new Promise((ok) => setTimeout(ok, 100));
  conferir((await h.avaliar('location.hash')) === '#/somador-completo?A=0&B=0&Cin=1', 'bloco do bit 1 abre o somador completo com o vem-um', await h.avaliar('location.hash'));
  await h.avaliar('history.back()');
  await new Promise((ok) => setTimeout(ok, 200));
  conferir((await h.avaliar(`document.getElementById('leitura').textContent`)).startsWith('1 + 1 = 2'), 'botão voltar do navegador recupera a conta');
  await h.abrir(`${base}${LAB}#/somador-8?A3=1&A2=1&A1=1&A0=1`);
  await h.clicar('[data-net=Cin][role=switch]');
  conferir((await h.avaliar(`document.querySelector('.etiqueta[data-net=C4] .valor').textContent + document.querySelector('.terminal[data-net=S4] .valor').textContent`)) === '11', 'Cin atravessa o primeiro somador e chega ao segundo por C4');
  await h.clicar('[data-bloco=alto]');
  await new Promise((ok) => setTimeout(ok, 100));
  conferir((await h.avaliar('location.hash')).endsWith('Cin=1') && (await h.avaliar('location.hash')).startsWith('#/somador-4?'), 'somador dos bits 7 a 4 abre com Cin = 1', await h.avaliar('location.hash'));
  await h.abrir(`${base}${LAB}#/mux-8?D5=1&S2=1&S0=1`);
  await h.clicar('[data-bloco=m1]');
  await new Promise((ok) => setTimeout(ok, 100));
  conferir((await h.avaliar('location.hash')) === '#/mux-4?D0=0&D1=1&D2=0&D3=0&S1=0&S0=1', 'bloco do MUX 8:1 abre o MUX 4:1 com D4 a D7', await h.avaliar('location.hash'));
  await h.abrir(`${base}${LAB}#/magnitude?bits=4&A3=1`);
  await h.avaliar(`document.querySelectorAll('.bloco')[1].focus()`);
  await h.tecla('Enter', 'Enter', 13);
  await new Promise((ok) => setTimeout(ok, 100));
  conferir((await h.avaliar('location.hash')) === '#/celula-magnitude?Gi=1&A=0&B=0&Li=0', 'Enter em um bloco do comparador leva a decisão anterior', await h.avaliar('location.hash'));
  await h.abrir(`${base}${LAB}#/magnitude?bits=4`);
  await h.avaliar(`document.querySelectorAll('#tabela button')[2].focus()`);
  await h.tecla('Enter', 'Enter', 13);
  conferir(await h.avaliar(`document.getElementById('tabela').contains(document.activeElement)`), 'tabela por casos mantém o foco do teclado');
  await h.clicar('#tamanhos [data-bits="8"]');
  await new Promise((ok) => setTimeout(ok, 100));
  conferir(await h.avaliar(`document.querySelectorAll('.bloco').length`) === 8, 'comparador muda para 8 bits');
  conferir(!h.erros.length, 'navegação entre componentes sem erros', h.erros.join(' | '));

  const p = await nav.novaPagina(TELAS.notebook);
  await p.abrir(`${base}${LAB}#/nand?A=0&B=0`);
  conferir(await p.avaliar(SAIDA) === '1', 'NAND(0,0) = 1');
  await p.clicar('[role=switch][data-net=A]');
  await p.clicar('[role=switch][data-net=B]');
  conferir(await p.avaliar(SAIDA) === '0', 'clique: NAND(1,1) = 0');
  await p.avaliar('document.querySelector("[role=switch][data-net=B]").focus()');
  await p.tecla(' ', 'Space', 32);
  conferir(await p.avaliar(SAIDA) === '1', 'espaço na entrada: NAND(1,0) = 1');
  await p.tecla('b', 'KeyB', 66);
  conferir(await p.avaliar(SAIDA) === '0', 'tecla B: NAND(1,1) = 0');
  conferir((await p.avaliar('location.hash')).endsWith('A=1&B=1'), 'endereço acompanha as entradas');
  await p.clicar('#tabela tbody tr:nth-child(2)');
  conferir(await p.avaliar(`document.querySelector('[role=switch][data-net=B]').getAttribute('aria-checked') + ${SAIDA}`) === 'true1', 'linha da tabela define as entradas');
  await p.clicar('#aba-transistores');
  conferir(await p.avaliar(`[...document.querySelectorAll('.mos.conduz')].map((m) => m.dataset.mos).join()`) === 'P1,N2', 'A=0, B=1: conduzem P1 e N2');

  await p.clicar('#desafio-botao');
  await p.clicar('[role=switch][data-net=A]');
  conferir((await p.avaliar(`document.getElementById('desafio-retorno').textContent`)).startsWith('Com A = 1'), 'desafio explica o erro');
  await p.clicar('[role=switch][data-net=B]');
  conferir((await p.avaliar(`document.getElementById('desafio-retorno').textContent`)).startsWith('Certo'), 'desafio reconhece o acerto');
  await salvar(p, 'notebook-desafio');
  await p.clicar('#desafio-botao'); await p.clicar('[role=switch][data-net=A]');
  await p.clicar('#desafio-botao'); await p.clicar('[role=switch][data-net=A]'); await p.clicar('[role=switch][data-net=B]');
  conferir(await p.avaliar(`document.querySelectorAll('.desafio .feito').length`) === 3, 'desafio completo até a terceira tarefa');

  await p.clicar('#fonte-mais');
  await p.avaliar(`(() => { const t = document.getElementById('tema'); t.value = 'escuro'; t.onchange(); })()`);
  await p.abrir(`${base}${LAB}#/nand/transistores?A=1&B=0`);
  conferir(await p.avaliar(`document.documentElement.dataset.tema + document.getElementById('fonte-padrao').textContent`) === 'escuro115%', 'tema e fonte persistem');
  await p.clicar('#fonte-padrao');
  await salvar(p, 'notebook-escuro');
  await p.avaliar(`(() => { const t = document.getElementById('tema'); t.value = 'contraste'; t.onchange(); })()`);
  await salvar(p, 'notebook-contraste');

  const tv = await nav.novaPagina(TELAS.tv);
  await tv.abrir(`${base}${LAB}#/nand/transistores?A=1&B=1`);
  await tv.tecla('p', 'KeyP', 80);
  await new Promise((ok) => setTimeout(ok, 700));
  conferir(await tv.avaliar(`document.documentElement.hasAttribute('data-apresentar') && document.documentElement.scrollHeight <= innerHeight`), 'apresentação cabe na TV sem rolar');
  conferir(await tv.avaliar(`(() => { const t = document.getElementById('tabela'); return t.scrollWidth <= t.parentElement.clientWidth - 2 * parseFloat(getComputedStyle(t.parentElement).paddingLeft) + 1; })()`), 'tabela cabe no painel na TV');
  await salvar(tv, 'tv-apresentacao');
  await tv.clicar('#sair-apresentacao');
  conferir(!(await tv.avaliar(`document.documentElement.hasAttribute('data-apresentar')`)), 'botão sai da apresentação');

  const cel = await nav.novaPagina(TELAS.celular);
  await cel.abrir(`${base}${LAB}#/nand?A=1&B=0`);
  await cel.tocar('[role=switch][data-net=B]');
  conferir(await cel.avaliar(SAIDA) === '0', 'toque: NAND(1,1) = 0');

  await p.abrir(`${origem}/moldura.html`);
  const quadro = await p.avaliar(`new Promise((ok) => { const f = document.createElement('iframe'); f.src = '${base}${LAB}?embed=1#/nand'; f.onload = () => { const d = f.contentDocument; ok([getComputedStyle(d.querySelector('.topo')).display, d.querySelector('.terminal[data-net="S"] .valor').textContent].join()); }; document.body.append(f); })`);
  conferir(quadro === 'none,1', 'iframe com ?embed=1', quadro);

  const f = await nav.novaPagina(TELAS.notebook);
  await f.abrir(`${pathToFileURL(join(SITE, 'index.html'))}`);
  await f.clicar('#abrir-combinacionais');
  await new Promise((ok) => setTimeout(ok, 500));
  conferir(await f.avaliar(SAIDA) === '1' && f.erros.length === 0, 'funciona por file://, do início ao laboratório', f.erros.join());
  conferir(p.erros.length + tv.erros.length + cel.erros.length === 0, 'interações sem erros no console', [...p.erros, ...tv.erros, ...cel.erros].join(' | '));
} finally {
  await nav.fechar();
  servidor.close();
}
console.log(falhas ? `\n✗ ${falhas} problema(s)` : '\n✓ Nenhum problema encontrado');
process.exit(falhas ? 1 : 0);
