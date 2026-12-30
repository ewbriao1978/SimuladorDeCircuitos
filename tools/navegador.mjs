// Controla um Chrome headless pelo protocolo DevTools, sem dependências.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export async function abrirNavegador(executavel = process.env.CHROME || 'google-chrome') {
  const perfil = mkdtempSync(join(tmpdir(), 'lad-chrome-'));
  const chrome = spawn(executavel, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const url = await new Promise((ok, falha) => {
    let saida = '';
    chrome.stderr.on('data', (d) => { saida += d; const m = /listening on (ws:\S+)/.exec(saida); if (m) ok(m[1]); });
    chrome.on('exit', () => falha(new Error('O Chrome não abriu:\n' + saida)));
    chrome.on('error', falha);
  });
  const ws = new WebSocket(url);
  await new Promise((ok) => { ws.onopen = ok; });
  let id = 0;
  const espera = new Map(), ouvintes = new Set();
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { const p = espera.get(m.id); espera.delete(m.id); m.error ? p.falha(new Error(m.error.message)) : p.ok(m.result); }
    else for (const o of ouvintes) o(m);
  };
  const enviar = (method, params = {}, sessionId) => new Promise((ok, falha) => { espera.set(++id, { ok, falha }); ws.send(JSON.stringify({ id, method, params, sessionId })); });

  async function novaPagina({ largura, altura, toque = false }) {
    const { browserContextId } = await enviar('Target.createBrowserContext');
    const { targetId } = await enviar('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await enviar('Target.attachToTarget', { targetId, flatten: true });
    const cmd = (m, p) => enviar(m, p, sessionId);
    const erros = [], pedidos = [];
    ouvintes.add((m) => {
      if (m.sessionId !== sessionId) return;
      if (m.method === 'Runtime.exceptionThrown') erros.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') erros.push(m.params.entry.text);
      if (m.method === 'Network.requestWillBeSent') pedidos.push(m.params.request.url);
    });
    for (const d of ['Page', 'Runtime', 'Log', 'Network']) await cmd(`${d}.enable`);
    await cmd('Emulation.setDeviceMetricsOverride', { width: largura, height: altura, deviceScaleFactor: 1, mobile: toque });
    if (toque) await cmd('Emulation.setTouchEmulationEnabled', { enabled: true });
    const avaliar = async (expression) => {
      const r = await cmd('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    };
    const centro = (seletor) => avaliar(`(() => { const e = document.querySelector(${JSON.stringify(seletor)}); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    return {
      erros, pedidos, avaliar, cmd,
      async abrir(endereco) {
        await cmd('Page.navigate', { url: 'about:blank' });
        const carregou = new Promise((ok) => { const o = (m) => { if (m.sessionId === sessionId && m.method === 'Page.loadEventFired') { ouvintes.delete(o); ok(); } }; ouvintes.add(o); });
        await cmd('Page.navigate', { url: endereco });
        await carregou;
        // O aviso pode ter sido o da página em branco: espera a página pedida terminar de carregar.
        for (let i = 0; endereco !== 'about:blank' && i < 200; i++) {
          const r = await cmd('Runtime.evaluate', { expression: `location.href !== 'about:blank' && document.readyState === 'complete'`, returnByValue: true }).catch(() => null);
          if (r?.result?.value) break;
          await new Promise((ok) => setTimeout(ok, 50));
        }
        await new Promise((ok) => setTimeout(ok, 250));
      },
      async clicar(seletor) {
        const p = await centro(seletor);
        for (const type of ['mousePressed', 'mouseReleased']) await cmd('Input.dispatchMouseEvent', { type, ...p, button: 'left', clickCount: 1 });
      },
      async tocar(seletor) {
        const p = await centro(seletor);
        await cmd('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p] });
        await cmd('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await new Promise((ok) => setTimeout(ok, 100));
      },
      async tecla(key, code = key, vk = 0) {
        const text = key.length === 1 ? key : key === 'Enter' ? '\r' : undefined;
        await cmd('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text, windowsVirtualKeyCode: vk });
        await cmd('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk });
      },
      async capturar(inteira = false) {
        const { data } = await cmd('Page.captureScreenshot', { format: 'png', captureBeyondViewport: inteira });
        return Buffer.from(data, 'base64');
      },
    };
  }
  const fechar = async () => {
    const saiu = new Promise((ok) => chrome.once('exit', ok));
    await enviar('Browser.close').catch(() => {});
    await saiu;
    rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  };
  return { novaPagina, fechar };
}
