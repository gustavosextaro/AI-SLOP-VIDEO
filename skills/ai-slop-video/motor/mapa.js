/* Mapas vetoriais leves. Dados: Natural Earth (domínio público) ou um GeoJSON da própria pessoa.
   Servem em qualquer superfície: poligonos() devolve pontos de tela; desenhar() usa o ctx da tela 2D.
   Câmera: { tipo: 'globo' | 'plano', lon, lat, zoom, x, y, giro }
     lon/lat = ponto do mundo no centro · x/y = onde ele fica na tela · zoom = raio do globo em unidades da tela
   Fronteiras do Natural Earth são as de fato e atuais: em disputa ou em mapa histórico, confira a fonte. */
const fs = require('fs'),
  path = require('path');
const { clamp, lerp } = require('./util');
const RAD = Math.PI / 180,
  MEM = new Map();

const abre = a => {
  const o = [];
  let x = 0,
    y = 0;
  for (let i = 0; i < a.length; i += 2) o.push([(x += a[i]) / 100, (y += a[i + 1]) / 100]);
  return adensa(o);
};
/* lados compridos ganham pontos no meio, para acompanhar a curva do globo */
function adensa(r, max = 3) {
  const o = [];
  r.forEach((p, i) => {
    const q = r[(i + 1) % r.length],
      n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / max);
    for (let k = 0; k < Math.max(1, n); k++) o.push(n > 1 ? [lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)] : p);
  });
  return o;
}
const area = r => Math.abs(r.reduce((s, p, i) => s + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0)) / 2;

function projetar(cam, lon, lat) {
  const { tipo = 'globo', zoom = 400, x = 540, y = 860, giro = 0 } = cam;
  let u, v, z;
  if (tipo === 'plano') {
    const m = b => Math.log(Math.tan(Math.PI / 4 + (clamp(b, -84, 84) * RAD) / 2));
    u = (lon - cam.lon) * RAD;
    v = m(lat) - m(cam.lat);
    z = 1;
  } else {
    const l = (lon - cam.lon) * RAD,
      f = lat * RAD,
      f0 = cam.lat * RAD;
    u = Math.cos(f) * Math.sin(l);
    v = Math.cos(f0) * Math.sin(f) - Math.sin(f0) * Math.cos(f) * Math.cos(l);
    z = Math.sin(f0) * Math.sin(f) + Math.cos(f0) * Math.cos(f) * Math.cos(l);
  }
  const c = Math.cos(giro),
    s = Math.sin(giro);
  return [x + (u * c + v * s) * zoom, y + (u * s - v * c) * zoom, z];
}

/* anel em graus → pontos na tela; [] quando está do outro lado do globo */
function anelNaTela(r, cam) {
  if (cam.tipo === 'plano') {
    let m = 0;
    for (const p of r) m += p[0];
    const d = Math.round((cam.lon - m / r.length) / 360) * 360;
    return r.map(p => projetar(cam, p[0] + d, p[1]));
  }
  const { zoom = 400, x = 540, y = 860 } = cam,
    P = r.map(p => projetar(cam, p[0], p[1]));
  if (P.every(p => p[2] < 0)) return [];
  if (P.every(p => p[2] >= 0)) return P;
  // a parte escondida corre pela borda do globo
  const o = [];
  let ult = null;
  for (const p of P) {
    if (p[2] >= 0) {
      o.push(p);
      ult = null;
      continue;
    }
    const a = Math.atan2(p[1] - y, p[0] - x);
    if (ult !== null) {
      let d = a - ult;
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      const n = Math.ceil(Math.abs(d) / 0.06);
      for (let k = 1; k < n; k++) o.push([x + Math.cos(ult + (d * k) / n) * zoom, y + Math.sin(ult + (d * k) / n) * zoom, 0]);
    }
    o.push([x + Math.cos(a) * zoom, y + Math.sin(a) * zoom, 0]);
    ult = a;
  }
  return o;
}

