// Fichas dos latches (sensíveis a nível) e dos flip-flops (sensíveis a borda).
import { C_SR_NOR, C_SR_NAND, C_SR_CK, C_LATCH_D, C_FF_D, C_FF_D_CL, C_FF_SR, C_FF_JK, C_FF_T, C_NIVEL_BORDA } from './circuitos-memoria.js';
import { desenhoLatchSR, desenhoLatchClock, desenhoFFD, desenhoFFSR, desenhoFFJK, desenhoFFT, desenhoNivelBorda } from '../ui/desenho-memoria.js';

const ROT = { nQ: "Q'", Sn: "S'", Rn: "R'", CL: 'Limpa' };
const LATCH = 'Latches', FF = 'Flip-flops';
const Q2 = [{ net: 'Q' }, { net: 'nQ', nome: "Q'" }];
const L = (quando, celulas, extra) => ({ quando, celulas, ...extra });
/** "Q passou de 0 para 1" ou "Q continua em 1". */
const efeito = (v, s) => (s.antes.Q === v.Q ? `<b>Q continua em ${v.Q}</b>` : `<b>Q passou de ${s.antes.Q} para ${v.Q}</b>`);
const INDET = 'As duas entradas foram soltas juntas: cada porta tenta vencer a outra. O estado é <b>indeterminado (X)</b>; no circuito real, qualquer um dos dois pode ficar.';
/** Excitação: que entradas levam de Qa a Qf. "–" = tanto faz. */
const excitacao = (nomes, linhas) => ({ colunas: ['Qa', 'Qf', ...nomes], div: 2, linhas });

