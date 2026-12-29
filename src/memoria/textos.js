// Frases da página de memória: o que acontece em cada passo, em linguagem simples.
import { formatar } from '../nucleo/numeros.js';

export const NOMES_PASSOS = { READ: ['Endereço', 'Decodificador', 'Linha', 'Células', 'MDR'], WRITE: ['Endereço', 'Dado', 'Linha', 'Gravação', 'Fim'] };
export const PARTES = {
  mar: '<b>MAR</b> é o registrador de endereço (<em>Memory Address Register</em>). Ele segura o número da posição durante toda a operação. No Neander, chama-se REM.',
  mdr: '<b>MDR</b> é o registrador de dados (<em>Memory Data Register</em>). Tudo o que entra ou sai da memória passa por ele. No Neander, chama-se RDM.',
};

export function frasePasso(uso, base) {
  const { op, i, memoria: m, quadro: q } = uso, nEnd = Math.log2(m.posicoes);
  const e = formatar(op.endereco, nEnd, 'bin'), ler = op.op === 'READ', valor = ler ? m.dados[op.endereco] : op.dado, d = formatar(valor, m.bits, base);
  const antigo = m.dados[op.endereco];
  return [
    ler ? `Vamos ler o endereço <b>${e}</b>. Clique em <b>Avançar</b>.` : `Vamos escrever <b>${d}</b> no endereço <b>${e}</b>. Clique em <b>Avançar</b>.`,
    `O endereço <b>${e}</b> chega pelo barramento e fica guardado no <b>MAR</b>, o registrador de endereço.`,
    ler ? `O <b>decodificador</b> recebe ${nEnd === 1 ? 'o bit' : `os ${nEnd} bits`} de endereço e descobre qual das ${m.posicoes} posições foi pedida.` : `O dado <b>${d}</b> chega pelo barramento e espera no <b>MDR</b>, o registrador de dados. A memória ainda não mudou.`,
    `O decodificador liga só a linha <b>${e}</b> (<em>word line</em>). As outras ${m.posicoes - 1 === 1 ? 'fica em 0' : `${m.posicoes - 1} ficam em 0`}.`.replace('As outras fica', 'A outra fica'),
    ler ? `Com <b>READ = 1</b>, as células da linha colocam seus bits nas colunas (<em>bit lines</em>). É uma cópia: elas continuam guardando o valor.`
      : `Com <b>WRITE = 1</b>, os bits do MDR seguem pelas colunas (<em>bit lines</em>) e as células da linha ${e} passam a guardar <b>${d}</b>.`,
    ler ? `Pronto: <b>${d}</b> chegou ao <b>MDR</b> e saiu pelo barramento de dados. A posição ${e} continua igual.`
      : `Pronto: a posição <b>${e}</b> guarda <b>${d}</b>.${antigo && antigo !== op.dado ? ` O valor anterior, ${formatar(antigo, m.bits, base)}, foi substituído.` : ''} Escolha <b>Ler</b> para buscar o valor de volta.`,
  ][i] ?? `${q.mdr}`;
}

export function fraseCelula(v, antes) {
  if (!v.Linha) return `Linha = 0: a célula está fora da conversa. Ela continua guardando <b>${v.Q}</b>, e a saída fica desligada (<b>Z</b>).`;
  if (v.Escrever) return antes && antes.Q !== v.Q ? `Gravou: Linha e Escrever estão em 1, e o Dado <b>${v.Q}</b> entrou no latch.` : `Linha e Escrever em 1: o latch está aberto e acompanha o Dado. Ele guarda <b>${v.Q}</b>.`;
  return `Leitura: a linha está ligada, e o buffer mostra na saída o bit guardado, <b>${v.Q}</b>. O Dado não entra.`;
}

export function frasePar(p) {
  const pc = Math.round(p.carga * 100), sram = p.sram === 'X' ? 'um valor imprevisível' : `<b>${p.sram}</b>`;
  if (p.acao === 'inicio') return 'As duas células guardam 0. Grave 1 e deixe o tempo passar para ver a diferença.';
  if (p.acao === 'gravar') return `Gravado <b>${p.sram}</b> nas duas. Na SRAM, o laço de inversores segura o bit. Na DRAM, o capacitor ficou ${p.sram ? 'cheio' : 'vazio'}.`;
  if (p.acao === 'ler') return `Leitura: SRAM = ${sram}, DRAM = <b>${p.lido.dram}</b>. ${p.lido.dram ? 'Ler gastou a carga da DRAM, e o circuito encheu o capacitor de novo.' : 'O sensor da DRAM viu carga abaixo do limite e regravou 0.'}${p.lido.sram !== 'X' && p.lido.sram !== p.lido.dram ? ' A DRAM <b>perdeu o bit</b>.' : ''}`;
  if (p.acao === 'refresh') return p.bitDram() ? 'Refresh: o circuito leu 1 e encheu o capacitor de novo. A SRAM não precisa disso.' : `Refresh: o circuito leu 0 e regravou 0.${p.sram === 1 ? ' Chegou tarde: o 1 já tinha se perdido.' : ''}`;
  if (p.acao === 'energia') return 'Faltou energia, e as duas esqueceram. A SRAM religa em um valor imprevisível, e a carga da DRAM se perdeu.';
  if (p.regravou) return `Passaram ${p.t} ms. O refresh automático leu ${p.bitDram()} e regravou a tempo.`;
  if (p.sram === 1) return p.bitDram() ? `Passaram ${p.t} ms. A SRAM continua em 1. O capacitor está com ${pc}% da carga: ainda se lê 1.` : `Com ${pc}% da carga, a DRAM já é lida como 0: <b>perdeu o bit</b>. A SRAM ainda guarda 1.`;
  return `Passaram ${p.t} ms. SRAM: ${sram}. Capacitor com ${pc}% da carga.`;
}
