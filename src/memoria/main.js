// Página da memória: liga o modelo (nucleo/memoria.js) ao desenho, à tabela e aos comandos.
// O conteúdo vale para a página inteira: trocar de tópico não apaga nada.
import { criarMemoria, criarUso, redimensionar, capacidade, LIMITES, PASSOS } from '../nucleo/memoria.js';
import { formatar, lerNumero, BASES } from '../nucleo/numeros.js';
import { criarPar, PASSO_MS, LIMIAR } from '../nucleo/celulas.js';
import { criarSessao } from '../nucleo/sessao.js';
import { CATALOGO_MEM, topico, C_CELULA, saidaDaCelula } from '../componentes/catalogo-memoria.js';
import { EXEMPLOS } from '../componentes/exemplos-memoria.js';
import { iniciarAparencia, iniciarApresentacao } from '../ui/aparencia.js';
import { desenharCircuito, pintarCircuito, ligarEntradas } from '../ui/desenho.js';
import { desenhoMemoria, valoresMemoria, janelaDe } from '../ui/desenho-matriz.js';
import { desenhoCelula, desenhoPar } from '../ui/desenho-celulas.js';
import { zoomDoCircuito } from '../ui/zoom.js';
import { el, quadroEstreito, htmlTextos, montarMenu, marcarMenu, mostrarCircuito, mostrarDesafio, desafioDe, emMissao } from '../ui/comum.js';
import { NOMES_PASSOS, PARTES, frasePasso, fraseCelula, frasePar } from './textos.js';

const PRONTAS = [[16, 8], [32, 8], [64, 8], [128, 8], [256, 8], [16, 16], [32, 16], [64, 16]];
/** O campo aceita decimal ou hexa; em binário, os bits ao lado já são o número. */
const baseCampo = () => (estado.base === 'hex' ? 'hex' : 'dec');
const RITMO = 1100, RITMO_PAR = 600;
const zoom = zoomDoCircuito(el('quadro'), el('zoom'));
const uso = criarUso(criarMemoria());
const estado = { t: null, op: 'WRITE', endereco: 2, dado: 7, base: 'bin', exemplo: '', metade: 'baixa', desenho: null, estreito: false, valores: {}, inicio: 0,
  celula: null, par: criarPar(), relogio: null, etapa: -1, mexeu: false, feito: false, erros: {}, frase: '' };
const plural = (n, um, varios) => `${String(n).replace('.', ',')} ${n > 1 || n === 0 ? varios : um}`;
const nEnd = () => Math.log2(uso.memoria.posicoes);
const bitDe = (x, i) => Math.floor(x / 2 ** i) % 2;

