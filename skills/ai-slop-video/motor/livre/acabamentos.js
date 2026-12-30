/* ACABAMENTOS: como as três chapas de chapas.js viram imagem. Aqui mora o ESTILO; o motor não sabe qual está em uso.

   Um acabamento é { nome, papel, tinta, traco, ajuste, glsl }:
     papel, tinta   cores de partida (a paleta do vídeo manda por cima)
     traco          quanto o motor já risca antes da impressão: contorno, hachura, volume, falha (mão), ferve (vezes por segundo; 0 = parado),
                    marca (tinta dos materiais: 1 = a do traço, menos = tom da própria cor), trama (golpes de sombra quando não há hachura)
     ajuste         botões com valor inicial: número, ou cor em #rrggbb. Mude com chapas({ ajuste }) ou X.quadro.ajuste
     glsl           precisa definir  vec3 imprime(vec2 px)  com px em pixels do vídeo, y para baixo
   O glsl pode usar:
     corEm(px) → vec3           cor da forma               tracoEm(px) → vec4   tinta: rgb e quantidade em .a
     sombraEm(px) → float       tom da cena, 0 a 1         lisoEm(px) → float   1 na pele lisa: NÃO risque onde for 1
     acaso(p) ruido(p) fibra(p) nevoa(p) texturas fixas de 0 a 1    luzDe(cor) → float   claridade
     tinta papel batida desliza periodo                    valores do quadro; batida muda de 0 a 3 no ritmo de "ferve"

   Regra que vale para todos: a pele lisa recebe sombra chapada, nunca linha. Risco em queixo lê como barba. */
const COMUM = `
uniform sampler2D uC,uK,uT,uC2,uK2,uT2,uM;
uniform vec3 tinta,papel; uniform vec2 desliza; uniform float batida,dois,periodo,clarao;
const vec2 TAM=vec2(1080.,1920.);
float acaso(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*1.7+p.y);}
float ruido(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(acaso(i),acaso(i+vec2(1,0)),f.x),mix(acaso(i+vec2(0,1)),acaso(i+vec2(1,1)),f.x),f.y);}
float fibra(vec2 p){return ruido(p)*.5+ruido(p*2.03+7.)*.3+ruido(p*4.1+3.)*.2;}
float nevoa(vec2 p){p+=vec2(ruido(p*.7+2.),ruido(p*.7+51.))*1.6;p=mat2(.8,-.6,.6,.8)*p;float s=ruido(p)*.5;p=mat2(.28,-.96,.96,.28)*p*2.1+7.;s+=ruido(p)*.28;p=mat2(.6,-.8,.8,.6)*p*2.2+3.;return s+ruido(p)*.22;}
float mundoEm(vec2 px){if(dois<.5)return 0.;vec2 g=vec2(ruido(px*.23+11.),ruido(px*.23+71.))-.5;return step(.5,texture(uM,(px+g*7.)/TAM).r);}
vec3 corEm(vec2 px){vec2 u=px/TAM;return mundoEm(px)>.5?texture(uC2,u).rgb:texture(uC,u).rgb;}
vec4 tracoEm(vec2 px){vec2 u=px/TAM;vec4 k=mundoEm(px)>.5?texture(uK2,u):texture(uK,u);return vec4(k.a>.01?k.rgb/k.a:tinta,k.a);}
vec2 tomEm(vec2 px){vec2 u=px/TAM;return mundoEm(px)>.5?texture(uT2,u).rg:texture(uT,u).rg;}
float sombraEm(vec2 px){return tomEm(px).r;}
float lisoEm(vec2 px){return smoothstep(.35,.65,tomEm(px).g);}
float luzDe(vec3 c){return dot(c,vec3(.299,.587,.114));}
/* linhas paralelas que engordam com o tom. a = direção, p = distância entre elas */
float linhas(vec2 px,vec2 a,float p,float tom,float treme){float d=dot(px,a)+(ruido(px*.013)-.5)*treme,l=abs(fract(d/p)-.5)*2.,g=tom*(.84+.32*ruido(px*vec2(.03,.06)));return smoothstep(g+.1,g-.1,l)*step(.015,tom);}
float bordas(vec2 px){vec2 z=px/TAM-.5;return smoothstep(.36,.86,length(z*vec2(.82,1.)));}
`;
export const montarShader = a => `#version 300 es
precision highp float;in vec2 v;out vec4 saida;${COMUM}
${Object.entries(a.ajuste || {}).map(([k, x]) => `uniform ${typeof x === 'string' ? 'vec3' : 'float'} ${k};`).join('')}
${a.glsl}
void main(){vec2 px=vec2(v.x,1.-v.y)*TAM;saida=vec4(clamp(mix(imprime(px),papel,clarao),0.,1.),1.);}`;

