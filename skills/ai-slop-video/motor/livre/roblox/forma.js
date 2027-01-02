/* Formas: blocos de canto macio, cabeça, mechas de cabelo, membros que dobram, e a folha de textura das roupas. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/* grade que põe mais pontos perto do canto */
const grade = (h, r, n, q = 4) => { const o = []; for (let i = 0; i <= q; i++) o.push(-h + r * (1 - Math.cos((i / q) * Math.PI / 2)) * 1); for (let i = 1; i < n; i++) o.push(-h + r + ((2 * h - 2 * r) * i) / n); for (let i = q; i >= 0; i--) o.push(h - r * (1 - Math.cos((i / q) * Math.PI / 2))); return o; };
const FACES = [ // eixo u, eixo v, normal
  ['frente', [1, 0, 0], [0, 1, 0], [0, 0, 1]], ['dir', [0, 0, -1], [0, 1, 0], [1, 0, 0]], ['tras', [-1, 0, 0], [0, 1, 0], [0, 0, -1]], ['esq', [0, 0, 1], [0, 1, 0], [-1, 0, 0]], ['topo', [1, 0, 0], [0, 0, -1], [0, 1, 0]], ['base', [1, 0, 0], [0, 0, 1], [0, -1, 0]],
];
/* bloco: l a p, raio r. def(v) entorta o ponto; celula = lugar na folha de textura; cor = cor por vértice */
export function bloco(l, a, p, r = 0.03, { def, celula, n = [4, 6, 3], cor, pos, q: Q = 4 } = {}) {
  const h = V(l / 2, a / 2, p / 2), P = [], N = [], T = [], I = [], C = [], vol = 2 * (l + p), inicio = { frente: 0, dir: l, tras: l + p, esq: 2 * l + p };
  r = Math.min(r, l / 2 - 1e-4, a / 2 - 1e-4, p / 2 - 1e-4);
  const D = def || (v => v), e = 1e-3, col = cor && new THREE.Color(cor);
  for (const [nome, u, v, w] of FACES) {
    const U = V(...u), W = V(...v), Z = V(...w), hu = Math.abs(U.dot(h)), hv = Math.abs(W.dot(h)), hw = Math.abs(Z.dot(h)), gu = grade(hu, r, n[u[0] ? 0 : 2], Q), gv = grade(hv, r, n[v[1] ? 1 : 2], Q), base = P.length / 3;
    for (const b of gv) for (const c of gu) {
      const q = V().addScaledVector(U, c).addScaledVector(W, b).addScaledVector(Z, hw), m = V(...['x', 'y', 'z'].map(k => Math.max(-h[k] + r, Math.min(h[k] - r, q[k])))), d = q.clone().sub(m).normalize(), s = m.addScaledVector(d, r);
      // normal depois de entortar
      const t1 = Math.abs(d.y) < 0.9 ? V(0, 1, 0).cross(d).normalize() : V(1, 0, 0).cross(d).normalize(), t2 = d.clone().cross(t1), s0 = D(s.clone()), s1 = D(s.clone().addScaledVector(t1, e)).sub(s0), s2 = D(s.clone().addScaledVector(t2, e)).sub(s0), nn = s1.cross(s2).normalize();
      if (pos) s0.add(V(...pos));
      P.push(...s0.toArray()); N.push(...nn.toArray());
      let tu, tv;
      if (nome === 'topo') { tu = (c + hu) / vol; tv = 0.996; } else if (nome === 'base') { tu = (c + hu) / vol; tv = 0.004; } else { tu = (inicio[nome] + c + hu) / vol; tv = (b + hv) / a; }
      if (celula) { tu = celula.x + celula.w * Math.min(0.998, Math.max(0.002, tu)); tv = celula.y + celula.h * tv; }
      T.push(tu, tv); if (col) C.push(col.r, col.g, col.b);
    }
    const nu = gu.length; for (let j = 0; j + 1 < gv.length; j++) for (let i = 0; i + 1 < nu; i++) { const a0 = base + j * nu + i; I.push(a0, a0 + 1, a0 + nu + 1, a0, a0 + nu + 1, a0 + nu); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  return g;
}
export const junta = L => mergeGeometries(L.map(g => { const q = g.index ? g : g; return q; }), false);

/* cabeça: cubo muito arredondado. sup(d) dá o ponto da superfície na direção d */
export function formaCabeca({ l = 0.46, a = 0.42, p = 0.42, exp = 4.2, queixo = 0.93 } = {}) {
  const raio = d => Math.pow(Math.pow(Math.abs(d.x) / (l / 2), exp) + Math.pow(Math.abs(d.y) / (a / 2), exp) + Math.pow(Math.abs(d.z) / (p / 2), exp), -1 / exp);
  const sup = (d, fora = 0) => { const q = d.clone().normalize(), s = q.multiplyScalar(raio(q)), k = s.y < 0 ? 1 - (1 - queixo) * Math.pow(-s.y / (a / 2), 1.5) : 1; s.x *= k; s.z *= k; if (fora) s.addScaledVector(normal(d), fora); return s; };
  const normal = d => { const q = d.clone().normalize(), f = k => Math.sign(q[k]) * Math.pow(Math.abs(q[k]) / ({ x: l, y: a, z: p }[k] / 2), exp - 1) / ({ x: l, y: a, z: p }[k] / 2); return V(f('x'), f('y'), f('z')).normalize(); };
  const F = { l, a, p, sup, normal };
  F.malha = (fora = 0, filtro) => {
    const n = filtro ? 56 : 22, P = [], N = [], T = [], I = [];
    for (const [, u, v, w] of FACES) { const U = V(...u), W = V(...v), Z = V(...w), b0 = P.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const d = V().copy(Z).addScaledVector(U, Math.tan(((i / n) * 2 - 1) * 0.785398)).addScaledVector(W, Math.tan(((j / n) * 2 - 1) * 0.785398)).normalize(), s = sup(d, fora); P.push(...s.toArray()); N.push(...normal(d).toArray()); T.push(s.x / l + 0.5, s.y / a + 0.5); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = b0 + j * (n + 1) + i, L = [q, q + 1, q + n + 2, q, q + n + 2, q + n + 1]; if (filtro) { const c = V(P[q * 3], P[q * 3 + 1], P[q * 3 + 2]); if (!filtro(c)) continue; } I.push(...L); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return g;
  };
  /* só a frente, um fio de cabelo acima da pele: recebe o rosto desenhado. uv cobre a frente inteira */
  F.rosto = (fora = 0.0016, lx = 0.94, ly = 0.94) => {
    const n = 40, P = [], N = [], T = [], I = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const x = ((i / n) * 2 - 1) * (l / 2) * lx, y = ((j / n) * 2 - 1) * (a / 2) * ly, q = Math.pow(Math.abs(x) / (l / 2), exp) + Math.pow(Math.abs(y) / (a / 2), exp), z = (p / 2) * Math.pow(Math.max(0.0001, 1 - q), 1 / exp), d = V(x, y, z).normalize(), s = sup(d, fora);
      P.push(...s.toArray()); N.push(...normal(d).toArray()); T.push(i / n, j / n);
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * (n + 1) + i; I.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return g;
  };
  return F;
}

/* mecha: fita grossa com gomos, que segue os pontos e termina em ponta. fora(p) = para onde é "para fora" */
export function mecha(pontos, { larg = 0.06, esp = 0.03, gomos = 3, sulco = 0.16, seg = 14, volta = 14, ponta = 0.75, cor = '#3a2018', raiz = 0.55, luz = 1.25, fora, torce = 0, inicio = 0.55 } = {}) {
  const c = new THREE.CatmullRomCurve3(pontos, false, 'centripetal'), P = [], N = [], T = [], C = [], I = [], base = new THREE.Color(cor), k = new THREE.Color();
  const larguras = t => (inicio + (1 - inicio) * Math.min(1, t / 0.22)) * Math.pow(Math.max(0, 1 - Math.pow(t, 1 / (1 - ponta * 0.72))), 0.62);
  const anel = (t, f) => {
    const p = c.getPoint(t), tg = c.getTangent(t), o = (fora ? fora(p) : V(p.x, p.y * 0.6, p.z)).normalize(), lado = tg.clone().cross(o).normalize(), up = lado.clone().cross(tg).normalize();
    if (torce) { lado.applyAxisAngle(tg, torce * t); up.applyAxisAngle(tg, torce * t); }
    const s = Math.max(0.012, larguras(t)), g = 1 + sulco * Math.cos(gomos * f * 2) * (0.6 + 0.4 * Math.sin(f));
    return p.addScaledVector(lado, Math.cos(f) * larg * s * 0.5 * (1 + (g - 1) * 0.35)).addScaledVector(up, Math.sin(f) * esp * s * 0.5 * g);
  };
  for (let j = 0; j <= seg; j++) for (let i = 0; i <= volta; i++) {
    const t = j / seg, f = (i / volta) * Math.PI * 2, p = anel(t, f), a = anel(t, f + 0.05), b = anel(Math.min(1, t + 0.02), f), b2 = anel(Math.max(0, t - 0.02), f), n = b.sub(b2).cross(a.sub(p)).normalize();
    P.push(...p.toArray()); N.push(-n.x, -n.y, -n.z); T.push(i / volta, t);
    const v = (raiz + (luz - raiz) * Math.pow(t, 0.8)) * (0.9 + 0.12 * Math.cos(gomos * f * 2)); k.copy(base).multiplyScalar(v); C.push(k.r, k.g, k.b);
  }
  for (let j = 0; j < seg; j++) for (let i = 0; i < volta; i++) { const q = j * (volta + 1) + i; I.push(q, q + volta + 1, q + volta + 2, q, q + volta + 2, q + 1); }
  // confere o lado: normal tem de apontar para fora do eixo
  const p0 = c.getPoint(0.4), jj = Math.round(0.4 * seg) * (volta + 1) + 3, nn = V(N[jj * 3], N[jj * 3 + 1], N[jj * 3 + 2]), dd = V(P[jj * 3], P[jj * 3 + 1], P[jj * 3 + 2]).sub(p0);
  if (nn.dot(dd) < 0) for (let i = 0; i < N.length; i++) N[i] *= -1;
  const A = V(P[jj * 3], P[jj * 3 + 1], P[jj * 3 + 2]), B = V(...P.slice((jj + volta + 1) * 3, (jj + volta + 1) * 3 + 3)), D = V(...P.slice((jj + volta + 2) * 3, (jj + volta + 2) * 3 + 3));
  if (B.sub(A).cross(D.sub(A)).dot(dd) < 0) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}

/* membro: um bloco só, que dobra no meio como borracha. Aponta para -y */
export function membro({ L1, L2, l, p, r = 0.03, afina = 0.9, celula, mat, topo = 0.03 }) {
  const L = L1 + L2 + topo, g = bloco(l, L, p, r, { celula, n: [2, 22, 2], def: v => { const t = (L / 2 - v.y) / L, k = 1 - (1 - afina) * t; v.x *= k; v.z *= k; v.y += topo - L / 2; return v; } });
  const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), z = Math.min(0.07, L1 * 0.5);
  for (let i = 0; i < n; i++) { const y = g.attributes.position.getY(i); let w = Math.min(1, Math.max(0, (-L1 - y + z) / (2 * z))); w = w * w * (3 - 2 * w); si.set([0, 1, 0, 0], i * 4); sw.set([1 - w, w, 0, 0], i * 4); }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  const m = new THREE.SkinnedMesh(g, mat), a = new THREE.Bone(), b = new THREE.Bone(), fim = new THREE.Group(); b.position.y = -L1; fim.position.y = -L2; a.add(b); b.add(fim); m.add(a); m.bind(new THREE.Skeleton([a, b])); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  return { malha: m, a, b, fim, L1, L2 };
}

/* ---- folha de textura: cor + relevo ---- */
const tramas = {};
function trama(tipo, semente = 1) {
  if (tramas[tipo]) return tramas[tipo];
  const n = 128, c = document.createElement('canvas'), h = document.createElement('canvas'); c.width = c.height = h.width = h.height = n;
  const gc = c.getContext('2d'), gh = h.getContext('2d'), ic = gc.createImageData(n, n), ih = gh.createImageData(n, n); let s = semente * 7919; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v = 0.5; const r = R();
    if (tipo === 'algodao') v = 0.5 + 0.2 * Math.sin((x * Math.PI) / 2) * Math.sin((y * Math.PI) / 2) + (r - 0.5) * 0.35;
    if (tipo === 'jeans') v = 0.5 + 0.3 * Math.sin(((x + y) * Math.PI * 2) / 4) + (r - 0.5) * 0.5;
    if (tipo === 'trico') { const a = x % 8, b = (y + (a < 4 ? a : 8 - a) * 1.2) % 8; v = 0.25 + 0.75 * Math.pow(Math.sin((b / 8) * Math.PI), 0.7) * (0.55 + 0.45 * Math.sin(((a % 4) / 4) * Math.PI)); v += (r - 0.5) * 0.12; }
    if (tipo === 'nylon') v = 0.5 + (y % 8 === 0 || x % 8 === 0 ? -0.2 : 0) + (r - 0.5) * 0.08;
    if (tipo === 'la') v = 0.5 + (r - 0.5) * 0.9;
    if (tipo === 'couro') v = 0.5 + (R() - 0.5) * 0.35;
    const i = (y * n + x) * 4, q = Math.max(0, Math.min(255, v * 255)); ic.data.set([v > 0.5 ? 255 : 0, v > 0.5 ? 255 : 0, v > 0.5 ? 255 : 0, Math.abs(v - 0.5) * 150], i); ih.data.set([q, q, q, 255], i);
  }
  gc.putImageData(ic, 0, 0); gh.putImageData(ih, 0, 0); return (tramas[tipo] = { c, h });
}
const mexe = (cor, k) => { const c = new THREE.Color(cor); c.convertLinearToSRGB(); c.multiplyScalar(k); return `rgb(${[c.r, c.g, c.b].map(v => Math.round(Math.min(1, v) * 255))})`; };
export { mexe };
export function folha(tam = 2048) {
  const novo = () => { const c = document.createElement('canvas'); c.width = c.height = tam; return c; }, cor = novo(), rel = novo(), g = cor.getContext('2d'), h = rel.getContext('2d'); g.fillStyle = '#888'; h.fillStyle = '#808080'; g.fillRect(0, 0, tam, tam); h.fillRect(0, 0, tam, tam);
  let x = 4, y = 4, alt = 0;
  const F = {
    cor, rel,
    /* reserva a cinta de um bloco (frente, direita, costas, esquerda) e devolve onde pintar. Medidas em metros */
    peca(l, a, p, pinta, dens = 760) {
      const vol = 2 * (l + p), w = Math.min(tam - 8, Math.round(vol * dens)), k = w / vol, ht = Math.round(a * k);
      if (x + w + 4 > tam) { x = 4; y += alt + 6; alt = 0; }
      if (y + ht > tam) throw Error('folha de textura cheia');
      const cel = { x: x / tam, y: 1 - (y + ht) / tam, w: w / tam, h: ht / tam }, X = x, Y = y; x += w + 6; alt = Math.max(alt, ht);
      for (const c of [g, h]) { c.save(); c.beginPath(); c.rect(X - 2, Y - 2, w + 4, ht + 4); c.clip(); c.setTransform(k, 0, 0, k, X, Y); }
      const q = { g, h, l, a, p, vol, k, frente: 0, dir: l, tras: l + p, esq: 2 * l + p, meio: l / 2, meioTras: l + p + l / 2,
        fundo(c, tr = 'algodao', { fc = 1, esc = 1 } = {}) { g.fillStyle = c; g.fillRect(-0.01, -0.01, vol + 0.02, a + 0.02); q.tecido(tr, -0.01, -0.01, vol + 0.02, a + 0.02, fc, esc); },
        tecido(tr, x0, y0, w0, h0, fc = 1, esc = 1) { const t = trama(tr); for (const [c, i, al] of [[g, t.c, 0.5 * fc], [h, t.h, 1]]) { const m = c.getTransform(); c.save(); c.beginPath(); c.rect(x0, y0, w0, h0); c.clip(); c.setTransform(esc, 0, 0, esc, m.e, m.f); c.globalAlpha = al; c.fillStyle = c.createPattern(i, 'repeat'); c.fillRect(-50, -50, tam * 2, tam * 2); c.restore(); } },
        ret(c, x0, y0, w0, h0, r = 0.004, alto = 0) { g.fillStyle = c; g.beginPath(); g.roundRect(x0, y0, w0, h0, r); g.fill(); if (alto) { h.fillStyle = alto > 0 ? `rgba(255,255,255,${alto})` : `rgba(0,0,0,${-alto})`; h.beginPath(); h.roundRect(x0, y0, w0, h0, r); h.fill(); } },
        linha(c, pts, lw = 0.004, { tra = null, prof = 0 } = {}) { for (const [cc, s] of [[g, c], [h, prof < 0 ? `rgba(0,0,0,${-prof})` : `rgba(255,255,255,${prof})`]]) { if (cc === h && !prof) continue; cc.strokeStyle = s; cc.lineWidth = lw; cc.lineCap = 'round'; cc.lineJoin = 'round'; cc.setLineDash(tra || []); cc.beginPath(); pts.forEach((z, i) => (i ? cc.lineTo(...z) : cc.moveTo(...z))); cc.stroke(); cc.setLineDash([]); } },
        costura(c, pts) { q.linha('rgba(0,0,0,.28)', pts.map(([a1, b1]) => [a1, b1 + 0.0015]), 0.006, { prof: -0.35 }); q.linha(c, pts, 0.0032, { tra: [0.008, 0.006], prof: 0.9 }); },
        sombra(x0, y0, w0, h0, de, ate, vert = true) { const s = vert ? g.createLinearGradient(0, y0, 0, y0 + h0) : g.createLinearGradient(x0, 0, x0 + w0, 0); s.addColorStop(0, `rgba(20,8,20,${de})`); s.addColorStop(1, `rgba(20,8,20,${ate})`); g.fillStyle = s; g.fillRect(x0, y0, w0, h0); },
        ruga(x0, y0, x1, y1, f = 0.25) { for (const [cc, c1, c2, d] of [[g, `rgba(20,8,20,${f * 0.55})`, `rgba(255,255,255,${f * 0.4})`, 0.004], [h, `rgba(0,0,0,${f})`, `rgba(255,255,255,${f})`, 0.005]]) { for (const [s, o] of [[c1, 0], [c2, d]]) { cc.strokeStyle = s; cc.lineWidth = 0.007; cc.lineCap = 'round'; cc.beginPath(); cc.moveTo(x0, y0 + o); cc.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 0.012 + o, x1, y1 + o); cc.stroke(); } } },
      };
      pinta(q); g.restore(); h.restore(); return cel;
    },
    material(o = {}) { const t = new THREE.CanvasTexture(cor), b = new THREE.CanvasTexture(rel); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = b.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, bumpMap: b, bumpScale: 1.4, roughness: 0.82, ...o }); },
  };
  return F;
}