const LATCH_NOR = {
  id: 'latch-sr-nor', menu: 'SR com NOR', nome: 'Latch SR com portas NOR', familia: LATCH, rotulos: ROT, umaVisao: true,
  expressao: "Qf = S + R'·Qa", expressaoFalada: 'Q futuro é S, ou Q atual quando R é 0',
  circuito: C_SR_NOR, dentro: () => desenhoLatchSR('NOR', 'R', 'S'), sinais: [{ net: 'S' }, { net: 'R' }, ...Q2], inicial: { S: 0, R: 0 },
  soltar: { rotulo: 'Soltar S e R juntas', quando: { S: 1, R: 1 }, para: { S: 0, R: 0 } },
  tabela: { colunas: ['S', 'R', 'Qf', ''], div: 2, linhas: [L({ S: 0, R: 0 }, [0, 0, 'Qa', 'guarda']), L({ S: 0, R: 1 }, [0, 1, 0, 'reset']), L({ S: 1, R: 0 }, [1, 0, 1, 'set']), L({ S: 1, R: 1 }, [1, 1, '*', 'erro lógico'])] },
  leitura: (v, s) => (v.Q === 'X' ? INDET : v.S && v.R ? 'S = R = 1 é <b>erro lógico</b>: as duas saídas vão a 0 e deixam de ser opostas. Use o botão para soltar as duas juntas.'
    : v.S ? `S = 1 grava 1 (set): ${efeito(v, s)}.` : v.R ? `R = 1 grava 0 (reset): ${efeito(v, s)}.` : `S = R = 0: o latch <b>guarda</b>. ${efeito(v, s)}, mantido pela realimentação.`),
  textos: ['O menor circuito com memória: duas portas NOR, cada uma ligada à saída da outra. Guarda 1 bit.',
    'É a base dos outros latches, dos flip-flops e das células de memória estática.',
    'S = 1 leva Q a 1; R = 1 leva Q a 0. Com as duas em 0, nada muda: Q segura Q\', e Q\' segura Q. Essa volta do sinal se chama <strong>realimentação</strong>.',
    'Duas NORs cruzadas. Siga o fio que sai de Q: ele entra na porta de baixo, e a saída dela volta para a de cima.',
    'O botão de emergência: um toque para a máquina, e ela continua parada depois que você solta. Só outro botão religa.',
    'Com S = R = 0, Q pode ser 0 ou 1. O que isso mostra sobre a diferença entre este circuito e uma porta comum?'],
  desafio: [
    { pedido: 'Grave 1 e solte a entrada: Q = 1 com S = R = 0.', inicial: { S: 0, R: 0 }, certo: (v) => v.Q === 1 && !v.S && !v.R, dica: 'Leve S a 1 e depois de volta a 0.', acerto: 'A entrada voltou a 0 e o bit ficou. Isso é memória.', solucao: [{ S: 1 }, { S: 0 }] },
    { pedido: 'Provoque o estado indeterminado.', inicial: { S: 0, R: 0 }, certo: (v) => v.Q === 'X', dica: 'Leve S e R a 1 e use o botão que solta as duas juntas.', acerto: 'Por isso S = R = 1 deve ser evitado.', solucao: [{ S: 1 }, { R: 1 }, { S: 0, R: 0 }] }],
};
const LATCH_NAND = {
  id: 'latch-sr-nand', menu: 'SR com NAND', nome: 'Latch SR com portas NAND', familia: LATCH, rotulos: ROT, umaVisao: true,
  expressao: "Qf = S + R'·Qa", expressaoFalada: 'Q futuro é S, ou Q atual quando R é 0',
  circuito: C_SR_NAND, dentro: () => desenhoLatchSR('NAND', 'Sn', 'Rn'), sinais: [{ net: 'Sn', nome: "S'" }, { net: 'Rn', nome: "R'" }, ...Q2], inicial: { Sn: 1, Rn: 1 },
  soltar: { rotulo: "Soltar S' e R' juntas", quando: { Sn: 0, Rn: 0 }, para: { Sn: 1, Rn: 1 } },
  tabela: { colunas: ["S'", "R'", 'Qf', ''], div: 2, linhas: [L({ Sn: 1, Rn: 1 }, [1, 1, 'Qa', 'guarda']), L({ Sn: 1, Rn: 0 }, [1, 0, 0, 'reset']), L({ Sn: 0, Rn: 1 }, [0, 1, 1, 'set']), L({ Sn: 0, Rn: 0 }, [0, 0, '*', 'erro lógico'])] },
  leitura: (v, s) => (v.Q === 'X' ? INDET : !v.Sn && !v.Rn ? "S' = R' = 0 é <b>erro lógico</b>: as duas saídas vão a 1. Use o botão para soltar as duas juntas."
    : !v.Sn ? `S' = 0 grava 1 (set): ${efeito(v, s)}.` : !v.Rn ? `R' = 0 grava 0 (reset): ${efeito(v, s)}.` : `S' = R' = 1: o latch <b>guarda</b>. ${efeito(v, s)}.`),
  textos: ['O latch SR feito com NANDs. As entradas são <strong>ativas em 0</strong>, por isso se chamam S\' e R\'.',
    'Guardar 1 bit. Também é usado para eliminar o repique de botões, que ligam e desligam várias vezes ao serem apertados.',
    'O repouso é 1 e 1. Levar S\' a 0 grava 1; levar R\' a 0 grava 0.',
    'Duas NANDs cruzadas. Uma NAND com uma entrada em 0 sempre dá 1: é assim que S\' = 0 força Q = 1.',
    'Uma chave de duas posições ligada a S\' e R\' gera um único sinal limpo, mesmo que o contato vibre.',
    'Compare com o latch de NORs: qual é o repouso de cada um? E a combinação proibida?'],
  desafio: [{ pedido: 'Grave 1 e volte ao repouso.', inicial: { Sn: 1, Rn: 1 }, certo: (v) => v.Q === 1 && v.Sn === 1 && v.Rn === 1, dica: "Leve S' a 0 e depois de volta a 1.", acerto: "S' já voltou a 1, e Q continua em 1.", solucao: [{ Sn: 0 }, { Sn: 1 }] }],
};
const LATCH_SR_CK = {
  id: 'latch-sr-ck', menu: 'SR com clock', nome: 'Latch SR síncrono', familia: LATCH, rotulos: ROT, nivel: true,
  expressao: "CK = 1: Qf = S + R'·Qa", expressaoFalada: 'Com clock em 1, Q futuro é S, ou Q atual quando R é 0',
  circuito: C_SR_CK, dentro: () => desenhoLatchClock(false), sinais: [{ net: 'CK' }, { net: 'S' }, { net: 'R' }, ...Q2], inicial: { S: 1, CK: 0, R: 0 },
  tabela: { colunas: ['CK', 'S', 'R', 'Qf'], div: 3, linhas: [L({ CK: 0 }, [0, '–', '–', 'Qa']), L({ CK: 1, S: 0, R: 0 }, [1, 0, 0, 'Qa']), L({ CK: 1, S: 0, R: 1 }, [1, 0, 1, 0]), L({ CK: 1, S: 1, R: 0 }, [1, 1, 0, 1]), L({ CK: 1, S: 1, R: 1 }, [1, 1, 1, '*'])] },
  leitura: (v, s) => (v.Q === 'X' ? 'O clock caiu com S = R = 1, soltando as duas portas juntas: o estado é <b>indeterminado (X)</b>.' : !v.CK ? `CK = 0: as portas de entrada estão fechadas e <b>S e R são ignorados</b>. ${efeito(v, s)}.`
    : v.S && v.R ? 'CK = 1 com S = R = 1: <b>erro lógico</b>, as duas saídas em 1.' : v.S ? `CK = 1 e S = 1: ${efeito(v, s)}.` : v.R ? `CK = 1 e R = 1: ${efeito(v, s)}.` : `CK = 1, mas S = R = 0: guarda. ${efeito(v, s)}.`),
  textos: ['Um latch SR com uma terceira entrada, o clock (CK), que decide quando S e R são ouvidas.',
    'Fazer várias partes de um circuito mudarem no momento combinado.',
    'Com CK = 0, as duas NANDs de entrada dão 1, que é o repouso do latch. Com CK = 1, S e R passam.',
    'O latch de NANDs com mais duas NANDs na frente, que funcionam como portões.',
    'Uma porta com crachá: não basta empurrar, é preciso que a tranca esteja liberada naquele momento.',
    'Durante todo o tempo em que CK = 1, quantas vezes Q pode mudar?'],
  desafio: [{ pedido: 'Grave 0 usando o clock.', inicial: { S: 0, CK: 0, R: 0 }, estado: 1, certo: (v) => v.Q === 0, dica: 'R = 1 sozinho não basta: abra o portão com CK = 1.', acerto: 'R só foi ouvida com CK = 1.', solucao: [{ R: 1 }, { CK: 1 }] }],
};
const LATCH_D = {
  id: 'latch-d', menu: 'Latch D', nome: 'Latch D', familia: LATCH, rotulos: ROT, nivel: true, captura: ['D'],
  expressao: 'CK = 1: Qf = D', expressaoFalada: 'Com clock em 1, Q futuro é D',
  circuito: C_LATCH_D, dentro: () => desenhoLatchClock(true), sinais: [{ net: 'CK' }, { net: 'D' }, ...Q2], inicial: { D: 1, CK: 0 },
  tabela: { colunas: ['CK', 'D', 'Qf', ''], div: 2, linhas: [L({ CK: 0 }, [0, '–', 'Qa', 'guarda']), L({ CK: 1, D: 0 }, [1, 0, 0, 'copia D']), L({ CK: 1, D: 1 }, [1, 1, 1, 'copia D'])] },
  leitura: (v, s) => (v.CK ? `CK = 1: o latch está <b>transparente</b> e Q acompanha D. ${efeito(v, s)}.` : s.evento?.borda === 'descida' ? `CK caiu: o latch fechou e <b>guardou ${v.Q}</b>, o último valor de D.` : `CK = 0: o latch está fechado. D pode mudar à vontade: ${efeito(v, s)}.`),
  textos: ['Guarda o valor de D. Tem uma só entrada de dado, o que elimina a combinação proibida do SR.',
    'Guardar um dado enquanto ele está disponível. Dois latches D formam um flip-flop D.',
    'Com CK = 1, Q copia D o tempo todo. Quando CK vai a 0, o último valor fica guardado.',
    'É o latch SR síncrono com um inversor: S = D e R = D\'. Assim, S e R nunca são iguais.',
    'Uma janela: aberta, você vê o que se passa; ao fechar, fica a última cena.',
    'Mude D várias vezes com CK = 1. Isso seria um problema em um contador? Por quê?'],
  desafio: [
    { pedido: 'Guarde 1 e depois leve D a 0 sem perder o bit.', inicial: { D: 0, CK: 0 }, certo: (v) => v.Q === 1 && v.D === 0 && v.CK === 0, dica: 'Abra com CK = 1, grave D = 1, feche com CK = 0 e só então mude D.', acerto: 'Com o clock em 0, D já não interfere.', solucao: [{ D: 1 }, { CK: 1 }, { CK: 0 }, { D: 0 }] }],
};

