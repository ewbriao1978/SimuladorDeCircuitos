// Os links do guia do professor precisam abrir componentes e entradas que existem.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { MISSOES, urlMissao } from '../src/aprender/trilha.js';
import { fichaDe } from '../src/componentes/catalogo.js';
import { topico, C_CELULA } from '../src/componentes/catalogo-memoria.js';
import { EXEMPLOS } from '../src/componentes/exemplos-memoria.js';
import { fichaSeq } from '../src/componentes/catalogo-sequencial.js';

const ler = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('Guia do professor: links apontam para circuitos existentes', () => {
  const links = [...ler('docs/guia-do-professor.md').matchAll(/`(\w+)\/index\.html(?:\?[^#`]*)?#\/([\w-]+)(?:\/(transistores|dentro))?(?:\?([^`]*))?`/g)];
  assert.ok(links.length >= 20);
  for (const [link, pagina, id, visao, busca] of links) {
    const params = new URLSearchParams(busca ?? ''), seq = pagina === 'sequenciais';
    if (pagina === 'memoria') {
      assert.ok(topico(id), link);
      if (params.has('ex')) assert.ok(EXEMPLOS.some((e) => e.id === params.get('ex')), link);
      for (const k of params.keys()) assert.ok((topico(id).cena === 'celula' ? [...C_CELULA.entradas, 'Q'] : ['n', 'bits', 'e', 'd', 'ex', 'base', 'op']).includes(k), `${link}: ${k}`);
      continue;
    }
    const ficha = seq ? fichaSeq(id, (p) => params.get(p)) : fichaDe(id, Number(params.get('bits')));
    assert.ok(ficha, link);
    if (visao) assert.ok(seq ? visao === 'dentro' && !ficha.umaVisao : ficha.cmos, link);
    for (const k of params.keys()) assert.ok(ficha.circuito.entradas.includes(k) || (seq ? k === 'Q' || k === ficha.opcoes?.param : k === 'bits' && ficha.larguras), `${link}: ${k}`);
  }
});

test('Documentação: arquivos e imagens citados existem', () => {
  for (const [arquivo, pasta] of [['README.md', ''], ['docs/guia-do-professor.md', 'docs/'], ['docs/guia-do-estudante.md', 'docs/'], ['docs/documentacao-tecnica.md', 'docs/']])
    for (const [, alvo] of ler(arquivo).matchAll(/\]\((?!https?:)([^)#]+)/g)) assert.ok(existsSync(new URL(`../${pasta}${alvo}`, import.meta.url)), `${arquivo}: ${alvo}`);
});

test('Guia do professor: links de missão batem com a trilha', () => {
  const links = [...ler('docs/guia-do-professor.md').matchAll(/`(\w+\/index\.html\?missao=([\w-]+)#[^`]*)`/g)];
  assert.equal(links.length, 4);
  for (const [, link, id] of links) assert.equal(`../${link}`, urlMissao(MISSOES.find((m) => m.id === id)));
});
