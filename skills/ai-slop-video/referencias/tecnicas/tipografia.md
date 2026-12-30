# Tipografia em movimento

Letra é personagem: tem peso, material e intenção. Texto que só aparece com fade no centro é legenda, não direção.

- Um par de fontes no máximo, com contraste forte (gigante e minúscula, cheia e fina). Corte a palavra na borda se ela continuar legível.
- A animação traduz a palavra: "pesado" cai e afunda o quadro; "eco" repete; "quebra" racha.
- Entrada em 0,25 a 0,5 s com atraso de 0,02 a 0,05 s por letra; leitura parada por no mínimo 0,3 s por palavra; saída mais rápida que a entrada.
- Cole no ritmo: `c.batida('marco')` para impacto, `efeitos` no mesmo instante.
- `palco.letras(el)` separa letras; `palco.letras(el, 'palavra')`, palavras. Marque enfeite com `data-decorativo` para a conferência ignorar.
- Texto com volume: `palco.texto3d`. Texto dentro do mundo (placa, muro, tecido) quase sempre vence texto por cima.
- Kerning de título: `letter-spacing: -.03em` a `-.06em`. Fonte alta em 9:16 (Anton, Bebas Neue) enche a tela com poucas letras.

**Fontes instaladas** (todas livres; não é preciso listar a pasta):

| Voz | Famílias |
|---|---|
| cartaz, impacto | Anton, Bebas Neue, Abril Fatface, Unbounded, Syne |
| cinema, luxo, época | Cinzel, Cormorant Garamond, Italiana, Playfair Display, Fraunces |
| clara, atual | Archivo, Bricolage Grotesque, Space Grotesk |
| técnica, documento | IBM Plex Mono, Special Elite |
| à mão, afeto | Caveat, Amatic SC, Permanent Marker, Baloo 2 |
| gênero | Creepster (terror de matinê), Monoton (letreiro) |

