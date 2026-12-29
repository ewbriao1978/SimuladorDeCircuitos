// Tabela-verdade em HTML. Até 6 entradas, completa; acima disso, a situação
// atual e casos escolhidos, com os fios agrupados em números.
import { simular, tabelaVerdade } from '../nucleo/netlist.js';
import { resolverChaves } from '../nucleo/chaves.js';

const LIMITE = 6;
export const tabelaCompleta = (ficha) => ficha.circuito.entradas.length <= LIMITE;

const th = (t, div) => `<th scope="col"${div ? ' class="div"' : ''}>${t}</th>`;

export function htmlTabela(ficha, interna, entradasAtuais) {
  return tabelaCompleta(ficha) ? completa(ficha, interna) : porCasos(ficha, entradasAtuais);
}

function completa({ circuito, cmos, rotulos = {} }, interna) {
  const nome = (f) => (rotulos[f] ?? f).replace('<', '&lt;').replace('>', '&gt;');
  const transistores = interna && cmos.transistores.length <= 4 ? cmos.transistores : [];
  const internas = interna ? cmos.internas ?? [] : [];
  const linhas = tabelaVerdade(circuito).map(({ entradas, saidas }, i) => {
    const r = interna ? resolverChaves(cmos, entradas) : null;
    const bits = circuito.entradas.map((e) => entradas[e]);
    const fala = circuito.entradas.map((e) => `${nome(e)}=${entradas[e]}`).join(', ');
    return `<tr data-bits="${bits.join('')}">${bits.map((b, j) => `<td>${j ? b : `<button aria-label="Usar a linha ${i + 1}: ${fala}">${b}</button>`}</td>`).join('')}`
      + transistores.map((t, j) => `<td class="chave${j ? '' : ' div'}${r.estados[t.id] ? ' ligada' : ''}">${r.estados[t.id] ? 'conduz' : 'corta'}</td>`).join('')
      + internas.map((f, j) => `<td class="${j ? '' : 'div'}">${r.valores[f]}</td>`).join('')
      + circuito.saidas.map((s, j) => `<td class="${j ? '' : 'div'}">${saidas[s]}</td>`).join('') + '</tr>';
  });
  return `<thead><tr>${circuito.entradas.map((e) => th(nome(e))).join('')}${transistores.map((t, j) => th(t.id, !j)).join('')}${internas.map((f, j) => th(nome(f), !j)).join('')}${circuito.saidas.map((s, j) => th(nome(s), !j)).join('')}</tr></thead><tbody>${linhas.join('')}</tbody>`;
}

function porCasos({ circuito, grupos, casos }, atuais) {
  const linha = (bits, atual) => {
    const { valores } = simular(circuito, Object.fromEntries(circuito.entradas.map((e, i) => [e, bits[i]])));
    const celulas = grupos.map((gr, i) => {
      const palavra = gr.fios.map((f) => valores[f]).join('');
      const texto = gr.decimal ? parseInt(palavra, 2) : palavra + (gr.fios.length > 1 && !gr.bruto ? `<small>${parseInt(palavra, 2)}</small>` : '');
      return `<td${gr.saida && !grupos[i - 1].saida ? ' class="div"' : ''}>${i ? texto : `<button aria-label="${atual ? 'Situação atual' : 'Testar este caso'}">${texto}</button>`}</td>`;
    });
    return `<tr data-bits="${bits.join('')}">${celulas.join('')}</tr>`;
  };
  const chave = atuais.join('');
  return `<thead><tr>${grupos.map((gr, i) => th(gr.nome, gr.saida && !grupos[i - 1].saida)).join('')}</tr></thead><tbody>${linha(atuais, true)}`
    + `<tr class="separador"><td colspan="${grupos.length}">Casos para testar</td></tr>${casos.filter((c) => c.join('') !== chave).map((c) => linha(c)).join('')}</tbody>`;
}
