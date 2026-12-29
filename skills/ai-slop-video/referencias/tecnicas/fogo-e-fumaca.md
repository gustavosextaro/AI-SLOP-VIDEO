# Fogo, fumaça e explosão

Fogo é luz antes de ser forma: o que está em volta tem de piscar junto. Fumaça é volume: tem lado claro e lado escuro.

- Fogo: base azulada e estável, meio quase branco, ponta laranja que se rasga. Sobe acelerando. Faíscas com vida curta e caminho torto.
- Fumaça: nasce rápida e densa, desacelera, abre e fica transparente. A cor vem da luz da cena, não é cinza neutro.
- Explosão em 4 tempos: clarão de 2 quadros, onda de choque, bola que vira fumaça, detritos caindo com peso. Câmera treme e volta.
- Ponha como camada: `palco.shader(raiz, { transparente: true, frag })` por cima de outra cena, e uma `PointLight` piscando com o mesmo ruído.

```js
// receita: fogueira com fumaça iluminada
async (raiz, palco) => {
  const T = await palco.tres(raiz, { lente: 30, longe: 80, foto: { exposicao: 1.35, brilho: { forca: .35, raio: .7, limiar: 1 }, vinheta: .5, foco: { alvo: [0, .5, 0], abertura: .6, maximo: 18 } } }), r = palco.acaso(6);
  const ceu = T.ceu({ hora: 'noite', direcao: 200, area: 5, nevoa: [5, 24], nuvens: .2 }); const chao = T.malha(new THREE.CircleGeometry(40, 48), T.material('terra', { cor: '#6b5a48', repete: 26, relevo: 1.4 })); chao.rotation.x = -Math.PI / 2;
  const lenha = T.fundir([...Array(7)].map((_, i) => [new THREE.CylinderGeometry(.055, .065, 1.05, 12), i % 2 ? '#5a3a26' : '#3a251a', [Math.sin(i * .9) * .2, .2, Math.cos(i * .9) * .2], [Math.cos(i * .9) * 52, 0, -Math.sin(i * .9) * 52]]), { uv: .5 }); T.malha(lenha, T.material('madeira', {}));
  T.malha(T.fundir([...Array(13)].map((_, i) => [new THREE.IcosahedronGeometry(.13 + r() * .05, 2), ['#77736e', '#5e5a58'][i % 2], [Math.cos(i * .483) * .68, .07, Math.sin(i * .483) * .68], [r() * 90, r() * 90, 0], [1, .75, 1.1]]), { uv: .7 }), T.material('rocha', {}));
  T.repetir(T.fundir([0, 1, 2, 3].map(i => [new THREE.ConeGeometry(.75 - i * .15, 1.1, 9), '#1d3a2a', [0, .9 + i * .6, 0], [0, i * 25, 0]])), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), [...Array(34)].map((_, i) => ({ x: (r() - .5) * 17, z: -4 - r() * 9, tam: 1 + r() * 1.3, giro: r() * 360 })));
  const g = T.boneco({ corpo: 'feijao', cor: '#8a3c34', cabelo: 'tigela', chapeu: 'gorro', corChapeu: '#3d6f7a', semente: 5 }); g.grupo.position.set(-1.02, .02, .1); g.grupo.rotation.y = 1.25; const tronco = T.malha(T.uvMundo(new THREE.CylinderGeometry(.13, .13, .8, 20), .5), T.material('madeira', { cor: '#6b4a34' })); tronco.rotation.x = Math.PI / 2; tronco.position.set(-1.1, .1, .1);
  const luz = new THREE.PointLight('#ff8a3a', 9, 10, 1.7); luz.position.set(0, .75, .15); luz.castShadow = true; luz.shadow.mapSize.set(1024, 1024); luz.shadow.bias = -.003; luz.shadow.radius = 5; T.cena.add(luz);
  const fg = await palco.shader(raiz, { transparente: true, dados: { base: [0, 0], esc: 1 }, frag: `vec4 cor(vec2 uv,vec2 p){
    vec2 q=(p-base)/esc;float y=q.y;vec2 w=vec2(ruido(vec3(q*2.2-vec2(0.,t*2.3),t*.5)),ruido(vec3(q*4.6-vec2(3.,t*3.6),t)))*(.05+.24*max(0.,y));vec2 f=q+vec2(w.x+w.y*.5,0.);
    float larg=.24*pow(max(0.,1.-y/1.02),.75)*smoothstep(-.1,.13,y);float d=1.-abs(f.x)/max(larg,.001);float n=fbm(vec3(f*vec2(6.,3.)-vec2(0.,t*3.4),t*.6));float I=clamp(d+n*1.3*(.3+y),0.,1.)*step(-.1,y);I*=smoothstep(1.05,.3,y+n*.35);
    vec3 c=mix(vec3(.75,.09,.02),vec3(1.,.42,.06),smoothstep(.05,.4,I));c=mix(c,vec3(1.,.86,.45),smoothstep(.35,.8,I));c=mix(c,vec3(.32,.45,1.),smoothstep(.12,-.05,y)*.5);float a=smoothstep(.03,.3,I);
    for(int i=0;i<16;i++){float k=float(i);float v=fract(t*(.35+.25*hash(vec2(k,2.)))+hash(vec2(k,1.)));vec2 z=vec2((hash(vec2(k,3.))-.5)*.35+sin(t*3.+k)*.09*v+ruido(vec3(k,t*.8,v*2.))*.35*v,.15+v*1.9);float e=smoothstep(.016*(1.-v)+.004,0.,length(q-z));c=mix(c,vec3(1.,.72,.3),e);a=max(a,e*(1.-v));}
    float yy=y-.72;vec2 s=q+vec2(ruido(vec3(q*1.3-vec2(0.,t*.55),t*.2))*.38*max(0.,yy),0.);float ls=.1+max(0.,yy)*.3;float fm=fbm(vec3(s*vec2(2.6,1.9)-vec2(0.,t*.85),t*.14));float fl=fbm(vec3((s+vec2(0.,-.09))*vec2(2.6,1.9)-vec2(0.,t*.85),t*.14));float sm=smoothstep(1.,.0,abs(s.x)/ls)*smoothstep(0.,.3,yy)*smoothstep(-.35,.45,fm)*exp(-max(0.,yy)*.95);vec3 cs=mix(vec3(.09,.1,.15),vec3(.85,.4,.2)*exp(-yy*1.5)+vec3(.16,.18,.26),clamp((fl-fm)*3.+.45,0.,1.));
    float A=max(a,sm*.72);return vec4(mix(cs,c,clamp(a*1.6,0.,1.)),A);}` });
  return c => {
    ceu.quadro(c.t); const k = 1 + palco.ruido(c.t * 5) * .45 + palco.ruido(c.t * 13, 4) * .25; luz.intensity = 26 * k; luz.position.x = palco.ruido(c.t * 4, 8) * .12;
    g.quadro(c.t, { pose: 'senta', para: { bE: [70, -4, 24], bD: [70, -4, 24], pE: [86, 6, 86], pD: [86, 6, 86], y: -.2, tronco: [10, 0, 0], cabeca: [2, 0, 0] }, u: 1, rosto: 'feliz', olhar: [.2, -.2] });
    const m = palco.mao(c.t, .03); T.olhar([.7 + m.x - c.p * .3, 1.3 + m.y, 7.4 - c.p * .6], [-.12, 1.0, 0]); T.render(c);
    const a = new THREE.Vector3(0, .2, .1).project(T.camera), b = new THREE.Vector3(0, 1.2, .1).project(T.camera); fg.render(c, { base: [a.x * .5625, a.y], esc: (b.y - a.y) * 1.05 }); // o fogo fica preso no mundo
  };
}
```
