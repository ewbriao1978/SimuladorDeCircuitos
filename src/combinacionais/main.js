// Página dos circuitos combinacionais: liga catálogo, núcleo e desenho.
import { simular } from '../nucleo/netlist.js';
import { resolverChaves } from '../nucleo/chaves.js';
import { CATALOGO, fichaDe } from '../componentes/catalogo.js';
import { iniciarAparencia, iniciarApresentacao } from '../ui/aparencia.js';
import { desenharCircuito, pintarCircuito, ligarEntradas } from '../ui/desenho.js';
import { dispor } from '../ui/disposicao.js';
import { explicarPorta, explicarCmos } from './explicacao.js';
import { htmlTabela, tabelaCompleta } from './tabela.js';
import { zoomDoCircuito } from '../ui/zoom.js';
import { el, quadroEstreito, htmlTextos, montarMenu, marcarMenu, mostrarDesafio, desafioDe, emMissao } from '../ui/comum.js';

const estado = { ficha: null, visao: 'porta', entradas: {}, anteriores: {}, desenho: null, etapa: -1, mexeu: false };
const INICIAL = 'nand';
const zoom = zoomDoCircuito(el('quadro'), el('zoom'));

// ---------- endereço: #/nand/transistores?A=1&B=0 ou #/magnitude?bits=8&A7=1... ----------
function lerEndereco() {
  const [caminho, busca = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const [id, visao] = caminho.split('/');
  const params = new URLSearchParams(busca);
  const ficha = fichaDe(id, Number(params.get('bits'))) ?? fichaDe(INICIAL);
  const { entradas } = ficha.circuito, informadas = entradas.some((e) => params.has(e));
  return {
    ficha,
    visao: visao === 'transistores' && ficha.cmos ? 'transistores' : 'porta',
    entradas: Object.fromEntries(entradas.map((e, i) => [e, informadas ? (params.get(e) === '1' ? 1 : 0) : ficha.inicial?.[i] ?? 0])),
  };
}
function gravarEndereco() {
  const { ficha, visao, entradas } = estado;
  const params = new URLSearchParams({ ...(ficha.bits ? { bits: ficha.bits } : {}), ...entradas });
  try { history.replaceState(null, '', `#/${ficha.id}${visao === 'transistores' ? '/transistores' : ''}?${params}`); } catch { /* endereço é só conveniência */ }
}

// ---------- montagem (uma vez por ficha, visão ou largura de tela) ----------
function escolherDesenho(ficha, interna) {
  const estreito = estado.estreito;
  if (interna) return ficha.cmos.desenho(estreito);
  if (typeof ficha.desenho === 'function') return ficha.desenho(estreito);
  return ficha.desenho ?? dispor(ficha.circuito, estreito, ficha.rotulos);
}
function montar() {
  const { ficha, visao } = estado;
  const interna = visao === 'transistores';
  el('nome').textContent = ficha.nome;
  el('expressao').innerHTML = ficha.expressao;
  el('expressao').setAttribute('aria-label', ficha.expressaoFalada);
  el('ficha').innerHTML = htmlTextos(ficha.textos);
  marcarMenu(ficha.id);

  el('abas').hidden = !ficha.cmos;
  for (const b of el('abas').children) {
    b.setAttribute('aria-selected', b.dataset.visao === visao);
    b.tabIndex = b.dataset.visao === visao ? 0 : -1;
  }
  el('tamanhos').hidden = !ficha.larguras;
  el('tamanhos').innerHTML = (ficha.larguras ?? []).map((n) => `<button data-bits="${n}" aria-pressed="${n === ficha.bits}">${n} ${n === 1 ? 'bit' : 'bits'}</button>`).join('');

  estado.estreito = quadroEstreito();
  estado.desenho = escolherDesenho(ficha, interna);
  el('quadro').setAttribute('aria-labelledby', ficha.cmos ? (interna ? 'aba-transistores' : 'aba-porta') : 'nome');
  el('quadro').innerHTML = desenharCircuito(estado.desenho, {
    titulo: interna ? `${ficha.nome} por dentro, em transistores CMOS` : `Circuito: ${ficha.nome}`,
    transistores: interna ? ficha.cmos.transistores : [], rotulos: ficha.rotulos,
  });
  zoom.desenho(estado.desenho.caixa, `${ficha.id}/${ficha.bits}/${visao}`);
  ligarEntradas(el('quadro').firstElementChild, alternarEntrada, abrirBloco);
  el('modelo').hidden = !interna;
  document.querySelectorAll('[data-so]').forEach((n) => { n.hidden = n.dataset.so !== visao; });
  const curto = (l) => (ficha.rotulos?.[l] ? `${l} (${ficha.rotulos[l]})` : l);
  const letras = ficha.circuito.entradas.filter((e) => /^[A-Z]$/.test(e) && e !== 'P');
  el('dica-teclas').textContent = letras.length ? ` Teclado: ${letras.map(curto).join(', ')}.` : '';
  el('dica-blocos').textContent = ficha.blocosClicaveis ? ' e nos blocos' : '';
  el('tabela').classList.toggle('por-casos', !tabelaCompleta(ficha));
  estado.anteriores = {};
  montarTabela();
  atualizar();
}
function montarTabela() {
  const { ficha, visao, entradas } = estado;
  el('tabela').innerHTML = htmlTabela(ficha, visao === 'transistores', ficha.circuito.entradas.map((e) => entradas[e]));
}

// ---------- atualização (a cada mudança de entrada) ----------
function atualizar() {
  const { ficha, visao, entradas, desenho } = estado;
  const interna = visao === 'transistores';
  const cmos = ficha.cmos ? resolverChaves(ficha.cmos, entradas) : null;
  const valores = interna ? cmos.valores : simular(ficha.circuito, entradas).valores;
  const antes = estado.anteriores;
  const mudou = new Set(Object.keys(valores).filter((f) => f in antes && antes[f] !== valores[f]));
  pintarCircuito(el('quadro').firstElementChild, desenho, valores,
    { mudou, cmos: interna ? cmos : null, transistores: interna ? ficha.cmos.transistores : [] });
  estado.anteriores = valores;
  estado.valores = valores;

  el('leitura').innerHTML = interna ? explicarCmos(cmos, ficha.cmos, ficha.rotulos) : explicarPorta(ficha, valores);
  if (!tabelaCompleta(ficha)) montarTabela();
  const bits = ficha.circuito.entradas.map((e) => entradas[e]).join('');
  for (const tr of el('tabela').tBodies[0].rows) {
    const atual = tr.dataset.bits === bits;
    tr.classList.toggle('atual', atual);
    if (atual) { tr.setAttribute('aria-current', 'true'); mostrarLinha(tr); } else tr.removeAttribute('aria-current');
  }
  avaliarDesafio({ ...valores }, cmos);
  gravarEndereco();
}
/** Rola só a caixa da tabela, nunca a página. */
function mostrarLinha(tr) {
  const caixa = el('caixa-tabela'), alto = tr.offsetTop - el('tabela').tHead.offsetHeight;
  if (alto < caixa.scrollTop || tr.offsetTop + tr.offsetHeight > caixa.scrollTop + caixa.clientHeight) caixa.scrollTop = alto - caixa.clientHeight / 3;
}

function alternarEntrada(nome) {
  estado.entradas[nome] = estado.entradas[nome] ? 0 : 1;
  estado.mexeu = true;
  atualizar();
}
function trocarVisao(visao) { estado.visao = visao; montar(); }
/** Abre a ficha do bloco com os valores que ele está recebendo agora. */
function abrirBloco(id) {
  const b = estado.ficha.circuito.portas.find((p) => p.id === id);
  const valores = Object.entries(b.entradas).map(([pino, fio]) => [pino, estado.valores[fio]]);
  location.hash = `#/${b.ficha}?${new URLSearchParams(valores)}`;
}

// ---------- desafio ----------
function prepararEtapa(etapa) {
  const { ficha } = estado, passo = desafioDe(ficha)[etapa];
  ficha.circuito.entradas.forEach((e, i) => { estado.entradas[e] = passo.inicial[i]; });
  Object.assign(estado, { etapa, mexeu: false, visao: passo.visao ?? 'porta' });
  montar();
}
function avaliarDesafio(valores, cmos) {
  const { ficha, etapa } = estado, passos = desafioDe(ficha), atual = passos[etapa];
  const acertou = !!atual && estado.mexeu && !!atual.certo(valores, cmos);
  mostrarDesafio({ passos, etapa, acertou, preparar: prepararEtapa, encerrar: () => { estado.etapa = -1; atualizar(); },
    retorno: !atual ? 'Mexa nas entradas e veja a resposta na hora.'
      : acertou ? `Certo! ${atual.acerto}` : estado.mexeu ? atual.erro?.(valores, cmos) ?? `Ainda não. ${atual.dica}` : 'Clique nas entradas do circuito para tentar.' });
}

/** Durante uma missão da trilha, o componente já abre com a tarefa preparada. */
function abrirFicha() { montar(); if (emMissao(estado.ficha)) prepararEtapa(0); }

// ---------- eventos ----------
el('abas').addEventListener('click', (e) => { const v = e.target.closest('button')?.dataset.visao; if (v) trocarVisao(v); });
el('abas').addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  trocarVisao(estado.visao === 'porta' ? 'transistores' : 'porta');
  el('abas').querySelector('[aria-selected="true"]').focus();
});
el('tamanhos').addEventListener('click', (e) => { const n = e.target.closest('button')?.dataset.bits; if (n) location.hash = `#/${estado.ficha.id}?bits=${n}`; });
el('tabela').addEventListener('click', (e) => {
  const bits = e.target.closest('tr')?.dataset.bits;
  if (!bits) return;
  const comFoco = el('tabela').contains(document.activeElement);
  estado.ficha.circuito.entradas.forEach((n, i) => { estado.entradas[n] = Number(bits[i]); });
  estado.mexeu = true;
  atualizar();
  // a tabela por casos é refeita: devolve o foco para quem usa o teclado
  if (comFoco && !el('tabela').contains(document.activeElement)) el('tabela').querySelector('button').focus({ preventScroll: true });
});
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.key.toLowerCase() === 'p' || e.target.closest?.('select, input, textarea')) return;
  const nome = estado.ficha.circuito.entradas.find((n) => n === e.key.toUpperCase());
  if (nome) alternarEntrada(nome);
});
window.addEventListener('hashchange', () => { Object.assign(estado, lerEndereco(), { etapa: -1, mexeu: false }); abrirFicha(); });

iniciarAparencia();
iniciarApresentacao();
montarMenu(CATALOGO);
Object.assign(estado, lerEndereco());
abrirFicha();
new ResizeObserver(() => { if (quadroEstreito() !== estado.estreito) montar(); }).observe(el('quadro'));
