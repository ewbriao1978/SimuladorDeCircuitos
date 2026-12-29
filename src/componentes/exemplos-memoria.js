// Conteúdos prontos para a memória. `nota` explica cada posição na tabela.
const MENSAGEM = 'OLA, MUNDO!';
const PROGRAMA = [0x20, 8, 0x30, 9, 0x10, 10, 0xf0, 0, 5, 3];
const NOTAS = ['LDA', 'endereço 8', 'ADD', 'endereço 9', 'STA', 'endereço 10', 'HLT', '', 'dado 5', 'dado 3', 'resultado'];
const DESENHO = [0b01100110, 0b11111111, 0b11111111, 0b11111111, 0b01111110, 0b00111100, 0b00011000, 0];

export const EXEMPLOS = [
  { id: 'mensagem', nome: 'Mensagem', posicoes: 16, bits: 8, texto: 'Cada posição guarda o código ASCII de um caractere.', gerar: () => [...MENSAGEM].map((c) => c.charCodeAt(0)), nota: (i) => (MENSAGEM[i] ? `“${MENSAGEM[i]}”` : '') },
  { id: 'programa', nome: 'Programa do Neander', posicoes: 16, bits: 8, texto: 'Instruções e dados na mesma memória: soma 5 + 3 e guarda em 10. Aqui o programa só fica guardado; quem executa é o processador.', gerar: () => PROGRAMA, nota: (i) => NOTAS[i] ?? '' },
  { id: 'desenho', nome: 'Desenho', posicoes: 8, bits: 8, texto: 'Cada bit é um ponto da imagem. Veja o desenho em “Por dentro”.', gerar: () => DESENHO, nota: (i) => (DESENHO[i] !== undefined ? `linha ${i + 1}` : '') },
  { id: 'quadrados', nome: 'Quadrados', posicoes: 16, bits: 8, texto: 'Uma tabela pronta: o endereço é o número, e o conteúdo, o seu quadrado.', gerar: () => Array.from({ length: 16 }, (_, i) => i * i), nota: (i) => (i < 16 ? `${i}²` : '') },
];
