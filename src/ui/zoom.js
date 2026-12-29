// Zoom das imagens: controle com slider e, no circuito, arraste, pinça,
// Ctrl + roda do mouse e teclas. 100% = imagem ajustada ao quadro.
const limitar = (v, min, max) => Math.min(max, Math.max(min, v));

/** Monta − slider + 100% em `caixa`. `aoMudar(fator)` é chamado a cada mudança. */
export function controleDeZoom(caixa, { nome, min = 50, max = 300, aoMudar }) {
  caixa.classList.add('zoom');
  caixa.setAttribute('role', 'group');
  caixa.setAttribute('aria-label', `Zoom: ${nome}`);
  caixa.innerHTML = `<span aria-hidden="true">Zoom</span><button data-z="-" aria-label="Diminuir ${nome}" title="Diminuir">−</button>
    <input type="range" min="${min}" max="${max}" step="5" value="100" aria-label="Tamanho: ${nome}">
    <button data-z="+" aria-label="Aumentar ${nome}" title="Aumentar">+</button>
    <button data-z="0" class="zoom-valor" title="Voltar ao tamanho ajustado"></button>`;
  const faixa = caixa.querySelector('input'), [menos, mais, valor] = caixa.querySelectorAll('button');
  const c = {
    fator: 1,
    definir(porcento, ponto) {
      const p = limitar(Math.round(porcento), min, max);
      c.fator = p / 100;
      faixa.value = p;
      faixa.setAttribute('aria-valuetext', `${p}%`);
      faixa.style.setProperty('--cheio', `${((p - min) / (max - min)) * 100}%`);
      valor.textContent = `${p}%`;
      valor.setAttribute('aria-label', `${p}%. Voltar ao tamanho ajustado`);
      menos.disabled = p === min; mais.disabled = p === max;
      aoMudar(c.fator, ponto);
    },
    passo: (sinal) => c.definir((Math.round(c.fator * 4) + sinal) * 25), // de 25 em 25
  };
  faixa.oninput = () => c.definir(Number(faixa.value));
  menos.onclick = () => c.passo(-1);
  mais.onclick = () => c.passo(1);
  valor.onclick = () => c.definir(100);
  return c;
}

/** Zoom do circuito. O quadro vira uma janela com rolagem sobre o desenho ampliado. */
export function zoomDoCircuito(quadro, caixa) {
  let chaveAtual;
  const controle = controleDeZoom(caixa, { nome: 'circuito', aoMudar(fator, ponto) {
    const svg = quadro.firstElementChild, q = quadro.getBoundingClientRect();
    // o ponto sob o cursor (ou o centro) continua no mesmo lugar
    const alvo = ponto ?? { x: q.left + q.width / 2, y: q.top + q.height / 2 };
    const a = svg?.getBoundingClientRect();
    quadro.style.setProperty('--zoom', fator);
    quadro.classList.toggle('ampliado', fator > 1);
    if (fator > 1) quadro.tabIndex = 0; else quadro.removeAttribute('tabindex'); // setas rolam a imagem
    if (!a?.width) return;
    const d = svg.getBoundingClientRect(), centro = quadro.getBoundingClientRect();
    if (!ponto) alvo.y = q.top + q.height / 2;
    quadro.scrollLeft += d.left + ((alvo.x - a.left) / a.width) * d.width - alvo.x;
    quadro.scrollTop += d.top + ((alvo.y - a.top) / a.height) * d.height - (ponto ? alvo.y : centro.top + centro.height / 2);
  } });

  quadro.addEventListener('wheel', (e) => { // no touchpad, a pinça chega como Ctrl + roda
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    controle.definir(controle.fator * 100 * Math.exp(-limitar(e.deltaY, -50, 50) * 0.006), { x: e.clientX, y: e.clientY });
  }, { passive: false });

  let pinca = null;
  const medir = ([a, b]) => ({ d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 });
  quadro.addEventListener('touchstart', (e) => { if (e.touches.length === 2) pinca = { inicio: medir(e.touches).d, fator: controle.fator }; }, { passive: true });
  quadro.addEventListener('touchmove', (e) => {
    if (!pinca || e.touches.length !== 2) return;
    e.preventDefault();
    const m = medir(e.touches);
    controle.definir(pinca.fator * 100 * (m.d / pinca.inicio), m);
  }, { passive: false });
  for (const fim of ['touchend', 'touchcancel']) quadro.addEventListener(fim, () => { pinca = null; });

  // arrastar com o mouse; um clique sem movimento continua acionando as entradas
  let arraste = null, arrastou = false;
  quadro.addEventListener('pointerdown', (e) => {
    arrastou = false;
    if (e.pointerType === 'mouse' && e.button === 0 && controle.fator > 1) arraste = { x: e.clientX, y: e.clientY, l: quadro.scrollLeft, t: quadro.scrollTop };
  });
  window.addEventListener('pointermove', (e) => {
    if (!arraste) return;
    const dx = e.clientX - arraste.x, dy = e.clientY - arraste.y;
    if (!arrastou && Math.hypot(dx, dy) < 5) return;
    arrastou = true;
    quadro.classList.add('arrastando');
    quadro.scrollLeft = arraste.l - dx; quadro.scrollTop = arraste.t - dy;
  });
  for (const fim of ['pointerup', 'pointercancel']) window.addEventListener(fim, () => { arraste = null; quadro.classList.remove('arrastando'); });
  quadro.addEventListener('click', (e) => { if (arrastou) { e.stopPropagation(); arrastou = false; } }, true);

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('select, input, textarea')) return;
    if (e.key === '+' || e.key === '=') controle.passo(1);
    else if (e.key === '-') controle.passo(-1);
    else if (e.key === '0') controle.definir(100);
  });
  controle.definir(100);
  return {
    /** Informa o desenho novo. Outro componente (`chave`) volta a 100%. */
    desenho([, , largura, altura], chave) {
      quadro.style.setProperty('--larg', largura);
      quadro.style.setProperty('--alt', altura);
      if (chave !== chaveAtual) { chaveAtual = chave; controle.definir(100); }
    },
  };
}
