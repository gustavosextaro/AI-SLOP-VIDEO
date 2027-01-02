/* Render por acúmulo: cada quadro é a média de N fotos. Em cada foto mudam um pouco o sol (sombra suave), a direção do céu
   (luz de ambiente com sombra de verdade), o ponto da lente (foco), o pixel (serrilhado) e o instante (borrão de movimento). */
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const V3 = (...a) => new THREE.Vector3(...a);
const vdc = (i, b) => { let r = 0, f = 1 / b; for (; i > 0; i = Math.floor(i / b), f /= b) r += f * (i % b); return r; };
const disco = (u, v) => { const r = Math.sqrt(u), a = v * 6.28318; return [r * Math.cos(a), r * Math.sin(a)]; };
const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const passe = (frag, un, extra = {}) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 vUv;' + frag, uniforms: un, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...extra }));
const U = v => ({ value: v });
let G = null;

export function estudio(palco) {
  if (G) return G;
  const W = Math.round(1080 * palco.escala), H = Math.round(1920 * palco.escala);
  const r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  r.setPixelRatio(1); r.setSize(W, H, false);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  r.toneMapping = THREE.NoToneMapping;
  r.debug.onShaderError = (gl, p, vs, fs) => { throw Error('shader: ' + [vs, fs].map(x => gl.getShaderInfoLog(x)).filter(Boolean).join('\n')); };
  const alvo = (t, d) => new THREE.WebGLRenderTarget(W, H, { type: t, depthBuffer: d, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  r.getContext().getExtension('EXT_float_blend'); r.getContext().getExtension('OES_texture_float_linear');
  const foto = alvo(THREE.HalfFloatType, true); foto.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); const soma = alvo(THREE.FloatType, false), media = alvo(THREE.HalfFloatType, false), brilhoRT = alvo(THREE.HalfFloatType, false);
  const espelho = new THREE.WebGLRenderTarget(W >> 1, H >> 1, { type: THREE.HalfFloatType });
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.4, 0.6, 1); bloom.setSize(W, H);
  const somar = passe('uniform sampler2D c;uniform float k;void main(){vec3 v=texture2D(c,vUv).rgb;if(any(isnan(v)))v=vec3(0.);gl_FragColor=vec4(min(v,vec3(14.))*k,1.);}', { c: U(foto.texture), k: U(1) }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true });
  const copia = passe('uniform sampler2D c;void main(){gl_FragColor=texture2D(c,vUv);}', { c: U(soma.texture) });
  const final = passe(`uniform sampler2D c;uniform float expo,contraste,satur,temp,vinheta,grao,t,nitidez;uniform vec3 sombras,luzes;uniform vec2 px;
float hs(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 aces(vec3 v){const mat3 i=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777);const mat3 o=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=i*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return clamp(o*(a/b),0.,1.);}
void main(){vec3 v=texture2D(c,vUv).rgb;
vec3 m=(texture2D(c,vUv+vec2(px.x,0.)).rgb+texture2D(c,vUv-vec2(px.x,0.)).rgb+texture2D(c,vUv+vec2(0.,px.y)).rgb+texture2D(c,vUv-vec2(0.,px.y)).rgb)*.25;v=max(v+clamp(v-m,-.2,.2)*nitidez,0.);
v*=expo*1.5;v*=vec3(1.+temp*.14,1.,1.-temp*.14);v=aces(v);
v=mix(v*12.92,1.055*pow(max(v,1e-5),vec3(1./2.4))-.055,step(.0031308,v));
float l=dot(v,vec3(.2126,.7152,.0722));v+=sombras*(1.-l)*(1.-l)+luzes*l*l;
v=(v-.5)*contraste+.5;l=dot(v,vec3(.2126,.7152,.0722));v=mix(vec3(l),v,satur);
vec2 q=vUv-.5;v*=1.-vinheta*smoothstep(.2,.85,length(q*vec2(.9,1.)));
v+=(hs(gl_FragCoord.xy+fract(t*7.13)*vec2(311.,173.))-.5)*grao;gl_FragColor=vec4(clamp(v,0.,1.),1.);}`,
    { c: U(brilhoRT.texture), expo: U(1), contraste: U(1), satur: U(1), temp: U(0), vinheta: U(0), grao: U(0), t: U(0), nitidez: U(0), sombras: U(V3()), luzes: U(V3()), px: U(new THREE.Vector2(1 / W, 1 / H)) });
  /* fecha os vãos do desfoque: poucas fotos deixam cópias; cada ponto fora de foco é borrado no tamanho do vão entre elas */
  const vaos = passe(`uniform sampler2D c,d;uniform vec2 px;uniform float foco,ab,perto,longe;
float z(vec2 u){float q=texture2D(d,u).x;return perto*longe/(longe-q*(longe-perto));}
float raio(float v){return min(.026/px.x,ab*abs(1./v-1./foco));}
void main(){float r0=raio(z(vUv));vec3 s=texture2D(c,vUv).rgb;float w=1.;
if(r0>.5)for(int i=1;i<34;i++){float f=float(i),a=f*2.39996,q=sqrt(f/34.)*r0;vec2 u=vUv+vec2(cos(a),sin(a))*q*px;float r1=raio(z(u)),k=smoothstep(q*.45,q*.9,r1+.4);s+=min(texture2D(c,u).rgb,vec3(9.))*k;w+=k;}
gl_FragColor=vec4(s/w,1.);}`, { c: U(null), d: U(foto.depthTexture), px: U(new THREE.Vector2(1 / W, 1 / H)), foco: U(5), ab: U(0), perto: U(0.05), longe: U(400) });
  const media2 = alvo(THREE.HalfFloatType, false);
  const pmrem = new THREE.PMREMGenerator(r);
  return (G = { r, W, H, foto, soma, media, brilhoRT, espelho, bloom, somar, copia, vaos, media2, final, pmrem, passe, q: (p, rt, un) => { for (const k in un) p.material.uniforms[k].value = un[k]; r.setRenderTarget(rt); p.render(r); } });
}

