// Somadores, subtrator e incremento.
import { g, bloco, barramento, numero, palavra, bitsDe } from './ajudas.js';
import { circuitoCadeia, desenhoCadeia, desenhoDoisSomadores } from '../ui/cadeia.js';

const familia = 'Aritmética';
const ROTULOS_SOMA = { S: 'Σ', S3: 'Σ3', S2: 'Σ2', S1: 'Σ1', S0: 'Σ0' };

export const MEIO_SOMADOR = {
  id: 'meio-somador', menu: 'Meio somador', nome: 'Meio somador', familia, rotulos: ROTULOS_SOMA,
  expressao: '<span>Σ = A ⊕ B</span> &nbsp; <span>Cout = A · B</span>', expressaoFalada: 'Soma é A ou exclusivo B; Cout é A e B',
  circuito: { entradas: ['A', 'B'], saidas: ['Cout', 'S'], portas: [g('x', 'XOR', ['A', 'B'], 'S'), g('e', 'AND', ['A', 'B'], 'Cout')] },
  leitura: (v) => `${v.A} + ${v.B} = <b>${v.A + v.B}</b>, em binário <b>${v.Cout}${v.S}</b>${v.Cout ? ': o resultado não cabe em 1 bit e gera vai-um' : ''}.`,
  textos: ['Circuito que soma dois bits e entrega a soma (Σ) e o vai-um (Cout, ou Va).',
    'É a primeira peça da soma binária e serve sozinho para somar o bit menos significativo.',
    'A soma é 1 quando os bits são diferentes: isso é uma XOR. O vai-um é 1 quando os dois são 1: isso é uma AND.',
    'Uma XOR e uma AND ligadas às mesmas entradas.',
    'Contar quantas de duas chaves estão ligadas: 0, 1 ou 2, em binário.',
    'Por que ele se chama “meio”? O que falta para somar o segundo bit de dois números?'],
  desafio: [
    { pedido: 'Produza o resultado 10 em binário (dois).', inicial: [0, 0], certo: (v) => v.Cout === 1, dica: 'Para haver vai-um, os dois bits precisam ser 1.', acerto: '1 + 1 = 2, que é 10 em binário.' },
    { pedido: 'Faça Σ = 1 sem vai-um, com A = 0.', inicial: [1, 1], certo: (v) => v.S === 1 && v.A === 0, dica: 'Só um dos bits deve ser 1.', acerto: '0 + 1 = 1.' }],
};

export const SOMADOR_COMPLETO = {
  id: 'somador-completo', menu: 'Somador completo', nome: 'Somador completo', familia, rotulos: ROTULOS_SOMA,
  expressao: '<span>Σ = A ⊕ B ⊕ Cin</span> &nbsp; <span>Cout = A·B + Cin·(A ⊕ B)</span>', expressaoFalada: 'Soma é A ou exclusivo B ou exclusivo Cin; Cout é A e B, ou Cin e A ou exclusivo B',
  circuito: { entradas: ['A', 'B', 'Cin'], saidas: ['Cout', 'S'], portas: [
    g('x1', 'XOR', ['A', 'B'], 'p'), g('x2', 'XOR', ['p', 'Cin'], 'S'), g('e1', 'AND', ['p', 'Cin'], 'r'), g('e2', 'AND', ['A', 'B'], 'q'), g('ou', 'OR', ['r', 'q'], 'Cout')] },
  leitura: (v) => `${v.A} + ${v.B} + ${v.Cin} = <b>${v.A + v.B + v.Cin}</b>, em binário <b>${v.Cout}${v.S}</b>.`,
  textos: ['Soma três bits: A, B e o vem-um (Cin, ou Ve). Entrega a soma (Σ) e o vai-um (Cout, ou Va).',
    'Encadeado, soma números de qualquer tamanho. É uma das peças centrais da ULA.',
    'Σ é 1 quando há um número ímpar de entradas em 1. Cout é 1 quando há duas ou três.',
    'Dois meios somadores e uma OR: Cout = A · B + Cin · (A ⊕ B).',
    'Na conta armada, é o que você faz em cada coluna: soma os dois algarismos e o “vai um” que veio da direita.',
    'As notas de aula usam Va = Ve · (E0 + E1) + E0 · E1, com OR no lugar da XOR. Por que o resultado é o mesmo?'],
  desafio: [
    { pedido: 'Faça a soma dar 3.', inicial: [0, 0, 0], certo: (v) => v.S === 1 && v.Cout === 1, dica: 'Três é 11 em binário: Σ e Cout devem valer 1.', acerto: '1 + 1 + 1 = 3, ou 11 em binário.' },
    { pedido: 'Gere vai-um com A = 0.', inicial: [0, 0, 0], certo: (v) => v.Cout === 1 && v.A === 0, dica: 'São necessários dois 1 entre as três entradas.', acerto: 'B e Cin somaram 2: Σ = 0 e vai um.' }],
};

