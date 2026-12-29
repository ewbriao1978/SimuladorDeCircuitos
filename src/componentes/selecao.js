// Multiplexadores, demultiplexadores, decodificador e codificador.
import { g, bloco, numero } from './ajudas.js';

const mux = 'Multiplexadores', cod = 'Codificação';
const NEG = { nS: "S'", nS0: "S0'", nS1: "S1'", nD2: "D2'" };

export const MUX_2 = {
  id: 'mux-2', menu: 'MUX 2:1', nome: 'Multiplexador 2:1', familia: mux, rotulos: NEG,
  expressao: "Y = S' · D0 + S · D1", expressaoFalada: 'Y é D0 quando S é 0, e D1 quando S é 1',
  circuito: { entradas: ['D0', 'D1', 'S'], saidas: ['Y'], portas: [g('n', 'NOT', ['S'], 'nS'), g('a', 'AND', ['D0', 'nS'], 'p0'), g('b', 'AND', ['D1', 'S'], 'p1'), g('o', 'OR', ['p0', 'p1'], 'Y')] },
  inicial: [1, 0, 0],
  leitura: (v) => `S = ${v.S} seleciona <b>D${v.S}</b>, que vale ${v[`D${v.S}`]}: <b>Y = ${v.Y}</b>. A outra entrada é ignorada.`,
  textos: ['Uma chave seletora digital: escolhe uma de duas entradas de dados e a copia na saída.',
    'Decidir de onde vem um dado. O caminho de dados de um processador é cheio de multiplexadores.',
    'Com S = 0, a AND de cima deixa D0 passar e a de baixo fica em 0. Com S = 1, é o contrário.',
    'Duas ANDs que funcionam como portões, um inversor para o seletor e uma OR que reúne os caminhos.',
    'O botão que alterna o som da TV entre a caixa interna e o fone.',
    'Como usar um MUX 2:1 para construir uma porta NOT? Dica: ligue valores fixos em D0 e D1.'],
  desafio: [{ pedido: 'Faça Y = 1 usando a entrada D1, com D0 = 0.', inicial: [1, 0, 0], certo: (v) => v.Y === 1 && v.S === 1 && v.D0 === 0, dica: 'Selecione D1 com S = 1 e zere D0.', acerto: 'S = 1 abriu o caminho de D1.' }],
};

export const MUX_4 = {
  id: 'mux-4', menu: 'MUX 4:1', nome: 'Multiplexador 4:1', familia: mux, rotulos: NEG,
  expressao: 'Y = D[S1 S0]', expressaoFalada: 'Y é a entrada D cujo número está em S1 S0',
  circuito: { entradas: ['D0', 'D1', 'D2', 'D3', 'S1', 'S0'], saidas: ['Y'], portas: [
    g('n1', 'NOT', ['S1'], 'nS1'), g('n0', 'NOT', ['S0'], 'nS0'),
    g('a0', 'AND', ['D0', 'nS1', 'nS0'], 'p0'), g('a1', 'AND', ['D1', 'nS1', 'S0'], 'p1'), g('a2', 'AND', ['D2', 'S1', 'nS0'], 'p2'), g('a3', 'AND', ['D3', 'S1', 'S0'], 'p3'),
    g('o', 'OR', ['p0', 'p1', 'p2', 'p3'], 'Y')] },
  inicial: [0, 0, 1, 0, 1, 0],
  leitura: (v) => { const i = numero(v, ['S1', 'S0']); return `S1 S0 = ${v.S1}${v.S0} seleciona <b>D${i}</b>, que vale ${v[`D${i}`]}: <b>Y = ${v.Y}</b>.`; },
  textos: ['Escolhe uma de quatro entradas. O número da entrada é dado, em binário, por S1 S0.',
    'Escolher entre várias origens, como o resultado de cada operação dentro da ULA.',
    'Cada AND reconhece uma combinação de S1 S0. Só ela deixa o seu dado passar; as outras ficam em 0.',
    'Dois inversores, quatro ANDs de três entradas e uma OR de quatro.',
    'Uma central de câmeras que mostra na tela a câmera de número escolhido.',
    'Quantos bits de seleção são necessários para 16 entradas? E para 100?'],
  desafio: [{ pedido: 'Leve D3 = 1 até a saída, com as outras entradas em 0.', inicial: [0, 0, 0, 0, 0, 0], certo: (v) => v.Y === 1 && v.D3 === 1 && !v.D0 && !v.D1 && !v.D2, dica: 'Três é 11 em binário.', acerto: 'S1 S0 = 11 seleciona D3.' }],
};

