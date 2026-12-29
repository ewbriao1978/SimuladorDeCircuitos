// Tópicos da página de memória: textos, desafios e a célula porta a porta.
import { g } from './ajudas.js';
import { C_LATCH_D, usar } from './circuitos-memoria.js';

/** Célula dos slides. O buffer de saída (0, 1 ou Z) é calculado por saidaDaCelula. */
export const C_CELULA = { umBit: true, entradas: ['Linha', 'Dado', 'Escrever'], saidas: ['Q'],
  portas: [g('e', 'AND', ['Linha', 'Escrever'], 'c'), usar(C_LATCH_D, 'latch', { D: 'Dado', CK: 'c' }, { Q: 'Q' }, { titulo: 'Latch D', nome: 'latch D, nos circuitos sequenciais', ficha: 'latch-d' })] };
export const saidaDaCelula = (v) => (v.Linha === 1 ? v.Q : 'Z');

const MEM = 'A memória', CEL = 'A célula';
// Cada desafio prepara a situação (`cena`), confere (`certo`) e traz a `solucao`, que o teste executa.
export const CATALOGO_MEM = [
  { id: 'ler-escrever', menu: 'Ler e escrever', nome: 'Ler e escrever na memória', familia: MEM, cena: 'memoria', expressao: 'endereço → conteúdo',
    textos: ['Um conjunto de posições numeradas. Cada posição guarda uma palavra de bits, e o número da posição é o seu <strong>endereço</strong>.',
      'Guardar programas e dados enquanto o computador trabalha. O processador só sabe pedir “leia o endereço 3” ou “escreva 5 no endereço 3”.',
      'O endereço vai para o <strong>MAR</strong> (REM nas aulas do Neander), e o dado passa pelo <strong>MDR</strong> (RDM). O sinal READ ou WRITE diz o que fazer. Ler copia: o conteúdo continua lá. Escrever substitui o que havia.',
      'Dois registradores, uma matriz de células e um decodificador. Abra “Por dentro” para ver as partes trabalhando.',
      'Um armário com gavetas numeradas: para usar uma, basta saber o número dela. Ao contrário da gaveta, a memória não fica vazia depois da leitura.',
      'Escreva 7 no endereço 2 e depois 9 no mesmo endereço. O que aconteceu com o 7?'],
    desafio: [
      { pedido: 'Escreva 5 no endereço 3.', cena: {}, certo: ({ uso }) => uso.concluida?.op === 'WRITE' && uso.quadro.dados[3] === 5, dica: 'Escolha Escrever. No endereço, digite 3 ou clique nos bits 0011; no dado, digite 5 ou clique em 00000101.', acerto: 'O 5 está guardado na posição 0011.', solucao: [{ op: 'WRITE', endereco: 3, dado: 5 }], errada: [{ op: 'WRITE', endereco: 5, dado: 3 }] },
      { pedido: 'Escreva um valor no endereço 5 e depois recupere-o.', cena: {}, certo: ({ uso }) => uso.concluida?.op === 'READ' && uso.op.endereco === 5 && uso.escreveu(5) && uso.quadro.mdr !== 0, dica: 'São duas operações: Escrever e depois Ler, as duas no endereço 5.', acerto: 'O valor voltou para o MDR, e a posição 5 continua com ele.', solucao: [{ op: 'WRITE', endereco: 5, dado: 9 }, { op: 'READ', endereco: 5 }], errada: [{ op: 'WRITE', endereco: 5, dado: 9 }] },
      { pedido: 'Descubra em que endereço está o número 77 e leia-o.', cena: { dados: [12, 200, 31, 5, 64, 9, 77, 18] }, certo: ({ uso }) => uso.concluida?.op === 'READ' && uso.quadro.mdr === 77, dica: 'Procure 77 na tabela (mude para Decimal) e leia aquele endereço.', acerto: 'O 77 chegou ao MDR, e a memória não mudou.', solucao: [{ op: 'READ', endereco: 6 }], errada: [{ op: 'READ', endereco: 5 }] },
      { pedido: 'Monte uma memória de 64 posições. Quantos bits de endereço ela usa?', cena: {}, certo: ({ uso }) => uso.memoria.posicoes === 64, dica: 'Mude a capacidade. Cada bit a mais dobra o número de endereços: 16, 32, 64.', acerto: 'São 6 bits, porque 2⁶ = 64.', solucao: [{ posicoes: 64 }], errada: [{ posicoes: 32 }] }] },
  { id: 'por-dentro', menu: 'Por dentro', nome: 'A memória por dentro', familia: MEM, cena: 'memoria', dentro: true, expressao: 'n bits → 2ⁿ linhas',
    textos: ['A mesma memória com a tampa aberta: decodificador, linhas, colunas e células.', 'Entender como um número escolhe uma única posição entre muitas, sem procurar uma por uma.',
      'O <strong>decodificador</strong> liga só a linha do endereço (<em>word line</em>). As células dessa linha se conectam às <strong>colunas</strong> (<em>bit lines</em>), que levam os bits até o MDR ou os trazem dele.',
      'Uma matriz: uma linha por posição e uma coluna por bit. Clique no decodificador para ver como ele é feito com portas.',
      'Uma sala de aula: a professora chama uma fila, e só os alunos daquela fila respondem, cada um pela sua coluna.',
      'Com 8 bits de endereço, quantas saídas teria o decodificador? Mude a capacidade para conferir.'],
    desafio: [
      { pedido: 'Pare a operação no momento em que a linha 10 (1010) é selecionada.', cena: {}, certo: ({ uso, parado }) => parado && uso.quadro.fase === 'linha' && uso.quadro.linha === 10, dica: 'Escolha o endereço 10 e use Passo a passo até o passo Linha.', acerto: 'Só uma linha fica em 1. As outras 15 estão em 0.', solucao: [{ op: 'READ', endereco: 10, passo: 3 }], errada: [{ op: 'READ', endereco: 10 }] },
      { pedido: 'Escreva no endereço 2 um valor que ligue só as colunas 7 e 0.', cena: {}, certo: ({ uso }) => !!uso.concluida && uso.quadro.dados[2] === 129, dica: 'Clique nos bits do dado: 10000001.', acerto: '128 + 1 = 129.', solucao: [{ op: 'WRITE', endereco: 2, dado: 129 }], errada: [{ op: 'WRITE', endereco: 2, dado: 128 }] }] },
  { id: 'celula', menu: 'Célula de 1 bit', nome: 'Uma célula de memória', familia: CEL, cena: 'celula', tabela: { titulo: 'O que a célula faz', colunas: ['Linha', 'Escrever', 'Ação', 'Saída'], linhas: [[0, '–', 'ignora a coluna', 'Z'], [1, 0, 'mostra o bit', 'Q'], [1, 1, 'grava o Dado', 'Dado']],
      quando: [{ Linha: 0 }, { Linha: 1, Escrever: 0 }, { Linha: 1, Escrever: 1 }], nota: '–: tanto faz. Z: saída desligada.' }, expressao: 'Linha · Escrever → grava',
    textos: ['O circuito que guarda 1 bit da matriz. É a célula lógica dos slides, feita com um latch D.', 'Repetida, forma a memória: 16 × 8 usa 128 células iguais.',
      'Com Linha = 1 e Escrever = 1, a AND abre o latch e o Dado entra. Com Linha = 1, o buffer coloca Q na saída. Com Linha = 0, a célula ignora a coluna e se desliga dela.',
      'Uma AND, um latch D e um <strong>buffer de três estados</strong>, cuja saída pode ser 0, 1 ou Z (desligada). Clique no latch para abri-lo.',
      'Várias pessoas em uma ligação: só quem foi chamado abre o microfone. O Z é o microfone fechado.',
      'O que aconteceria na coluna se as saídas de duas células, uma com 0 e outra com 1, ficassem ligadas juntas?'],
    desafio: [
      { pedido: 'Grave 1 e deixe a célula desligada da coluna (Linha = 0).', cena: { entradas: { Linha: 0, Dado: 0, Escrever: 0 }, Q: 0 }, certo: ({ v }) => v.Q === 1 && !v.Linha, dica: 'Linha, Dado e Escrever em 1; depois, Linha em 0.', acerto: 'Q continua em 1, e a saída está em Z.', solucao: [{ Linha: 1 }, { Dado: 1 }, { Escrever: 1 }, { Linha: 0 }], errada: [{ Dado: 1 }, { Escrever: 1 }] },
      { pedido: 'Leia a célula sem mudar o bit guardado.', cena: { entradas: { Linha: 0, Dado: 0, Escrever: 0 }, Q: 1 }, certo: ({ v }) => v.Saida === 1 && !v.Escrever, dica: 'Basta selecionar a linha, com Escrever em 0.', acerto: 'O 1 apareceu na saída, mesmo com Dado = 0.', solucao: [{ Linha: 1 }], errada: [{ Linha: 1 }, { Escrever: 1 }] }] },
  { id: 'sram-dram', menu: 'SRAM × DRAM', nome: 'SRAM × DRAM', familia: CEL, cena: 'par', tabela: { titulo: 'Comparação', colunas: ['', 'SRAM', 'DRAM'], linhas: [['Guarda o bit em', 'laço de inversores', 'carga de um capacitor'], ['Por bit', '6 transis&shy;tores', '1 transistor e 1 capacitor'], ['Refresh', 'não precisa', 'a cada 64 ms, em geral'], ['Leitura', 'não altera o bit', 'gasta a carga e regrava'], ['Veloci&shy;dade', 'mais rápida', 'mais lenta'], ['Custo por bit', 'maior', 'menor'], ['Sem energia', 'perde os dados', 'perde os dados'], ['Uso típico', 'cache e registra&shy;dores', 'memória principal']] }, expressao: 'laço × carga',
    textos: ['Duas formas de fabricar uma célula. A <strong>SRAM</strong> guarda o bit em um laço de inversores; a <strong>DRAM</strong>, na carga de um capacitor.', 'A SRAM forma os registradores e a cache, dentro do processador. A DRAM forma a memória principal, os “pentes” de RAM.',
      'O laço da SRAM se sustenta enquanto houver energia. A carga da DRAM escapa, e por isso cada linha precisa ser lida e regravada a cada 64 ms, em geral: é o <strong>refresh</strong>. Ler também gasta a carga, e o circuito regrava em seguida.',
      'SRAM: 6 transistores por bit. DRAM: 1 transistor e 1 capacitor, o que permite muito mais bits na mesma área.',
      'SRAM é um interruptor: fica onde você deixou. DRAM é um balde furado: precisa ser completado de tempos em tempos.',
      'Se a DRAM precisa de tanto cuidado, por que a memória principal não é feita só de SRAM?'],
    desafio: [
      { pedido: 'Faça a DRAM esquecer um 1 que a SRAM ainda lembra.', cena: {}, certo: ({ par }) => par.sram === 1 && par.bitDram() === 0, dica: 'Grave 1 e deixe o tempo passar sem refresh.', acerto: 'A carga caiu abaixo do limite, e o sensor já lê 0.', solucao: [['gravar', 1], ...Array(5).fill(['passar'])], errada: [['gravar', 1], ...Array(4).fill(['passar'])] },
      { pedido: 'Grave 1 uma só vez e mantenha-o na DRAM por pelo menos 160 ms.', cena: {}, certo: ({ par }) => par.umDesde !== null && par.t - par.umDesde >= 160, dica: 'Grave 1 e faça refresh antes de completar 80 ms, ou ligue o refresh automático.', acerto: 'O refresh chegou sempre a tempo.', solucao: [['gravar', 1], ...Array.from({ length: 10 }, (_, i) => (i % 4 === 3 ? [['passar'], ['refresh']] : [['passar']])).flat()], errada: [...Array(10).fill(['passar']), ['gravar', 1]] }] },
];
export const topico = (id) => CATALOGO_MEM.find((t) => t.id === id);
