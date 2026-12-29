// Fichas dos registradores e contadores. Todos capturam na borda de subida.
import { barramento, numero, palavra } from './ajudas.js';
import { circuitoRegistrador, circuitoDeslocamento, circuitoContador } from './circuitos-memoria.js';
import { desenhoColunas, desenhoDeslocamento } from '../ui/desenho-memoria.js';

const REG = 'Registradores', CONT = 'Contadores';
const LARGURAS = { param: 'bits', rotulo: 'Quantidade de bits', valores: [4, 8], inicial: 4, texto: (n) => `${n} bits` };
const num = (v, fios) => (fios.some((f) => v[f] === 'X') ? 'X' : numero(v, fios));
const mudou = (v, s, q) => { const [a, b] = [num(s.antes, q), num(v, q)]; return a === b ? `<b>Q continua em ${b}</b>` : `<b>Q passou de ${a} para ${b}</b>`; };
const comNumero = (nome, x, n) => Object.fromEntries(barramento(nome, n).map((f, i) => [f, (x >> (n - 1 - i)) & 1]));

const REGISTRADOR = {
  id: 'registrador', menu: 'Registrador', nome: 'Registrador com carga', familia: REG, umaVisao: true, borda: 'subida', opcoes: LARGURAS, rotulos: { CL: 'Limpa' },
  expressao: 'Carga = 1: Qf = D', expressaoFalada: 'Com Carga em 1, Q futuro é D',
  criar(n) {
    const circuito = circuitoRegistrador(n), D = barramento('D', n), Q = barramento('Q', n), exemplo = n === 4 ? 10 : 75;
    return { circuito, bits: Q, dentro: (e) => desenhoColunas(circuito, { n, registra: true }, e), inicial: { ...comNumero('D', exemplo, n), Carga: 1, CK: 0, CL: 1 },
      sinais: [{ net: 'CK' }, { fios: D, nome: 'D' }, { net: 'Carga' }, { net: 'CL', nome: 'Limpa' }, { fios: Q, nome: 'Q' }],
      tabela: { colunas: ['Limpa', 'Carga', 'CK', 'Qf'], div: 3, linhas: [{ quando: { CL: 0 }, celulas: [0, '–', '–', 0] }, { quando: { CL: 1, Carga: 0 }, celulas: [1, 0, '↑', 'Qa'] }, { quando: { CL: 1, Carga: 1 }, celulas: [1, 1, '↑', 'D'] }] },
      leitura: (v, s) => (!v.CL ? `<b>Limpa = 0</b> zera os ${n} bits na hora. ${mudou(v, s, Q)}.`
        : s.evento?.borda === 'subida' ? (v.Carga ? `Subida com Carga = 1: D = ${num(v, D)} foi <b>carregado</b>. ${mudou(v, s, Q)}.` : `Subida com Carga = 0: cada flip-flop regravou o próprio Q. ${mudou(v, s, Q)}.`)
          : `Guardado: <b>${palavra(v, Q)} = ${num(v, Q)}</b>. ${v.Carga ? `Na próxima subida entra D = ${num(v, D)}.` : 'Com Carga = 0, D é ignorado.'}`),
      desafio: [
        { pedido: `Guarde o número ${n === 4 ? 6 : 20}.`, inicial: { ...comNumero('D', 0, n), Carga: 0, CK: 0, CL: 1 }, certo: (v) => num(v, Q) === (n === 4 ? 6 : 20), dica: 'Escreva o número em D, ligue Carga e dê uma subida de clock.', acerto: 'Todos os bits entraram na mesma borda.', solucao: [{ ...comNumero('D', n === 4 ? 6 : 20, n), Carga: 1 }, { CK: 1 }] },
        { pedido: 'Com 9 guardado, dê um pulso sem perder o valor.', inicial: { ...comNumero('D', 3, n), Carga: 1, CK: 0, CL: 1 }, estado: 9, certo: (v, s) => num(v, Q) === 9 && s.bordas.subida > 0 && num(v, D) !== 9, dica: 'Desligue Carga antes do pulso.', acerto: 'O clock não parou: cada bit recebeu de volta o próprio valor.', solucao: [{ Carga: 0 }, { CK: 1 }] }] };
  },
  textos: ['Um grupo de flip-flops D com o mesmo clock. Guarda um número inteiro de uma vez.', 'Guardar operandos, endereços e resultados. O acumulador e o PC do Neander são registradores de 8 bits.',
    'Com Carga = 1, o MUX leva D ao flip-flop. Com Carga = 0, leva o próprio Q de volta: o clock continua batendo, mas o valor não muda. Limpa = 0 zera tudo sem esperar o clock.',
    'Por bit: um MUX 2:1 e um flip-flop D com Limpa. Clique em um bloco para abri-lo.', 'O visor de uma balança que congela o peso quando você aperta “memória”.',
    'Por que é melhor usar Carga com um MUX do que simplesmente desligar o clock?'],
};
const DESLOCAMENTO = {
  id: 'deslocamento', menu: 'Deslocamento', nome: 'Registrador de deslocamento', familia: REG, umaVisao: true, borda: 'subida', opcoes: LARGURAS, rotulos: { E: 'Entrada' }, captura: ['E'],
  expressao: 'Entrada → Q → Q → …', expressaoFalada: 'A cada subida, cada bit passa para o flip-flop à direita',
  criar(n) {
    const circuito = circuitoDeslocamento(n), Q = barramento('Q', n);
    return { circuito, bits: Q, dentro: (e) => desenhoDeslocamento(circuito, n, e), inicial: { E: 1, CK: 0 },
      sinais: [{ net: 'CK' }, { net: 'E', nome: 'Entrada' }, ...(n === 4 ? Q.map((net) => ({ net })) : [{ fios: Q, nome: 'Q', binario: true }])],
      tabela: { colunas: ['CK', 'Entrada', `${Q[0]} recebe`, 'demais'], div: 2, linhas: [{ quando: { E: 0 }, celulas: ['↑', 0, 0, 'vizinho'] }, { quando: { E: 1 }, celulas: ['↑', 1, 1, 'vizinho'] }] },
      leitura: (v, s) => (s.evento?.borda === 'subida' ? `Subida: tudo andou uma casa para a direita. ${palavra(s.antes, Q)} → <b>${palavra(v, Q)}</b>. Entrou ${v.E} e saiu ${s.antes.Q0}.` : `Conteúdo: <b>${palavra(v, Q)}</b>. Na próxima subida entra ${v.E} à esquerda.`),
      desafio: [
        { pedido: 'Leve um único 1 até Q0, com os outros bits em 0.', inicial: { E: 0, CK: 0 }, certo: (v) => num(v, Q) === 1, dica: `Entre com 1 por uma só subida; depois, mantenha 0 por mais ${n - 1}.`, acerto: `O bit levou ${n} subidas para atravessar o registrador.`,
          solucao: [{ E: 1 }, { CK: 1 }, { CK: 0 }, { E: 0 }, ...Array.from({ length: n - 1 }, () => [{ CK: 1 }, { CK: 0 }]).flat()] }] };
  },
  textos: ['Flip-flops em fila: a saída de um é a entrada do próximo. A cada pulso, os bits andam uma casa.', 'Comunicação serial, que envia um bit por vez, e deslocamentos na ULA: andar uma casa para a direita divide o número por 2.',
    'Na subida, todos capturam ao mesmo tempo o valor que o vizinho tinha <strong>antes</strong> da borda. Por isso o bit anda só uma casa por pulso.',
    'Flip-flops D com o mesmo clock. O bit entra à esquerda, em Q mais significativo, e sai em Q0.', 'Letreiros luminosos em que a mensagem corre pela tela.',
    'Troque, na imaginação, os flip-flops por latches D. O que aconteceria com o bit enquanto CK = 1?'],
};

