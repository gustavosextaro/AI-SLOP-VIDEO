/* BLOCOS, o boneco: corpo de blocos arredondados com ombro, cotovelo, quadril e joelho; rosto chapado trocável; cabelo, roupa e
   acessório feitos de peças. Frente do boneco: +z. E é a esquerda DELE (+x). Ângulos em graus. */
import { THREE, V, Lote, caixa, cilindro, bola, GRAU, limita, mix, sorteio, suave, chega } from './base.js';
import { criarRosto, expressao, BOCAS } from './rosto.js';
/* medidas em metros: perna, tronco [l,a,f], braço [grossura, comprimento], cabeça [l,a,f] */
const CORPOS = {
  normal: { perna: 0.62, tronco: [0.6, 0.62, 0.32], braco: [0.2, 0.6], cab: [0.56, 0.5, 0.5] }, crianca: { perna: 0.36, tronco: [0.44, 0.42, 0.27], braco: [0.155, 0.4], cab: [0.54, 0.48, 0.48] },
  forte: { perna: 0.62, tronco: [0.86, 0.74, 0.44], braco: [0.27, 0.68], cab: [0.54, 0.48, 0.48] }, magro: { perna: 0.72, tronco: [0.5, 0.64, 0.27], braco: [0.155, 0.66], cab: [0.52, 0.52, 0.48] },
  baixo: { perna: 0.42, tronco: [0.64, 0.54, 0.38], braco: [0.2, 0.5], cab: [0.58, 0.5, 0.52] }, alto: { perna: 0.84, tronco: [0.58, 0.72, 0.32], braco: [0.19, 0.74], cab: [0.54, 0.52, 0.5] },
  idoso: { perna: 0.52, tronco: [0.56, 0.56, 0.34], braco: [0.18, 0.56], cab: [0.56, 0.5, 0.5], curva: 9 }, largo: { perna: 0.46, tronco: [0.88, 0.7, 0.56], braco: [0.23, 0.58], cab: [0.56, 0.48, 0.5] },
};
const escura = (c, k = 0.72) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString(), clara = (c, k = 0.35) => '#' + new THREE.Color(c).lerp(new THREE.Color('#fff'), k).getHexString();
const feitos = [];
function cacho(i) { if (feitos[i]) return feitos[i]; const P = [...Array(8)].map((_, k) => { const u = k / 7, a = u * (7 + i) + i, r = 0.26 + 0.1 * Math.sin(u * 3.1); return V(Math.cos(a) * r, 0.5 - u, Math.sin(a) * r); }); return (feitos[i] = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 12, 0.15, 5).toNonIndexed()); }
/* CHAPÉU E CABELO: onde cada chapéu começa (altura a partir do topo da cabeça) e quanto ele cobre para cada lado. O cabelo que passaria
   dali para cima é achatado para dentro do chapéu; o que fica abaixo continua como é. Faixa não tampa: só aperta o cabelo na altura dela */
