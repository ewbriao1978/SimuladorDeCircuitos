// Fichas das oito portas fundamentais.
import { CMOS_NOT, CMOS_NAND, CMOS_NOR, CMOS_AND, CMOS_OR, CMOS_XOR } from './cmos.js';
import { pontaSaida, recuoEntrada } from '../ui/disposicao.js';

/** Desenho grande de uma porta só. */
function desenhoPorta(tipo) {
  const unaria = tipo === 'NOT' || tipo === 'BUFFER', w = unaria ? 105 : 120, h = 62;
  const recuo = 200 + recuoEntrada(tipo, w, h, 33);
  return {
    caixa: [0, 0, 540, 270],
    entradas: unaria ? [{ net: 'A', x: 50, y: 145 }] : [{ net: 'A', x: 50, y: 85 }, { net: 'B', x: 50, y: 205 }],
    saidas: [{ net: 'S', x: 490, y: 145 }],
    fios: [...(unaria ? [{ net: 'A', d: 'M81 145H200' }] : [{ net: 'A', d: `M81 85H140V112H${recuo}` }, { net: 'B', d: `M81 205H140V178H${recuo}` }]),
      { net: 'S', d: `M${200 + pontaSaida(tipo, w)} 145H459`, ordem: 1 }],
    portas: [{ tipo, x: 200, y: 145, w, h }],
  };
}

function porta(tipo, menu, dados) {
  const entradas = tipo === 'NOT' || tipo === 'BUFFER' ? ['A'] : ['A', 'B'];
  return { id: tipo.toLowerCase(), menu, nome: `Porta ${menu}`, familia: 'Portas lógicas', rotulos: { nA: "A'", nB: "B'" }, ...dados,
    circuito: { entradas, saidas: ['S'], portas: [{ id: 'g1', tipo, entradas, saida: 'S' }] }, desenho: desenhoPorta(tipo) };
}
const barrado = (t) => `<span class="barra">${t}</span>`;

