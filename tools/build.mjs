#!/usr/bin/env node
// Gera site/: para cada página, um HTML, um app.css e um app.js independentes.
// O app.js é um script clássico, então o site abre até por file://.
// Empacotador simples (adaptado do Wakatta8bits): segue os imports a partir da
// entrada e põe cada módulo em uma função própria, sem colisão de nomes.
// Limites: só `import { a, b } from './x.js';` e `export const|function|class`.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const ler = (p) => readFileSync(join(RAIZ, p), 'utf8');

const PAGINAS = [
  { destino: '', entrada: 'src/inicio/main.js', css: ['tokens', 'base', 'inicio'], titulo: 'Laboratório de Arquitetura Digital',
    nome: 'Laboratório de Arquitetura Digital', subtitulo: 'Organização de Computadores', voltar: '<!--voltar-->', apresentar: '',
    descricao: 'Simuladores interativos de circuitos combinacionais, circuitos sequenciais e memória digital.' },
  { destino: 'combinacionais', entrada: 'src/combinacionais/main.js', css: ['tokens', 'base', 'laboratorio'], titulo: 'Circuitos Combinacionais — Laboratório de Arquitetura Digital',
    nome: 'Circuitos Combinacionais', subtitulo: 'Laboratório de Arquitetura Digital',
    voltar: '<a class="botao" href="../index.html" aria-label="Voltar ao início do laboratório">←<span class="so-largo"> Início</span></a>',
    apresentar: '<button id="apresentar" class="primario" title="Tecla P">Apresentar</button>',
    descricao: 'Portas lógicas por fora e por dentro: entradas interativas, tabela-verdade e transistores CMOS.' },
  { destino: 'sequenciais', entrada: 'src/sequenciais/main.js', css: ['tokens', 'base', 'laboratorio', 'sequencial'], titulo: 'Circuitos Sequenciais — Laboratório de Arquitetura Digital',
    nome: 'Circuitos Sequenciais', subtitulo: 'Laboratório de Arquitetura Digital',
    voltar: '<a class="botao" href="../index.html" aria-label="Voltar ao início do laboratório">←<span class="so-largo"> Início</span></a>',
    apresentar: '<button id="apresentar" class="primario" title="Tecla P">Apresentar</button>',
    descricao: 'Latches, flip-flops, registradores e contadores com clock interativo, visão interna e diagrama temporal.' },
  { destino: 'aprender', entrada: 'src/aprender/main.js', css: ['tokens', 'base', 'laboratorio', 'aprender'], titulo: 'Aprenda experimentando — Laboratório de Arquitetura Digital',
    nome: 'Aprenda experimentando', subtitulo: 'Laboratório de Arquitetura Digital',
    voltar: '<a class="botao" href="../index.html" aria-label="Voltar ao início do laboratório">←<span class="so-largo"> Início</span></a>',
    apresentar: '', descricao: 'Treze missões curtas, da porta AND à memória, com correção na hora e explicação dos erros.' },
  { destino: 'memoria', entrada: 'src/memoria/main.js', css: ['tokens', 'base', 'laboratorio', 'sequencial', 'memoria'], titulo: 'Memória Digital — Laboratório de Arquitetura Digital',
    nome: 'Memória Digital', subtitulo: 'Laboratório de Arquitetura Digital',
    voltar: '<a class="botao" href="../index.html" aria-label="Voltar ao início do laboratório">←<span class="so-largo"> Início</span></a>',
    apresentar: '<button id="apresentar" class="primario" title="Tecla P">Apresentar</button>',
    descricao: 'Leitura e escrita passo a passo, decodificador, matriz de células e a diferença entre SRAM e DRAM.' },
];

function empacotar(entrada) {
  const ordem = [], vistos = new Map(), exportados = new Map();
  const visitar = (abs) => {
    if (vistos.has(abs)) return vistos.get(abs);
    const nome = relative(RAIZ, abs);
    vistos.set(abs, nome);
    const exporta = [];
    const corpo = readFileSync(abs, 'utf8')
      .replace(/^import\s*\{([^}]*)\}\s*from\s*'([^']+)';/gm, (_, nomes, de) => {
        const origem = visitar(resolve(dirname(abs), de));
        for (const n of nomes.split(',').map((x) => x.trim().split(/\s/)[0]).filter(Boolean)) if (!exportados.get(origem).includes(n)) throw new Error(`${nome}: ${origem} não exporta ${n}`);
        return `const {${nomes.replace(/\sas\s/g, ': ')}} = modulos['${origem}'];`;
      })
      .replace(/^export\s+(const|function|class)\s+([\w$]+)/gm, (_, tipo, n) => { exporta.push(n); return `${tipo} ${n}`; });
    if (/^(import|export)\s/m.test(corpo)) throw new Error(`${nome}: forma de import/export não suportada`);
    exportados.set(nome, exporta);
    ordem.push(`// ===== ${nome} =====\nmodulos['${nome}'] = (() => {\n${corpo.trim()}\nreturn { ${exporta.join(', ')} };\n})();\n`);
    return nome;
  };
  visitar(join(RAIZ, entrada));
  return `const modulos = {};\n\n${ordem.join('\n')}`;
}

rmSync(join(RAIZ, 'site'), { recursive: true, force: true });
for (const p of PAGINAS) {
  const pasta = join(RAIZ, 'site', p.destino);
  mkdirSync(pasta, { recursive: true });
  const dados = { ...p, conteudo: ler(`paginas/${p.destino || 'inicio'}.html`) };
  const html = ler('paginas/modelo.html').replace(/\{\{(\w+)\}\}/g, (_, k) => {
    if (dados[k] === undefined) throw new Error(`Campo {{${k}}} sem valor`);
    return dados[k];
  });
  const js = empacotar(p.entrada);
  writeFileSync(join(pasta, 'index.html'), html);
  writeFileSync(join(pasta, 'app.css'), p.css.map((c) => ler(`estilos/${c}.css`)).join('\n'));
  writeFileSync(join(pasta, 'app.js'), `/* Laboratório de Arquitetura Digital — ARQUIVO GERADO por tools/build.mjs; edite src/. */\n(function () {\n'use strict';\n${js}\n})();\n`);
  console.log(`site/${p.destino ? p.destino + '/' : ''} (${(js.length / 1024).toFixed(0)} KB de JS)`);
}
