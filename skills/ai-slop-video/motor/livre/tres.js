/* Three.js com acabamento de câmera: luz de estúdio, sombra, oclusão, foco, brilho, raios de luz, curva de filme e grão.
   Um só contexto WebGL por página, dividido entre todas as cenas: cada palco copia o resultado para a sua tela. */
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
import { Font } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { glsl } from './ruido.js';
import { mundo } from './mundo.js';

let R = null;
const alvos = new Map(),
  VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  passe = (frag, uniforms, extra = {}) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 vUv;' + frag, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...extra })),
  U = v => ({ value: v });

function motor(escala) {
  if (R) return R;
  const r = new THREE.WebGLRenderer({ antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  r.setPixelRatio(1);
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  r.toneMapping = THREE.NoToneMapping;
  r.debug.onShaderError = (gl, prog, vs, fs) => {
    const s = [vs, fs].map(x => gl.getShaderInfoLog(x)).filter(Boolean).join('\n');
    throw Error('o shader não compilou:\n' + s);
  };
  return (R = { r, escala, pmrem: new THREE.PMREMGenerator(r) });
}
function alvosDe(w, h, sem) {
  const k = `${w}x${h}${sem ? 's' : ''}`;
  if (alvos.has(k)) return alvos.get(k);
  const hf = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false },
    cena = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: sem ? 0 : 4 });
  cena.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
  const A = { cena, a: new THREE.WebGLRenderTarget(w, h, hf), b: new THREE.WebGLRenderTarget(w, h, hf), ao: new THREE.WebGLRenderTarget(w >> 1, h >> 1, { depthBuffer: false }), ao2: new THREE.WebGLRenderTarget(w >> 1, h >> 1, { depthBuffer: false }), raio: new THREE.WebGLRenderTarget(w >> 1, h >> 1, hf) };
  A.brilho = new UnrealBloomPass(new THREE.Vector2(w, h), 1, 0.5, 1);
  A.brilho.setSize(w, h);
  alvos.set(k, A);
  return A;
}
const PROF = `uniform sampler2D prof;uniform float perto,longe;uniform mat4 pinv;
float zv(vec2 uv){float d=texture2D(prof,uv).x*2.-1.;return 2.*perto*longe/(longe+perto-d*(longe-perto));}
vec3 pv(vec2 uv){vec4 p=pinv*vec4(uv*2.-1.,texture2D(prof,uv).x*2.-1.,1.);return p.xyz/p.w;}`;
const ruidoIg = 'float ig(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
let P;
const passes = () => (P = P || {
  ao: passe(`${PROF}${ruidoIg}uniform float raio,aspecto,foc;
void main(){vec3 p=pv(vUv);if(texture2D(prof,vUv).x>.99999){gl_FragColor=vec4(1.);return;}
vec3 n=normalize(cross(dFdx(p),dFdy(p)));float o=0.,g=ig(gl_FragCoord.xy)*6.2831;float rs=raio*foc/-p.z*.5;
for(int i=0;i<20;i++){float f=(float(i)+.5)/20.;float a=float(i)*2.39996+g;vec2 q=vUv+vec2(cos(a)/aspecto,sin(a))*rs*sqrt(f);
vec3 v=pv(q)-p;float d=length(v);o+=max(0.,dot(n,v/max(d,1e-4))-.12)*smoothstep(raio*1.6,0.,d);}
gl_FragColor=vec4(vec3(clamp(1.-o/20.*2.6,0.,1.)),1.);}`, { prof: U(null), perto: U(0), longe: U(0), pinv: U(new THREE.Matrix4()), raio: U(0.5), aspecto: U(1), foc: U(1) }),
  aoSuave: passe(`${PROF}uniform sampler2D mapa;uniform vec2 px;
void main(){float z=zv(vUv),s=0.,w=0.;for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){vec2 q=vUv+vec2(x,y)*px;float k=exp(-abs(zv(q)-z)/z*60.);s+=texture2D(mapa,q).x*k;w+=k;}gl_FragColor=vec4(vec3(s/max(w,1e-4)),1.);}`, { mapa: U(null), prof: U(null), perto: U(0), longe: U(0), pinv: U(new THREE.Matrix4()), px: U(new THREE.Vector2()) }),
  aoAplica: passe('uniform sampler2D cor,ao;uniform float forca;void main(){vec4 c=texture2D(cor,vUv);float a=mix(1.,texture2D(ao,vUv).x,forca);gl_FragColor=vec4(c.rgb*mix(vec3(a),vec3(1.),clamp(dot(c.rgb,vec3(.33))-1.,0.,1.)),c.a);}', { cor: U(null), ao: U(null), forca: U(1) }),
  /* foco: disco em ângulo áureo; o que está nítido não vaza para o fundo desfocado */
  foco: passe(`${PROF}${ruidoIg}uniform sampler2D cor;uniform float foco,abertura,maxr,aspecto;uniform vec2 px;
float coc(float z){return clamp(abs(1./foco-1./z)*abertura,0.,1.)*maxr;}
void main(){float z=zv(vUv),tam=coc(z);vec4 s=texture2D(cor,vUv);float t=1.;float g=ig(gl_FragCoord.xy)*6.2831;
for(int i=1;i<72;i++){float r=sqrt(float(i)/72.)*maxr;float a=float(i)*2.39996+g;vec2 q=vUv+vec2(cos(a),sin(a))*px*r;vec4 c=texture2D(cor,q);c.rgb=min(c.rgb,vec3(24.));
float zq=zv(q),cq=coc(zq);if(zq>z)cq=clamp(cq,0.,tam*2.);float m=smoothstep(r-.75,r+.75,cq);s+=mix(s/t,c,m);t+=1.;}
gl_FragColor=s/t;}`, { cor: U(null), prof: U(null), perto: U(0), longe: U(0), pinv: U(new THREE.Matrix4()), foco: U(5), abertura: U(1), maxr: U(20), aspecto: U(1), px: U(new THREE.Vector2()) }),
  raios: passe(`${ruidoIg}uniform sampler2D cor;uniform vec2 pos;uniform float alcance,limiar;
void main(){vec2 d=(pos-vUv)/48.*alcance;vec2 q=vUv+d*ig(gl_FragCoord.xy);vec3 s=vec3(0.);float w=1.;for(int i=0;i<48;i++){vec3 c=min(texture2D(cor,q).rgb,vec3(8.));s+=max(c-limiar,0.)*w;w*=.965;q+=d;}gl_FragColor=vec4(s/48.,1.);}`, { cor: U(null), pos: U(new THREE.Vector2()), alcance: U(1), limiar: U(0.8) }),
  final: passe(`${ruidoIg}uniform sampler2D cor,raio;uniform float expo,contraste,satur,temp,vinheta,grao,aberr,forcaRaio,t,aspecto,nitidez;uniform int curva;uniform vec3 baixas,medias,altas,corRaio;uniform vec2 px;uniform bool transp;
vec3 aces(vec3 v){const mat3 i=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777);const mat3 o=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=i*(v/.6);vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return clamp(o*(a/b),0.,1.);}
vec3 agx(vec3 v){const mat3 m=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);const mat3 n=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
v=m*max(v,0.);v=clamp((log2(max(v,1e-10))+12.47393)/16.5,0.,1.);vec3 x2=v*v,x4=x2*x2;v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;return pow(max(n*v,0.),vec3(2.2));}
vec3 le(vec2 q){return texture2D(cor,q).rgb;}
void main(){vec2 c=vUv-.5;vec3 v;float a=texture2D(cor,vUv).a;
if(aberr>0.){vec2 d=c*dot(c,c)*aberr*.04;v=vec3(le(vUv+d).r,le(vUv).g,le(vUv-d).b);}else v=le(vUv);
if(nitidez>0.){vec3 m=(le(vUv+vec2(px.x,0.))+le(vUv-vec2(px.x,0.))+le(vUv+vec2(0.,px.y))+le(vUv-vec2(0.,px.y)))*.25;v=max(v+(v-m)*nitidez,0.);}
vec3 rr=texture2D(raio,vUv).rgb*corRaio*forcaRaio;v+=rr;v*=expo;v*=vec3(1.+temp*.16,1.,1.-temp*.16);
if(curva==1)v=aces(v);else if(curva==2)v=agx(v);else if(curva==3)v=v/(1.+max(max(v.r,v.g),v.b)*.35)*1.18;
v=clamp(v,0.,1.);v=mix(v*12.92,1.055*pow(max(v,1e-5),vec3(1./2.4))-.055,step(.0031308,v));
v=v+baixas*(1.-v)*(1.-v);v=pow(max(v,0.),1./max(medias,.01))*altas;
v=(v-.5)*contraste+.5;float l=dot(v,vec3(.2126,.7152,.0722));v=mix(vec3(l),v,satur);
v*=1.-vinheta*smoothstep(.25,.95,length(c*vec2(1.,1./max(aspecto,.4)*.62))*1.35);
float g=ig(gl_FragCoord.xy+fract(t*7.13)*vec2(311.,173.))+ig(gl_FragCoord.yx+fract(t*3.77)*vec2(97.,421.))-1.;
v+=g*grao*(.35+.65*(1.-abs(l*2.-1.)));v+=(ig(gl_FragCoord.xy)-.5)/255.;v=clamp(v,0.,1.);
if(transp){a=clamp(max(a,max(rr.r,max(rr.g,rr.b))),0.,1.);gl_FragColor=vec4(v*a,a);}else gl_FragColor=vec4(v,1.);}`, { cor: U(null), raio: U(null), expo: U(1), contraste: U(1), satur: U(1), temp: U(0), vinheta: U(0), grao: U(0), aberr: U(0), forcaRaio: U(0), t: U(0), aspecto: U(1), nitidez: U(0), curva: U(1), baixas: U(new THREE.Vector3()), medias: U(new THREE.Vector3(1, 1, 1)), altas: U(new THREE.Vector3(1, 1, 1)), corRaio: U(new THREE.Color()), px: U(new THREE.Vector2()), transp: U(false) }),
});

