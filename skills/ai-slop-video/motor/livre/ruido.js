/* Ruído repetível, em JavaScript e em GLSL, e texturas feitas por código. */
const P = new Uint8Array(512);
{
  let s = 1234;
  const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    const j = s % (i + 1);
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
}
const f5 = t => t * t * t * (t * (t * 6 - 15) + 10),
  mix = (a, b, u) => a + (b - a) * u,
  gr = (h, x, y, z) => {
    h &= 15;
    const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z;
    return (h & 1 ? -u : u) + (h & 2 ? -v : v);
  };
/* ruído suave de -1 a 1. rep: período, para textura que se repete sem emenda */
export function ruido(x, y = 0, z = 0, rep = 256) {
  const fl = Math.floor, m = v => ((v % rep) + rep) % rep & 255,
    X = m(fl(x)), Y = m(fl(y)), Z = fl(z) & 255, X1 = m(fl(x) + 1), Y1 = m(fl(y) + 1), Z1 = (Z + 1) & 255;
  x -= fl(x); y -= fl(y); z -= fl(z);
  const u = f5(x), v = f5(y), w = f5(z), h = (a, b, c) => P[P[P[a] + b] + c];
  return mix(mix(mix(gr(h(X, Y, Z), x, y, z), gr(h(X1, Y, Z), x - 1, y, z), u), mix(gr(h(X, Y1, Z), x, y - 1, z), gr(h(X1, Y1, Z), x - 1, y - 1, z), u), v), mix(mix(gr(h(X, Y, Z1), x, y, z - 1), gr(h(X1, Y, Z1), x - 1, y, z - 1), u), mix(gr(h(X, Y1, Z1), x, y - 1, z - 1), gr(h(X1, Y1, Z1), x - 1, y - 1, z - 1), u), v), w);
}
/* camadas de ruído somadas: nuvem, terreno, mancha */
export function fbm(x, y = 0, z = 0, oitavas = 5, rep = 256) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oitavas; i++) {
    s += a * ruido(x, y, z + i * 7.3, rep);
    n += a;
    a /= 2; x *= 2; y *= 2; z *= 2; rep *= 2;
  }
  return s / n;
}
export const glsl = {
  ruido: `
vec3 _h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453123);}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ruido(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
return mix(mix(mix(dot(_h3(i),f),dot(_h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(_h3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(_h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
mix(mix(dot(_h3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(_h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(_h3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(_h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*ruido(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
vec2 celulas(vec2 p){vec2 n=floor(p),f=fract(p);float a=8.,b=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j);vec2 o=vec2(hash(n+g),hash(n+g+57.));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b);}
`,
};
/* pinta uma textura uma vez: palco.pintar(w, h, g => {...}) devolve um canvas */
export function pintar(w, h, fn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  fn(c.getContext('2d', { willReadFrequently: true }), w, h);
  return c;
}
/* por pixel: cor(u, v, x, y) devolve [r, g, b] ou [r, g, b, a], de 0 a 255 */
export const porPixel = (w, h, cor) =>
  pintar(w, h, g => {
    const d = g.createImageData(w, h);
    for (let y = 0, i = 0; y < h; y++)
      for (let x = 0; x < w; x++, i += 4) {
        const c = cor(x / w, y / h, x, y);
        d.data[i] = c[0]; d.data[i + 1] = c[1]; d.data[i + 2] = c[2]; d.data[i + 3] = c[3] === undefined ? 255 : c[3];
      }
    g.putImageData(d, 0, 0);
  });
/* altura(u, v) de 0 a 1 vira mapa de normais (relevo que reage à luz). Emenda nas bordas */
export function relevo(w, h, altura, forca = 2) {
  const a = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) a[y * w + x] = altura(x / w, y / h, x, y);
  const q = (x, y) => a[((y + h) % h) * w + ((x + w) % w)];
  return porPixel(w, h, (u, v, x, y) => {
    const dx = (q(x - 1, y) - q(x + 1, y)) * forca * (w / 256), dy = (q(x, y + 1) - q(x, y - 1)) * forca * (h / 256), n = Math.hypot(dx, dy, 1);
    return [(dx / n) * 127 + 128, (dy / n) * 127 + 128, (1 / n) * 127 + 128];
  });
}
