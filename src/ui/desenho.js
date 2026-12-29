// Desenha circuitos em SVG a partir da descrição declarativa e pinta os fios
// com os valores calculados. Aqui não há lógica de simulação.
//
// Desenho: { caixa, fios, nos, portas, blocos, transistores, etiquetas, medidores, entradas, saidas, fixos }
// Medidor: { net, x, y, nome } mostra o valor de um fio interno, com o nome acima
// Fio: { net, d, ramo?, estagio?, mao?, ordem? }
//   ramo    transistores cujo caminho passa por este trecho (só na visão CMOS)
//   estagio fio de saída do estágio CMOS a que o trecho pertence
//   mao     'dupla' quando o trecho é percorrido nos dois sentidos
//   ordem   momento do pulso: 0 = primeiro, 1 = depois...
// O traçado `d` vai no sentido VDD -> saída -> GND, ou entrada -> saída.
import { corpoPorta } from './disposicao.js';

const escapar = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Área de toque [x, y, largura, altura] e posição do rótulo, por tipo de terminal.
const FORMATOS = {
  cima: { alvo: [-42, -62, 84, 100], texto: 'y="-42"' },
  cadeia: { alvo: [-44, -46, 88, 88], texto: 'y="-36"' },
  baixo: { texto: 'y="50"' },
  ladoAlto: { alvo: [-84, -44, 122, 88], texto: 'x="-42" y="7" style="text-anchor:end"' },
  lado: { alvo: [-84, -36, 122, 72], texto: 'x="-42" y="7" style="text-anchor:end"', saida: 'x="42" y="7" style="text-anchor:start"' },
};

function terminalSvg({ net, x, y, t = 31, rotulo = 'cima' }, entrada, rotulos) {
  const f = FORMATOS[rotulo], nome = escapar(rotulos[net] ?? net);
  const texto = `<text class="valor" y="11"></text><text class="rotulo" ${entrada ? f.texto : f.saida ?? f.texto}>${nome}</text>`;
  if (!entrada) return `<g class="terminal" data-net="${net}" transform="translate(${x} ${y})"><circle r="${t}"/>${texto}</g>`;
  const [ax, ay, al, aa] = f.alvo;
  return `<g class="terminal" data-net="${net}" role="switch" tabindex="0" aria-checked="false" aria-label="Entrada ${nome}" transform="translate(${x} ${y})">
    <rect class="alvo" x="${ax}" y="${ay}" width="${al}" height="${aa}"/><rect x="${-t}" y="${-t}" width="${2 * t}" height="${2 * t}" rx="8"/>${texto}</g>`;
}

const transistorSvg = ({ id, x, y }, { tipo, porta }) => `<g class="mos" data-mos="${id}" transform="translate(${x} ${y})">
  <path d="M-10-24V24"/><path class="fio" data-net="${porta}" d="M-40 0H${tipo === 'P' ? -26 : -10}"/>${tipo === 'P' ? '<circle cx="-19" cy="0" r="7"/>' : ''}
  <path class="canal canal-aberto" d="M18-40V-24H0V-10M18 40V24H0V10"/><path class="canal canal-fechado" d="M18-40V-24H0V24H18V40"/>
  <text x="32" y="-3">${id}</text><text class="estado" x="32" y="19"></text></g>`;

/** Entrada de clock sensível a borda: triângulo; o círculo indica borda de descida. */
function clockSvg({ lado, pos, bolha }, w, h) {
  const [x, y] = lado === 'baixo' ? [pos, h / 2] : [-w / 2, pos];
  const tri = lado === 'baixo' ? `M${x - 9} ${y}L${x} ${y - 14}L${x + 9} ${y}` : `M${x} ${y - 10}L${x + 16} ${y}L${x} ${y + 10}`;
  return `<path class="corpo vazado" style="stroke-width:3" d="${tri}"/>${bolha ? `<circle class="corpo" style="stroke-width:3" cx="${x - 7}" cy="${y}" r="7"/>` : ''}`;
}

function blocoSvg(b) {
  const { x, y, w, h } = b;
  const pinos = b.simples ? '' : [...b.entra.map((p) => `<text class="pino" x="${-w / 2 + 7}" y="${p.dy + 5}">${escapar(p.pino)}</text>`),
    ...b.sai.map((p) => `<text class="pino" x="${w / 2 - 7}" y="${p.dy + 5}" style="text-anchor:end">${escapar(p.pino)}</text>`)].join('');
  const abre = b.ficha || b.id === 'simbolo'; // só é clicável o bloco que tem o que mostrar
  return `<g class="bloco${abre ? '' : ' fixo'}${b.grande ? ' grande' : ''}" data-bloco="${b.id}" ${abre ? `role="link" tabindex="0" aria-label="Abrir: ${escapar(b.nome)}"` : ''} transform="translate(${x} ${y})">
    <rect class="corpo" style="stroke-width:3" x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="4"/>
    <text class="titulo-bloco" y="${b.tituloY ?? (b.simples ? 9 : -h / 2 + 22)}">${escapar(b.titulo)}</text>${pinos}${(b.marcas ?? []).map((m) => `<text class="marca-pino" x="${m.x}" y="${m.y}" style="text-anchor:${m.meio ? 'middle' : m.x < 0 ? 'start' : 'end'}">${escapar(m.texto)}</text>`).join('')}${b.clockPino ? clockSvg(b.clockPino, w, h) : ''}</g>`;
}