const PRONTO_D = (v, s) => {
  if (s.evento?.borda === 'subida') return `<b>Borda de subida:</b> D = ${v.D} foi capturado. ${efeito(v, s)}.`;
  if (s.evento?.borda === 'descida') return `Borda de descida: nada é capturado. O mestre abre e volta a acompanhar D. ${efeito(v, s)}.`;
  return `CK parado em ${v.CK}: mudar D <b>não altera Q</b>. A captura só ocorre quando CK sobe.`;
};
const FF_D = {
  id: 'ff-d', menu: 'Flip-flop D', nome: 'Flip-flop D', familia: FF, rotulos: ROT, borda: 'subida', captura: ['D'],
  expressao: 'Qf = D', expressaoFalada: 'Q futuro é D', circuito: C_FF_D, dentro: () => desenhoFFD(C_FF_D),
  sinais: [{ net: 'CK' }, { net: 'D' }, { net: 'Qm' }, ...Q2], inicial: { D: 1, CK: 0 },
  tabela: { colunas: ['CK', 'D', 'Qf'], div: 2, linhas: [L({ D: 0 }, ['↑', 0, 0]), L({ D: 1 }, ['↑', 1, 1])] },
  excitacao: excitacao(['D'], [[0, 0, 0], [0, 1, 1], [1, 0, 0], [1, 1, 1]]), leitura: PRONTO_D,
  textos: ['Guarda o valor que D tem <strong>no instante</strong> em que o clock sobe. No resto do tempo, ignora D.',
    'É o elemento de memória mais usado em registradores, contadores e processadores.',
    'Com CK = 0, o mestre acompanha D e o escravo está fechado. Quando CK sobe, o mestre fecha e o escravo mostra o que ele guardou. Nunca os dois estão abertos ao mesmo tempo.',
    'Dois latches D em sequência, com clocks opostos. Aqui o inversor está no mestre, e a captura é na subida. Com o inversor no escravo, seria na descida.',
    'Uma câmera fotográfica: registra a cena do instante do clique, e não o que acontece depois.',
    'Acompanhe Qm no diagrama temporal. Em que momentos ele difere de Q?'],
  desafio: [
    { pedido: 'Armazene 1: Q = 1.', inicial: { D: 0, CK: 0 }, certo: (v) => v.Q === 1, dica: 'Ponha D = 1 e só depois faça o clock subir.', acerto: 'A borda de subida capturou D = 1.', solucao: [{ D: 1 }, { CK: 1 }] },
    { pedido: 'Com CK = 1, mude D e mostre que Q não muda.', inicial: { D: 1, CK: 0 }, estado: 0, certo: (v, s) => v.CK === 1 && v.Q === 1 && v.D === 0 && s.bordas.subida > 0, dica: 'Dê a borda de subida com D = 1 e então mude D.', acerto: 'Um latch D teria copiado o 0. O flip-flop, não.', solucao: [{ CK: 1 }, { D: 0 }] }],
};
const FF_D_LIMPA = {
  ...FF_D, id: 'ff-d-limpa', menu: 'D com Limpa', nome: 'Flip-flop D com Limpa', circuito: C_FF_D_CL, dentro: () => desenhoFFD(C_FF_D_CL, true),
  expressao: 'Limpa = 0: Q = 0', expressaoFalada: 'Com Limpa em 0, Q é 0', sinais: [{ net: 'CK' }, { net: 'D' }, { net: 'CL', nome: 'Limpa' }, ...Q2], inicial: { D: 1, CK: 0, CL: 1 },
  tabela: { colunas: ['Limpa', 'CK', 'D', 'Qf'], div: 3, linhas: [L({ CL: 0 }, [0, '–', '–', 0]), L({ CL: 1, D: 0 }, [1, '↑', 0, 0]), L({ CL: 1, D: 1 }, [1, '↑', 1, 1])] }, excitacao: undefined,
  leitura: (v, s) => (!v.CL ? `<b>Limpa = 0</b> zera o flip-flop na hora, sem esperar o clock. ${efeito(v, s)}.` : s.evento?.fios.includes('CL') ? `Limpa voltou a 1: funcionamento normal. ${efeito(v, s)} até a próxima subida.` : PRONTO_D(v, s)),
  textos: ['Um flip-flop D com uma entrada que zera o bit a qualquer momento.',
    'Pôr o circuito em um estado conhecido ao ligar. Sem isso, o valor inicial de um flip-flop real é imprevisível.',
    'Limpa é <strong>ativa em 0</strong> e <strong>assíncrona</strong>: não espera o clock. Em operação normal, fica em 1.',
    'O mesmo mestre-escravo, com Limpa entrando nos dois latches.',
    'O botão de reiniciar de um cronômetro: zera na hora, mesmo no meio da contagem.',
    'Por que Limpa precisa atuar nos dois latches, e não só no escravo?'],
  desafio: [{ pedido: 'Zere o bit sem usar o clock.', inicial: { D: 1, CK: 0, CL: 1 }, estado: 1, certo: (v, s) => v.Q === 0 && s.bordas.subida === 0, dica: 'Leve Limpa a 0.', acerto: 'A limpeza não esperou o clock.', solucao: [{ CL: 0 }] }],
};