const linhasContador = (m, proximo) => Array.from({ length: m }, (_, q) => ({ estado: q, celulas: [q, q.toString(2).padStart(4, '0'), proximo(q)] }));
const contador = (dados, circuito, opcoes, m, proximo) => {
  const Q = barramento('Q', 4);
  return { circuito, bits: Q, dentro: () => desenhoColunas(circuito, { n: 4, ...opcoes }), inicial: { CK: 0 }, borda: 'subida', umaVisao: true, familia: CONT, rotulos: {},
    sinais: [{ net: 'CK' }, { net: 'Q0' }, { net: 'Q1' }, { net: 'Q2' }, { net: 'Q3' }, { fios: Q, nome: 'Q' }],
    tabela: { colunas: ['Qa', 'binário', 'Qf'], div: 2, linhas: linhasContador(m, proximo) },
    leitura: (v, s) => (s.evento?.borda === 'subida' ? `Subida: ${mudou(v, s, Q)}. ${dados.virada(num(s.antes, Q), num(v, Q))}` : `Contagem: <b>${palavra(v, Q)} = ${num(v, Q)}</b>. O próximo valor, ${proximo(num(v, Q))}, já está pronto na entrada dos flip-flops.`), ...dados };
};
const CRESCENTE = { id: 'contador-crescente', menu: 'Crescente', nome: 'Contador crescente', expressao: 'Qf = Qa + 1', expressaoFalada: 'Q futuro é Q atual mais 1',
  ...contador({ virada: (a) => (a === 15 ? 'Depois de 15, a contagem recomeça em 0.' : '') }, circuitoContador(), {}, 16, (q) => (q + 1) % 16),
  textos: ['Conta os pulsos do clock em binário: 0, 1, 2... até 15, e recomeça.', 'Contar eventos, medir tempo e gerar endereços em sequência. O PC do processador é um contador.',
    'Os meios somadores calculam Q + 1 o tempo todo. Na subida, os flip-flops guardam esse resultado, e o cálculo recomeça com o novo valor.',
    'O incremento do laboratório combinacional mais um registrador, em laço. Um circuito calcula; o outro lembra.', 'O contador de voltas de uma esteira ou de passos em um relógio.',
    'Compare Q0, Q1, Q2 e Q3 no diagrama temporal. Que relação há entre as frequências?'],
  desafio: [{ pedido: 'Faça a contagem passar de 15 para 0.', inicial: { CK: 0 }, estado: 13, certo: (v, s) => num(v, barramento('Q', 4)) === 0 && s.bordas.subida > 0, dica: 'Continue dando pulsos: faltam três.', acerto: '1111 + 1 não cabe em 4 bits, e a contagem volta a 0000.', solucao: [{ CK: 1 }, { CK: 0 }, { CK: 1 }, { CK: 0 }, { CK: 1 }] }] };
