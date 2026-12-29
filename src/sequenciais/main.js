// Página dos circuitos sequenciais: liga catálogo, sessão (clock) e desenho.
import { criarSessao } from '../nucleo/sessao.js';
import { CATALOGO_SEQ, fichaSeq, estadoDe } from '../componentes/catalogo-sequencial.js';
import { iniciarAparencia, iniciarApresentacao } from '../ui/aparencia.js';
import { desenharCircuito, pintarCircuito, ligarEntradas } from '../ui/desenho.js';
import { desenhoSimbolo } from '../ui/desenho-memoria.js';
import { svgTempo } from '../ui/tempo.js';
import { controleDeZoom, zoomDoCircuito } from '../ui/zoom.js';
import { el, quadroEstreito, htmlTextos, montarMenu, marcarMenu, mostrarDesafio, desafioDe, emMissao } from '../ui/comum.js';

const INICIAL = 'latch-sr-nor';
const zoom = zoomDoCircuito(el('quadro'), el('zoom'));
const estado = { ficha: null, visao: 'simbolo', sessao: null, desenho: null, etapa: -1, mexeu: false, feito: false, relogio: null };
const zoomTempo = controleDeZoom(el('zoom-tempo'), { nome: 'diagrama temporal', max: 200, aoMudar: () => { if (estado.sessao) desenharTempo(); } });
zoomTempo.definir(100);
const bit = (v) => (v === 1 ? 1 : 0); // X não cabe no endereço
const numeroDe = (ficha, v) => parseInt(ficha.bits.map((b) => bit(v[b])).join(''), 2);

