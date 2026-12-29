// O que as páginas de laboratório têm em comum: menu de componentes e desafio.
import { MISSOES, urlMissao, seguinte, concluir, lerProgresso } from '../aprender/trilha.js';
export const el = (id) => document.getElementById(id);
export const quadroEstreito = () => el('quadro').offsetWidth < 600; // largura real: depende da tela e do tamanho da fonte
export const TITULOS_TEXTOS = ['O que é?', 'Para que serve?', 'Como funciona?', 'Como é construído?', 'Exemplo prático', 'Exercício sugerido'];
export const htmlTextos = (textos) => textos.map((c, i) => `<section><h2>${TITULOS_TEXTOS[i]}</h2><p>${c}</p></section>`).join('');

let itens = [];
let tituloDaPagina = '';
export function montarMenu(catalogo) {
  itens = catalogo;
  tituloDaPagina = document.title;
  el('vizinhos').onclick = (e) => { if (e.target.closest('a')) scrollTo(0, 0); };
  const familias = [...new Set(catalogo.map((f) => f.familia))].map((n) => [n, catalogo.filter((f) => f.familia === n)]);
  el('menu-itens').innerHTML = familias.map(([nome, fs]) => `<details name="familia"><summary>${nome}</summary>${fs.map((f) => `<a href="#/${f.id}" data-id="${f.id}">${f.menu}</a>`).join('')}</details>`).join('');
  el('menu-lista').innerHTML = familias.map(([nome, fs]) => `<optgroup label="${nome}">${fs.map((f) => `<option value="${f.id}">${f.menu}</option>`).join('')}</optgroup>`).join('');
  el('menu-lista').onchange = (e) => { location.hash = `#/${e.target.value}`; };
}
export function marcarMenu(id) {
  const i = itens.findIndex((f) => f.id === id), ligar = (f, rotulo, seta) => (f ? `<a class="botao" href="#/${f.id}"><small>${rotulo}</small>${seta(f.menu)}</a>` : '<span></span>');
  document.title = `${itens[i].nome} — ${tituloDaPagina}`;
  el('vizinhos').innerHTML = ligar(itens[i - 1], 'Anterior', (t) => `← ${t}`) + ligar(itens[i + 1], 'Próximo', (t) => `${t} →`);
  el('menu-lista').value = id;
  for (const d of el('menu-itens').children) d.open = false;
  for (const a of el('menu-itens').querySelectorAll('a')) {
    a.toggleAttribute('aria-current', a.dataset.id === id);
    if (a.dataset.id === id) { a.setAttribute('aria-current', 'page'); a.parentElement.open = true; }
  }
}

/** Traz o circuito para a tela se ele estiver fora dela. */
export function mostrarCircuito() {
  const palco = document.querySelector('.palco'), { top } = palco.getBoundingClientRect();
  if (top < 0 || top > innerHeight * 0.4) palco.scrollIntoView({ block: 'start' });
}

// ---------- missão da trilha: ?missao=<id> ----------
const missao = typeof location === 'undefined' ? null : MISSOES.find((m) => m.pagina !== 'aprender' && m.id === new URLSearchParams(location.search).get('missao')) ?? null;
export const emMissao = (ficha) => missao?.ficha === ficha.id;
/** Tarefas da ficha; durante uma missão da trilha, só a dela. */
export const desafioDe = (ficha) => (emMissao(ficha) ? [{ ...ficha.desafio[missao.etapa], ...(missao.erro ? { erro: missao.erro } : {}) }] : ficha.desafio);
/** Ajusta a faixa da tarefa quando ela pertence à trilha. */
function mostrarMissao(etapa, acertou) {
  const aqui = decodeURIComponent(location.hash).replace(/^#\/?/, '').split(/[/?]/)[0] === missao.ficha, prox = seguinte(missao);
  if (etapa >= 0 && aqui && acertou) concluir(missao);
  if (etapa >= 0 && !aqui) return; // desafio próprio de outro componente
  el('tarefa').hidden = false;
  el('tarefa').classList.toggle('certa', aqui && !!acertou);
  el('tarefa-numero').textContent = `Missão ${MISSOES.indexOf(missao) + 1} de ${MISSOES.length}`;
  el('tarefa-encerrar').textContent = 'Ver a trilha';
  el('tarefa-encerrar').onclick = () => { location.href = '../aprender/index.html'; };
  if (!aqui) {
    el('tarefa-pedido').textContent = missao.titulo; el('tarefa-retorno').textContent = 'Você está vendo outro componente.';
    el('tarefa-seguir').hidden = false; el('tarefa-seguir').textContent = 'Voltar à missão'; el('tarefa-seguir').onclick = () => { location.href = urlMissao(missao); };
    return;
  }
  el('tarefa-seguir').hidden = !acertou && !lerProgresso().has(missao.id); // concluída, continua à mão enquanto o aluno explora
  el('tarefa-seguir').textContent = prox ? 'Próxima missão →' : 'Concluir a trilha →';
  el('tarefa-seguir').onclick = () => { location.href = prox ? urlMissao(prox) : '../aprender/index.html'; };
}

/** Mostra as tarefas e o retorno. `preparar(i)` inicia a tarefa i; etapa -1 = ainda não começou. */
export function mostrarDesafio(dados) {
  mostrarTarefa(dados);
  if (missao) mostrarMissao(dados.etapa, dados.acertou);
}
function mostrarTarefa({ passos, etapa, acertou, retorno, preparar, encerrar }) {
  el('desafio-passos').innerHTML = passos.map((p, i) => `<li class="${i < etapa || (i === etapa && acertou) ? 'feito' : i === etapa ? 'agora' : ''}"></li>`).join('');
  passos.forEach((p, i) => { el('desafio-passos').children[i].textContent = p.pedido; });
  if (el('desafio-retorno').textContent !== retorno) el('desafio-retorno').textContent = retorno;
  const comecou = etapa >= 0, ultimo = etapa === passos.length - 1, botao = el('desafio-botao');
  botao.hidden = comecou && !acertou;
  botao.textContent = !comecou ? 'Começar' : ultimo ? 'Refazer o desafio' : 'Próxima tarefa';
  const seguir = () => { preparar(!comecou || ultimo ? 0 : etapa + 1); mostrarCircuito(); };
  botao.onclick = seguir;
  // a tarefa em andamento acompanha o circuito, onde quer que o quadro Desafio esteja
  el('tarefa').hidden = !comecou;
  if (!comecou) return;
  el('tarefa').classList.toggle('certa', !!acertou);
  el('tarefa-numero').textContent = `Tarefa ${etapa + 1} de ${passos.length}`;
  el('tarefa-pedido').textContent = passos[etapa].pedido;
  el('tarefa-retorno').textContent = retorno;
  el('tarefa-seguir').textContent = 'Próxima tarefa'; el('tarefa-encerrar').textContent = 'Encerrar';
  el('tarefa-seguir').hidden = !acertou || ultimo;
  el('tarefa-seguir').onclick = seguir;
  el('tarefa-encerrar').onclick = encerrar;
}
