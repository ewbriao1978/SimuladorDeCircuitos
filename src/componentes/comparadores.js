// Comparadores de igualdade e de magnitude, com 1, 2, 4 ou 8 bits.
// Com poucos bits mostram-se as portas; com mais, células em cadeia a partir do
// bit mais significativo, como nas notas de aula.
import { g, barramento, numero, bitsDe } from './ajudas.js';
import { circuitoCadeia, desenhoCadeia } from '../ui/cadeia.js';

const familia = 'Comparadores', LARGURAS = [1, 2, 4, 8];
const ROT = { I: 'A=B', G: 'A>B', L: 'A<B', Ii: 'igual', Io: 'igual', Gi: 'maior', Li: 'menor', Go: 'maior', Lo: 'menor' };

export const CELULA_IGUALDADE = {
  id: 'celula-igualdade', menu: 'Célula de igualdade', nome: 'Célula de igualdade', familia, rotulos: { Ii: 'I in', Io: 'I out' },
  expressao: 'Iout = Iin · (A ⊙ B)', expressaoFalada: 'I de saída é I de entrada e a coincidência de A e B',
  circuito: { entradas: ['A', 'B', 'Ii'], saidas: ['Io'], portas: [g('xn', 'XNOR', ['A', 'B'], 'c'), g('e', 'AND', ['c', 'Ii'], 'Io')] },
  leitura: (v) => (!v.Ii ? 'Os bits anteriores já eram diferentes, então <b>Iout = 0</b>, sejam quais forem A e B.' : v.A === v.B ? 'Tudo igual até aqui, e estes bits também: <b>Iout = 1</b>.' : 'Estes bits são diferentes: <b>Iout = 0</b>.'),
  textos: ['Uma etapa do comparador de igualdade: confere 1 bit e leva adiante a notícia “iguais até aqui”.',
    'Encadeada, compara números de qualquer tamanho.',
    'A XNOR diz se A e B coincidem. A AND só mantém Iout em 1 se os bits anteriores também coincidiram.',
    'Uma XNOR e uma AND.',
    'Conferir uma senha dígito a dígito: basta um errado para recusar tudo.',
    'O que acontece com o resultado final se a primeira célula receber Iin = 0?'],
  desafio: [{ pedido: 'Faça Iout = 1 com A = 0.', inicial: [1, 0, 0], certo: (v) => v.Io === 1 && v.A === 0, dica: 'Iin deve ser 1, e B igual a A.', acerto: 'Zeros também coincidem.' }],
};
export const CELULA_MAGNITUDE = {
  id: 'celula-magnitude', menu: 'Célula de magnitude', nome: 'Célula de magnitude', familia, rotulos: { Gi: 'G in', Li: 'L in', Go: 'G out', Lo: 'L out', nA: "A'", nB: "B'" },
  expressao: "<span>Gout = Gin + E·A·B'</span> &nbsp; <span>Lout = Lin + E·A'·B</span>", expressaoFalada: 'G de saída é G de entrada ou, em caso de empate, A maior que B; L de saída é L de entrada ou, em caso de empate, A menor que B',
  circuito: { entradas: ['Gi', 'A', 'B', 'Li'], saidas: ['Go', 'Lo'], portas: [
    g('ig', 'NOR', ['Gi', 'Li'], 'e'), g('na', 'NOT', ['A'], 'nA'), g('nb', 'NOT', ['B'], 'nB'),
    g('m', 'AND', ['A', 'nB', 'e'], 'm1'), g('n', 'AND', ['nA', 'B', 'e'], 'n1'), g('om', 'OR', ['Gi', 'm1'], 'Go'), g('on', 'OR', ['n1', 'Li'], 'Lo')] },
  leitura: (v) => (v.Gi && v.Li ? 'Gin e Lin em 1 ao mesmo tempo não ocorre em um comparador: A não pode ser maior e menor que B.'
    : v.Gi ? 'Já estava decidido que <b>A é maior</b>; estes bits não mudam nada.' : v.Li ? 'Já estava decidido que <b>A é menor</b>; estes bits não mudam nada.'
      : v.A === v.B ? 'Empate até aqui, e estes bits são iguais: <b>continua empatado</b>.' : `Empate até aqui, e agora A = ${v.A} e B = ${v.B} decidem: <b>A é ${v.A ? 'maior' : 'menor'}</b>.`),
  textos: ['Uma etapa do comparador de magnitude. Recebe a decisão dos bits mais significativos e compara mais 1 bit.',
    'Encadeada, compara números de qualquer tamanho.',
    'Se G (maior) ou L (menor) já chegou em 1, a decisão passa adiante. Se há empate, E = 1 e os bits A e B decidem. Gin e Lin nunca chegam juntos em 1 na cadeia; essas linhas da tabela só completam as combinações.',
    'Uma NOR detecta o empate: E vale 1 quando Gin = Lin = 0. Depois, duas ANDs testam A > B e A < B; duas ORs juntam com a decisão anterior.',
    'Comparar 519 e 482: a primeira casa já decide, e as outras não importam.',
    'Por que a comparação começa pelo bit mais significativo, e a soma, pelo menos significativo?'],
  desafio: [
    { pedido: 'Decida que A é menor a partir de um empate.', inicial: [0, 0, 0, 0], certo: (v) => v.Lo === 1 && !v.Li && !v.Gi, dica: 'Deixe Gin = Lin = 0 e faça A menor que B.', acerto: 'A = 0 e B = 1 desempataram.' },
    { pedido: 'Mantenha G out = 1 mesmo com A < B neste bit.', inicial: [0, 0, 1, 0], certo: (v) => v.Go === 1 && !v.Lo && v.A < v.B, dica: 'A decisão precisa vir pronta de Gin, sem mudar A e B.', acerto: 'Os bits mais significativos mandam.' }],
};