const [A4, B4, S4] = ['A', 'B', 'S'].map((b) => barramento(b, 4));
const paraEntradas = (a, b, extra = []) => [...bitsDe(a, 4), ...bitsDe(b, 4), ...extra];

const SPEC_SOMA = { n: 4, celula: { circuito: SOMADOR_COMPLETO.circuito, titulo: 'Σ', ficha: 'somador-completo', nome: 'somador completo' }, fluxo: 'esquerda',
  elos: [{ entra: 'Cin', sai: 'Cout', inicio: 'Cin', fim: 'Cout' }], barramentos: ['A', 'B'], porBit: 'S', entradas: ['Cin'], saidasAntes: ['Cout'] };
const SPEC_SOMA_V = { ...SPEC_SOMA, passo: 136, medeElo: true, overflow: 'V', saidas: ['V'], extras: [g('estouro', 'XOR', ['Cout3', 'Cout'], 'V')] };
const CIRCUITO_SOMA = circuitoCadeia(SPEC_SOMA_V);

/** Lê um número sem sinal de n bits em complemento de dois. */
const comSinal = (x, n) => (x >= 2 ** (n - 1) ? x - 2 ** n : x);
const escrever = (x) => (x < 0 ? `−${-x}` : `${x}`);
const parcela = (x) => (x < 0 ? `(${escrever(x)})` : `${x}`);
/** As duas leituras da mesma soma: sem sinal (Cout) e com sinal (V). */
function lerSoma(v, a, b, n) {
  const [sa, sb] = [comSinal(a, n), comSinal(b, n)], mais = v.Cin ? ' + 1' : '', max = 2 ** n - 1, meio = 2 ** (n - 1);
  const total = a + b + v.Cin, st = sa + sb + v.Cin;
  return `${a} + ${b}${mais} = <b>${total}</b>.<br><b>Sem sinal:</b> ${v.Cout ? `passa de ${max}, vai um (Cout = 1) e sobra Σ = ${total - 2 ** n}` : `cabe em ${n} bits (Cout = 0)`}.<br>`
    + `<b>Com sinal:</b> ${escrever(sa)} + ${parcela(sb)}${mais} = ${escrever(st)} ${v.V ? `não cabe entre −${meio} e ${meio - 1}: overflow (V = 1), e Σ parece ${escrever(comSinal(total % 2 ** n, n))}` : 'cabe, sem overflow (V = 0)'}.`;
}

