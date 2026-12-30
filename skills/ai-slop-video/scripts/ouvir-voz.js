#!/usr/bin/env node
/* Abre uma página para a PESSOA ouvir a voz e dizer se está boa. É o único caminho para o estado "ouvida".
   node ouvir-voz.js PASTA [--sem-abrir]
   O botão de aprovar só acende depois que o áudio tocou inteiro. Quem monta o vídeo não pode responder no lugar da pessoa:
   se ninguém puder ouvir agora, a entrega segue como "conferida", com o aviso de que falta ouvir. */
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process'),
  { av, has, ajuda, morre, falhou } = require('./comum'),
  voz = require('../motor/voz');
/* separado para os testes: decide se a resposta da página vale, e anota */
function registrar(pasta, r, segundosAbertos, duracao) {
  const f = path.join(pasta, 'audio/fidelidade.json');
  if (!fs.existsSync(f)) return { ok: false, erro: 'rode alinhar.js antes' };
  const q = JSON.parse(fs.readFileSync(f, 'utf8')), sha256 = voz.digital(pasta), em = new Date().toISOString();
  if (r.problema) { q.problema = { sha256, em, nota: String(r.problema).slice(0, 400) }; delete q.ouvida; }
  else {
    if (r.robo) return { ok: false, erro: 'esta página está sendo aberta por um programa, não por uma pessoa' };
    if (!(r.ouvido >= 0.97) || segundosAbertos < duracao * 0.6) return { ok: false, erro: 'o áudio ainda não tocou inteiro' };
    q.ouvida = { sha256, em, pagina: 1 };
    delete q.problema;
  }
  fs.writeFileSync(f, JSON.stringify(q, null, 1));
  return { ok: true, estado: voz.estadoDaVoz(pasta) };
}
module.exports = { registrar };
if (require.main !== module) return;
if (!av[0]) ajuda(__filename);
const L = voz.audios(av[0]);
if (!L.length) morre('este projeto não tem voz alinhada');
const D = L.map(q => voz.lerVoz(q.arquivo).length / voz.SR), total = D.reduce((a, b) => a + b, 0), S = voz.suspeitasDe(av[0]);
let aberta = 0;
const falas = L.map((q, i) => ({ d: D[i], palavras: q.words.map((w, k) => ({ t: w.text, a: w.start, b: w.end, s: (S.find(s => s.arquivo === path.basename(q.arquivo) && s.i === k) || {}).motivo })) }));
const pagina = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Ouvir a voz</title>
<style>body{font:20px/1.7 system-ui,sans-serif;max-width:720px;margin:40px auto;padding:0 20px;background:#faf8f3;color:#222}h1{font-size:28px}audio{width:100%}span{border-radius:5px;padding:1px 2px;cursor:pointer}.agora{background:#ffd95a}.s{outline:2px solid #d8452e}
button{font:600 20px system-ui;padding:14px 22px;border:0;border-radius:12px;margin:8px 8px 8px 0;background:#1f7a4d;color:#fff}button:disabled{background:#bbb}button.n{background:#a33}textarea{width:100%;font:18px system-ui;height:70px}#e{font-weight:600}</style>
<h1>Ouça a voz do vídeo até o fim</h1><p>Repare em palavra errada, sotaque, frase cortada e volume. Clique numa palavra para ir até ela. As contornadas em vermelho têm tempo suspeito.</p>
<div id="f"></div><p id="e">Ouvido: 0%</p><button id="ok" disabled>Ouvi tudo e está boa</button><br><textarea id="nota" placeholder="Se algo está errado, escreva o que é e onde"></textarea><br><button class="n" id="nao">Tem problema</button>
<script>const F=${JSON.stringify(falas).replace(/</g, '\\u003c')},T=${total},ouvi=F.map(f=>new Set()),f=document.getElementById('f'),e=document.getElementById('e'),ok=document.getElementById('ok');
F.forEach((q,i)=>{const a=document.createElement('audio');a.controls=true;a.src='/audio/'+i;f.append(a);const p=document.createElement('p'),W=q.palavras.map(w=>{const s=document.createElement('span');s.textContent=w.t;if(w.s){s.className='s';s.title=w.s}s.onclick=()=>{a.currentTime=Math.max(0,w.a-.3);a.play()};p.append(s,' ');return s});f.append(p);
setInterval(()=>{if(a.paused)return;ouvi[i].add(Math.floor(a.currentTime*4));q.palavras.forEach((w,k)=>W[k].classList.toggle('agora',a.currentTime>=w.a&&a.currentTime<w.b+.05));const u=parte();e.textContent='Ouvido: '+Math.floor(u*100)+'%';ok.disabled=u<.97},100)});
const parte=()=>Math.min(1,F.reduce((s,q,i)=>s+Math.min(q.d,ouvi[i].size/4+.25),0)/T),manda=async b=>{const r=await(await fetch('/resposta',{method:'POST',body:JSON.stringify(b)})).json();e.textContent=r.ok?'Anotado. Pode fechar esta página.':r.erro;if(r.ok)ok.disabled=true};
ok.onclick=()=>manda({ouvido:parte(),robo:!!navigator.webdriver});document.getElementById('nao').onclick=()=>{const n=document.getElementById('nota').value.trim();n?manda({problema:n}):(e.textContent='Escreva o que está errado.')};</script>`;
const srv = http.createServer((q, s) => {
  const m = q.url.match(/^\/audio\/(\d+)$/);
  if (q.method === 'POST' && q.url === '/resposta') {
    let b = '';
    q.on('data', d => (b += d));
    q.on('end', () => {
      let r;
      try { r = registrar(av[0], JSON.parse(b), (Date.now() - aberta) / 1000, total); } catch (e) { r = { ok: false, erro: e.message }; }
      s.writeHead(200, { 'content-type': 'application/json' });
      s.end(JSON.stringify(r));
      if (r.ok) { console.log('Resposta da pessoa anotada. ' + r.estado.texto); setTimeout(() => process.exit(0), 500); }
    });
  } else if (m && L[m[1]]) {
    const f = L[m[1]].arquivo, n = fs.statSync(f).size, g = (q.headers.range || '').match(/bytes=(\d+)-(\d*)/), a = g ? +g[1] : 0, z = g && g[2] ? Math.min(n - 1, +g[2]) : n - 1;
    s.writeHead(g ? 206 : 200, { 'content-type': 'audio/wav', 'accept-ranges': 'bytes', 'content-length': z - a + 1, ...(g && { 'content-range': `bytes ${a}-${z}/${n}` }) });
    fs.createReadStream(f, { start: a, end: z }).pipe(s);
  } else if (q.url === '/') { aberta = Date.now(); s.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); s.end(pagina); }
  else { s.writeHead(404); s.end(); }
});
srv.on('error', falhou);
srv.listen(0, '127.0.0.1', () => {
  const u = `http://127.0.0.1:${srv.address().port}/`;
  console.log(`Página para a pessoa ouvir a voz (${total.toFixed(0)} s): ${u}\nEsperando a resposta, por até 60 minutos...`);
  if (!has('--sem-abrir')) { const [c, ...a] = { darwin: ['open', u], win32: ['cmd', '/c', 'start', '', u] }[process.platform] || ['xdg-open', u]; spawn(c, a, { stdio: 'ignore' }).on('error', () => console.log('Abra o endereço acima no navegador.')); }
  setTimeout(() => { console.log('Ninguém respondeu. O estado da voz não mudou.'); process.exit(3); }, 3.6e6);
});
