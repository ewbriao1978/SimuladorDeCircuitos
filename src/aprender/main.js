// Página da trilha: lista de missões e as atividades que não são de laboratório.
import { NIVEIS, MISSOES, LABORATORIOS, urlMissao, seguinte, lerProgresso, concluir, zerarProgresso } from './trilha.js';
import { OPCOES_XOR, circuitoXor, avaliarXor, PERGUNTAS_BITS, avaliarBits } from './atividades.js';
import { simular } from '../nucleo/netlist.js';
import { iniciarAparencia } from '../ui/aparencia.js';
import { desenharCircuito, pintarCircuito, ligarEntradas } from '../ui/desenho.js';
import { dispor } from '../ui/disposicao.js';
import { el, quadroEstreito } from '../ui/comum.js';

const TITULO = document.title;
let missao = null;

// ---------- lista ----------
function mostrarLista() {
  const feitas = lerProgresso(), total = MISSOES.length, proxima = MISSOES.find((m) => !feitas.has(m.id));
  el('progresso').value = feitas.size; el('progresso').max = total;
  el('progresso-texto').textContent = feitas.size ? `${feitas.size} de ${total} missões concluídas` : `${total} missões curtas`;
  el('continuar').textContent = !proxima ? 'Seguir para o Neander →' : feitas.size ? `Continuar: ${proxima.titulo}` : 'Começar a primeira missão';
  el('continuar').href = proxima ? urlMissao(proxima) : el('ir-neander').href;
  el('completa').hidden = !!proxima;
  el('zerar').hidden = !feitas.size; el('zerar').textContent = 'Recomeçar do zero'; el('zerar').dataset.certeza = '';
  let k = 0;
  el('niveis').innerHTML = NIVEIS.map((n) => `<section class="painel nivel"><h2>${n.nome}</h2><p>${n.texto}</p><ol start="${k + 1}">${n.missoes.map((m) => {
    k += 1;
    const feita = feitas.has(m.id), atual = m === proxima;
    return `<li><a href="${urlMissao(m)}" class="${feita ? 'feita' : atual ? 'atual' : ''}"${atual ? ' aria-current="step"' : ''}><b class="ordem" aria-hidden="true">${feita ? '✓' : k}</b><span><strong>${m.titulo}</strong>${m.resumo}</span><small>${feita ? 'Concluída' : LABORATORIOS[m.pagina]}</small></a></li>`;
  }).join('')}</ol></section>`).join('');
}
el('zerar').onclick = () => {
  if (el('zerar').dataset.certeza) { zerarProgresso(); return mostrarLista(); }
  el('zerar').dataset.certeza = '1'; el('zerar').textContent = 'Apagar o progresso? Clique para confirmar';
};

