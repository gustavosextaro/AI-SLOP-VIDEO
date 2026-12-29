# Água

Água é reflexo mais transparência mais espuma. Azul chapado com ondinhas é gelatina.

- De cima ou de frente: a cor vem do céu (reflexo aumenta no ângulo raso) e do fundo (aparece onde a água é rasa).
- Onda em camadas: 2 ou 3 grandes e lentas, 4 a 6 pequenas e rápidas em direções diferentes. A crista é pontuda, o vale é largo.
- Espuma nasce na crista e no contato com objeto, estica e some.
- Debaixo d'água: raios de luz vindo de cima, partículas em suspensão, cor sumindo com a distância (vermelho some primeiro), cáusticas no fundo.
- Gota: esfera com refração, brilho pequeno no alto e sombra clara no lado oposto.

```js
// receita: mar aberto com barco
async (raiz, palco) => {
  const s = await palco.shader(raiz, { dados: { sol: [-.1, .13, -1] }, frag: `
    vec2 onda(vec2 p,vec2 d,float f,float v){float x=dot(d,p)*f+t*v;float w=exp(sin(x)-1.);return vec2(w,-w*cos(x));}
    float mar(vec2 p,int n){float a=0.,f=.55,v=1.1,w=1.,s=0.,i=0.;for(int k=0;k<22;k++){if(k>=n)break;vec2 d=vec2(sin(i),cos(i));vec2 r=onda(p,d,f,v);p+=d*r.y*w*.32;s+=r.x*w;a+=w;w*=.8;f*=1.2;v*=1.08;i+=1932.4;}return s/a;}
    vec3 ceuC(vec3 d){float y=max(d.y,0.);vec3 c=mix(vec3(1.,.55,.32),vec3(.14,.24,.5),pow(smoothstep(0.,.55,y),.6));vec3 L=normalize(sol);float q=max(0.,dot(d,L));c+=vec3(1.,.5,.22)*pow(q,10.)*.55+vec3(1.,.8,.55)*pow(q,900.)*9.;vec2 u=d.xz/(d.y+.12)*.9;float n=fbm(vec3(u*vec2(1.,2.)+t*.01,2.));c=mix(c,mix(vec3(.36,.2,.36),vec3(1.,.72,.5),smoothstep(-.1,.45,n+q*.4)),smoothstep(.02,.4,n)*smoothstep(.0,.12,d.y)*.85);return c;}
    float alt(vec2 p){return (mar(p,10)-.5)*1.5;}
    float barcoSd(vec2 q){float casco=max(max(q.y-.06,-q.y-.12),abs(q.x)-.34+max(0.,-q.y)*.9);float mas=max(abs(q.x)-.012,abs(q.y-.45)-.42);float vela=max(max(-(q.x-.03),q.y-.84),dot(q-vec2(.46,.12),normalize(vec2(.78,.45))));vela=max(vela,.12-q.y);float v2=max(max(q.x+.03,q.y-.7),dot(q-vec2(-.3,.14),normalize(vec2(-.8,.38))));v2=max(v2,.14-q.y);return min(min(casco,mas),min(vela,v2));}
    vec4 cor(vec2 uv,vec2 p){
      vec3 o=vec3(0.,1.45+.12*sin(t*.7),t*-.7);float g=.035*sin(t*.6);p=mat2(cos(g),-sin(g),sin(g),cos(g))*p;vec3 d=normalize(vec3(p.x,p.y-.1,-2.1));vec3 L=normalize(sol);vec3 c;
      float bz=o.z-13.;float bx=.5+t*.16;float by=alt(vec2(bx,bz))*.55-.1;
      if(d.y<0.){float k=0.,h=0.;k=(o.y-.9)/-d.y;for(int i=0;i<46;i++){vec3 q=o+d*k;h=q.y-alt(q.xz);if(h<.004*k)break;k+=h*.62;if(k>90.)break;}
        vec3 q=o+d*k;float e=.012+k*.003;float a=(mar(q.xz,22)-.5)*1.5,b=(mar(q.xz+vec2(e,0.),22)-.5)*1.5,z=(mar(q.xz+vec2(0.,e),22)-.5)*1.5;vec3 n=normalize(vec3(a-b,e,a-z));n=normalize(mix(n,vec3(0.,1.,0.),.75*smoothstep(4.,60.,k)));
        float F=.03+.97*pow(1.-max(0.,dot(n,-d)),5.);vec3 r=reflect(d,n);r.y=abs(r.y);vec3 agua=vec3(.012,.085,.13)+vec3(.05,.3,.28)*pow(max(0.,a+.35),2.)*.75;c=mix(agua,ceuC(r),F);c+=vec3(1.,.62,.34)*pow(max(0.,dot(r,L)),190.)*1.6;
        float esp=smoothstep(.5,.72,a+ruido(vec3(q.xz*5.,t*.4))*.16)*(.45+.55*ruido(vec3(q.xz*17.,t)));c=mix(c,vec3(1.,.86,.74),clamp(esp,0.,1.)*.75*exp(-k*.05));c=mix(c,ceuC(normalize(vec3(d.x,.015,d.z))),1.-exp(-pow(k*.021,2.)));}
      else c=ceuC(d);
      float kb=(bz-o.z)/d.z;vec3 q=o+d*kb;float rb=.13*sin(t*1.1);vec2 lb=mat2(cos(rb),-sin(rb),sin(rb),cos(rb))*(q.xy-vec2(bx,by+.16));float sd=barcoSd(lb/1.5);
      float tapa=smoothstep(-.03,.05,lb.y+.12+ruido(vec3(q.x*4.,t,1.))*.06);float m=smoothstep(.008,.0,sd)*tapa;vec3 cb=lb.y<.1?vec3(.16,.05,.05):mix(vec3(.86,.42,.28),vec3(1.,.8,.58),smoothstep(-.4,.5,lb.x));c=mix(c,cb,m*.94);
      c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return vec4(pow(clamp(c,0.,1.),vec3(.4545)),1.);}` });
  return c => s.render(c);
}
```
