// Leitura e escrita de números nas três bases usadas nas aulas.
export const BASES = { bin: { nome: 'Binário', raiz: 2 }, dec: { nome: 'Decimal', raiz: 10 }, hex: { nome: 'Hexadecimal', raiz: 16 } };

/** 5 em 8 bits: 00000101, 5 ou 05. */
export function formatar(v, bits, base) {
  if (base === 'bin') return v.toString(2).padStart(bits, '0');
  if (base === 'hex') return v.toString(16).toUpperCase().padStart(Math.ceil(bits / 4), '0');
  return String(v);
}

/** Lê o que o aluno digitou. Devolve { valor } ou { erro }; nunca corta em silêncio. */
export function lerNumero(texto, bits, base) {
  let t = texto.trim().toLowerCase().replace(/[\s_]/g, ''), b = base;
  if (/^0b[01]+$/.test(t)) { b = 'bin'; t = t.slice(2); } else if (/^0x[0-9a-f]+$/.test(t)) { b = 'hex'; t = t.slice(2); }
  const max = 2 ** bits - 1, validos = { bin: /^[01]+$/, dec: /^\d+$/, hex: /^[0-9a-f]+$/ }[b];
  if (!t) return { erro: 'Digite um valor.' };
  if (/^-\d+$/.test(t)) return { erro: 'Use valores sem sinal, a partir de 0.' };
  if (!validos.test(t)) return { erro: { bin: 'Em binário, use só 0 e 1.', dec: 'Em decimal, use só algarismos de 0 a 9.', hex: 'Em hexadecimal, use 0 a 9 e A a F.' }[b] };
  const valor = parseInt(t, BASES[b].raiz);
  if (valor > max) return { erro: `Não cabe em ${bits} ${bits === 1 ? 'bit' : 'bits'}: o maior valor é ${max}.` };
  return { valor };
}
