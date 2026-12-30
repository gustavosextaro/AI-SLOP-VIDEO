/* Personagem 2D: desenho com volume, contorno de adesivo e cenário em camadas. O personagem vem de uma ficha, a da pessoa:
   aqui só há o palco, o texto e os efeitos. */
const cenarios = require('./cenarios');
const COR = { tinta: '#17132b', papel: '#ffffff', forte: '#ffd23f', apoio: '#ff5a7a' };

module.exports = motor => {
  const S = motor.criarTela2d(),
    g = S.ctx,
    V = motor.desenho,
    { clamp, lin, back, ramp, hash } = motor,
    Z = motor.zonaEm(1),
    CX = (Z.x0 + Z.x1) / 2,
    base = motor.editorial2d(S, { cor: COR, legenda: 'contorno', tam: { legenda: 74, rotulo: 46 } }),
    { cenario } = cenarios(motor, g);

  /* ---- palco ---- */
  const peca = d => (typeof d === 'string' ? d : V.desenhoDe(d));
  const volume = (d, cor, o = {}) => S.grupo(o, () => V.volume(g, peca(d), cor, { ...o, contorno: o.borda ? o.larg || 9 : 0, corContorno: o.borda }));
  /* câmera: aproxima, gira e treme tudo que fn desenhar, em volta do ponto olhado */
  function camera({ x = 540, y = 960, zoom = 1, gira = 0, treme = 0, t = 0 } = {}, fn) {
    g.save();
    g.translate(540 + treme * 16 * Math.sin(t * 71), 960 + treme * 16 * Math.sin(t * 93 + 1));
    g.rotate(gira);
    g.scale(zoom, zoom);
    g.translate(-x, -y);
    fn();
    g.restore();
  }
  const personagem = ficha => motor.criarPersonagem2d(S, ficha);
  const adesivo = (fn, o = {}) => V.adesivo(g, o.larg === undefined ? 9 : o.larg, fn, o);

  /* ---- efeitos: u vai de 0 a 1 ---- */
  function estalo(x, y, u, { cor = COR.forte, r = 150, n = 10 } = {}) {
    if (u <= 0 || u >= 1) return;
    const a = 1 - (1 - u) ** 3;
    g.save();
    g.lineCap = 'round';
    g.strokeStyle = cor;
    for (let i = 0; i < n; i++) {
      const w = (i / n) * 6.2832 + 0.3, l = i % 2 ? 0.8 : 1;
      g.lineWidth = 16 * (1 - u) * l;
      g.beginPath();
      g.moveTo(x + Math.cos(w) * r * (0.45 + 0.55 * a) * l, y + Math.sin(w) * r * (0.45 + 0.55 * a) * l);
      g.lineTo(x + Math.cos(w) * r * (0.6 + 0.75 * a) * l, y + Math.sin(w) * r * (0.6 + 0.75 * a) * l);
      g.stroke();
    }
    g.restore();
  }
  function brilho(x, y, r, { cor = '#ffffff', borda = '#ffd76a', gira = 0 } = {}) {
    if (r < 1) return;
    S.caminho('M0 -90 Q8 -8 90 0 Q8 8 0 90 Q-8 8 -90 0 Q-8 -8 0 -90 Z', { x, y, esc: r / 90, rot: gira, cor, borda, larg: 7 });
  }
  function gota(x, y, r, { cor = '#5cc8ff', gira = 0 } = {}) {
    if (r >= 1) volume('M0 -100 C26 -46 62 -14 62 28 A62 62 0 1 1 -62 28 C-62 -14 -26 -46 0 -100 Z', cor, { x, y, esc: r / 62, rot: gira, borda: '#ffffff', larg: 7, brilho: 0.8 });
  }

  /* ---- texto ---- */
  /* título de até duas linhas; *palavra* ganha uma faixa colorida */
  function titulo(o, t) {
    const L = o.texto.split('\n').map(s => s.split(/\s+/).map(w => ({ s: w.replace(/^\*|\*(?=[?!.,:]*$)/g, ''), faixa: /\*/.test(w) }))),
      larg = (l, n) => l.reduce((a, w) => a + S.medir(w.s, n, 'titulo'), 0) + (l.length - 1) * n * 0.28,
      n = Math.min(100, ...L.map(l => (100 * (Z.x1 - Z.x0 - 40)) / larg(l, 100))),
      sai = ramp(t, o.b - 0.14, o.b),
      y0 = Z.y0 + 16;
    let i = 0, maior = 0;
    L.forEach((l, j) => {
      const w = larg(l, n), y = y0 + n * (0.86 + j * 1.2);
      let x = CX - w / 2;
      maior = Math.max(maior, w);
      for (const q of l) {
        const lw = S.medir(q.s, n, 'titulo'), k = back(lin(t, o.a + i * 0.06, o.a + i * 0.06 + 0.28));
        S.grupo({ x: x + lw / 2, y: y - n * 0.34, esc: Math.max(0.01, k), alfa: 1 - sai, rot: q.faixa ? -0.018 : 0 }, () => {
          if (q.faixa) S.ret(-lw / 2 - n * 0.14, -n * 0.58, lw + n * 0.28, n * 1.16, { r: n * 0.2, cor: o.cor || COR.apoio, sombra: { cor: '#00000050', borrao: 14, y: 8 } });
          S.texto(q.s, 0, n * 0.34, { tam: n, fonte: 'titulo', al: 'c', cor: COR.papel, contorno: q.faixa ? null : COR.tinta, larg: n * 0.24 });
        });
        x += lw + n * 0.28;
        i++;
      }
    });
    let y1 = y0 + n * 1.2 * L.length;
    if (o.sub) {
      const s = Math.min(46, (46 * (Z.x1 - Z.x0 - 80)) / S.medir(o.sub, 46)), w = S.medir(o.sub, s) + 52, k = back(lin(t, o.a + 0.25, o.a + 0.5));
      S.grupo({ x: CX, y: y1 + 48, esc: Math.max(0.01, k), alfa: 1 - sai }, () => { S.ret(-w / 2, -36, w, 72, { r: 36, cor: COR.papel, sombra: true }); S.texto(o.sub, 0, s * 0.35, { tam: s, al: 'c', cor: COR.tinta }); });
      y1 += 90;
    }
    if (t > o.a + 0.3 && !sai) motor.registrar('título', CX - maior / 2, y0, CX + maior / 2, y1, o.texto.replace(/[*\n]/g, ' '));
  }
  /* capa: a última linha é a palavra forte */
  function capa(linhas) {
    let y = Z.y0 + 100;
    linhas.forEach((s, i) => {
      const forte = i === linhas.length - 1, n = Math.min(forte ? 200 : 100, (Z.x1 - Z.x0 - 20) / S.medir(s, 1, 'titulo'));
      if (forte) y += n * 0.55;
      S.texto(s, CX, y, { tam: n, fonte: 'titulo', al: 'c', cor: forte ? COR.forte : COR.papel, contorno: COR.tinta, larg: 32 });
      y += n * 0.75 + 40;
    });
  }
  const kit = { ...S, S, ...motor.util, COR, CX, zona: Z, cenario, personagem, gesto: motor.gesto, camera, volume, adesivo, tom: V.tom, funde: V.funde, contato: (x, y, larg, forca = 0.35) => V.contato(g, x, y, larg, forca), estalo, brilho, gota };
  return { ...base, titulo, capa, kit, larguraLegenda: 700, entrada: 'corte', trilha: 'alegre' };
};