const fiosAB = (n) => [barramento('A', n), barramento('B', n)];
const entradasDe = (a, b, n) => [...bitsDe(a, n), ...bitsDe(b, n)];
const base = (n) => { const [a, b] = fiosAB(n); return { grupos: [{ nome: 'A', fios: a }, { nome: 'B', fios: b }], a: (v) => numero(v, a), b: (v) => numero(v, b), max: 2 ** n - 1 }; };

export const COMPARADOR_IGUALDADE = {
  id: 'igualdade', menu: 'Igualdade', nome: 'Comparador de igualdade', familia, larguras: LARGURAS, larguraInicial: 4, rotulos: ROT,
  expressao: 'I = 1 quando A = B', expressaoFalada: 'I é 1 quando A é igual a B',
  criar(n) {
    const b = base(n);
    const spec = { n, celula: { circuito: CELULA_IGUALDADE.circuito, titulo: '=', ficha: 'celula-igualdade', nome: 'célula de igualdade' }, fluxo: 'direita',
      elos: [{ entra: 'Ii', sai: 'Io', inicio: 'um', fim: 'I' }], barramentos: ['A', 'B'], constantes: { um: 1 }, saidas: ['I'] };
    const portas = n === 1 ? [g('x0', 'XNOR', ['A0', 'B0'], 'I')] : [g('x1', 'XNOR', ['A1', 'B1'], 'c1'), g('x0', 'XNOR', ['A0', 'B0'], 'c0'), g('e', 'AND', ['c1', 'c0'], 'I')];
    const circuito = n > 2 ? circuitoCadeia(spec) : { entradas: n === 1 ? ['A0', 'B0'] : ['A1', 'B1', 'A0', 'B0'], saidas: ['I'], portas };
    const inicial = Object.fromEntries([...fiosAB(n)[0].map((f, i) => [f, bitsDe(5 & b.max, n)[i]]), ...fiosAB(n)[1].map((f, i) => [f, bitsDe(5 & b.max, n)[i]])]);
    return {
      circuito, blocosClicaveis: n > 2, desenho: n > 2 ? (e) => desenhoCadeia(spec, circuito, e) : undefined,
      grupos: [...b.grupos, { nome: 'A=B', fios: ['I'], saida: true }], inicial: circuito.entradas.map((f) => inicial[f]),
      casos: n > 2 ? [entradasDe(0, 0, n), entradasDe(b.max, b.max, n), entradasDe(b.max, b.max - 1, n), entradasDe(1, 2 ** (n - 1) + 1, n)] : [],
      leitura: (v) => `A = ${b.a(v)} e B = ${b.b(v)}: <b>${v.I ? 'são iguais' : 'são diferentes'}</b>, A=B vale <b>${v.I}</b>.`,
      desafio: [{ pedido: `Faça A = B = ${b.max}.`, inicial: circuito.entradas.map(() => 0), certo: (v) => b.a(v) === b.max && b.b(v) === b.max, erro: (v) => `A = ${b.a(v)} e B = ${b.b(v)}. O maior valor tem todos os bits em 1.`, acerto: 'Todos os pares de bits coincidem.' }],
    };
  },
  textos: ['Circuito que responde a uma pergunta: A e B são iguais?',
    'Reconhecer um endereço, conferir uma senha ou decidir um desvio do tipo “se igual”.',
    'Cada par de bits passa por uma XNOR. O resultado é 1 só se todos os pares coincidirem.',
    'Uma XNOR por bit e uma AND no fim. Com 4 e 8 bits, a AND é feita em cadeia: cada bloco repassa “iguais até aqui”. Clique em um bloco para abri-lo.',
    'O cartão de memória compara o endereço pedido com o seu e só responde quando coincide.',
    'Aumente para 8 bits. Quantos blocos o sinal atravessa até a resposta final?'],
};