const DECRESCENTE = { id: 'contador-decrescente', menu: 'Decrescente', nome: 'Contador decrescente', expressao: 'Qf = Qa − 1', expressaoFalada: 'Q futuro é Q atual menos 1',
  ...contador({ virada: (a) => (a === 0 ? 'Antes de 0 vem 15: a contagem deu a volta.' : '') }, circuitoContador({ desce: true }), {}, 16, (q) => (q + 15) % 16),
  textos: ['Conta para trás: 15, 14, 13... até 0, e volta a 15.', 'Temporizadores: carrega-se um tempo e conta-se até zero.',
    'Cada bloco −1 subtrai do bit o empréstimo que vem da direita. Um bit só muda quando todos os menos significativos são 0.', 'Quatro subtratores de 1 bit e quatro flip-flops D.', 'O cronômetro regressivo do micro-ondas.',
    'Que alteração faria este contador parar em 0, como no micro-ondas?'],
  desafio: [{ pedido: 'Conte até 0, partindo de 3.', inicial: { CK: 0 }, estado: 3, certo: (v) => num(v, barramento('Q', 4)) === 0, dica: 'São três pulsos.', acerto: '3, 2, 1, 0.', solucao: [{ CK: 1 }, { CK: 0 }, { CK: 1 }, { CK: 0 }, { CK: 1 }] }] };
const MODULO = { id: 'contador-modulo', menu: 'Módulo N', nome: 'Contador de módulo N', familia: CONT, umaVisao: true, borda: 'subida', expressao: 'conta de 0 a N − 1', expressaoFalada: 'Conta de 0 até N menos 1',
  opcoes: { param: 'mod', rotulo: 'Módulo', valores: Array.from({ length: 15 }, (_, i) => i + 2), inicial: 10, texto: (n) => `Módulo ${n}` },
  criar(m) {
    const Q = barramento('Q', 4), dados = contador({ virada: (a) => (a === m - 1 ? `Q era ${m - 1}, o detector pôs <b>segue = 0</b> e a contagem voltou a 0.` : '') }, circuitoContador({ modulo: m }), { modulo: m }, m, (q) => (q + 1) % m);
    return { ...dados, sinais: [...dados.sinais, { net: 'segue' }],
      desafio: [{ pedido: `Complete um ciclo: volte a 0 depois de ${m - 1}.`, inicial: { CK: 0 }, estado: Math.max(0, m - 3), certo: (v, s) => num(v, Q) === 0 && s.viu((a) => num(a, Q) === m - 1), dica: 'Dê pulsos e observe “segue”.', acerto: `São ${m} estados, de 0 a ${m - 1}.`, solucao: Array.from({ length: 3 }, () => [{ CK: 1 }, { CK: 0 }]).flat() }] };
  },
  textos: ['Conta N valores, de 0 a N − 1, e recomeça. Escolha N entre 2 e 16.', 'Relógios digitais: módulo 10 para as unidades e módulo 6 para as dezenas de minutos e segundos.',
    'Um detector reconhece o último valor e põe “segue” em 0. As ANDs bloqueiam a soma, e a próxima subida grava 0.', 'O contador crescente com quatro ANDs e um detector. Etiquetas de mesmo nome são o mesmo fio.',
    'O dígito das unidades de segundo: depois do 9 vem o 0.', 'Por que o detector só precisa olhar os bits que valem 1 em N − 1?'],
};
export const REGISTRADORES_E_CONTADORES = [REGISTRADOR, DESLOCAMENTO, CRESCENTE, DECRESCENTE, MODULO];
