/* Peças para mundos em 3D: juntar geometrias, materiais com relevo, céu e hora do dia, bonecos que atuam e multidão.
   São ferramentas, não um visual: forma, proporção, cor e material vêm de quem chama. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { glsl, ruido, fbm, relevo, porPixel } from './ruido.js';

const G = Math.PI / 180,
  V3 = (a = [0, 0, 0]) => new THREE.Vector3(...a),
  tres = e => (Array.isArray(e) ? e : [e, e, e]),
  mix = (a, b, u) => a + (b - a) * u,
  fr = x => x - Math.floor(x),
  passo = (a, b, x) => ((x = Math.max(0, Math.min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x)),
  sorte = (x, y, s = 0) => fr(Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453);
/* células com emenda perfeita: [distância à mais próxima, à segunda, número da célula] */
function celulas(x, y, rep) {
  const X = Math.floor(x), Y = Math.floor(y);
  let a = 9, b = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = (((X + i) % rep) + rep) % rep, cy = (((Y + j) % rep) + rep) % rep,
      d = Math.hypot(X + i + 0.15 + 0.7 * sorte(cx, cy) - x, Y + j + 0.15 + 0.7 * sorte(cx, cy, 5) - y);
    if (d < a) (b = a), (a = d), (id = sorte(cx, cy, 9));
    else if (d < b) b = d;
  }
  return [a, b, id];
}
/* cada material: (u, v) de 0 a 1 → [altura 0..1, variação de cor -1..1, aspereza 0..1]. Tudo emenda nas bordas */
const n = (u, v, r, o = 4) => fbm(u * r, v * r, 0, o, r);
const MATERIAIS = {
  pedra: (u, v) => { const [a, b, id] = celulas(u * 5 + n(u, v, 6) * 0.5, v * 5 + n(v, u, 6) * 0.5, 5), r = passo(0, 0.13, b - a); return [r * (0.75 + id * 0.2) + n(u, v, 16) * 0.22, (id - 0.5) * 0.35 + n(u, v, 12) * 0.5 - (1 - r) * 0.9, 0.95]; },
  rocha: (u, v) => { const h = 1 - Math.abs(n(u, v, 4, 6)) * 1.7; return [h, (h - 0.7) * 0.8 + n(u, v, 24) * 0.3, 0.95]; },
  reboco: (u, v) => { const h = 0.5 + n(u, v, 10, 6) * 0.5; return [h, n(u, v, 3) * 0.35 + (h - 0.5) * 0.3, 0.95]; },
  madeira: (u, v) => { const t = Math.floor(v * 5), f = fr(v * 5), s = sorte(t, 3), g = ruido(u * 4 + s * 50, v * 90, 0, 1e4) * 0.5 + 0.5, borda = passo(0, 0.05, f) * passo(1, 0.95, f); return [borda * (0.6 + g * 0.3), (s - 0.5) * 0.5 + (g - 0.5) * 0.6 - (1 - borda) * 0.9, 0.75]; },
  telha: (u, v) => { const l = Math.floor(v * 8), x = fr(u * 8 + (l % 2) * 0.5), y = fr(v * 8), s = sorte(Math.floor(u * 8 + (l % 2) * 0.5) % 8, l), c = Math.hypot(x - 0.5, Math.max(0, 0.45 - y)) * 2; return [passo(1.05, 0.8, c) * (0.5 + (1 - y) * 0.5), (s - 0.5) * 0.7 - passo(0.8, 1.05, c) * 0.9, 0.85]; },
  tijolo: (u, v) => { const l = Math.floor(v * 12), x = fr(u * 6 + (l % 2) * 0.5), y = fr(v * 12), s = sorte(Math.floor(u * 6 + (l % 2) * 0.5) % 6, l), b = passo(0, 0.05, x) * passo(1, 0.95, x) * passo(0, 0.1, y) * passo(1, 0.9, y); return [b * 0.8 + n(u, v, 24) * 0.2, (s - 0.5) * 0.6 + n(u, v, 20) * 0.3 + (1 - b) * 0.8, 0.95]; },
  calcada: (u, v) => { const l = Math.floor(v * 10), x = fr(u * 8 + (l % 2) * 0.5) - 0.5, y = fr(v * 10) - 0.5, s = sorte(Math.floor(u * 8 + (l % 2) * 0.5) % 8, l), d = Math.max(Math.abs(x), Math.abs(y)) * 0.6 + Math.hypot(x, y) * 0.4, h = passo(0.5, 0.36, d); return [h * (0.7 + s * 0.3) + n(u, v, 24) * 0.1, (s - 0.5) * 0.5 - (1 - h) * 0.9, 0.85]; },
  tecido: (u, v) => { const a = Math.sin(u * 2 * Math.PI * 48), b = Math.sin(v * 2 * Math.PI * 48), h = 0.5 + 0.5 * (Math.sin((Math.floor(u * 48) + Math.floor(v * 48)) * Math.PI) > 0 ? a : b) * 0.6 + a * b * 0.2; return [h, (h - 0.5) * 0.35 + n(u, v, 6) * 0.25, 1]; },
  areia: (u, v) => { const o = Math.sin((v * 9 + n(u, v, 3) * 1.2) * 2 * Math.PI) * 0.5 + 0.5; return [o * 0.5 + n(u, v, 40) * 0.25, (o - 0.5) * 0.2 + n(u, v, 60, 2) * 0.35, 1]; },
  grama: (u, v) => { const h = 0.5 + ruido(u * 110, v * 110, 0, 110) * 0.45 + ruido(u * 47, v * 47, 3, 47) * 0.3; return [h * 0.7, (h - 0.5) * 1.2 + n(u, v, 5) * 0.7, 1]; },
  terra: (u, v) => { const [a, , id] = celulas(u * 22, v * 22, 22), p = id > 0.7 ? passo(0.4, 0.15, a) : 0; return [0.4 + n(u, v, 12, 6) * 0.4 + p * 0.4, n(u, v, 6) * 0.6 + p * 0.4, 1]; },
  metal: (u, v) => { const h = ruido(u * 2, v * 260, 0, 1e4); return [0.5 + h * 0.12, h * 0.12 + n(u, v, 4) * 0.15, 0.34 + h * 0.12]; },
  massinha: (u, v) => { const l = n(u, v, 4, 3), d = Math.sin((Math.hypot(fr(u * 3) - 0.5, (fr(v * 3) - 0.5) * 1.4) * 34 + ruido(u * 9, v * 9, 0, 9) * 2)) * passo(0.42, 0.1, Math.hypot(fr(u * 3) - 0.5, fr(v * 3) - 0.5)) * (sorte(Math.floor(u * 3), Math.floor(v * 3)) > 0.45 ? 1 : 0); return [0.5 + l * 0.9 + d * 0.05, l * 0.25, 0.62]; },
  papel: (u, v) => { const h = n(u, v, 50, 3) * 0.5 + ruido(u * 14, v * 120, 1, 1e4) * 0.12; return [0.5 + h, h * 0.4, 1]; },
  gelo: (u, v) => { const [a, b] = celulas(u * 4 + n(u, v, 4), v * 4 + n(v, u, 4), 4), r = passo(0.04, 0, b - a); return [0.5 + n(u, v, 6) * 0.3 - r * 0.3, r * 0.9 + n(u, v, 5) * 0.3, 0.12 + r * 0.5]; },
};
const prontos = new Map();