/* ---- palco.tres(raiz, opções) ---- */
export async function tres(palco, raiz, o = {}) {
  const { r, pmrem, escala } = motor(palco.escala),
    lw = o.w || palco.W,
    lh = o.h || palco.H,
    w = Math.round(lw * escala),
    h = Math.round(lh * escala),
    ctx = palco.tela(raiz, { w, h, opaca: !o.transparente }),
    tela = ctx.canvas,
    cena = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(o.lente || 35, lw / lh, o.perto || 0.1, o.longe || 100);
  if (o.w || o.h) tela.style.cssText = `position:absolute;inset:auto;left:${o.x || 0}px;top:${o.y || 0}px;width:${lw}px;height:${lh}px`;
  camera.position.set(0, 0, 6);
  if (o.fundo) cena.background = new THREE.Color(o.fundo);
  const T = {
    THREE, cena, camera, tela, renderer: r,
    /* tudo aqui pode mudar a cada quadro */
    foto: { exposicao: 1, curva: 'aces', contraste: 1.04, saturacao: 1.08, temperatura: 0, baixas: [0, 0, 0], medias: [1, 1, 1], altas: [1, 1, 1], vinheta: 0.25, grao: 0.035, aberracao: 0, nitidez: 0, brilho: null, foco: null, oclusao: { forca: 0.8, raio: 0.5 }, raios: null, ...o.foto },
    /* luz de estúdio: caixas de luz que aparecem refletidas nos materiais. fundo = [alto, horizonte, baixo] */
    estudio({ fundo = ['#30343c', '#15171c', '#08090b'], luzes = [], forca = 1, desfoque = 0 } = {}) {
      const s = new THREE.Scene(),
        cs = fundo.map(c => new THREE.Color(c)),
        g = new THREE.SphereGeometry(40, 32, 24),
        k = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < k.length / 3; i++) {
        const y = g.attributes.position.getY(i) / 40, c = y > 0 ? cs[1].clone().lerp(cs[0], y) : cs[1].clone().lerp(cs[2], -y);
        c.toArray(k, i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(k, 3));
      s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
      for (const l of luzes) {
        const m = new THREE.Mesh(l.redonda ? new THREE.CircleGeometry((l.tam || [4])[0] / 2, 48) : new THREE.PlaneGeometry(...(l.tam || [4, 4])), new THREE.MeshBasicMaterial({ color: new THREE.Color(l.cor || '#fff').multiplyScalar(l.forca === undefined ? 5 : l.forca), side: THREE.DoubleSide }));
        m.position.set(...l.pos);
        m.lookAt(...(l.para || [0, 0, 0]));
        s.add(m);
      }
      const rt = pmrem.fromScene(s, desfoque, 0.1, 100);
      cena.environment = rt.texture;
      cena.environmentIntensity = forca;
      return rt.texture;
    },
    /* sol ou refletor com sombra já afinada. area = metade do espaço que recebe sombra */
    luz({ pos = [4, 7, 5], para = [0, 0, 0], cor = '#fff', forca = 3, area = 5, suave = 4, cone = 0, sombra = true, mapa = 2048 } = {}) {
      const l = cone ? new THREE.SpotLight(cor, forca, 0, cone, 0.6, 1.5) : new THREE.DirectionalLight(cor, forca);
      l.position.set(...pos);
      l.target.position.set(...para);
      cena.add(l, l.target);
      if (sombra) {
        l.castShadow = true;
        l.shadow.mapSize.set(mapa, mapa);
        l.shadow.radius = suave;
        l.shadow.bias = -0.0004;
        l.shadow.normalBias = 0.02;
        const c = l.shadow.camera;
        c.near = 0.2;
        c.far = 60;
        if (!cone) (c.left = c.bottom = -area), (c.right = c.top = area);
        c.updateProjectionMatrix();
      }
      return l;
    },
    malha(geo, mat, pai = cena) {
      if (geo.attributes.color && !mat.vertexColors) (mat = mat.clone()).vertexColors = true; // peças de T.fundir
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = m.receiveShadow = true;
      if (pai) pai.add(m);
      return m;
    },
    textura(canvas, { cor = true, repete = null } = {}, desenho, op) {
      if (typeof canvas === 'number') {
        // forma curta: T.textura(largura, altura, (g, w, h) => {...}, { cor, repete })
        const w = canvas, h = arguments[1];
        canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        desenho(canvas.getContext('2d'), w, h);
        return T.textura(canvas, op);
      }
      if (!(canvas instanceof HTMLCanvasElement || canvas instanceof HTMLImageElement || canvas instanceof OffscreenCanvas || canvas instanceof ImageBitmap)) throw Error('T.textura espera um canvas ou uma imagem, ou (largura, altura, g => {...})');
      const t = new THREE.CanvasTexture(canvas);
      t.colorSpace = cor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = 8;
      if (repete) (t.wrapS = t.wrapT = THREE.RepeatWrapping), t.repeat.set(...repete);
      return t;
    },
    olhar(pos, alvo, giro = 0) {
      camera.position.set(...pos);
      camera.up.set(Math.sin(giro), Math.cos(giro), 0);
      camera.lookAt(...alvo);
    },
    render(c) {
      const f = T.foto, A = alvosDe(w, h, o.semSerrilhado === false), Q = passes(), asp = w / h;
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      const poe = (p, alvo, v) => {
        for (const [k, x] of Object.entries(v)) p.material.uniforms[k].value = x;
        r.setRenderTarget(alvo);
        p.render(r);
      };
      r.setClearColor(0x000000, o.transparente ? 0 : 1);
      r.setRenderTarget(A.cena);
      r.clear();
      r.render(cena, camera);
      const lentes = { prof: A.cena.depthTexture, perto: camera.near, longe: camera.far, pinv: camera.projectionMatrixInverse };
      let cor = A.cena, livre = A.a;
      const troca = () => ([cor, livre] = [livre, livre === A.a ? A.b : A.a]);
      if (f.oclusao && f.oclusao.forca > 0 && camera.isPerspectiveCamera) {
        poe(Q.ao, A.ao, { ...lentes, raio: f.oclusao.raio || 0.5, aspecto: asp, foc: 1 / Math.tan((camera.fov * Math.PI) / 360) });
        poe(Q.aoSuave, A.ao2, { ...lentes, mapa: A.ao.texture, px: new THREE.Vector2(2 / w, 2 / h) });
        poe(Q.aoAplica, livre, { cor: cor.texture, ao: A.ao2.texture, forca: f.oclusao.forca });
        troca();
      }
      if (f.foco && camera.isPerspectiveCamera) {
        const d = f.foco.alvo ? new THREE.Vector3(...(f.foco.alvo.isObject3D ? f.foco.alvo.getWorldPosition(new THREE.Vector3()).toArray() : f.foco.alvo)).applyMatrix4(camera.matrixWorldInverse).z * -1 : f.foco.distancia;
        poe(Q.foco, livre, { ...lentes, cor: cor.texture, foco: Math.max(d, camera.near), abertura: (f.foco.abertura === undefined ? 1 : f.foco.abertura) * d, maxr: (f.foco.maximo || 26) * escala, px: new THREE.Vector2(1 / w, 1 / h) });
        troca();
      }
      if (cor === A.cena) poe(Q.aoAplica, livre, { cor: cor.texture, ao: A.ao2.texture, forca: 0 }), troca();
      if (f.raios) {
        const q = new THREE.Vector3(...(f.raios.pos || [0, 3, -5])).project(camera);
        poe(Q.raios, A.raio, { cor: cor.texture, pos: new THREE.Vector2(q.x / 2 + 0.5, q.y / 2 + 0.5), alcance: f.raios.alcance || 0.9, limiar: f.raios.limiar === undefined ? 0.6 : f.raios.limiar });
      }
      if (f.brilho) {
        A.brilho.strength = f.brilho.forca === undefined ? 0.4 : f.brilho.forca;
        A.brilho.radius = f.brilho.raio === undefined ? 0.6 : f.brilho.raio;
        A.brilho.threshold = f.brilho.limiar === undefined ? 1 : f.brilho.limiar;
        A.brilho.render(r, livre, cor);
      }
      r.setRenderTarget(null);
      r.setSize(w, h, false);
      const v3 = a => new THREE.Vector3(...a);
      poe(Q.final, null, { cor: cor.texture, raio: A.raio.texture, expo: f.exposicao, contraste: f.contraste, satur: f.saturacao, temp: f.temperatura, vinheta: f.vinheta, grao: f.grao, aberr: f.aberracao, nitidez: f.nitidez, forcaRaio: f.raios ? (f.raios.forca === undefined ? 1 : f.raios.forca) : 0, corRaio: new THREE.Color((f.raios && f.raios.cor) || '#fff'), t: c ? c.t : 0, aspecto: asp, curva: { nenhuma: 0, aces: 1, agx: 2, neutra: 3 }[f.curva], baixas: v3(f.baixas), medias: v3(f.medias), altas: v3(f.altas), px: new THREE.Vector2(1 / w, 1 / h), transp: !!o.transparente });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'copy';
      ctx.drawImage(r.domElement, 0, 0);
    },
  };
  return Object.assign(T, mundo(palco, T));
}