// ---------- endereço: #/ff-d/dentro?D=1&CK=0&Q=1 ou #/contador-modulo?mod=6&CK=0&Q=3 ----------
function lerEndereco() {
  const [caminho, busca = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const [id, visao] = caminho.split('/'), params = new URLSearchParams(busca);
  const ficha = fichaSeq(id, (p) => params.get(p)) ?? fichaSeq(INICIAL), { entradas } = ficha.circuito;
  const informadas = entradas.some((e) => params.has(e)), q = Number(params.get('Q'));
  return {
    ficha, visao: ficha.umaVisao || visao === 'dentro' ? 'dentro' : 'simbolo',
    entradas: informadas ? Object.fromEntries(entradas.map((e) => [e, params.get(e) === '1' ? 1 : 0])) : ficha.inicial,
    mestre: fioMestre(ficha) && params.has('Qm') ? { [fioMestre(ficha)]: params.get('Qm') === '1' ? 1 : 0 } : {},
    q: Number.isInteger(q) && q > 0 && q < limite(ficha) ? q : 0,
  };
}
const limite = (ficha) => (ficha.opcoes?.param === 'mod' ? ficha.opcao : 2 ** ficha.bits.length);
function gravarEndereco() {
  const { ficha, visao, sessao } = estado;
  const params = new URLSearchParams({ ...(ficha.opcoes ? { [ficha.opcoes.param]: ficha.opcao } : {}), ...sessao.entradas, Q: numeroDe(ficha, sessao.valores) });
  if (fioMestre(ficha) && sessao.entradas.CK) params.set('Qm', bit(sessao.valores[fioMestre(ficha)]));
  try { history.replaceState(null, '', `#/${ficha.id}${visao === 'dentro' && !ficha.umaVisao ? '/dentro' : ''}?${params}`); } catch { /* endereço é só conveniência */ }
}

// ---------- montagem ----------
const novaSessao = (entradas, q = 0, mestre = {}) => { estado.sessao = criarSessao(estado.ficha.circuito, entradas, { ...estadoDe(estado.ficha, q), ...mestre }); };
/** Nos que mudam na descida, com CK = 1 o mestre pode já ter um bit diferente de Q. */
const fioMestre = (ficha) => (ficha.borda !== 'descida' ? null : ficha.id === 'ff-t' ? 'jk.Qm' : 'Qm');
/** Tecla de cada entrada: a letra do rótulo (S' também atende por S). */
const teclaDe = (e) => /^([A-Z])n?$/.exec(e)?.[1];

function montar() {
  const { ficha, visao } = estado, dentro = visao === 'dentro', temClock = ficha.circuito.entradas.includes('CK');
  el('nome').textContent = ficha.nome;
  el('expressao').innerHTML = `<span>${ficha.expressao}</span>`;
  el('expressao').setAttribute('aria-label', ficha.expressaoFalada);
  el('ficha').innerHTML = htmlTextos(ficha.textos);
  marcarMenu(ficha.id);

  el('abas').hidden = !!ficha.umaVisao;
  el('aba-dentro').textContent = `Por dentro do ${ficha.borda ? 'flip\u2011flop' : 'latch'}`;
  for (const b of el('abas').children) {
    b.setAttribute('aria-selected', b.dataset.visao === visao);
    b.tabIndex = b.dataset.visao === visao ? 0 : -1;
  }
  const { opcoes } = ficha, poucas = opcoes && opcoes.valores.length <= 4;
  el('tamanhos').hidden = !poucas;
  el('tamanhos').innerHTML = poucas ? opcoes.valores.map((n) => `<button data-opcao="${n}" aria-pressed="${n === ficha.opcao}">${opcoes.texto(n)}</button>`).join('') : '';
  el('opcao').hidden = !opcoes || poucas;
  if (opcoes && !poucas) { el('opcao').innerHTML = opcoes.valores.map((n) => `<option value="${n}">${opcoes.texto(n)}</option>`).join(''); el('opcao').value = ficha.opcao; el('opcao').setAttribute('aria-label', opcoes.rotulo); }

  document.querySelectorAll('[data-clock]').forEach((n) => { n.hidden = !temClock; });
  el('soltar').hidden = !ficha.soltar;
  if (ficha.soltar) {
    el('soltar').textContent = ficha.soltar.rotulo;
    el('soltar').title = `Disponível quando ${Object.entries(ficha.soltar.quando).map(([k, x]) => `${ficha.rotulos[k] ?? k} = ${x}`).join(' e ')}`;
  }
  el('realimentacao').hidden = !(dentro && ficha.circuito.memoria);

  estado.estreito = quadroEstreito();
  estado.desenho = dentro ? ficha.dentro(estado.estreito) : desenhoSimbolo(ficha.circuito, ficha.rotulos, ficha.borda);
  el('quadro').setAttribute('aria-labelledby', ficha.umaVisao ? 'nome' : `aba-${visao}`);
  el('quadro').innerHTML = desenharCircuito(estado.desenho, { titulo: dentro ? `${ficha.nome} por dentro` : `Símbolo: ${ficha.nome}`, rotulos: ficha.rotulos });
  zoom.desenho(estado.desenho.caixa, `${ficha.id}/${ficha.opcao}/${visao}`);
  ligarEntradas(el('quadro').firstElementChild, alternar, abrirBloco);
  const letras = ficha.circuito.entradas.map(teclaDe).filter(Boolean);
  el('dica-teclas').textContent = letras.length || temClock ? ` Teclado: ${[...letras, ...(temClock ? ['C (clock)'] : [])].join(', ')}.` : '';
  el('dica-blocos').textContent = estado.desenho.blocos.some((b) => b.ficha) ? ' e nos blocos' : '';

  el('titulo-tabela').textContent = ficha.familia === 'Latches' || ficha.familia === 'Flip-flops' ? 'Tabela característica' : 'Tabela de estados';
  el('legenda-latch').hidden = !ficha.nivel;
  el('legenda-borda').hidden = !ficha.borda;
  el('legenda-borda').textContent = `${ficha.borda === 'subida' ? '↑' : '↓'} borda de ${ficha.borda}: momento da captura`;
  el('tabela').innerHTML = htmlTabela(ficha.tabela);
  el('tabela').classList.toggle('por-extenso', ficha.id === 'nivel-borda');
  const usa = (s) => JSON.stringify([ficha.tabela.colunas, ficha.tabela.linhas.map((l) => l.celulas), ficha.excitacao]).includes(s);
  el('nota-tabela').textContent = [usa('"Qa') && 'Qa: valor atual.', 'Qf: valor futuro.', usa('"–"') && '–: tanto faz.', usa('"*"') && '*: erro lógico.'].filter(Boolean).join(' ');
  el('nota-tabela').hidden = ficha.id === 'nivel-borda';
  el('bloco-excitacao').hidden = !ficha.excitacao;
  if (ficha.excitacao) el('excitacao').innerHTML = htmlTabela({ ...ficha.excitacao, linhas: ficha.excitacao.linhas.map((celulas) => ({ celulas })) });
  atualizar(false);
}
function htmlTabela({ colunas, div, linhas }) {
  const classe = (i) => (i === div ? ' class="div"' : '');
  return `<thead><tr>${colunas.map((c, i) => `<th scope="col"${classe(i)}>${c}</th>`).join('')}</tr></thead><tbody>${linhas.map((l, i) => {
    const usavel = l.quando || l.estado !== undefined;
    return `<tr data-linha="${i}"${usavel ? '' : ' class="parada"'}>${l.celulas.map((c, j) => `<td${classe(j)}>${!j && usavel ? `<button aria-label="${l.quando ? 'Usar as entradas da' : 'Começar no estado da'} linha ${i + 1}">${c}</button>` : c}</td>`).join('')}</tr>`;
  }).join('')}</tbody>`;
}

// ---------- atualização (a cada acontecimento) ----------
function atualizar(animar = true) {
  const { ficha, sessao, desenho, visao } = estado, v = sessao.valores;
  const mudou = new Set(animar ? Object.keys(v).filter((f) => sessao.antes[f] !== v[f]) : []);
  pintarCircuito(el('quadro').firstElementChild, desenho, v, { mudou });
  el('leitura').innerHTML = ficha.leitura(v, sessao);

  const marcar = (tabela, vale) => { for (const tr of tabela.tBodies[0]?.rows ?? []) {
    const atual = vale(tr.dataset.linha);
    tr.classList.toggle('atual', atual); tr.toggleAttribute('aria-current', atual);
    if (atual && tabela === el('tabela')) mostrarLinha(tr);
  } };
  const q = numeroDe(ficha, v), certo = ficha.bits.every((b) => v[b] !== 'X');
  marcar(el('tabela'), (i) => { const l = ficha.tabela.linhas[i]; return l.quando ? Object.entries(l.quando).every(([k, x]) => v[k] === x) : l.estado !== undefined && certo && l.estado === q; });
  if (ficha.excitacao) marcar(el('excitacao'), (i) => { const [a, f] = ficha.excitacao.linhas[i]; return sessao.evento?.borda === ficha.borda && sessao.antes.Q === a && v.Q === f; });

  const ler = (x) => ficha.bits.map((b) => x[b]).join('');
  for (const [id, x] of [['estado-antes', sessao.antes], ['estado-agora', v]]) {
    el(id).innerHTML = [...ler(x)].map((b) => `<b data-v="${b}">${b}</b>`).join('');
  }
  el('pulsos').textContent = `${Math.min(sessao.bordas.subida, sessao.bordas.descida)}`;
  if (ficha.soltar) el('soltar').disabled = !Object.entries(ficha.soltar.quando).every(([k, x]) => sessao.entradas[k] === x);
  desenharTempo();

  const atual = desafioDe(ficha)[estado.etapa];
  if (atual && estado.mexeu && !estado.feito) estado.feito = !!atual.certo(v, sessao);
  mostrarDesafio({ passos: desafioDe(ficha), etapa: estado.etapa, acertou: estado.feito, preparar: prepararEtapa, encerrar: () => { Object.assign(estado, { etapa: -1, feito: false }); atualizar(false); },
    retorno: !atual ? 'O circuito é preparado para cada tarefa, e a resposta aparece na hora.' : estado.feito ? `Certo! ${atual.acerto}` : estado.mexeu ? atual.erro?.(v, sessao) ?? `Ainda falta. Dica: ${atual.dica}` : 'Use as entradas e o clock para tentar.' });
  if (!estado.relogio) gravarEndereco();
}
function desenharTempo() {
  const { ficha, sessao } = estado, caixa = el('tempo');
  const sinais = ficha.sinais.map((s) => ({ ...s, nome: s.nome ?? ficha.rotulos[s.net] ?? s.net }));
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) * (document.documentElement.hasAttribute('data-apresentar') ? 0.72 : 1) * zoomTempo.fator; // na TV, o circuito fica com o espaço
  caixa.innerHTML = svgTempo(sinais, sessao.amostras, { largura: Math.max(200, caixa.clientWidth), rem, borda: ficha.borda, nivel: ficha.nivel })
    + (sessao.amostras.length === 1 ? `<p class="nota convite">Mude uma entrada${ficha.circuito.entradas.includes('CK') ? ' ou o clock' : ''}: cada mudança vira uma coluna aqui.</p>` : '');
}
/** Rola só a caixa da tabela, nunca a página. */
function mostrarLinha(tr) {
  const caixa = el('caixa-tabela'), alto = tr.offsetTop - el('tabela').tHead.offsetHeight;
  if (alto < caixa.scrollTop || tr.offsetTop + tr.offsetHeight > caixa.scrollTop + caixa.clientHeight) caixa.scrollTop = alto - caixa.clientHeight / 3;
}