export const ACABAMENTOS = {
  /* sem impressão: a cor como foi pintada e a sombra em tom chapado. Bom para vetor limpo e para conferir o desenho */
  limpo: {
    nome: 'limpo', traco: { hachura: 0, falha: 0.35, ferve: 0, marca: 0.3, trama: 0 }, ajuste: { sombra: 0.42 },
    glsl: `vec3 imprime(vec2 px){vec3 c=corEm(px);c=mix(c,c*mix(vec3(1.),tinta*.6+.25,.8),sombraEm(px)*sombra*1.4);vec4 k=tracoEm(px);return mix(c,k.rgb,k.a);}`,
  },

  /* madeira entalhada: tinta com falhas, veio, cor fora de registro, sombra em linhas grossas */
  xilogravura: {
    nome: 'xilogravura', papel: '#f3e5c6', tinta: '#1c110b', traco: { marca: 1 }, ajuste: { registro: 1, falhas: 1 },
    glsl: `vec3 imprime(vec2 px){
 vec2 g=vec2(ruido(px*.23+11.),ruido(px*.23+71.))-.5,g2=vec2(ruido(px*.045+5.),ruido(px*.045+91.))-.5;
 vec3 cs=corEm(px+vec2(3.2,-2.2)*registro+g*2.+g2*5.);
 vec2 q=px+vec2(batida*37.,batida*19.);
 float veio=fibra(vec2(px.x*.0035+ruido(px*.004)*1.6,px.y*.16)),grao=ruido(q*.55)*.6+ruido(q*1.3)*.4;
 float falha=(smoothstep(.62,.80,veio)*.13+smoothstep(.68,.95,grao)*.20)*falhas;
 vec3 cor=mix(cs,papel,falha);cor*=.965+.07*fibra(px*.012);
 vec2 o=px+g2*10.;float tm=sombraEm(o),ink=0.;
 if(tm>.02){vec2 w=px+desliza;ink=linhas(w,vec2(.42,.91),periodo,tm*1.02,22.);if(tm>.62)ink=max(ink,linhas(w,vec2(.93,-.36),periodo*1.15,(tm-.62)*1.9,20.));}
 float liso=lisoEm(px);ink*=1.-liso;cor*=mix(vec3(1.),vec3(.66,.60,.58),tm*liso);
 vec4 k=tracoEm(px+g*2.6+g2*1.6);
 float a=smoothstep(.30,.70,k.a+(ruido(q*.9)-.5)*.30*step(.02,k.a)*step(k.a,.98));
 float sal=(smoothstep(.80,.93,ruido(q*.42)*.55+ruido(q*1.1+9.)*.45)*.8+smoothstep(.70,.86,veio)*.10)*falhas;
 vec3 r=mix(cor,mix(tinta,cor,.10),ink*(1.-sal*.6)*.92);
 r=mix(r,k.rgb*(.96+.1*grao),a*(1.-sal*.42));
 float fib=fibra(px*vec2(.05,.35))*.5+fibra(px*vec2(.31,.04)+40.)*.5;
 r*=.955+.085*fib;r+=(acaso(px+.5)-.5)*.018;
 return r*(1.-.20*bordas(px));}`,
  },

  /* gravura em metal: quase sem cor, linha fina, sombra cruzada em camadas, chapa mal limpa nas bordas */
  'agua-forte': {
    nome: 'agua-forte', papel: '#ece3d0', tinta: '#2a2019', traco: { contorno: 0.42, hachura: 0, volume: 1.15, falha: 1.15, ferve: 6, marca: 1, trama: 0 }, ajuste: { cor: 0.3, trama: 7, sujeira: 1 },
    glsl: `vec3 imprime(vec2 px){
 vec2 g=vec2(ruido(px*.05+5.),ruido(px*.05+91.))-.5;
 vec3 c=corEm(px+g*3.);float L=luzDe(c),liso=lisoEm(px),som=sombraEm(px+g*6.);
 float falta=clamp((luzDe(papel)-L)*1.25,0.,1.);
 /* a pele lisa vira aguada: tom chapado, sem linha */
 vec3 base=mix(papel,papel*mix(vec3(1.),c/max(L,.06)*.92,.55),cor);
 base=mix(base,papel*mix(vec3(.62,.53,.45),c*1.25,.45),liso*clamp(falta*1.1,0.,1.));
 base*=1.-.10*falta*(1.-liso);
 float t=clamp(pow(smoothstep(.12,.95,falta),1.45)*1.05+som*.75,0.,1.)*(1.-liso);t*=smoothstep(.03,.14,t);
 vec2 w=px+desliza;float i=linhas(w,vec2(.52,.85),trama,clamp(t*1.05,0.,.72),16.);
 i=max(i,linhas(w+3.,vec2(-.62,.78),trama*1.07,clamp((t-.34)*1.25,0.,.66),14.));
 i=max(i,linhas(w+7.,vec2(.98,.2),trama*.94,clamp((t-.62)*1.5,0.,.7),12.));
 float seca=smoothstep(.72,.95,ruido(px*.6+batida*17.));
 vec3 r=mix(base,tinta,i*(.80-.35*seca));
 r=mix(r,r*.66,som*liso);
 vec4 k=tracoEm(px+g*2.2);float a=smoothstep(.32,.68,k.a+(ruido(px*.9+batida*7.)-.5)*.26*step(.02,k.a)*step(k.a,.98));
 r=mix(r,mix(k.rgb,tinta,.6),a*(.95-.25*seca));
 float chapa=fibra(px*.006)*.7+fibra(px*vec2(.002,.05))*.3;
 r*=1.-sujeira*(.05+.10*smoothstep(.45,.8,chapa)+.16*bordas(px));
 r*=.97+.05*fibra(px*vec2(.3,.32));return r+(acaso(px+.5)-.5)*.014;}`,
  },

  /* impressora de duas ou três tintas vivas: bolinhas, registro torto, grão. Sem hachura */
  risografia: {
    nome: 'risografia', papel: '#f4f0e6', tinta: '#26304f', traco: { contorno: 0.55, hachura: 0, volume: 1.1, falha: 0.5, ferve: 5, marca: 0.62, trama: 0.9 }, ajuste: { tinta1: '#ff4f7b', tinta2: '#0078bf', tinta3: '#ffd84a', ponto: 9, registro: 1, grao: 1 },
    glsl: `float reticula(vec2 px,float ang,float q){float s=sin(ang),c=cos(ang);vec2 p=mat2(c,-s,s,c)*px/ponto,f=fract(p)-.5;float r=sqrt(clamp(q,0.,1.)/3.1416)*1.16,b=.11;return q>.97?1.:smoothstep(r+b,r-b,length(f))*step(.03,q);}
 float carga(vec2 px,float s){return mix(1.,.80+.34*fibra(px*.008+s)-.22*smoothstep(.66,.9,ruido(px*.75+s+batida*13.)),grao);}
 vec3 imprime(vec2 px){
 vec2 d1=vec2(4.,-3.)*registro,d2=vec2(-3.,3.5)*registro,d3=vec2(1.5,4.)*registro;float liso=lisoEm(px);
 /* três tintas não fecham um preto limpo: o escuro sobe um pouco, e de noite ainda se lê */
 vec3 g=vec3(.86),a=1.-pow(corEm(px+d1),g)/max(papel,.5),b=1.-pow(corEm(px+d2),g)/max(papel,.5),c=1.-pow(corEm(px+d3),g)/max(papel,.5);
 float som=sombraEm(px),m=clamp(a.g*1.02,0.,1.),z=clamp(b.r*1.05,0.,1.),y=clamp(c.b*.95,0.,1.);
 z=clamp(z+som*(.55-.2*liso),0.,1.);
 /* o escuro comum às três tintas sai numa quarta, a do traço: sem isso a cor escura vira lama */
 float neg=min(m,min(z,y));neg=neg*neg*.85;m=clamp(m-neg*.7,0.,1.);z=clamp(z-neg*.45,0.,1.);y=clamp(y-neg*.8,0.,1.);
 float pm=mix(reticula(px,1.31,m),m,.25+.5*liso),pz=mix(reticula(px,.26,z),z,.2+.55*liso),py=mix(reticula(px,0.,y),y,.45+.3*liso);
 vec3 r=papel;
 r*=mix(vec3(1.),tinta3,py*carga(px,3.));
 r*=mix(vec3(1.),tinta1,pm*carga(px,40.)*.96);
 r*=mix(vec3(1.),tinta2,pz*carga(px,90.)*.94);
 r=mix(r,tinta*.95,mix(reticula(px,.78,neg),neg,.55)*(1.-.12*fibra(px*.01)));
 /* cor escura vai quase chapada, com o ponto por cima: retícula cheia apaga a cena noturna */
 vec3 co=pow(corEm(px),vec3(.88));r=mix(r,co*papel*(1.-.3*som),smoothstep(.42,.72,1.-luzDe(co))*.68*(1.-.5*liso));
 vec4 k=tracoEm(px+d2*.6);float t=smoothstep(.35,.65,k.a+(ruido(px*.8+batida*5.)-.5)*.35*step(.02,k.a)*step(k.a,.98));
 r=mix(r,k.rgb*.92,t*carga(px,9.));
 return r*(.975+.04*fibra(px*.35))+(acaso(px+.5)-.5)*.016;}`,
  },

  /* pigmento na água: sem contorno de tinta, borda que escurece, mancha que corre, papel que aparece no grão */
  aquarela: {
    nome: 'aquarela', papel: '#f7f2e6', tinta: '#4a4038', traco: { contorno: 0.3, hachura: 0, volume: 1.25, falha: 1.3, ferve: 0, marca: 0.42, trama: 0.6 }, ajuste: { agua: 1, borda: 1, lapis: 0.75 },
    glsl: `vec3 poca(vec2 px){vec2 g=vec2(nevoa(px*.018+3.),nevoa(px*.018+57.))-.5,h=vec2(ruido(px*.12+9.),ruido(px*.12+33.))-.5;return corEm(px+(g*15.+h*4.)*agua);}
 vec3 imprime(vec2 px){
 vec3 c=poca(px),m=vec3(0.);
 for(int i=0;i<8;i++){float a=float(i)*.7854;m+=poca(px+vec2(cos(a),sin(a))*9.);}m/=8.;
 float liso=lisoEm(px),dif=length(c-m);
 vec3 dens=-log(clamp(c/max(papel,.6),.03,1.));
 float ondas=nevoa(px*.0042+21.),man=smoothstep(.35,.7,ondas),grao=fibra(px*.33),floco=smoothstep(.55,.85,ruido(px*.7)*.6+ruido(px*.23)*.4);
 float q=.66+.55*man+(grao-.5)*.45*(1.-liso*.6)-floco*.16*(1.-liso);
 q+=borda*smoothstep(.03,.22,dif)*.55*(.5+ondas)*(1.-liso*.5);
 vec3 r=papel*exp(-dens*q);
 float som=sombraEm(px+(vec2(nevoa(px*.02),nevoa(px*.02+9.))-.5)*34.);
 r*=mix(vec3(1.),vec3(.60,.63,.76),smoothstep(0.,.8,som)*(.75+.3*man));
 vec4 k=tracoEm(px+(vec2(ruido(px*.06),ruido(px*.06+7.))-.5)*3.);
 float forte=step(.5,luzDe(vec3(1.))-luzDe(k.rgb));
 r=mix(r,k.rgb*1.15,k.a*lapis*(.5+.5*smoothstep(.3,.62,ruido(px*.55)*.6+ruido(px*1.2)*.4))*mix(.7,1.,forte));
 float vale=fibra(px*vec2(.12,.13))*.6+ruido(px*.45)*.4;
 return r*(.945+.09*vale);}`,
  },

  /* cerâmica pintada: tudo em azul de cobalto sobre esmalte branco, placas com rejunte e brilho */
  azulejo: {
    nome: 'azulejo', papel: '#eef1ee', tinta: '#12306e', traco: { contorno: 0.62, hachura: 0, volume: 1.1, falha: 0.9, ferve: 0, marca: 0.7, trama: 0.8 }, ajuste: { placa: 180, azul: '#1f55a8', acento: 0.55, brilho: 1 },
    glsl: `vec3 imprime(vec2 px){
 vec2 n=floor(px/placa),f=fract(px/placa),d=min(f,1.-f)*placa;float al=acaso(n+3.),al2=acaso(n+41.);
 vec2 torto=(vec2(al,al2)-.5)*2.4,q=px+torto+(vec2(ruido(px*.03),ruido(px*.03+8.))-.5)*5.;
 vec3 c=corEm(q);float L=luzDe(c),mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),sat=(mx-mn)/max(mx,.01);
 float t=clamp((luzDe(papel)-L)*1.3+sombraEm(q)*.5,0.,1.);
 /* pele em aguada mais clara que o fundo, para a figura não sumir no azul; a diferença entre tons de pele continua */
 t=mix(t,clamp(t*.62,0.,1.),lisoEm(px));
 /* aguada em degraus macios, com a marca do pincel */
 float pinc=(fibra(vec2(dot(px,vec2(.8,.6))*.012,dot(px,vec2(-.6,.8))*.11))-.5)*.22*(1.-lisoEm(px)*.85)*smoothstep(.02,.3,t);
 float k5=(t+pinc)*4.,deg=(floor(k5)+smoothstep(.25,.75,fract(k5)))/4.;
 vec3 r=papel*mix(vec3(1.),azul,clamp(deg,0.,1.)*.92);r=mix(r,tinta,smoothstep(.8,1.05,deg)*.5);
 float quente=smoothstep(.62,.82,sat)*step(c.b,c.r*.72)*smoothstep(.36,.5,L)*(1.-lisoEm(px));r=mix(r,papel*vec3(.93,.72,.26)*(.75+.35*L),quente*acento);
 vec4 k=tracoEm(q);r=mix(r,tinta*(1.05-.2*ruido(px*.05)),smoothstep(.25,.75,k.a)*.94);
 r*=.965+.06*al;
 float vinco=smoothstep(7.,2.,min(d.x,d.y));r*=1.-.10*vinco;
 float luz=smoothstep(.55,1.,1.-abs(f.x+f.y*.6-.45-.3*al))*.5+smoothstep(.62,.9,fibra(px*.006+al2))*.5;
 r+=brilho*.05*luz+brilho*.10*smoothstep(3.,0.,abs(d.y-5.))*step(f.y,.5)*step(6.,d.x);
 r=mix(r,vec3(.66,.65,.62)*(.85+.25*fibra(px*.2)),smoothstep(2.4,1.2,min(d.x,d.y)));
 return r*(1.-.10*bordas(px));}`,
  },
};
