/* BLOCOS, a onda de cor: o mundo muda de cor a partir de um ponto, e quem está na lista de exceções fica como era.
   Trabalha na foto pronta, com a distância de cada ponto: pega chão, parede, roupa, placa e céu de uma vez, sem mexer em material.
   Até 3 por quadro, na ordem em que foram pedidas: a primeira pode ser a cor em que o mundo já estava. */
import { THREE, V } from './base.js';
const U = value => ({ value }), MAX = 3;
export function criarOnda(r, cena, cam, { w, h, passe, faz }) {
  let lista = [], mascara = null, saida = null;
  const branco = [...Array(8)].map((_, i) => { const m = new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, side: THREE.DoubleSide }); m.color.setRGB(i & 1, (i >> 1) & 1, (i >> 2) & 1, THREE.LinearSRGBColorSpace); return m; });
  const p = passe(`uniform sampler2D a,zd,ms,mz;uniform mat4 inv;uniform vec3 olho;uniform vec3 de[${MAX}],cor[${MAX}],aro[${MAX}];uniform vec4 q[${MAX}];uniform vec2 g[${MAX}];uniform int n;
float L(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 gira(vec3 c,float x){vec3 k=vec3(.57735);float s=sin(x),o=cos(x);return max(c*o+cross(k,c)*s+k*dot(k,c)*(1.-o),0.);}
void main(){vec4 c0=texture2D(a,u0);vec3 c=c0.rgb;float z=texture2D(zd,u0).r;vec4 pv=inv*vec4(u0*2.-1.,z*2.-1.,1.);vec3 P=pv.xyz/pv.w;if(z>.99999)P=olho+normalize(P-olho)*60.;
vec4 m=texture2D(ms,u0);float livre=step(texture2D(mz,u0).r,z+.000001)*step(.5,m.a);
for(int i=0;i<${MAX};i++){if(i>=n)break;float fora=livre*(i==0?m.r:i==1?m.g:m.b);float d=distance(P,de[i])-q[i].x;float k=(1.-smoothstep(-q[i].y,0.,d))*(1.-fora);
float l=L(c);vec3 v=g[i].x!=0.?gira(c,g[i].x)*(l/max(L(gira(c,g[i].x)),1e-4)):c;v=mix(vec3(L(v)),v,g[i].y);if(cor[i].r>=0.)v=mix(v,l*cor[i]/max(L(cor[i]),.04),q[i].z);
c=mix(c,v,k);float anel=exp(-pow(d/max(q[i].y,.05)*2.,2.))*(1.-fora);c+=aro[i]*anel*q[i].w*(z>.99999?0.:1.);}
gl_FragColor=vec4(c,1.);}`, { a: U(null), zd: U(null), ms: U(null), mz: U(null), inv: U(new THREE.Matrix4()), olho: U(V()), de: U([...Array(MAX)].map(() => V())), cor: U([...Array(MAX)].map(() => V())), aro: U([...Array(MAX)].map(() => V())), q: U([...Array(MAX)].map(() => new THREE.Vector4())), g: U([...Array(MAX)].map(() => new THREE.Vector2(0, 1))), n: U(0) });
  const tinta = new THREE.Color(), lin = c => { tinta.set(c); return [tinta.r, tinta.g, tinta.b]; };
  return {
    limpa() { lista = []; },
    /* de: Vector3 · raio em metros (Infinity = o mundo todo) · cor, gira em graus, satura · exceto: lista de Object3D */
    poe(o) { if (lista.length >= MAX) throw Error(`K.onda: até ${MAX} por plano`); if (o.raio > 0) lista.push(o); },
    /* devolve a foto já com as ondas, ou a própria foto se não há nenhuma */
    passa(foto, zTex) {
      if (!lista.length) return foto;
      if (!saida) { saida = faz(); mascara = faz({ depthBuffer: true, depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType) }); }
      const fora = [], troca = [], quem = new Map(); lista.forEach((o, i) => { for (const g of o.exceto) quem.set(g, (quem.get(g) || 0) | (1 << i)); });
      cena.traverseVisible(m => { if (!m.isMesh && !m.isInstancedMesh) return; let bits = 0; for (let x = m; x; x = x.parent) bits |= quem.get(x) || 0; if (!bits || (m.material.transparent && !m.userData.texto)) { fora.push(m); m.layers.disable(0); } else { troca.push([m, m.material]); m.material = branco[bits]; } });
      const ceuPintado = cena.background; cena.background = null; const som = r.shadowMap.enabled; r.shadowMap.enabled = false; r.setRenderTarget(mascara); r.setClearColor(0, 0); r.clear(); if (troca.length) r.render(cena, cam); cena.background = ceuPintado; r.shadowMap.enabled = som; r.setClearColor(0, 1); for (const m of fora) m.layers.enable(0); for (const [m, x] of troca) m.material = x;
      const u = p.material.uniforms; u.a.value = foto.texture; u.zd.value = zTex; u.ms.value = mascara.texture; u.mz.value = mascara.depthTexture; u.inv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); u.olho.value.copy(cam.position); u.n.value = lista.length;
      lista.forEach((o, i) => { u.de.value[i].copy(o.de); u.cor.value[i].set(...(o.cor ? lin(o.cor) : [-1, 0, 0])); u.aro.value[i].set(...lin(o.aro || o.cor || '#ffffff')); u.q.value[i].set(Math.min(o.raio, 1e4), Math.max(0.02, o.borda), o.forca, o.raio > 400 ? 0 : o.brilho); u.g.value[i].set((o.gira * Math.PI) / 180, o.satura); });
      r.setRenderTarget(saida); p.render(r); return saida;
    },
  };
}