export function desenharCircuito(desenho, { titulo, transistores = [], rotulos = {} }) {
  const tipos = Object.fromEntries(transistores.map((t) => [t.id, t]));
  const cada = (lista, f) => (lista ?? []).map(f).join('');
  return `<svg class="diagrama" viewBox="${desenho.caixa.join(' ')}" role="group" aria-label="${titulo}">
    ${cada(desenho.fios, (f, i) => `<path class="fio" data-net="${f.net}" data-fio="${i}" d="${f.d}"/>`)}
    ${cada(desenho.fios, (f, i) => `<path class="pulso" data-pulso="${i}" pathLength="1" style="--ordem:${f.ordem ?? 0}" d="${f.d}"/>`)}
    ${cada(desenho.nos, (n) => `<circle class="no" data-net="${n.net}" cx="${n.x}" cy="${n.y}" r="6"/>`)}
    ${desenho.fixos ?? ''}
    ${cada(desenho.portas, (p) => `<g transform="translate(${p.x} ${p.y})${p.gira ? ` rotate(${p.gira})` : ''}">${corpoPorta(p.tipo, p.w, p.h)}</g>`)}
    ${cada(desenho.blocos, blocoSvg)}${desenho.frente ?? ''}
    ${cada(desenho.transistores, (t) => transistorSvg(t, tipos[t.id]))}
    ${cada(desenho.etiquetas, (e) => `<g class="etiqueta" data-net="${e.net}" transform="translate(${e.x} ${e.y})"><rect x="-18" y="-15" width="36" height="30" rx="4"/><text y="7">${escapar(e.texto ?? rotulos[e.net] ?? e.net)}</text></g>`)}
    ${cada(desenho.medidores, (m) => `<g class="etiqueta" data-net="${m.net}" transform="translate(${m.x} ${m.y})"><rect x="-16" y="-16" width="32" height="32" rx="16"/><text class="valor" y="7"></text><text class="nome-medidor" y="${m.embaixo ? 36 : -24}">${m.nome}</text></g>`)}
    ${cada(desenho.entradas, (t) => terminalSvg(t, true, rotulos))}${cada(desenho.saidas, (t) => terminalSvg(t, false, rotulos))}
  </svg>`;
}

/**
 * Atualiza as cores. `mudou` é o conjunto de fios que trocaram de valor
 * (vazio = sem pulso); `cmos` é o resultado de resolverChaves, na visão interna.
 */
export function pintarCircuito(svg, desenho, valores, { mudou = new Set(), cmos = null, transistores = [] } = {}) {
  for (const el of svg.querySelectorAll('[data-net]')) {
    const v = valores[el.dataset.net];
    el.dataset.v = v;
    const texto = el.querySelector?.('.valor');
    if (texto) texto.textContent = v;
    if (el.getAttribute('role') === 'switch') el.setAttribute('aria-checked', v === 1);
  }
  const ativos = cmos?.ativos ?? new Set();
  desenho.fios.forEach((f, i) => {
    svg.querySelector(`[data-fio="${i}"]`).classList.toggle('ramo-inativo', !!f.ramo && !f.ramo.some((t) => ativos.has(t)));
    const pulso = svg.querySelector(`[data-pulso="${i}"]`);
    // No ramo CMOS o pulso só corre se a saída do estágio mudou: parado, o CMOS não conduz corrente.
    const corre = f.ramo ? mudou.has(f.estagio ?? 'S') && f.ramo.some((t) => ativos.has(t)) : mudou.has(f.net);
    pulso.classList.remove('vai');
    pulso.classList.toggle('volta', f.mao === 'dupla' && valores[f.net] === 0);
    if (corre) { pulso.getBoundingClientRect(); pulso.classList.add('vai'); }
  });
  for (const t of transistores) {
    const el = svg.querySelector(`[data-mos="${t.id}"]`);
    const ligado = cmos.estados[t.id] === true;
    el.classList.toggle('conduz', ligado);
    el.classList.toggle('fora', !ativos.has(t.id)); // conduz, mas não leva a saída a lugar nenhum
    el.dataset.v = valores[t.tipo === 'P' ? t.b : t.a];
    el.querySelector('.estado').textContent = ligado ? 'conduz' : 'cortado';
  }
}

/** Clique, toque, Enter e espaço nas entradas e nos blocos do desenho. */
export function ligarEntradas(svg, alternar, abrirBloco = () => {}) {
  const agir = (e) => {
    const no = e.target.closest('[role="switch"], [role="link"]');
    if (!no) return false;
    if (no.dataset.bloco) abrirBloco(no.dataset.bloco); else alternar(no.dataset.net);
    return true;
  };
  svg.addEventListener('click', agir);
  svg.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && agir(e)) e.preventDefault(); });
}