export const COMPARADOR_MAGNITUDE = {
  id: 'magnitude', menu: 'Magnitude', nome: 'Comparador de magnitude', familia, larguras: LARGURAS, larguraInicial: 4, rotulos: ROT,
  expressao: 'A &gt; B, &nbsp;A = B, &nbsp;A &lt; B', expressaoFalada: 'Três saídas: A maior que B, A igual a B, A menor que B',
  criar(n) {
    const b = base(n);
    const spec = { n, celula: { circuito: CELULA_MAGNITUDE.circuito, titulo: '< >', ficha: 'celula-magnitude', nome: 'célula de magnitude' }, fluxo: 'direita',
      elos: [{ entra: 'Gi', sai: 'Go', inicio: 'zeroG', fim: 'G' }, { entra: 'Li', sai: 'Lo', inicio: 'zeroL', fim: 'L' }], barramentos: ['A', 'B'],
      constantes: { zeroG: 0, zeroL: 0 }, saidas: ['G', 'I', 'L'], extras: [g('empate', 'NOR', ['G', 'L'], 'I')] };
    const circuito = n > 1 ? circuitoCadeia(spec) : { entradas: ['A0', 'B0'], saidas: ['G', 'I', 'L'], portas: [
      g('na', 'NOT', ['A0'], 'nA'), g('nb', 'NOT', ['B0'], 'nB'), g('m', 'AND', ['A0', 'nB'], 'G'), g('n', 'AND', ['nA', 'B0'], 'L'), g('i', 'XNOR', ['A0', 'B0'], 'I')] };
    return {
      circuito, blocosClicaveis: n > 1, desenho: n > 1 ? (e) => desenhoCadeia(spec, circuito, e) : undefined,
      grupos: [...b.grupos, { nome: 'A&gt;B', fios: ['G'], saida: true }, { nome: 'A=B', fios: ['I'], saida: true }, { nome: 'A&lt;B', fios: ['L'], saida: true }],
      inicial: entradasDe(Math.min(6, b.max), 5 & b.max & (n === 1 ? 0 : 255), n),
      casos: n > 2 ? [entradasDe(0, 0, n), entradasDe(b.max, 0, n), entradasDe(2 ** (n - 1) - 1, 2 ** (n - 1), n), entradasDe(b.max - 1, b.max, n), entradasDe(9, 9, n)] : [],
      leitura: (v) => { const [x, y] = [b.a(v), b.b(v)], i = fiosAB(n)[0].findIndex((f, k) => v[f] !== v[fiosAB(n)[1][k]]);
        return `${x} ${x > y ? '&gt;' : x < y ? '&lt;' : '='} ${y}. ${i < 0 ? '<b>Todos os bits são iguais</b>.' : n === 1 ? `<b>A é ${x > y ? 'maior' : 'menor'}</b>.` : `Quem decide é o <b>bit ${n - 1 - i}</b>, o primeiro diferente a partir da esquerda.`}`; },
      desafio: n === 1 ? [{ pedido: 'Faça A menor que B.', inicial: [1, 0], certo: (v) => v.L === 1, dica: 'Com 1 bit, só há uma opção.', acerto: '0 < 1.' }]
        : [{ pedido: 'Faça o bit 0 decidir que A é maior.', inicial: circuito.entradas.map(() => 0), certo: (v) => v.G === 1 && b.a(v) - b.b(v) === 1 && v.A0 === 1,
          erro: (v) => `Agora A = ${b.a(v)} e B = ${b.b(v)}. Todos os bits à esquerda do bit 0 precisam empatar.`, acerto: 'Só o último bit é diferente, e ele desempatou.' }],
    };
  },
  textos: ['Compara dois números sem sinal e ativa exatamente uma de três saídas: A > B, A = B ou A < B.',
    'Ordenar valores, controlar limites e decidir desvios condicionais.',
    'Lê os bits a partir do mais significativo. O primeiro par diferente decide; se nenhum for diferente, há empate.',
    'Uma célula por bit. Cada uma recebe a decisão anterior (maior, menor) e a repassa. No fim, uma NOR indica igualdade: nem maior, nem menor. Clique em um bloco para abri-lo.',
    'O termostato liga o ar-condicionado quando a temperatura medida é maior que a escolhida.',
    'Compare 0111 com 1000. Por que os três bits em 1 de A não o tornam maior?'],
};
