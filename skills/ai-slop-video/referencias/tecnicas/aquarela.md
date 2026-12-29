# Aquarela e tinta

Aquarela é água: pigmento se junta na borda, sangra no molhado e deixa o papel respirar. Sem borda escura, granulação e branco do papel, é só um degradê.

- Desenhe a cena em formas simples numa tela e passe tudo pelo shader abaixo: ele cria borda, sangria, granulação e papel.
- Faça a tinta aparecer como água que avança: a máscara cresce por ruído, não em linha reta.
- Poucas cores transparentes que se cruzam em `multiply`; o cruzamento vira a terceira cor.
- Deixe pelo menos um quarto do papel em branco. Traço a nanquim por cima, fino e incompleto, dá definição sem fechar a forma.
- Tinta chinesa: uma cor só, muito contraste, grandes vazios, um único carimbo vermelho.

```js
// receita: aquarela que se pinta
async (raiz, palco) => {
  const { W, H, clamp, ease } = palco, base = palco.pintar(W / 2, H / 2, () => {}), g = base.getContext('2d'), traco = document.createElement('div');
  const s = await palco.shader(raiz, {
    dados: { tinta: base, avanca: 0 },
    frag: `vec4 cor(vec2 uv,vec2 p){
      float papel=fbm(vec3(uv*vec2(90.,160.),1.))*.5+fbm(vec3(uv*vec2(420.,740.),4.))*.35;
      vec2 d=vec2(fbm(vec3(uv*vec2(7.,12.),2.)),fbm(vec3(uv*vec2(7.,12.),9.)))*.028+vec2(fbm(vec3(uv*60.,3.)),fbm(vec3(uv*60.,7.)))*.004;
      vec4 a=texture2D(tinta,uv+d);vec4 b=vec4(0.);for(int i=0;i<16;i++){float k=float(i)*2.4;b+=texture2D(tinta,uv+d+vec2(cos(k),sin(k)*.56)*(.003+.011*fract(float(i)*.618)));}b/=16.;
      float borda=clamp((a.a-b.a)*2.6,0.,1.);
      float mol=fbm(vec3(uv*vec2(4.,7.),5.))*.5+.5;float ate=smoothstep(mol-.09,mol+.03,avanca*1.35-distance(uv,vec2(.5,.42))*.5);
      float frente=smoothstep(.02,.0,abs(avanca*1.35-distance(uv,vec2(.5,.42))*.5-mol+.02));
      vec3 pig=mix(b.rgb/max(b.a,.001),a.rgb/max(a.a,.001),.6);float q=mix(b.a,a.a,.75)*ate;
      float dens=q*(.62+borda*.9+fbm(vec3(uv*vec2(9.,15.),8.))*.55-papel*.75+frente*.35);
      vec3 folha=vec3(.975,.955,.91)-papel*.055;
      vec3 c=folha*mix(vec3(1.),pig*pig*.45+pig*.55,clamp(dens,0.,1.));
      return vec4(c,1.);}`,
  });
  const nq = palco.svg(raiz, '<g fill="none" stroke="#22303c" stroke-linecap="round" stroke-width="5">' + ['M330 1180 C360 1010 430 900 545 860 C640 830 700 870 730 930', 'M545 860 C520 790 540 720 610 690 C680 668 740 700 748 760 C752 800 735 850 730 930', 'M748 745 L842 772 L746 792', 'M330 1180 C420 1150 520 1150 610 1110 C690 1072 725 1010 730 930', 'M330 1180 L196 1262 M352 1172 L232 1290', 'M520 1135 L508 1268 M572 1122 L578 1262', 'M120 1282 C330 1250 640 1300 980 1240'].map(d => `<path pathLength="1" stroke-dasharray="1" d="${d}"/>`).join('') + '<circle cx="676" cy="748" r="9" fill="#22303c" stroke="none"/></g>');
  const linhas = [...nq.querySelectorAll('path')], olho = nq.querySelector('circle');
  const m = (cor, a, fn) => { g.globalAlpha = a; g.fillStyle = cor; g.beginPath(); fn(); g.fill(); };
  g.scale(.5, .5); g.globalCompositeOperation = 'source-over';
  m('#5f93ad', .5, () => g.ellipse(560, 620, 470, 400, 0, 0, 7)); m('#e9a15b', .6, () => g.ellipse(800, 420, 150, 150, 0, 0, 7)); m('#d9674a', .95, () => { g.moveTo(330, 1180); g.bezierCurveTo(360, 1010, 430, 900, 545, 860); g.bezierCurveTo(500, 760, 560, 680, 640, 685); g.bezierCurveTo(750, 690, 770, 790, 730, 930); g.bezierCurveTo(725, 1050, 600, 1150, 330, 1180); }); m('#3f6d8a', .85, () => { g.moveTo(340, 1170); g.bezierCurveTo(390, 1000, 500, 930, 620, 950); g.bezierCurveTo(600, 1060, 480, 1140, 196, 1262); }); m('#f3dcb0', .9, () => g.ellipse(650, 1010, 62, 90, .4, 0, 7)); m('#6f8f52', .7, () => { g.moveTo(80, 1300); g.quadraticCurveTo(540, 1230, 1000, 1240); g.quadraticCurveTo(900, 1400, 420, 1390); }); m('#8a5a78', .5, () => g.ellipse(250, 1400, 130, 60, 0, 0, 7));
  return c => {
    s.render(c, { avanca: .22 + .78 * c.ate(0, 2.6), tinta: base });
    linhas.forEach((l, i) => (l.style.strokeDashoffset = 1 - ease(clamp((c.tl - .7 - i * .22) / .7)))); olho.style.opacity = c.tl > 2.3 ? 1 : 0;
    raiz.style.transform = `scale(${1.06 - c.p * .05}) rotate(${(c.p - .5) * .6}deg)`;
  };
}
```