export const SOMADOR_4 = {
  id: 'somador-4', menu: 'Somador de 4 bits', nome: 'Somador de 4 bits', familia, rotulos: ROTULOS_SOMA, blocosClicaveis: true,
  expressao: '<span>Σ = A + B + Cin</span> &nbsp; <span>V = C3 ⊕ Cout</span>', expressaoFalada: 'Soma é A mais B mais Cin, em números de 4 bits; V é C3 ou exclusivo Cout',
  circuito: CIRCUITO_SOMA, desenho: (estreito) => desenhoCadeia(SPEC_SOMA_V, CIRCUITO_SOMA, estreito),
  grupos: [{ nome: 'A', fios: A4 }, { nome: 'B', fios: B4 }, { nome: 'Cin', fios: ['Cin'] }, { nome: 'Cout Σ', fios: ['Cout', ...S4], saida: true }, { nome: 'V', fios: ['V'], saida: true }],
  casos: [paraEntradas(2, 3, [0]), paraEntradas(5, 3, [0]), paraEntradas(15, 1, [0]), paraEntradas(8, 8, [0]), paraEntradas(15, 15, [1])],
  inicial: paraEntradas(5, 3, [0]),
  leitura: (v) => lerSoma(v, numero(v, A4), numero(v, B4), 4),
  textos: ['Quatro somadores completos em cadeia. Cada um cuida de uma coluna da conta.',
    'Somar números inteiros. A mesma ideia, com 32 ou 64 células, está na ULA dos processadores.',
    'O vai-um de cada bit (C1, C2, C3) entra como vem-um do bit à esquerda. Cin recebe um vai-um de fora; Cout entrega o do último bit. Cout = 1 indica que a soma <strong>sem sinal</strong> passou de 15. V = 1 indica overflow <strong>com sinal</strong>: C3 e Cout são diferentes.',
    'Ligando o Cout de uma célula ao Cin da seguinte; uma XOR compara os dois últimos vai-uns e gera V. Clique em um bloco para abrir o somador completo com os valores daquele bit.',
    'Somar 5 + 3: os três primeiros bits geram vai-um em sequência até formar 1000. Sem sinal é 8, correto. Com sinal é −8, errado: por isso V = 1.',
    'Encontre uma soma em que o vai-um percorra os quatro bits. Por que esse é o caso mais lento?'],
  desafio: [
    { pedido: 'Com A = B = 0, faça Σ = 1 enviando um vem-um.', inicial: paraEntradas(0, 0, [0]), certo: (v) => numero(v, A4) === 0 && numero(v, B4) === 0 && v.S0 === 1, dica: 'Deixe A e B em 0 e ligue Cin, à direita.', acerto: 'O Cin entrou no bit 0 e somou 1.' },
    { pedido: 'Some 6 + 7.', inicial: paraEntradas(0, 0, [0]), certo: (v) => [6, 7].includes(numero(v, A4)) && numero(v, A4) + numero(v, B4) === 13 && !v.Cin,
      erro: (v) => `Agora a conta é ${numero(v, A4)} + ${numero(v, B4)}${v.Cin ? ' + 1 (Cin)' : ''}. Lembre: 6 = 0110 e 7 = 0111.`, acerto: '6 + 7 = 13, ou 1101 em binário.' },
    { pedido: 'Faça A = 15 e gere Cout = 1 somando só 1.', inicial: paraEntradas(15, 0, [0]), certo: (v) => numero(v, A4) === 15 && v.Cout && numero(v, B4) + v.Cin === 1,
      erro: (v) => `A = ${numero(v, A4)}, B = ${numero(v, B4)} e Cout = ${v.Cout}. O máximo em 4 bits é 15; passe dele por 1.`, acerto: 'Sem sinal, 16 não cabe. Com sinal, a conta é −1 + 1 = 0, e V = 0: vai-um não é o mesmo que overflow.' },
    { pedido: 'Provoque overflow (V = 1) com Cout = 0.', inicial: paraEntradas(2, 3, [0]), certo: (v) => v.V === 1 && !v.Cout, dica: 'Some dois positivos (até 7) cujo resultado passe de 7.', acerto: 'Dois positivos deram um resultado que parece negativo: C3 = 1 e Cout = 0.' }],
};

const SPEC_SUB = { ...SPEC_SOMA, negaB: true, entradas: [], constantes: { um: 1 }, elos: [{ entra: 'Cin', sai: 'Cout', inicio: 'um', fim: 'Cout' }] };
const CIRCUITO_SUB = circuitoCadeia(SPEC_SUB);
export const SUBTRATOR_4 = {
  id: 'subtrator-4', menu: 'Subtrator de 4 bits', nome: 'Subtrator de 4 bits', familia, blocosClicaveis: true, rotulos: { S3: 'D3', S2: 'D2', S1: 'D1', S0: 'D0' },
  expressao: "D = A + B' + 1", expressaoFalada: 'D é A mais o complemento de B mais um',
  circuito: CIRCUITO_SUB, desenho: (estreito) => desenhoCadeia(SPEC_SUB, CIRCUITO_SUB, estreito),
  grupos: [{ nome: 'A', fios: A4 }, { nome: 'B', fios: B4 }, { nome: 'D', fios: S4, saida: true }, { nome: 'Cout', fios: ['Cout'], saida: true }],
  casos: [paraEntradas(7, 3), paraEntradas(5, 5), paraEntradas(3, 7), paraEntradas(0, 1), paraEntradas(15, 8)],
  inicial: paraEntradas(7, 3),
  leitura: (v) => { const [a, b, d] = [A4, B4, S4].map((f) => numero(v, f));
    const inicio = `${a} − ${b} = <b>${a - b}</b>. `, D = `<b>${palavra(v, S4)}</b>`;
    if (v.Cout) return `${inicio}Cout = 1: A ≥ B, não houve empréstimo, e D = ${d} já é a resposta.`;
    return `${inicio}Cout = 0: A &lt; B, houve empréstimo. ` + (a - b >= -8 ? `D = ${D} é ${a - b} em complemento de dois.`
      : `${a - b} não cabe em 4 bits com sinal (o mínimo é −8): D = ${D} são só os 4 bits da direita de 1${palavra(v, S4)}.`); },
  textos: ['Circuito que calcula A − B usando os mesmos somadores completos.',
    'Subtrair e comparar. Com um seletor na entrada B, a ULA soma e subtrai com o mesmo hardware.',
    'Subtrair B é somar o seu complemento de dois: inverte-se cada bit de B e soma-se 1. Aqui o 1 entra pelo Cin.',
    'O somador de 4 bits, com um inversor em cada bit de B e o primeiro vem-um fixo em 1.',
    '7 − 3: 0111 + 1100 + 1 = 1 0100. O Cout = 1 é descartado e sobra 0100, que é 4.',
    'Troque A e B de lugar. Compare os dois resultados em complemento de dois.'],
  desafio: [
    { pedido: 'Obtenha D = 2 com A = 9.', inicial: paraEntradas(9, 0), certo: (v) => numero(v, A4) === 9 && numero(v, S4) === 2,
      erro: (v) => `Agora ${numero(v, A4)} − ${numero(v, B4)} dá D = ${numero(v, S4)}.`, acerto: '9 − 7 = 2.' },
    { pedido: 'Produza −1.', inicial: paraEntradas(4, 4), certo: (v) => numero(v, A4) - numero(v, B4) === -1,
      erro: (v) => `A diferença agora é ${numero(v, A4) - numero(v, B4)}. B deve ser uma unidade maior que A.`, acerto: 'D = 1111, que é −1 em complemento de dois, e Cout = 0.' }],
};

