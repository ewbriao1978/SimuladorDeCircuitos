// SRAM e DRAM lado a lado. Modelo ilustrativo: a carga do capacitor cai 13% a
// cada 16 ms e o sensor lê 1 enquanto ela está acima da metade. Assim o bit
// resiste aos 64 ms típicos entre dois refreshes e se perde aos 80 ms.
export const PASSO_MS = 16;
export const CICLO_MS = 64;
export const LIMIAR = 0.5;
const FUGA = 0.87;

export function criarPar() {
  const p = { sram: 0, carga: 0, t: 0, desde: 0, umDesde: null, automatico: false, acao: 'inicio', lido: null, regravou: false, historia: [{ t: 0, carga: 0 }] };
  const anotar = () => { p.historia.push({ t: p.t, carga: p.carga }); if (p.historia.length > 60) p.historia.shift(); return p; };
  const bitDram = () => (p.carga > LIMIAR ? 1 : 0);
  const restaurar = () => { p.carga = bitDram(); p.desde = p.t; };
  /** umDesde: quando o 1 atual da DRAM foi gravado; null se ela guarda 0 ou já o perdeu. */
  const conferirUm = () => { if (!bitDram()) p.umDesde = null; };
  return Object.assign(p, {
    bitDram,
    gravar(b) { Object.assign(p, { sram: b, carga: b, desde: p.t, umDesde: b ? p.t : null, acao: 'gravar', lido: null }); return anotar(); },
    /** A leitura da DRAM esvazia ou enche o capacitor; o sensor regrava o que leu. */
    ler() { p.lido = { sram: p.sram, dram: bitDram() }; restaurar(); p.acao = 'ler'; return anotar(); },
    refresh() { restaurar(); Object.assign(p, { acao: 'refresh', lido: null }); return anotar(); },
    passar() {
      p.t += PASSO_MS; p.carga *= FUGA; conferirUm(); Object.assign(p, { acao: 'tempo', lido: null }); anotar();
      p.regravou = p.automatico && p.t - p.desde >= CICLO_MS;
      if (p.regravou) { restaurar(); anotar(); }
      return p;
    },
    /** Sem energia as duas esquecem: a SRAM religa em um valor imprevisível. */
    faltarEnergia() { Object.assign(p, { sram: 'X', carga: 0, desde: p.t, umDesde: null, acao: 'energia', lido: null }); return anotar(); },
  });
}
