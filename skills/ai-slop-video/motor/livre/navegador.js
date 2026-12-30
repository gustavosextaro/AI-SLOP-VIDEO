/* Conversa com o Chrome, Edge ou Chromium já instalado, sem janela e sem biblioteca extra (protocolo DevTools por pipe).
   AI_SLOP_NAVEGADOR aponta para um executável específico. */
const fs = require('fs'),
  path = require('path'),
  os = require('os'),
  { spawn } = require('child_process');

function candidatos() {
  const e = process.env,
    casa = os.homedir();
  if (process.platform === 'darwin')
    return ['Google Chrome', 'Microsoft Edge', 'Chromium', 'Google Chrome Beta', 'Brave Browser'].flatMap(n =>
      ['/Applications', path.join(casa, 'Applications')].map(b => path.join(b, n + '.app', 'Contents/MacOS', n)),
    );
  if (process.platform === 'win32')
    return [e.PROGRAMFILES, e['PROGRAMFILES(X86)'], e.LOCALAPPDATA]
      .filter(Boolean)
      .flatMap(b => ['Google\\Chrome', 'Microsoft\\Edge', 'Chromium', 'BraveSoftware\\Brave-Browser'].map(m => path.join(b, m, 'Application', m.includes('Edge') ? 'msedge.exe' : m.includes('Brave') ? 'brave.exe' : 'chrome.exe')));
  const nomes = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'microsoft-edge-stable', 'brave-browser'];
  return [...(e.PATH || '').split(':'), '/snap/bin', '/usr/bin'].flatMap(d => nomes.map(n => path.join(d, n)));
}
const achar = () => (process.env.AI_SLOP_NAVEGADOR ? [process.env.AI_SLOP_NAVEGADOR] : candidatos()).find(f => fs.existsSync(f)) || null;
const COMO = {
  darwin: 'brew install --cask google-chrome   (ou baixe em https://www.google.com/chrome)',
  win32: 'o Microsoft Edge já vem no Windows. Se foi removido: winget install Google.Chrome',
  linux: 'instale o Chrome (https://www.google.com/chrome) ou o Chromium da sua distribuição, por exemplo: sudo apt install chromium',
};
const comoInstalar = () => (COMO[process.platform] || COMO.linux) + '. Se já existe em outro lugar, defina AI_SLOP_NAVEGADOR com o caminho do executável';

async function abrir({ escala = 1 } = {}) {
  const exe = achar();
  if (!exe) throw Error(`não encontrei Chrome, Edge nem Chromium, que desenham os vídeos do motor livre. Para resolver: ${comoInstalar()}`);
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'video-nav-')),
    p = spawn(
      exe,
      [
        '--headless=new',
        '--remote-debugging-pipe',
        `--user-data-dir=${perfil}`,
        '--no-first-run',
        '--no-default-browser-check',
        '--hide-scrollbars',
        '--mute-audio',
        '--disable-extensions',
        '--disable-sync',
        '--disable-background-networking',
        '--disable-component-update',
        '--disable-default-apps',
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
        '--disable-backgrounding-occluded-windows',
        '--disable-lcd-text',
        '--font-render-hinting=none',
        '--force-color-profile=srgb',
        '--ignore-gpu-blocklist',
        '--enable-unsafe-swiftshader',
        // nada da internet entra no render: só o servidor local do projeto
        '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1',
        ...(process.platform === 'linux' && process.getuid && process.getuid() === 0 ? ['--no-sandbox'] : []),
        'about:blank',
      ],
      { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] },
    );
  let log = '',
    n = 0,
    vivo = true,
    resto = [];
  const espera = new Map(),
    ouvintes = new Map();
  p.stderr.on('data', d => (log = (log + d).slice(-3000)));
  const morreu = m => {
    vivo = false;
    for (const e of espera.values()) e.no(Error(m));
    espera.clear();
  };
  p.on('error', e => morreu(`não consegui abrir o navegador (${e.code || e.message})`));
  p.on('exit', c => morreu(`o navegador fechou antes da hora (código ${c}). ${log.split('\n').filter(Boolean).slice(-2).join(' ')}`));
  p.stdio[3].on('error', () => {});
  p.stdio[4].on('data', d => {
    for (let i; (i = d.indexOf(0)) >= 0; d = d.subarray(i + 1)) {
      const m = JSON.parse(Buffer.concat([...resto, d.subarray(0, i)]).toString());
      resto = [];
      if (m.id) {
        const e = espera.get(m.id);
        espera.delete(m.id);
        if (e) m.error ? e.no(Error(`${e.met}: ${m.error.message}`)) : e.ok(m.result);
      } else for (const f of ouvintes.get(m.sessionId) || []) f(m.method, m.params);
    }
    if (d.length) resto.push(d);
  });
  const manda = (met, params = {}, sessionId) =>
    new Promise((ok, no) => {
      if (!vivo) return no(Error('o navegador já fechou'));
      espera.set(++n, { ok, no, met });
      p.stdio[3].write(JSON.stringify({ id: n, method: met, params, ...(sessionId ? { sessionId } : {}) }) + '\0');
    });
  const mata = () => {
    if (vivo) {
      vivo = false;
      p.kill('SIGKILL');
    }
    try {
      fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    } catch {}
  };
  process.once('exit', mata);
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(s, () => process.exit(130));

  async function pagina(url) {
    const { targetId } = await manda('Target.createTarget', { url: 'about:blank' }),
      { sessionId } = await manda('Target.attachToTarget', { targetId, flatten: true }),
      cdp = (m, q) => manda(m, q, sessionId),
      erros = [];
    ouvintes.set(sessionId, [
      (m, q) => {
        if (m === 'Runtime.exceptionThrown') erros.push(limpa(q.exceptionDetails.exception && q.exceptionDetails.exception.description || q.exceptionDetails.text));
        if (m === 'Runtime.consoleAPICalled' && /error|warning|log/.test(q.type)) {
          const s = limpa(q.args.map(a => (a.value === undefined ? a.description : a.value)).join(' '));
          if (q.type === 'log') console.log('[cena] ' + s);
          else if (!erros.includes(s)) erros.push(s);
        }
      },
    ]);
    const limpa = s => String(s).replace(/http:\/\/127\.0\.0\.1:\d+\//g, '').split('\n').slice(0, 9).join('\n').slice(0, 1400);
    await cdp('Page.enable');
    await cdp('Runtime.enable');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: escala, mobile: false });
    const avaliar = async (fn, ...a) => {
      const r = await cdp('Runtime.evaluate', { expression: `(${fn})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw Error(limpa((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text));
      return r.result.value;
    };
    await cdp('Page.navigate', { url });
    return {
      cdp,
      avaliar,
      erros,
      foto: async (o = {}) => Buffer.from((await cdp('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true, ...o })).data, 'base64'),
      fechar: () => manda('Target.closeTarget', { targetId }).catch(() => {}),
    };
  }
  return { exe, pagina, versao: async () => (await manda('Browser.getVersion')).product, fechar: async () => {
    await Promise.race([manda('Browser.close').catch(() => {}), new Promise(r => setTimeout(r, 1500))]);
    mata();
  } };
}
module.exports = { achar, abrir, comoInstalar };
