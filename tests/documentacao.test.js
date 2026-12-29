// Os links do guia do professor precisam abrir componentes e entradas que existem.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fichaDe } from '../src/componentes/catalogo.js';

const ler = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('Guia do professor: links apontam para circuitos existentes', () => {
  const links = [...ler('docs/guia-do-professor.md').matchAll(/#\/([\w-]+)(\/transistores)?(?:\?([^`]*))?`/g)];
  assert.ok(links.length >= 10);
  for (const [link, id, cmos, busca] of links) {
    const params = new URLSearchParams(busca ?? ''), ficha = fichaDe(id, Number(params.get('bits')));
    assert.ok(ficha, link);
    if (cmos) assert.ok(ficha.cmos, link);
    for (const k of params.keys()) assert.ok(k === 'bits' ? ficha.larguras : ficha.circuito.entradas.includes(k), `${link}: ${k}`);
  }
});

test('Documentação: arquivos e imagens citados existem', () => {
  for (const [arquivo, pasta] of [['README.md', ''], ['docs/guia-do-professor.md', 'docs/'], ['docs/guia-do-estudante.md', 'docs/'], ['docs/documentacao-tecnica.md', 'docs/']])
    for (const [, alvo] of ler(arquivo).matchAll(/\]\((?!https?:)([^)#]+)/g)) assert.ok(existsSync(new URL(`../${pasta}${alvo}`, import.meta.url)), `${arquivo}: ${alvo}`);
});
