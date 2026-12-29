// Memória de n posições × b bits, sem DOM. Cada operação é uma lista de quadros:
// o quadro 0 é o estado anterior e cada um dos seguintes, um micropasso completo.
// Avançar e voltar é só trocar de quadro, e por isso voltar também desfaz a gravação.
export const LIMITES = { posicoes: [2, 4, 8, 16, 32, 64, 128, 256], bitsMin: 1, bitsMax: 16 };
export const PASSOS = 5;

export function criarMemoria(posicoes = 16, bits = 8, dados = []) {
  if (!LIMITES.posicoes.includes(posicoes) || !Number.isInteger(bits) || bits < LIMITES.bitsMin || bits > LIMITES.bitsMax) throw new RangeError('capacidade fora dos limites');
  const max = 2 ** bits;
  return { posicoes, bits, dados: Array.from({ length: posicoes }, (_, i) => (dados[i] ?? 0) % max) };
}

export function capacidade({ posicoes, bits }) {
  return { endereco: Math.log2(posicoes), total: posicoes * bits, bytes: (posicoes * bits) / 8 };
}

/** Preserva o que couber. `perdas`: endereços cujo conteúdo não cabe inteiro na nova capacidade. */
export function redimensionar(m, posicoes, bits) {
  const perdas = m.dados.flatMap((v, i) => (v && (i >= posicoes || v >= 2 ** bits) ? [i] : []));
  return { memoria: criarMemoria(posicoes, bits, m.dados), perdas };
}

const REPOUSO = { fase: 'repouso', linha: null, decodificando: false, leitura: 0, escrita: 0, barEnd: null, barDados: null, colunas: null };

/** Quadros de READ ou WRITE, a partir da memória e dos registradores atuais. */
export function quadrosDe(m, regs, { op, endereco, dado }) {
  if (!Number.isInteger(endereco) || endereco < 0 || endereco >= m.posicoes) throw new RangeError('endereço inexistente');
  if (op === 'WRITE' && (!Number.isInteger(dado) || dado < 0 || dado >= 2 ** m.bits)) throw new RangeError('dado não cabe na palavra');
  const quadros = [{ ...REPOUSO, ...regs, dados: m.dados }];
  const seguir = (fase, muda) => quadros.push({ ...quadros.at(-1), ...muda, fase });
  seguir('endereco', { barEnd: endereco, mar: endereco });
  if (op === 'READ') {
    const lido = m.dados[endereco];
    seguir('decodificador', { decodificando: true });
    seguir('linha', { linha: endereco });
    seguir('celulas', { leitura: 1, colunas: lido });
    seguir('registro', { mdr: lido, barDados: lido });
  } else {
    seguir('dado', { barDados: dado, mdr: dado });
    seguir('linha', { decodificando: true, linha: endereco });
    seguir('celulas', { escrita: 1, colunas: dado, dados: m.dados.map((v, i) => (i === endereco ? dado : v)) });
    seguir('fim', { escrita: 0, colunas: null, linha: null, decodificando: false, barDados: null, barEnd: null });
  }
  return quadros;
}

/** Uma memória em uso: operação em andamento, registradores e desfazer. */
export function criarUso(memoria) {
  const u = {
    memoria, regs: { mar: 0, mdr: 0 }, op: null, quadros: null, i: 0, copia: null, escritos: new Set(),
    get quadro() { return u.quadros ? u.quadros[u.i] : { ...REPOUSO, ...u.regs, dados: u.memoria.dados }; },
    get emAndamento() { return !!u.quadros && u.i < PASSOS; },
    get concluida() { return !!u.quadros && u.i === PASSOS ? u.op : null; },
    /** O usuário gravou neste endereço desde a última troca de conteúdo? */
    escreveu: (e) => u.escritos.has(e) || (u.concluida?.op === 'WRITE' && u.op.endereco === e),
    iniciar(op) { u.fechar(); u.quadros = quadrosDe(u.memoria, u.regs, op); u.op = { ...op }; u.i = 0; return u; },
    irPara(i) { if (u.quadros) u.i = Math.min(PASSOS, Math.max(0, i)); return u; },
    /** Encerra: concluída, vale o resultado; no meio, a operação é cancelada e nada muda. */
    fechar() {
      const cancelou = u.emAndamento && u.i > 0;
      if (u.concluida?.op === 'WRITE') u.escritos.add(u.op.endereco);
      if (u.concluida) { const q = u.quadro; u.memoria = { ...u.memoria, dados: q.dados }; u.regs = { mar: q.mar, mdr: q.mdr }; }
      u.quadros = null; u.op = null; u.i = 0;
      return cancelou;
    },
    /** Troca a memória inteira (limpar, exemplo, capacidade), guardando a anterior. */
    trocar(nova) { u.fechar(); u.escritos.clear(); u.copia = { memoria: u.memoria, regs: u.regs }; u.memoria = nova; u.regs = { mar: 0, mdr: 0 }; return u; },
    desfazer() { if (!u.copia) return false; u.fechar(); u.escritos.clear(); u.memoria = u.copia.memoria; u.regs = u.copia.regs; u.copia = null; return true; },
  };
  return u;
}
