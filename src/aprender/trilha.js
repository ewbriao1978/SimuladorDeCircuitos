// Trilha "Aprenda experimentando": missões em ordem crescente de dificuldade.
// Missão de laboratório: abre `pagina`/`ficha` e usa a tarefa `etapa` do desafio
// que já existe na ficha. `erro(v, sessao)` explica a tentativa atual.
// Missão com pagina 'aprender' é uma atividade desta própria página.
const n4 = (v, b) => [3, 2, 1, 0].reduce((s, i) => s * 2 + v[`${b}${i}`], 0);

export const NIVEIS = [
  { nome: 'Decidir', texto: 'Portas lógicas: a resposta depende só das entradas.', missoes: [
    { id: 'and', titulo: 'Ligar a AND', resumo: 'Descubra a combinação que ativa a porta.', pagina: 'combinacionais', ficha: 'and', etapa: 0,
      erro: (v) => `Com A = ${v.A} e B = ${v.B}, S = ${v.S}. A AND só responde 1 quando nenhuma entrada está em 0.` },
    { id: 'nand', titulo: 'Olhar dentro da porta', resumo: 'Corte os dois transistores N de uma NAND.', pagina: 'combinacionais', ficha: 'nand', visao: 'transistores', etapa: 2 },
    { id: 'montar-xor', titulo: 'Montar uma XOR', resumo: 'Construa uma porta usando outras três.', pagina: 'aprender' }] },
  { nome: 'Calcular e escolher', texto: 'Portas reunidas somam números e selecionam caminhos.', missoes: [
    { id: 'somador', titulo: 'Somar três bits', resumo: 'Faça um somador completo chegar a 3.', pagina: 'combinacionais', ficha: 'somador-completo', etapa: 0,
      erro: (v) => `${v.A} + ${v.B} + ${v.Cin} = ${v.A + v.B + v.Cin}. O vem-um (Cin) também entra na conta.` },
    { id: 'overflow', titulo: 'Estourar a conta', resumo: 'Some dois números e provoque overflow.', pagina: 'combinacionais', ficha: 'somador-4', etapa: 3,
      erro: (v) => (v.V ? 'Houve overflow, mas também vai-um. Tente com dois números positivos: A3 = 0 e B3 = 0.' : `${n4(v, 'A')} + ${n4(v, 'B')}${v.Cin ? ' + 1' : ''}: V = 0. Com sinal, 4 bits vão só até +7. Some dois positivos que passem disso.`) },
    { id: 'decodificador', titulo: 'Chamar uma saída', resumo: 'Use um número para ligar uma única linha.', pagina: 'combinacionais', ficha: 'decodificador', etapa: 1,
      erro: (v) => `A1 A0 = ${v.A1}${v.A0} liga Y${v.A1 * 2 + v.A0}. Escreva 2 em binário.` }] },
  { nome: 'Lembrar', texto: 'Com realimentação, o circuito guarda o que aconteceu.', missoes: [
    { id: 'latch', titulo: 'Guardar um bit', resumo: 'Grave 1 em um latch e solte a entrada.', pagina: 'sequenciais', ficha: 'latch-sr-nor', etapa: 0,
      erro: (v) => (v.S && v.R ? 'S e R em 1 ao mesmo tempo é erro lógico. Use só S.' : v.S ? 'Q já é 1, mas S ainda está em 1. Volte S a 0 e veja se o bit fica.' : v.R ? 'R grava 0. Para gravar 1, use S.' : 'Nada foi gravado ainda: quem grava 1 é S.') },
    { id: 'flip-flop', titulo: 'Esperar o clock', resumo: 'Armazene 1 em um flip-flop D.', pagina: 'sequenciais', ficha: 'ff-d', etapa: 0,
      erro: (v) => (!v.D ? 'D está em 0: é o 0 que seria guardado. Mude D para 1.' : v.CK ? 'O clock já estava em 1 quando D mudou. O flip-flop só olha D na subida: volte CK a 0 e suba de novo.' : 'D está pronto. Falta a borda de subida do clock.') },
    { id: 'nivel-borda', titulo: 'Latch ou flip-flop?', resumo: 'Descubra o que um percebe e o outro ignora.', pagina: 'sequenciais', ficha: 'nivel-borda', etapa: 0,
      erro: (v) => (v.QS || v.QD ? 'Um flip-flop também capturou o 1, porque D já valia 1 em uma borda. Clique em Reiniciar e suba o clock com D em 0.' : !v.CK ? 'Com CK = 0, o latch está fechado. Suba o clock com D ainda em 0.' : 'O clock está em 1, e o latch está aberto. O que falta mudar?') },
    { id: 'contador', titulo: 'Contar até virar', resumo: 'Leve um contador de 4 bits ao limite.', pagina: 'sequenciais', ficha: 'contador-crescente', etapa: 0,
      erro: (v) => `O contador está em ${n4(v, 'Q')}. ${v.CK ? 'Desça o clock para poder subir outra vez.' : 'Mais uma subida do clock.'}` }] },
  { nome: 'Guardar e buscar', texto: 'Muitas células, cada uma com o seu endereço.', missoes: [
    { id: 'escrever-ler', titulo: 'Escrever e recuperar', resumo: 'Guarde um valor no endereço 5 e busque-o de volta.', pagina: 'memoria', ficha: 'ler-escrever', etapa: 1,
      erro: ({ uso }) => { const x = uso.quadro.dados[5]; return !x || !uso.escreveu(5) ? 'Você ainda não gravou na posição 5. Escolha Escrever, endereço 5 e um dado diferente de 0.' : `A posição 5 já guarda ${x}. Agora escolha Ler, no endereço 5.`; } },
    { id: 'bits-de-endereco', titulo: 'Contar endereços', resumo: 'Quantos bits numeram 64 posições?', pagina: 'aprender' },
    { id: 'refresh', titulo: 'Não deixar esquecer', resumo: 'Mantenha um bit vivo na DRAM.', pagina: 'memoria', ficha: 'sram-dram', etapa: 1,
      erro: ({ par }) => (par.umDesde !== null ? `O 1 resiste há ${par.t - par.umDesde} ms, com ${Math.round(par.carga * 100)}% da carga. Faça refresh antes que ela caia abaixo da metade.` : par.sram === 1 ? 'A DRAM perdeu o 1. Grave de novo e faça refresh antes de 80 ms.' : 'A DRAM guarda 0. Comece gravando 1.') }] },
];
export const MISSOES = NIVEIS.flatMap((n) => n.missoes);
export const LABORATORIOS = { combinacionais: 'Combinacionais', sequenciais: 'Sequenciais', memoria: 'Memória', aprender: 'Nesta página' };

/** Endereço da missão a partir de qualquer página do laboratório. */
export const urlMissao = (m) => (m.pagina === 'aprender' ? `../aprender/index.html#/${m.id}` : `../${m.pagina}/index.html?missao=${m.id}#/${m.ficha}${m.visao ? `/${m.visao}` : ''}`);
export const seguinte = (m) => MISSOES[MISSOES.indexOf(m) + 1];

// ---------- progresso, guardado só neste navegador ----------
export function lerProgresso() {
  try { const l = JSON.parse(localStorage.getItem('lad.trilha')); return new Set(Array.isArray(l) ? l.filter((id) => MISSOES.some((m) => m.id === id)) : []); } catch { return new Set(); }
}
const guardar = (feitas) => { try { localStorage.setItem('lad.trilha', JSON.stringify([...feitas])); } catch { /* sem armazenamento: o progresso não fica */ } };
export function concluir(m) { const f = lerProgresso(); if (!f.has(m.id)) guardar(f.add(m.id)); }
export function zerarProgresso() { guardar(new Set()); }