const D8 = Array.from({ length: 8 }, (_, i) => `D${i}`);
const casoMux = (i, dado) => [...D8.map((_, k) => (k === i ? dado : 1 - dado)), (i >> 2) & 1, (i >> 1) & 1, i & 1];
export const MUX_8 = {
  id: 'mux-8', menu: 'MUX 8:1', nome: 'Multiplexador 8:1', familia: mux, blocosClicaveis: true,
  expressao: 'Y = D[S2 S1 S0]', expressaoFalada: 'Y é a entrada D cujo número está em S2 S1 S0',
  circuito: { entradas: [...D8, 'S1', 'S0', 'S2'], saidas: ['Y'], portas: [
    bloco(MUX_4, 'm0', 'MUX 4:1', 'multiplexador de D0 a D3', { D0: 'D0', D1: 'D1', D2: 'D2', D3: 'D3', S1: 'S1', S0: 'S0' }, { Y: 'Y0' }),
    bloco(MUX_4, 'm1', 'MUX 4:1', 'multiplexador de D4 a D7', { D0: 'D4', D1: 'D5', D2: 'D6', D3: 'D7', S1: 'S1', S0: 'S0' }, { Y: 'Y1' }),
    bloco(MUX_2, 'm2', 'MUX 2:1', 'multiplexador final', { D0: 'Y0', D1: 'Y1', S: 'S2' }, { Y: 'Y' })] },
  grupos: [{ nome: 'D0–D7', fios: D8, bruto: true }, { nome: 'S2 S1 S0', fios: ['S2', 'S1', 'S0'] }, { nome: 'Y', fios: ['Y'], saida: true }],
  casos: [0, 3, 4, 7].map((i) => { const c = casoMux(i, 1); return [...c.slice(0, 8), c[9], c[10], c[8]]; }),
  inicial: [0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 1],
  leitura: (v) => { const i = numero(v, ['S2', 'S1', 'S0']); return `S2 S1 S0 = ${v.S2}${v.S1}${v.S0} seleciona <b>D${i}</b>, que vale ${v[`D${i}`]}: <b>Y = ${v.Y}</b>.`; },
  textos: ['Escolhe uma de oito entradas com três bits de seleção.',
    'Mostra como ampliar um circuito combinando circuitos menores.',
    'S1 S0 escolhem um dado em cada metade. S2 decide qual metade chega à saída.',
    'Em cascata: dois MUX 4:1 e um MUX 2:1. Clique em um bloco para abri-lo com os valores atuais.',
    'Um seletor de oito sensores que envia um por vez ao mesmo conversor.',
    'Desenhe um MUX 16:1 usando apenas MUX 4:1. Quantos são necessários?'],
  desafio: [{ pedido: 'Selecione D6.', inicial: [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0], certo: (v) => numero(v, ['S2', 'S1', 'S0']) === 6 && v.Y === 1, erro: (v) => `S2 S1 S0 seleciona D${numero(v, ['S2', 'S1', 'S0'])}. Escreva 6 em binário e mantenha D6 = 1.`, acerto: '6 = 110: S2 = 1 escolhe a metade de baixo, e 10 escolhe a terceira entrada dela.' }],
};

