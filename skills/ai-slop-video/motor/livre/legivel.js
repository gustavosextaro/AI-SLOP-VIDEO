/* A legenda dá para ler no celular? Mede tamanho, peso e contraste no quadro de 1080x1920.
   O contraste compara a letra com o que está colado nela: contorno, sombra e fundo contam a favor, sem adivinhar CSS. */
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const lin = v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luz = (d, i) => 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
const meio = a => a.sort((x, y) => x - y)[a.length >> 1];
const MASCARA = '.legenda,.legenda *{color:#f0f!important;-webkit-text-fill-color:#f0f!important;-webkit-text-stroke:0!important;text-shadow:none!important;background:none!important;box-shadow:none!important;filter:none!important;border-color:transparent!important}';
async function pixels(p, clip) {
  const im = await loadImage(await p.foto({ clip })), c = createCanvas(im.width, im.height), g = c.getContext('2d');
  g.drawImage(im, 0, 0);
  return { w: im.width, h: im.height, d: g.getImageData(0, 0, im.width, im.height).data };
}
/* menor contraste entre os pedaços da legenda, de uns 90 px cada */
function contraste(A, M, B) {
  const { w, h } = A, forte = new Uint8Array(w * h), leve = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const k = i * 4, d = Math.abs(M.d[k] - B.d[k]) + Math.abs(M.d[k + 1] - B.d[k + 1]) + Math.abs(M.d[k + 2] - B.d[k + 2]), m = Math.abs(M.d[k] - 255) + M.d[k + 1] + Math.abs(M.d[k + 2] - 255);
    forte[i] = m < 24 && d > 24 ? 1 : 0;
    leve[i] = d > 24 ? 1 : 0;
  }
  const passo = 90, R = [];
  for (let x0 = 0; x0 < w; x0 += passo) {
    const L = [], V = [];
    for (let y = 6; y < h - 6; y++) for (let x = Math.max(6, x0); x < Math.min(w - 6, x0 + passo); x++) {
      const i = y * w + x;
      if (forte[i]) L.push(luz(A.d, i * 4));
      else if (!leve[i]) {
        let perto = false;
        for (let r = 2; r <= 4 && !perto; r++) perto = !!(forte[i - r] || forte[i + r] || forte[i - r * w] || forte[i + r * w]);
        if (perto) V.push(luz(A.d, i * 4));
      }
    }
    if (L.length < 120 || V.length < 60) continue;
    const a = meio(L), b = meio(V);
    R.push((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05));
  }
  return R.length ? Math.min(...R) : null;
}
async function legendas(V, regra) {
  const p = V.paginas[0], cues = V.cues || [], P = [], n = Math.min(24, cues.length);
  let menor = Infinity, pior = null, tam = Infinity, peso = Infinity;
  for (let i = 0; i < n; i++) {
    const q = cues[Math.floor((i * cues.length) / n)], t = q.start + (Math.min(q.end, V.D) - q.start) * 0.6, onde = `"${q.lines.join(' ').slice(0, 34)}" em ${t.toFixed(1)} s`;
    await p.avaliar(t => window.motor.quadro(t), t);
    const m = await p.avaliar(() => {
      const e = document.querySelector('.legenda'), P = [...e.querySelectorAll('.palavra')];
      if (!P.length || getComputedStyle(e).display === 'none') return null;
      const R = P.map(x => x.getBoundingClientRect()), g = P.map(x => { const c = getComputedStyle(x), e = x.getBoundingClientRect().width / (x.offsetWidth || 1) || 1; return { px: parseFloat(c.fontSize) * (Math.abs(e - 1) < 0.05 ? 1 : e), peso: +c.fontWeight }; });
      return { x: Math.min(...R.map(r => r.left)), y: Math.min(...R.map(r => r.top)), x1: Math.max(...R.map(r => r.right)), y1: Math.max(...R.map(r => r.bottom)), px: Math.min(...g.map(x => x.px)), peso: Math.min(...g.map(x => x.peso)) };
    });
    if (!m) continue;
    tam = Math.min(tam, m.px); peso = Math.min(peso, m.peso);
    const x = Math.max(0, m.x - 12), y = Math.max(0, m.y - 12), clip = { x, y, width: Math.min(1080, m.x1 + 12) - x, height: Math.min(1920, m.y1 + 12) - y, scale: 1 / V.escala };
    if (!(clip.width > 20 && clip.height > 20)) continue;
    const A = await pixels(p, clip), veste = css => p.avaliar(css => { let s = document.getElementById('_medida'); if (!s) { s = document.createElement('style'); s.id = '_medida'; document.head.append(s); } s.textContent = css; }, css);
    await veste(MASCARA);
    const M = await pixels(p, clip);
    await veste('.legenda{visibility:hidden!important}');
    const B = await pixels(p, clip);
    await veste('');
    const c = contraste(A, M, B);
    if (c !== null && c < menor) { menor = c; pior = onde; }
    if (c !== null && c < regra.contraste) P.push(`contraste ${c.toFixed(1)} em ${onde}`);
  }
  if (tam < regra.tamanho - 0.5) P.unshift(`letra de ${Math.round(tam)} px`);
  if (peso < regra.peso) P.unshift(`peso ${peso}`);
  return { problemas: P, tam, peso, menor, pior };
}
module.exports = { legendas };
