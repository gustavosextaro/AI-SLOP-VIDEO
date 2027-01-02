/* FILA: um trabalho pesado por vez no computador inteiro (navegador sem janela, render, transcrição), venha de qual projeto vier.
   Trava de verdade: um arquivo que só um processo consegue criar, com o número do dono. Dono morto não segura a vez.
   Antes de começar, espera sobrar memória. Quem roda dentro de um trabalho que já tem a vez não entra de novo.
   AI_SLOP_SEM_FILA=1 desliga (computador forte). AI_SLOP_MEMORIA=15 é o mínimo de memória livre, em %. */
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
const TRAVA = process.env.AI_SLOP_TRAVA || path.join(os.tmpdir(), `ai-slop-video-fila-${typeof process.getuid === 'function' ? process.getuid() : 'u'}.trava`), PASSO = 400;
const dorme = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const vivo = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const dono = () => { try { return JSON.parse(fs.readFileSync(TRAVA, 'utf8')); } catch { return null; } };
/* % de memória que ainda dá para usar. No Mac, "livre" do sistema quase sempre é pouco: conta a que ele devolve na hora */
function memoria() {
  if (process.platform === 'darwin') { const r = spawnSync('memory_pressure', ['-Q'], { encoding: 'utf8', timeout: 5000 }), m = (r.stdout || '').match(/free percentage:\s*(\d+)/); if (m) return +m[1]; }
  if (process.platform === 'linux') try { const s = fs.readFileSync('/proc/meminfo', 'utf8'), v = k => +s.match(new RegExp(k + ':\\s+(\\d+)'))[1]; return Math.round((100 * v('MemAvailable')) / v('MemTotal')); } catch {}
  return Math.round((100 * os.freemem()) / os.totalmem());
}
let dentro = 0;
function tenta(nome) {
  // escreve à parte e cria o nome final de uma vez: ninguém lê trava pela metade
  const meu = `${TRAVA}.${process.pid}`; fs.writeFileSync(meu, JSON.stringify({ pid: process.pid, nome, desde: Date.now() }));
  try { fs.linkSync(meu, TRAVA); return true; } catch (e) { if (e.code !== 'EEXIST') { try { fs.writeFileSync(TRAVA, fs.readFileSync(meu), { flag: 'wx' }); return true; } catch (f) { if (f.code !== 'EEXIST') throw f; } } } finally { fs.rmSync(meu, { force: true }); }
  const d = dono();
  if (d && !vivo(d.pid)) { // dono morreu: só um dos que esperam consegue tirar a trava do caminho
    const fora = `${TRAVA}.velha-${d.pid}-${d.desde}`; try { fs.renameSync(TRAVA, fora); const x = JSON.parse(fs.readFileSync(fora, 'utf8')); if (x.pid !== d.pid || x.desde !== d.desde) fs.linkSync(fora, TRAVA); } catch {} fs.rmSync(fora, { force: true });
  }
  return false;
}
function sair() { if (!dentro || --dentro) return; const d = dono(); if (d && d.pid === process.pid) fs.rmSync(TRAVA, { force: true }); delete process.env.AI_SLOP_NA_FILA; }
/* entra na fila e só volta quando for a vez. Devolve a função que libera */
function entrar(nome = 'trabalho') {
  if (process.env.AI_SLOP_SEM_FILA || (!dentro && process.env.AI_SLOP_NA_FILA && vivo(+process.env.AI_SLOP_NA_FILA))) return () => {};
  let solta = false; const fim = () => { if (!solta) { solta = true; sair(); } };
  if (dentro) { dentro++; return fim; }
  let disse = 0; const t0 = Date.now();
  while (!tenta(nome)) { const d = dono(); if (Date.now() - disse > 60000) { disse = Date.now(); if (d) console.log(`Na fila: esperando "${d.nome}" terminar (há ${Math.round((Date.now() - d.desde) / 60000)} min). Um trabalho pesado por vez evita travar o computador.`); } dorme(PASSO); }
  dentro = 1; process.env.AI_SLOP_NA_FILA = String(process.pid); process.once('exit', () => { dentro = Math.min(dentro, 1); sair(); });
  esperarMemoria(); if (Date.now() - t0 > 5000) console.log('Chegou a vez.'); return fim;
}
function esperarMemoria({ minimo = +process.env.AI_SLOP_MEMORIA || 15, limite = 20 * 60000 } = {}) {
  if (process.env.AI_SLOP_SEM_FILA) return true; const t0 = Date.now(); let disse = false;
  for (let m; (m = memoria()) < minimo; ) { if (!disse) { disse = true; console.log(`Só ${m}% de memória livre. Esperando chegar a ${minimo}%: fechar programas ajuda.`); } if (Date.now() - t0 > limite) throw Error(`o computador ficou ${Math.round(limite / 60000)} min com menos de ${minimo}% de memória livre. Feche programas e rode de novo: o que já ficou pronto é aproveitado`); dorme(2000); }
  return true;
}
module.exports = { entrar, esperarMemoria, memoria, dono, TRAVA };
