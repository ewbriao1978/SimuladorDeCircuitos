// Frases geradas a partir do resultado da simulação, nunca escritas por caso.
const listar = (ids) => (ids.length > 1 ? `${ids.slice(0, -1).join(', ')} e ${ids.at(-1)}` : ids[0]);

export function explicarPorta(ficha, valores) {
  if (ficha.leitura) return ficha.leitura(valores);
  const { entradas, saidas } = ficha.circuito, nome = (f) => ficha.rotulos?.[f] ?? f;
  const lista = (fios) => listar(fios.map((f) => `<b>${nome(f)} = ${valores[f]}</b>`));
  return `Com ${lista(entradas)}, ${saidas.length > 1 ? 'as saídas são' : 'a saída é'} ${lista(saidas)}.`;
}

export function explicarCmos(cmos, { transistores, saida, internas = [] }, rotulos = {}) {
  const v = cmos.valores[saida];
  if (cmos.curtos.length) return `Curto-circuito: ${saida} está ligada ao VDD e ao GND ao mesmo tempo.`;
  if (v === 'Z') return `${saida} está flutuando: nenhum caminho fechado chega até ela.`;
  const vias = (v === 1 ? cmos.ateVDD : cmos.ateGND).map((c) => `<b>${c.join('–')}</b>`);
  // Só interessam os transistores do estágio de saída: os inversores internos têm outro papel.
  const deDentro = new Set(internas.flatMap((f) => transistores.filter((t) => t.a === f || t.b === f).map((t) => t.id)));
  let cresceu = true;
  while (cresceu) { // inclui os transistores em série com os de cada estágio interno
    cresceu = false;
    const fios = new Set(transistores.filter((t) => deDentro.has(t.id)).flatMap((t) => [t.a, t.b]).filter((f) => f !== 'VDD' && f !== 'GND'));
    for (const t of transistores) if (!deDentro.has(t.id) && (fios.has(t.a) || fios.has(t.b))) { deDentro.add(t.id); cresceu = true; }
  }
  const cortados = transistores.filter((t) => !deDentro.has(t.id) && t.tipo === (v === 1 ? 'N' : 'P') && cmos.estados[t.id] === false).map((t) => t.id);
  const antes = internas.length ? `Dentro do circuito, ${listar(internas.map((f) => `<b>${rotulos[f] ?? f} = ${cmos.valores[f]}</b>`))}. ` : '';
  return `${antes}${vias.length > 1 ? 'Caminhos fechados' : 'Caminho fechado'} por ${listar(vias)}: a saída está ligada ao <b>${v === 1 ? 'VDD' : 'GND'}</b>, então <b>${saida} = ${v}</b>. `
    + `O caminho até o ${v === 1 ? 'GND' : 'VDD'} está interrompido em ${listar(cortados)}.`;
}