// ---------- ações ----------
function mudar(novas) { estado.mexeu = true; estado.sessao.mudar(novas); atualizar(); }
function alternar(nome) { mudar({ [nome]: estado.sessao.entradas[nome] ? 0 : 1 }); }
function reiniciar(q = 0) {
  parar();
  const passo = desafioDe(estado.ficha)[estado.etapa];
  if (passo) return prepararEtapa(estado.etapa);
  novaSessao(estado.ficha.inicial, q);
  estado.mexeu = false;
  atualizar(false);
}
function parar() {
  clearInterval(estado.relogio);
  estado.relogio = null;
  el('iniciar').textContent = '▶ Iniciar';
  el('leitura').setAttribute('aria-live', 'polite');
}
function iniciar() {
  parar();
  el('iniciar').textContent = '❚❚ Pausar';
  el('leitura').setAttribute('aria-live', 'off'); // o leitor de tela não acompanharia
  estado.relogio = setInterval(() => alternar('CK'), 500 / Number(el('frequencia').value));
}
function trocarVisao(visao) { estado.visao = visao; montar(); }
/** Abre o bloco com o que ele recebe e guarda agora. O símbolo abre a visão interna. */
function abrirBloco(id) {
  if (id === 'simbolo') return trocarVisao('dentro');
  const b = estado.ficha.circuito.portas.find((p) => p.id === id), v = estado.sessao.valores;
  const params = new URLSearchParams(Object.entries(b.entradas).map(([pino, fio]) => [pino, bit(v[fio])]));
  if (b.pagina) { parar(); gravarEndereco(); location.href = `../${b.pagina}/index.html#/${b.ficha}?${params}`; return; }
  params.set('Q', bit(v[b.saidas.Q]));
  if (v.CK && `${id}.Qm` in v) params.set('Qm', bit(v[`${id}.Qm`]));
  parar(); gravarEndereco();
  location.hash = `#/${b.ficha}${b.ficha.startsWith('ff-') ? '/dentro' : ''}?${params}`;
}
/** Percorre o laço: Q entra na outra porta, e Q' volta. */
function seguirRealimentacao() {
  const { ficha, sessao: { valores: v }, desenho } = estado, svg = el('quadro').firstElementChild;
  desenho.fios.forEach((f, i) => {
    const pulso = svg.querySelector(`[data-pulso="${i}"]`);
    pulso.classList.remove('vai');
    if (f.net !== 'Q' && f.net !== 'nQ') return;
    pulso.style.setProperty('--ordem', f.net === 'Q' ? 0 : 3);
    pulso.getBoundingClientRect(); pulso.classList.add('vai');
  });
  const tipo = ficha.circuito.portas.find((p) => p.id === 'n1').tipo, seguro = v.Q !== 'X' && v.nQ !== 'X' && v.Q !== v.nQ;
  el('leitura').innerHTML = seguro ? `<b>Q = ${v.Q}</b> entra na ${tipo} de baixo, que responde <b>Q' = ${v.nQ}</b>. Q' volta para a ${tipo} de cima, que responde <b>Q = ${v.Q}</b>. Um valor sustenta o outro: é assim que o bit fica guardado.`
    : `Aqui o laço não guarda um bit: Q = ${v.Q} e Q' = ${v.nQ} não são opostos. Leve o latch a um estado válido primeiro.`;
}
function prepararEtapa(etapa) {
  parar();
  const { ficha } = estado, passo = desafioDe(ficha)[etapa];
  Object.assign(estado, { etapa, mexeu: false, feito: false, visao: passo.visao ?? (ficha.umaVisao ? 'dentro' : estado.visao) });
  novaSessao(passo.inicial, passo.estado);
  montar();
}
function trocarOpcao(n) { parar(); location.hash = `#/${estado.ficha.id}?${estado.ficha.opcoes.param}=${n}`; }

