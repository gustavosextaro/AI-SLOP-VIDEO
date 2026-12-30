/* O mesmo projeto precisa dar sempre os mesmos quadros: em outra ordem, em outra página, em outro dia.
   Compara a imagem aberta, não o arquivo. "igual" = nenhum ponto diferente; "visivel" = dá para ver, e é erro.
   Placa de vídeo em 3D pode variar um ou outro ponto sem que ninguém veja: isso é contado, mas não reprova. */
const { createCanvas, loadImage } = require('@napi-rs/canvas'),
  crypto = require('crypto');
async function pontos(png, w = 0, h = 0) {
  const i = await loadImage(png), c = createCanvas(w || i.width, h || i.height), g = c.getContext('2d');
  g.drawImage(i, 0, 0, c.width, c.height);
  return g.getImageData(0, 0, c.width, c.height);
}
/* fração de pontos que mudaram (mais de "folga" em algum canal) */
function mudou(a, b, folga = 2) {
  let n = 0, pior = 0;
  const A = a.data, B = b.data;
  if (A.length !== B.length) return { parte: 1, pior: 255 };
  for (let i = 0; i < A.length; i += 4) { const d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); if (d > folga) n++; if (d > pior) pior = d; }
  return { parte: (n * 4) / A.length, pior };
}
const embaralha = L => [...L].map(x => [crypto.createHash('sha1').update('ordem' + x.t.toFixed(4)).digest('hex'), x]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(x => x[1]);
/* primeira passada em ordem na página 1; segunda embaralhada, na outra página se houver */
async function repetir(V, ts, aoLado = V.paginas[1] || V.paginas[0]) {
  const antes = new Map(), o = [];
  for (const q of ts) antes.set(q, await V.paginas[0].quadro(q.t, { tipo: 'png', capa: q.capa }));
  for (const q of embaralha(ts)) {
    const b = await aoLado.quadro(q.t, { tipo: 'png', capa: q.capa }), a = antes.get(q);
    if (!Buffer.compare(a, b)) { o.push({ ...q, igual: true, visivel: false, parte: 0 }); continue; }
    const m = mudou(await pontos(a), await pontos(b)), p = mudou(await pontos(a, 108, 192), await pontos(b, 108, 192), 14);
    o.push({ ...q, igual: m.pior === 0, parte: m.parte, visivel: p.pior > 14 });
  }
  return o.sort((a, b) => a.t - b.t);
}
/* o mesmo, para os formatos prontos (motor de desenho em Node) */
async function repetirFormato(V, ts) {
  const foto = async q => { await V.frame(q.t); return Buffer.from(V.sup.bytes()); }, antes = new Map(), o = [];
  for (const q of ts) antes.set(q, await foto(q));
  for (const q of embaralha(ts)) { const a = antes.get(q), b = await foto(q); let n = 0; if (Buffer.compare(a, b)) for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 14) n++; o.push({ ...q, igual: !Buffer.compare(a, b), visivel: n > a.length * 0.0002, parte: n / a.length }); }
  return o.sort((a, b) => a.t - b.t);
}
module.exports = { repetir, repetirFormato, pontos, mudou };
