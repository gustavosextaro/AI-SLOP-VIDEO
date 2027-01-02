/* Boneco de blocos simples: tronco, dois braços e duas pernas em blocos retos, cabeça em cilindro de quina redonda, rosto chapado,
   roupa impressa e cabelo rico. Nada dobra no meio: o movimento sai do ombro, do quadril e do pescoço.
   Mantém os nomes do boneco antigo (pose, pePara, maoPara, palma, cara, anda) para as cenas conversarem com os dois. */
import * as THREE from 'three';
import { V, bloco, junta, folha, mexe, fios } from './forma.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const G = Math.PI / 180, q1 = new THREE.Quaternion(), m4 = new THREE.Matrix4();
export const sorte = s => { let a = (s * 7919) | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const pinta = (g, cor) => { const c = new THREE.Color(cor), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const comIndice = g => { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; };

/* ---- cabeça: cilindro com quina redonda ---- */
export function cabecaCil({ d = 0.37, a = 0.35, e = 4.6 } = {}) {
  const R = d / 2, H = a / 2;
  const normal = v => { const h = Math.hypot(v.x, v.z), k = Math.pow(h / R, e - 1) / R, y = Math.sign(v.y) * Math.pow(Math.abs(v.y) / H, e - 1) / H; return V(h ? (v.x / h) * k : 0, y, h ? (v.z / h) * k : 0).normalize(); };
  const sup = (dir, fora = 0) => { const h = Math.hypot(dir.x, dir.z), k = Math.pow(Math.pow(h / R, e) + Math.pow(Math.abs(dir.y) / H, e), -1 / e), s = dir.clone().multiplyScalar(k); return fora ? s.addScaledVector(normal(s), fora) : s; };
  const grade = (nu, nv, f, filtro) => { const P = [], N = [], T = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [p, n] = f(i / nu, j / nv); P.push(...p.toArray()); N.push(...n.toArray()); T.push(i / nu, j / nv); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * (nu + 1) + i; if (filtro && !filtro(V(P[q * 3], P[q * 3 + 1], P[q * 3 + 2]))) continue; I.push(q, q + 1, q + nu + 2, q, q + nu + 2, q + nu + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return g; };
  return { R, H, d, a, sup, normal,
    malha: (fora = 0, filtro) => grade(72, 48, (u, v) => { const t = u * 2 * Math.PI, f = (v - 0.5) * Math.PI, s = sup(V(Math.sin(t) * Math.cos(f) * R, Math.sin(f) * H, Math.cos(t) * Math.cos(f) * R)); const n = normal(s); return [s.clone().addScaledVector(n, fora), n]; }, filtro),
    /* pedaço da frente que recebe o desenho; medidas em metros de arco: larg x alt */
    rosto: (larg, alt, fora = 0.0014) => grade(48, 24, (u, v) => { const t = ((u - 0.5) * larg) / R, y = (v - 0.5) * alt, h = R * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y) / H, e)), 1 / e), s = V(Math.sin(t) * h, y, Math.cos(t) * h), n = normal(s); return [s.addScaledVector(n, fora), n]; }),
  };
}

