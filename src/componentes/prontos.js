// Circuitos personalizados já montados: ponto de partida para o futuro construtor.
import { g } from './ajudas.js';
import { dispor } from '../ui/disposicao.js';

const familia = 'Circuitos prontos';

export const XOR_COM_NAND = {
  id: 'xor-com-nand', menu: 'XOR só com NAND', nome: 'XOR construída só com NANDs', familia,
  expressao: 'S = A ⊕ B', expressaoFalada: 'S é igual a A ou exclusivo B',
  circuito: { entradas: ['A', 'B'], saidas: ['S'], portas: [g('n1', 'NAND', ['A', 'B'], 'm'), g('n2', 'NAND', ['A', 'm'], 'p'), g('n3', 'NAND', ['m', 'B'], 'q'), g('n4', 'NAND', ['p', 'q'], 'S')] },
  textos: ['Quatro portas NAND que, juntas, se comportam como uma XOR.',
    'Mostrar, na prática, que a NAND é universal.',
    'A primeira NAND só dá 0 quando A = B = 1. Ela bloqueia esse caso, e as outras três completam a função.',
    'Quatro NANDs de duas entradas, em três níveis.',
    'Placas antigas usavam um único chip com quatro NANDs para fazer uma XOR sem comprar outro componente.',
    'Escreva a tabela-verdade dos três fios internos e confira com as cores do desenho.'],
  desafio: [{ pedido: 'Encontre uma entrada em que as duas NANDs do meio dão 1.', inicial: [1, 0], certo: (v) => v.p === 1 && v.q === 1, dica: 'Se as duas do meio dão 1, a última NAND dá 0.', acerto: 'Isso ocorre quando A = B, e por isso S = 0.' }],
};
export const MAIORIA = {
  id: 'maioria', menu: 'Votação por maioria', nome: 'Votação por maioria', familia,
  expressao: 'S = A·B + A·C + B·C', expressaoFalada: 'S é 1 quando pelo menos duas entradas são 1',
  circuito: { entradas: ['A', 'B', 'C'], saidas: ['S'], portas: [g('a1', 'AND', ['A', 'B'], 'p'), g('a2', 'AND', ['A', 'C'], 'q'), g('a3', 'AND', ['B', 'C'], 'r'), g('o', 'OR', ['p', 'q', 'r'], 'S')] },
  leitura: (v) => { const n = v.A + v.B + v.C; return `${n} ${n === 1 ? 'voto' : 'votos'} em 3: <b>${v.S ? 'aprovado' : 'rejeitado'}</b>, S = <b>${v.S}</b>.`; },
  textos: ['Três votos entram; a saída segue a maioria.',
    'Sistemas com redundância: se um dos três computadores falhar, os outros dois vencem a votação.',
    'Cada AND verifica se um par votou 1. Basta um par para aprovar.',
    'Três ANDs, uma para cada par, e uma OR.',
    'Aviões comparam três sensores e descartam o que discorda.',
    'Compare com o Cout do somador completo. O que as duas funções têm em comum?'],
  desafio: [{ pedido: 'Aprove com o voto contrário de B.', inicial: [0, 1, 0], certo: (v) => v.S === 1 && v.B === 0, dica: 'Os outros dois precisam votar 1.', acerto: 'A e C formaram maioria.' }],
};
export const ALARME = {
  id: 'alarme', menu: 'Alarme residencial', nome: 'Alarme residencial', familia, rotulos: { L: 'Ligado', O: 'Porta', J: 'Janela', S: 'Sirene' },
  expressao: 'Sirene = Ligado · (Porta + Janela)', expressaoFalada: 'Sirene é ligado e porta ou janela',
  circuito: { entradas: ['L', 'O', 'J'], saidas: ['S'], portas: [g('o', 'OR', ['O', 'J'], 'x'), g('a', 'AND', ['L', 'x'], 'S')] },
  leitura: (v) => (!v.L ? 'Alarme desligado: a <b>sirene fica em 0</b> mesmo com algo aberto.' : v.S ? `Alarme ligado e ${v.O && v.J ? 'porta e janela abertas' : v.O ? 'porta aberta' : 'janela aberta'}: <b>sirene em 1</b>.` : 'Alarme ligado, tudo fechado: <b>sirene em 0</b>.'),
  textos: ['Um circuito que traduz uma frase em portas: “tocar se estiver ligado e a porta ou a janela abrir”.',
    'Treinar a passagem do problema para a expressão e da expressão para o circuito.',
    'A OR detecta qualquer abertura. A AND só deixa passar se o alarme estiver ligado.',
    'Uma OR e uma AND.',
    'Sensores magnéticos dão 1 quando a porta ou a janela se afasta do batente.',
    'Acrescente um botão de pânico que toca a sirene mesmo com o alarme desligado. Como fica a expressão?'],
  desafio: [{ pedido: 'Toque a sirene só com a janela aberta.', inicial: [0, 1, 0], certo: (v) => v.S === 1 && v.J === 1 && v.O === 0, dica: 'Feche a porta, abra a janela e ligue o alarme.', acerto: 'A OR percebeu a janela, e a AND liberou o sinal.' }],
};

