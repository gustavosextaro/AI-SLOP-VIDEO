/* Transforma um arquivo .ttf/.otf em fonte bitmap (para a superfície de pixels).
   suave:false → letras duras de 1 bit; suave:true → bordas com meia-tinta, como fontes de consoles 3D antigos. */
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
const PADRAO =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,:;!?-+/()%"\'°ºªÁÂÃÀÄÇÉÊËÍÎÏÑÓÔÕÖÚÛÜáâãàäçéêëíîïñóôõöúûü¿¡→•—–…“”×=$&@#';
function fonteBitmap(arquivo, tamanho, { suave = false, limiar = 120, extra = '' } = {}) {
  const nome = 'F' + Buffer.from(arquivo).toString('hex').slice(-24);
  GlobalFonts.registerFromPath(arquivo, nome);
  const g0 = {},
    L = Math.ceil(tamanho * 2.4),
    bx = 8,
    by = Math.round(L * 0.66);
  for (const ch of new Set(PADRAO + extra)) {
    const c = createCanvas(L, L),
      g = c.getContext('2d');
    g.font = `${tamanho}px "${nome}"`;
    g.fillStyle = '#fff';
    g.fillText(ch, bx, by);
    const d = g.getImageData(0, 0, L, L).data,
      r = [],
      v = (x, y) => {
        const a = d[(y * L + x) * 4 + 3];
        return suave ? (a < 24 ? 0 : a > 230 ? 255 : (a >> 5) << 5) : a >= limiar ? 255 : 0;
      };
    for (let y = 0; y < L; y++)
      for (let x = 0; x < L; x++) {
        const a = v(x, y);
        if (!a) continue;
        let k = 1;
        while (x + k < L && v(x + k, y) === a) k++;
        r.push(x - bx, y - by, k, a);
        x += k - 1;
      }
    g0[ch] = { w: Math.max(2, Math.round(g.measureText(ch).width)), r };
  }
  return { g: g0, tamanho };
}
module.exports = { fonteBitmap };
