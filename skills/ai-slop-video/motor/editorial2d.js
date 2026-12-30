/* Camada editorial pronta para formatos em tela 2D: título, rótulo, aviso, legenda e capa.
   Já respeita a zona segura e avisa a conferência. O formato troca cores, fontes e estilo, ou substitui só a peça
   que quiser: return { ...motor.editorial2d(S, { ... }), titulo: minhaFuncao }.
   Opções: cor {tinta, papel, forte, apoio, sub (texto do subtítulo; padrão branco)}, fonte {titulo, texto},
           titulo 'placa' | 'limpo', legenda 'placa' | 'contorno' | 'nenhuma', tam {titulo, legenda, rotulo},
           avisoY: altura do aviso, num lugar que o formato deixa livre (padrão: logo abaixo do título) */
module.exports = (motor, S, op = {}) => {
  const { clamp, lin, ramp, back } = motor,
    Z = motor.zonaEm(S.escala),
    CX = (Z.x0 + Z.x1) / 2,
    LARG = Z.x1 - Z.x0,
    cor = { tinta: '#1d1d28', papel: '#ffffff', forte: '#ff5a3c', apoio: '#2f6fed', ...op.cor },
    fonte = { titulo: 'titulo', texto: 'texto', ...op.fonte },
    tam = { titulo: 80, sub: 40, legenda: 60, rotulo: 42, ...op.tam },
    avisoY = op.avisoY === undefined ? Z.y0 + 150 : op.avisoY,
    estilo = { titulo: 'placa', legenda: 'placa', ...op },
    nota = (tipo, x0, y0, x1, y1, s) => motor.registrar(tipo, x0, y0, x1, y1, s);

  /* título no alto; "sub" entra embaixo */
  function titulo(o, t) {
    const k = back(lin(t, o.a, o.a + 0.3)),
      sai = ramp(t, o.b - 0.15, o.b),
      placa = estilo.titulo === 'placa',
      folga = placa ? 38 : 0,
      n = Math.min(tam.titulo, (tam.titulo * (LARG - 2 * folga)) / S.medir(o.texto, tam.titulo, fonte.titulo)),
      w = S.medir(o.texto, n, fonte.titulo),
      y0 = Z.y0 + 6;
    let m = w / 2 + folga;
    S.grupo({ x: CX, y: y0 + 60, esc: Math.max(0.01, k), alfa: 1 - sai }, () => {
      if (placa) S.ret(-m, -60, m * 2, 120, { r: 26, cor: cor.tinta, sombra: true });
      S.texto(o.texto, 0, n * 0.35, {
        tam: n,
        fonte: fonte.titulo,
        al: 'c',
        cor: o.cor || (placa ? cor.papel : cor.tinta),
        contorno: placa ? null : cor.papel,
      });
      if (o.sub) {
        const s = Math.min(tam.sub, (tam.sub * (LARG - 60)) / S.medir(o.sub, tam.sub, fonte.texto)),
          ws = S.medir(o.sub, s, fonte.texto) / 2 + 24;
        m = Math.max(m, ws);
        S.ret(-ws, 70, ws * 2, 62, { r: 31, cor: cor.forte });
        S.texto(o.sub, 0, 101 + s * 0.35, { tam: s, fonte: fonte.texto, al: 'c', cor: cor.sub || '#ffffff' });
      }
    });
    if (t > o.a + 0.3 && !sai) nota('título', CX - m, y0, CX + m, y0 + (o.sub ? 132 : 120), o.texto);
  }
  /* rótulo: x, y = canto esquerdo da linha de base; alvo = ponto apontado */
  function rotulo(o, t) {
    const k = back(lin(t, o.a, o.a + 0.22)),
      w = S.medir(o.texto, tam.rotulo, fonte.texto) + 44,
      h = tam.rotulo * 1.65,
      x = clamp(o.x, Z.x0, Z.x1 - w),
      y0 = o.y - tam.rotulo * 0.35 - h / 2,
      c = o.cor || cor.forte;
    if (o.alvo) {
      const [ax, ay] = o.alvo,
        bx = clamp(ax, x + 20, x + w - 20),
        by = ay < y0 ? y0 : y0 + h;
      S.linha([[ax, ay], [bx, by]], { cor: cor.tinta, larg: 7, ate: k });
      S.circ(ax, ay, 15 * Math.min(1, k), { cor: c, borda: cor.tinta, larg: 6 });
    }
    S.grupo({ x: x + w / 2, y: y0 + h / 2, esc: Math.max(0.01, k) }, () => {
      S.ret(-w / 2, -h / 2, w, h, { r: h / 2, cor: c, sombra: true });
      S.texto(o.texto, 0, tam.rotulo * 0.35, { tam: tam.rotulo, fonte: fonte.texto, al: 'c', cor: '#ffffff' });
    });
    nota('rótulo', x, y0, x + w, y0 + h, o.texto);
  }
  /* aviso discreto. Sem "y", vai para o lugar livre do formato; o padrão é logo abaixo do título e do subtítulo */
  function aviso(o, t) {
    const n = 30,
      w = S.medir(o.texto, n, fonte.texto) + 40,
      y = o.y === undefined ? avisoY : o.y,
      a = Math.min(ramp(t, o.a, o.a + 0.25), 1 - ramp(t, o.b - 0.15, o.b));
    S.grupo({ alfa: a }, () => {
      S.ret(CX - w / 2, y, w, 48, { r: 24, cor: '#000000a8' });
      S.texto(o.texto, CX, y + 35, { tam: n, fonte: fonte.texto, al: 'c', cor: '#ffffff' });
    });
    nota('aviso', CX - w / 2, y, CX + w / 2, y + 48, o.texto);
  }
  const larguraLegenda = LARG - 110,
    medir = s => S.medir(s, tam.legenda, fonte.texto);
  /* legenda: a palavra dita no momento muda de cor */
  function legenda(c, t) {
    if (estilo.legenda === 'nenhuma') return;
    const L = tam.legenda * 1.25,
      w = Math.max(...c.lines.map(medir)) + 56,
      h = c.lines.length * L + 34,
      y0 = Z.y1 - h,
      placa = estilo.legenda === 'placa',
      esp = medir(' ');
    if (placa) S.ret(CX - w / 2, y0, w, h, { r: 26, cor: cor.papel, sombra: { cor: '#0000002e', borrao: 24, y: 8 } });
    c.palavras.forEach((l, i) => {
      let x = CX - medir(l.map(p => p.texto).join(' ')) / 2;
      for (const p of l) {
        const on = t >= p.start - 0.04 && t < p.end + 0.05;
        S.texto(p.texto, x, y0 + 17 + L * (i + 0.72), {
          tam: tam.legenda,
          fonte: fonte.texto,
          cor: on ? (placa ? cor.apoio : cor.forte) : p.quente ? cor.forte : placa ? cor.tinta : cor.papel,
          contorno: placa ? null : cor.tinta,
        });
        x += medir(p.texto) + esp;
      }
    });
    nota('legenda', CX - w / 2, y0, CX + w / 2, Z.y1, c.lines.join(' '));
  }
  /* capa: a última linha é a palavra forte */
  function capa(linhas) {
    let y = Z.y0 + 110;
    linhas.forEach((s, i) => {
      const forte = i === linhas.length - 1,
        n = Math.min(forte ? 200 : 100, (LARG - 20) / S.medir(s, 1, fonte.titulo));
      if (forte) y += n * 0.55;
      S.texto(s, CX, y, { tam: n, fonte: fonte.titulo, al: 'c', cor: forte ? cor.forte : cor.tinta, contorno: cor.papel, larg: 30 });
      y += n * 0.75 + 40;
    });
  }
  return { superficie: S, titulo, rotulo, aviso, legenda, capa, medir, larguraLegenda, entrada: 'reticula', trilha: 'curiosa' };
};
