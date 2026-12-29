# Desenho técnico (blueprint)

O prazer é ver a coisa se explicar enquanto é desenhada. Linha com hierarquia, cota que mede, e a câmera andando na prancha.

- Três espessuras: contorno 6, detalhe 3, cota 1,5. Tudo da mesma espessura parece ícone.
- A caneta desenha: `stroke-dasharray` com `pathLength="1"`. Uma linha termina, a outra começa; a cota entra depois da peça.
- Textura do papel: azul irregular, dobras, grade fraca, marca de borracha. Cor única com um acento (laranja) só para o que importa.
- Variações: lousa de giz, planta de arquiteto em papel manteiga, tela de radar, caderno de inventor em sépia.

```js
// receita: peça que se desenha e abre
async (raiz, palco) => {
  const { clamp, ease } = palco;
  const f = await palco.shader(raiz, { frag: `vec4 cor(vec2 uv,vec2 p){float n=fbm(vec3(uv*vec2(5.,9.),1.))*.5+fbm(vec3(uv*vec2(200.,360.),2.))*.25;vec3 c=mix(vec3(.035,.16,.36),vec3(.07,.25,.5),n+.45);vec2 g=abs(fract(uv*vec2(18.,32.))-.5);vec2 G=abs(fract(uv*vec2(4.5,8.))-.5);c+=.05*smoothstep(.485,.5,max(g.x,g.y))+.07*smoothstep(.493,.5,max(G.x,G.y));float d=min(abs(uv.x-.5),abs(uv.y-.52));c*=1.-.22*exp(-d*70.);c+=.05*exp(-abs(d-.012)*220.);c*=1.-.45*dot(p,p)*.22;return vec4(c,1.);}` });
  const L = (d, w = 6, em = 0, dur = .5, cls = '') => `<path class="${cls}" d="${d}" pathLength="1" stroke-width="${w}" data-em="${em}" data-dur="${dur}"/>`, circ = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 1 ${r * 2} 0a${r} ${r} 0 1 1 ${-r * 2} 0`;
  const dentes = (x, y, r, n, h) => { let d = ''; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, p = 6.2832 / n; for (const [q, k] of [[0, r], [.22, r], [.32, r + h], [.62, r + h], [.72, r]]) d += `${d ? 'L' : 'M'}${(x + Math.cos(a + p * q) * k).toFixed(1)} ${(y + Math.sin(a + p * q) * k).toFixed(1)}`; } return d + 'Z'; };
  const s = palco.svg(raiz, `<g fill="none" stroke="#dcecff" stroke-linecap="round" stroke-linejoin="round" id="prancha">
    <g class="a">${L(dentes(430, 820, 200, 18, 40), 6, .1, .9)}${L(circ(430, 820, 150), 3, .5)}${L(circ(430, 820, 46), 6, .6)}${[0, 1, 2, 3, 4].map(i => L(circ(430 + Math.cos(i * 1.2566) * 98, 820 + Math.sin(i * 1.2566) * 98, 27), 3, .7 + i * .06, .3)).join('')}</g>
    <g class="b">${L(dentes(700, 1016, 104, 9, 40), 6, .5, .7)}${L(circ(700, 1016, 66), 3, .9)}${L(circ(700, 1016, 28), 6, 1)}</g>
    ${L('M430 540V1100M150 820H710', 1.5, .3, .5, 'eixo')}${L('M700 830V1200M530 1016H900', 1.5, .8, .5, 'eixo')}
    <g stroke="#ff9d4d">${L('M196 1130V1290M664 1130V1290M196 1262H664', 2.5, 1.4, .5)}${L('M196 1262l24 -9M196 1262l24 9M664 1262l-24 -9M664 1262l-24 9', 2.5, 1.8, .2)}${L('M790 944L860 850H930', 2.5, 1.7, .4)}</g></g>
    <g font-family="IBM Plex Mono" font-weight="500" fill="#ffb878" font-size="40"><text x="430" y="1322" text-anchor="middle" data-em="1.9">468 mm</text><text x="800" y="828" data-em="2">passo 34</text></g>
    <g font-family="IBM Plex Mono" fill="#dcecff" data-em="1.2" class="carimbo"><path d="M90 1440H990V1610H90ZM90 1525H990M640 1440V1610" fill="none" stroke="#dcecff" stroke-width="3"/><text x="116" y="1496" font-size="38" font-weight="600">TRANSMISSÃO Nº 7</text><text x="116" y="1580" font-size="30">par de engrenagens</text><text x="668" y="1496" font-size="30">escala 1:2</text><text x="668" y="1580" font-size="30">folha 3</text></g>`);
  const P = [...s.querySelectorAll('path[data-em]')], X = [...s.querySelectorAll('text[data-em],.carimbo')], a = s.querySelector('.a'), b = s.querySelector('.b'), pr = s.querySelector('#prancha');
  P.forEach(p => p.setAttribute('stroke-dasharray', p.classList.contains('eixo') ? '.07 .02 .015 .02' : '1'));
  return c => {
    f.render(c);
    P.forEach(p => { const u = ease(clamp((c.tl - p.dataset.em) / p.dataset.dur)); if (p.classList.contains('eixo')) p.style.opacity = u * .7; else { p.style.strokeDashoffset = 1 - u; p.style.opacity = u > 0 ? 1 : 0; } });
    X.forEach(x => (x.style.opacity = c.tl > +x.dataset.em ? (c.tl - x.dataset.em < .1 ? .45 : 1) : 0));
    const g = 40 * ease(clamp((c.tl - 2.1) / 1.6)); a.setAttribute('transform', `rotate(${g} 430 820)`); b.setAttribute('transform', `rotate(${-g * 2 + 9} 700 1016)`);
    s.style.transformOrigin = '50% 56%'; s.style.transform = `scale(${1.34 - .2 * ease(clamp(c.tl / 2.4))}) rotate(${(1 - c.p) * -1.4}deg)`;
  };
}
```
