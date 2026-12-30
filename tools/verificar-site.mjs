#!/usr/bin/env node
// Abre site/ no Chrome e confere interação, layout, temas, file:// e iframe.
// Uso: node tools/verificar-site.mjs combinacionais|sequenciais|memoria|aprender [pasta-para-capturas]
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { abrirNavegador } from './navegador.mjs';
import { MISSOES } from '../src/aprender/trilha.js';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..', 'site');
const PAGINA = process.argv[2], PASTA = process.argv[3];
if (!['combinacionais', 'sequenciais', 'memoria', 'aprender'].includes(PAGINA)) { console.error('Informe a página: combinacionais, sequenciais, memoria ou aprender'); process.exit(2); }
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
const LAB = `${PAGINA}/index.html`, SEQ = PAGINA === 'sequenciais', MEM = PAGINA === 'memoria';
const nav = await abrirNavegador();
const salvar = async (p, nome, inteira) => { if (PASTA) writeFileSync(join(PASTA, `${nome}.png`), await p.capturar(inteira)); };

async function interacoesSequenciais() {
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const p = await nav.novaPagina(TELAS.notebook);
  const valor = (net) => p.avaliar(`document.querySelector('.terminal[data-net="${net}"] .valor').textContent`);
  const texto = (id) => p.avaliar(`document.getElementById('${id}').textContent`);
  const ir = async (h) => p.abrir(`${base}${LAB}#/${h}`);

  await ir('latch-sr-nor');
  conferir(await p.avaliar(`document.getElementById('soltar').disabled`), 'soltar juntas: só com S = R = 1');
  await p.clicar('[role=switch][data-net=S]'); await p.clicar('[role=switch][data-net=S]');
  conferir(await valor('Q') === '1', 'latch: Q fica em 1 depois de soltar S');
  await p.clicar('#realimentacao');
  conferir((await texto('leitura')).includes('Um valor sustenta o outro'), 'realimentação explicada');
  await p.tecla('s', 'KeyS', 83); await p.tecla('r', 'KeyR', 82); await p.clicar('#soltar');
  conferir(await valor('Q') + await valor('nQ') === 'XX', 'soltar S e R juntas dá X');
  await p.clicar('#tabela tbody tr:nth-child(3)');
  conferir(await valor('Q') === '1', 'linha da tabela tira o latch do X');

  await ir('ff-d?D=1&CK=0&Q=0');
  conferir(await valor('Q') === '0', 'FF D: D = 1 não passa sem borda');
  await p.clicar('#borda');
  conferir(await valor('Q') === '1', 'FF D captura na subida');
  await p.clicar('[role=switch][data-net=D]');
  conferir(await valor('Q') === '1', 'FF D ignora D com CK = 1');
  await p.tecla('c', 'KeyC', 67);
  conferir(await valor('Q') === '1' && await texto('pulsos') === '1', 'descida não altera o FF D');
  await p.clicar('#aba-dentro'); await p.clicar('[data-bloco=escravo]'); await espera(120);
  conferir((await p.avaliar('location.hash')) === '#/latch-d?D=0&CK=0&Q=1', 'escravo abre como latch D com o bit guardado', await p.avaliar('location.hash'));
  conferir(await valor('Q') === '1', 'latch aberto pelo bloco mantém Q = 1');
  await p.avaliar('history.back()'); await espera(200);
  conferir(await p.avaliar(`document.getElementById('nome').textContent`) === 'Flip-flop D' && await valor('Q') === '1', 'voltar recupera o flip-flop e o estado');

  await ir('ff-jk?J=1&K=1&CK=0&Q=0');
  await p.clicar('#borda'); const q1 = await valor('Q'); await p.clicar('#borda');
  conferir(q1 + await valor('Q') === '01', 'JK inverte só na descida');

  await ir('ff-jk/dentro?J=0&K=0&CK=1&Q=0');
  await p.clicar('[role=switch][data-net=J]'); await p.clicar('[role=switch][data-net=J]');
  await p.clicar('[data-bloco=mestre]'); await espera(120); await p.avaliar('history.back()'); await espera(200);
  const qm = await p.avaliar(`document.querySelector('.etiqueta[data-net=Qm] .valor').textContent`);
  await p.clicar('#borda');
  conferir(qm + await valor('Q') === '11', 'pulso capturado pelo mestre sobrevive a abrir o bloco e voltar');

  await ir('ff-d?D=1&CK=0&Q=0'); await p.clicar('#pulso');
  conferir((await p.avaliar(`document.querySelector('#excitacao .atual')?.textContent`)) === '011' && (await texto('leitura')).includes('passou de 0 para 1'), 'um pulso no FF D mostra 0 → 1');
  await ir('contador-crescente'); await p.clicar('#pulso');
  conferir(await texto('estado-antes') + await texto('estado-agora') === '00000001', 'um pulso no contador mostra 0000 → 0001');

  for (const [tema, h] of [['claro', 'nivel-borda?D=0&CK=0'], ['escuro', 'nivel-borda?D=0&CK=0'], ['contraste', 'nivel-borda?D=0&CK=0'], ['escuro', 'latch-sr-nor?S=1&R=1'], ['contraste', 'latch-sr-nor?S=1&R=1']]) {
    await ir(h); await p.avaliar(`document.documentElement.dataset.tema = '${tema}'`);
    if (h[0] === 'l') await p.clicar('#soltar'); else for (const t of ['c', 'd', 'c', 'd', 'c']) await p.tecla(t, `Key${t.toUpperCase()}`, t.toUpperCase().charCodeAt(0));
    await espera(700); await salvar(p, `tema-${tema}-${h.slice(0, 5)}`);
  }

  await ir('contador-crescente');
  await p.clicar('#pulso'); await p.clicar('#pulso');
  conferir(await valor('Q1') + await valor('Q0') === '10', 'contador: dois pulsos = 2');
  await p.avaliar(`(() => { const f = document.getElementById('frequencia'); f.value = '4'; f.onchange(); })()`);
  await p.clicar('#iniciar'); await espera(1200);
  const antes = Number(await texto('pulsos'));
  conferir(antes >= 5 && antes <= 8, 'clock a 4 Hz conta sozinho', `(${antes} pulsos)`);
  await p.clicar('#iniciar'); const parado = await texto('pulsos'); await espera(500);
  conferir(await texto('pulsos') === parado, 'pausar para o clock');
  conferir((await p.avaliar('location.hash')).includes('Q='), 'endereço guarda a contagem');
  await p.clicar('#reiniciar');
  conferir(await p.avaliar(`document.getElementById('estado-agora').textContent`) === '0000', 'reiniciar volta a 0');
  await p.clicar('#tabela tbody tr:nth-child(16)'); await p.clicar('#borda');
  conferir(await p.avaliar(`document.getElementById('estado-agora').textContent`) === '0000', 'depois de 15 vem 0');

  await ir('contador-modulo?mod=6&CK=0&Q=5');
  await p.clicar('#borda');
  conferir(await p.avaliar(`document.getElementById('estado-agora').textContent`) === '0000', 'módulo 6: depois de 5 vem 0');
  await p.avaliar(`(() => { const o = document.getElementById('opcao'); o.value = '3'; o.onchange({ target: o }); })()`); await espera(120);
  conferir((await p.avaliar('location.hash')).startsWith('#/contador-modulo?mod=3'), 'módulo muda pela lista');

  await ir('registrador?D1=1&Carga=1&CK=0&CL=1&Q=6');
  await p.clicar('[data-bloco=mux1]'); await espera(500);
  conferir((await p.avaliar('location.href')).endsWith('combinacionais/index.html#/mux-2?D0=1&D1=1&S=1'), 'MUX do registrador abre no outro laboratório', await p.avaliar('location.href'));

  await ir('ff-d'); await p.clicar('#desafio-botao');
  await p.clicar('#borda');
  conferir((await texto('desafio-retorno')).startsWith('Ainda falta'), 'desafio orienta');
  await p.clicar('#borda'); await p.clicar('[role=switch][data-net=D]'); await p.clicar('#borda');
  conferir((await texto('desafio-retorno')).startsWith('Certo'), 'desafio reconhece o acerto');

  const tv = await nav.novaPagina(TELAS.tv);
  for (const h of ['ff-jk/dentro', 'contador-modulo', 'registrador?bits=8']) {
    await tv.abrir(`${base}${LAB}#/${h}`); await tv.tecla('p', 'KeyP', 80); await espera(600);
    conferir(await tv.avaliar(`document.documentElement.hasAttribute('data-apresentar') && document.querySelector('.palco').getBoundingClientRect().bottom <= innerHeight + 1`), `apresentação de ${h}: circuito e diagrama cabem na TV`);
    await salvar(tv, `tv-seq-${h.replace(/\W/g, '_')}`);
  }
  const cel = await nav.novaPagina(TELAS.celular);
  await cel.abrir(`${base}${LAB}#/ff-d?D=1&CK=0`); await cel.tocar('[role=switch][data-net=CK]');
  conferir(await cel.avaliar(`document.querySelector('.terminal[data-net="Q"] .valor').textContent`) === '1', 'toque no CK gera a borda');
  const f = await nav.novaPagina(TELAS.notebook);
  await f.abrir(`${pathToFileURL(join(SITE, 'index.html'))}`); await f.clicar('#abrir-sequenciais'); await espera(500);
  conferir(await f.avaliar(`!!document.querySelector('.bloco, .terminal')`) && !f.erros.length, 'funciona por file://, do início ao laboratório', f.erros.join());
  conferir(p.erros.length + tv.erros.length + cel.erros.length === 0, 'interações sem erros no console', [...p.erros, ...tv.erros, ...cel.erros].join(' | '));
}
/** Percorre a trilha inteira como um aluno: erra uma vez, acerta e segue pelo botão. */
async function trilha() {
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  await Promise.all(Object.entries(TELAS).map(async ([nome, tela]) => { // layout da lista e das atividades
    const p = await nav.novaPagina(tela);
    for (const h of ['', '#/montar-xor', '#/bits-de-endereco']) for (const escala of [1, 1.75]) {
      await p.abrir(`${base}${LAB}${h}`); await p.avaliar(`document.documentElement.style.setProperty('--escala', ${escala})`); await espera(150);
      const r = await p.avaliar(`({ sobra: document.documentElement.scrollWidth - ${tela.largura}, menor: Math.min(...[...document.querySelectorAll('main :is(a, button, select)')].filter((e) => e.offsetWidth).map((e) => e.offsetHeight)), cortes: [...document.querySelectorAll('main :is(a, button, h1, h2, td, th)')].filter((e) => e.offsetWidth && e.scrollWidth > e.clientWidth + 1 && !e.querySelector('.oculto')).map((e) => e.textContent.slice(0, 25)) })`);
      conferir(r.sobra <= 0 && !r.cortes.length && r.menor >= (tela.toque ? 40 : 36), `${nome}: trilha${h} a ${escala * 100}%`, JSON.stringify(r));
      if (escala === 1) await salvar(p, `trilha-${nome}${h.replace(/\W/g, '_')}`, true);
    }
    conferir(!p.erros.length && p.pedidos.every((u) => /^(data:|about:)/.test(u) || u.startsWith(origem)), `${nome}: trilha sem erros nem requisições externas`, p.erros.join());
  }));

  const p = await nav.novaPagina(TELAS.notebook), chave = (n) => p.clicar(`[role=switch][data-net=${n}]`);
  const texto = (s) => p.avaliar(`document.querySelector('${s}').textContent`);
  const por = async (alvo) => { for (const [n, v] of Object.entries(alvo)) if (await p.avaliar(`document.querySelector('[role=switch][data-net=${n}]').getAttribute('aria-checked')`) !== String(!!v)) await chave(n); };
  const digitar = (id, v) => p.avaliar(`(() => { const e = document.getElementById('${id}'); e.value = '${v}'; e.oninput(); })()`);
  const operar = async () => { for (let i = 0; i < 5; i++) await p.clicar('#passo-avancar'); };
  const porta = (i, v) => p.avaliar(`(() => { const s = document.querySelector('[data-porta="${i}"]'); s.value = '${v}'; s.onchange(); })()`);
  const FAZER = { // [tentativa errada, trecho da explicação, solução]
    and: [() => por({ A: 1 }), 'nenhuma entrada está em 0', () => por({ B: 1 })],
    nand: [() => por({ A: 0 }), '', () => por({ B: 0 })],
    'montar-xor': [() => porta(0, 'OR'), 'a XOR dá', () => porta(1, 'NAND')],
    somador: [() => por({ A: 1 }), '1 + 0 + 0 = 1', () => por({ B: 1, Cin: 1 })],
    overflow: [() => por({ A3: 1, B3: 1 }), 'também vai-um', () => por({ A3: 0, A2: 1, A1: 1, A0: 1, B3: 0, B2: 0, B1: 0, B0: 1 })],
    decodificador: [() => por({ A1: 1 }), 'liga Y3', () => por({ A0: 0 })],
    latch: [() => chave('S'), 'Volte S a 0', () => chave('S')],
    'flip-flop': [async () => { await chave('CK'); await chave('D'); }, 'só olha D na subida', async () => { await chave('CK'); await chave('CK'); }],
    'nivel-borda': [async () => { await chave('D'); await chave('CK'); }, 'também capturou', async () => { await p.clicar('#reiniciar'); await chave('CK'); await chave('D'); }],
    contador: [() => chave('CK'), 'está em 14', async () => { for (let i = 0; i < 4; i++) await chave('CK'); }],
    'escrever-ler': [async () => { await digitar('endereco', 5); await digitar('dado', 9); await operar(); }, 'já guarda 9', async () => { await p.clicar('[data-op=READ]'); await operar(); }],
    'bits-de-endereco': [() => p.clicar('[data-n="5"]'), '32 das 64', async () => { await p.clicar('[data-n="6"]'); await p.clicar('#outra'); await p.clicar('[data-n="7"]'); }],
    refresh: [async () => { await p.clicar('[data-par=gravar1]'); await p.clicar('[data-par=passar]'); }, 'resiste há 16 ms', async () => { await p.clicar('#refresh-auto'); for (let i = 0; i < 9; i++) await p.clicar('[data-par=passar]'); }],
  };
  await p.abrir(`${base}index.html`); await p.clicar('#abrir-trilha'); await espera(300); await p.clicar('#continuar'); await espera(400);
  for (const [i, m] of MISSOES.entries()) {
    const aqui = m.pagina === 'aprender', numero = aqui ? '#numero' : '#tarefa-numero', ret = aqui ? '#retorno' : '#tarefa-retorno', seguir = aqui ? '#seguir' : '#tarefa-seguir';
    conferir(await texto(numero) === `Missão ${i + 1} de ${MISSOES.length}`, `missão ${i + 1} (${m.id}) abre preparada`, await p.avaliar('location.href'));
    const [errar, trecho, acertar] = FAZER[m.id];
    await errar(); const r = await texto(ret);
    conferir(r.includes(trecho) && !r.startsWith('Certo') && await p.avaliar(`document.querySelector('${seguir}').hidden`), `missão ${m.id}: explica o erro`, r);
    await salvar(p, `missao-${m.id}`);
    await acertar(); conferir((await texto(ret)).startsWith('Certo'), `missão ${m.id}: reconhece o acerto`, await texto(ret));
    conferir(await p.avaliar(`document.querySelector('${seguir}').getBoundingClientRect().height > 0`), `missão ${m.id}: mostra o botão para seguir`);
    if (m.id === 'nand') { await p.avaliar(`location.hash = '#/xor'`); await espera(150); conferir(await texto('#tarefa-seguir') === 'Voltar à missão', 'sair do componente oferece a volta'); await p.clicar('#tarefa-seguir'); await espera(200); await por({ A: 0, B: 0 }); }
    await p.clicar(seguir); await espera(400);
  }
  conferir((await texto('#progresso-texto')).startsWith('13 de 13') && !(await p.avaliar(`document.getElementById('completa').hidden`)), 'trilha completa registrada', await texto('#progresso-texto'));
  await salvar(p, 'trilha-completa', true);
  conferir((await p.avaliar(`document.getElementById('continuar').href`)).endsWith('/neander-ifrs.html'), 'fim da trilha leva ao Neander');
  await p.clicar('#zerar'); await p.clicar('#zerar'); conferir(await texto('#progresso-texto') === '13 missões curtas', 'recomeçar pede confirmação e zera');
  await p.abrir(`${base}combinacionais/index.html#/and`); await p.clicar('#desafio-botao');
  conferir((await texto('#tarefa-numero')).startsWith('Tarefa 1'), 'fora da trilha, o desafio comum continua igual');
  const c = await nav.novaPagina(TELAS.celular); await c.abrir(`${base}${MISSOES[10].pagina}/index.html?missao=escrever-ler#/ler-escrever`); await salvar(c, 'missao-celular');
  const f = await nav.novaPagina(TELAS.notebook); await f.abrir(`${pathToFileURL(join(SITE, 'index.html'))}`); await f.clicar('#abrir-trilha'); await espera(300); await f.clicar('#continuar'); await espera(400);
  conferir(await f.avaliar(`document.getElementById('tarefa-numero').textContent`) === 'Missão 1 de 13' && !f.erros.length, 'trilha funciona por file://', f.erros.join());
  await p.avaliar(`localStorage.removeItem('lad.trilha')`);
  await p.abrir(`${base}sequenciais/index.html?missao=contador#/contador-crescente`); await p.clicar('#tabela tbody tr:nth-child(16)'); await por({ CK: 0 }); await chave('CK');
  conferir((await texto('#tarefa-retorno')).startsWith('Certo') && !(await p.avaliar(`document.getElementById('tarefa-seguir').hidden`)), 'missão do contador aceita começar pela linha 15 da tabela', await texto('#tarefa-retorno'));
  await p.abrir(`${base}memoria/index.html?missao=escrever-ler#/ler-escrever`); await p.avaliar(`(() => { const s = document.getElementById('exemplo'); s.value = 'mensagem'; s.onchange({ target: s }); })()`);
  await digitar('endereco', 5); await p.clicar('[data-op=READ]'); await operar();
  conferir((await texto('#tarefa-retorno')).includes('Escrever'), 'missão da memória exige uma escrita do aluno', await texto('#tarefa-retorno'));
  await p.abrir(`${base}memoria/index.html?missao=refresh#/sram-dram`);
  conferir(await p.avaliar(`document.querySelector('#vizinhos a:last-child').href.endsWith('/neander-ifrs.html')`), 'último tópico da memória aponta para o Neander');
  await p.clicar('#ponte ol a'); await espera(400);
  conferir(await p.avaliar(`document.getElementById('exemplo').value === 'programa' && document.querySelectorAll('#tabela tbody td.div span')[0].textContent === '20' && !!document.querySelector('#nota-tabela a')`), 'a ponte abre o programa do Neander na memória');
  await p.abrir(`${base}combinacionais/index.html?missao=and#/and`); await por({ A: 1, B: 1 }); await chave('A');
  conferir(!(await p.avaliar(`document.getElementById('tarefa-seguir').hidden`)), 'explorar depois do acerto mantém “Próxima missão”');
  conferir(!p.erros.length, 'trilha sem erros no console', p.erros.join(' | '));
}
async function interacoesMemoria() {
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const p = await nav.novaPagina(TELAS.notebook), ir = (h) => p.abrir(`${base}${LAB}#/${h}`);
  const texto = (s) => p.avaliar(`document.querySelector('${s}').textContent`);
  const linha = (i) => texto(`#tabela [data-linha="${i}"] td:last-child span`);
  const digitar = (id, v) => p.avaliar(`(() => { const e = document.getElementById('${id}'); e.value = '${v}'; e.oninput(); })()`);
  const avancar = async (n) => { for (let i = 0; i < n; i++) await p.clicar('#passo-avancar'); };
  const mudar = (id, v) => p.avaliar(`(() => { const s = document.getElementById('${id}'); s.value = '${v}'; s.onchange({ target: s }); })()`);

  await ir('ler-escrever');
  await digitar('endereco', '5'); await digitar('dado', '77'); await avancar(3);
  conferir(await linha(5) === '00000000', 'até a linha ser ligada, nada foi gravado');
  await avancar(1); conferir(await linha(5) === '01001101', 'WRITE = 1 grava 77 na posição 5', await linha(5));
  await p.clicar('#passo-voltar'); conferir(await linha(5) === '00000000', 'voltar desfaz a gravação');
  await avancar(2); await p.clicar('[data-op=READ]'); await p.clicar('#executar'); await espera(5200);
  conferir((await texto('#leitura')).includes('01001101') && await linha(5) === '01001101' && await texto('#executar') === '▶ Ler', 'Ler sozinho até o fim, sem mudar a memória', await texto('#leitura'));
  await p.clicar('#tabela [data-linha="9"]'); conferir(await p.avaliar(`document.getElementById('endereco').value`) === '9', 'linha da tabela escolhe o endereço');
  await p.clicar('[data-op=WRITE]'); await digitar('dado', '300');
  conferir((await texto('#dado-nota')).includes('maior valor é 255') && await p.avaliar(`document.getElementById('executar').disabled && document.getElementById('passo-avancar').disabled`), 'dado grande demais é explicado e não grava');
  await p.clicar('#dado-bits [data-bit="0"]'); conferir(!(await p.avaliar(`document.getElementById('executar').disabled`)), 'clicar em um bit corrige o campo');
  await digitar('dado', '1'); await avancar(2); await digitar('dado', '2');
  conferir((await texto('#leitura')).includes('cancelada') && await linha(9) === '00000000', 'mudar o dado no meio cancela a operação');
  await avancar(2); await p.clicar('#menu-itens [data-id="por-dentro"]'); await espera(150);
  conferir(await linha(5) === '01001101', 'trocar de tópico mantém o conteúdo');
  await p.clicar('[data-bloco=decodificador]'); await espera(500);
  conferir((await p.avaliar('location.href')).includes('combinacionais/index.html#/decodificador?A1='), 'decodificador abre no outro laboratório', await p.avaliar('location.href'));
  await p.avaliar('history.back()'); await espera(600); conferir(await linha(5) === '01001101', 'voltar do outro laboratório mantém o conteúdo');

  await p.clicar('#limpar'); conferir(await linha(5) === '00000000', 'Limpar zera');
  await p.clicar('#aviso-sim'); conferir(await linha(5) === '01001101', 'Desfazer recupera');
  await mudar('capacidade', '32x8'); conferir(await linha(5) === '01001101' && await p.avaliar(`document.querySelectorAll('#tabela tbody tr').length`) === 32, 'aumentar a memória preserva os dados');
  await mudar('capacidade', 'outra'); await mudar2();
  async function mudar2() { await p.avaliar(`document.getElementById('p-posicoes').value = '4', document.getElementById('p-bits').value = '4'`); await p.clicar('#personalizar .primario'); }
  conferir((await texto('#aviso-texto')).includes('1 posição perde') && await linha(5) === '01001101', 'reduzir avisa antes de descartar', await texto('#aviso-texto'));
  await p.clicar('#aviso-nao'); conferir(await p.avaliar(`document.getElementById('capacidade').value`) === '32x8', 'cancelar mantém o tamanho');
  await mudar('capacidade', 'outra'); await mudar2(); await p.clicar('#aviso-sim');
  conferir(await p.avaliar(`document.querySelectorAll('#tabela tbody tr').length`) === 4 && (await texto('#conta-capacidade')).includes('2 bytes'), 'tamanho personalizado 4 × 4');
  await mudar('exemplo', 'mensagem'); await mudar('base', 'dec'); conferir(await linha(0) === '79' && await p.avaliar(`document.querySelectorAll('#tabela tbody tr').length`) === 16, 'exemplo amplia a memória e aparece em decimal');

  // Voltar do navegador muda de tópico, nunca o conteúdo
  const voltar = async () => { await p.avaliar('history.back()'); await espera(250); };
  await ir('ler-escrever?n=16&bits=8'); await p.clicar('#menu-itens [data-id="por-dentro"]'); await espera(150);
  await mudar('capacidade', '32x8'); await mudar('base', 'bin'); await digitar('endereco', '20'); await digitar('dado', '3'); await avancar(5); await voltar();
  conferir(await p.avaliar(`document.querySelectorAll('#tabela tbody tr').length`) === 32 && await linha(20) === '00000011', 'Voltar do navegador preserva o tamanho e os dados');
  await mudar('exemplo', 'mensagem'); await p.clicar('#menu-itens [data-id="por-dentro"]'); await espera(150);
  await p.clicar('#limpar'); await digitar('endereco', '1'); await digitar('dado', '3'); await avancar(5); await voltar();
  conferir(await linha(1) === '00000011' && await linha(0) === '00000000', 'Voltar do navegador não recarrega o exemplo');
  await ir('por-dentro?n=16&bits=8&e=6&op=ler&base=bin'); await avancar(3); await p.clicar('[data-bloco=decodificador]'); await espera(500);
  conferir((await p.avaliar('location.href')).endsWith('#/decodificador?A1=1&A0=0'), 'decodificador recebe o endereço que estava no MAR', await p.avaliar('location.href'));
  await ir('ler-escrever?n=16&bits=8&op=escrever'); await digitar('endereco', '9'); await digitar('dado', '200'); await avancar(5); await p.clicar('#executar'); await mudar('capacidade', 'outra'); await mudar2();
  conferir(!(await p.avaliar(`document.getElementById('aviso').hidden`)) && await texto('#executar') === '▶ Escrever' && await p.avaliar(`document.getElementById('passo-voltar').disabled`), 'mudar o tamanho no meio encerra a operação na tela');
  await p.clicar('#aviso-nao');
  conferir((await texto('label[for=endereco]')).includes('decimal'), 'o rótulo do campo diz a base');
  await p.tecla('p', 'KeyP', 80); await digitar('dado', '300'); await espera(200);
  conferir(await p.avaliar(`document.getElementById('dado-nota').offsetHeight > 0`), 'erro visível na apresentação'); await p.clicar('#sair-apresentacao');

  await ir('por-dentro?ex=mensagem&e=200&n=256&op=ler'); await avancar(3);
  conferir(await p.avaliar(`document.querySelectorAll('.saida-dec[data-v="1"]').length + document.querySelector('.fila.ativa').dataset.fila`) === '1200', '256 posições: a janela mostra a linha 200, a única ligada');
  await p.clicar('.fila.ativa .bit'); conferir((await texto('#leitura')).includes('Esta célula fica na linha 11001000'), 'célula clicada diz o que guarda');
  await p.clicar('[data-parte=mar]'); conferir((await texto('#leitura')).includes('REM'), 'MAR explicado, com o nome usado no Neander');

  await ir('celula?Linha=0&Dado=0&Escrever=0&Q=1');
  const saida = () => texto('.terminal[data-net=Saida] .valor');
  conferir(await saida() === 'Z', 'célula fora da linha: Z'); await p.clicar('[data-net=Linha][role=switch]'); conferir(await saida() === '1', 'linha ligada mostra o bit');
  await p.clicar('[data-net=Escrever][role=switch]'); conferir(await saida() === '0', 'escrever grava o dado');
  await ir('sram-dram'); await p.clicar('#desafio-botao'); await p.clicar('[data-par=gravar1]'); for (let i = 0; i < 5; i++) await p.clicar('[data-par=passar]');
  conferir((await texto('#desafio-retorno')).startsWith('Certo') && (await texto('#leitura')).includes('perdeu o bit'), 'DRAM esquece sem refresh, e o desafio reconhece');
  await ir('por-dentro'); await p.clicar('#desafio-botao'); await digitar('endereco', '10'); await p.clicar('#executar'); await espera(5200);
  conferir(!(await texto('#desafio-retorno')).startsWith('Certo'), 'desafio da linha não aceita passar direto por ela');
  await ir('ler-escrever?n=16&bits=8'); await p.clicar('#desafio-botao'); await digitar('endereco', '3'); await digitar('dado', '4'); await avancar(5);
  conferir((await texto('#desafio-retorno')).startsWith('Ainda falta'), 'desafio orienta'); await digitar('dado', '5'); await avancar(5);
  conferir((await texto('#desafio-retorno')).startsWith('Certo'), 'desafio reconhece o acerto');
  for (const tema of ['escuro', 'contraste']) { await ir('por-dentro?ex=mensagem&op=ler&e=1'); await p.avaliar(`document.documentElement.dataset.tema = '${tema}'`); await avancar(4); await espera(800); await salvar(p, `mem-tema-${tema}`); }

  const tv = await nav.novaPagina(TELAS.tv);
  for (const h of ['por-dentro?ex=mensagem', 'ler-escrever', 'por-dentro?n=256&bits=16', 'sram-dram']) {
    await tv.abrir(`${base}${LAB}#/${h}`); await tv.tecla('p', 'KeyP', 80); await espera(600);
    conferir(await tv.avaliar(`document.documentElement.hasAttribute('data-apresentar') && document.querySelector('.palco').getBoundingClientRect().bottom <= innerHeight + 1 && document.querySelector('.palco').scrollHeight <= document.querySelector('.palco').clientHeight + 1`), `apresentação de ${h}: cabe na TV`);
    const parte = await tv.avaliar(`document.querySelector('.diagrama').getBoundingClientRect().height / innerHeight`);
    conferir(parte >= 0.4, `apresentação de ${h}: o desenho é grande`, `(${Math.round(parte * 100)}% da altura)`);
    await salvar(tv, `tv-mem-${h.replace(/\W/g, '_')}`);
  }
  const cel = await nav.novaPagina(TELAS.celular);
  await cel.abrir(`${base}${LAB}#/ler-escrever`); await cel.tocar('#executar'); await espera(500);
  conferir(await cel.avaliar(`(() => { const q = document.getElementById('quadro').getBoundingClientRect(), t = document.getElementById('leitura').getBoundingClientRect(); return q.top >= 0 && t.bottom <= innerHeight; })()`), 'celular: ao executar, desenho e explicação ficam na tela');
  await salvar(cel, 'mem-celular-executando');
  const f = await nav.novaPagina(TELAS.notebook);
  await f.abrir(`${pathToFileURL(join(SITE, 'index.html'))}`); await salvar(f, 'inicio-notebook', true); await f.clicar('#abrir-memoria'); await espera(500);
  conferir(await f.avaliar(`!!document.querySelector('.posicao')`) && !f.erros.length, 'funciona por file://, do início ao laboratório', f.erros.join());
  conferir(p.erros.length + tv.erros.length + cel.erros.length === 0, 'interações sem erros no console', [...p.erros, ...tv.erros, ...cel.erros].join(' | '));
}
async function zoom() {
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const [h, net] = MEM ? ['celula', 'Dado'] : SEQ ? ['ff-jk/dentro', 'J'] : ['somador-4', 'A3'];
  const larg = `document.querySelector('.diagrama').getBoundingClientRect().width`, porcento = `document.querySelector('#zoom .zoom-valor').textContent`;
  const ligada = `document.querySelector('.terminal[data-net="${net}"]').getAttribute('aria-checked')`;
  for (const [nome, tela] of Object.entries(TELAS)) {
    const p = await nav.novaPagina(tela);
    await p.abrir(`${base}${LAB}#/${h}`);
    const l1 = await p.avaliar(larg), topo = await p.avaliar(`document.querySelector('#zoom').getBoundingClientRect().top`);
    await p.avaliar(`(() => { const f = document.querySelector('#zoom input'); f.value = 200; f.oninput(); })()`);
    const l2 = await p.avaliar(larg);
    conferir(Math.abs(l2 / l1 - 2) < 0.1, `${nome}: slider em 200% dobra o circuito`, `(${l1} → ${l2})`);
    conferir(await p.avaliar(`document.documentElement.scrollWidth <= innerWidth && document.getElementById('quadro').scrollWidth > document.getElementById('quadro').clientWidth`), `${nome}: ampliado rola no quadro, não na página`);
    conferir(Math.abs(await p.avaliar(`document.querySelector('#zoom').getBoundingClientRect().top`) - topo) < 2, `${nome}: o slider não sai do lugar`);
    conferir(await p.avaliar(`(() => { const q = document.getElementById('quadro'); return Math.abs(q.scrollLeft + q.clientWidth / 2 - q.scrollWidth / 2) < 12; })()`), `${nome}: amplia a partir do centro`);
    await salvar(p, `zoom-${nome}-200`);
    await p.clicar('#zoom [data-z="+"]');
    conferir(await p.avaliar(porcento) === '225%', `${nome}: botão + avança 25%`);
    await p.avaliar(`(() => { const f = document.querySelector('#zoom input'); f.value = 50; f.oninput(); })()`);
    const centrado = await p.avaliar(`(() => { const q = document.getElementById('quadro').getBoundingClientRect(), d = document.querySelector('.diagrama').getBoundingClientRect(); return Math.max(Math.abs(q.left + q.right - d.left - d.right), Math.abs(q.top + q.bottom - d.top - d.bottom)); })()`);
    conferir(centrado < 4 && await p.avaliar(`document.querySelector('#zoom [data-z="-"]').disabled`), `${nome}: 50% fica centrado e trava o −`, `(${centrado})`);
    await salvar(p, `zoom-${nome}-50`);
    await p.clicar('#zoom .zoom-valor');
    conferir(Math.abs(await p.avaliar(larg) - l1) < 1, `${nome}: a porcentagem volta ao tamanho ajustado`);
    const menor = await p.avaliar(`Math.min(...[...document.querySelectorAll('.zoom button')].map((b) => b.getBoundingClientRect().height))`);
    conferir(menor >= (tela.toque ? 40 : 24), `${nome}: botões de zoom com bom tamanho`, `(${menor})`);
    if (nome === 'notebook') {
      await p.tecla('+', 'Equal', 187); await p.tecla('+', 'Equal', 187);
      conferir(await p.avaliar(porcento) === '150%', 'teclas + ampliam');
      const centro = () => p.avaliar(`(() => { const r = document.getElementById('quadro').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
      const q = await centro(), s0 = await p.avaliar(`document.getElementById('quadro').scrollLeft`), e0 = await p.avaliar('location.hash');
      await p.cmd('Input.dispatchMouseEvent', { type: 'mousePressed', ...q, button: 'left', clickCount: 1 });
      await p.cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', x: q.x + 60, y: q.y, button: 'left', buttons: 1 });
      await p.cmd('Input.dispatchMouseEvent', { type: 'mouseReleased', x: q.x + 60, y: q.y, button: 'left', clickCount: 1 });
      conferir(await p.avaliar(`document.getElementById('quadro').scrollLeft`) === s0 - 60 && await p.avaliar('location.hash') === e0, 'arrastar move a imagem sem acionar o circuito');
      const v0 = await p.avaliar(ligada); await p.clicar(`[role=switch][data-net=${net}]`);
      conferir(await p.avaliar(ligada) !== v0 && await p.avaliar(porcento) === '150%', 'ampliado, o clique na entrada funciona e o zoom se mantém');
      await p.cmd('Input.dispatchMouseEvent', { type: 'mouseWheel', ...(await centro()), deltaX: 0, deltaY: -50, modifiers: 2 }); await espera(100);
      conferir(parseInt(await p.avaliar(porcento)) > 150, 'Ctrl + roda amplia');
      await p.tecla('0', 'Digit0', 48);
      conferir(await p.avaliar(porcento) === '100%', 'tecla 0 volta a 100%');
      await p.tecla('+', 'Equal', 187); await p.avaliar(`location.hash = '#/${MEM ? 'por-dentro' : SEQ ? 'ff-d' : 'xor'}'`); await espera(100);
      conferir(await p.avaliar(porcento) === '100%', 'outro componente começa ajustado');
      if (SEQ) {
        const t = `document.querySelector('.tempo').getBoundingClientRect().height`, a0 = await p.avaliar(t);
        await p.clicar('#zoom-tempo [data-z="+"]');
        conferir(await p.avaliar(t) > a0 * 1.2, 'diagrama temporal também amplia');
      }
    }
    if (nome === 'celular') {
      await p.tocar('#desafio-botao'); await espera(150);
      conferir(await p.avaliar(`(() => { const t = document.getElementById('tarefa').getBoundingClientRect(), q = document.getElementById('quadro').getBoundingClientRect(); return t.height > 0 && t.top >= 0 && q.top < innerHeight * 0.75; })()`), 'começar o desafio traz tarefa e circuito para a tela');
      await salvar(p, 'desafio-celular');
      await p.tocar('#tarefa-encerrar');
      conferir(await p.avaliar(`document.getElementById('tarefa').hidden && document.getElementById('desafio-botao').textContent === 'Começar'`), 'desafio pode ser encerrado');
      await p.tocar('#vizinhos a:last-child'); await espera(200);
      conferir(await p.avaliar(`scrollY === 0 && document.title.startsWith(document.getElementById('nome').textContent)`) && !(await p.avaliar('location.hash')).startsWith('#/' + h), 'próximo componente abre no topo, com título próprio');
    }
    if (nome === 'celular') {
      const c = await p.avaliar(`(() => { const e = document.getElementById('quadro'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
      const dois = (d) => [{ x: c.x - d, y: c.y, id: 0 }, { x: c.x + d, y: c.y, id: 1 }];
      await p.cmd('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: dois(40) });
      for (const d of [50, 60, 80]) await p.cmd('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: dois(d) });
      await p.cmd('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      conferir(Math.abs(parseInt(await p.avaliar(porcento)) - 200) <= 10, 'pinça com dois dedos amplia', await p.avaliar(porcento));
    }
    if (nome === 'tv') {
      await p.tecla('p', 'KeyP', 80); await espera(600);
      await p.clicar('#zoom [data-z="+"]'); await p.clicar('#zoom [data-z="+"]'); await espera(100);
      conferir(await p.avaliar(porcento) === '150%' && await p.avaliar(`document.querySelector('.palco').getBoundingClientRect().bottom <= innerHeight + 1`), 'zoom funciona na apresentação');
      await salvar(p, 'zoom-apresentacao');
    }
    conferir(!p.erros.length, `${nome}: zoom sem erros no console`, p.erros.join(' | '));
  }
}
async function interacoesCombinacionais() {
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
}

try {
  if (PAGINA === 'aprender') await trilha(); else {
  // As telas são conferidas ao mesmo tempo, cada uma em sua página.
  await Promise.all(Object.entries(TELAS).map(async ([nome, tela]) => {
    const p = await nav.novaPagina(tela);
    for (const [rotulo, url] of MEM ? [['escrever', `${LAB}#/ler-escrever`], ['dentro', `${LAB}#/por-dentro?ex=desenho`]] : SEQ ? [['simbolo', `${LAB}#/ff-d`], ['dentro', `${LAB}#/latch-d/dentro`]] : [['inicio', 'index.html'], ['porta', LAB], ['transistores', `${LAB}#/nand/transistores?A=1&B=1`]]) {
      await p.abrir(base + url);
      for (const escala of [1, 1.75]) {
        await p.avaliar(`document.documentElement.style.setProperty('--escala', ${escala})`);
        const sobra = await p.avaliar('document.documentElement.scrollWidth - ' + tela.largura);
        conferir(sobra <= 0, `${nome}/${rotulo} a ${escala * 100}%: sem rolagem horizontal`, `(sobram ${sobra}px)`);
      }
      await p.avaliar(`document.documentElement.style.setProperty('--escala', 1)`);
      const alvo = await p.avaliar(`Math.min(...[...document.querySelectorAll('${MEM ? '.bits button' : '[role=switch] .alvo'}')].map((r) => r.getBoundingClientRect()).map((r) => ${MEM ? 'Math.max(r.width, r.height)' : 'r.width'}))`);
      conferir(alvo >= (MEM && !tela.toque ? 36 : 43.9), `${nome}/${rotulo}: entradas grandes o bastante`, `(${alvo.toFixed(0)}px)`);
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
    if (MEM) visoes.push('ler-escrever?n=256&bits=16&e=200', 'por-dentro?n=256&bits=16&e=200&d=40000', 'por-dentro?n=2&bits=1&e=1', 'por-dentro?n=64&bits=8&ex=programa', 'ler-escrever?n=64&bits=16&op=ler');
    else if (SEQ) visoes.push('latch-sr-ck/dentro', 'latch-d/dentro', 'ff-d/dentro', 'ff-d-limpa/dentro', 'ff-sr/dentro', 'ff-jk/dentro', 'ff-t/dentro', 'registrador?bits=8', 'deslocamento?bits=8', 'contador-modulo?mod=16');
    else visoes.push('not/transistores', 'and/transistores', 'or/transistores', 'nor/transistores', 'xor/transistores', 'igualdade?bits=8', 'magnitude?bits=8', 'magnitude?bits=1');
    const ruins = [];
    let menor = Infinity, menorEm = '';
    for (const escala of [1, 1.75]) for (const v of visoes) {
      await q.avaliar(`document.documentElement.style.setProperty('--escala', ${escala})`);
      await q.avaliar(`new Promise((ok) => { addEventListener('hashchange', () => requestAnimationFrame(() => ok()), { once: true }); location.hash = '#/${v}'; })`);
      const r = await q.avaliar(`(() => {
        const caixa = document.getElementById('quadro').getBoundingClientRect(), svg = document.querySelector('.diagrama');
        const b = svg.getBBox({ stroke: true }), vb = svg.viewBox.baseVal, t = document.getElementById('tabela'), c = t.parentElement;
        const alvos = [...document.querySelectorAll('[role=switch] .alvo'), ...[...document.querySelectorAll('.trilha button, .comandos > button')].filter((b) => b.offsetWidth)].map((a) => { const r = a.getBoundingClientRect(); return Math.min(r.width, r.height); });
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

  await Promise.all([zoom(), MEM ? interacoesMemoria() : SEQ ? interacoesSequenciais() : interacoesCombinacionais()]);
  }
} finally {
  await nav.fechar();
  servidor.close();
}
console.log(falhas ? `\n✗ ${falhas} problema(s)` : '\n✓ Nenhum problema encontrado');
process.exit(falhas ? 1 : 0);