/* um mundo: cena + câmera + luzes. Tudo o que está em m.clima e m.lente pode mudar a cada quadro */
export function criarMundo(palco, { sombraSol = 2048, spots = 0 } = {}) {
  const E = estudio(palco), cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 9 / 16, 0.05, 400);
  const dir = (tam, raio) => {
    const l = new THREE.DirectionalLight('#fff', 1); l.castShadow = true; l.shadow.mapSize.set(tam, tam); l.shadow.radius = raio; l.shadow.bias = -0.0003; l.shadow.normalBias = 0.012; cena.add(l, l.target); return l;
  };
  const sol = dir(sombraSol, 1), ceu = dir(1024, 2.5), focos = [...Array(spots)].map(() => {
    const s = new THREE.SpotLight('#fff', 1, 0, 1.2, 0.9, 2); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.radius = 4; s.shadow.bias = -0.0006; s.shadow.normalBias = 0.015; s.shadow.camera.near = 0.12; cena.add(s, s.target); return s;
  });
  const M = {
    THREE, cena, cam, sol, ceu, E,
    clima: {
      sol: { de: [-6, 7, 5], cor: '#ffd9a8', forca: 4.2, tam: 0.05 },
      ceu: { alto: '#7fb0e8', meio: '#dfe6ee', forca: 0.55 }, chao: { cor: '#b98a63', forca: 0.4 },
      fundo: null, nevoa: null, area: 6, centro: [0, 1, 0], reflexo: 0.35,
    },
    lampadas: [], // {pos, para, cor, forca, abre, tam}
    lente: { fov: 35, foco: null, abertura: 0, amostras: 0 },
    foto: { expo: 1, contraste: 1.05, satur: 1.08, temp: 0, vinheta: 0.28, grao: 0.03, nitidez: 0.25, sombras: [0, 0, 0], luzes: [0, 0, 0], brilho: { forca: 0.16, raio: 0.6, limiar: 1 } },
    chaoEspelho: null,
    olhar(pos, alvo, giro = 0) { M.pos = pos; M.alvo = alvo; M.giro = giro; },
    reflexos(fn) { const s = new THREE.Scene(); fn(s); cena.environment = E.pmrem.fromScene(s, 0.04, 0.1, 100).texture; },
    /* pose(t) põe tudo no instante t; é chamada algumas vezes por quadro para o borrão */
    async render(t, pose, { amostras, passosTempo = 6, obturador = 0.45 } = {}) {
      if (E.r.getContext().isContextLost()) throw Error('a placa de vídeo perdeu o contexto (memória): use --jobs 1'); const { r, W, H } = E, N = amostras || M.lente.amostras || (palco.escala <= 0.5 ? 14 : palco.escala < 1 ? 20 : 40), T = Math.min(passosTempo, N), C = M.clima, F = M.foto;
      const cs = new THREE.Color(), a = new THREE.Color(C.ceu.alto), b = new THREE.Color(C.ceu.meio), g = new THREE.Color(C.chao.cor), h = new THREE.Color(C.sol.cor);
      r.setRenderTarget(E.soma); r.setClearColor(0, 0); r.clear();
      const sup = Math.max(1, Math.round(N * 0.72)); let passo = -1;
      const dt = obturador / 30;
      for (let i = 0; i < N; i++) {
        const k = Math.floor((i * T) / N);
        if (k !== passo) { passo = k; await pose(t + ((k + 0.5) / T - 0.5) * dt); cena.updateMatrixWorld(true); }
        const centro = V3(...C.centro), R = C.area;
        const poeDir = (l, d, area) => { const c = l.shadow.camera; l.position.copy(centro).addScaledVector(d, area * 3); l.target.position.copy(centro); if (c.right !== area) { c.left = c.bottom = -area; c.right = c.top = area; c.near = 0.1; c.far = area * 7; c.updateProjectionMatrix(); } };
        // sol
        const [sx, sy] = disco((i + 0.5) / N, vdc(i, 2)), ds = V3(...C.sol.de).normalize(), lado = V3(0, 1, 0.01).cross(ds).normalize(), cima = ds.clone().cross(lado);
        poeDir(sol, ds.addScaledVector(lado, sx * C.sol.tam).addScaledVector(cima, sy * C.sol.tam).normalize(), C.areaSol || R);
        sol.color.copy(h); sol.intensity = C.sol.forca; sol.castShadow = C.sol.forca > 0.001;
        // céu: a ordem é embaralhada para não casar com o tempo
        const j = (i * 17) % N, cimaH = j < sup, u = cimaH ? (j + 0.5) / sup : (j - sup + 0.5) / (N - sup), fi = j * 2.399963 + 0.7;
        const y = cimaH ? 0.02 + 0.98 * u : -(0.05 + 0.95 * u), q = Math.sqrt(1 - y * y), pdf = (cimaH ? sup : N - sup) / N;
        const d = V3(Math.cos(fi) * q, y, Math.sin(fi) * q);
        poeDir(ceu, d, R);
        if (cimaH) cs.copy(b).lerp(a, Math.pow(u, 0.6)).multiplyScalar(C.ceu.forca); else cs.copy(g).multiplyScalar(C.chao.forca);
        if (C.lado) C.lado(d, cs);
        ceu.color.copy(cs); ceu.intensity = (2 * Math.PI) / pdf;
        // lâmpadas: duas por foto, sorteadas em rodízio
        focos.forEach((s, n) => {
          const L = M.lampadas.filter(l => l.forca > 0); if (!L.length) { s.intensity = 0; return; }
          const l = L[(i * focos.length + n) % L.length], [ox, oy] = disco(vdc(i, 3), vdc(i, 5)), z = l.tam || 0.06;
          s.position.set(l.pos[0] + ox * z, l.pos[1] + oy * z, l.pos[2] + (vdc(i, 7) - 0.5) * z);
          s.target.position.set(...(l.para || [l.pos[0], l.pos[1] - 1, l.pos[2]]));
          s.color.set(l.cor || '#ffb060'); s.angle = l.abre || 1.25; s.penumbra = 0.95; s.distance = l.alcance || 0; s.shadow.camera.far = l.alcance || 14;
          s.intensity = (l.forca * L.length) / focos.length;
        });
        // câmera
        cam.fov = M.lente.fov; cam.position.set(...M.pos); cam.up.set(Math.sin(M.giro), Math.cos(M.giro), 0); cam.lookAt(...M.alvo); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        const P = cam.projectionMatrix.elements;
        if (M.lente.abertura && N > 1) {
          const f = Array.isArray(M.lente.foco) ? V3(...M.lente.foco) : M.lente.foco, dist = f && f.isVector3 ? Math.max(0.05, -f.clone().applyMatrix4(cam.matrixWorldInverse).z) : f || 5;
          const [lx, ly] = disco(vdc(i + 1, 3), vdc(i + 1, 2)), dx = lx * M.lente.abertura, dy = ly * M.lente.abertura;
          cam.translateX(dx); cam.translateY(dy); cam.updateMatrixWorld();
          P[8] -= (P[0] * dx) / dist; P[9] -= (P[5] * dy) / dist;
        }
        P[8] += ((vdc(i + 1, 2) - 0.5) * 2.2) / W; P[9] += ((vdc(i + 1, 3) - 0.5) * 2.2) / H; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
        cena.background = C.fundo ? (C.fundo.isTexture ? C.fundo : new THREE.Color(C.fundo)) : null;
        cena.fog = C.nevoa ? (M._nev = M._nev || new THREE.Fog('#fff', 1, 2)) : null;
        if (cena.fog) { cena.fog.color.set(C.nevoa.cor); cena.fog.near = C.nevoa.de; cena.fog.far = C.nevoa.ate; }
        cena.environmentIntensity = C.reflexo;
        if (M.chaoEspelho) espelhar(M, E, i, N);
        r.setRenderTarget(E.foto); r.setClearColor(0, 1); r.clear(); r.render(cena, cam);
        r.autoClear = false; E.q(E.somar, E.soma, { c: E.foto.texture, k: 1 / N }); r.autoClear = true;
        if (i % 6 === 5) await new Promise(ok => { const gl = r.getContext(), s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); const c = new MessageChannel(); const ve = () => (gl.getSyncParameter(s, gl.SYNC_STATUS) === gl.SIGNALED ? (gl.deleteSync(s), ok()) : c.port2.postMessage(0)); c.port1.onmessage = ve; c.port2.postMessage(0); });
      }
      E.q(E.copia, E.media, { c: E.soma.texture });
      if (M.lente.abertura && N > 1) { const f = Array.isArray(M.lente.foco) ? V3(...M.lente.foco) : M.lente.foco, dist = f && f.isVector3 ? Math.max(0.05, -f.clone().applyMatrix4(cam.matrixWorldInverse).z) : f || 5, ab = (M.lente.abertura * cam.projectionMatrix.elements[0] * W * 0.5 * 1.7) / Math.sqrt(N); for (const q of [1, 0.55]) { E.q(E.vaos, E.media2, { c: E.media.texture, foco: dist, ab: ab * q, perto: cam.near, longe: cam.far }); E.q(E.copia, E.media, { c: E.media2.texture }); } }
      Object.assign(E.bloom, { strength: F.brilho.forca, radius: F.brilho.raio, threshold: F.brilho.limiar });
      E.bloom.render(r, E.brilhoRT, E.media);
      r.setRenderTarget(null);
      E.q(E.final, null, { c: F.brilho.forca > 0 ? E.media.texture : E.media.texture, expo: F.expo, contraste: F.contraste, satur: F.satur, temp: F.temp, vinheta: F.vinheta, grao: F.grao, t, nitidez: F.nitidez, sombras: V3(...F.sombras), luzes: V3(...F.luzes) });
      return r.domElement;
    },
  };
  return M;
}