const [A8, B8, S8] = ['A', 'B', 'S'].map((b) => barramento(b, 8));
const metade = (id, base, nome, entraC, saidas) => bloco(SOMADOR_4, id, 'Somador de 4 bits', nome,
  { ...Object.fromEntries([3, 2, 1, 0].flatMap((i) => [[`A${i}`, `A${base + i}`], [`B${i}`, `B${base + i}`]])), Cin: entraC },
  { ...Object.fromEntries([3, 2, 1, 0].map((i) => [`S${i}`, `S${base + i}`])), ...saidas });
const CIRCUITO_8 = { entradas: [...A8, ...B8, 'Cin'], saidas: ['Cout', ...S8, 'V'], portas: [
  metade('baixo', 0, 'somador dos bits 3 a 0', 'Cin', { Cout: 'C4' }), metade('alto', 4, 'somador dos bits 7 a 4', 'C4', { Cout: 'Cout', V: 'V' })] };
const entradas8 = (a, b, c = 0) => [...bitsDe(a, 8), ...bitsDe(b, 8), c];
export const SOMADOR_8 = {
  id: 'somador-8', menu: 'Dois somadores ligados', nome: 'Somador de 8 bits: dois de 4 ligados', familia, blocosClicaveis: true,
  rotulos: Object.fromEntries(S8.map((s) => [s, s.replace('S', 'Σ')])),
  expressao: '<span>Cout (bits 3–0)</span> <span>→ Cin (bits 7–4)</span>', expressaoFalada: 'O Cout do somador dos bits 3 a 0 alimenta o Cin do somador dos bits 7 a 4',
  circuito: CIRCUITO_8, desenho: (estreito) => desenhoDoisSomadores(CIRCUITO_8, estreito),
  grupos: [{ nome: 'A', fios: A8, decimal: true }, { nome: 'B', fios: B8, decimal: true }, { nome: 'Cin', fios: ['Cin'] }, { nome: 'C4', fios: ['C4'], saida: true }, { nome: 'Cout', fios: ['Cout'], saida: true }, { nome: 'Σ', fios: S8, saida: true, decimal: true }, { nome: 'V', fios: ['V'], saida: true }],
  casos: [entradas8(18, 33), entradas8(15, 1), entradas8(127, 1), entradas8(255, 1), entradas8(128, 128), entradas8(255, 0, 1)],
  inicial: entradas8(15, 1),
  leitura: (v) => { const [al, bl] = [A8, B8].map((f) => numero(v, f.slice(4)));
    return `Bits 3–0: ${al} + ${bl}${v.Cin ? ' + 1' : ''} = ${al + bl + v.Cin}, então <b>C4 = ${v.C4}</b> ${v.C4 ? 'leva 16 ao outro somador' : 'não leva nada adiante'}. ${lerSoma(v, numero(v, A8), numero(v, B8), 8)}`; },
  textos: ['Dois somadores de 4 bits ligados por um único fio: o Cout do primeiro é o Cin do segundo.',
    'Somar números maiores do que o somador comporta. Um processador de 8 bits usa a mesma ideia para somar 16 bits: guarda o carry e o usa na soma seguinte.',
    'O somador da direita soma os bits 3 a 0. Se passa de 15, C4 = 1 entra no somador da esquerda, onde vale 16. O Cin livre, à direita, recebe um vem-um de fora; o Cout da esquerda poderia alimentar um terceiro somador.',
    'Dois somadores de 4 bits. V só interessa no da esquerda, onde está o bit de sinal. Clique em um bloco para abri-lo com os valores atuais.',
    '15 + 1: os 4 bits da direita voltam a 0000 e C4 = 1 acende o bit 4. O resultado é 0001 0000, que é 16.',
    'Se o fio C4 fosse cortado e ficasse em 0, quanto daria 15 + 1?'],
  desafio: [
    { pedido: 'Com B = 0, use o Cin para gerar C4 = 1.', inicial: entradas8(7, 0), solucao: entradas8(15, 0, 1), certo: (v) => v.C4 === 1 && numero(v, B8) === 0, dica: 'Deixe B em 0, ponha A3 a A0 em 1 e ligue Cin.', acerto: 'O vem-um atravessou os quatro bits e saiu por C4.' },
    { pedido: 'Faça a soma sem sinal passar de 255.', inicial: entradas8(255, 0), solucao: entradas8(255, 1), certo: (v) => v.Cout === 1, dica: 'Com A = 255, basta somar 1, por B ou por Cin.', acerto: 'Cout = 1: seria preciso um nono bit.' },
    { pedido: 'Some dois positivos e provoque overflow (V = 1).', inicial: entradas8(127, 0), solucao: entradas8(127, 1), certo: (v) => v.V === 1 && !v.A7 && !v.B7, dica: 'Com sinal, o maior valor em 8 bits é 127. Mantenha A7 e B7 em 0.', acerto: 'O resultado passou de 127 e o bit de sinal virou 1: parece negativo.' }],
};

