#!/usr/bin/env node
/* Tira quadros soltos em segundos, sem renderizar o vídeo. A ferramenta para olhar de perto enquanto desenha.
   node olhar.js PASTA "QUAIS" [--saida folha.png] [--largura 360] [--colunas 4] [--cheio]
     QUAIS, separados por vírgula:
       rua              o meio da cena "rua"            rua:0.2/0.9     20% e 90% dentro dela
       12.3             um instante, em segundos        10-12:0.25      de 10 a 12 s, um quadro a cada 0,25 s
       gol+0.4          marco ou parte, com soma        capa            a capa
       cenas            o meio de todas as cenas        cenas:0.1/0.9   começo e fim de todas
     --cheio            um PNG de 1080x1920 por quadro, para olhar rosto, mão e capa como a pessoa vai ver
     --zonas            desenha por cima as caixas que a cena declarou como ocupadas, e as da legenda
   Sai em saida/olhar.png (ou saida/olhar/ com --cheio). */
const fs = require('fs'),
  path = require('path'),
  { av, has, opt, ajuda, morre, falhou, exigeDependencias } = require('./comum');
if (!av[1] || av[1].startsWith('--')) ajuda(__filename);
exigeDependencias();
const { createCanvas, loadImage } = require('@napi-rs/canvas'),
  { ehLivre, montarLivre } = require('../motor/livre/livre'),
  { instantes } = require('../motor/livre/instantes');
if (!ehLivre(av[0])) morre('olhar.js é do motor livre. Nos modelos prontos use: video.js PASTA --quadros "1.2,3"');
(async () => {
  const cheio = has('--cheio'), w = +opt('--largura', cheio ? 1080 : 360), h = Math.round((w * 16) / 9),
    V = await montarLivre(av[0], { escala: w > 540 ? 1 : 0.5 });
  try {
    const ts = await instantes(V, av[1]), p = V.paginas[0], t0 = Date.now(), saida = path.join(V.pasta, 'saida');
    if (!ts.length) morre('nenhum quadro pedido');
    const tirar = async q => {
      const img = await loadImage(await p.quadro(q.t, { capa: q.capa, tipo: 'png' })), c = createCanvas(w, h), g = c.getContext('2d');
      g.drawImage(img, 0, 0, w, h);
      if (has('--zonas')) {
        const k = w / 1080;
        g.lineWidth = Math.max(2, w / 180);
        g.font = `${Math.max(11, w / 30)}px sans-serif`;
        for (const z of [...(await p.avaliar(() => window.motor.zonas())), ...(await p.avaliar(() => window.motor.textos()))]) {
          g.strokeStyle = g.fillStyle = z.tipo === 'legenda' ? '#ff2d2d' : z.nome ? '#00d0ff' : '#ffcc00';
          g.strokeRect(z.x0 * k, z.y0 * k, (z.x1 - z.x0) * k, (z.y1 - z.y0) * k);
          g.fillText(z.nome || z.tipo, z.x0 * k + 4, z.y0 * k + w / 28);
        }
      }
      return c;
    };
    if (cheio) {
      const d = path.resolve(opt('--saida', path.join(saida, 'olhar')));
      fs.mkdirSync(d, { recursive: true });
      for (const q of ts) {
        const f = path.join(d, `${q.nome.replace(/[^\p{L}\p{N}.]+/gu, '-')}.png`);
        fs.writeFileSync(f, (await tirar(q)).toBuffer('image/png'));
        console.log(f);
      }
    } else {
      const co = Math.min(ts.length, +opt('--colunas', 4)), F = createCanvas(co * w, Math.ceil(ts.length / co) * h), g = F.getContext('2d'), f = path.resolve(opt('--saida', path.join(saida, 'olhar.png')));
      for (const [i, q] of ts.entries()) {
        const x = (i % co) * w, y = ((i / co) | 0) * h, s = `${q.t.toFixed(2)}s ${q.nome}`;
        g.drawImage(await tirar(q), x, y);
        g.font = '13px sans-serif';
        g.fillStyle = '#000b';
        g.fillRect(x, y, g.measureText(s).width + 10, 19);
        g.fillStyle = '#fff';
        g.fillText(s, x + 5, y + 14);
      }
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, F.toBuffer('image/png'));
      console.log(f);
    }
    console.log(`${ts.length} quadro(s), ${Math.round((Date.now() - t0) / ts.length)} ms cada`);
    for (const e of V.erros()) console.log('Aviso: ' + e);
  } finally {
    await V.fechar();
  }
})().catch(falhou);