// ---------- atividades ----------
function retorno(certo, html, completa = certo) {
  el('retorno').innerHTML = html; el('retorno').classList.toggle('certo', certo);
  if (completa) concluir(missao);
  el('seguir').hidden = !completa;
}
const xor = { escolha: ['AND', 'AND', 'AND'], entradas: { A: 1, B: 0 }, mexeu: false, antes: {}, estreito: null, desenho: null, dica: 0 };
const DICAS_XOR = ['A XOR dá 1 quando há pelo menos um 1, mas não dois. São duas condições.', 'Uma porta pode perguntar “há algum 1?” e a outra, “não são os dois?”.', '“Há algum 1?” é a OR. “Não são os dois?” é a NAND. As duas precisam ser verdade ao mesmo tempo.'];
function montarXor() {
  el('area').innerHTML = `<div class="xor"><div><div class="quadro" id="quadro"></div><p class="dica">Clique em A e B para testar.</p></div>
    <div><div class="escolhas">${['Porta 1 (A, B)', 'Porta 2 (A, B)', 'Porta 3 (junta as duas)'].map((n, i) => `<label>${n}<select data-porta="${i}">${OPCOES_XOR.map((o) => `<option${o === xor.escolha[i] ? ' selected' : ''}>${o}</option>`).join('')}</select></label>`).join('')}</div>
    <table class="tabela" id="tabela-xor"></table><button id="dica">Quero uma dica</button><p class="nota" id="dica-texto" aria-live="polite"></p></div></div>`;
  el('area').querySelectorAll('select').forEach((s) => { s.onchange = () => { xor.escolha[s.dataset.porta] = s.value; xor.mexeu = true; desenharXor(); }; });
  el('dica').onclick = () => { el('dica-texto').textContent = DICAS_XOR[Math.min(xor.dica, 2)]; xor.dica += 1; };
  el('tabela-xor').onclick = (e) => { const l = e.target.closest('tr[data-a]'); if (l) { Object.assign(xor.entradas, { A: Number(l.dataset.a), B: Number(l.dataset.b) }); pintarXor(); } };
  desenharXor();
  new ResizeObserver(() => { if (el('quadro') && quadroEstreito() !== xor.estreito) desenharXor(); }).observe(el('quadro'));
}
function desenharXor() {
  xor.estreito = quadroEstreito(); xor.antes = {};
  xor.desenho = dispor(circuitoXor(xor.escolha), xor.estreito);
  el('quadro').innerHTML = desenharCircuito(xor.desenho, { titulo: `Seu circuito: ${xor.escolha.join(', ')}` });
  el('quadro').style.setProperty('--larg', xor.desenho.caixa[2]); el('quadro').style.setProperty('--alt', xor.desenho.caixa[3]);
  ligarEntradas(el('quadro').firstElementChild, (n) => { xor.entradas[n] = 1 - xor.entradas[n]; pintarXor(); });
  pintarXor();
  const r = avaliarXor(xor.escolha);
  retorno(r.certo, r.certo ? `Certo! ${r.retorno} Há mais de uma montagem possível.` : xor.mexeu ? r.retorno : 'Troque as portas até a coluna S ficar igual à coluna XOR.');
}
function pintarXor() {
  const { valores } = simular(circuitoXor(xor.escolha), xor.entradas);
  pintarCircuito(el('quadro').firstElementChild, xor.desenho, valores, { mudou: new Set(Object.keys(xor.antes).filter((k) => xor.antes[k] !== valores[k])) });
  xor.antes = valores;
  el('tabela-xor').innerHTML = `<thead><tr><th scope="col">A</th><th scope="col">B</th><th scope="col" class="div">S</th><th scope="col">XOR</th><th scope="col"><span class="oculto">Confere?</span></th></tr></thead><tbody>${avaliarXor(xor.escolha).linhas.map((l) =>
    `<tr data-a="${l.A}" data-b="${l.B}" class="${l.A === xor.entradas.A && l.B === xor.entradas.B ? 'atual' : ''}"><td>${l.A}</td><td>${l.B}</td><td class="div">${l.S}</td><td>${l.quer}</td><td>${l.S === l.quer ? '✓' : '✗'}</td></tr>`).join('')}</tbody>`;
}

let pergunta = 0;
function montarBits() {
  const n = PERGUNTAS_BITS[pergunta];
  el('area').innerHTML = `<p class="pergunta">${pergunta ? 'Agora sem número redondo: quantos' : 'Quantos'} bits de endereço são necessários, no mínimo, para uma memória de <b>${n} posições</b>?</p>
    <div class="respostas" role="group" aria-label="Quantidade de bits">${Array.from({ length: 8 }, (_, i) => `<button data-n="${i + 1}" aria-pressed="false">${i + 1}</button>`).join('')}</div>`;
  el('area').querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => {
    const r = avaliarBits(n, Number(b.dataset.n)), ultima = pergunta === PERGUNTAS_BITS.length - 1;
    el('area').querySelectorAll('[data-n]').forEach((x) => { x.setAttribute('aria-pressed', x === b); });
    retorno(r.certo, r.certo ? `Certo! ${r.retorno}` : r.retorno, r.certo && ultima);
    if (r.certo && !ultima && !el('outra')) { el('area').insertAdjacentHTML('beforeend', '<button id="outra" class="primario">Mais uma pergunta</button>'); el('outra').onclick = () => { pergunta += 1; montarBits(); }; }
  }; });
  retorno(false, 'Escolha um número. Se errar, a resposta mostra por quê.');
}
const ATIVIDADES = { 'montar-xor': montarXor, 'bits-de-endereco': () => { pergunta = 0; montarBits(); } };

function abrir() {
  const id = location.hash.replace(/^#\/?/, '').split('?')[0];
  missao = ATIVIDADES[id] ? MISSOES.find((m) => m.id === id) : null;
  el('lista').hidden = !!missao; el('atividade').hidden = !missao;
  document.title = missao ? `${missao.titulo} — ${TITULO}` : TITULO;
  if (!missao) return mostrarLista();
  el('numero').textContent = `Missão ${MISSOES.indexOf(missao) + 1} de ${MISSOES.length}`;
  el('titulo').textContent = missao.titulo; el('resumo').textContent = missao.resumo;
  el('seguir').href = urlMissao(seguinte(missao)); el('seguir').hidden = true;
  ATIVIDADES[id]();
  scrollTo(0, 0);
}
window.addEventListener('hashchange', abrir);
window.addEventListener('pageshow', (e) => { if (e.persisted && !missao) mostrarLista(); });
iniciarAparencia();
abrir();