const CHAPEUS = { bone: [-0.02, 0.03], quepe: [0.012, 0.025], cartola: [0.024, 0], palha: [0.036, 0], capacete: [-0.064, 0.05], coroa: [0.004, 0.024], gorro: [-0.046, 0.046], cozinheiro: [0, 0.014], boina: [0, 0.018] };
function debaixo(L, tipo, C) {
  const [w, h, d] = C.cab, c = CHAPEUS[tipo], lado = (v, m) => limita(v, -m, m); if (!c && tipo !== 'faixa') return L;
  return { por(geo, mat, cor, p = [0, 0, 0], r = [0, 0, 0], e = 1) {
    const g = geo.clone(), s = Array.isArray(e) ? V(...e) : V(e, e, e), a = (g.applyMatrix4(new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r, 'YXZ')), s)), g.attributes.position);
    for (let i = 0; i < a.count; i++) {
      const y = a.getY(i), x = a.getX(i), z = a.getZ(i);
      if (c) { if (y > h + c[0] + 0.006) a.setXYZ(i, lado(x, w / 2 + c[1] - 0.012), h + c[0] + 0.006, lado(z, d / 2 + c[1] - 0.012)); }
      else { const k = limita((0.13 - Math.abs(y - h * 0.84)) / 0.06); if (k > 0) { const nx = lado(x, w / 2 + 0.024), nz = lado(z, d / 2 + 0.024); a.setXYZ(i, mix(x, nx, k), y, mix(z, nz, k)); } }
    }
    L.por(g, mat, cor); return this;
  } };
}
function cabelo(L, f, C, R) {
  const sob = f.chapeu?.tipo && f.chapeu.tipo !== 'faixa' ? f.chapeu.tipo : ''; L = debaixo(L, f.chapeu?.tipo, C);
  const { tipo = 'curto', cor = '#3a2416' } = f.cabelo || {}, [w, h, d] = C.cab, fio = (x, y, z, a, b, c, r = [0, 0, 0], k = 1) => L.por(caixa(a, b, c, Math.min(a, b, c) * 0.34), 'tecido', k === 1 ? cor : k < 1 ? escura(cor, k) : clara(cor, k - 1), [x, y, z], r), tom = () => R.entre(0.8, 1);
  if (tipo === 'careca') return;
  const topo = h + 0.02, franja = (n, alt, solta = 0.1) => { for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * w * 1.02; fio(x, h - alt * 0.32 + R() * 0.02, d / 2 + 0.015, (w / n) * 1.12, alt * R.entre(0.8, 1.15), 0.085, [R.entre(0, 0.14), 0, (x / w) * solta + R.entre(-0.1, 0.1)], tom()); } };
  const capacete = (lat = 0.3, nuca = 0.34) => { fio(0, topo, -0.01, w + 0.05, 0.15, d + 0.05); fio(0, h - nuca / 2 + 0.03, -d / 2 - 0.005, w + 0.05, nuca, 0.1, [0, 0, 0], 0.86); for (const l of [-1, 1]) fio(l * (w / 2 + 0.005), h - lat / 2 + 0.03, -d * 0.14, 0.085, lat, d * 0.72, [0, 0, 0], 0.92); };
  if (tipo === 'calvo') { fio(0, h * 0.5, -d / 2 + 0.01, w + 0.05, h * 0.42, 0.1); for (const l of [-1, 1]) for (let i = 0; i < 3; i++) fio(l * (w / 2 + 0.005), h * 0.53 - i * 0.012, -d * 0.36 + i * 0.13, 0.075, h * (0.4 - i * 0.07), 0.15, [0, 0, l * 0.05], tom()); return; }
  /* cacho: tubo torcido, como saca-rolha. Muitos pequenos leem como cabelo crespo; uma bola só lê como capacete */
  const cachos = (n, vol, ate, tam) => { fio(0, h * 0.86, -0.02, w * (0.9 + vol * 0.5), h * (0.5 + vol * 0.8), d * (0.86 + vol * 0.5), [0, 0, 0], 0.62); for (let i = 0; i < n; i++) { const a = i * 2.39996, y = 1 - (i / n) * ate, r = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > 0.3 && y < 0.34) continue; L.por(cacho(i % 4), 'fosco', R() < 0.16 ? clara(cor, 0.025) : escura(cor, R.entre(0.72, 1)), [x * w * (0.53 + vol * 0.42), h * 0.78 + y * h * (0.3 + vol), z * d * (0.55 + vol * 0.4) - 0.015], [R.entre(-0.6, 0.6), Math.atan2(x, z) + R.entre(-0.6, 0.6), R.entre(-0.7, 0.7)], tam * R.entre(0.8, 1.2)); } };
  if (tipo === 'black') { cachos(190, 0.42, 1.25, 0.15); return; }
  if (tipo === 'moicano' && sob) { for (let i = 0; i < 4; i++) fio(0, h * 0.74 - i * 0.1, -d / 2 - 0.02, 0.1, 0.13, 0.1, [0.1, 0, 0], tom()); return; } // a crista fica dentro do chapéu: sobra a da nuca
  if (tipo === 'moicano') { for (let i = 0; i < 7; i++) fio(0, topo + 0.08 - Math.abs(i - 2.4) * 0.018, d / 2 - 0.02 - i * 0.088, 0.1, 0.26, 0.085, [-0.5 + i * 0.16, 0, 0], tom()); return; }
  if (tipo === 'curto') { capacete(); franja(6, 0.15); }
  if (tipo === 'topete') { capacete(0.24, 0.3); for (let i = 0; i < 5; i++) fio(((i + 0.5) / 5 - 0.5) * w * 0.95, topo + 0.09, d / 2 - 0.04, w / 4.6, 0.22, 0.16, [-0.45 - R() * 0.15, 0, (i - 2) * -0.09], tom()); }
  if (tipo === 'espetado') { capacete(0.24, 0.28); for (let i = 0; i < 20; i++) { const x = ((i % 5) / 4 - 0.5) * w, z = (Math.floor(i / 5) / 3 - 0.5) * d; fio(x, topo + 0.09, z, 0.105, R.entre(0.2, 0.3), 0.105, [z * 1.5 + R.entre(-0.2, 0.2), R(), -x * 1.5 + R.entre(-0.2, 0.2)], tom()); } franja(5, 0.16, 0.4); }
  if (tipo === 'tigela') { capacete(0.36, 0.42); for (const l of [-1, 1]) fio(l * (w / 2 + 0.01), h - 0.13, d * 0.24, 0.09, 0.34, d * 0.5); fio(0, h - 0.05, d / 2 + 0.012, w + 0.08, 0.17, 0.09); }
  if (tipo === 'cacheado') cachos(140, 0.14, 1.5, 0.125);
  if (tipo === 'longo' || tipo === 'trancas' || tipo === 'rabo' || tipo === 'coque') { capacete(0.34, 0.4); franja(5, 0.16, 0.6); }
  if (tipo === 'longo') { for (let i = 0; i < 6; i++) fio(((i + 0.5) / 6 - 0.5) * w * 1.1, h * 0.28 - 0.06, -d / 2 - 0.03, w / 5, 0.66 + R() * 0.08, 0.1, [0.06, 0, ((i - 2.5) / 6) * 0.14], tom()); for (const l of [-1, 1]) for (const z of [0, -0.13]) fio(l * (w / 2 + 0.02), h * 0.42, z + 0.04, 0.09, 0.6, 0.13, [0, 0, l * 0.05], tom()); }
  if (tipo === 'rabo' && sob) { fio(0, h * 0.5, -d / 2 - 0.08, 0.13, 0.13, 0.13, [0, 0, 0], 0.7); for (let i = 0; i < 4; i++) fio(0, h * 0.44 - i * 0.12, -d / 2 - 0.15 - Math.sin(i * 0.9) * 0.05, 0.2 - i * 0.026, 0.17, 0.16 - i * 0.02, [0.2, 0, 0], tom()); }
  else if (tipo === 'rabo') { fio(0, h * 0.92, -d / 2 - 0.08, 0.13, 0.13, 0.13, [0, 0, 0], 0.7); for (let i = 0; i < 4; i++) fio(0, h * 0.86 - i * 0.12, -d / 2 - 0.15 - Math.sin(i * 0.9) * 0.05, 0.2 - i * 0.026, 0.17, 0.16 - i * 0.02, [0.2, 0, 0], tom()); }
  if (tipo === 'coque' && sob) { L.por(bola(0.13, 1), 'tecido', escura(cor, 0.9), [0, h * 0.3, -d / 2 - 0.13]); fio(0, h * 0.3, -d / 2 - 0.05, 0.2, 0.2, 0.06, [0, 0, 0], 0.7); } // com chapéu, o coque desce para a nuca
  else if (tipo === 'coque') { L.por(bola(0.15, 1), 'tecido', escura(cor, 0.9), [0, topo + 0.13, -d * 0.16]); fio(0, topo + 0.05, -d * 0.16, 0.24, 0.05, 0.24, [0, 0, 0], 0.7); }
  if (tipo === 'trancas') for (const l of [-1, 1]) for (let i = 0; i < 5; i++) fio(l * (w / 2 + 0.05 + i * 0.008), h * 0.36 - i * 0.105, 0.03, 0.125 - i * 0.008, 0.12, 0.125 - i * 0.008, [0, 0.78, l * 0.08], i % 2 ? 0.86 : 1);
}
function chapeu(L, q, C, pelo = 'curto') {
  const [w, h, d] = C.cab, { tipo, cor = '#c8392f', cor2 = '#f4e3c1' } = q || {}, y = h + 0.06;
  if (!tipo) return;
  if (tipo === 'bone') { L.por(caixa(w + 0.09, 0.2, d + 0.09, 0.08, 3), 'tecido', cor, [0, y + 0.02, -0.01]); L.por(caixa(w * 0.86, 0.045, 0.26, 0.02), 'tecido', escura(cor), [0, y - 0.05, d / 2 + 0.14], [0.12, 0, 0]); L.por(caixa(0.16, 0.12, 0.03, 0.02), 'tecido', cor2, [0, y + 0.03, d / 2 + 0.05]); }
  if (tipo === 'quepe') { L.por(caixa(w + 0.16, 0.12, d + 0.16, 0.05), 'tecido', cor, [0, y + 0.13, 0]); L.por(caixa(w + 0.07, 0.13, d + 0.07, 0.03), 'tecido', escura(cor), [0, y + 0.02, 0]); L.por(caixa(w * 0.8, 0.035, 0.2, 0.015), 'plastico', '#15171c', [0, y - 0.04, d / 2 + 0.11], [0.2, 0, 0]); L.por(caixa(0.12, 0.12, 0.03, 0.02), 'ouro', '#ffffff', [0, y + 0.07, d / 2 + 0.07]); }
  if (tipo === 'cartola') { L.por(cilindro(w * 0.52, w * 0.49, 0.5, 24), 'tecido', cor, [0, y + 0.24, 0]); L.por(cilindro(w * 0.82, w * 0.82, 0.045, 28), 'tecido', cor, [0, y - 0.01, 0]); L.por(cilindro(w * 0.505, w * 0.5, 0.1, 24), 'tecido', cor2, [0, y + 0.07, 0]); }
  if (tipo === 'palha') { L.por(cilindro(w * 0.46, w * 0.54, 0.22, 20), 'tecido', cor, [0, y + 0.1, 0]); L.por(cilindro(w * 0.98, w * 1.02, 0.04, 28), 'tecido', cor, [0, y, 0]); L.por(cilindro(w * 0.55, w * 0.56, 0.065, 20), 'tecido', cor2, [0, y + 0.045, 0]); }
  if (tipo === 'capacete') { L.por(caixa(w + 0.13, 0.28, d + 0.13, 0.13, 4), 'plastico', cor, [0, y + 0.03, 0]); L.por(caixa(w + 0.2, 0.045, d + 0.24, 0.02), 'plastico', cor, [0, y - 0.1, 0.02]); L.por(caixa(0.12, 0.06, d + 0.15, 0.03), 'plastico', clara(cor), [0, y + 0.17, 0]); }
  if (tipo === 'coroa') { L.por(caixa(w + 0.07, 0.11, d + 0.07, 0.02), 'ouro', '#ffffff', [0, y, 0]); for (const [x, z] of [[-1, 1], [0, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [0, -1], [1, -1]]) { const p = [x * (w / 2), y + 0.12, z * (d / 2)]; L.por(caixa(0.12, 0.17, 0.07, 0.02), 'ouro', '#ffffff', p, [0, x && !z ? Math.PI / 2 : 0, 0]); L.por(bola(0.042, 1), 'plastico', cor, [p[0], p[1] + 0.11, p[2]]); } }
  if (tipo === 'gorro') { L.por(caixa(w + 0.08, 0.3, d + 0.08, 0.13, 4), 'tecido', cor, [0, y + 0.06, -0.01]); L.por(caixa(w + 0.12, 0.11, d + 0.12, 0.045), 'tecido', cor2, [0, y - 0.05, 0]); L.por(bola(0.1, 1), 'tecido', cor2, [0, y + 0.27, 0]); }
  if (tipo === 'cozinheiro') { L.por(caixa(w + 0.05, 0.16, d + 0.05, 0.03), 'tecido', '#fbf7ee', [0, y + 0.02, 0]); for (let i = 0; i < 7; i++) L.por(bola(0.19, 1), 'tecido', '#fffdf7', i < 6 ? [Math.cos(i * 1.047) * 0.19, y + 0.22, Math.sin(i * 1.047) * 0.17] : [0, y + 0.3, 0]); }
  if (tipo === 'boina') { L.por(caixa(w + 0.06, 0.17, d + 0.06, 0.04), 'tecido', escura(cor), [0, y + 0.025, 0]); L.por(cilindro(w * 0.54, w * 0.7, 0.13, 24), 'tecido', cor, [0.05, y + 0.1, -0.02], [0, 0, -0.16]); L.por(caixa(0.045, 0.07, 0.045, 0.015), 'tecido', cor, [0.07, y + 0.19, -0.02]); }
  if (tipo === 'faixa') { const g = ['careca', 'calvo', 'moicano'].includes(pelo) ? 0.07 : 0.15; L.por(caixa(w + g, 0.1, d + g, 0.03), 'tecido', cor, [0, h * 0.84, 0]); for (const l of [-1, 1]) L.por(caixa(0.08, 0.27, 0.035, 0.015), 'tecido', cor, [l * 0.06, h * 0.72, -d / 2 - g / 2 - 0.035], [0.3, 0, l * 0.3]); }
}
function estampa(tipo, cor) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.translate(64, 64); g.fillStyle = g.strokeStyle = cor;
  if (tipo === 'bolinha') for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(((i % 3) - 1) * 40, (Math.floor(i / 3) - 1) * 40, 11, 0, 7); g.fill(); }
  if (tipo === 'xadrez') { g.globalAlpha = 0.55; for (let i = -2; i < 3; i++) { g.fillRect(-64, i * 30 - 6, 128, 12); g.fillRect(i * 30 - 6, -64, 12, 128); } }
  if (tipo === 'listra') g.fillRect(-64, -14, 128, 28);
  if (tipo === 'raio') { g.beginPath(); for (const p of [[12, -52], [-30, 8], [-4, 8], [-14, 52], [32, -12], [4, -12]]) g.lineTo(...p); g.fill(); }
  if (tipo === 'estrela') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.6283 - 1.5708, r = i % 2 ? 22 : 50; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); }
  if (tipo === 'coracao') { g.beginPath(); g.moveTo(0, 44); g.bezierCurveTo(-80, -10, -36, -62, 0, -22); g.bezierCurveTo(36, -62, 80, -10, 0, 44); g.fill(); }
  if (tipo === 'numero') { g.font = '900 96px Archivo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('7', 0, 6); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }); m.userData.semSombra = true; return m;
}
export function criarBoneco(mats, f) {
  const C = CORPOS[f.corpo || 'normal'], R = sorteio(f.semente || 5), [tw, ta, td] = C.tronco, [bg, bl] = C.braco, [cw, ch, cd] = C.cab, pl = C.perna, pg = tw * 0.44, rp = f.roupa, tipo = rp.tipo || 'camiseta', cor = rp.cor, cor2 = rp.cor2 || clara(cor, 0.6), calca = f.calca?.cor || '#31466b', ct = f.calca?.tipo || 'longa', sap = f.sapato || '#2b2320', ac = Object.fromEntries((f.acessorios || []).map(a => (typeof a === 'string' ? [a, {}] : [a.tipo, a])));
  const no = (pai, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); pai.add(g); return g; };
  const grupo = new THREE.Group(); grupo.userData.tipo = 'gente'; grupo.visible = false;
  const quadril = no(grupo, 0, pl), tronco = no(quadril), cabeca = no(tronco, 0, ta + 0.012), peca = (pai, fn) => { const L = new Lote(mats); fn(L); return L.fecha(pai, { tipo: 'gente' }); };
  const manga = ['casaco', 'camisa', 'terno', 'sueter', 'tunica'].includes(tipo), saia = ct === 'saia' || tipo === 'vestido' || tipo === 'tunica';
  peca(tronco, L => {
    const veste = tipo === 'macacao' || tipo === 'avental' ? cor2 : cor;
    L.por(caixa(tw, ta, td, 0.065, 3), 'tecido', veste, [0, ta / 2, 0]);
    if (tipo === 'listrada') for (let i = 0; i < 4; i++) L.por(caixa(tw + 0.008, ta * 0.1, td + 0.008, 0.02), 'tecido', cor2, [0, ta * (0.2 + i * 0.2), 0]);
    if (!saia && tipo !== 'macacao') { L.por(caixa(tw + 0.012, 0.075, td + 0.012, 0.02), 'tecido', escura(calca, 0.55), [0, 0.04, 0]); L.por(caixa(0.09, 0.065, 0.02, 0.01), 'metal', '#e8d29a', [0, 0.04, td / 2 + 0.014]); }
    if (['camiseta', 'listrada', 'sueter', 'vestido', 'avental', 'macacao'].includes(tipo)) { L.por(caixa(tw * 0.46, 0.05, td * 0.86, 0.02), 'tecido', escura(veste, 0.8), [0, ta - 0.002, 0]); }
    if (tipo === 'sueter') { for (const y of [0.06, 0.13]) L.por(caixa(tw + 0.02, 0.05, td + 0.02, 0.022), 'tecido', escura(cor, 0.85), [0, y, 0]); L.por(caixa(tw + 0.01, 0.1, td + 0.01, 0.02), 'tecido', cor2, [0, ta * 0.58, 0]); }
    if (tipo === 'camisa' || tipo === 'casaco') { for (const l of [-1, 1]) L.por(caixa(0.16, 0.055, 0.1, 0.018), 'tecido', clara(cor, 0.25), [l * 0.09, ta - 0.015, td / 2 - 0.01], [0.5, 0, l * -0.5]); for (let i = 0; i < 4; i++) L.por(cilindro(0.018, 0.018, 0.02, 10), 'plastico', cor2, [0, ta * (0.24 + i * 0.18), td / 2 + 0.008], [Math.PI / 2, 0, 0]); L.por(caixa(0.022, ta * 0.9, 0.012, 0.004), 'tecido', escura(cor, 0.8), [0.03, ta * 0.48, td / 2 + 0.002]); }
    if (tipo === 'casaco') for (const l of [-1, 1]) { L.por(caixa(tw * 0.3, 0.15, 0.03, 0.02), 'tecido', escura(cor, 0.85), [l * tw * 0.27, ta * 0.24, td / 2 + 0.012]); L.por(caixa(tw * 0.5 + 0.02, 0.18, td + 0.05, 0.05), 'tecido', cor, [l * tw * 0.25, -0.05, 0], [0, 0, l * 0.03]); }
    if (tipo === 'terno' || tipo === 'colete') { L.por(caixa(tw * 0.34, ta * 0.72, 0.012, 0.005), 'tecido', cor2, [0, ta * 0.64, td / 2 + 0.002]); for (const l of [-1, 1]) { L.por(caixa(0.1, ta * 0.56, 0.026, 0.01), 'tecido', clara(cor, 0.12), [l * tw * 0.2, ta * 0.7, td / 2 + 0.01], [0, 0, l * -0.2]); } for (const y of [0.18, 0.32]) L.por(cilindro(0.02, 0.02, 0.02, 10), 'ouro', '#ffffff', [0, ta * y, td / 2 + 0.01], [Math.PI / 2, 0, 0]); }
    if (tipo === 'avental') { L.por(caixa(tw * 0.74, ta * 0.84, 0.035, 0.03), 'tecido', cor, [0, ta * 0.4, td / 2 + 0.016]); L.por(caixa(tw * 0.8, 0.3, 0.035, 0.03), 'tecido', cor, [0, -0.13, td / 2 + 0.022], [-0.08, 0, 0]); L.por(caixa(tw * 0.42, 0.15, 0.02, 0.02), 'tecido', escura(cor, 0.84), [0, ta * 0.3, td / 2 + 0.036]); for (const l of [-1, 1]) L.por(caixa(0.055, ta * 0.36, 0.02, 0.01), 'tecido', cor, [l * tw * 0.22, ta * 0.87, td / 2 + 0.01], [0, 0, l * 0.16]); L.por(caixa(tw + 0.02, 0.05, td + 0.02, 0.02), 'tecido', cor, [0, ta * 0.3, 0]); }
    if (tipo === 'macacao') { L.por(caixa(tw + 0.02, ta * 0.44, td + 0.02, 0.05), 'tecido', cor, [0, ta * 0.2, 0]); L.por(caixa(tw * 0.66, ta * 0.44, 0.04, 0.03), 'tecido', cor, [0, ta * 0.56, td / 2 + 0.012]); L.por(caixa(tw * 0.34, 0.12, 0.02, 0.015), 'tecido', escura(cor, 0.86), [0, ta * 0.6, td / 2 + 0.036]); for (const l of [-1, 1]) { L.por(caixa(0.075, ta * 0.44, 0.025, 0.01), 'tecido', cor, [l * tw * 0.27, ta * 0.82, td / 2 + 0.006]); L.por(caixa(0.075, 0.025, td, 0.01), 'tecido', cor, [l * tw * 0.27, ta + 0.005, 0]); L.por(cilindro(0.028, 0.028, 0.02, 12), 'ouro', '#ffffff', [l * tw * 0.27, ta * 0.72, td / 2 + 0.035], [Math.PI / 2, 0, 0]); } }
    if (ac.cinto) L.por(caixa(tw + 0.03, 0.09, td + 0.03, 0.02), 'tecido', ac.cinto.cor || '#5a3620', [0, 0.08, 0]);
    if (ac.suspensorio) for (const l of [-1, 1]) { L.por(caixa(0.06, ta, 0.014, 0.006), 'tecido', ac.suspensorio.cor || '#a8322c', [l * tw * 0.25, ta / 2, td / 2 + 0.008]); L.por(caixa(0.06, 0.014, td, 0.006), 'tecido', ac.suspensorio.cor || '#a8322c', [l * tw * 0.25, ta + 0.005, 0]); }
    if (ac.gravata) { const k = ac.gravata.cor || '#c22f36'; L.por(caixa(0.085, 0.07, 0.04, 0.02), 'tecido', k, [0, ta - 0.06, td / 2 + 0.025]); L.por(caixa(0.095, 0.32, 0.024, 0.02), 'tecido', k, [0, ta - 0.25, td / 2 + 0.02]); }
    if (ac.laco) for (const l of [-1, 1]) L.por(caixa(0.13, 0.1, 0.05, 0.025), 'tecido', ac.laco.cor || '#e2475a', [l * 0.075, ta - 0.05, td / 2 + 0.03], [0, 0, l * 0.3]);
    if (ac.medalha) { L.por(cilindro(0.065, 0.065, 0.025, 20), 'ouro', '#ffffff', [0, ta * 0.55, td / 2 + 0.03], [Math.PI / 2, 0, 0]); for (const l of [-1, 1]) L.por(caixa(0.03, ta * 0.42, 0.012, 0.004), 'tecido', ac.medalha.cor || '#2f6fd6', [l * 0.07, ta * 0.78, td / 2 + 0.012], [0, 0, l * -0.32]); }
    if (ac.cachecol) { const k = ac.cachecol.cor || '#d8453a'; L.por(caixa(tw * 0.78, 0.14, td + 0.1, 0.06, 3), 'tecido', k, [0, ta - 0.01, 0]); L.por(caixa(0.15, 0.4, 0.05, 0.022), 'tecido', escura(k, 0.9), [tw * 0.2, ta - 0.23, td / 2 + 0.05], [0.05, 0, 0.1]); for (let i = 0; i < 3; i++) L.por(caixa(0.036, 0.07, 0.03, 0.01), 'tecido', clara(k), [tw * 0.2 + 0.02 + (i - 1) * 0.048, ta - 0.46, td / 2 + 0.06]); }
    if (ac.mochila) { const k = ac.mochila.cor || '#3f8f5a'; L.por(caixa(tw * 0.8, ta * 0.84, 0.22, 0.07, 3), 'tecido', k, [0, ta * 0.5, -td / 2 - 0.11]); L.por(caixa(tw * 0.54, ta * 0.34, 0.08, 0.03), 'tecido', escura(k, 0.82), [0, ta * 0.3, -td / 2 - 0.24]); for (const l of [-1, 1]) { L.por(caixa(0.075, ta * 0.8, 0.022, 0.01), 'tecido', escura(k, 0.72), [l * tw * 0.3, ta * 0.6, td / 2 + 0.008]); L.por(caixa(0.075, 0.022, td, 0.01), 'tecido', escura(k, 0.72), [l * tw * 0.3, ta + 0.004, 0]); } }
    if (ac.bolsa) { const k = ac.bolsa.cor || '#9a5a2f'; L.por(caixa(0.13, 0.26, 0.3, 0.04), 'tecido', k, [tw / 2 + bg + 0.07, 0.02, 0]); L.por(caixa(0.04, tw * 1.35, 0.02, 0.008), 'tecido', escura(k), [0, ta * 0.52, td / 2 + 0.014], [0, 0, 0.82]); }
    if (ac.capa) { const k = ac.capa.cor || '#a22a38'; for (let i = 0; i < 6; i++) L.por(caixa(tw * 0.24, ta + pl * 0.62, 0.035, 0.015), 'tecido', i % 2 ? k : escura(k, 0.86), [((i + 0.5) / 6 - 0.5) * tw * 1.28, ta * 0.5 - pl * 0.3, -td / 2 - 0.05 - (i % 2) * 0.022], [0.07, 0, ((i - 2.5) / 6) * 0.17]); L.por(caixa(tw * 1.02, 0.085, td + 0.1, 0.035), 'tecido', escura(k, 0.78), [0, ta - 0.02, -0.01]); L.por(bola(0.04, 1), 'ouro', '#ffffff', [0, ta - 0.03, td / 2 + 0.06]); }
  });
  if (rp.estampa) { const m = new THREE.Mesh(new THREE.PlaneGeometry(tw * 0.56, tw * 0.56), estampa(rp.estampa, cor2)); m.position.set(0, ta * 0.55, td / 2 + 0.006); m.receiveShadow = true; tronco.add(m); }
  /* saia, vestido e túnica: panos presos na cintura, em volta do quadril. Cada um acompanha a perna que está atrás dele, então joelho e canela não furam o tecido */
  const compSaia = tipo === 'tunica' ? pl * 0.72 : pl * 0.5, panos = [], cintura = saia && no(quadril), forro = saia && no(cintura);
  if (saia) {
    const k = ct === 'saia' ? calca : cor, pano = (x, z, larg, ry, lado, i) => { const g = no(cintura); peca(g, L => L.por(caixa(larg, compSaia, 0.045, 0.02), 'tecido', i % 2 ? k : escura(k, 0.9), [x + Math.sin(ry) * compSaia * 0.05, 0.04 - compSaia / 2, z + Math.cos(ry) * compSaia * 0.05], [-0.1, ry, 0])); panos.push({ g, x, lado }); }, hx = tw / 2 + 0.02, hz = td / 2 + 0.02;
    for (let i = 0; i < 4; i++) for (const l of [1, -1]) pano((i - 1.5) * (tw / 4 + 0.012), l * hz, tw / 4 + 0.03, l > 0 ? 0 : Math.PI, l, i);
    for (const l of [1, -1]) for (let i = -1; i < 2; i++) pano(l * hx, i * (td / 3 + 0.012), td / 3 + 0.03, (l * Math.PI) / 2, i, i + 1);
    peca(forro, L => L.por(caixa(tw * 0.97, 1, td * 0.97, 0.05), 'tecido', escura(k, 0.7), [0, -0.5, 0])); forro.position.y = 0.05;
  }
  const vesteSaia = q => {
    // tronco gira e pernas ficam: a cintura vai no meio do caminho e abre o bastante para a barriga não furar o pano
    const meio = (q.tronco?.[1] || 0) * GRAU / 2, co = Math.cos(meio), si = Math.abs(Math.sin(meio)); cintura.rotation.y = meio; cintura.scale.set(co + (td / tw) * si, 1, co + (tw / td) * si);
    const perna = n => { const [fr = 0, ab = 2, jo = 0] = q['p' + n] || [], r = Math.max(0, compSaia - pl / 2), f = fr * GRAU, c = (fr - jo) * GRAU, z = (pl / 2) * Math.sin(f) + r * Math.sin(c), y = (pl / 2) * Math.cos(f) + r * Math.cos(c); return { frente: Math.max(0, f), tras: Math.min(1.5, Math.max(0, -f, y > 0.02 ? Math.atan2(-z, y) : 0)), ab: Math.max(0, ab - 5) * GRAU, sobe: limita((fr - 45) / 35) }; }, E = perna('E'), D = perna('D'), frente = Math.max(E.frente, D.frente), tras = Math.max(E.tras, D.tras); // pano é um só: as duas metades da frente sobem juntas, sem degrau no meio
    for (const { g, x, lado } of panos) { const o = x > 0 ? E : D; g.rotation.set(lado > 0 ? -frente : lado < 0 ? tras : (o.tras - o.frente) / 2, 0, Math.sign(x) * o.ab * (Math.abs(x) > tw * 0.3 ? 1 : 0.5)); g.scale.y = mix(1, lado > 0 ? Math.min(1, (pl * 0.5 + 0.06) / compSaia) : lado ? 0.42 : 0.55, o.sobe); }
    forro.scale.y = compSaia * mix(0.6, 0.15, Math.max(E.sobe, D.sobe));
  };
  // cabeça
  peca(cabeca, L => {
    L.por(caixa(cw, ch, cd, 0.11, 5), 'pele', f.pele, [0, ch / 2, 0]); for (const l of [-1, 1]) L.por(caixa(0.06, 0.12, 0.1, 0.028), 'pele', escura(f.pele, 0.94), [l * (cw / 2 + 0.012), ch * 0.46, 0]);
    cabelo(L, f, C, R); chapeu(L, f.chapeu, C, f.cabelo?.tipo);
    const pelo = f.cabelo?.cor || '#3a2416', fio = (...a) => L.por(caixa(a[3], a[4], a[5], 0.03), 'tecido', escura(pelo, R.entre(0.82, 1)), a.slice(0, 3), a[6] || [0, 0, 0]);
    if (f.barba === 'cheia' || f.barba === 'longa') { const lo = f.barba === 'longa' ? 0.24 : 0; for (let i = 0; i < 6; i++) { const x = ((i + 0.5) / 6 - 0.5) * cw; fio(x, 0.03 - lo / 2 + Math.abs(x) * 0.16, cd / 2 + 0.02, cw / 5.4, 0.15 + lo * (1 - Math.abs(x) * 1.6), 0.09, [0.05, 0, x * 0.3]); } for (const l of [-1, 1]) fio(l * (cw / 2 - 0.005), 0.13, cd * 0.3, 0.07, 0.27, 0.22); }
    if (f.barba === 'cavanhaque') fio(0, -0.005, cd / 2 + 0.015, 0.14, 0.14, 0.08);
    if (ac.brinco) for (const l of [-1, 1]) L.por(bola(0.036, 1), 'ouro', '#ffffff', [l * (cw / 2 + 0.03), ch * 0.3, 0.01]);
  });
  const rosto = criarRosto(f), face = new THREE.Mesh(new THREE.PlaneGeometry(cw * 0.94, cw * 0.94), rosto.mat); face.position.set(0, ch * 0.49, cd / 2 + 0.003); face.receiveShadow = true; cabeca.add(face);
  // braços e pernas
  const B = {}, Pn = {}, L1 = bl * 0.5, L2 = bl * 0.5, p1 = pl * 0.5, p2 = pl * 0.5;
  for (const [n, l] of [['E', 1], ['D', -1]]) {
    const om = no(tronco, l * (tw / 2 + bg / 2 + 0.006), ta - bg * 0.42), cot = no(om, 0, -L1 + bg * 0.1), mao = no(cot, 0, -L2), nu = f.pele, pano = tipo === 'macacao' || tipo === 'avental' ? cor2 : tipo === 'colete' ? cor2 : cor;
    om.rotation.order = 'XZY';
    peca(om, L => { L.por(caixa(bg, L1 + bg * 0.5, bg * 1.05, 0.055, 3), manga || tipo === 'colete' || tipo === 'terno' ? 'tecido' : 'pele', manga || tipo === 'colete' ? pano : nu, [0, -L1 / 2 + bg * 0.14, 0]); if (!manga && tipo !== 'colete') { const m = mangaCurta(bg, L1); L.por(caixa(bg + 0.022, m.topo - m.pe, bg * 1.05 + 0.022, 0.055, 3), 'tecido', pano, [0, (m.topo + m.pe) / 2, 0]); if (tipo === 'listrada') L.por(caixa(bg + 0.03, 0.05, bg * 1.05 + 0.03, 0.02), 'tecido', cor2, [0, -L1 * 0.4, 0]); } });
    peca(cot, L => { L.por(caixa(bg * 0.96, L2, bg, 0.05, 3), manga ? 'tecido' : 'pele', manga ? pano : nu, [0, -L2 / 2 + bg * 0.14, 0]); if (manga) L.por(caixa(bg + 0.022, 0.06, bg + 0.03, 0.02), 'tecido', escura(pano, 0.82), [0, -L2 + bg * 0.34, 0]); });
    peca(mao, L => { const k = ac.luvas ? ac.luvas.cor || '#f3efe4' : nu; L.por(caixa(bg * 0.96, bg * 0.9, bg * 1.06, 0.06, 3), ac.luvas ? 'tecido' : 'pele', k, [0, 0, 0]); L.por(caixa(bg * 0.34, bg * 0.5, bg * 0.36, 0.03), ac.luvas ? 'tecido' : 'pele', k, [-l * bg * 0.3, 0.005, bg * 0.56], [0.35, 0, 0]); });
    B[n] = { om, cot, mao, l };
    const qd = no(quadril, l * (tw / 2 - pg / 2 - 0.004), 0), jo = no(qd, 0, -p1), curta = ct === 'curta' || saia;
    qd.rotation.order = 'XZY';
    peca(qd, L => L.por(caixa(pg, p1 + 0.05, td * 0.92, 0.05, 3), saia ? 'pele' : 'tecido', saia ? nu : tipo === 'macacao' ? cor : calca, [0, -p1 / 2, 0]));
    peca(jo, L => { const k = tipo === 'macacao' ? cor : calca; L.por(caixa(pg * 0.97, p2, td * 0.9, 0.05, 3), curta ? 'pele' : 'tecido', curta ? nu : k, [0, -p2 / 2 + 0.03, 0]); L.por(caixa(pg * 1.03, 0.14, td * 1.36, 0.045, 3), 'plastico', sap, [0, -p2 + 0.07, td * 0.17]); L.por(caixa(pg * 1.06, 0.045, td * 1.42, 0.015), 'plastico', clara(sap, 0.75), [0, -p2 + 0.0225, td * 0.17]); if (curta) L.por(caixa(pg * 1.0, 0.08, td * 0.94, 0.03), 'tecido', '#f4efe2', [0, -p2 + 0.17, 0]); });
    Pn[n] = { qd, jo, l };
  }
  const alturaTotal = pl + ta + ch, b = {
    ficha: f, nome: f.nome, grupo, quadril, tronco, cabeca, face, B, P: Pn, C, rosto, altura: alturaTotal, L1, L2, emo: null,
    /* [inclina, gira, tomba] no tronco e na cabeça; braço [frente, abre, gira, cotovelo]; perna [frente, abre, joelho]; voo: pés fora do chão */
    pose(q) {
      const T = q.tronco || [0, 0, 0], H = q.cabeca || [0, 0, 0];
      tronco.rotation.set((T[0] + (C.curva || 0)) * GRAU, T[1] * GRAU, T[2] * GRAU, 'YXZ'); cabeca.rotation.set((H[0] - (C.curva || 0)) * GRAU, H[1] * GRAU, H[2] * GRAU, 'YXZ');
      for (const n of ['E', 'D']) { const [fr = 0, ab = 6, gi = 0, co = 6] = q['b' + n] || [], { om, cot, mao, l } = B[n]; om.rotation.set(-fr * GRAU, -l * gi * GRAU, l * ab * GRAU, 'XZY'); cot.rotation.set(-co * GRAU, 0, 0); mao.rotation.set(0, 0, 0); }
      if (saia) vesteSaia(q);
      let baixo = 0;
      for (const n of ['E', 'D']) { const [fr = 0, ab = 2, jo = 0] = q['p' + n] || [], { qd, jo: J, l } = Pn[n]; qd.rotation.set(-fr * GRAU, 0, l * ab * GRAU, 'XZY'); J.rotation.set(jo * GRAU, 0, 0); baixo = Math.max(baixo, (p1 * Math.cos(fr * GRAU) + p2 * Math.cos((fr - jo) * GRAU) + Math.max(0, Math.sin((fr - jo) * GRAU)) * 0.1) * Math.cos(ab * GRAU)); }
      quadril.position.set(0, (q.senta !== undefined ? q.senta : baixo) + (q.voo || 0), 0); quadril.rotation.set((q.deita || 0) * GRAU, 0, (q.tomba || 0) * GRAU);
      if (q.deita || q.tomba) quadril.position.y = Math.max(td / 2, mix(quadril.position.y, td / 2 + 0.02, Math.abs(Math.sin(((q.deita || 0) + (q.tomba || 0)) * GRAU))));
    },
    /* leva a mão até um ponto do mundo. Longe demais: o braço estica na direção */
    maoEm(n, alvo) {
      const { om, cot } = B[n]; tronco.updateWorldMatrix(true, false);
      const p = tronco.worldToLocal(alvo.clone()).sub(om.position), a = L1 - bg * 0.1, d = limita(p.length(), 0.08, a + L2 - 0.004), ang = Math.acos(limita((a * a + L2 * L2 - d * d) / (2 * a * L2), -1, 1)), dobra = Math.PI - ang;
      const local = V(0, -a - L2 * Math.cos(dobra), L2 * Math.sin(dobra)).normalize(); om.quaternion.setFromUnitVectors(local, p.normalize()); cot.rotation.set(-dobra, 0, 0);
    },
    /* vira a cabeça e os olhos para um ponto; o que o pescoço não alcança, o olho completa */
    olhaPara(alvo, forca = 1) {
      tronco.updateWorldMatrix(true, false); const p = tronco.worldToLocal(alvo.clone()).sub(cabeca.position).sub(V(0, ch / 2, 0)), y = Math.atan2(p.x, p.z) / GRAU, x = -Math.atan2(p.y, Math.hypot(p.x, p.z)) / GRAU, yy = limita(y, -62, 62) * forca * 0.82, xx = limita(x, -34, 34) * forca * 0.8;
      cabeca.rotation.y = yy * GRAU; cabeca.rotation.x = xx * GRAU; return [limita((y * forca - yy) / 14, -1, 1), limita((x * forca - xx) / 14, -1, 1)];
    },
    cara(e, o = {}) { b.emo = Array.isArray(e) ? (e[2] > 0.5 ? e[1] : e[0]) : e; b.boca = rosto.desenha(expressao(e), { ...o, boca: o.boca ? BOCAS[o.boca] || null : null }); },
    ponto: n => ({ cabeca: () => cabeca.localToWorld(V(0, ch / 2, 0)), rosto: () => cabeca.localToWorld(V(0, ch / 2, cd / 2)), topo: () => cabeca.localToWorld(V(0, ch + 0.1, 0)), peito: () => tronco.localToWorld(V(0, ta * 0.62, td / 2)), tronco: () => tronco.localToWorld(V(0, ta * 0.5, 0)), pes: () => grupo.localToWorld(V(0, 0, 0)), maoE: () => B.E.mao.localToWorld(V()), maoD: () => B.D.mao.localToWorld(V()) })[n](),
  };
  b.partes = [['tronco', tronco, [0, ta / 2, 0], td / 2], ['cabeca', cabeca, [0, ch / 2, 0], ch / 2], ['bE', B.E.om, [0, -bl / 2, 0], bg / 2], ['bD', B.D.om, [0, -bl / 2, 0], bg / 2], ['pE', Pn.E.qd, [0, -pl / 2, 0], td / 2], ['pD', Pn.D.qd, [0, -pl / 2, 0], td / 2]];
  b.casa = b.partes.map(p => p[1].position.clone());
  return b;
}