/** Leitura dos mestre-escravo que mudam na descida. */
const leituraDescida = (regra) => (v, s) => {
  if (v.Q === 'X') return 'O clock caiu com S = R = 1: o mestre ficou <b>indeterminado</b> e o escravo o copiou. Grave 0 ou 1 para sair do X.';
  if (s.evento?.borda === 'descida') return `<b>Borda de descida:</b> o escravo copiou o mestre. ${efeito(v, s)}.`;
  if (v.CK) return `CK = 1: o mestre está aberto (${regra(v)}), <b>Qm = ${v.Qm ?? v['jk.Qm']}</b>. Q só muda quando o clock descer.`;
  return `CK = 0: o mestre está fechado. Mudar as entradas <b>não altera Q</b>.`;
};
const AVISO = 'Enquanto CK = 1, o mestre continua atento: um pulso rápido na entrada fica capturado. Por isso, mude as entradas com CK = 0.';
const FF_SR = {
  id: 'ff-sr', menu: 'Flip-flop SR', nome: 'Flip-flop SR', familia: FF, rotulos: ROT, borda: 'descida', captura: ['S', 'R'],
  expressao: "Qf = S + R'·Qa", expressaoFalada: 'Q futuro é S, ou Q atual quando R é 0', circuito: C_FF_SR, dentro: () => desenhoFFSR(C_FF_SR),
  sinais: [{ net: 'CK' }, { net: 'S' }, { net: 'R' }, { net: 'Qm' }, ...Q2], inicial: { S: 1, R: 0, CK: 0 },
  tabela: { colunas: ['CK', 'S', 'R', 'Qf'], div: 3, linhas: [L({ S: 0, R: 0 }, ['↓', 0, 0, 'Qa']), L({ S: 0, R: 1 }, ['↓', 0, 1, 0]), L({ S: 1, R: 0 }, ['↓', 1, 0, 1]), L({ S: 1, R: 1 }, ['↓', 1, 1, '*'])] },
  excitacao: excitacao(['S', 'R'], [[0, 0, 0, '–'], [0, 1, 1, 0], [1, 0, 0, 1], [1, 1, '–', 0]]),
  leitura: leituraDescida((v) => (v.S && v.R ? 'S = R = 1, erro lógico' : v.S ? 'S = 1' : v.R ? 'R = 1' : 'S = R = 0, guarda')),
  textos: ['Um latch SR que só mostra o novo valor na borda do clock.', 'É o ponto de partida para o flip-flop JK, que corrige a combinação proibida.',
    `Com CK = 1, o mestre obedece a S e R. Na descida, o escravo copia o mestre. ${AVISO}`,
    'Mestre: latch SR com clock. Escravo: latch D com o clock invertido.', 'Dois porteiros em uma eclusa: um só abre a sua comporta depois que o outro fecha.',
    'O que acontece se o clock descer com S = R = 1? Teste e explique o X.'],
  desafio: [{ pedido: 'Leve Q a 1 e deixe o clock em 0.', inicial: { S: 0, R: 0, CK: 0 }, certo: (v) => v.Q === 1 && !v.CK, dica: 'S = 1 e um pulso completo: subida e descida.', acerto: 'Q mudou só na descida.', solucao: [{ S: 1 }, { CK: 1 }, { CK: 0 }] }],
};
const FF_JK = {
  id: 'ff-jk', menu: 'Flip-flop JK', nome: 'Flip-flop JK', familia: FF, rotulos: ROT, borda: 'descida', captura: ['J', 'K'],
  expressao: "Qf = J·Qa' + K'·Qa", expressaoFalada: 'Q futuro é J quando Q é 0, ou K negado quando Q é 1', circuito: C_FF_JK, dentro: () => desenhoFFJK(C_FF_JK),
  sinais: [{ net: 'CK' }, { net: 'J' }, { net: 'K' }, { net: 'Qm' }, ...Q2], inicial: { J: 1, K: 1, CK: 0 },
  tabela: { colunas: ['CK', 'J', 'K', 'Qf'], div: 3, linhas: [L({ J: 0, K: 0 }, ['↓', 0, 0, 'Qa']), L({ J: 0, K: 1 }, ['↓', 0, 1, 0]), L({ J: 1, K: 0 }, ['↓', 1, 0, 1]), L({ J: 1, K: 1 }, ['↓', 1, 1, "Qa'"])] },
  excitacao: excitacao(['J', 'K'], [[0, 0, 0, '–'], [0, 1, 1, '–'], [1, 0, '–', 1], [1, 1, '–', 0]]),
  leitura: leituraDescida((v) => (v.J && v.K ? 'J = K = 1, vai inverter' : v.J ? 'J = 1' : v.K ? 'K = 1' : 'J = K = 0, guarda')),
  textos: ['Funciona como o SR, com J no lugar de S e K no de R, mas aceita as duas em 1: nesse caso, <strong>inverte</strong> Q.',
    'É versátil: com ele se montam os flip-flops D (K = J\') e T (J = K).',
    `As saídas voltam para a entrada: J só passa se Q = 0, e K só passa se Q = 1. Assim, S e R do mestre nunca valem 1 juntas. ${AVISO}`,
    'Duas ANDs com a realimentação de Q e Q\', um latch SR como mestre, um latch D como escravo e um inversor no clock.',
    'O interruptor de cordinha do abajur: cada puxão inverte o estado.',
    'Com Q = 0 e CK = 1, ligue e desligue J. Depois desça o clock. Por que Q mudou, se J já estava em 0?'],
  desafio: [
    { pedido: 'Faça Q inverter duas vezes seguidas com J = K = 1.', inicial: { J: 0, K: 0, CK: 0 }, certo: (v, s) => v.Q === 0 && v.J === 1 && v.K === 1 && s.viu((a) => a.Q === 1), dica: 'Ponha J = K = 1 e dê dois pulsos completos.', acerto: '0 → 1 → 0: cada pulso inverteu Q.', solucao: [{ J: 1 }, { K: 1 }, { CK: 1 }, { CK: 0 }, { CK: 1 }, { CK: 0 }] },
    { pedido: 'Capture um pulso: faça Q = 1 com J = 0 no momento da descida.', visao: 'dentro', inicial: { J: 0, K: 0, CK: 0 }, certo: (v, s) => v.Q === 1 && s.evento?.borda === 'descida' && s.antes.Q === 0 && v.J === 0, dica: 'Com CK = 1, ligue J e desligue. Só então desça o clock.', acerto: 'O mestre guardou o pulso de J. É um defeito conhecido do mestre-escravo.', solucao: [{ CK: 1 }, { J: 1 }, { J: 0 }, { CK: 0 }] }],
};
const FF_T = {
  id: 'ff-t', menu: 'Flip-flop T', nome: 'Flip-flop T', familia: FF, rotulos: ROT, borda: 'descida', captura: ['T'],
  expressao: 'Qf = T ⊕ Qa', expressaoFalada: 'Q futuro é T ou exclusivo Q atual', circuito: C_FF_T, dentro: () => desenhoFFT(C_FF_T),
  sinais: [{ net: 'CK' }, { net: 'T' }, ...Q2], inicial: { T: 1, CK: 0 },
  tabela: { colunas: ['CK', 'T', 'Qf', ''], div: 2, linhas: [L({ T: 0 }, ['↓', 0, 'Qa', 'guarda']), L({ T: 1 }, ['↓', 1, "Qa'", 'inverte'])] },
  excitacao: excitacao(['T'], [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]]), leitura: leituraDescida((v) => (v.T ? 'T = 1, vai inverter' : 'T = 0, guarda')),
  textos: ['T vem de <em>toggle</em>, alternar: com T = 1, Q se inverte a cada pulso do clock.', 'Contadores e divisores de frequência.',
    'T = 0 mantém Q; T = 1 inverte. Com T sempre em 1, Q muda uma vez por pulso e completa um ciclo a cada dois.',
    'Um flip-flop JK com J e K ligados no mesmo fio. Clique no bloco para abri-lo.', 'O botão liga/desliga de uma TV: o mesmo botão liga e desliga.',
    'Com T = 1, a frequência de Q é que fração da frequência do clock? Confira no diagrama temporal.'],
  desafio: [{ pedido: 'Dê um pulso sem que Q mude, partindo de Q = 1.', inicial: { T: 1, CK: 0 }, estado: 1, certo: (v, s) => v.Q === 1 && s.bordas.descida >= 1 && !s.viu((a) => a.Q === 0), dica: 'Desligue T antes do pulso.', acerto: 'Com T = 0, o pulso passa e o estado fica.', solucao: [{ T: 0 }, { CK: 1 }, { CK: 0 }] }],
};
const NIVEL_BORDA = {
  id: 'nivel-borda', menu: 'Nível × borda', nome: 'Latch × flip-flop', familia: FF, umaVisao: true, nivel: true, captura: ['D'],
  rotulos: { QL: 'Latch D', QS: 'FF de subida', QD: 'FF de descida' }, expressao: 'mesmo D, mesmo CK', expressaoFalada: 'Três circuitos com o mesmo D e o mesmo clock',
  circuito: C_NIVEL_BORDA, dentro: () => desenhoNivelBorda(C_NIVEL_BORDA), inicial: { D: 0, CK: 0 }, bits: ['QL', 'QS', 'QD'],
  sinais: [{ net: 'CK' }, { net: 'D' }, { net: 'QL', nome: 'Latch' }, { net: 'QS', nome: 'Subida' }, { net: 'QD', nome: 'Descida' }],
  tabela: { colunas: ['Circuito', 'Q acompanha D'], div: 1, linhas: [L(null, ['Latch D', 'enquanto CK = 1']), L(null, ['FF de subida', 'só quando CK sobe']), L(null, ['FF de descida', 'só quando CK desce'])] },
  leitura: (v, s) => { const quem = [['QL', 'o latch'], ['QS', 'o flip-flop de subida'], ['QD', 'o flip-flop de descida']].filter(([q]) => s.antes[q] !== v[q]).map(([, n]) => n);
    const que = s.evento?.borda ? `Borda de ${s.evento.borda}` : `D mudou com CK = ${v.CK}`;
    return !s.evento ? 'Mude D e o clock e compare os três.' : `${que}: ${quem.length ? `mudou <b>${quem.join(' e ')}</b>` : '<b>nenhum mudou</b>'}.`; },
  textos: ['Três circuitos de 1 bit com as mesmas entradas, lado a lado.', 'Entender por que registradores usam flip-flops, e não latches.',
    'O latch segue D durante todo o nível 1 do clock. Os flip-flops olham D em um único instante: um na subida, outro na descida.',
    'Um latch D, um flip-flop D e um flip-flop D com o clock invertido. No símbolo, o triângulo indica borda; o círculo antes dele, descida.',
    'O latch é uma janela aberta; o flip-flop é uma fotografia.',
    'Os slides chamam alguns circuitos sensíveis a nível de “flip-flop”. Pela definição daqui, como você os chamaria?'],
  desafio: [
    { pedido: 'Mude só o latch: ele em 1, os flip-flops em 0.', inicial: { D: 0, CK: 0 }, certo: (v) => v.QL === 1 && v.QS === 0 && v.QD === 0, dica: 'Suba o clock com D = 0 e só depois leve D a 1.', acerto: 'A subida já tinha passado; só o latch estava aberto.', solucao: [{ CK: 1 }, { D: 1 }] },
    { pedido: 'Deixe só o flip-flop de subida em 1.', inicial: { D: 0, CK: 0 }, certo: (v) => v.QS === 1 && !v.QL && !v.QD, dica: 'Suba com D = 1 e volte D a 0 antes da descida.', acerto: 'Ele fotografou D = 1 na subida; os outros viram o 0.', solucao: [{ D: 1 }, { CK: 1 }, { D: 0 }] }],
};
export const LATCHES_E_FFS = [LATCH_NOR, LATCH_NAND, LATCH_SR_CK, LATCH_D, FF_D, FF_D_LIMPA, FF_SR, FF_JK, FF_T, NIVEL_BORDA];