```js
// receita: cartaz que se mexe com a frase
async (raiz, palco) => {
  await palco.fonte('400 200px Anton'); await palco.fonte('italic 500 80px Fraunces');
  const f = await palco.shader(raiz, { dados: { k: 0 }, frag: `vec4 cor(vec2 uv,vec2 p){vec3 a=mix(vec3(.93,.29,.16),vec3(.08,.09,.2),k);float n=fbm(vec3(uv*vec2(300.,530.),1.));float m=smoothstep(.0,.6,fbm(vec3(p*1.4+t*.05,t*.06)));a=mix(a,a*1.18+.02,m*.6);a+=n*.07;return vec4(a,1.);}` });
  const d = palco.html(raiz, `<style>.pt{position:absolute;left:70px;right:70px;font:400 400px/.86 Anton;text-transform:uppercase;letter-spacing:-.02em;color:#fff3dc;white-space:nowrap}.fi{position:absolute;font:italic 500 84px/1.05 Fraunces;color:#ffd66b}.mask{overflow:hidden;padding:.1em 0 .04em}</style>
    <div class="pt mask" id="p1" style="top:300px">Tudo</div><div class="fi" id="f1" style="left:86px;top:715px">o que você adia</div><div class="pt mask" id="p2" style="top:830px;font-size:560px">pesa</div><div class="fi" id="f2" style="right:90px;top:1420px">e fica maior.</div>`);
  const [p1, p2, f1, f2] = ['p1', 'p2', 'f1', 'f2'].map(i => d.querySelector('#' + i)), L1 = palco.letras(p1), L2 = palco.letras(p2), P1 = palco.letras(f1, 'palavra'), P2 = palco.letras(f2, 'palavra');
  return c => {
    const t = c.tl, cai = .95; f.render(c, { k: palco.ease(palco.clamp((t - cai) / .12)) });
    L1.forEach((l, i) => { const u = palco.expo((t - .05 - i * .045) / .5), a = palco.clamp((t - cai - .02 - i * .03) / .3); l.style.transform = `translateY(${(1 - u) * 110 - Math.sin(a * Math.PI) * 16}%) rotate(${(1 - u) * 14 + (a > 0 ? palco.mola(a * 1.5) * [-5, 3, -2, 6][i] : 0)}deg)`; });
    P1.forEach((l, i) => { const u = palco.sai((t - .45 - i * .07) / .35); l.style.opacity = u; l.style.transform = `translateX(${(1 - u) * 50}px)`; });
    L2.forEach((l, i) => { const u = palco.entra(palco.clamp((t - cai + .22) / .22)), q = t > cai ? Math.exp(-(t - cai) * 7) * Math.sin((t - cai) * 34) : 0; l.style.transform = `translateY(${(u - 1) * 230}%) scale(${1 + q * .07},${1 - q * .13 + Math.max(0, t - 1.6) * .05})`; l.style.transformOrigin = '50% 100%'; });
    P2.forEach((l, i) => { const u = palco.back(palco.clamp((t - 1.7 - i * .1) / .35)); l.style.transform = `scale(${Math.max(0, u)})`; });
    const q = t > cai ? Math.exp(-(t - cai) * 8) : 0; raiz.style.transform = `translateY(${Math.sin(t * 90) * 26 * q}px) scale(${1.02 + q * .03 + c.p * .035})`;
  };
}
```

```js
// receita: palavra com volume no mundo
async (raiz, palco) => {
  const T = await palco.tres(raiz, { lente: 34, foto: { curva: 'agx', contraste: 1.2, exposicao: 1.2, brilho: { forca: .3, limiar: 1.1, raio: .7 }, foco: { alvo: [0, .6, 0], abertura: .9, maximo: 24 }, vinheta: .45 } });
  T.estudio({ fundo: ['#ffd9a8', '#e08a6a', '#4a2438'], luzes: [{ pos: [-6, 5, 4], tam: [3, 7], forca: 7 }], forca: .9 }); T.cena.background = new THREE.Color('#d9775a'); T.cena.fog = new THREE.Fog('#d9775a', 7, 19); T.luz({ pos: [-5, 5, 3], cor: '#ffe2b8', forca: 4, area: 6, suave: 4 });
  const areia = new THREE.PlaneGeometry(50, 50, 250, 250), p = areia.attributes.position, h = (x, y) => palco.fbm(x * .13, y * .13, 0, 4) * 1.6 + Math.sin(y * 2.2 + palco.fbm(x * .2, y * .2) * 7) * .035; for (let i = 0; i < p.count; i++) p.setZ(i, h(p.getX(i), p.getY(i))); areia.computeVertexNormals(); const a = T.malha(areia, T.material('areia', { cor: '#e39a68', repete: 14, relevo: .6 })); a.rotation.x = -Math.PI / 2;
  const mat = T.material('pedra', { cor: '#f3e3c8', contraste: .5, relevo: 1.2, repete: .9 }), letras = []; let x = 0; for (const l of 'SEDE') { const g = await palco.texto3d(l, { fonte: 'Anton', peso: 400, tam: 1.05, prof: .5, chanfro: .025 }); g.computeBoundingBox(); const w = g.boundingBox.max.x - g.boundingBox.min.x, m = T.malha(g, mat); m.userData.x = x + w / 2; x += w + .09; letras.push(m); }
  return c => {
    letras.forEach((m, i) => { const u = palco.clamp((c.tl - .1 - i * .16) / 1.5), px = m.userData.x - x / 2; m.position.set(px, h(px, 0) - 1 + palco.sai(u) * 1.62, 0); m.rotation.set((1 - u) * -.35, [.12, -.08, .1, -.15][i], [.03, -.05, .02, .07][i] * (2 - u)); });
    const u = palco.suave(c.p); T.olhar([-2.4 + u * 1.8, .9 + u * .6, 9.4 - u * .7], [0, .85, 0]); T.render(c);
  };
}
```