// ---------- endereço e sessão: #/por-dentro?n=16&bits=8&e=3&base=bin&ex=mensagem ----------
let temSessao = false;
function lerEndereco() {
  const [id, busca = ''] = location.hash.replace(/^#\/?/, '').split('?'), params = new URLSearchParams(busca);
  estado.t = topico(id) ?? CATALOGO_MEM[0];
  // Entrada antiga do histórico (Voltar, recarregar): o conteúdo da sessão vale mais que o do endereço.
  if (history.state?.lad && temSessao) for (const k of ['n', 'bits', 'ex']) params.delete(k);
  temSessao = true;
  const n = Number(params.get('n') ?? uso.memoria.posicoes), bits = Number(params.get('bits') ?? uso.memoria.bits);
  if ((n !== uso.memoria.posicoes || bits !== uso.memoria.bits) && LIMITES.posicoes.includes(n) && Number.isInteger(bits) && bits >= LIMITES.bitsMin && bits <= LIMITES.bitsMax) uso.trocar(redimensionar(uso.memoria, n, bits).memoria);
  const ex = params.get('ex');
  if (ex && ex !== estado.exemplo && EXEMPLOS.some((x) => x.id === ex)) carregar(ex);
  if (params.has('base') && BASES[params.get('base')]) estado.base = params.get('base');
  if (params.has('op')) estado.op = params.get('op') === 'ler' ? 'READ' : 'WRITE';
  for (const [campo, chave] of [['endereco', 'e'], ['dado', 'd']]) if (/^\d+$/.test(params.get(chave) ?? '')) estado[campo] = Number(params.get(chave));
  ajustarCampos();
  if (estado.t.cena === 'celula' && (!estado.celula || busca)) novaCelula(Object.fromEntries(C_CELULA.entradas.map((e) => [e, params.get(e) === '1' ? 1 : 0])), params.get('Q') === '1' ? 1 : 0);
}
function gravarEndereco() {
  const { t } = estado, p = new URLSearchParams();
  if (t.cena === 'memoria') {
    p.set('n', uso.memoria.posicoes); p.set('bits', uso.memoria.bits); p.set('e', estado.endereco); p.set('base', estado.base);
    p.set('op', estado.op === 'READ' ? 'ler' : 'escrever'); if (estado.op === 'WRITE') p.set('d', estado.dado);
    if (estado.exemplo) p.set('ex', estado.exemplo);
  } else if (t.cena === 'celula') for (const [k, x] of Object.entries({ ...estado.celula.entradas, Q: estado.celula.valores.Q === 1 ? 1 : 0 })) p.set(k, x);
  try { history.replaceState({ lad: 1 }, '', `#/${t.id}${p.size ? `?${p}` : ''}`); } catch { /* endereço é só conveniência */ }
  const q = uso.quadro; // operação no meio não conta: vale a memória de antes
  const [m, regs] = uso.concluida ? [{ ...uso.memoria, dados: q.dados }, { mar: q.mar, mdr: q.mdr }] : [uso.memoria, uso.regs];
  try { sessionStorage.setItem('lad.memoria', JSON.stringify({ ...m, regs, exemplo: estado.exemplo })); } catch { /* sem armazenamento: vale só nesta página */ }
}
/** Ao recarregar ou voltar de outro laboratório, o conteúdo continua lá. */
function recuperar() {
  try {
    const s = JSON.parse(sessionStorage.getItem('lad.memoria'));
    if (!s) return;
    const m = criarMemoria(s.posicoes, s.bits, s.dados.map((v) => (Number.isInteger(v) && v >= 0 ? v : 0)));
    uso.memoria = m; uso.regs = { mar: s.regs.mar % m.posicoes, mdr: s.regs.mdr % 2 ** m.bits };
    estado.exemplo = EXEMPLOS.some((x) => x.id === s.exemplo) ? s.exemplo : '';
    temSessao = true;
  } catch { /* guardado inválido: começa do zero */ }
}
function ajustarCampos() { estado.endereco %= uso.memoria.posicoes; estado.dado %= 2 ** uso.memoria.bits; estado.erros = {}; }
function novaCelula(entradas, Q) { estado.celula = criarSessao(C_CELULA, entradas, { Q }); }

// ---------- montagem ----------
function montar() {
  const { t } = estado;
  el('nome').textContent = t.nome; el('expressao').textContent = t.expressao; el('expressao').hidden = t.cena === 'memoria';
  el('ficha').innerHTML = htmlTextos(t.textos);
  marcarMenu(t.id);
  if (!el('vizinhos').lastElementChild.matches('a')) el('vizinhos').lastElementChild.outerHTML = `<a class="botao" href="${linkNeander()}"><small>Depois da memória</small>Neander →</a>`;
  document.querySelectorAll('[data-cena]').forEach((n) => { n.hidden = n.dataset.cena !== t.cena; });
  if (t.cena !== 'memoria') { el('personalizar').hidden = true; el('aviso').hidden = true; }
  estado.frase = ''; estado.valores = {};
  desenhar();
  if (t.cena === 'memoria') { montarTabela(); mostrarCapacidade(); montarCampos(); } else montarComparacao(t.tabela);
  atualizar(false);
}
function desenhar() {
  const { t } = estado, m = uso.memoria, estreito = estado.estreito = quadroEstreito();
  estado.inicio = janelaDe(estado.endereco);
  el('metades').hidden = !(t.cena === 'memoria' && t.dentro && estreito && m.bits > 8);
  el('metades').innerHTML = [['alta', `Bits ${m.bits - 1} a 8`], ['baixa', 'Bits 7 a 0']].map(([k, n]) => `<button data-metade="${k}" aria-pressed="${estado.metade === k}">${n}</button>`).join('');
  estado.desenho = t.cena === 'par' ? desenhoPar(estreito) : t.cena === 'celula' ? desenhoCelula(C_CELULA)
    : desenhoMemoria({ ...m, inicio: estado.inicio, dentro: !!t.dentro, estreito, metade: estado.metade });
  el('quadro').innerHTML = desenharCircuito(estado.desenho, { titulo: t.nome, rotulos: { Saida: 'Saída' } });
  zoom.desenho(estado.desenho.caixa, `${t.id}/${m.posicoes}/${m.bits}`);
  const svg = el('quadro').firstElementChild;
  ligarEntradas(svg, (n) => mudarCelula({ [n]: estado.celula.entradas[n] ? 0 : 1 }), abrirBloco);
  svg.querySelector('[data-celula], [data-endereco]')?.setAttribute('tabindex', '0');
}
const notaDe = (i, dados) => {
  const ex = EXEMPLOS.find((x) => x.id === estado.exemplo);
  return ex && dados[i] === ((ex.gerar()[i] ?? 0)) ? ex.nota(i) : '';
};
function montarTabela() {
  const m = uso.memoria, dados = uso.quadro.dados, ex = EXEMPLOS.find((x) => x.id === estado.exemplo);
  el('titulo-tabela').textContent = 'Conteúdo da memória';
  el('tabela').className = `tabela conteudo-mem${m.bits > 8 && estado.base === 'bin' ? ' longa' : ''}`;
  el('tabela').innerHTML = `<thead><tr><th scope="col">Endereço</th><th scope="col">Hex</th><th scope="col" class="div">Conteúdo</th></tr></thead><tbody>${dados.map((v, i) => {
    const nome = formatar(i, nEnd(), 'bin');
    return `<tr data-linha="${i}"><td><button aria-label="Selecionar o endereço ${nome}">${nome}</button></td><td>${formatar(i, nEnd(), 'hex')}</td><td class="div"><span>${formatar(v, m.bits, estado.base)}</span><small>${notaDe(i, dados)}</small></td></tr>`;
  }).join('')}</tbody>`;
  el('tabela').dataset.dados = '';
  tabelaDados = [...dados];
  el('nota-tabela').textContent = ex ? ex.texto : 'Clique em uma linha para escolher o endereço. O conteúdo só muda com Escrever.';
  if (ex?.id === 'programa') el('nota-tabela').insertAdjacentHTML('beforeend', ` <a href="${linkNeander()}">Veja um programa assim rodando no Neander</a>.`);
  el('exemplo').value = estado.exemplo;
}
const linkNeander = () => document.querySelector('#ponte .botao').getAttribute('href');
let tabelaDados = [];
function montarComparacao({ titulo, colunas, linhas, quando, nota = '' }) {
  el('titulo-tabela').textContent = titulo;
  el('tabela').className = `tabela por-extenso${quando ? '' : ' comparacao'}`;
  el('tabela').innerHTML = `<thead><tr>${colunas.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${linhas.map((l, i) => `<tr data-linha="${i}"${quando ? '' : ' class="parada"'}>${l.map((c, j) =>
    (!quando && !j ? `<th scope="row">${c}</th>` : `<td>${quando && !j ? `<button aria-label="Usar as entradas da linha ${i + 1}">${c}</button>` : c}</td>`)).join('')}</tr>`).join('')}</tbody>`;
  el('nota-tabela').textContent = nota;
}
function mostrarCapacidade() {
  const m = uso.memoria, c = capacidade(m), chave = `${m.posicoes}x${m.bits}`, pronta = PRONTAS.some(([p, b]) => `${p}x${b}` === chave);
  const op = (p, b) => `<option value="${p}x${b}">${p} × ${b} ${b === 1 ? 'bit' : 'bits'}</option>`;
  el('capacidade').innerHTML = `${pronta ? '' : op(m.posicoes, m.bits)}${PRONTAS.map(([p, b]) => op(p, b)).join('')}<option value="outra">Personalizado…</option>`;
  el('capacidade').value = chave;
  el('conta-capacidade').innerHTML = `${m.posicoes} posições × ${plural(m.bits, 'bit', 'bits')} = <b>${plural(c.total, 'bit', 'bits')}</b> = <b>${plural(c.bytes, 'byte', 'bytes')}</b>`;
  el('conta-endereco').innerHTML = `São ${m.posicoes} endereços, de 0 a ${m.posicoes - 1}. Para numerá-los ${c.endereco === 1 ? 'basta' : 'bastam'} <b>${plural(c.endereco, 'bit', 'bits')}</b>, porque 2<sup>${c.endereco}</sup> = ${m.posicoes}.`;
}

// ---------- campos de endereço e dado ----------
const CAMPOS = { endereco: nEnd, dado: () => uso.memoria.bits };
function montarCampos() {
  for (const [campo, bits] of Object.entries(CAMPOS)) {
    const n = bits();
    el(`${campo}-bits`).innerHTML = Array.from({ length: n }, (_, i) => `<button type="button" data-bit="${n - 1 - i}" aria-label="Bit ${n - 1 - i}"></button>`).join('');
    el(`${campo}-bits`).style.setProperty('--n', Math.min(8, n));
  }
  mostrarCampos();
}
function mostrarCampos(exceto) {
  for (const [campo, bits] of Object.entries(CAMPOS)) {
    const v = estado[campo], n = bits(), erro = estado.erros[campo], outra = baseCampo() === 'hex' ? 'dec' : 'hex';
    if (campo !== exceto && !erro) el(campo).value = formatar(v, n, baseCampo());
    el(campo).size = 5;
    el(campo).inputMode = baseCampo() === 'hex' ? 'text' : 'numeric';
    el(campo).setAttribute('aria-invalid', !!erro);
    el(`${campo}-nota`).textContent = erro ?? `= ${formatar(v, n, outra)} em ${outra === 'hex' ? 'hexa' : 'decimal'}`;
    el(`campo-${campo}`).querySelector('i').textContent = baseCampo() === 'hex' ? '(hexa)' : '(decimal)';
    el(`campo-${campo}`).classList.toggle('com-erro', !!erro);
    for (const b of el(`${campo}-bits`).children) { const x = bitDe(v, Number(b.dataset.bit)); b.textContent = x; b.dataset.v = x; b.setAttribute('aria-pressed', x === 1); }
  }
  const ler = estado.op === 'READ';
  el('campo-dado').hidden = ler;
  for (const b of el('operacao').querySelectorAll('[data-op]')) b.setAttribute('aria-pressed', b.dataset.op === estado.op);
  el('executar').textContent = estado.relogio ? '❚❚ Pausar' : ler ? '▶ Ler' : '▶ Escrever';
  el('executar').disabled = !!estado.erros.endereco || (!ler && !!estado.erros.dado);
}
/** Mudar o pedido encerra a operação: concluída, o resultado fica; no meio, é cancelada. */
function mudarPedido(novo, exceto) {
  parar();
  const cancelou = uso.fechar();
  Object.assign(estado, novo);
  estado.frase = cancelou ? 'A operação foi cancelada no meio, e a memória não mudou.' : '';
  if (janelaDe(estado.endereco) !== estado.inicio) desenhar();
  mostrarCampos(exceto);
  atualizar(false);
}
function escolherEndereco(i) { delete estado.erros.endereco; mudarPedido({ endereco: i }); }

// ---------- atualização ----------
function atualizar(animar = true) {
  const { t, desenho } = estado, svg = el('quadro').firstElementChild;
  const v = t.cena === 'memoria' ? valoresMemoria({ ...uso.quadro, janela: estado.endereco }, { ...uso.memoria, base: estado.base }) : t.cena === 'celula' ? valoresCelula() : valoresPar();
  const mudou = new Set(animar ? Object.keys(v).filter((k) => k in estado.valores && estado.valores[k] !== v[k] && v[k] !== 'Z') : []);
  pintarCircuito(svg, desenho, v, { mudou });
  if (t.cena === 'memoria') atualizarMemoria(svg, mudou);
  if (t.cena === 'celula') {
    el('leitura').innerHTML = fraseCelula(v, animar ? estado.valores : null);
    t.tabela.quando.forEach((q, i) => marcar(el('tabela').tBodies[0].rows[i], Object.entries(q).every(([k, x]) => v[k] === x)));
    el('dica').textContent = 'Clique em Linha, Dado e Escrever. Clique no latch para abri-lo.';
  }
  if (t.cena === 'par') atualizarPar(svg);
  estado.valores = v;

  const atual = desafioDe(t)[estado.etapa];
  if (atual && estado.mexeu && !estado.feito) estado.feito = !!atual.certo({ uso, par: estado.par, v, parado: !estado.relogio });
  mostrarDesafio({ passos: desafioDe(t), etapa: estado.etapa, acertou: estado.feito, preparar: prepararEtapa, encerrar: () => { Object.assign(estado, { etapa: -1, feito: false }); atualizar(false); },
    retorno: !atual ? 'A simulação é preparada para cada tarefa, e a resposta aparece na hora.' : estado.feito ? `Certo! ${atual.acerto}` : estado.mexeu && !uso.emAndamento ? atual.erro?.({ uso, par: estado.par, v }) ?? `Ainda falta. Dica: ${atual.dica}` : 'Use os comandos da simulação para tentar.' });
  gravarEndereco();
}
const marcar = (tr, sim) => { tr.classList.toggle('atual', sim); tr.toggleAttribute('aria-current', sim); };
function atualizarMemoria(svg, mudou) {
  const q = uso.quadro, m = uso.memoria;
  for (const f of svg.querySelectorAll('[data-fila]')) {
    const k = Number(f.dataset.fila);
    f.classList.toggle('ativa', q.linha === k); f.classList.toggle('escolhida', k === estado.endereco);
  }
  for (const b of svg.querySelectorAll('.bit')) b.classList.toggle('mudou', mudou.has(b.dataset.net) && b.dataset.net.startsWith('cel'));
  // na escrita, o dado entra: o pulso corre do barramento para as células
  const entra = uso.op?.op === 'WRITE';
  estado.desenho.fios.forEach((f, i) => {
    if (!/^(col|barDados|barMem)/.test(f.net)) return;
    const p = svg.querySelector(`[data-pulso="${i}"]`);
    p.classList.toggle('volta', entra);
    if (f.net.startsWith('col')) p.style.setProperty('--ordem', entra ? 1 - f.ordem : f.ordem);
  });
  // a tabela só troca as linhas que mudaram: são até 256
  const linhas = el('tabela').tBodies[0].rows;
  for (const tr of el('tabela').querySelectorAll('tr.atual, tr.gravada')) { tr.classList.remove('gravada'); marcar(tr, false); }
  q.dados.forEach((x, i) => {
    if (x === tabelaDados[i]) return;
    const [valor, nota] = linhas[i].cells[2].children;
    valor.textContent = formatar(x, m.bits, estado.base); nota.textContent = notaDe(i, q.dados);
    linhas[i].classList.add('gravada');
  });
  tabelaDados = q.dados;
  marcar(linhas[estado.endereco], true); mostrarLinha(linhas[estado.endereco]);

  const { op, i } = uso, nomes = NOMES_PASSOS[op?.op ?? estado.op];
  el('passos').innerHTML = nomes.map((n, k) => `<li><button data-passo="${k + 1}" class="${op && k + 1 < i ? 'feito' : ''}" ${op && k + 1 === i ? 'aria-current="step"' : ''} aria-label="Passo ${k + 1}: ${n}"><b>${k + 1}</b><span>${n}</span></button></li>`).join('');
  el('passo-voltar').disabled = !op || i === 0; el('passo-avancar').textContent = op ? 'Avançar →' : 'Passo a passo →'; el('passo-avancar').disabled = !!uso.concluida || el('executar').disabled;
  const vazia = q.dados.every((x) => !x);
  el('leitura').innerHTML = estado.frase || (op ? frasePasso(uso, estado.base)
    : vazia ? 'A memória começa com 0 em todas as posições. Escolha um endereço e um dado e clique em <b>Escrever</b>.'
      : `Endereço <b>${formatar(estado.endereco, nEnd(), 'bin')}</b> escolhido. ${estado.op === 'READ' ? 'Clique em <b>▶ Ler</b> para copiar o conteúdo para o MDR.' : 'Clique em <b>▶ Escrever</b> para guardar o dado ali.'}`);
  el('dica').textContent = estado.t.dentro ? 'Clique nas células, nos registradores ou no decodificador.' : 'Clique em uma posição para escolhê-la.';
}
/** Rola só a caixa da tabela, nunca a página. */
function mostrarLinha(tr) {
  const caixa = el('caixa-tabela'), topo = el('tabela').tHead.offsetHeight;
  if (tr.offsetTop - topo < caixa.scrollTop || tr.offsetTop + tr.offsetHeight > caixa.scrollTop + caixa.clientHeight) caixa.scrollTop = tr.offsetTop - topo - caixa.clientHeight / 3;
}
function valoresCelula() { const { valores } = estado.celula; return { ...valores, Saida: saidaDaCelula(valores) }; }
function valoresPar() {
  const p = estado.par, acesso = p.acao === 'gravar' || p.acao === 'ler', dram = acesso || p.acao === 'refresh' || (p.acao === 'tempo' && p.regravou);
  const nao = (x) => (x === 'X' ? 'X' : 1 - x), d = p.bitDram();
  return { linha: acesso ? 1 : 0, linhaD: dram ? 1 : 0, s: p.sram, sn: nao(p.sram), bs: acesso ? p.sram : 'Z', bsn: acesso ? nao(p.sram) : 'Z', bd: dram ? d : 'Z', cap: d };
}
function atualizarPar(svg) {
  const p = estado.par, altura = 94 * p.carga, barra = svg.querySelector('#carga'), base = Number(barra.dataset.base ??= Number(barra.getAttribute('y')) + 94);
  barra.setAttribute('y', base - altura); barra.setAttribute('height', altura); barra.dataset.v = p.bitDram();
  svg.querySelector('#carga-texto').textContent = `${Math.round(p.carga * 100)}%`;
  el('leitura').innerHTML = frasePar(p);
  el('dica').textContent = 'O tempo está em câmera lenta. A queda da carga é ilustrativa.';
  el('refresh-auto').setAttribute('aria-pressed', p.automatico);
  el('tempo-passa').textContent = estado.relogio ? '❚❚ Pausar' : '▶ Passar o tempo';
  el('relogio-par').textContent = `Tempo: ${p.t} ms`;
  desenharCarga();
}
/** Carga ao longo do tempo: cai sozinha e volta a 100% a cada regravação. */
function desenharCarga() {
  const caixa = el('tempo'), p = estado.par, L = Math.max(220, caixa.clientWidth), rem = parseFloat(getComputedStyle(document.documentElement).fontSize), A = 6 * rem, esq = 6.6 * rem, pe = 1.4 * rem;
  const janela = 20 * PASSO_MS, t0 = Math.max(0, p.t - janela), x = (t) => esq + ((t - t0) / janela) * (L - esq - 2 * rem), y = (c) => 8 + (1 - c) * (A - pe - 8);
  const pontos = p.historia.filter((h) => h.t >= t0).map((h) => `${x(h.t).toFixed(1)},${y(h.carga).toFixed(1)}`), f = Math.min(0.8 * rem, 16);
  const marcas = Array.from({ length: 6 }, (_, i) => Math.ceil(t0 / 64) * 64 + i * 64).filter((t) => t <= t0 + janela);
  caixa.innerHTML = `<svg class="carga-tempo" width="${L}" height="${A}" role="img" aria-label="Carga agora: ${Math.round(p.carga * 100)}%" style="font-size:${f}px">
    <path class="limiar" d="M${esq} ${y(LIMIAR)}H${L - 4}"/><path class="eixo" d="M${esq} 4V${A - pe}H${L - 4}"/>
    <text x="${esq - 8}" y="${y(1) + f * 0.6}" style="text-anchor:end">100%</text><text x="${esq - 8}" y="${y(LIMIAR) + f * 0.35}" style="text-anchor:end">limite 50%</text>
    ${marcas.map((t) => `<text x="${x(t)}" y="${A - 3}" style="text-anchor:middle">${t} ms</text>`).join('')}
    <polyline points="${pontos.join(' ')}"/><circle cx="${x(p.t)}" cy="${y(p.carga)}" r="5"/></svg>`;
}

// ---------- operações ----------
function parar() { clearInterval(estado.relogio); estado.relogio = null; }
function pausar() { parar(); mostrarCampos(); atualizar(false); }
function iniciarOperacao() {
  uso.iniciar({ op: estado.op, endereco: estado.endereco, dado: estado.dado });
  el('aviso').hidden = true;
  Object.assign(estado, { mexeu: true, frase: '' });
}
function irPara(i) {
  if (!uso.op) iniciarOperacao();
  uso.irPara(i); estado.frase = '';
  if (uso.concluida) { parar(); mostrarCampos(); }
  atualizar();
}
function executar() {
  if (estado.relogio) return pausar();
  if (!uso.emAndamento) iniciarOperacao();
  mostrarCircuito();
  irPara(uso.i + 1);
  if (uso.concluida) return;
  estado.relogio = setInterval(() => irPara(uso.i + 1), RITMO);
  mostrarCampos();
}
function trocarMemoria(nova, texto, exemplo = '') {
  parar();
  const antes = { exemplo: estado.exemplo };
  uso.trocar(nova); estado.exemplo = exemplo; estado.mexeu = true;
  ajustarCampos(); montar();
  avisar(texto, 'Desfazer', () => { parar(); uso.desfazer(); estado.exemplo = antes.exemplo; ajustarCampos(); montar(); el('aviso').hidden = true; });
}
function avisar(texto, sim, agir, cancelar) {
  el('aviso').hidden = false; el('aviso-texto').textContent = texto;
  el('aviso-sim').textContent = sim; el('aviso-sim').onclick = agir;
  el('aviso-nao').hidden = !cancelar; el('aviso-nao').onclick = () => { el('aviso').hidden = true; cancelar?.(); };
}
function mudarCapacidade(posicoes, bits) {
  uso.fechar(); parar(); mostrarCampos(); atualizar(false);
  const m = uso.memoria, { memoria, perdas } = redimensionar(m, posicoes, bits), nome = `${posicoes} × ${plural(bits, 'bit', 'bits')}`;
  el('personalizar').hidden = true;
  if (posicoes === m.posicoes && bits === m.bits) return mostrarCapacidade();
  const aplicar = () => trocarMemoria(memoria, `Agora a memória tem ${nome}.`, perdas.length ? '' : estado.exemplo);
  if (!perdas.length) return aplicar();
  mostrarCapacidade();
  avisar(`Em ${nome}, ${perdas.length === 1 ? '1 posição perde' : `${perdas.length} posições perdem`} dados (${perdas.slice(0, 4).map((e) => formatar(e, nEnd(), 'bin')).join(', ')}${perdas.length > 4 ? '…' : ''}). Mudar mesmo assim?`, 'Mudar', aplicar, () => {});
}
function carregar(id) {
  uso.fechar();
  const ex = EXEMPLOS.find((x) => x.id === id), m = uso.memoria;
  uso.trocar(criarMemoria(Math.max(m.posicoes, ex.posicoes), Math.max(m.bits, ex.bits), ex.gerar()));
  estado.exemplo = id;
}
function prepararEtapa(etapa) {
  const { t } = estado, { cena } = desafioDe(t)[etapa];
  const haviaDados = uso.quadro.dados.some((x) => x);
  parar();
  Object.assign(estado, { etapa, feito: false });
  if (t.cena === 'memoria') { Object.assign(estado, { endereco: 0, dado: 0 }); trocarMemoria(criarMemoria(16, 8, cena.dados), 'A memória foi preparada para a tarefa.'); }
  else if (t.cena === 'celula') novaCelula(cena.entradas, cena.Q);
  else estado.par = criarPar();
  estado.mexeu = false;
  montar();
  if (t.cena === 'memoria') el('aviso').hidden = !haviaDados; // só há o que desfazer se algo foi trocado
}
function mudarCelula(novas) { estado.mexeu = true; estado.celula.mudar(novas); atualizar(); }
function agirPar(nome) {
  const p = estado.par; estado.mexeu = true;
  if (nome === 'gravar1' || nome === 'gravar0') p.gravar(Number(nome.at(-1))); else p[nome]();
  atualizar();
}
function abrirBloco(id) {
  const { mar } = uso.quadro; // antes de fechar: no meio da operação, o MAR já tem o novo endereço
  parar(); uso.fechar(); atualizar(false);
  location.href = id === 'decodificador' ? `../combinacionais/index.html#/decodificador?A1=${bitDe(mar, 1)}&A0=${bitDe(mar, 0)}`
    : `../sequenciais/index.html#/latch-d?D=${estado.celula.entradas.Dado}&CK=${estado.celula.valores.c}&Q=${estado.celula.valores.Q}`;
}
function explicar(alvo) {
  const { celula, parte, endereco } = alvo.dataset;
  if (endereco !== undefined) return escolherEndereco(Number(endereco));
  if (estado.relogio) pausar();
  if (parte) estado.frase = PARTES[parte];
  else {
    const [k, b] = celula.split('.').map(Number), x = bitDe(uso.quadro.dados[k], b);
    estado.frase = `Esta célula fica na linha <b>${formatar(k, nEnd(), 'bin')}</b>, coluna <b>${b}</b>, e guarda <b>${x}</b>. ${x ? `Nesta coluna, o 1 vale ${2 ** b}.` : ''} <a href="#/celula?Q=${x}">Ver uma célula por dentro</a>`;
  }
  atualizar(false);
  estado.frase = '';
}

// ---------- eventos ----------
el('operacao').addEventListener('submit', (e) => { e.preventDefault(); if (!el('executar').disabled) executar(); });
el('operacao').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.op) return mudarPedido({ op: b.dataset.op });
  if (b?.dataset.bit === undefined) return;
  const campo = b.parentElement.id.replace('-bits', ''), i = Number(b.dataset.bit);
  delete estado.erros[campo];
  mudarPedido({ [campo]: estado[campo] + (bitDe(estado[campo], i) ? -1 : 1) * 2 ** i });
});
for (const [campo, bits] of Object.entries(CAMPOS)) {
  el(campo).oninput = () => {
    const r = lerNumero(el(campo).value, bits(), baseCampo());
    if (r.erro) { estado.erros[campo] = r.erro; mudarPedido({}, campo); } else { delete estado.erros[campo]; mudarPedido({ [campo]: r.valor }, campo); }
  };
  el(campo).onblur = () => mostrarCampos();
  el(campo).onfocus = () => el(campo).select();
}
el('passo-voltar').onclick = () => { parar(); mostrarCampos(); irPara(uso.i - 1); };
el('passo-avancar').onclick = () => { parar(); mostrarCampos(); irPara(uso.i + 1); };
el('passos').addEventListener('click', (e) => { const p = e.target.closest('button')?.dataset.passo; if (p && !el('executar').disabled) { parar(); mostrarCampos(); irPara(Number(p)); el('passos').children[p - 1].firstElementChild.focus(); } });
el('base').onchange = (e) => { estado.base = e.target.value; estado.erros = {}; montarTabela(); mostrarCampos(); atualizar(false); };
el('capacidade').onchange = (e) => {
  if (e.target.value !== 'outra') return mudarCapacidade(...e.target.value.split('x').map(Number));
  el('p-posicoes').value = uso.memoria.posicoes; el('p-bits').value = uso.memoria.bits; mostrarCapacidade();
  el('personalizar').hidden = false; el('p-posicoes').focus();
};
el('personalizar').addEventListener('submit', (e) => { e.preventDefault(); mudarCapacidade(Number(el('p-posicoes').value), Number(el('p-bits').value)); });
el('p-cancelar').onclick = () => { el('personalizar').hidden = true; };
el('metades').addEventListener('click', (e) => { const m = e.target.closest('button')?.dataset.metade; if (m) { estado.metade = m; desenhar(); atualizar(false); } });
el('limpar').onclick = () => trocarMemoria(criarMemoria(uso.memoria.posicoes, uso.memoria.bits), 'A memória foi limpa: tudo voltou a 0.');
el('exemplo').onchange = (e) => {
  const ex = EXEMPLOS.find((x) => x.id === e.target.value);
  if (!ex) { el('exemplo').value = estado.exemplo; return; }
  const m = uso.memoria;
  trocarMemoria(criarMemoria(Math.max(m.posicoes, ex.posicoes), Math.max(m.bits, ex.bits), ex.gerar()), `Exemplo carregado: ${ex.nome}.`, ex.id);
};
el('tabela').addEventListener('click', (e) => {
  const i = e.target.closest('tr')?.dataset.linha;
  if (i === undefined) return;
  if (estado.t.cena === 'memoria') escolherEndereco(Number(i));
  else if (estado.t.tabela.quando) mudarCelula(estado.t.tabela.quando[i]);
});
el('quadro').addEventListener('click', (e) => { const a = e.target.closest('[role="button"]'); if (a) explicar(a); });
el('quadro').addEventListener('keydown', (e) => {
  const a = e.target.closest?.('[role="button"]');
  if (!a) return;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); const { celula, endereco } = a.dataset; explicar(a); if (endereco !== undefined) el('quadro').querySelector(`[data-endereco="${endereco}"]`)?.focus(); else if (celula) a.focus(); return; }
  const todos = [...el('quadro').querySelectorAll(a.dataset.celula ? '[data-celula]' : '[data-endereco]')], n = a.dataset.celula ? a.parentElement.children.length : 1;
  const alvo = todos[todos.indexOf(a) + ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: n, ArrowUp: -n }[e.key] ?? NaN)];
  if (!alvo) return;
  e.preventDefault(); e.stopPropagation(); a.setAttribute('tabindex', '-1'); alvo.setAttribute('tabindex', '0'); alvo.focus();
});
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || estado.t.cena !== 'memoria' || !uso.op || e.target.closest?.('select, input, .quadro')) return;
  if (e.key === 'ArrowRight' && !el('passo-avancar').disabled) el('passo-avancar').click();
  if (e.key === 'ArrowLeft' && !el('passo-voltar').disabled) el('passo-voltar').click();
});
el('celula-reiniciar').onclick = () => { const p = desafioDe(estado.t)[estado.etapa]; if (p) return prepararEtapa(estado.etapa); novaCelula({ Linha: 0, Dado: 0, Escrever: 0 }, 0); atualizar(false); };
document.querySelectorAll('[data-par]').forEach((b) => { b.onclick = () => agirPar(b.dataset.par); });
el('tempo-passa').onclick = () => {
  if (estado.relogio) { parar(); return atualizar(false); }
  estado.relogio = setInterval(() => agirPar('passar'), RITMO_PAR); agirPar('passar');
};
el('refresh-auto').onclick = () => { estado.par.automatico = !estado.par.automatico; atualizar(false); };
document.addEventListener('visibilitychange', () => { if (document.hidden && estado.relogio) { parar(); if (estado.t.cena === 'memoria') mostrarCampos(); atualizar(false); } });
function abrirEndereco() { parar(); uso.fechar(); lerEndereco(); Object.assign(estado, { etapa: -1, mexeu: false, feito: false }); el('aviso').hidden = true; montar(); if (emMissao(estado.t)) prepararEtapa(0); }
window.addEventListener('hashchange', abrirEndereco);

iniciarAparencia();
iniciarApresentacao();
montarMenu(CATALOGO_MEM);
el('exemplo').innerHTML = `<option value="">um exemplo…</option>${EXEMPLOS.map((x) => `<option value="${x.id}">${x.nome}</option>`).join('')}`;
el('p-posicoes').innerHTML = LIMITES.posicoes.map((n) => `<option>${n}</option>`).join('');
el('p-bits').innerHTML = Array.from({ length: LIMITES.bitsMax }, (_, i) => `<option>${i + 1}</option>`).join('');
recuperar();
abrirEndereco();
el('base').value = estado.base;
new ResizeObserver(() => { if (quadroEstreito() !== estado.estreito) { desenhar(); atualizar(false); } }).observe(el('quadro'));
new ResizeObserver(() => { if (estado.t.cena === 'par') desenharCarga(); }).observe(el('tempo'));
