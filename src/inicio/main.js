// Página inicial: a NAND da abertura é a mesma simulação do laboratório.
import { simular } from '../nucleo/netlist.js';
import { PORTAS_LOGICAS } from '../componentes/portas.js';
import { iniciarAparencia } from '../ui/aparencia.js';
import { desenharCircuito, pintarCircuito, ligarEntradas } from '../ui/desenho.js';

const NAND = PORTAS_LOGICAS.find((p) => p.id === 'nand');
const entradas = { A: 1, B: 0 };
const amostra = document.getElementById('amostra');
let anteriores = {};

function atualizarAmostra() {
  const { valores } = simular(NAND.circuito, entradas);
  const mudou = new Set(Object.keys(anteriores).filter((f) => anteriores[f] !== valores[f]));
  pintarCircuito(amostra.firstElementChild, NAND.desenho, valores, { mudou });
  anteriores = valores;
  document.getElementById('amostra-leitura').textContent = `A = ${valores.A}, B = ${valores.B} → S = ${valores.S}`;
  document.getElementById('abrir-combinacionais').href = `combinacionais/index.html#/nand?A=${valores.A}&B=${valores.B}`;
}

amostra.innerHTML = desenharCircuito(NAND.desenho, { titulo: 'Porta NAND interativa' });
ligarEntradas(amostra.firstElementChild, (n) => { entradas[n] = entradas[n] ? 0 : 1; atualizarAmostra(); });
document.getElementById('amostra-memoria').innerHTML = Array.from({ length: 40 }, (_, i) =>
  `<rect class="celula${[1, 6, 8, 9, 11, 14, 17, 20, 21, 27, 28, 32, 34, 39].includes(i) ? ' um' : ''}" x="${20 + (i % 8) * 33}" y="${20 + Math.floor(i / 8) * 41}" width="29" height="35" rx="3"/>`).join('');
iniciarAparencia();
atualizarAmostra();
