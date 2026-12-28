/* Formato em pixel art 270×480 (cada pixel vira 4×4). O contrato completo está em referencias/criar-formato.md.
   A camada editorial vai escrita aqui porque a tipografia de pixels é parte da identidade: troque fontes, cores e
   placas. Coordenadas em pixels de 270×480; o motor converte. */
const path = require('path');
module.exports = motor => {
  const { clamp, lin, ramp, back } = motor,
    S = motor.criarPixel(270, 480),
    Z = motor.zonaEm(4),
    CX = Math.round((Z.x0 + Z.x1) / 2),
    COR = { ceu: '#2b2350', chao: '#4c3a78', tinta: '#150f24', papel: '#fff6e0', forte: '#ffb03a', apoio: '#58e0c8' };
  S.FONT.s = motor.fonteBitmap(path.join(motor.FONTES, 'Jersey10-Regular.ttf'), 18.2, { extra: motor.extra });
  S.FONT.b = motor.fonteBitmap(path.join(motor.FONTES, 'Jersey15-Regular.ttf'), 27);

  /* caixa: faixa escura com borda; toda a camada editorial usa a mesma */
  function caixa(x0, y0, x1, y1, borda = COR.papel) {
    S.rect(x0, y0, x1 - x0, y1 - y0, borda);
    S.rect(x0 + 1, y0 + 1, x1 - x0 - 2, y1 - y0 - 2, COR.tinta);
  }
  function titulo(o, t) {
    const entra = back(lin(t, o.a, o.a + 0.25)),
      sai = ramp(t, o.b - 0.15, o.b),
      f = S.tw(o.texto, 'b') > Z.x1 - Z.x0 - 16 ? 's' : 'b',
      w = Math.max(S.tw(o.texto, f), o.sub ? S.tw(o.sub) : 0) / 2 + 8,
      y = Math.round(Z.y0 + 2 - (1 - entra) * 100 - sai * 100),
      y1 = y + (o.sub ? 46 : 30);
    caixa(CX - w, y, CX + w, y1);
    S.texto(o.texto, CX, y + 22, { f, al: 'c', cor: o.cor || COR.papel });
    if (o.sub) S.texto(o.sub, CX, y + 39, { al: 'c', cor: COR.apoio });
    if (t > o.a + 0.25 && !sai) motor.registrar('título', CX - w, y, CX + w, y1, o.texto);
  }
  function rotulo(o, t) {
    const w = S.tw(o.texto) + 12,
      x = clamp(o.x, Z.x0, Z.x1 - w),
      k = lin(t, o.a, o.a + 0.15),
      y0 = o.y - 13,
      y1 = o.y + 6;
    if (o.alvo) {
      const [ax, ay] = o.alvo,
        bx = clamp(ax, x + 4, x + w - 4),
        by = ay < y0 ? y0 : y1;
      S.pl(
        [
          [ax, ay],
          [ax + (bx - ax) * k, ay + (by - ay) * k],
        ],
        COR.papel,
        1,
      );
      S.ring(ax, ay, 4, COR.forte, 2);
    }
    if (k < 0.5) return;
    caixa(x, y0, x + w, y1, COR.forte);
    S.texto(o.texto, x + 6, o.y + 1, { cor: o.cor || COR.forte });
    motor.registrar('rótulo', x, y0, x + w, y1, o.texto);
  }
  function aviso(o) {
    const w = S.tw(o.texto) / 2 + 7,
      y = o.y === undefined ? Z.y0 + 50 : o.y;
    S.placa(CX - w, y, CX + w, y + 17);
    S.texto(o.texto, CX, y + 13, { al: 'c', cor: COR.papel });
    motor.registrar('aviso', CX - w, y, CX + w, y + 17, o.texto);
  }
  function legenda(c, t) {
    const w = Math.max(...c.lines.map(l => S.tw(l))) / 2 + 8,
      y1 = Z.y1 - 1,
      y0 = y1 - c.lines.length * 19 - 6;
    caixa(CX - w, y0, CX + w, y1);
    c.palavras.forEach((l, i) => {
      let x = Math.round(CX - S.tw(l.map(p => p.texto).join(' ')) / 2);
      for (const p of l) {
        const dita = t >= p.start - 0.04 && t < p.end + 0.05;
        S.texto(p.texto, x, y0 + 17 + i * 19, { cor: dita ? COR.apoio : p.quente ? COR.forte : COR.papel, esp: 0 });
        x += S.tw(p.texto) + 1 + S.FONT.s.g[' '].w;
      }
    });
    motor.registrar('legenda', CX - w, y0, CX + w, y1, c.lines.join(' '));
  }
  function capa(linhas) {
    let y = Z.y0 + 26;
    linhas.forEach((s, i) => {
      const forte = i === linhas.length - 1,
        k = forte && S.tw(s, 'b') * 2 < Z.x1 - Z.x0 ? 2 : 1;
      if (k === 2) y += 22;
      S.texto(s, CX, y, { f: 'b', k, al: 'c', cor: forte ? COR.forte : COR.papel, borda: COR.tinta, esp: 3 });
      y += 30;
    });
  }

  /* ---- peças do formato: documente cada uma em kit.md ---- */
  /* moeda: disco que gira em torno do próprio eixo; t em segundos */
  function moeda(x, y, r, t) {
    const w = Math.max(1.5, Math.abs(Math.cos(t * 3)) * r);
    S.elo(x, y, w, r, '#ffb03a', COR.tinta);
    S.ell(x, y, w * 0.7, r * 0.7, '#ffd97a');
  }
  const kit = { ...S, S, ...motor.util, COR, CX, zona: Z, caixa, moeda };
  return {
    superficie: S,
    kit,
    titulo,
    rotulo,
    aviso,
    legenda,
    capa,
    medir: s => S.tw(s),
    larguraLegenda: 200,
    entrada: 'iris',
    corTransicao: COR.apoio,
    trilha: 'curiosa',
  };
};