export const DEMUX_2 = {
  id: 'demux-2', menu: 'DEMUX 1:2', nome: 'Demultiplexador 1:2', familia: mux, rotulos: NEG,
  expressao: "<span>Y0 = D · S'</span> &nbsp; <span>Y1 = D · S</span>", expressaoFalada: 'Y0 é D e não S; Y1 é D e S',
  circuito: { entradas: ['D', 'S'], saidas: ['Y0', 'Y1'], portas: [g('n', 'NOT', ['S'], 'nS'), g('a', 'AND', ['D', 'nS'], 'Y0'), g('b', 'AND', ['D', 'S'], 'Y1')] },
  inicial: [1, 0],
  leitura: (v) => `S = ${v.S} envia D = ${v.D} para <b>Y${v.S}</b>. A outra saída fica em 0.`,
  textos: ['O inverso do multiplexador: uma entrada de dados e duas saídas. O seletor escolhe o destino.',
    'Entregar um dado ou um comando a um entre vários destinos.',
    'A saída selecionada copia D. A outra fica em 0.',
    'Duas ANDs e um inversor.',
    'O desvio de trilhos: o trem é o mesmo, e a alavanca escolhe a linha.',
    'Com D = 0, dá para saber qual saída está selecionada olhando só para Y0 e Y1?'],
  desafio: [{ pedido: 'Faça o dado sair por Y1.', inicial: [0, 0], certo: (v) => v.Y1 === 1, dica: 'É preciso haver dado (D = 1) e o destino certo.', acerto: 'S = 1 abriu o caminho de Y1.' }],
};
export const DEMUX_4 = {
  id: 'demux-4', menu: 'DEMUX 1:4', nome: 'Demultiplexador 1:4', familia: mux, rotulos: NEG,
  expressao: 'Y[S1 S0] = D', expressaoFalada: 'A saída de número S1 S0 recebe D',
  circuito: { entradas: ['D', 'S1', 'S0'], saidas: ['Y0', 'Y1', 'Y2', 'Y3'], portas: [
    g('n1', 'NOT', ['S1'], 'nS1'), g('n0', 'NOT', ['S0'], 'nS0'),
    g('a0', 'AND', ['D', 'nS1', 'nS0'], 'Y0'), g('a1', 'AND', ['D', 'nS1', 'S0'], 'Y1'), g('a2', 'AND', ['D', 'S1', 'nS0'], 'Y2'), g('a3', 'AND', ['D', 'S1', 'S0'], 'Y3')] },
  inicial: [1, 1, 0],
  leitura: (v) => `S1 S0 = ${v.S1}${v.S0} envia D = ${v.D} para <b>Y${numero(v, ['S1', 'S0'])}</b>. As outras saídas ficam em 0.`,
  textos: ['Uma entrada de dados e quatro saídas. S1 S0 escolhem qual delas recebe o dado.',
    'Distribuir um sinal, como o comando de escrita que deve chegar a um só registrador.',
    'Cada AND reconhece uma combinação de S1 S0 e só ela deixa D passar.',
    'Dois inversores e quatro ANDs de três entradas.',
    'O carteiro: a carta é o dado, e o endereço escolhe a caixa.',
    'Fixe D = 1 e compare com o decodificador 2:4. O que você nota?'],
  desafio: [{ pedido: 'Entregue o dado em Y3.', inicial: [1, 0, 0], certo: (v) => v.Y3 === 1, dica: 'Três é 11 em binário, e D precisa ser 1.', acerto: 'S1 S0 = 11 leva a Y3.' }],
};