export const PORTAS_LOGICAS = [
  porta('NOT', 'NOT', {
    expressao: `S = ${barrado('A')}`, expressaoFalada: 'S é igual a A negado', cmos: CMOS_NOT,
    textos: ['Também chamada de inversora: a saída é o contrário da entrada. O círculo na ponta do símbolo indica a negação.',
      'Obter o complemento de um sinal. Aparece em decodificadores, multiplexadores e na subtração em complemento de dois.',
      'Entrada 0 dá saída 1; entrada 1 dá saída 0.',
      'Em CMOS, com 2 transistores: um P liga a saída ao VDD quando A = 0, e um N liga a saída ao GND quando A = 1.',
      'O sensor da geladeira dá 1 com a porta fechada. Invertido, o sinal acende a luz quando a porta abre.',
      'Ligue três inversores em sequência. Com A = 1 na primeira, qual é a saída da última? E com quatro?'],
    desafio: [
      { pedido: 'Faça o transistor N conduzir.', visao: 'transistores', inicial: [0], certo: (v, c) => c.estados.N1, dica: 'O N conduz quando a porta dele recebe 1.', acerto: 'Com A = 1, N1 liga a saída ao GND e S = 0.' },
      { pedido: 'Ligue a saída ao VDD.', visao: 'transistores', inicial: [1], certo: (v) => v.S === 1, dica: 'Quem liga ao VDD é o P, que conduz com 0.', acerto: 'P1 fechou o caminho até o VDD e N1 abriu.' }],
  }),
  porta('AND', 'AND', {
    expressao: 'S = A · B', expressaoFalada: 'S é igual a A e B', cmos: CMOS_AND,
    textos: ['A porta E: a saída só é 1 quando <strong>todas</strong> as entradas são 1.',
      'Exigir que várias condições ocorram juntas, ou deixar um sinal passar só quando outro autoriza.',
      'Qualquer entrada em 0 já força a saída a 0.',
      'Em CMOS, é uma NAND seguida de um inversor: 6 transistores. A NAND vem primeiro porque uma rede CMOS simples sempre inverte.',
      'A prensa industrial só desce se os dois botões, um para cada mão, estiverem apertados.',
      'Mantenha B = 1 e varie A. Depois mantenha B = 0. Por que se diz que B funciona como um portão?'],
    desafio: [
      { pedido: 'Descubra a combinação que ativa a AND.', visao: 'porta', inicial: [0, 0], certo: (v) => v.S === 1, dica: 'Toda entrada em 0 segura a saída em 0.', acerto: 'Só A = 1 e B = 1 dão S = 1.' },
      { pedido: 'Faça o sinal interno Y valer 0.', visao: 'transistores', inicial: [0, 1], certo: (v) => v.Y === 0, dica: 'Y é a saída da NAND interna.', acerto: 'Y é a NAND de A e B; o inversor transforma esse 0 em S = 1.' }],
  }),
  porta('OR', 'OR', {
    expressao: 'S = A + B', expressaoFalada: 'S é igual a A ou B', cmos: CMOS_OR,
    textos: ['A porta OU: a saída é 1 quando <strong>pelo menos uma</strong> entrada é 1.',
      'Reunir sinais: basta um deles para acionar a saída.',
      'A saída só é 0 quando todas as entradas são 0. Com as duas em 1, a saída continua 1.',
      'Em CMOS, é uma NOR seguida de um inversor: 6 transistores.',
      'A luz interna do carro acende se qualquer uma das portas abrir.',
      'No português, “café ou chá” costuma excluir os dois. A OR faz o mesmo? Que porta faria?'],
    desafio: [
      { pedido: 'Apague a saída: S = 0.', visao: 'porta', inicial: [1, 1], certo: (v) => v.S === 0, dica: 'Uma entrada em 1 já basta para S = 1.', acerto: 'Só A = 0 e B = 0 dão S = 0.' },
      { pedido: 'Faça os dois P em série conduzirem.', visao: 'transistores', inicial: [1, 0], certo: (v, c) => c.estados.P1 && c.estados.P2, dica: 'Um P conduz com 0 na porta.', acerto: 'P1 e P2 levam Y ao VDD; o inversor entrega S = 0.' }],
  }),
  porta('NAND', 'NAND', {
    expressao: `S = ${barrado('A · B')}`, expressaoFalada: 'S é igual a A e B, tudo negado', cmos: CMOS_NAND,
    textos: ['É a porta AND com a saída negada: a saída só é 0 quando <strong>todas</strong> as entradas são 1. O círculo na ponta do símbolo indica a negação.',
      'É uma porta universal: só com NANDs se constrói qualquer circuito digital, inclusive NOT, AND e OR. Ela também forma o latch que guarda 1 bit.',
      'Basta uma entrada em 0 para a saída ser 1, não importa a outra. Quando A = 1 e B = 1, a saída vai a 0.',
      'Em CMOS, com 4 transistores. Dois PMOS em <strong>paralelo</strong> ligam a saída ao VDD; dois NMOS em <strong>série</strong> ligam a saída ao GND. As duas redes são opostas: quando uma conduz, a outra está cortada.',
      'Alarme de duas portas com sensores que dão 1 quando a porta está fechada. A saída fica em 1, disparando o alarme, se qualquer porta abrir.',
      'Ligue as duas entradas da NAND ao mesmo sinal A e escreva a tabela-verdade. Que porta você obteve?'],
    desafio: [
      { pedido: 'Leve a saída S para 0.', visao: 'porta', inicial: [0, 0], certo: (v) => v.S === 0,
        erro: ({ A, B }) => `Com A = ${A} e B = ${B} ainda há uma entrada em 0, e isso basta para S ficar em 1.`, acerto: 'Essa é a única combinação, entre quatro, que dá 0: as duas entradas em 1.' },
      { pedido: 'Faça S = 1 com apenas um transistor P conduzindo.', visao: 'transistores', inicial: [1, 1], certo: (v, c) => v.S === 1 && c.estados.P1 !== c.estados.P2,
        erro: ({ A, B }) => (A && B ? 'Os dois P estão cortados, porque um P só conduz com 0 na porta.' : 'Os dois P conduzem ao mesmo tempo. Corte um deles colocando 1 na sua entrada.'), acerto: 'Os P estão em paralelo: um só já liga S ao VDD.' },
      { pedido: 'Corte os dois transistores N.', visao: 'transistores', inicial: [1, 1], certo: (v, c) => !c.estados.N1 && !c.estados.N2,
        erro: (v, c) => `${c.estados.N1 ? 'N1' : 'N2'} ainda conduz. Um N conduz com 1 na porta.`, acerto: 'Com A = B = 0, os N abrem o caminho até o GND e os dois P seguram S em 1.' }],
  }),
  porta('NOR', 'NOR', {
    expressao: `S = ${barrado('A + B')}`, expressaoFalada: 'S é igual a A ou B, tudo negado', cmos: CMOS_NOR,
    textos: ['É a porta OR com a saída negada: a saída só é 1 quando <strong>todas</strong> as entradas são 0.',
      'Também é universal. Duas NORs cruzadas formam o latch SR, e uma NOR de vários bits detecta o resultado zero na ULA.',
      'Qualquer entrada em 1 leva a saída a 0.',
      'Em CMOS, com 4 transistores, ao contrário da NAND: os P ficam em <strong>série</strong> e os N em <strong>paralelo</strong>.',
      'Luz de “tudo livre”: acende só quando nenhum dos sensores detecta alguém.',
      'Compare a visão interna da NOR com a da NAND. O que trocou de lugar?'],
    desafio: [
      { pedido: 'Leve a saída S para 1.', visao: 'porta', inicial: [1, 1], certo: (v) => v.S === 1, dica: 'Enquanto houver uma entrada em 1, S fica em 0.', acerto: 'Só A = 0 e B = 0 dão S = 1.' },
      { pedido: 'Ligue S ao GND por apenas um N.', visao: 'transistores', inicial: [0, 0], certo: (v, c) => c.estados.N1 !== c.estados.N2, dica: 'Os N estão em paralelo; ligue só um deles.', acerto: 'Um N basta: em paralelo, qualquer um fecha o caminho.' }],
  }),
  porta('XOR', 'XOR', {
    expressao: 'S = A ⊕ B', expressaoFalada: 'S é igual a A ou exclusivo B', cmos: CMOS_XOR,
    textos: ['Ou exclusivo: a saída é 1 quando as entradas são <strong>diferentes</strong>.',
      'Somar bits, comparar valores, calcular paridade e inverter um sinal sob controle.',
      'Entradas iguais dão 0; diferentes dão 1. Equivale a A · B\' + A\' · B.',
      'Em CMOS, com 12 transistores nesta versão: 2 inversores criam A\' e B\', e 8 transistores formam dois caminhos até o VDD e dois até o GND. No desenho, etiquetas de mesmo nome são o mesmo fio.',
      'Luz de escada com dois interruptores: mudar qualquer um deles troca o estado da lâmpada.',
      'Fixe B = 1 e varie A. A que porta a XOR se reduz? E com B = 0?'],
    desafio: [
      { pedido: 'Faça S = 1 com A = 0.', visao: 'porta', inicial: [0, 0], certo: (v) => v.S === 1 && v.A === 0, dica: 'As entradas precisam ser diferentes, com A em 0.', acerto: 'A = 0 e B = 1 são diferentes, então S = 1.' },
      { pedido: 'Leve S ao GND pelo caminho N1–N2.', visao: 'transistores', inicial: [0, 1], certo: (v, c) => c.estados.N1 && c.estados.N2, dica: 'N1 é comandado por A e N2 por B.', acerto: 'A = B = 1: entradas iguais, S = 0. Com A = B = 0, o caminho seria N3–N4.' }],
  }),
  porta('XNOR', 'XNOR', {
    expressao: `S = ${barrado('A ⊕ B')}`, expressaoFalada: 'S é igual a A ou exclusivo B, negado',
    textos: ['Porta coincidência: a saída é 1 quando as entradas são <strong>iguais</strong>. É a XOR negada.',
      'Comparar dois bits. É a base do comparador de igualdade.',
      'Entradas 00 ou 11 dão 1; entradas 01 ou 10 dão 0.',
      'Com uma XOR seguida de um inversor, ou com a própria rede da XOR, trocando A e A\' de lugar nas portas dos transistores.',
      'Conferir se o bit digitado de uma senha coincide com o bit guardado.',
      'Quantas portas XNOR são necessárias para conferir se dois números de 8 bits são iguais? O que falta depois delas?'],
    desafio: [{ pedido: 'Faça as entradas coincidirem em 1.', visao: 'porta', inicial: [0, 1], certo: (v) => v.S === 1 && v.A === 1, dica: 'As duas entradas devem valer 1.', acerto: 'A = B, então S = 1.' }],
  }),
  porta('BUFFER', 'Buffer', {
    nome: 'Buffer', expressao: 'S = A', expressaoFalada: 'S é igual a A',
    textos: ['Repete a entrada na saída. Pela lógica, não muda nada.',
      'Reforçar o sinal: quando uma saída precisa alimentar muitas entradas, o buffer fornece a corrente que falta.',
      'A saída acompanha a entrada, com um pequeno atraso.',
      'Em CMOS, com dois inversores em sequência: 4 transistores.',
      'Um sinal de clock que chega a milhares de flip-flops passa por uma árvore de buffers.',
      'Se a tabela-verdade é igual à de um fio, por que o buffer ocupa espaço no chip?'],
    desafio: [{ pedido: 'Leve a saída S para 1.', visao: 'porta', inicial: [0], certo: (v) => v.S === 1, dica: 'A saída copia a entrada.', acerto: 'S acompanha A.' }],
  }),
];
