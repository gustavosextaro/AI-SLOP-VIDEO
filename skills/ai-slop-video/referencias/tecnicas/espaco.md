# Espaço

O vazio precisa de escala e de uma luz só. O sol é duro: um lado do planeta queima, o outro some.

- Atmosfera é uma casca fina com brilho na borda voltada para o sol; sem ela o planeta vira bolinha de gude.
- Estrelas de tamanhos e cores diferentes, poucas brilhantes. Galáxia e nebulosa bem mais fracas do que se imagina.
- Escala: nave minúscula cruzando na frente, sombra atravessando os anéis, câmera lenta.
- Fato conferido: distância, tamanho e ordem dos planetas são erro clássico. Se o desenho não está em escala, diga na tela.

```js
// receita: planeta com atmosfera e anéis
async (raiz, palco) => {
  const s = await palco.shader(raiz, { frag: `
    float esfera(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;return h<0.?-1.:-b-sqrt(h);}
    vec3 estrelas(vec3 d){vec3 c=vec3(0.);for(int k=0;k<3;k++){float e=60.+float(k)*70.;vec2 q=vec2(atan(d.x,-d.z),d.y*1.6)*e;vec2 g=floor(q);float h=hash(g+float(k)*17.);vec2 o=fract(q)-.5-(vec2(hash(g+3.1),hash(g+8.7))-.5)*.7;float b=pow(fract(h*57.),7.)*1.6+.12;c+=mix(vec3(.6,.75,1.),vec3(1.,.82,.6),hash(g+5.))*step(.8,h)*b*smoothstep(.16,.0,length(o))*(.75+.25*sin(t*3.+h*80.));}
      float n=fbm(d*2.2+4.),m=fbm(d*5.+n*2.);c+=vec3(.16,.05,.2)*pow(max(0.,n+.42),3.)+vec3(.02,.07,.13)*pow(max(0.,m+.4),2.);return c;}
    vec4 cor(vec2 uv,vec2 p){
      float a=t*.05-.5;vec3 o=vec3(sin(a)*5.4,1.25-t*.06,cos(a)*5.4),f=normalize(vec3(.0,.25,0.)-o),r=normalize(cross(f,vec3(.12,1.,0.))),u=cross(r,f);vec3 d=normalize(f*2.3+r*p.x+u*p.y),L=normalize(vec3(-.85,.34,.35));
      vec3 c=estrelas(d);float h=esfera(o,d,1.);float per=length(cross(o,d));
      vec3 N=normalize(vec3(.24,1.,.16));float tr=-dot(o,N)/dot(d,N);vec3 pr=o+d*tr;float rr=length(pr);float an=0.;vec3 ca=vec3(0.);
      if(tr>0.&&rr>1.35&&rr<2.35){float fx=.5+.5*ruido(vec3(rr*24.,1.,1.))+.35*ruido(vec3(rr*90.,4.,1.));an=clamp(fx,0.,1.)*smoothstep(1.35,1.42,rr)*smoothstep(2.35,2.28,rr)*(1.-.85*smoothstep(.035,.02,abs(rr-1.97)));float so=esfera(pr,L,1.);float som=so>0.?.05:1.;ca=mix(vec3(.42,.24,.13),vec3(.9,.72,.5),fx)*som*(.35+.75*abs(dot(L,N)));}
      if(h>0.){vec3 q=o+d*h,n=q;float g=t*.12;vec3 w=vec3(cos(g)*q.x+sin(g)*q.z,q.y,-sin(g)*q.x+cos(g)*q.z);float lat=w.y*5.5+fbm(w*vec3(2.,5.,2.))*1.1;float fa=.5+.5*sin(lat*2.6+fbm(w*vec3(5.,16.,5.)+lat)*2.4);vec3 b=mix(vec3(.78,.42,.24),vec3(.98,.86,.66),fa);b=mix(b,vec3(.56,.2,.16),smoothstep(.55,.9,fbm(w*vec3(3.,9.,3.)+7.)*.5+.62)*.7);vec2 mv=vec2(atan(w.x,w.z)-.4,w.y+.28)*vec2(1.,2.3);float ol=length(mv);b=mix(b,vec3(.72,.22,.13)*(.8+.35*sin(ol*46.-t)),smoothstep(.34,.24,ol));
        b=pow(b,vec3(1.9));float l=max(0.,dot(n,L));float ta=-dot(q,N)/dot(L,N);float ra=length(q+L*ta);float sa=ta>0.&&ra>1.35&&ra<2.35?.45:1.;float bo=pow(1.-max(0.,dot(n,-d)),3.);c=b*(l*sa*1.25+.01)+vec3(1.,.62,.36)*bo*smoothstep(-.15,.5,dot(n,L))*.6;}
      else{float at=exp(-(per-1.)*22.)*smoothstep(-.35,.6,dot(normalize(o+d*dot(-o,d)),L));c+=vec3(1.,.6,.34)*at*.55;}
      if(an>0.&&(h<0.||tr<h))c=mix(c,ca,an*.94);
      float sol=max(0.,dot(d,L));c+=vec3(1.,.86,.66)*pow(sol,1400.)*9.;
      vec2 nv=p-vec2(-.62+t*.17,.42-t*.03);float na=smoothstep(.012,.004,abs(nv.y))*smoothstep(.028,.02,abs(nv.x));c=mix(c,vec3(.02),na);c+=vec3(.4,.7,1.)*exp(-length((nv+vec2(.036,0.))*vec2(26.,120.))*1.6)*1.4;
      c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return vec4(pow(c,vec3(.4545)),1.);}` });
  return c => s.render(c);
}
```
