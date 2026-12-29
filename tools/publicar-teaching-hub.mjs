#!/usr/bin/env node
// Copia site/ para <teaching-hub>/docs/OC/laboratorio-arquitetura-digital/ e
// acrescenta, só na cópia, o botão que volta à disciplina. Não faz commit.
// Uso: node tools/build.mjs && node tools/publicar-teaching-hub.mjs <caminho-do-teaching-hub>
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), HUB = process.argv[2];
if (!HUB || !existsSync(join(HUB, 'data/disciplines.js'))) { console.error('Informe o caminho do teaching-hub (a pasta que contém data/disciplines.js).'); process.exit(2); }
const VOLTAR = '<a class="botao" href="../../../disciplina.html?d=orgcomp" title="Voltar à disciplina de Organização de Computadores">←<span class="so-largo"> Disciplina</span></a>';
const html = readFileSync(join(RAIZ, 'site/index.html'), 'utf8');
if (!html.includes('<!--voltar-->')) throw new Error('site/index.html mudou: não achei onde pôr o botão de voltar');

const destino = join(HUB, 'docs/OC/laboratorio-arquitetura-digital');
rmSync(destino, { recursive: true, force: true }); // a pasta é toda gerada por este script
cpSync(join(RAIZ, 'site'), destino, { recursive: true });
cpSync(join(RAIZ, 'LICENSE'), join(destino, 'LICENSE'));
writeFileSync(join(destino, 'index.html'), html.replace('<!--voltar-->', VOLTAR));
console.log(`Laboratório copiado para ${destino}`);