/* ---- rosto: um desenho inteiro por emoção. Tudo em metros, y para baixo ---- */
const P0 = '#17120f', BOCA = '#c23a35', DENTRO = '#5a1512';
export const CARAS = {
  neutro: { o: 'oval', b: 'traco' }, serio: { o: 'oval', b: 'traco', s: [0, 0.002] }, desconfia: { o: 'meio', b: 'torta', s: [14, 0.008], s2: [-6, -0.012], bg: [-7, 0] },
  mente: { o: 'oval', o2: 'meio', b: 'lado', s: [-10, -0.016], s2: [16, 0.012], bg: [-9, -0.002] },
  medo: { o: 'oval', b: 'onda', s: [-22, -0.006], k: 1.12, gota: 1, bg: [0, 0.007] }, susto: { bg: [0, -0.004], o: 'oval', b: 'grito', s: [-12, -0.02], k: 1.3 }, triste: { bg: [0, 0.012], o: 'oval', b: 'baixa', s: [-24, 0], k: 0.95 }, choro: { bg: [0, 0.012], o: 'oval', b: 'onda', s: [-26, -0.002], k: 1.05, lag: 1 },
  alivio: { bg: [0, -0.007], o: 'arco', b: 'riso', s: [-6, -0.008] }, feliz: { o: 'arco', b: 'riso' }, vizinho: { o: 'oval', b: 'sorriso', k: 1.05 }, fecha: { o: 'linha', b: null },
};
function criarRosto({ sobr = null, larg = 0.42, alt = 0.29, px = 900, olhoX = 0.058, olhoY = 0.006, tam = 1, cilio = 0, bigode = null, cheio = 0, barba = null, rala = null, bigK = 1, sobK = 1, sobY = 0, rug = 0 } = {}) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round((1024 * alt) / larg); const g = c.getContext('2d'), k = c.width / larg, tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; let ult = '';
  const linha = (pts, w, cor = P0) => { g.strokeStyle = cor; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => (i ? (p.length === 4 ? g.quadraticCurveTo(...p) : g.lineTo(...p)) : g.moveTo(...p))); g.stroke(); };
  return { tex, larg, alt, desenha(nome, { px: ox = 0, py: oy = 0, pisca = 0, boca } = {}) {
    const ch = [nome, ox.toFixed(2), oy.toFixed(2), pisca, boca].join(); if (ch === ult) return; ult = ch; const E = CARAS[nome] || CARAS.neutro, T = tam * (E.k || 1);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(k, 0, 0, k, c.width / 2, c.height / 2);
    for (const s of [-1, 1]) {
      const x = s * olhoX + ox * 0.012, y = olhoY + oy * 0.012, rx = 0.0175 * T, ry = 0.031 * T, o = pisca ? 'linha' : s > 0 && E.o2 ? E.o2 : E.o;
      if (o === 'oval' || o === 'meio') {
        g.save(); if (o === 'meio') { g.beginPath(); g.rect(x - 0.05, y - ry * 0.12, 0.1, 0.1); g.clip(); } g.fillStyle = P0; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x + rx * 0.28, y - ry * (o === 'meio' ? -0.22 : 0.42), rx * 0.36, rx * 0.4, 0, 0, 7); g.fill(); g.restore(); if (o === 'meio') linha([[x - rx * 1.45, y - ry * 0.12], [x + rx * 1.45, y - ry * 0.12]], 0.008);
        if (cilio) for (const a of [0, 1]) linha([[x + s * rx * 0.75, y - ry * (0.62 - a * 0.35)], [x + s * rx * 1.7, y - ry * (0.95 - a * 0.42)]], 0.006);
      }
      if (o === 'arco') linha([[x - 0.022, y + 0.008], [x, y - 0.03, x + 0.022, y + 0.008]], 0.0095); if (o === 'linha') linha([[x - 0.02, y + 0.006], [x, y + 0.013, x + 0.02, y + 0.006]], 0.008);
      const S = s > 0 && E.s2 ? E.s2 : E.s; if ((S || rug) && (sobr || S)) { const [a, dy] = S || [0, 0], w = 0.024, sn = -Math.sin(a * G) * w * s, yy = y - 0.05 * tam - sobY + dy; linha([[x - w, yy - sn], [x + w, yy + sn]].map(([u, v]) => [u, v]), sobr ? 0.0125 * sobK : 0.008, sobr || P0); }
      else if (sobr) linha([[x - 0.022, y - 0.05 * tam - sobY], [x + 0.022, y - 0.05 * tam - sobY]], 0.0115 * sobK, sobr);
      if (rug) linha([[x - 0.016, y + 0.043], [x, y + 0.05, x + 0.016, y + 0.043]], 0.004, 'rgba(60,20,10,.45)');
      if (E.lag) { g.fillStyle = '#8fd0f2'; g.beginPath(); g.roundRect(x - 0.007, y + ry * 0.9, 0.014, 0.05, 0.007); g.fill(); }
    }
    const by = olhoY + 0.068 + oy * 0.004, bx = ox * 0.008, b = boca || E.b;
    if (barba) { g.fillStyle = barba; g.beginPath(); g.moveTo(-larg / 2, by - 0.035); g.quadraticCurveTo(-0.08, by - 0.012, -0.045, by - 0.022); g.quadraticCurveTo(0, by - 0.035, 0.045, by - 0.022); g.quadraticCurveTo(0.08, by - 0.012, larg / 2, by - 0.035); g.lineTo(larg / 2, 0.2); g.lineTo(-larg / 2, 0.2); g.fill(); }
    if (rala) { const R = sorte(6); g.fillStyle = rala; for (let i = 0; i < 620; i++) { const x = (R() - 0.5) * 0.3, y = by - 0.02 + R() * 0.075, lim = by - 0.012 + Math.abs(x) * -0.12; if (y < lim || (Math.abs(x) < 0.045 && y < by + 0.03)) continue; g.fillRect(x, y, 0.0018, 0.0042); } }
    const [bgG, bgP] = E.bg || [0, 0]; if (bigode && cheio) { g.save(); g.translate(0, by - 0.016); g.rotate(bgG * G); g.scale(bigK, bigK); g.fillStyle = bigode; g.beginPath(); g.moveTo(0, -0.013); g.bezierCurveTo(0.02, -0.024, 0.05, -0.016 + bgP * 0.5, 0.066, 0.012 + bgP); g.bezierCurveTo(0.054, 0.018 + bgP, 0.03, 0.016 + bgP * 0.4, 0, 0.011); g.bezierCurveTo(-0.03, 0.016 + bgP * 0.4, -0.054, 0.018 + bgP, -0.066, 0.012 + bgP); g.bezierCurveTo(-0.05, -0.016 + bgP * 0.5, -0.02, -0.024, 0, -0.013); g.fill(); g.restore(); } else if (bigode) { g.save(); g.translate(0, by - 0.012); g.scale(bigK, bigK); g.translate(0, 0.012 - by); g.fillStyle = bigode; g.beginPath(); g.moveTo(0, by - 0.022); g.quadraticCurveTo(0.03, by - 0.03, 0.055, by + 0.004); g.quadraticCurveTo(0.025, by - 0.002, 0, by - 0.006); g.quadraticCurveTo(-0.025, by - 0.002, -0.055, by + 0.004); g.quadraticCurveTo(-0.03, by - 0.03, 0, by - 0.022); g.fill(); g.restore(); }
    g.save(); g.translate(bx, by + (bigode ? 0.006 + 0.01 * bigK : 0)); const cb = barba ? '#f0d9c4' : P0;
    if (b === 'traco') linha([[-0.022, 0], [0.022, 0]], 0.0075, cb); if (b === 'torta') linha([[-0.02, 0.006], [0.004, -0.004, 0.024, -0.006]], 0.0075, cb); if (b === 'lado') linha([[-0.026, 0.002], [0.012, 0.016, 0.036, -0.012]], 0.0085, cb); if (b === 'baixa') linha([[-0.022, 0.008], [0, -0.014, 0.022, 0.008]], 0.0075, cb);
    if (b === 'onda') linha([[-0.03, 0.003], [-0.0225, -0.012, -0.015, 0.0], [-0.0075, 0.012, 0, 0.0], [0.0075, -0.012, 0.015, 0], [0.0225, 0.012, 0.03, -0.002]], 0.0075, cb); if (b === 'sorriso') linha([[-0.034, -0.012], [-0.028, 0.022, 0, 0.022], [0.028, 0.022, 0.034, -0.012]], 0.0085, cb);
    const cheia = (f) => { g.beginPath(); f(); g.fillStyle = DENTRO; g.fill(); g.save(); g.clip(); g.fillStyle = BOCA; g.beginPath(); g.ellipse(0, 0.034, 0.026, 0.018, 0, 0, 7); g.fill(); g.restore(); g.beginPath(); f(); g.strokeStyle = P0; g.lineWidth = 0.0075; g.lineJoin = 'round'; g.stroke(); };
    if (b === 'riso') cheia(() => { g.moveTo(-0.032, -0.008); g.lineTo(0.032, -0.008); g.quadraticCurveTo(0.03, 0.036, 0, 0.036); g.quadraticCurveTo(-0.03, 0.036, -0.032, -0.008); g.closePath(); }); if (b === 'grito') cheia(() => { g.ellipse(0, bigode && cheio ? 0.006 : 0.012, 0.021, bigode && cheio ? 0.024 : 0.029, 0, 0, 7); });
    g.restore(); if (E.gota) { g.fillStyle = '#a9d8f0'; g.beginPath(); g.ellipse(0.125, -0.02, 0.007, 0.012, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(0.1185, -0.024); g.lineTo(0.125, -0.044); g.lineTo(0.1315, -0.024); g.fill(); }
    tex.needsUpdate = true;
  } };
}