function criarMapa(itens) {
  const por = new Map(itens.map(i => [i.id, i]));
  const item = id => {
    if (!por.has(id)) throw Error(`"${id}" não está neste mapa. Ex.: ${[...por.keys()].slice(0, 12).join(', ')}...`);
    return por.get(id);
  };
  const poligonos = (id, cam) => item(id).poligonos.map(p => p.map(r => anelNaTela(r, cam)).filter(r => r.length > 2)).filter(p => p.length);
  const M = {
    itens,
    ids: [...por.keys()],
    item,
    projetar,
    poligonos,
    /* maior anel de um item, em graus: a ilha principal, sem as pequenas */
    contorno: id => item(id).poligonos.map(p => p[0]).sort((a, b) => area(b) - area(a))[0],
    /* desenha no ctx da tela 2D. cor e borda aceitam texto ou função (item) → cor; null não pinta */
    desenhar(ctx, cam, { ids = M.ids, cor = '#d9cfb8', borda = '#ffffff', larg = 2 } = {}) {
      const val = (v, i) => (typeof v === 'function' ? v(i) : v);
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineWidth = larg;
      if (cam.tipo !== 'plano') {
        ctx.beginPath();
        ctx.arc(cam.x === undefined ? 540 : cam.x, cam.y === undefined ? 860 : cam.y, cam.zoom || 400, 0, 7);
        ctx.clip();
      }
      for (const id of ids) {
        const i = item(id),
          c = val(cor, i),
          b = val(borda, i);
        ctx.beginPath();
        for (const p of poligonos(id, cam))
          for (const r of p) {
            r.forEach((q, k) => (k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
            ctx.closePath();
          }
        if (c) {
          ctx.fillStyle = c;
          ctx.fill('evenodd');
        }
        if (b && larg) {
          ctx.strokeStyle = b;
          ctx.stroke();
        }
      }
      ctx.restore();
    },
    /* linhas de latitude e longitude */
    grade(ctx, cam, { passo = 15, cor = '#ffffff33', larg = 1.5 } = {}) {
      ctx.save();
      ctx.strokeStyle = cor;
      ctx.lineWidth = larg;
      const linha = f => {
        ctx.beginPath();
        let on = false;
        for (let k = 0; k <= 90; k++) {
          const [x, y, z] = projetar(cam, ...f(k / 90));
          if (z < 0) on = false;
          else if (on) ctx.lineTo(x, y);
          else {
            ctx.moveTo(x, y);
            on = true;
          }
        }
        ctx.stroke();
      };
      for (let l = -180; l < 180; l += passo) linha(u => [l, -84 + u * 168]);
      for (let b = -75; b <= 75; b += passo) linha(u => [cam.lon - 180 + u * 360, b]);
      ctx.restore();
    },
    /* câmera que faz os itens caberem na caixa {x0,y0,x1,y1} */
    enquadrar(ids, caixa, { tipo = 'globo', margem = 0.06 } = {}) {
      const L = [].concat(ids).flatMap(id => (Array.isArray(id) ? [id] : M.contorno(id))),
        l0 = L[0][0],
        P = L.map(([a, b]) => [a - Math.round((a - l0) / 360) * 360, b]),
        mm = k => [Math.min(...P.map(p => p[k])), Math.max(...P.map(p => p[k]))],
        [a0, a1] = mm(0),
        [b0, b1] = mm(1),
        cam = { tipo, lon: (a0 + a1) / 2, lat: (b0 + b1) / 2, zoom: 100, x: 0, y: 0 },
        Q = P.map(p => projetar(cam, ...p)),
        ex = k => [Math.min(...Q.map(q => q[k])), Math.max(...Q.map(q => q[k]))],
        [x0, x1] = ex(0),
        [y0, y1] = ex(1),
        k = Math.min((caixa.x1 - caixa.x0) / (x1 - x0), (caixa.y1 - caixa.y0) / (y1 - y0)) * (1 - 2 * margem);
      return { ...cam, zoom: 100 * k, x: (caixa.x0 + caixa.x1) / 2 - ((x0 + x1) / 2) * k, y: (caixa.y0 + caixa.y1) / 2 - ((y0 + y1) / 2) * k };
    },
  };
  return M;
}

/* mapas da skill: 'mundo' (leve), 'mundo-detalhado' (para aproximar) e 'estados' (Brasil, EUA, Canadá e outros 6) */
function mapa(nome = 'mundo') {
  if (MEM.has(nome)) return MEM.get(nome);
  const f = path.join(__dirname, 'dados', nome + '.json');
  if (!fs.existsSync(f)) throw Error(`mapa "${nome}" não existe: use mundo, mundo-detalhado ou estados`);
  const M = criarMapa(
    JSON.parse(fs.readFileSync(f, 'utf8')).itens.map(i => ({
      id: i.id,
      nome: i.nome,
      en: i.en,
      grupo: i.grupo,
      centro: i.c,
      poligonos: i.p.map(p => p.map(abre)),
    })),
  );
  MEM.set(nome, M);
  return M;
}
/* GeoJSON da pessoa (fronteira antiga, rota de bairro). id vem de feature.id ou da propriedade indicada */
function geojson(arquivo, { id = 'id', nome = 'name' } = {}) {
  const j = JSON.parse(fs.readFileSync(arquivo, 'utf8')),
    F = j.type === 'FeatureCollection' ? j.features : [j.type === 'Feature' ? j : { geometry: j, properties: {} }];
  return criarMapa(
    F.filter(f => f.geometry && /Polygon$/.test(f.geometry.type)).map((f, i) => {
      const G = f.geometry,
        P = (G.type === 'Polygon' ? [G.coordinates] : G.coordinates).map(p => p.map(r => adensa(r.slice(0, -1)))),
        q = f.properties || {},
        r = P[0][0];
      return {
        id: String(q[id] || f.id || i),
        nome: q[nome] || '',
        en: q[nome] || '',
        grupo: '',
        centro: [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length],
        poligonos: P,
      };
    }),
  );
}
/* contorno A vira contorno B (u de 0 a 1). Serve para fronteira que muda e para qualquer par de formas fechadas */
function morfar(A, B, u, n = 240) {
  const par = morfar.mem.get(A) || new Map();
  morfar.mem.set(A, par);
  let q = par.get(B);
  if (!q || q.n !== n) {
    const passo = r => {
        const c = [0];
        r.forEach((p, i) => c.push(c[i] + Math.hypot(r[(i + 1) % r.length][0] - p[0], r[(i + 1) % r.length][1] - p[1])));
        let k = 0;
        return [...Array(n)].map((_, i) => {
          const d = (c.at(-1) * i) / n;
          while (c[k + 1] < d) k++;
          const t = (d - c[k]) / (c[k + 1] - c[k] || 1),
            a = r[k],
            b = r[(k + 1) % r.length];
          return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
        });
      },
      giro = r => Math.sign(r.reduce((s, p, i) => s + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0)),
      a = passo(A),
      b = passo(giro(A) === giro(B) ? B : [...B].reverse());
    let melhor = 0,
      min = Infinity;
    for (let s = 0; s < n; s++) {
      let d = 0;
      for (let i = 0; i < n && d < min; i += 3) d += (a[i][0] - b[(i + s) % n][0]) ** 2 + (a[i][1] - b[(i + s) % n][1]) ** 2;
      if (d < min) {
        min = d;
        melhor = s;
      }
    }
    q = { n, a, b: a.map((_, i) => b[(i + melhor) % n]) };
    par.set(B, q);
  }
  return u <= 0 ? A : u >= 1 ? B : q.a.map((p, i) => [lerp(p[0], q.b[i][0], u), lerp(p[1], q.b[i][1], u)]);
}
morfar.mem = new WeakMap();
module.exports = { mapa, geojson, criarMapa, morfar, projetar, anelNaTela };