/* ---- palco.shader(raiz, { frag, dados }) : tela inteira calculada por pixel ----
   frag define: vec4 cor(vec2 uv, vec2 p)   uv de 0 a 1 (y para cima) · p centrado, altura de -1 a 1 · t em segundos */
export async function shader(palco, raiz, { frag, dados = {}, w: lw = palco.W, h: lh = palco.H, transparente = false, escala: q = 1, css = '' }) {
  const { r, escala } = motor(palco.escala),
    w = Math.round(lw * escala * q),
    h = Math.round(lh * escala * q),
    ctx = palco.tela(raiz, { w, h, opaca: !transparente }),
    conv = v => (v instanceof HTMLCanvasElement || v instanceof HTMLImageElement ? Object.assign(new THREE.CanvasTexture(v), { colorSpace: THREE.NoColorSpace }) : typeof v === 'string' ? new THREE.Color().setStyle(v, THREE.LinearSRGBColorSpace) : Array.isArray(v) ? new THREE[`Vector${v.length}`](...v) : v),
    tipo = v => (typeof v === 'number' ? 'float' : v.isTexture ? 'sampler2D' : v.isColor || v.isVector3 ? 'vec3' : v.isVector2 ? 'vec2' : 'vec4'),
    un = { t: U(0), res: U(new THREE.Vector2(w, h)) };
  let decl = 'uniform float t;uniform vec2 res;';
  for (const [k, v] of Object.entries(dados)) {
    un[k] = U(conv(v));
    decl += `uniform ${tipo(un[k].value)} ${k};`;
  }
  if (css) ctx.canvas.style.cssText += css;
  const p = passe(`${decl}${glsl.ruido}\n${frag}\nvoid main(){vec4 c=cor(vUv,(vUv*2.-1.)*vec2(res.x/res.y,1.));c=clamp(c,0.,1.);c.rgb+=(hash(gl_FragCoord.xy)-.5)/255.;gl_FragColor=${transparente ? 'vec4(c.rgb*c.a,c.a)' : 'vec4(c.rgb,1.)'};}`, un);
  return {
    tela: ctx.canvas,
    render(c, novos = {}) {
      un.t.value = c.t;
      for (const [k, v] of Object.entries(novos)) {
        if (!un[k]) throw Error(`shader: "${k}" não está em dados`);
        if (v instanceof HTMLCanvasElement) un[k].value.needsUpdate = true;
        else un[k].value = conv(v);
      }
      r.setRenderTarget(null);
      r.setSize(w, h, false);
      r.setClearColor(0, 0);
      r.clear();
      p.render(r);
      ctx.globalCompositeOperation = 'copy';
      ctx.drawImage(r.domElement, 0, 0);
    },
  };
}

/* ---- palco.texto3d('AURORA', {...}) : letra com volume e chanfro, centrada ---- */
const fontes = {};
export async function texto3d(palco, s, { fonte = 'Archivo', peso = 700, italico = false, tam = 1, prof = 0.2, chanfro = 0.02, passos = 4, curvas = 12 } = {}) {
  const f = fonte.toLowerCase().replace(/\s+/g, '-'),
    k = `${f}-latin-${peso}-${italico ? 'italic' : 'normal'}`;
  if (!fontes[k]) {
    const r = await fetch(`/lib/@fontsource/${f}/files/${k}.woff`);
    if (!r.ok) throw Error(`texto3d: não achei ${fonte} peso ${peso}${italico ? ' itálico' : ''}. Fontes instaladas: ${palco.familias.join(', ')}`);
    fontes[k] = new Font(new TTFLoader().parse(await r.arrayBuffer()));
  }
  const g = new TextGeometry(s, { font: fontes[k], size: tam, depth: prof, curveSegments: curvas, bevelEnabled: chanfro > 0, bevelSize: chanfro, bevelThickness: chanfro, bevelSegments: passos });
  g.center();
  return g;
}