/* ---- cabelo: lâminas finas que terminam em ponta, em camadas ---- */
/* uma lâmina seguindo pontos. fora = normal da cabeça em cada ponto */
export function lamina(pts, fora, { larg = 0.05, esp = 0.014, cor = '#345', raiz = 0.62, luz = 1.35, seg = 9, inicio = 0.6, torce = 0, ponta = 1, clara = null, desde = 0.5 } = {}) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), P = [], N = [], T = [], C = [], I = [], K = 6, base = new THREE.Color(cor), cl = clara && new THREE.Color(clara), k = new THREE.Color(), n = V();
  for (let j = 0; j <= seg; j++) {
    const t = j / seg, p = c.getPoint(t), tg = c.getTangent(t), f = t * (fora.length - 1), a = Math.min(fora.length - 2, Math.floor(f)); n.copy(fora[a]).lerp(fora[a + 1], f - a).normalize();
    const lado = tg.clone().cross(n).normalize(), up = lado.clone().cross(tg).normalize(); if (torce) { lado.applyAxisAngle(tg, torce * t); up.applyAxisAngle(tg, torce * t); }
    const w = Math.max(0.03, (inicio + (1 - inicio) * Math.min(1, t / 0.3)) * Math.pow(1 - Math.pow(t, 2.2 * ponta), 0.8));
    for (let i = 0; i <= K; i++) { const an = (i / K) * Math.PI * 2, x = Math.cos(an), y = Math.sin(an), q = p.clone().addScaledVector(lado, x * larg * 0.5 * w).addScaledVector(up, y * esp * 0.5 * Math.sqrt(w)); P.push(q.x, q.y, q.z); const m = lado.clone().multiplyScalar(x * 0.55).addScaledVector(up, y).normalize(); N.push(m.x, m.y, m.z); T.push(i / K * 0.5 + (P.length * 0.0137) % 0.001 + a * 0, t); const v = raiz + (luz - raiz) * Math.pow(t, 0.9); k.copy(base); if (cl) k.lerp(cl, Math.pow(Math.max(0, (t - desde) / (1 - desde)), 1.3) * 0.85); k.multiplyScalar(v * (y < -0.1 ? 0.7 : 1)); C.push(k.r, k.g, k.b); }
  }
  for (let j = 0; j < seg; j++) for (let i = 0; i < K; i++) { const q = j * (K + 1) + i; I.push(q, q + 1, q + K + 2, q, q + K + 2, q + K + 1); }
  // confere o lado de fora
  const A = V(...P.slice(0, 3)), B1 = V(...P.slice(3, 6)), D = V(...P.slice((K + 2) * 3, (K + 2) * 3 + 3)), nn = V(N[0] + N[3], N[1] + N[4], N[2] + N[5]); if (B1.sub(A).cross(D.sub(A)).dot(nn) < 0) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}
