/* Servidor só desta máquina (127.0.0.1), aberto durante o render. Entrega o motor, as bibliotecas instaladas e a pasta do vídeo. */
const http = require('http'),
  fs = require('fs'),
  path = require('path'),
  { spawnSync } = require('child_process'),
  { PESSOAL } = require('../formatos');
const TIPO = { js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', html: 'text/html; charset=utf-8', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf', wav: 'audio/wav', mp3: 'audio/mpeg', m4a: 'audio/mp4' };
const LIB = path.join(PESSOAL, 'node_modules'),
  FONTES = path.join(LIB, '@fontsource');

/* todas as fontes instaladas viram @font-face; o navegador só carrega a que a cena usar */
let css;
function fontesCss() {
  if (css !== undefined) return css;
  css = '';
  for (const f of fs.existsSync(FONTES) ? fs.readdirSync(FONTES).sort() : []) {
    for (const a of fs.readdirSync(path.join(FONTES, f)).filter(a => /^\d+(-italic)?\.css$/.test(a)))
      css += fs.readFileSync(path.join(FONTES, f, a), 'utf8').replace(/url\(\.\//g, `url(/lib/@fontsource/${f}/`).replace(/font-display:[^;]+;/g, '');
  }
  return css;
}
const familias = () => [...new Set([...fontesCss().matchAll(/font-family: ?'([^']+)'/g)].map(m => m[1]))];

function clipe(pasta, q) {
  const src = path.resolve(pasta, q.get('f')),
    fps = +q.get('fps') || 30,
    larg = +q.get('largura') || 1080,
    st = fs.statSync(src),
    nome = `${path.basename(src)}-${st.size}-${larg}-${fps}`,
    dir = path.join(pasta, 'saida', 'cache', nome);
  if (!fs.existsSync(path.join(dir, 'ok'))) {
    fs.mkdirSync(dir, { recursive: true });
    const r = spawnSync('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-i', src, '-vf', `fps=${fps},scale=${larg}:-2`, '-q:v', '3', path.join(dir, '%05d.jpg')], { encoding: 'utf8' });
    if (r.status) throw Error('clipe: ' + r.stderr);
    fs.writeFileSync(path.join(dir, 'ok'), '');
  }
  return { base: `/projeto/saida/cache/${encodeURIComponent(nome)}/`, n: fs.readdirSync(dir).filter(f => f.endsWith('.jpg')).length, fps };
}

/* dados: o que a página pergunta ao abrir (projeto, palavras, falas). recebe: áudio gerado pela página */
function servir(pasta, dados) {
  const raizes = { livre: __dirname, motor: path.join(__dirname, '..'), lib: LIB, projeto: pasta },
    recebidos = {};
  const srv = http.createServer((q, s) => {
    const manda = (c, tipo, corpo) => {
      s.writeHead(c, { 'content-type': tipo, 'cache-control': 'no-store' });
      s.end(corpo);
    };
    try {
      const u = new URL(q.url, 'http://x'),
        p = decodeURIComponent(u.pathname);
      if (q.method === 'POST' && p.startsWith('/recebe/')) {
        const b = [];
        q.on('data', d => b.push(d));
        q.on('end', () => {
          recebidos[p.slice(8)] = Buffer.concat(b);
          manda(200, 'text/plain', 'ok');
        });
        return;
      }
      if (q.method !== 'GET') return manda(405, 'text/plain', '');
      if (p === '/') return manda(200, TIPO.html, fs.readFileSync(path.join(__dirname, 'pagina.html')));
      if (p === '/dados.json') return manda(200, TIPO.json, JSON.stringify({ ...dados, familias: familias() }));
      if (p === '/fontes.css') return manda(200, TIPO.css, fontesCss());
      if (p === '/clipe') return manda(200, TIPO.json, JSON.stringify(clipe(pasta, u.searchParams)));
      const [, r, ...resto] = p.split('/'),
        base = raizes[r],
        f = base && path.resolve(base, resto.join('/'));
      if (!f || (f !== base && !f.startsWith(base + path.sep)) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return manda(404, 'text/plain', `não existe: ${p}`);
      s.writeHead(200, { 'content-type': TIPO[path.extname(f).slice(1).toLowerCase()] || 'application/octet-stream', 'cache-control': 'max-age=600' });
      fs.createReadStream(f).pipe(s);
    } catch (e) {
      manda(500, 'text/plain', e.message);
    }
  });
  return new Promise((ok, no) => {
    srv.on('error', no);
    srv.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${srv.address().port}/`, recebidos, fechar: () => (srv.close(), srv.closeAllConnections && srv.closeAllConnections()) }));
  });
}
module.exports = { servir, familias, LIB };