/* fios: riscos finos ao longo da mecha, em cor e relevo */
let fioT; export function fios() {
  if (fioT) return fioT; const n = 512, c = document.createElement('canvas'), h = document.createElement('canvas'); c.width = h.width = n; c.height = h.height = 64; const g = c.getContext('2d'), k = h.getContext('2d'); let s = 7; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#fff'; g.fillRect(0, 0, n, 64); k.fillStyle = '#999'; k.fillRect(0, 0, n, 64);
  for (let i = 0; i < 90; i++) { const x = R() * n, w = 2 + R() * 7, a = R(); for (const o of [-n, 0, n]) { g.fillStyle = `rgba(0,0,0,${0.06 + a * 0.2})`; g.fillRect(x + o, 0, w, 64); k.fillStyle = a > 0.45 ? `rgba(0,0,0,${0.25 + a * 0.5})` : `rgba(255,255,255,${0.3 + a})`; k.fillRect(x + o, 0, w, 64); } }
  const t = new THREE.CanvasTexture(c), b = new THREE.CanvasTexture(h); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = b.wrapS = THREE.RepeatWrapping; t.anisotropy = b.anisotropy = 8; return (fioT = { map: t, bumpMap: b, bumpScale: 2.2 });
}

/* peça que balança: cada ponto anda peso(v) na direção do empurrão. Vale na sombra também */
export function balancavel(malha, peso, lim = 1) {
  const g = malha.geometry, P = g.attributes.position, n = P.count, D = [0, 1, 2].map(() => new Float32Array(n * 3)), v = V();
  for (let i = 0; i < n; i++) { const w = peso(v.fromBufferAttribute(P, i)); for (let k = 0; k < 3; k++) D[k][i * 3 + k] = w; }
  g.morphAttributes.position = D.map(a => new THREE.BufferAttribute(a, 3)); g.morphTargetsRelative = true; malha.updateMorphTargets(); malha.frustumCulled = false;
  return (x, y, z) => { const q = Math.hypot(x, y, z), k = q > lim ? lim / q : 1; malha.morphTargetInfluences[0] = x * k; malha.morphTargetInfluences[1] = y * k; malha.morphTargetInfluences[2] = z * k; };
}
