/* Traços de uma ficha em números, e quanto duas pessoas se parecem. Usado no navegador (F.elenco) e na conferência (motor/desenho.js).
   0 = a mesma cara; perto de 1 = ninguém confunde. Cor de pele não entra: dois rostos iguais de cores diferentes são parentes. */
const DIZ = { corte: 0.15, olho: 0.15, nariz: 0.15, cabelo: 0.2, porte: 0.09, extra: 0.1 }, NUM = { prop: [0.05, 0.22], ox: [0.04, 0.12], oy: [0.03, 0.12], otam: [0.05, 0.09], nl: [0.03, 0.6], boca: [0.03, 0.5], sobr: [0.03, 0.09], altura: [0.06, 90], ccor: [0.07, 90] };
export const distancia = (a, b) => {
  let s = 0, t = 0;
  for (const [k, w] of Object.entries(DIZ)) { t += w; if (a[k] !== b[k]) s += w; }
  for (const [k, [w, f]] of Object.entries(NUM)) { t += w; s += w * Math.min(1, Math.abs(a[k] - b[k]) / f); }
  return s / t;
};