/* a manga curta passa um dedo acima do topo do braço (bg * 0.39), senão a pele do ombro fura o pano */
export const mangaCurta = (bg, L1) => ({ topo: bg * 0.39 + 0.011, pe: bg * 0.14 - L1 * 0.73 });

/* quantos raios, vindos de fora na altura do chapéu, batem em cabelo antes de bater nele. Zero: nada fura */
export function furos(mats, f) {
  const C = CORPOS[f.corpo || 'normal'], [w, h, d] = C.cab, c = CHAPEUS[f.chapeu?.tipo]; if (!c && f.chapeu?.tipo !== 'faixa') return 0;
  const faz = fn => { const g = new THREE.Group(), L = new Lote(mats); fn(L); L.fecha(g, { tipo: 'gente' }); g.updateMatrixWorld(true); g.traverse(m => { if (m.isMesh) m.material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); }); return g; };
  const ch = faz(L => chapeu(L, f.chapeu, C, f.cabelo?.tipo)), cb = faz(L => cabelo(L, f, C, sorteio(f.semente || 5))), raio = new THREE.Raycaster(), y0 = c ? h + c[0] : h * 0.84 - 0.03, y1 = c ? y0 + 0.5 : h * 0.84 + 0.03; let n = 0;
  for (let k = 0; k < 9; k++) for (let i = 0; i < 36; i++) { const y = mix(y0 + 0.014, y1, k / 8), a = (i / 36) * 6.283; raio.set(V(Math.sin(a) * 2, y, Math.cos(a) * 2), V(-Math.sin(a), 0, -Math.cos(a))); const q = o => raio.intersectObject(o, true)[0]?.distance ?? 9, x = q(cb); if (x < q(ch) - 0.002) n++; }
  return n;
}
