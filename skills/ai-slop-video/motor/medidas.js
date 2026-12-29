/* Medidas contra vídeo genérico, tiradas do MP4 pronto. Não dizem se é bonito: apontam onde olhar com desconfiança.
   chapado   parte do quadro sem nenhum detalhe (céu liso, fundo de uma cor só)
   movimento quanto a imagem muda de um instante ao outro
   detalhe   parte do quadro com desenho miúdo (textura, objeto, letra); cena rica passa de metade
   parada    maior trecho com praticamente a mesma composição */
const { spawnSync } = require('child_process');
const W = 54, H = 96, FPS = 5, CX = 9, CY = 16, LADO = 6;
const mediana = a => [...a].sort((x, y) => x - y)[a.length >> 1] || 0;
function medidas(mp4) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', mp4, '-vf', `fps=${FPS},scale=${W}:${H}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 30 });
  if (r.status) throw Error('não consegui ler o vídeo para medir: ' + r.stderr);
  const T = W * H * 3, n = Math.floor(r.stdout.length / T), chapado = [], mov = [], runs = [];
  let ant = null, base = null, ini = 0;
  for (let f = 0; f < n; f++) {
    const q = r.stdout.subarray(f * T, (f + 1) * T), sig = new Float32Array(CX * CY * 3);
    let lisas = 0;
    for (let cy = 0; cy < CY; cy++) for (let cx = 0; cx < CX; cx++) {
      let v = 0;
      for (let k = 0; k < 3; k++) {
        let s = 0, s2 = 0;
        for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) {
          const p = q[((cy * LADO + y) * W + cx * LADO + x) * 3 + k];
          s += p; s2 += p * p;
        }
        const m = s / 36;
        v += Math.max(0, s2 / 36 - m * m);
        sig[(cy * CX + cx) * 3 + k] = m;
      }
      if (Math.sqrt(v / 3) < 2.2) lisas++;
    }
    chapado.push(lisas / (CX * CY));
    if (ant) {
      let d = 0;
      for (let i = 0; i < T; i += 1) d += Math.abs(q[i] - ant[i]);
      mov.push(d / T);
    }
    ant = q;
    const dist = base && sig.reduce((s, x, i) => s + Math.abs(x - base[i]), 0) / sig.length;
    if (!base || dist > 11) {
      if (base) runs.push([ini, f / FPS]);
      base = sig;
      ini = f / FPS;
    }
  }
  runs.push([ini, n / FPS]);
  const maior = runs.reduce((a, b) => (b[1] - b[0] > a[1] - a[0] ? b : a)), D = n / FPS;
  return { chapado: +mediana(chapado).toFixed(2), movimento: +mediana(mov).toFixed(2), parada: maior.map(x => +x.toFixed(1)), composicoes: runs.length, porMinuto: +((runs.length / D) * 60).toFixed(1), quietos: +(mov.filter(m => m < 0.35).length / Math.max(1, mov.length)).toFixed(2) };
}
function detalhe(mp4) {
  const L = 180, A = 320, r = spawnSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', mp4, '-vf', `fps=1,scale=${L}:${A}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { maxBuffer: 1 << 30 }), o = [];
  for (let k = 0; (k + 1) * L * A <= r.stdout.length; k++) {
    const q = r.stdout.subarray(k * L * A, (k + 1) * L * A);
    let c = 0, t = 0;
    for (let y = 0; y + 10 <= A; y += 10) for (let x = 0; x + 10 <= L; x += 10, t++) {
      let e = 0;
      for (let j = 1; j < 9; j++) for (let i = 1; i < 9; i++) {
        const p = (y + j) * L + x + i;
        e += Math.abs(4 * q[p] - q[p - 1] - q[p + 1] - q[p - L] - q[p + L]);
      }
      if (e / 64 > 5) c++;
    }
    o.push(c / t);
  }
  return +mediana(o).toFixed(2);
}
/* limites calibrados com vídeos aprovados e com vídeos reprovados por parecerem genéricos. Cada aviso pede uma
   resposta na crítica: ou se corrige, ou se explica por que é de propósito (minimalismo, plano-sequência, silêncio) */
function avisosDe(m) {
  const a = [];
  if (m.detalhe < 0.32) a.push(['pouco detalhe', `só ${Math.round(m.detalhe * 100)}% do quadro tem desenho miúdo (vídeos ricos passam de 50%). Cenário vazio? Falta textura, camada, objeto?`]);
  if (m.chapado >= 0.5) a.push(['quadro chapado', `${Math.round(m.chapado * 100)}% do quadro é cor lisa na maior parte do tempo. Falta fundo, luz ou profundidade?`]);
  if (m.movimento < 1) a.push(['pouco movimento', `a imagem quase não muda de um instante ao outro (${m.movimento}; vídeos vivos passam de 2). Câmera parada? Personagem duro?`]);
  if (m.parada[1] - m.parada[0] > 7) a.push(['mesma composição', `de ${m.parada[0]} a ${m.parada[1]} s o enquadramento é praticamente o mesmo. Falta corte, avanço de câmera ou acontecimento?`]);
  return a;
}
module.exports = { medidas: f => ({ ...medidas(f), detalhe: detalhe(f) }), avisosDe };