export const DECODIFICADOR = {
  id: 'decodificador', menu: 'Decodificador 2:4', nome: 'Decodificador 2:4', familia: cod, rotulos: { nA1: "A1'", nA0: "A0'" },
  expressao: 'Y[A1 A0] = 1', expressaoFalada: 'A saída de número A1 A0 vale 1',
  circuito: { entradas: ['A1', 'A0'], saidas: ['Y0', 'Y1', 'Y2', 'Y3'], portas: [
    g('n1', 'NOT', ['A1'], 'nA1'), g('n0', 'NOT', ['A0'], 'nA0'),
    g('a0', 'AND', ['nA1', 'nA0'], 'Y0'), g('a1', 'AND', ['nA1', 'A0'], 'Y1'), g('a2', 'AND', ['A1', 'nA0'], 'Y2'), g('a3', 'AND', ['A1', 'A0'], 'Y3')] },
  inicial: [1, 0],
  leitura: (v) => `O código ${v.A1}${v.A0} é o número ${numero(v, ['A1', 'A0'])}: só <b>Y${numero(v, ['A1', 'A0'])}</b> fica em 1.`,
  textos: ['Recebe um número em binário e ativa a saída que tem esse número.',
    'Escolher uma posição de memória, um registrador ou um dispositivo a partir do seu endereço.',
    'Cada AND reconhece um dos quatro códigos. Sempre há exatamente uma saída em 1.',
    'Dois inversores e quatro ANDs de duas entradas.',
    'O painel do elevador: o andar chega em binário, e uma só lâmpada acende.',
    'Uma memória de 16 posições precisa de um decodificador com quantas entradas e quantas saídas?'],
  desafio: [
    { pedido: 'Ative Y1.', inicial: [1, 1], certo: (v) => v.Y1 === 1, dica: 'Escreva 1 com dois bits.', acerto: '01 é o número 1.' },
    { pedido: 'Ative Y2.', inicial: [0, 1], certo: (v) => v.Y2 === 1, dica: 'Escreva 2 com dois bits.', acerto: '10 é o número 2.' }],
};
export const CODIFICADOR = {
  id: 'codificador', menu: 'Codificador 4:2', nome: 'Codificador 4:2 com prioridade', familia: cod, rotulos: NEG,
  expressao: "<span>Y1 = D3 + D2</span> &nbsp; <span>Y0 = D3 + D2'·D1</span>", expressaoFalada: 'Y1 Y0 é o número da maior entrada ativa',
  circuito: { entradas: ['D3', 'D2', 'D1', 'D0'], saidas: ['Y1', 'Y0', 'V'], portas: [
    g('o1', 'OR', ['D3', 'D2'], 'Y1'), g('n', 'NOT', ['D2'], 'nD2'), g('a', 'AND', ['nD2', 'D1'], 'p'), g('o0', 'OR', ['D3', 'p'], 'Y0'), g('v', 'OR', ['D3', 'D2', 'D1', 'D0'], 'V')] },
  inicial: [0, 1, 0, 0],
  leitura: (v) => { const ativas = [3, 2, 1, 0].filter((i) => v[`D${i}`]);
    return !ativas.length ? 'Nenhuma entrada ativa: <b>V = 0</b> avisa que o código 00 não vale.'
      : `${ativas.length > 1 ? `Há ${ativas.length} entradas ativas; vence a de maior número, ` : 'A entrada ativa é '}<b>D${ativas[0]}</b>: código <b>${v.Y1}${v.Y0}</b>.`; },
  textos: ['O caminho contrário do decodificador: indica, em binário, o número da entrada ativa.',
    'Transformar teclas, botões ou pedidos de interrupção em um código numérico.',
    'Se várias entradas estão ativas, vale a de maior número. A saída V (válido) indica se há alguma.',
    'Três ORs, uma AND e um inversor. O inversor em D2 impede que D1 interfira quando D2 já venceu.',
    'Em um teclado numérico, apertar o 3 e o 1 juntos registra o 3.',
    'Sem a prioridade, com Y0 = D3 + D1, que código sairia com D2 e D1 ativos? Ele faria sentido?'],
  desafio: [
    { pedido: 'Obtenha o código 01.', inicial: [0, 0, 0, 0], certo: (v) => v.Y1 === 0 && v.Y0 === 1, dica: 'Ative D1 sem ativar nenhuma de número maior.', acerto: 'D1 é a maior entrada ativa.' },
    { pedido: 'Faça V = 1 com código 00.', inicial: [0, 0, 1, 0], certo: (v) => v.V === 1 && !v.Y1 && !v.Y0, dica: 'O código 00 é o da entrada D0.', acerto: 'Só D0 está ativa. Sem V, seria impossível distinguir de “nenhuma”.' }],
};