export function mundo(palco, T) {
  const { cena, camera } = T,
    K = {};
  /* caixa com quina arredondada: quina viva tem cara de computação antiga */
  K.caixa = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  /* peças: [geometria, cor, [x,y,z], [giro em graus], escala]. Devolve UMA geometria com a cor em cada ponto: use com
     T.material(...) ou qualquer material com vertexColors: true. uv = quantas unidades cobre uma repetição da textura */
  K.fundir = (pecas, { uv = 0 } = {}) => {
    const L = pecas.filter(Boolean).map(([geo, cor, pos, giro, esc]) => {
      const g = geo.index ? geo.toNonIndexed() : geo.clone(),
        m = new THREE.Matrix4().compose(V3(pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(giro || [0, 0, 0]).map(x => x * G))), V3(tres(esc === undefined ? 1 : esc)));
      g.applyMatrix4(m);
      for (const k of Object.keys(g.attributes)) if (!/^(position|normal|uv|color)$/.test(k)) g.deleteAttribute(k);
      const q = g.attributes.position.count;
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q * 2), 2));
      if (!g.attributes.color || cor) {
        const c = new THREE.Color(cor || '#fff'), a = new Float32Array(q * 3);
        for (let i = 0; i < q; i++) c.toArray(a, i * 3);
        g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      }
      return g;
    });
    const g = mergeGeometries(L);
    if (!g) throw Error('fundir: não consegui juntar as peças');
    return uv ? K.uvMundo(g, uv) : g;
  };
  /* textura na escala real em qualquer face: projeta pela direção de cada face */
  K.uvMundo = (geo, tam = 1) => {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, q = g.attributes.normal, u = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i += 3) {
      let x = 0, y = 0, z = 0;
      for (let k = 0; k < 3; k++) (x += q.getX(i + k)), (y += q.getY(i + k)), (z += q.getZ(i + k));
      [x, y, z] = [Math.abs(x), Math.abs(y), Math.abs(z)];
      for (let k = i; k < i + 3; k++) {
        const [X, Y, Z] = [p.getX(k), p.getY(k), p.getZ(k)], a = y > x && y > z ? [X, Z] : x > z ? [Z, Y] : [X, Y];
        u[k * 2] = a[0] / tam;
        u[k * 2 + 1] = a[1] / tam;
      }
    }
    g.setAttribute('uv', new THREE.BufferAttribute(u, 2));
    return g;
  };
  /* material com relevo feito por código. tipos: ver T.materiais */
  K.materiais = Object.keys(MATERIAIS);
  K.material = (tipo, { cor = '#fff', contraste = 0.5, relevo: forca = 1, repete = 1, rugoso, metal = tipo === 'metal' ? 1 : 0, tam = 512, ...o } = {}) => {
    const f = MATERIAIS[tipo];
    if (!f) throw Error(`material "${tipo}" não existe. Tipos: ${K.materiais.join(', ')}`);
    const k = `${tipo}|${contraste}|${tam}`;
    if (!prontos.has(k)) {
      const A = new Float32Array(tam * tam), C = new Float32Array(tam * tam), R = new Float32Array(tam * tam);
      for (let y = 0, i = 0; y < tam; y++) for (let x = 0; x < tam; x++, i++) [A[i], C[i], R[i]] = f(x / tam, y / tam);
      const at = (x, y) => y * tam + x,
        t = (c, cor) => { const q = T.textura(c, { cor, repete: [1, 1] }); return q; };
      prontos.set(k, {
        map: t(porPixel(tam, tam, (u, v, x, y) => { const q = Math.max(0, Math.min(1, 0.86 + C[at(x, y)] * contraste)) * 255; return [q, q, q]; }), true),
        normalMap: t(relevo(tam, tam, (u, v, x, y) => A[at(x, y)], tipo === 'papel' ? 1 : tipo === 'grama' ? 1.6 : 3), false),
        roughnessMap: t(porPixel(tam, tam, (u, v, x, y) => { const q = Math.max(0, Math.min(1, R[at(x, y)])) * 255; return [q, q, q]; }), false),
      });
    }
    const P = prontos.get(k), m = {};
    for (const [n, t] of Object.entries(P)) { m[n] = t.clone(); m[n].repeat.set(...(Array.isArray(repete) ? repete : [repete, repete])); m[n].needsUpdate = true; }
    // a textura do canvas nasce de cabeça para baixo em relação ao relevo: o sinal de Y é o da imagem
    return new THREE.MeshPhysicalMaterial({ color: cor, ...m, normalScale: new THREE.Vector2(forca, forca), metalness: metal, roughness: rugoso === undefined ? 1 : rugoso, ...o });
  };

  /* ---- céu, sol e hora do dia ---- */
  const HORAS = {
    amanhecer: { alto: '#5b7fb8', horizonte: '#ffc79a', sol: '#ffd0a0', forca: 2.6, altura: 14, ceu: '#b9c8e8', chao: '#8a6a58', luzCeu: 1.16, nevoa: '#f0c4a4', estrelas: 0, nuvem: '#ffe3cf', sombraNuvem: '#a98fa8' },
    dia: { alto: '#1757bd', horizonte: '#74b9ee', sol: '#fff0d6', forca: 4.2, altura: 46, ceu: '#bcd8f5', chao: '#8d7a5e', luzCeu: 1.59, nevoa: '#cfe6f5', estrelas: 0, nuvem: '#ffffff', sombraNuvem: '#9fbad6' },
    tarde: { alto: '#4a6cae', horizonte: '#ffb066', sol: '#ffb469', forca: 3.4, altura: 17, ceu: '#c0b6cc', chao: '#85583a', luzCeu: 1.16, nevoa: '#f2b384', estrelas: 0, nuvem: '#ffd9b0', sombraNuvem: '#9c7590' },
    crepusculo: { alto: '#1d2350', horizonte: '#d9698a', sol: '#ff8f70', forca: 1.5, altura: 5, ceu: '#6f6aa8', chao: '#3a2a44', luzCeu: 1.01, nevoa: '#8c5a86', estrelas: 0.35, nuvem: '#e48aa0', sombraNuvem: '#46386e' },
    noite: { alto: '#030716', horizonte: '#16305e', sol: '#9dbcff', forca: 1.5, altura: 38, ceu: '#3d5a9c', chao: '#141a30', luzCeu: 1.5, nevoa: '#142646', estrelas: 1, nuvem: '#2a4478', sombraNuvem: '#0c1734' },
    nublado: { alto: '#7d8b98', horizonte: '#c3cbd0', sol: '#e8eef2', forca: 1.1, altura: 60, ceu: '#cfd8de', chao: '#6f6c66', luzCeu: 2.17, nevoa: '#b9c2c8', estrelas: 0, nuvem: '#d6dce0', sombraNuvem: '#7f8a94' },
    tempestade: { alto: '#1b2430', horizonte: '#5a6a72', sol: '#a8bcc8', forca: 0.7, altura: 50, ceu: '#6c7f8c', chao: '#2a2c30', luzCeu: 1.3, nevoa: '#46535c', estrelas: 0, nuvem: '#6b7882', sombraNuvem: '#1c242c' },
  };
  K.horas = Object.keys(HORAS);
  const COR = /^#/, nuvens3d = [];
  let tinta = null; // as nuvens com volume acompanham a hora do dia
  const pintaNuvem = m => { m.material.color.set(tinta.nuvem); m.material.emissive.set(tinta.sombraNuvem); m.material.emissiveIntensity = 0.45; };
  /* T.hora('dia'), T.hora('dia', 'noite', 0.4) ou T.hora({ ...cores suas }) */
  K.hora = (a, b, u = 0) => {
    const q = x => { const h = typeof x === 'string' ? HORAS[x] : { ...HORAS.dia, ...x }; if (!h) throw Error(`hora "${x}" não existe. Use ${K.horas.join(', ')} ou um objeto com as suas cores`); return h; }, A = q(a), B = b ? q(b) : A, o = {};
    for (const k of Object.keys(A)) o[k] = COR.test(A[k]) ? '#' + new THREE.Color(A[k]).lerp(new THREE.Color(B[k]), u).getHexString() : mix(A[k], B[k], u);
    return o;
  };
  /* céu + sol com sombra + luz do ambiente + neblina, tudo combinando. Devolve { aplicar(hora), sol, quadro(t) } */
  K.ceu = ({ hora = 'dia', direcao = 35, nuvens = 0.5, nevoa = [20, 90], area = 12, centro = [0, 0, 0], suave = 3, mapa = 2048, reflexo = 0.5 } = {}) => {
    const un = { alto: { value: new THREE.Color() }, horizonte: { value: new THREE.Color() }, solC: { value: new THREE.Color() }, solD: { value: V3([0, 1, 0]) }, nuvem: { value: new THREE.Color() }, sombra: { value: new THREE.Color() }, estrelas: { value: 0 }, cobre: { value: nuvens }, brilho: { value: 1 }, t: { value: 0 } },
      dom = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: un, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `${glsl.ruido}uniform vec3 alto,horizonte,solC,solD,nuvem,sombra;uniform float estrelas,cobre,t,brilho;varying vec3 d;
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(horizonte,alto,pow(smoothstep(0.,.75,y),.62))*brilho;float s=max(dot(v,solD),0.);
c+=solC*(pow(s,900.)*14.+pow(s,60.)*.35+pow(s,7.)*.14);
if(estrelas>0.&&v.y>0.){vec2 q=v.xz/(v.y+.35)*70.;vec2 g=floor(q);float h=hash(g);vec2 o=fract(q)-.5-(vec2(hash(g+3.),hash(g+7.))-.5)*.7;c+=vec3(.8,.9,1.)*estrelas*step(.86,h)*smoothstep(.13*h,.0,length(o))*(.6+.4*sin(t*2.+h*90.))*3.*smoothstep(0.,.25,v.y);}
if(cobre>0.&&v.y>.01){vec2 q=v.xz/(v.y+.16)*1.25+vec2(t*.012,0.);float f=fbm(vec3(q,t*.01))*.5+.5;float g=fbm(vec3(q+solD.xz*.16,t*.01))*.5+.5;float a=smoothstep(.62-cobre*.3,.8-cobre*.22,f);vec3 n=mix(sombra,nuvem,clamp((f-g)*4.+.62,0.,1.));n=n*brilho*1.15+solC*pow(s,12.)*.5;c=mix(c,n,a*smoothstep(.01,.2,v.y));}
gl_FragColor=vec4(c,1.);}` }));
    dom.frustumCulled = false;
    dom.renderOrder = -1000;
    dom.onBeforeRender = (r, s, cam) => { dom.position.copy(cam.position); dom.scale.setScalar(cam.far * 0.5); dom.updateMatrixWorld(); dom.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, dom.matrixWorld); };
    cena.add(dom);
    const sol = T.luz({ pos: [0, 10, 0], para: centro, area, suave, mapa }), amb = new THREE.HemisphereLight();
    sol.shadow.camera.far = area * 12;
    sol.shadow.camera.updateProjectionMatrix();
    cena.add(amb);
    cena.fog = nevoa ? new THREE.Fog('#fff', ...nevoa) : null;
    let ult = '';
    const o = {
      sol, ambiente: amb, dom, uniforms: un,
      aplicar(h, { azimute = direcao, alvo = centro } = {}) {
        h = typeof h === 'object' && h.alto && h.luzCeu !== undefined ? h : K.hora(h);
        const lin = c => new THREE.Color(c), el = h.altura * G, az = azimute * G, d = V3([Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)]);
        for (const [k, v] of [['alto', h.alto], ['horizonte', h.horizonte], ['solC', h.sol], ['nuvem', h.nuvem], ['sombra', h.sombraNuvem]]) un[k].value.copy(lin(v));
        un.solC.value.multiplyScalar(Math.min(1, h.forca / 3));
        un.solD.value.copy(d);
        un.estrelas.value = h.estrelas;
        un.brilho.value = h.brilho === undefined ? 1.05 : h.brilho;
        sol.color.set(h.sol);
        sol.intensity = h.forca;
        sol.target.position.set(...alvo);
        sol.position.copy(d).multiplyScalar(area * 5).add(sol.target.position);
        sol.target.updateMatrixWorld();
        amb.color.set(h.ceu);
        amb.groundColor.set(h.chao);
        amb.intensity = h.luzCeu;
        if (cena.fog) cena.fog.color.set(h.nevoa);
        tinta = h;
        nuvens3d.forEach(pintaNuvem);
        // o reflexo do céu nos materiais só é refeito quando a hora muda de verdade
        const k = [h.alto, h.horizonte].map(c => lin(c).getHexString().replace(/(.)./g, '$1')).join();
        if (reflexo && k !== ult) T.estudio({ fundo: [h.alto, h.horizonte, h.chao], luzes: [{ pos: d.clone().multiplyScalar(20).toArray(), tam: [5, 5], cor: h.sol, forca: h.forca * 2 }], forca: reflexo });
        ult = k;
        return o;
      },
      quadro(t) { un.t.value = t; },
    };
    return o.aplicar(hora);
  };
  /* nuvem fofa com volume, para passar na frente e atrás de coisas enormes */
  K.nuvem = ({ tam = 1, bolas = 16, semente = 1, cor = '#ffffff', achata = 0.8 } = {}) => {
    const r = palco.acaso(semente), L = [];
    for (let i = 0; i < bolas; i++) {
      const u = r() * 2 - 1, k = 1 - Math.abs(u) ** 1.6, s = 0.2 + k * (0.2 + r() * 0.16);
      L.push([new THREE.IcosahedronGeometry(s, 5), null, [u * 1.15, k * r() * 0.42 * achata, (r() - 0.5) * 0.7 * k]]);
    }
    const g = K.fundir(L), p = g.attributes.position, q = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], d = fbm(x * 4 + semente, y * 4, z * 4, 3) * 0.09;
      p.setXYZ(i, (x + q.getX(i) * d) * tam, Math.max(-0.13, y + q.getY(i) * d) * tam, (z + q.getZ(i) * d) * tam);
    }
    const m = T.malha(g, new THREE.MeshStandardMaterial({ color: cor, roughness: 1, emissive: cor, emissiveIntensity: 0.18, fog: false }));
    m.receiveShadow = m.castShadow = false;
    nuvens3d.push(m);
    if (tinta) pintaNuvem(m);
    return m;
  };

  /* ---- boneco que atua ---- */
  const perfil = { // [raio, altura 0..1] de baixo para cima
    feijao: [[0, 0], [0.62, 0.04], [0.86, 0.22], [0.84, 0.5], [0.7, 0.8], [0.4, 0.97], [0, 1]],
    gota: [[0, 0], [0.8, 0.03], [1.06, 0.2], [0.92, 0.48], [0.58, 0.8], [0.32, 0.97], [0, 1]],
    sino: [[0, 0.0], [1.25, 0.0], [1.22, 0.06], [0.88, 0.42], [0.62, 0.74], [0.42, 0.95], [0, 1]],
    funil: [[0, 0], [0.4, 0.03], [0.55, 0.2], [0.8, 0.55], [1.04, 0.82], [0.7, 0.97], [0, 1]],
    palito: [[0, 0], [0.4, 0.03], [0.46, 0.25], [0.44, 0.7], [0.34, 0.95], [0, 1]],
  };
  const torno = (p, alt, raio, seg = 48) => { const c = new THREE.SplineCurve(p.map(([r, y]) => new THREE.Vector2(r * raio, y * alt))); const L = c.getPoints(24); L.forEach(q => (q.x = Math.max(0, q.x))); return new THREE.LatheGeometry(L, seg); };
  const caps = (r, h, q = 1) => { const g = new THREE.CapsuleGeometry(r, h, Math.round(9 * q), Math.round(24 * q)); g.translate(0, -h / 2, 0); return g; };
  /* graus. braco: [para a frente, para o lado, cotovelo] · perna: [para a frente, para o lado, joelho] · tronco e cabeca: [para a frente, para o lado, giro] · y: sobe ou desce (1 = altura do boneco) */
  const POSES = {
    neutro: { bE: [4, 10, 14], bD: [4, 10, 14], pE: [0, 3, 0], pD: [0, 3, 0], tronco: [0, 0, 0], cabeca: [0, 0, 0], y: 0 },
    acena: { bE: [4, 12, 14], bD: [10, 150, 40], tronco: [0, -4, 0], cabeca: [0, 6, 0] },
    aponta: { bE: [2, 12, 20], bD: [92, 4, 0], tronco: [6, 0, 10], cabeca: [0, 0, 0] },
    comemora: { bE: [10, 152, 14], bD: [10, 152, 14], tronco: [-8, 0, 0], cabeca: [-14, 0, 0], y: 0.06 },
    encolhe: { bE: [58, -8, 118], bD: [58, -8, 118], pE: [28, 2, 52], pD: [28, 2, 52], tronco: [24, 0, 0], cabeca: [20, 0, 0], y: -0.045 },
    susto: { bE: [30, 62, 88], bD: [30, 62, 88], tronco: [-14, 0, 0], cabeca: [-10, 0, 0], y: 0.03 },
    pensa: { bE: [40, -10, 96], bD: [66, -6, 128], tronco: [4, 3, 0], cabeca: [6, 10, 0] },
    triste: { bE: [6, 4, 4], bD: [6, 4, 4], tronco: [16, 0, 0], cabeca: [30, 0, 0], y: -0.01 },
    bravo: { bE: [-8, 38, 88], bD: [-8, 38, 88], tronco: [10, 0, 0], cabeca: [8, 0, 0] },
    segura: { bE: [62, 2, 40], bD: [62, 2, 40], tronco: [-4, 0, 0], cabeca: [8, 0, 0] },
    ergue: { bE: [168, 8, 8], bD: [168, 8, 8], tronco: [-6, 0, 0], cabeca: [-22, 0, 0] },
    empurra: { bE: [84, 4, 12], bD: [84, 4, 12], pE: [38, 2, 30], pD: [-30, 2, 8], tronco: [30, 0, 0], cabeca: [-14, 0, 0], y: -0.03 },
    senta: { bE: [30, 6, 30], bD: [30, 6, 30], pE: [86, 6, 86], pD: [86, 6, 86], y: -0.2 },
    ajoelha: { bE: [34, 4, 40], bD: [34, 4, 40], pE: [4, 5, 104], pD: [4, 5, 104], tronco: [10, 0, 0], cabeca: [18, 0, 0], y: -0.15 },
    cai: { bE: [60, 100, 20], bD: [60, 100, 20], pE: [50, 18, 30], pD: [20, 14, 50], tronco: [-30, 0, 0], cabeca: [-10, 0, 0] },
    olhaCima: { bE: [2, 12, 10], bD: [2, 12, 10], tronco: [-8, 0, 0], cabeca: [-34, 0, 0] },
    deita: { bE: [10, 24, 10], bD: [10, 24, 10], tronco: [0, 0, 0], cabeca: [0, 0, 14] },
  };
  /* abre: olhos · sob: altura da sobrancelha · bravo: inclina a sobrancelha · boca: curva -1..1 · fala: boca aberta · larga: largura da boca */
  const ROSTOS = {
    neutro: { abre: 1, pupila: 1, sob: 0, bravo: 0, boca: 0.25, fala: 0, larga: 0.8 },
    feliz: { abre: 0.92, pupila: 1.1, sob: 0.4, bravo: -0.1, boca: 1, fala: 0.35, larga: 1.15, cora: 0.6 },
    triste: { abre: 0.72, pupila: 1.1, sob: 0.2, bravo: -0.9, boca: -0.8, fala: 0, larga: 0.75 },
    choro: { abre: 0.3, pupila: 1, sob: 0.3, bravo: -1, boca: -1, fala: 0.6, larga: 1, lagrima: 1 },
    medo: { abre: 1.3, pupila: 0.55, sob: 0.9, bravo: -0.7, boca: -0.55, fala: 0.45, larga: 0.95, dentes: 1 },
    susto: { abre: 1.42, pupila: 0.5, sob: 1.2, bravo: -0.1, boca: 0, fala: 1.05, larga: 0.6 },
    bravo: { abre: 0.72, pupila: 0.9, sob: -0.5, bravo: 1, boca: -0.7, fala: 0.12, larga: 0.95, dentes: 1 },
    desconfiado: { abre: 0.5, pupila: 0.95, sob: -0.1, bravo: 0.35, boca: -0.2, fala: 0, larga: 0.6 },
    esperto: { abre: 0.66, pupila: 1.05, sob: 0.35, bravo: 0.35, boca: 0.75, fala: 0, larga: 0.95, torta: 0.5 },
    determinado: { abre: 0.8, pupila: 0.95, sob: -0.2, bravo: 0.7, boca: -0.05, fala: 0, larga: 0.75 },
    dormindo: { abre: 0, pupila: 1, sob: 0, bravo: 0, boca: 0.1, fala: 0.18, larga: 0.4 },
  };
  K.poses = Object.keys(POSES);
  K.rostos = Object.keys(ROSTOS);
  const misturaPose = (a, b, u) => {
    const q = x => { const p = typeof x === 'string' ? POSES[x] : x; if (!p) throw Error(`pose "${x}" não existe. Poses: ${K.poses.join(', ')}`); return { ...POSES.neutro, ...p }; }, A = q(a);
    if (b === undefined || u <= 0) return A;
    const B = q(b);
    return Object.fromEntries(Object.keys(POSES.neutro).map(k => [k, Array.isArray(A[k]) ? A[k].map((v, i) => mix(v, B[k][i], u)) : mix(A[k], B[k], u)]));
  };
  const misturaRosto = (a, b, u) => {
    const q = x => { const p = typeof x === 'string' ? ROSTOS[x] : x; if (!p) throw Error(`rosto "${x}" não existe. Rostos: ${K.rostos.join(', ')}`); return { cora: 0, lagrima: 0, dentes: 0, torta: 0, ...ROSTOS.neutro, ...p }; }, A = q(a);
    if (b === undefined || u <= 0) return A;
    const B = q(b);
    return Object.fromEntries(Object.keys(A).map(k => [k, mix(A[k], B[k], u)]));
  };
  /* estilo do rosto: { olho: 'bola'|'ponto'|'oval', tam, afasta, alto, corOlho, corTraco, nariz, sobrancelha } */
  function pintaRosto(g, L, e, st, olhar) {
    const P = L / 512, tx = st.corTraco || '#2a1c1a', X = 256, Y = 236 - (st.alto || 0) * 100, af = (st.afasta || 1.05) * 74, tm = (st.tam || 1.22) * 46, ab = Math.max(0, e.abre);
    g.setTransform(P, 0, 0, P, 0, 0);
    g.clearRect(0, 0, 512, 512);
    g.lineCap = g.lineJoin = 'round';
    if (e.cora > 0) for (const s of [-1, 1]) { const q = g.createRadialGradient(X + s * af * 1.55, Y + 78, 2, X + s * af * 1.55, Y + 78, 46); q.addColorStop(0, `rgba(240,90,90,${0.42 * e.cora})`); q.addColorStop(1, 'rgba(240,90,90,0)'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); }
    for (const s of [-1, 1]) {
      const x = X + s * af, ox = (olhar[0] || 0) * tm * 0.42, oy = -(olhar[1] || 0) * tm * 0.42;
      if (ab < 0.08) { g.strokeStyle = tx; g.lineWidth = 9; g.beginPath(); g.arc(x, Y - tm * 0.3, tm * 0.8, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
      else if (st.olho === 'ponto') { g.fillStyle = tx; g.beginPath(); g.ellipse(x + ox * 0.6, Y + oy * 0.6, tm * 0.36 * e.pupila, tm * 0.5 * Math.min(1.2, ab) * e.pupila, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + ox * 0.6 + tm * 0.1, Y + oy * 0.6 - tm * 0.17 * ab, tm * 0.1, 0, 7); g.fill(); }
      else {
        const rx = tm * (st.olho === 'oval' ? 0.8 : 1), ry = tm * (st.olho === 'oval' ? 1.18 : 1) * Math.min(1.35, ab);
        g.save(); g.beginPath(); g.ellipse(x, Y, rx * Math.max(1, ab * 0.92), ry, 0, 0, 7); g.fillStyle = '#fdfcf7'; g.fill(); g.clip();
        g.fillStyle = st.corOlho || '#3a2a20'; g.beginPath(); g.arc(x + ox, Y + oy, tm * 0.56 * e.pupila, 0, 7); g.fill();
        g.fillStyle = '#120d0c'; g.beginPath(); g.arc(x + ox, Y + oy, tm * 0.34 * e.pupila, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x + ox + tm * 0.2, Y + oy - tm * 0.22, tm * 0.15, 0, 7); g.fill(); g.restore();
        g.strokeStyle = tx; g.lineWidth = 7; g.beginPath(); g.ellipse(x, Y, rx * Math.max(1, ab * 0.92), ry, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
      }
      if (st.sobrancelha !== false) { const by = Y - tm * (1.28 + 0.3 * Math.max(0, ab - 1)) - e.sob * 26 - (e.torta && s > 0 ? e.torta * 22 : 0), inc = e.bravo * 24; g.strokeStyle = st.sobrancelha || tx; g.lineWidth = 15 * (st.tam || 1); g.beginPath(); g.moveTo(x - s * tm * 0.75, by + inc); g.quadraticCurveTo(x, by - 12, x + s * tm * 0.8, by - inc); g.stroke(); }
      if (e.lagrima > 0) { g.fillStyle = `rgba(120,200,255,${0.9 * e.lagrima})`; g.beginPath(); g.ellipse(x + s * tm * 0.5, Y + tm * 0.9 + 34, 13, 40, 0, 0, 7); g.fill(); }
    }
    if (st.nariz) { g.fillStyle = st.nariz; g.beginPath(); g.ellipse(X, Y + 58, 21, 16, 0, 0, 7); g.fill(); }
    const by = Y + 122, w = 62 * e.larga, c = e.boca * 30, f = Math.max(0, e.fala) * 58;
    g.beginPath(); g.moveTo(X - w, by - c * 0.55);
    if (f > 4) {
      const boca = new Path2D(); boca.moveTo(X - w, by - c * 0.55);
      boca.bezierCurveTo(X - w * 0.6, by - c * 0.55 - f * 0.2 + Math.max(0, c) * 0.3, X + w * 0.6, by - c * 0.55 - f * 0.2 + Math.max(0, c) * 0.3, X + w, by - c * 0.55);
      boca.bezierCurveTo(X + w * 0.95, by + f + Math.max(0, c), X - w * 0.95, by + f + Math.max(0, c), X - w, by - c * 0.55);
      g.fillStyle = '#4a1518'; g.fill(boca); g.save(); g.clip(boca);
      g.fillStyle = '#e8707a'; g.beginPath(); g.ellipse(X, by + f + 6, w * 0.62, f * 0.42, 0, 0, 7); g.fill();
      if (e.dentes > 0 || e.boca > 0.4) { g.fillStyle = '#fff'; g.fillRect(X - w, by - 40, w * 2, 40 + f * 0.12 - c * 0.2); }
      g.restore(); g.strokeStyle = tx; g.lineWidth = 7; g.stroke(boca);
    } else { g.quadraticCurveTo(X, by + c, X + w, by - c * 0.55 - (e.torta || 0) * 16); g.strokeStyle = tx; g.lineWidth = 10; g.stroke(); }
  }
  const CABELOS = {
    curto: (r, R) => { const L = [[new THREE.SphereGeometry(r * 1.07, 32, 20, 0, 7, 0, 1.25), null, [0, 0, -r * 0.05], [-22, 0, 0]]]; return L; },
    topete: (r, R) => [...CABELOS.curto(r, R), ...[...Array(7)].map((_, i) => [new THREE.SphereGeometry(r * 0.3, 24, 16), null, [(i - 3) * r * 0.2, r * (0.95 + (i % 2) * 0.1), r * (0.42 - Math.abs(i - 3) * 0.07)], null, [1, 1.1, 1.2]])],
    cachos: (r, R) => [...Array(46)].map((_, i) => { const a = i * 2.39996, y = 1 - (i / 46) * 1.0, q = Math.sqrt(1 - y * y * 0.98), z = Math.sin(a) * q; return z > 0.35 && y < 0.55 ? null : [new THREE.SphereGeometry(r * (0.25 + R() * 0.1), 10, 8), null, [Math.cos(a) * q * r, y * r, z * r]]; }),
    longo: (r, R) => [...CABELOS.curto(r, R), [new THREE.CapsuleGeometry(r * 0.88, r * 1.1, 8, 20), null, [0, -r * 0.45, -r * 0.42], null, [1, 1, 0.5]]],
    coque: (r, R) => [...CABELOS.curto(r, R), [new THREE.SphereGeometry(r * 0.42, 36, 24), null, [0, r * 1.22, -r * 0.2]]],
    rabo: (r, R) => [...CABELOS.curto(r, R), [new THREE.CapsuleGeometry(r * 0.24, r * 0.95, 6, 14), null, [0, -r * 0.1, -r * 1.25], [28, 0, 0]]],
    trancas: (r, R) => [...CABELOS.curto(r, R), ...[-1, 1].flatMap(s => [0, 1, 2, 3].map(i => [new THREE.SphereGeometry(r * (0.23 - i * 0.025), 12, 10), null, [s * r * (0.98 + i * 0.05), -r * (0.1 + i * 0.32), r * 0.05]]))],
    tigela: (r, R) => [[new THREE.SphereGeometry(r * 1.1, 32, 20, 0, 7, 0, 1.38), null, [0, r * 0.04, -r * 0.03]]],
  };
  const CHAPEUS = {
    palha: r => [[new THREE.CylinderGeometry(r * 1.75, r * 1.82, r * 0.08, 32), null, [0, r * 0.68, 0]], [new THREE.CylinderGeometry(r * 0.72, r * 0.98, r * 0.62, 28), null, [0, r * 0.98, 0]]],
    gorro: r => [[new THREE.SphereGeometry(r * 1.12, 28, 18, 0, 7, 0, 1.3), null, [0, r * 0.08, 0]], [new THREE.TorusGeometry(r * 1.05, r * 0.14, 12, 32), null, [0, r * 0.36, 0], [90, 0, 0]], [new THREE.SphereGeometry(r * 0.26, 14, 10), null, [0, r * 1.28, 0]]],
    cartola: r => [[new THREE.CylinderGeometry(r * 1.4, r * 1.4, r * 0.09, 32), null, [0, r * 0.74, 0]], [new THREE.CylinderGeometry(r * 0.86, r * 0.78, r * 1.25, 28), null, [0, r * 1.36, 0]]],
    bone: r => [[new THREE.SphereGeometry(r * 1.1, 28, 16, 0, 7, 0, 1.3), null, [0, r * 0.08, 0]], [new THREE.CylinderGeometry(r * 0.8, r * 0.8, r * 0.07, 28, 1, false, -Math.PI / 2, Math.PI), null, [0, r * 0.4, r * 0.75], [6, 0, 0], [1, 1, 1.05]]],
    coroa: r => [[new THREE.CylinderGeometry(r * 0.86, r * 0.78, r * 0.34, 28, 1, true), null, [0, r * 0.98, 0]], ...[...Array(8)].map((_, i) => [new THREE.ConeGeometry(r * 0.17, r * 0.36, 8), null, [Math.sin(i * 0.785) * r * 0.86, r * 1.3, Math.cos(i * 0.785) * r * 0.86]])],
    cone: r => [[new THREE.ConeGeometry(r * 0.95, r * 1.7, 28), null, [0, r * 1.5, -r * 0.05], [-6, 0, 0]]],
    lenco: r => [[new THREE.SphereGeometry(r * 1.13, 30, 20, 0, 7, 0, 1.75), null, [0, r * 0.02, -r * 0.1], [-28, 0, 0]], [new THREE.SphereGeometry(r * 0.24, 12, 10), null, [0, -r * 0.92, r * 0.3], null, [1.5, 0.8, 0.8]]],
    nada: () => [],
  };
  K.cabelos = Object.keys(CABELOS);
  K.chapeus = Object.keys(CHAPEUS);
  /* const ela = T.boneco({ cor: '#d94f30', corpo: 'gota', cabelo: 'cachos' }); no quadro: ela.quadro(c.t, { pose: 'susto', rosto: 'medo' })
     altura em unidades · cabeca e pernas são proporções · material(cor, parte) troca o acabamento · extras(b, T) acrescenta peças */
  K.boneco = (o = {}) => {
    o = { altura: 1, corpo: 'feijao', cor: '#c8553d', calca: '#3b3f58', pele: '#e0a878', sapato: '#2b2622', cabelo: 'curto', corCabelo: '#33221c', chapeu: null, corChapeu: '#caa45a', cabeca: 1, largura: 1, pernas: 1, braco: 1, rosto: {}, semente: 1, ...o };
    if (!perfil[o.corpo] && !Array.isArray(o.corpo)) throw Error(`corpo "${o.corpo}" não existe. Use ${Object.keys(perfil).join(', ')} ou uma lista de [raio, altura]`);
    const h = 1, rc = 0.178 * o.cabeca, hp = 0.235 * o.pernas, hc = 0.37, rt = 0.165 * o.largura, rb = 0.048 * Math.sqrt(o.largura), hb = 0.125 * o.braco,
      mat = o.material || ((cor, parte) => new THREE.MeshPhysicalMaterial({ color: cor, roughness: parte === 'pele' ? 0.55 : 0.8, sheen: parte === 'pele' ? 0 : 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(cor).lerp(new THREE.Color('#fff'), 0.4) })),
      M = { pele: mat(o.pele, 'pele'), roupa: mat(o.cor, 'roupa'), manga: mat(o.manga || o.cor, 'roupa'), calca: mat(o.calca, 'roupa'), sapato: mat(o.sapato, 'sapato'), cabelo: mat(o.corCabelo, 'cabelo'), chapeu: mat(o.corChapeu, 'chapeu') },
      grupo = new THREE.Group(), raiz = new THREE.Group(), quadril = new THREE.Group(), tronco = new THREE.Group(), cabeca = new THREE.Group(), partes = { grupo, quadril, tronco, cabeca },
      poe = (geo, m, pai, pos) => { const x = T.malha(geo, m, pai); if (pos) x.position.set(...pos); return x; };
    M.cabelo.vertexColors = M.chapeu.vertexColors = true;
    grupo.add(raiz); raiz.add(quadril); quadril.add(tronco);
    grupo.scale.setScalar(o.altura);
    quadril.position.y = hp + 0.05;
    poe(torno(Array.isArray(o.corpo) ? o.corpo : perfil[o.corpo], hc, rt), M.roupa, tronco, [0, -0.07, 0]).scale.z = 0.82;
    cabeca.position.y = hc - 0.105;
    tronco.add(cabeca);
    const forma = new THREE.Group();
    forma.position.y = rc * 0.92;
    forma.scale.set(...(o.formaCabeca || [1, 1, 0.96]));
    cabeca.add(forma);
    partes.forma = forma;
    poe(new THREE.SphereGeometry(rc, 40, 28), M.pele, forma);
    if (o.orelhas !== false) for (const s of [-1, 1]) poe(new THREE.SphereGeometry(rc * 0.2, 26, 18), M.pele, forma, [s * rc * 0.98, -rc * 0.06, 0]).scale.x = 0.55;
    const tela = document.createElement('canvas');
    tela.width = tela.height = o.rosto.px || 512;
    const g = tela.getContext('2d'), tex = new THREE.CanvasTexture(tela);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const face = new THREE.Mesh(new THREE.SphereGeometry(rc * 1.006, 48, 40, Math.PI / 2 - 0.98, 1.96, Math.PI / 2 - 0.9, 1.8), new THREE.MeshPhysicalMaterial({ map: tex, transparent: true, roughness: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    face.receiveShadow = true;
    face.renderOrder = 2;
    forma.add(face);
    const R = palco.acaso(o.semente), cab = typeof o.cabelo === 'function' ? o.cabelo(rc, R) : o.cabelo && CABELOS[o.cabelo] ? CABELOS[o.cabelo](rc, R) : [], cha = typeof o.chapeu === 'function' ? o.chapeu(rc) : o.chapeu ? (CHAPEUS[o.chapeu] || (() => { throw Error(`chapéu "${o.chapeu}" não existe. Use ${K.chapeus.join(', ')} ou uma função`); }))(rc) : [];
    if (cab.filter(Boolean).length) poe(K.fundir(cab), M.cabelo, forma);
    if (cha.length) poe(K.fundir(cha), M.chapeu, forma);
    for (const [L, s] of [['E', 1], ['D', -1]]) {
      const om = new THREE.Group(), co = new THREE.Group(), pr = new THREE.Group(), jo = new THREE.Group();
      om.position.set(s * rt * (o.corpo === 'funil' ? 0.95 : 0.66), hc - 0.155, 0);
      poe(caps(rb, hb), M.manga, om);
      co.position.y = -hb;
      poe(caps(rb * 0.92, hb * 0.82), o.mangaCurta ? M.pele : M.manga, co);
      poe(new THREE.SphereGeometry(rb * 1.28, 36, 26), M.pele, co, [0, -hb * 0.98 - rb * 0.3, 0]);
      om.add(co); tronco.add(om);
      pr.position.set(s * rt * 0.46, 0, 0);
      poe(caps(rb * 1.12, hp / 2), M.calca, pr);
      jo.position.y = -hp / 2;
      poe(caps(rb * 1.04, hp / 2 - 0.02), M.calca, jo);
      poe(new THREE.SphereGeometry(rb * 1.35, 32, 22), M.sapato, jo, [0, -hp / 2 - 0.005, rb * 0.55]).scale.set(1, 0.72, 1.55);
      pr.add(jo); quadril.add(pr);
      Object.assign(partes, { ['ombro' + L]: om, ['mao' + L]: (() => { const m = new THREE.Group(); m.position.y = -hb * 0.98 - rb * 0.3; co.add(m); return m; })(), ['cotovelo' + L]: co, ['perna' + L]: pr, ['joelho' + L]: jo });
    }
    cena.add(grupo);
    let chave = '';
    const b = {
      grupo, partes, materiais: M, medidas: { rc, hp, hc, rt },
      /* u: mistura de pose → para, e de rosto → rostoPara. anda: passos por segundo × t (fase). fala: 0..1 abre a boca; c.fala segue cada sílaba */
      quadro(t, { pose = 'neutro', para, u = 0, rosto = 'neutro', rostoPara, uRosto = u, olhar = [0, 0], anda, corre = 0, fala = 0, vivo = 1, pisca = true } = {}) {
        const p = misturaPose(pose, para, u), S = o.semente * 1.7, resp = Math.sin(t * 2.1 + S) * vivo;
        let { bE, bD, pE, pD, tronco: tr, cabeca: cb, y } = p;
        if (anda !== undefined) {
          const f = anda * Math.PI * 2, A = 26 + corre * 24, s = Math.sin(f);
          pE = [pE[0] + s * A, pE[1], pE[2] + Math.max(0, -Math.cos(f)) * (34 + corre * 50)];
          pD = [pD[0] - s * A, pD[1], pD[2] + Math.max(0, Math.cos(f)) * (34 + corre * 50)];
          if (pose === 'neutro' || pose === 'triste') (bE = [bE[0] - s * A * 0.95, bE[1], bE[2] + corre * 66]), (bD = [bD[0] + s * A * 0.95, bD[1], bD[2] + corre * 66]);
          tr = [tr[0] + 4 + corre * 13, tr[1] + Math.cos(f) * 2.5, tr[2] + s * 7];
          y += Math.abs(Math.cos(f)) * (0.018 + corre * 0.03);
        }
        for (const [L, s, a, q] of [['E', 1, bE, pE], ['D', -1, bD, pD]]) {
          partes['ombro' + L].rotation.set(-a[0] * G + resp * 0.015, 0, s * (a[1] * G + resp * 0.02), 'ZXY');
          partes['cotovelo' + L].rotation.x = -a[2] * G;
          partes['perna' + L].rotation.set(-q[0] * G, 0, s * q[1] * G);
          partes['joelho' + L].rotation.x = q[2] * G;
        }
        quadril.position.y = hp + 0.05 + y;
        tronco.rotation.set(tr[0] * G, tr[2] * G, tr[1] * G);
        tronco.scale.set(1 + resp * 0.006, 1 + resp * 0.012, 1 + resp * 0.012);
        cabeca.rotation.set(cb[0] * G + Math.sin(t * 1.3 + S) * 0.018 * vivo, cb[2] * G + Math.sin(t * 0.83 + S * 2) * 0.03 * vivo, cb[1] * G);
        const e = { ...misturaRosto(rosto, rostoPara, uRosto) };
        if (fala && fala.abre !== undefined) {
          e.fala = Math.max(e.fala * (1 - 0.6 * (fala.forca ?? 1)), fala.abre);
          e.larga *= 1 + 0.35 * fala.largo * fala.abre;
        } else if (fala) e.fala = Math.max(e.fala * 0.5, fala * (0.35 + 0.65 * Math.abs(Math.sin(t * 17 + Math.sin(t * 7.3) * 2))));
        if (pisca && e.abre > 0.3) { const ciclo = 2.6 + (o.semente % 1.7), f = (t + S) % ciclo; if (f < 0.13) e.abre *= Math.abs(f - 0.065) / 0.065; }
        const k = JSON.stringify([e, olhar], (_, v) => (typeof v === 'number' ? Math.round(v * 50) / 50 : v));
        if (k !== chave) { chave = k; pintaRosto(g, tela.width, e, o.rosto, olhar); tex.needsUpdate = true; }
      },
      /* vira o boneco para um ponto do chão */
      virar(x, z) { grupo.rotation.y = Math.atan2(x - grupo.position.x, z - grupo.position.z); },
    };
    if (o.extras) o.extras(b, T);
    b.quadro(0);
    return b;
  };

  /* ---- multidão: centenas de figurantes diferentes num só desenho ----
     lugar(i, r) devolve { x, z, y, giro (graus), tam }; r() é o acaso daquele figurante
     quadro(t, (i, t, p) => ({ y, inclina, braco: 0..1, x, z, giro, tam })) anima cada um */
  K.multidao = ({ n = 300, lugar, roupas = ['#b5482f', '#2f6f73', '#6b4a86', '#d29a3a', '#3d5a99', '#7c8f4a'], calcas = ['#2e3042', '#4a372c', '#5c5f66'], peles = ['#f0c8a0', '#d9a074', '#a8683f', '#6e4128'], cabelos = ['#2a1d18', '#5b3a22', '#c98f3c', '#8f2f1f', '#d8d4cc'], chapeus = ['palha', 'gorro', 'nada', 'nada', 'lenco'], altura = 1, corpos = ['feijao', 'gota', 'sino', 'funil'], tochas = 0, semente = 3, sombra = true }) => {
    if (typeof lugar !== 'function') throw Error('multidao precisa de lugar: (i, r) => ({ x, z })');
    const rc = 0.165, G1 = L => K.fundir(L.filter(Boolean)), esf = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b),
      partes = {
        ...Object.fromEntries(corpos.map(c => ['corpo_' + c, () => { const g = torno(perfil[c], 0.38, 0.16, 12); return G1([[g, null, [0, 0.2, 0], null, [1, 1, 0.82]]]); }])),
        pernas: () => G1([-1, 1].flatMap(s => [[new THREE.CapsuleGeometry(0.052, 0.13, 3, 8), null, [s * 0.075, 0.14, 0]], [esf(0.066, 10, 7), null, [s * 0.075, 0.045, 0.03], null, [1, 0.7, 1.5]]])),
        cabeca: () => G1([[esf(rc, 16, 12), '#fff', [0, 0.7, 0]], ...[-1, 1].flatMap(s => [[esf(0.036, 8, 6), '#fff', [s * 0.062, 0.72, 0.139]]])]),
        olhos: () => G1([-1, 1].map(s => [esf(0.02, 8, 6), '#17100e', [s * 0.062, 0.72, 0.166]])),
        cabelo: () => G1([[new THREE.SphereGeometry(rc * 1.08, 14, 9, 0, 7, 0, 1.3), null, [0, 0.7, -0.008], [-20, 0, 0]]]),
        ...Object.fromEntries([...new Set(chapeus)].filter(c => c !== 'nada').map(c => ['chapeu_' + c, () => G1(CHAPEUS[c](rc).map(p => [p[0], null, [p[2][0], p[2][1] + 0.7, p[2][2]], p[3], p[4]]))])),
        bracoE: () => G1([[caps(0.042, 0.2, 0.36), null, [0, 0, 0]]]),
        bracoD: () => G1([[caps(0.042, 0.2, 0.36), null, [0, 0, 0]]]),
        maos: () => G1([[esf(0.052, 10, 8), null, [0, -0.25, 0]]]),
      },
      malhas = {}, gente = [], m = new THREE.Matrix4(), m2 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), z0 = new THREE.Matrix4().makeScale(0, 0, 0), grupo = new THREE.Group(),
      mat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
    for (const [k, fn] of Object.entries(partes)) {
      const x = new THREE.InstancedMesh(fn(), mat(), k === 'maos' ? n * 2 : n);
      x.castShadow = sombra && !/olhos|maos/.test(k);
      x.receiveShadow = true;
      x.frustumCulled = false;
      grupo.add((malhas[k] = x));
    }
    let chamas = null;
    if (tochas) { chamas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff9a3c').multiplyScalar(5) }), n); chamas.frustumCulled = false; grupo.add(chamas); }
    cena.add(grupo);
    const cor = new THREE.Color(), pega = (L, r) => L[Math.floor(r() * L.length)];
    for (let i = 0; i < n; i++) {
      const r = palco.acaso(semente * 1000 + i), p = { tam: 1, y: 0, giro: 0, ...lugar(i, r) }, c = pega(corpos, r), ch = pega(chapeus, r), roupa = pega(roupas, r), pele = pega(peles, r);
      gente.push({ ...p, corpo: 'corpo_' + c, chapeu: 'chapeu_' + ch, fase: r() * 6.28, viva: 0.7 + r() * 0.6, alt: 0.88 + r() * 0.24, tocha: r() < tochas });
      for (const k of Object.keys(malhas)) {
        cor.set(/^corpo|^braco/.test(k) ? roupa : k === 'pernas' ? pega(calcas, r) : k === 'cabelo' ? pega(cabelos, r) : /^chapeu/.test(k) ? pega(['#c9a35a', '#7a4a2c', '#8e2f2a', '#39506e', '#b9b2a2'], r) : k === 'olhos' ? '#fff' : pele);
        if (/^corpo|^braco/.test(k)) cor.offsetHSL(0, 0, (palco.acaso(i + 5)() - 0.5) * 0.08);
        malhas[k].setColorAt(k === 'maos' ? i * 2 : i, cor);
        if (k === 'maos') malhas[k].setColorAt(i * 2 + 1, cor);
      }
    }
    const M = {
      grupo, gente, malhas,
      quadro(t, anima) {
        for (let i = 0; i < n; i++) {
          const p = gente[i], a = { y: Math.max(0, Math.sin(t * 2.4 * p.viva + p.fase)) * 0.012, inclina: Math.sin(t * 1.5 * p.viva + p.fase) * 2.5, braco: 0, ...(anima && anima(i, t, p)) }, s = altura * p.tam * p.alt * (a.tam === undefined ? 1 : a.tam), br = p.tocha ? 1 : a.braco;
          m.compose(V3([a.x === undefined ? p.x : a.x, p.y + a.y * altura, a.z === undefined ? p.z : a.z]), q.setFromEuler(eu.set((a.frente || 0) * G, (a.giro === undefined ? p.giro : a.giro) * G, a.inclina * G, 'YXZ')), V3([s, s, s]));
          for (const k of Object.keys(malhas)) {
            if (/^corpo_/.test(k)) malhas[k].setMatrixAt(i, k === p.corpo ? m : z0);
            else if (/^chapeu_/.test(k)) malhas[k].setMatrixAt(i, k === p.chapeu ? m : z0);
            else if (/^braco/.test(k)) {
              const l = k === 'bracoE' ? 1 : -1, w = (l < 0 && p.tocha ? 1 : br) , ang = (14 + w * 146 + (w > 0.3 ? Math.sin(t * 7 * p.viva + p.fase + l) * 9 : 0)) * G;
              m2.compose(V3([l * 0.125, 0.49, 0]), new THREE.Quaternion().setFromEuler(new THREE.Euler(-w * 0.25, 0, l * (p.tocha && l > 0 ? 14 * G : ang))), V3([1, 1, 1])).premultiply(m);
              malhas[k].setMatrixAt(i, m2);
              malhas.maos.setMatrixAt(i * 2 + (l > 0 ? 0 : 1), m2);
              if (chamas && l < 0) chamas.setMatrixAt(i, p.tocha ? m2.clone().multiply(new THREE.Matrix4().makeTranslation(0, -0.36, 0)).multiply(new THREE.Matrix4().makeScale(1, 1.3 + Math.sin(t * 19 + p.fase) * 0.35, 1)) : z0);
            } else if (k !== 'maos') malhas[k].setMatrixAt(i, m);
          }
        }
        for (const x of [...Object.values(malhas), chamas]) if (x) x.instanceMatrix.needsUpdate = true;
      },
    };
    M.quadro(0);
    return M;
  };
  /* a mesma geometria muitas vezes (casas, árvores, pedras): lugares = [{ x, y, z, giro, tam, cor }] */
  K.repetir = (geo, mat, lugares) => {
    if (geo.attributes.color && !mat.vertexColors) (mat = mat.clone()).vertexColors = true;
    const x = new THREE.InstancedMesh(geo, mat, lugares.length), m = new THREE.Matrix4(), q = new THREE.Quaternion();
    lugares.forEach((p, i) => {
      x.setMatrixAt(i, m.compose(V3([p.x || 0, p.y || 0, p.z || 0]), q.setFromEuler(new THREE.Euler((p.gx || 0) * G, (p.giro || 0) * G, (p.gz || 0) * G)), V3(tres(p.tam || 1))));
      if (p.cor) x.setColorAt(i, new THREE.Color(p.cor));
    });
    x.castShadow = x.receiveShadow = true;
    x.frustumCulled = false;
    cena.add(x);
    return x;
  };
  return K;
}