// ---------- display de 7 segmentos ----------
const ROTULOS_DISPLAY = { a: 'a, d', nA1: "A1'" };
const CIRCUITO_DISPLAY = { entradas: ['A1', 'A0'], saidas: ['a', 'c', 'e', 'f', 'g'], portas: [
  g('n1', 'NOT', ['A1'], 'nA1'), g('n0', 'NOT', ['A0'], 'e'),
  g('oa', 'OR', ['A1', 'e'], 'a'), g('oc', 'OR', ['nA1', 'A0'], 'c'), g('af', 'AND', ['nA1', 'e'], 'f'), g('bg', 'BUFFER', ['A1'], 'g')] };

// Segmento: [letra, fio que o acende, horizontal?, centro x, centro y]. O b não tem fio: fica sempre aceso.
const SEGMENTOS = [['a', 'a', 1, 45, 0], ['b', null, 0, 90, 45], ['c', 'c', 0, 90, 135], ['d', 'a', 1, 45, 180], ['e', 'e', 0, 0, 135], ['f', 'f', 0, 0, 45], ['g', 'g', 1, 45, 90]];
function desenhoDisplay(estreito) {
  const d = dispor(CIRCUITO_DISPLAY, estreito, ROTULOS_DISPLAY), [x, y, l, h] = d.caixa;
  const [ox, oy] = [x + l + 22, y + h / 2 - 90];
  const partes = SEGMENTOS.map(([letra, fio, deitado, cx, cy]) => `<g class="segmento" ${fio ? `data-net="${fio}"` : 'data-v="1"'} transform="translate(${ox + cx} ${oy + cy})">
    <path d="M-36 0L-27-9H27L36 0L27 9H-27Z"${deitado ? '' : ' transform="rotate(90)"'}/><text y="5">${letra}</text></g>`);
  d.fixos = `<rect class="moldura-display" x="${ox - 28}" y="${oy - 28}" width="146" height="236" rx="10"/>${partes.join('')}`;
  d.caixa = [x, Math.min(y, oy - 34), l + 146, Math.max(h, 248)];
  return d;
}
export const DISPLAY = {
  id: 'display', menu: 'Display de 7 segmentos', nome: 'Display de 7 segmentos', familia, rotulos: ROTULOS_DISPLAY,
  expressao: "<span>a = d = A1 + A0'</span> &nbsp; <span>f = A1'·A0'</span>", expressaoFalada: 'Segmentos a e d acendem com A1 ou A0 negado; f acende com A1 negado e A0 negado',
  circuito: CIRCUITO_DISPLAY, desenho: desenhoDisplay, inicial: [1, 0],
  leitura: (v) => { const acesos = SEGMENTOS.filter(([, fio]) => !fio || v[fio]).map(([letra]) => letra);
    return `O código ${v.A1}${v.A0} mostra o andar <b>${v.A1 * 2 + v.A0}</b>. Segmentos acesos: <b>${acesos.join(', ')}</b>.`; },
  textos: ['Converte um número binário de 2 bits nos segmentos que formam o algarismo. Aqui, mostra os andares 0 a 3 de um elevador.',
    'Mostrar números para pessoas: relógios, micro-ondas, balanças, multímetros e painéis de elevador.',
    'Cada segmento é um LED com a sua própria função lógica. O e, por exemplo, só acende nos números pares: e = A0\'.',
    'Dois inversores, duas ORs, uma AND e um buffer. Os segmentos a e d acendem sempre juntos e usam o mesmo fio. O b aparece nos quatro algarismos, então fica ligado direto, sem porta. No circuito real, cada LED leva um resistor em série.',
    'Para mostrar de 0 a 9 usam-se 4 bits e um chip pronto, como o 7447 ou o CD4511, que faz esse mesmo trabalho.',
    'Escreva a tabela-verdade do segmento c e chegue à expressão c = A1\' + A0.'],
  desafio: [
    { pedido: 'Mostre o algarismo 3.', inicial: [0, 0], certo: (v) => v.A1 === 1 && v.A0 === 1, dica: 'Escreva 3 em binário, com dois bits.', acerto: '11 é 3: acendem a, b, c, d e g.' },
    { pedido: 'Encontre o único algarismo que apaga o segmento c.', inicial: [1, 1], certo: (v) => v.c === 0, dica: 'O c é o segmento de baixo, à direita.', acerto: 'Só o 2 não usa o segmento c.' }],
};