/* direção na cabeça: az 0 = frente, + = lado esquerdo dele (+x); el 90 = topo */
export const dirc = (az, el) => V(Math.sin(az * G) * Math.cos(el * G), Math.sin(el * G), Math.cos(az * G) * Math.cos(el * G));
/* fio: nasce em de, corre pela cabeça até ate e solta a ponta. alt = altura no meio; comp = quanto passa do fim; solta = quanto a ponta foge; queda = peso */
export function fio(F, de, ate, { base = 0.018, alt = 0.05, comp = 0.05, solta = 0.02, queda = 0.02, lado = 0, ...o } = {}) {
  const a = Array.isArray(de) ? dirc(...de) : de.clone().normalize(), b = Array.isArray(ate) ? dirc(...ate) : ate.clone().normalize(), P = [], N = [];
  for (let k = 0; k <= 4; k++) { const t = k / 4, d = a.clone().lerp(b, t).normalize(), s = F.sup(d), n = d.clone().multiply(V(1, 0.8, 1)).normalize(); P.push(s.addScaledVector(n, base + alt * Math.sin(Math.min(1, t * 0.72 + 0.12) * Math.PI))); N.push(n); }
  const n = N[4], tg = P[4].clone().sub(P[3]).normalize(), l = tg.clone().cross(n); P.push(P[4].clone().addScaledVector(tg, comp).addScaledVector(n, solta).addScaledVector(l, lado).add(V(0, -queda, 0))); N.push(n.clone().addScaledVector(tg, solta > 0.03 ? -0.4 : 0).normalize()); return lamina(P, N, o);
}
let fT; const fiosLeves = () => fT || (fT = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 8; const g = c.getContext('2d'), R = sorte(3); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 8); for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(0,0,0,${0.02 + R() * 0.09})`; g.fillRect(R() * 512, 0, 1 + R() * 6, 8); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })());

/* ---- roupa impressa: ajudas de pintura ---- */
/* sombra pintada que dá volume a cada face do bloco, como numa estampa */
export function volume(q, { forca = 1, dobras = 3, semente = 1, ate = 1 } = {}) {
  const R = sorte(semente), g = q.g, a = q.a * ate; for (const [x, w] of [[q.frente, q.l], [q.dir, q.p], [q.tras, q.l], [q.esq, q.p]]) { q.sombra(x, 0, w * 0.2, a, 0.2 * forca, 0, false); q.sombra(x + w * 0.8, 0, w * 0.2, a, 0, 0.22 * forca, false); const l = g.createLinearGradient(x, 0, x + w, 0); l.addColorStop(0.25, 'rgba(255,245,230,0)'); l.addColorStop(0.42, `rgba(255,245,230,${0.1 * forca})`); l.addColorStop(0.62, 'rgba(255,245,230,0)'); g.fillStyle = l; g.fillRect(x, 0, w, a);
    for (let i = 0; i < dobras; i++) { const y = a * (0.25 + R() * 0.65), s = R() < 0.5 ? 1 : -1, x0 = s > 0 ? x + 0.004 : x + w - 0.004, c = 0.3 + R() * 0.4; for (const [cor, dy, lw] of [[`rgba(20,8,20,${0.045 * forca})`, 0, 0.034], [`rgba(20,8,20,${0.055 * forca})`, 0, 0.022], [`rgba(20,8,20,${0.07 * forca})`, 0, 0.01], [`rgba(255,245,230,${0.05 * forca})`, 0.017, 0.016]]) { g.strokeStyle = cor; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y + dy); g.quadraticCurveTo(x0 + s * w * c * 0.6, y + 0.02 + dy, x0 + s * w * c, y - 0.03 + dy); g.stroke(); } } }
  q.sombra(0, a * 0.8, q.vol, a * 0.2, 0, 0.22 * forca);
}
export const traco = (q, pts, cor = 'rgba(20,8,20,.55)', w = 0.005) => q.linha(cor, pts, w);
/* manga: tecido em cima, pele embaixo, com punho sombreado. s = quanto do braço é manga */
export const manga = (pele, s, tecido, punho) => q => { q.g.fillStyle = pele; q.g.fillRect(-0.01, -0.01, q.vol + 0.02, q.a + 0.02); volume(q, { forca: 0.45, dobras: 0 }); q.g.save(); q.g.beginPath(); q.g.rect(-0.01, -0.01, q.vol + 0.02, q.a * s + 0.01); q.g.clip(); tecido(q); volume(q, { ate: s, dobras: 2, semente: 5 }); if (punho) { q.ret(punho, -0.01, q.a * s - 0.045, q.vol + 0.02, 0.05, 0); q.sombra(0, q.a * s - 0.05, q.vol, 0.012, 0.35, 0); } q.g.restore(); q.sombra(0, q.a * s, q.vol, 0.025, 0.42, 0); };

/* ---- o boneco ---- */
export function bonecoBloco(cfg) {
  const T = { l: 0.5, a: 0.52, p: 0.255, r: 0.02, ...cfg.tronco }, B = { l: 0.235, p: 0.24, L: 0.52, r: 0.018, topo: 0.11, ...cfg.braco }, Pn = { l: 0.246, p: 0.25, L: 0.52, r: 0.016, ...cfg.perna }, H = { d: 0.37, a: 0.345, ...cfg.cab };
  const F = folha(cfg.folha || 2048), dens = cfg.dens || 700, grupo = new THREE.Group(), corpo = new THREE.Group(), tronco = new THREE.Group(), cabeca = new THREE.Group(), centro = new THREE.Group(), pele = cfg.pele;
  const mats = { pele: new THREE.MeshStandardMaterial({ color: pele, roughness: 0.62 }), extra: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), cabelo: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, map: fiosLeves(), side: 2, ...(cfg.matCabelo || {}) }), brilho: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.7 }) }, mat = F.material({ bumpScale: cfg.relevo ?? 0.12, roughness: 0.74 });
  /* cor firme: a luz muda o claro e o escuro do cabelo, quase não muda a cor dele */
  const uNoite = { value: 0 }; if (cfg.corFirme) { mats.cabelo.onBeforeCompile = s => { s.uniforms.uNoite = uNoite; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNoite;').replace('#include <opaque_fragment>', 'vec3 pL=vec3(.2126,.7152,.0722);outgoingLight=mix(outgoingLight,diffuseColor.rgb/max(dot(diffuseColor.rgb,pL),1e-4)*dot(outgoingLight,pL),' + cfg.corFirme.toFixed(2) + ');float lC=dot(outgoingLight,pL);outgoingLight=mix(outgoingLight,lC*vec3(.66,.98,1.7),.8*uNoite)*(1.-.3*uNoite);\n#include <opaque_fragment>'); }; mats.cabelo.customProgramCacheKey = () => 'firme' + cfg.corFirme; }
  const por = (geo, m, pai) => { const x = new THREE.Mesh(geo, m); x.castShadow = x.receiveShadow = true; pai.add(x); return x; };
  grupo.add(corpo); corpo.position.y = Pn.L; corpo.add(tronco); cabeca.position.y = T.a; tronco.add(cabeca); centro.position.y = H.a / 2 - 0.006; cabeca.add(centro);
  const def = T.def || (v => { const t = v.y / T.a + 0.5; v.x *= 1 - 0.025 * Math.pow(t, 6); return v; });
  por(bloco(T.l, T.a, T.p, T.r, { celula: F.peca(T.l, T.a, T.p, q => cfg.pinta.tronco(q), dens), def, n: [2, 4, 1], q: 3, pos: [0, T.a / 2, 0] }), mat, tronco);
  const j = {}, ponta = B.L - B.topo;
  for (const [n, s] of [['E', 1], ['D', -1]]) {
    const om = new THREE.Group(), a = new THREE.Group(), mao = new THREE.Group(); om.position.set(s * (T.l / 2 + B.l / 2 + 0.003), T.a - B.topo, 0); tronco.add(om); om.add(a); a.add(mao); mao.position.y = -ponta;
    const pB = cfg.pinta['braco' + n] || cfg.pinta.braco; por(bloco(B.l, B.L, B.p, B.r, { celula: cfg.pinta['braco' + n] || !F._b ? (F._b = F.peca(B.l, B.L, B.p, q => pB(q, s), dens)) : F._b, n: [1, 1, 1], q: 3, pos: [0, B.topo - B.L / 2, 0] }), mat, a);
    const qd = new THREE.Group(), pa = new THREE.Group(), pe = new THREE.Group(); qd.position.set(s * (Pn.l / 2 + 0.0006), 0, 0); corpo.add(qd); qd.add(pa); pa.add(pe); pe.position.y = -Pn.L;
    const pP = cfg.pinta['perna' + n] || cfg.pinta.perna; por(bloco(Pn.l, Pn.L, Pn.p, Pn.r, { celula: cfg.pinta['perna' + n] || !F._p ? (F._p = F.peca(Pn.l, Pn.L, Pn.p, q => pP(q, s), dens)) : F._p, n: [1, 1, 1], q: 3, pos: [0, -Pn.L / 2, 0] }), mat, pa);
    j[n] = { s, om, braco: { a }, mao, qd, perna: { a: pa }, pe };
  }
  const forma = cabecaCil(H), rosto = criarRosto({ tam: 1, ...cfg.rosto }); por(forma.malha(), mats.pele, centro);
  const matR = new THREE.MeshStandardMaterial({ map: rosto.tex, transparent: true, roughness: 0.62, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false }), mr = por(forma.rosto(rosto.larg, rosto.alt), matR, centro); mr.castShadow = false; mr.renderOrder = 2;
  const ctx = { THREE, V, F, cfg, T, B, P: Pn, H, M: { l: B.l, a: -0.05, p: 0 }, mats, mat, por, pele, forma, rosto, grupo, corpo, tronco, cabeca, centro, j, dens };
  if (cfg.cabelo) por(junta(cfg.cabelo(ctx)), mats.cabelo, centro); if (cfg.extra) cfg.extra(ctx); rosto.desenha('neutro');
  const altura = Pn.L + T.a + H.a;
  const X = { ...ctx, uNoite, altura, nome: cfg.nome, massas: [], zeraBalanco() {}, gesto() {},
    /* graus. tronco e cabeca [frente, lado, giro]; bE bD pE pD [frente, abre]; quadril {x, y, z, giro, frente, lado} */
    pose(p = {}) {
      const r = (o, a = [0, 0, 0]) => o.rotation.set((a[0] || 0) * G, (a[2] || 0) * G, (a[1] || 0) * G, 'YXZ'), h = p.quadril || {}; corpo.position.set(h.x || 0, Pn.L + (h.y || 0), h.z || 0); corpo.rotation.set((h.frente || 0) * G, (h.giro || 0) * G, (h.lado || 0) * G, 'YXZ'); r(tronco, p.tronco); r(cabeca, p.cabeca);
      for (const n of ['E', 'D']) { const k = j[n], b = p['b' + n] || [0, 4], l = p['p' + n] || [0, 0]; k.braco.a.rotation.set(-b[0] * G, (b[3] || 0) * G * k.s, b[1] * G * k.s, 'YZX'); k.perna.a.rotation.set(-l[0] * G, 0, l[1] * G * k.s, 'YZX'); } return X;
    },
    /* vira o membro para um ponto do mundo, sem esticar */
    mira(a, pai, alvo) { pai.updateWorldMatrix(true, false); const y = pai.worldToLocal(alvo.clone()).normalize().negate(), f = Math.abs(y.z) > 0.9 ? V(0, Math.sign(y.z), 0) : V(0, 0, 1), x = V().crossVectors(y, f).normalize(), z = V().crossVectors(x, y).normalize(); a.quaternion.setFromRotationMatrix(m4.makeBasis(x, y, z)); },
    maoPara(n, alvo) { X.mira(j[n].braco.a, j[n].om, Array.isArray(alvo) ? V(...alvo) : alvo); }, aponta(n, alvo) { X.maoPara(n, alvo); }, pePara(n, p) { X.mira(j[n].perna.a, j[n].qd, V(...p)); },
    palma(n) { j[n].mao.updateWorldMatrix(true, false); return j[n].mao.localToWorld(V(0, 0.03, 0)); },
    /* vira a cabeça para um ponto do mundo. lim = quanto o pescoço aceita, em graus */
    olha(alvo, { forca = 1, lim = [50, 65], lado = 0 } = {}) { tronco.updateWorldMatrix(true, false); const q = tronco.worldToLocal(Array.isArray(alvo) ? V(...alvo) : alvo.clone()); q.y -= T.a + H.a * 0.5; const gy = Math.max(-lim[1], Math.min(lim[1], Math.atan2(q.x, q.z) / G)) * forca, gx = Math.max(-lim[0], Math.min(lim[0], -Math.atan2(q.y, Math.hypot(q.x, q.z)) / G)) * forca; cabeca.rotation.set(gx * G, gy * G, lado * G, 'YXZ'); return [gx, gy]; },
    /* troca o desenho inteiro: a até u = 0,5, depois b. Pisca sozinho */
    cara(a, b, u = 0, t = 0, mais = {}) { const nome = b && u >= 0.5 ? b : a, c = (t * 0.29 + (cfg.semente || 0) * 0.37) % 1; rosto.desenha(nome, { ...mais, pisca: !mais.semPiscar && c > 0.965 && !['arco', 'meio'].includes((CARAS[nome] || {}).o) ? 1 : 0 }); return nome; },
    /* anda com perna reta: o pé de apoio fica cravado porque o ângulo acompanha a distância. s = metros andados */
    anda(s, { passo = 0.42, forca = 1, braco = 1 } = {}) { const e = grupo.scale.y, f = ((s / e / (passo * 2)) % 1 + 1) % 1, tri = f < 0.5 ? 1 - 4 * f : 4 * f - 3, a = Math.asin(Math.max(-0.9, Math.min(0.9, (tri * passo * 0.5) / Pn.L))) * forca; j.E.perna.a.rotation.set(-a, 0, 0); j.D.perna.a.rotation.set(a, 0, 0); corpo.position.y -= Pn.L * (1 - Math.cos(a)); if (braco) { const b = Math.sin((f + 0.25) * 6.283) * 26 * G * forca * braco; X.balancoBraco = b; } return { f, balanco: tri }; },
  };
  X.pose(); return X;
}
/* junta as peças presas ao mesmo osso para desenhar muita gente de uma vez. Devolve [{ geo, mat, pai, ro }] */
export function achata(b) {
  const L = [], mapa = new Map(); b.grupo.updateMatrixWorld(true); b.grupo.traverse(o => { if (o.isMesh) L.push(o); });
  for (const m of L) { let g = comIndice(m.geometry.clone()), mt = m.material; if (mt === b.mats.pele) { pinta(g, b.pele); mt = b.mats.extra; } if (!mt.vertexColors) g.deleteAttribute('color'); if (mt === b.mats.extra) g.deleteAttribute('uv'); m.updateMatrix(); g.applyMatrix4(m.matrix); const k = m.parent.uuid + mt.uuid; if (!mapa.has(k)) mapa.set(k, { pai: m.parent, mat: mt, ro: m.renderOrder, L: [] }); mapa.get(k).L.push(g); }
  return [...mapa.values()].map(q => ({ pai: q.pai, mat: q.mat, ro: q.ro, geo: mergeGeometries(q.L) }));
}
export { V, G, bloco, junta, mexe, THREE };
