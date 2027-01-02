/* BLOCOS, a câmera de cinema: cada quadro é a média de várias fotos. Entre uma e outra o sol anda um pouco (sombra macia),
   o céu ilumina de outro lado (canto escuro de verdade), a lente treme meio ponto (borda lisa), e o tempo avança (borrão).
   Depois: brilho no que passa do branco, curva de filme, cor, vinheta e grão. */
import { THREE, V, sorteio, mix } from './base.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { PELE } from './materiais.js';
import { criarOnda } from './onda.js';
import { criarOlho } from './olho.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const U = value => ({ value });
/* sol: [direção de onde vem], ceu: [alto, meio, horizonte], rebate: cor que volta do chão, nevoa: [cor, começo, fim] em metros */
export const HORAS = {
  manha: { sol: [-5, 4.6, 5], cor: '#ffe2b0', forca: 4.2, ceu: ['#1f7fe0', '#63b4f2', '#f6e8cf'], luzCeu: 1.05, rebate: '#d9b184', forcaRebate: 0.5, nevoa: ['#cfe3ea', 34, 190], expo: 1 },
  dia: { sol: [4.2, 8, 5], cor: '#fff2d8', forca: 4.3, ceu: ['#0f6fe0', '#4aa6f4', '#cdeafa'], luzCeu: 1.15, rebate: '#d4b890', forcaRebate: 0.5, nevoa: ['#bfe0f2', 40, 210], expo: 0.96 },
  tarde: { sol: [6.5, 3.1, 4], cor: '#ffe4c0', forca: 4.1, ceu: ['#3a74d0', '#f6ae86', '#ffdda2'], luzCeu: 1, rebate: '#e0a27a', forcaRebate: 0.48, nevoa: ['#f8cfa8', 44, 210], expo: 0.96 },
  noite: { sol: [-4, 7, 3.4], cor: '#9dbcff', forca: 2.5, ceu: ['#0a1a4a', '#1b3f8c', '#4a78bd'], luzCeu: 1.25, rebate: '#34406f', forcaRebate: 0.42, nevoa: ['#28508f', 22, 140], expo: 1.35, noite: 1 },
  tempestade: { sol: [-3, 7, 2], cor: '#bccbe0', forca: 1.9, ceu: ['#2b374b', '#52647c', '#8496ae'], luzCeu: 1.45, rebate: '#667084', forcaRebate: 0.5, nevoa: ['#5c6a7e', 9, 60], expo: 1.16, noite: 0.5 },
  dentro: { sol: [-4.5, 6, 5.5], cor: '#ffe3b8', forca: 3, ceu: ['#6fb4e8', '#a9d5f2', '#e8f2f2'], luzCeu: 0.95, rebate: '#d8a877', forcaRebate: 0.62, nevoa: ['#e8d8c0', 30, 120], expo: 0.95 },
  /* terror: quase não há sol. Quem mostra as coisas é K.lampada, pouca e com motivo */
  escuro: { sol: [-1, 5, -3], cor: '#a9c4cf', forca: 0.7, ceu: ['#070b0f', '#1b2a30', '#22333a'], luzCeu: 0.9, rebate: '#1d272b', forcaRebate: 0.55, nevoa: ['#0a1014', 6, 24], expo: 1.3, noite: 0.5, rosto: 0.5, pele: 0.5 },
  'dentro-noite': { sol: [-3, 6, 5], cor: '#8fb0ff', forca: 0.85, ceu: ['#0a1030', '#142050', '#2c3a78'], luzCeu: 0.5, rebate: '#8a5c3c', forcaRebate: 0.5, nevoa: ['#1a2044', 24, 90], expo: 1.2, noite: 1 },
};
const VERT = 'varying vec2 u0;void main(){u0=uv;gl_Position=vec4(position.xy,0.,1.);}';
const passe = (frag, uniforms, blending = THREE.NoBlending) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 u0;' + frag, uniforms, depthTest: false, depthWrite: false, blending, transparent: blending !== THREE.NoBlending }));
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
export function criarLuz(palco, { w, h, mapa = 2048 }) {
  const r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  r.setPixelRatio(1); r.setSize(w, h, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping;
  r.debug.onShaderError = (gl, p, vs, fs) => { throw Error('o shader não compilou:\n' + [vs, fs].map(x => gl.getShaderInfoLog(x)).filter(Boolean).join('\n')); };
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, w / h, 0.05, 260);
  const faz = (o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...o }), alvo = faz({ depthBuffer: true, samples: 0, depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType) }), soma = faz({ type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), limpo = faz(), pronto = faz();
  const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.3, 0.6, 1.3); bloom.setSize(w, h);
  const junta = passe('uniform sampler2D a;uniform float k;void main(){gl_FragColor=vec4(min(texture2D(a,u0).rgb,vec3(40.))*k,1.);}', { a: U(null), k: U(1) }, THREE.AdditiveBlending);
  junta.material.blending = THREE.CustomBlending; junta.material.blendSrc = junta.material.blendDst = THREE.OneFactor; junta.material.blendEquation = THREE.AddEquation;
  const copia = passe('uniform sampler2D a;void main(){gl_FragColor=vec4(texture2D(a,u0).rgb,1.);}', { a: U(null) });
  const fim = passe(`uniform sampler2D a;uniform vec2 px;uniform float expo,satur,contraste,vinheta,grao,t,nit,claro;uniform vec3 tinta;
float ig(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 aces(vec3 v){const mat3 i=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777);const mat3 o=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=i*(v/.6);return clamp(o*((v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081)),0.,1.);}
vec3 T(vec2 q){return texture2D(a,q).rgb;}
void main(){vec3 v=T(u0);vec3 m=(T(u0+vec2(px.x,0.))+T(u0-vec2(px.x,0.))+T(u0+vec2(0.,px.y))+T(u0-vec2(0.,px.y)))*.25;v=max(v+clamp(v-m,-.25,.25)*nit,0.);
v=aces(v*expo*tinta);v=mix(v*12.92,1.055*pow(max(v,1e-5),vec3(1./2.4))-.055,step(.0031308,v));
v=(v-.5)*contraste+.5;float l=dot(v,vec3(.2126,.7152,.0722));v=mix(vec3(l),v,satur);
vec2 c=u0-.5;v*=1.-vinheta*smoothstep(.3,.85,length(c*vec2(.85,1.)));v=mix(v,vec3(1.),claro);
v+=(ig(gl_FragCoord.xy+fract(t*7.13)*311.)-.5)*grao;gl_FragColor=vec4(clamp(v,0.,1.),1.);}`, { a: U(null), px: U(new THREE.Vector2(1 / w, 1 / h)), expo: U(1), satur: U(1.16), contraste: U(1.06), vinheta: U(0.2), grao: U(0.022), t: U(0), nit: U(0.35), claro: U(0), tinta: U(new THREE.Vector3(1, 1, 1)) });
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { alto: U(new THREE.Color()), meio: U(new THREE.Color()), baixo: U(new THREE.Color()), noite: U(0), solDir: U(V()), corSol: U(new THREE.Color()) }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform vec3 alto,meio,baixo,solDir,corSol;uniform float noite;float h3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(baixo,meio,smoothstep(0.,.22,y));c=mix(c,alto,smoothstep(.16,.75,y));float s=max(dot(n,normalize(solDir)),0.);c+=corSol*(pow(s,220.)*.8+pow(s,8.)*.1)*(1.-noite);
if(noite>.6){vec3 q=n*70.,g=floor(q);float e=h3(g);if(e>.972){float k=length(fract(q)-.5);c+=vec3(.9,.95,1.)*smoothstep(.16,.02,k)*(.4+1.6*fract(e*91.))*smoothstep(.03,.2,y);}
float lua=smoothstep(.9982,.9986,s);c=mix(c,vec3(1.5,1.46,1.3),lua);c+=vec3(.25,.3,.5)*pow(s,60.)*.5;}gl_FragColor=vec4(c,1.);}` }));
  ceu.userData.tipo = 'ceu'; ceu.frustumCulled = false; cena.add(ceu);
  cena.fog = new THREE.Fog('#fff', 20, 100);
  const dir = (area, mapa) => { const l = new THREE.DirectionalLight('#fff', 1); l.castShadow = true; l.shadow.mapSize.set(mapa, mapa); l.shadow.radius = 1.5; l.shadow.bias = -0.0005; l.shadow.normalBias = 0.025; l.shadow.camera.near = 1; l.shadow.camera.far = 120; l.userData.area = area; cena.add(l, l.target); return l; };
  const sol = dir(1, mapa), luzCeu = dir(1.15, mapa / 2), rebate = new THREE.HemisphereLight('#fff', '#a86', 0.4);
  cena.add(rebate);
  // luz de rosto: fraca, sem sombra, do lado da câmera. Expressão se lê em qualquer hora do dia
  const rostoLuz = new THREE.DirectionalLight('#fff3e2', 0); cena.add(rostoLuz, rostoLuz.target);
  // até quatro lâmpadas de verdade: poste, abajur, objeto de poder. Sem sombra, para caber em computador modesto
  const lampadas = [...Array(4)].map(() => { const l = new THREE.PointLight('#ffb45e', 0, 9, 1.8); cena.add(l); return l; });
  const pmrem = new THREE.PMREMGenerator(r), ambientes = {};
  let H = HORAS.dia, nomeHora = '', usadas = 0;
  function hora(nome, muda) {
    const b = HORAS[nome]; if (!b) throw Error(`hora "${nome}" não existe. Há: ${Object.keys(HORAS).join(', ')}`);
    H = { ...b, ...muda };
    const u = ceu.material.uniforms; u.alto.value.set(H.ceu[0]); u.meio.value.set(H.ceu[1]); u.baixo.value.set(H.ceu[2]); u.noite.value = H.noite || 0; u.solDir.value.set(...H.sol); u.corSol.value.set(H.cor);
    sol.color.set(H.cor); luzCeu.color.set(H.ceu[1]).lerp(new THREE.Color('#fff'), 0.45); rebate.color.set(H.ceu[1]); rebate.groundColor.set(H.rebate); rebate.intensity = H.forcaRebate * 1.5;
    cena.fog.color.set(H.nevoa[0]); cena.fog.near = H.nevoa[1]; cena.fog.far = H.nevoa[2];
    const k = nome + JSON.stringify(muda || '');
    if (!ambientes[k]) { const s = new THREE.Scene(), p = ceu.parent; s.add(ceu); ambientes[k] = pmrem.fromScene(s, 0.03, 0.1, 300).texture; if (p) p.add(ceu); }
    cena.environment = ambientes[k]; cena.environmentIntensity = H.noite ? 0.5 : 0.34;
    PELE.firme.value = H.pele ?? (H.noite === 1 ? 0.35 : H.noite ? 0.6 : 0.85);
    nomeHora = nome; usadas = 0; for (const l of lampadas) l.intensity = 0;
  }
  const lampada = (pos, { cor = '#ffb45e', forca = 9, alcance = 8 } = {}) => { const l = lampadas[usadas++]; if (!l) return null; l.position.set(pos.x ?? pos[0], pos.y ?? pos[1], pos.z ?? pos[2]); l.color.set(cor); l.intensity = forca; l.distance = alcance; return l; };
  const foco = V(); let raioSombra = 9;
  const poeLuz = (l, d, forca) => { const a = raioSombra * l.userData.area, c = l.shadow.camera; l.target.position.copy(foco); l.position.copy(d).normalize().multiplyScalar(50).add(foco); l.intensity = forca; if (c.right !== a) { c.left = c.bottom = -a; c.right = c.top = a; c.updateProjectionMatrix(); } l.target.updateMatrixWorld(); l.updateMatrixWorld(); };
  const onda = criarOnda(r, cena, cam, { w, h, passe, faz }), olho = criarOlho(r, cena, cam);
  /* cada foto chama monta(t) de novo: é o que faz o borrão ser do movimento, e não da tela inteira */
  function fotografar(ctx, { t, fotos = 8, tempos = 4, obturador = 0.45, monta, lerGrade = () => ({}) }) {
    const R = sorteio(Math.round(t * 30) + 7), g1 = R(), g2 = R();
    r.setRenderTarget(soma); r.setClearColor(0, 1); r.clear();
    let antes = -1;
    for (let i = 0; i < fotos; i++) {
      const q = Math.floor((i * Math.min(tempos, fotos)) / fotos);
      if (q !== antes) { monta(t + ((q + 0.5) / Math.min(tempos, fotos) - 0.5) * obturador / 30); antes = q; }
      const a = (halton(i + 1, 2) + g1) % 1, b = (halton(i + 1, 3) + g2) % 1, d = V(...H.sol).normalize(), x = V().crossVectors(d, V(0, 1, 0)).normalize(), y = V().crossVectors(d, x), e = 0.05 * Math.sqrt(a);
      poeLuz(sol, d.addScaledVector(x, e * Math.cos(b * 6.283)).addScaledVector(y, e * Math.sin(b * 6.283)), H.forca);
      const z = 0.3 + 0.7 * a, s = Math.sqrt(1 - z * z); poeLuz(luzCeu, V(s * Math.cos(b * 6.283), z, s * Math.sin(b * 6.283)), H.luzCeu * 1.5);
      cam.setViewOffset(w, h, halton(i + 1, 5) - 0.5, halton(i + 1, 7) - 0.5, w, h);
      ceu.position.copy(cam.position); rostoLuz.position.copy(cam.position).add(V(0, 0.6, 0)); rostoLuz.target.position.copy(foco); rostoLuz.target.updateMatrixWorld(); rostoLuz.intensity = H.rosto ?? (H.noite ? 0.85 : 0.7);
      r.setRenderTarget(alvo); r.render(cena, cam);
      junta.material.uniforms.a.value = onda.passa(alvo, alvo.depthTexture).texture; junta.material.uniforms.k.value = 1 / fotos; r.autoClear = false; r.setRenderTarget(soma); junta.render(r); r.autoClear = true;
    }
    cam.clearViewOffset();
    const grade = lerGrade();
    copia.material.uniforms.a.value = soma.texture; r.setRenderTarget(limpo); copia.render(r);
    bloom.strength = grade.brilho ?? (H.noite ? 0.42 : 0.24); bloom.threshold = grade.limiar ?? 1.35; bloom.render(r, pronto, limpo);
    const u = fim.material.uniforms; u.a.value = limpo.texture; u.expo.value = H.expo * (grade.exposicao ?? 1); u.satur.value = grade.saturacao ?? 1.16; u.contraste.value = grade.contraste ?? 1.06; u.vinheta.value = grade.vinheta ?? 0.2; u.t.value = t; u.claro.value = grade.claro || 0; u.tinta.value.set(...(grade.tinta || [1, 1, 1]));
    r.setRenderTarget(null); fim.render(r);
    ctx.globalCompositeOperation = 'copy'; ctx.drawImage(r.domElement, 0, 0, ctx.canvas.width, ctx.canvas.height); ctx.globalCompositeOperation = 'source-over';
  }
  /* ---- a régua: pinta cada coisa com a cor do que ela é, em 54x96, e conta. É como o código "vê" o plano ---- */
  const LW = 54, LH = 96, mini = new THREE.WebGLRenderTarget(LW, LH), CORES = { ceu: [0, 0, 255], chao: [0, 255, 0], gente: [255, 0, 0], texto: [255, 255, 0], cenario: [0, 0, 0] }, tintas = Object.fromEntries(Object.entries(CORES).map(([k, c]) => [k, new THREE.MeshBasicMaterial({ color: new THREE.Color(...c.map(v => v / 255)), fog: false, side: THREE.DoubleSide })]));
  function medir() {
    const troca = [], tipoDe = o => { for (let p = o; p; p = p.parent) if (p.userData.tipo) return p.userData.tipo; return 'cenario'; };
    cena.traverseVisible(o => { if (!o.isMesh) return; troca.push([o, o.material]); o.material = tintas[tipoDe(o)] || tintas.cenario; });
    ceu.position.copy(cam.position); const som = r.shadowMap.enabled; r.shadowMap.enabled = false; r.setRenderTarget(mini); r.setClearColor(0x0000ff, 1); r.clear(); r.render(cena, cam);
    const b = new Uint8Array(LW * LH * 4); r.readRenderTargetPixels(mini, 0, 0, LW, LH, b); r.setRenderTarget(null); r.shadowMap.enabled = som; for (const [o, m] of troca) o.material = m;
    const n = { ceu: 0, chao: 0, gente: 0, texto: 0, cenario: 0 }, tot = LW * LH, cx = { x0: 1, x1: 0, y0: 1, y1: 0 }, tx = { x0: 1, x1: 0, y0: 1, y1: 0 }, E = new Uint8Array(tot);
    for (let i = 0; i < tot; i++) { const R = b[i * 4] > 127, G = b[i * 4 + 1] > 127, B = b[i * 4 + 2] > 127, k = R && G ? 'texto' : R ? 'gente' : G ? 'chao' : B ? 'ceu' : 'cenario'; n[k]++; E[i] = k === 'chao' ? 1 : 0; const c = k === 'gente' ? cx : k === 'texto' ? tx : null; if (c) { const x = (i % LW) / LW, y = 1 - Math.floor(i / LW) / LH; c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x + 1 / LW); c.y0 = Math.min(c.y0, y - 1 / LH); c.y1 = Math.max(c.y1, y); } }
    return { ...Object.fromEntries(Object.entries(n).map(([k, v]) => [k, +(v / tot).toFixed(3)])), caixaGente: n.gente ? cx : null, caixaTexto: n.texto ? tx : null };
  }
  return { r, cena, cam, onda, olho, hora, lampada, fotografar, medir, get H() { return H; }, get nomeHora() { return nomeHora; }, sombra: (p, raio) => { foco.copy(p); raioSombra = raio; } };
}