// ---------- bit de paridade ----------
export const PARIDADE = {
  id: 'paridade', menu: 'Bit de paridade', nome: 'Detector de erro por paridade', familia, rotulos: { N: 'Ruído', r: 'D0 recebido', E: 'Erro' },
  expressao: '<span>P = D2 ⊕ D1 ⊕ D0</span>', expressaoFalada: 'P é o ou exclusivo de D2, D1 e D0',
  circuito: { entradas: ['D2', 'D1', 'D0', 'N'], saidas: ['P', 'E'], portas: [
    g('gera', 'XOR', ['D2', 'D1', 'D0'], 'P'), g('linha', 'XOR', ['D0', 'N'], 'r'), g('confere', 'XOR', ['P', 'D2', 'D1', 'r'], 'E')] },
  inicial: [1, 0, 1, 0],
  leitura: (v) => { const uns = v.D2 + v.D1 + v.D0;
    return `O dado ${v.D2}${v.D1}${v.D0} tem ${uns} ${uns === 1 ? 'bit' : 'bits'} em 1, então <b>P = ${v.P}</b> e o total enviado é par. `
      + (v.N ? `O ruído trocou D0, e chegou ${v.D2}${v.D1}${v.r}: total ímpar, <b>Erro = 1</b>.` : `Chegou ${v.D2}${v.D1}${v.r}, sem alteração: <b>Erro = 0</b>.`); },
  textos: ['Acrescenta aos dados um bit extra, P, para que a quantidade de bits em 1 seja sempre par. Quem recebe confere a conta.',
    'Descobrir que um dado foi alterado no caminho, por interferência ou mau contato.',
    'Uma XOR de várias entradas dá 1 quando a quantidade de entradas em 1 é ímpar. O transmissor calcula P; o receptor refaz a conta com o que chegou, incluindo P. Se der 1, houve erro.',
    'Uma XOR gera P e outra confere. A XOR do ruído não existe no aparelho: ela simula a interferência, invertendo D0 quando Ruído = 1.',
    'A comunicação serial (UART), usada para ligar placas e sensores, permite enviar um bit de paridade junto com cada caractere.',
    'Se dois bits forem trocados ao mesmo tempo, a paridade percebe o erro? Por quê?'],
  desafio: [
    { pedido: 'Envie um dado que precise de P = 1, sem ruído.', inicial: [1, 1, 0, 0], certo: (v) => v.P === 1 && v.N === 0, dica: 'P vale 1 quando o dado tem 1 ou 3 bits em 1. Deixe Ruído em 0.', acerto: 'Com P, a quantidade total de bits em 1 ficou par.' },
    { pedido: 'Provoque um erro de transmissão com o dado 000.', inicial: [0, 0, 0, 0], certo: (v) => v.E === 1 && !v.D2 && !v.D1 && !v.D0, dica: 'Ligue o ruído sem mexer no dado.', acerto: 'Chegou 001 com P = 0: um só bit em 1, total ímpar.' }],
};