function espelhar(M, E, i, N) {
  const { r } = E, m = M.chaoEspelho, c = (M._ce = M._ce || new THREE.PerspectiveCamera()), cam = M.cam, y0 = m.userData.y || 0;
  const p = cam.position, f = V3(0, 0, -1).applyQuaternion(cam.quaternion).add(p), u = V3(0, 1, 0).applyQuaternion(cam.quaternion);
  c.position.set(p.x, 2 * y0 - p.y, p.z); c.up.set(-u.x, u.y, -u.z); c.lookAt(f.x, 2 * y0 - f.y, f.z);
  c.near = cam.near; c.far = cam.far; c.updateMatrixWorld();
  c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrix.elements[8] *= -1; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  const X = m.userData.un; X.mEsp.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  X.tEsp.value = E.espelho.texture; X.sorteio.value.set(vdc(i + 1, 2) - 0.5, vdc(i + 1, 3) - 0.5);
  m.visible = false; const cl = r.clippingPlanes, au = r.shadowMap.autoUpdate; r.clippingPlanes = [new THREE.Plane(V3(0, 1, 0), -y0 - 0.001)];
  r.setRenderTarget(E.espelho); r.setClearColor(0, 1); r.clear(); r.render(M.cena, c); r.clippingPlanes = cl; m.visible = true; r.shadowMap.autoUpdate = au;
}
/* material de chão molhado: reflexo de verdade, borrado pelo sorteio de cada foto, só onde a máscara deixa */
export function molhado(mat, { forca = 1, mascara = 'smoothstep(.42,.6,poca(vMundo.xz))', aspereza = 0.03 } = {}) {
  const un = { mEsp: U(new THREE.Matrix4()), tEsp: U(null), sorteio: U(new THREE.Vector2()), forcaEsp: U(forca), tempoEsp: U(0) };
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, un);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mEsp;varying vec4 vEsp;varying vec3 vMundo;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wEsp=modelMatrix*vec4(transformed,1.);vMundo=wEsp.xyz;vEsp=mEsp*wEsp;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tEsp;uniform vec2 sorteio;uniform float forcaEsp,tempoEsp;varying vec4 vEsp;varying vec3 vMundo;
float hP(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nP(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hP(i),hP(i+vec2(1,0)),f.x),mix(hP(i+vec2(0,1)),hP(i+vec2(1,1)),f.x),f.y);}
float poca(vec2 p){return nP(p*.55)*.6+nP(p*1.3+7.)*.3+nP(p*4.+3.)*.1;}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat agua=' + mascara + ';diffuseColor.rgb*=mix(.62,.3,agua);roughnessFactor=mix(.55,.12,agua);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec3 nCheio=normal;normal=normalize(mix(normal,normalize(vNormal),agua*.93));')
      .replace('#include <opaque_fragment>', `vec3 dN=nCheio-normalize(vNormal);
vec2 uvE=vEsp.xy/vEsp.w+dN.xy*mix(.05,.004,agua)+sorteio*mix(vec2(${(aspereza * 1.4).toFixed(4)},${(aspereza * 4).toFixed(4)}),vec2(.002,.012),agua);
float fr=pow(1.-clamp(dot(normalize(vViewPosition),normalize(vNormal)),0.,1.),3.);
outgoingLight+=texture2D(tEsp,uvE).rgb*forcaEsp*mix(.10+.35*fr,.38+.55*fr,agua);
#include <opaque_fragment>`);
  };
  return un;
}
export { V3, vdc, disco };