const SPEC_INC = { n: 4, celula: { circuito: { ...MEIO_SOMADOR.circuito }, titulo: '½Σ', ficha: 'meio-somador', nome: 'meio somador' }, fluxo: 'esquerda',
  elos: [{ entra: 'B', sai: 'Cout', inicio: 'um', fim: 'Cout' }], barramentos: ['A'], porBit: 'S', saidasAntes: ['Cout'], constantes: { um: 1 } };
const CIRCUITO_INC = circuitoCadeia(SPEC_INC);
export const INCREMENTO_4 = {
  id: 'incremento-4', menu: 'Incremento de 4 bits', nome: 'Incremento de 4 bits', familia, blocosClicaveis: true, rotulos: ROTULOS_SOMA,
  expressao: 'Σ = A + 1', expressaoFalada: 'Soma é A mais um',
  circuito: CIRCUITO_INC, desenho: (estreito) => desenhoCadeia(SPEC_INC, CIRCUITO_INC, estreito),
  grupos: [{ nome: 'A', fios: A4 }, { nome: 'Cout Σ', fios: ['Cout', ...S4], saida: true }], inicial: bitsDe(3, 4),
  leitura: (v) => `${numero(v, A4)} + 1 = <b>${numero(v, A4) + 1}</b>. ${v.Cout ? 'Em 4 bits, depois de 1111 volta-se a 0000 e Cout = 1.' : `O vai-um parou no primeiro bit 0 de A.`}`,
  textos: ['Soma sempre 1 ao número da entrada.',
    'Avançar contadores. O PC do processador usa um incremento para apontar a próxima instrução.',
    'O 1 entra no bit 0. Enquanto encontra bits em 1, ele os zera e segue; no primeiro 0, vira 1 e para.',
    'Com meios somadores em cadeia. Como B é sempre 0, não é preciso o somador completo.',
    'No hodômetro do carro acontece o mesmo em decimal: 0999 passa a 1000.',
    'Para quais valores de A o vai-um atravessa pelo menos três bits?'],
  desafio: [{ pedido: 'Faça o resultado voltar a zero.', inicial: bitsDe(6, 4), certo: (v) => v.Cout === 1, erro: (v) => `${numero(v, A4)} + 1 ainda cabe em 4 bits.`, acerto: '1111 + 1 = 1 0000: os 4 bits voltam a zero.' }],
};