// ---------- eventos ----------
el('abas').addEventListener('click', (e) => { const v = e.target.closest('button')?.dataset.visao; if (v) trocarVisao(v); });
el('abas').addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  trocarVisao(estado.visao === 'simbolo' ? 'dentro' : 'simbolo');
  el('abas').querySelector('[aria-selected="true"]').focus();
});
el('tamanhos').addEventListener('click', (e) => { const n = e.target.closest('button')?.dataset.opcao; if (n) trocarOpcao(n); });
el('opcao').onchange = (e) => trocarOpcao(e.target.value);
el('iniciar').onclick = () => (estado.relogio ? parar() || gravarEndereco() : iniciar());
el('frequencia').onchange = () => { if (estado.relogio) iniciar(); };
el('borda').onclick = () => { parar(); alternar('CK'); };
el('pulso').onclick = () => {
  parar();
  estado.mexeu = true;
  // nos sensíveis a nível, a borda a que se deve a mudança não é única: fica a última
  estado.sessao.pulso(estado.ficha.borda, atualizar);
  atualizar();
};
el('reiniciar').onclick = () => reiniciar();
el('soltar').onclick = () => mudar(estado.ficha.soltar.para);
el('realimentacao').onclick = seguirRealimentacao;
el('tabela').addEventListener('click', (e) => {
  const l = estado.ficha.tabela.linhas[e.target.closest('tr')?.dataset.linha];
  if (l?.quando) mudar(l.quando);
  else if (l?.estado !== undefined && emMissao(estado.ficha)) { // na trilha, a tarefa continua valendo a partir do estado escolhido
    parar(); novaSessao(estado.ficha.inicial, l.estado);
    Object.assign(estado, { etapa: 0, mexeu: true, feito: false }); atualizar(false);
  } else if (l?.estado !== undefined) { Object.assign(estado, { etapa: -1, feito: false }); reiniciar(l.estado); }
});
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.target.closest?.('select, input, textarea')) return;
  const tecla = e.key.toUpperCase(), { entradas } = estado.ficha.circuito;
  if (tecla === 'C' && entradas.includes('CK')) return alternar('CK');
  const nome = entradas.find((n) => teclaDe(n) === tecla);
  if (nome) alternar(nome);
});
document.addEventListener('visibilitychange', () => { if (document.hidden && estado.relogio) { parar(); gravarEndereco(); } });
function abrirEndereco() {
  parar();
  const { ficha, visao, entradas, q, mestre } = lerEndereco();
  Object.assign(estado, { ficha, visao, etapa: -1, mexeu: false, feito: false });
  novaSessao(entradas, q, mestre);
  montar();
  if (emMissao(ficha)) prepararEtapa(0);
}
window.addEventListener('hashchange', abrirEndereco);

iniciarAparencia();
iniciarApresentacao();
montarMenu(CATALOGO_SEQ);
abrirEndereco();
new ResizeObserver(() => { if (quadroEstreito() !== estado.estreito) montar(); }).observe(el('quadro'));
new ResizeObserver(desenharTempo).observe(el('tempo'));
