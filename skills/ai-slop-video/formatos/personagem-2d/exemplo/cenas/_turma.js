/* Ajuda de abertura, festa e fecho: Jurema e irmãs com peso (amassa, estica, antecipa), tremor e riscos.
   Tudo depende só de c.t. Lugares iguais nas três partes, para emendar uma na outra. */
module.exports = (k, p) => {
  const PI2 = Math.PI * 2, J = { x: 540, y: 912, esc: 1.04 }, IRMA = [[165, 0.6], [915, 0.6]];
  /* balanço que começa em 0, dispara e assenta */
  const mola = (u, f = 3.2, q = 6) => (u <= 0 ? 0 : Math.exp(-q * u) * Math.sin(PI2 * f * u));
  /* um pulo: abaixa antes, estica no ar, amassa ao cair. y para cima é negativo; am > 0 = amassado */
  const salto = (t, t0, dur, h) => {
    const u = t - t0;
    if (u < -0.12) return { y: 0, am: 0 };
    if (u < 0) return { y: 0, am: 0.17 * k.ease((u + 0.12) / 0.12) };
    if (u < dur) { const v = u / dur; return { y: -4 * h * v * (1 - v), am: 0.17 * k.clamp(1 - v * 8) - 0.11 * Math.sin(Math.PI * v) + 0.2 * k.clamp(v * 8 - 7) }; }
    return { y: 0, am: 0.2 * Math.exp(-9 * (u - dur)) * Math.cos(PI2 * 3 * (u - dur)) };
  };
  const soma = (t, L) => L.reduce((a, [t0, d, h]) => { const s = salto(t, t0, d, h); return { y: a.y + s.y, am: a.am + s.am }; }, { y: 0, am: 0 });
  /* irmã i. saltos = [[segundo, duração, altura], ...]; dx, rot, am = números somados ao corpo */
  const irma = (c, i, atos, { saltos = [], dx = () => 0, rot = 0, am = 0, tempo = c.t, treme = 0 } = {}) => {
    const [x, esc] = IRMA[i], a = am + soma(tempo, saltos).am, d = c.t - tempo;
    k.grupo({ x, y: p.CHAO, rot, esc: [1 + 0.85 * a, 1 - a] }, () =>
      p.irmas[i].atua(c, atos, t => ({ x: dx(t - d) + 4 * treme * Math.sin(PI2 * 7 * t + 1.6 * i), y: soma(t - d, saltos).y, esc })));
  };
  /* Jurema com amasso no eixo do corpo, a partir dos pés */
  const jurema = (c, atos, { dx = 0, dy = 0, ang = 0, forca = 0, am = 0 } = {}) => {
    const x = J.x + dx, y = J.y + dy, pe = 300 * J.esc, s = Math.sin(ang), o = Math.cos(ang);
    const L = atos.map(([q, g, r, m]) => { if (!m || !m.alvo) return [q, g, r, m || {}]; const a = m.alvo[0] - x, b = m.alvo[1] - y;
      return [q, g, r, { ...m, alvo: [a * o + b * s, b * o - a * s - pe] }]; });
    k.grupo({ x: x - pe * s, y: y + pe * o, rot: ang, esc: [1 + 0.8 * am, 1 - am] }, () => p.jurema(c, L, { x: 0, y: -pe, ang: 0, esc: J.esc, forca }));
  };
  /* o bumbum, na mesma inclinação */
  const quadril = (dx = 0, dy = 0, ang = p.ANG) => [J.x + dx - 190 * J.esc * Math.sin(ang), J.y + dy + 190 * J.esc * Math.cos(ang)];
  /* riscos de vibração dos dois lados do quadril, acendendo com o vaivém */
  const riscos = (t, [x, y], forca, ang = p.ANG) => { if (forca <= 0) return; const w = Math.sin(t * PI2 * 7);
    k.grupo({ x, y, rot: ang }, () => { for (const l of [-1, 1]) for (let j = 0; j < 3; j++) {
      const r = 152 + 32 * j + 10 * w * l, h = 0.42 - 0.07 * j, P = []; for (let n = -3; n <= 3; n++) P.push([l * r * Math.cos((h * n) / 3), r * Math.sin((h * n) / 3)]);
      k.grupo({ alfa: forca * k.clamp(0.68 + 0.4 * l * w - 0.14 * j) }, () => k.linha(P, { suave: true, cor: '#fff1cf', larg: 11 - 2 * j })); } }); };
  /* migalhas de cera que o rebolado arranca da parede. Repetem a cada segundo cheio: t = 25 é igual a t = 0 */
  const migalhas = (t, [x, y], desde = -9) => { for (let i = 0; i < 14; i++) {
    const u = (((t + i / 14) % 1) + 1) % 1; if (t - u < desde || u > 0.85) continue;
    const a = Math.PI * (0.62 + 0.62 * k.hash(i + 3)), v = 330 + 260 * k.hash(i + 21);
    const px = x + Math.cos(a) * (90 + v * u), py = y + Math.sin(a) * (70 + v * u) + 900 * u * u;
    if (py > 1236) continue;
    k.grupo({ x: px, y: py, rot: i + u * 9, alfa: k.clamp((0.85 - u) * 5) }, () => hex(9 + 8 * k.hash(i + 50), i % 3 ? p.COR.mel : '#fff1cf')); } };
  const hex = (r, cor) => { const P = []; for (let i = 0; i < 6; i++) P.push([r * Math.cos((i * Math.PI) / 3), r * Math.sin((i * Math.PI) / 3)]); k.area(P, { cor }); };
  /* bufada: nuvenzinhas que saem de um ponto para um lado */
const bufa = (x, y, lado, u) => { if (u <= 0 || u >= 1) return; for (const cor of ['#9fc4d0', '#ffffff']) for (let i = 0; i < 4; i++) { const v = k.clamp(u * 1.35 - i * 0.1); if (v <= 0 || v >= 1) continue;
    const r = 34 * Math.sin(Math.PI * Math.pow(v, 0.6)) * (1 - i * 0.14), b = cor === '#ffffff' ? 0 : 5; k.circ(x + lado * (10 + 130 * k.ease(v) - 16 * i), y - 60 * v * v - (i % 2) * 20 + b, Math.max(0.5, r), { cor }); } };
  return { J, PI2, mola, salto, irma, jurema, quadril, riscos, migalhas, hex, bufa };
};
