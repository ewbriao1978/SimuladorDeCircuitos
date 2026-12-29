// Tema, tamanho da fonte e modo apresentação, comuns a todas as páginas.
const ESCALAS = [0.85, 1, 1.15, 1.3, 1.5, 1.75];
const raizDoc = document.documentElement;

const guardar = (chave, valor) => {
  try { localStorage.setItem(`lad.${chave}`, valor); } catch { /* sem armazenamento: vale só nesta visita */ }
};

export function iniciarAparencia() {
  const porId = (id) => document.getElementById(id);
  const escala = () => Number(raizDoc.style.getPropertyValue('--escala')) || 1;
  const mostrar = () => {
    porId('fonte-padrao').textContent = `${Math.round(escala() * 100)}%`;
    porId('fonte-menos').disabled = escala() <= ESCALAS[0];
    porId('fonte-mais').disabled = escala() >= ESCALAS.at(-1);
  };
  const mudar = (v) => { raizDoc.style.setProperty('--escala', v); guardar('escala', v); mostrar(); };
  porId('fonte-menos').onclick = () => mudar(ESCALAS.findLast((e) => e < escala()) ?? ESCALAS[0]);
  porId('fonte-mais').onclick = () => mudar(ESCALAS.find((e) => e > escala()) ?? ESCALAS.at(-1));
  porId('fonte-padrao').onclick = () => mudar(1);
  mostrar();

  const tema = porId('tema');
  tema.value = raizDoc.dataset.tema;
  tema.onchange = () => { raizDoc.dataset.tema = tema.value; guardar('tema', tema.value); };

  const abrir = porId('abrir-ajustes');
  abrir.onclick = () => abrir.setAttribute('aria-expanded', porId('ajustes').classList.toggle('aberto'));
}

/** Modo apresentação: circuito e tabela ocupam a tela inteira. Tecla P; Esc sai. */
export function iniciarApresentacao() {
  const apresentar = (ligar) => {
    raizDoc.toggleAttribute('data-apresentar', ligar);
    try {
      if (ligar) raizDoc.requestFullscreen?.()?.catch(() => {});
      else if (document.fullscreenElement) document.exitFullscreen();
    } catch { /* tela cheia negada (iframe): o modo continua na janela */ }
  };
  document.getElementById('apresentar').onclick = () => apresentar(true);
  document.getElementById('sair-apresentacao').onclick = () => apresentar(false);
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) apresentar(false); });
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('select, input, textarea')) return;
    if (e.key === 'Escape') apresentar(false);
    if (e.key.toLowerCase() === 'p') apresentar(!raizDoc.hasAttribute('data-apresentar'));
  });
}
