#!/usr/bin/env node
/* Verifica se um formato cumpre o contrato e se a referência escrita bate com o código.
   node validar-formato.js NOME      um formato (arquivos, kit.md, modelo em cada modo de fala, exemplo)
   node validar-formato.js --motor   referências gerais em referencias/ (desenho, tempo, mapas)
   node validar-formato.js --todos   tudo acima, inclusive os esqueletos
   node validar-formato.js --lista   refaz a tabela de formatos/README.md a partir de cada formato.json */
const fs = require('fs'),
  path = require('path'),
  os = require('os'),
  crypto = require('crypto'),
  { spawn } = require('child_process'),
  { av, has, ajuda, morre, falhou, sh, RAIZ, copiar, exigeDependencias } = require('./comum'),
  { listarFormatos, acharFormato } = require('../motor/formatos');
if (!av[0]) ajuda(__filename);

if (has('--lista')) {
  const f = path.join(RAIZ, 'formatos', 'README.md'),
    t = fs.readFileSync(f, 'utf8'),
    m = /(<!-- formatos -->\n)[\s\S]*?(<!-- \/formatos -->)/;
  if (!m.test(t)) morre('formatos/README.md perdeu as marcas <!-- formatos --> e <!-- /formatos -->');
  const voz = { narrado: 'narrado', 'pouca-fala': 'pouca fala', 'sem-fala': 'sem fala' },
    linhas = listarFormatos()
      .filter(x => !x.meu)
      .map(x => `| [${x.titulo}](${x.nome}/README.md) | ${x.bomPara} | ${x.falas[0] === 'narrado' ? 'Sim' : 'Não'} | ${x.falas.map(q => voz[q]).join(', ')} |`);
  fs.writeFileSync(
    f,
    t.replace(m, `$1| Modelo | Para que serve | Precisa de voz? | Modos |\n|---|---|---|---|\n${linhas.join('\n')}\n$2`),
  );
  console.log(`formatos/README.md: ${linhas.length} formatos na tabela`);
  process.exit();
}
exigeDependencias();
process.env.VIDEO_RAPIDO = '1'; // 3D liso com metade da resolução: basta para validar
/* as telas ocupam memória que o Node não enxerga: sem pedir a limpeza, um vídeo montado atrás do outro passa de 10 GB */
require('v8').setFlagsFromString('--expose-gc');
const gc = require('vm').runInNewContext('gc'),
  limpar = async () => {
    gc();
    await new Promise(setImmediate); // as telas só são soltas depois que o Node respira
    gc();
  };

const SECOES = ['Quando usar', 'Estrutura', 'Ritmo', 'Visual', 'Áudio', 'Erros que descaracterizam', 'Peças do kit'],
  TEXTO =
    'Este é um roteiro de teste para validar o formato. Ele não fala de nenhum tema específico, mas tem frases de tamanhos diferentes! Assim as legendas, os rótulos e as cenas aparecem por tempo suficiente. No fim, uma frase curta.';
const roda =
  script =>
  (...a) =>
    sh(process.execPath, [path.join(__dirname, script), ...a]);

/* projeto temporário igual ao que novo.js e teste-audio.js criam para a pessoa */
async function emProjeto(nome, modo, preparar, fn) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'formato-')),
    d = path.join(base, 'video');
  try {
    roda('novo.js')(d, '--formato', nome, '--fala', modo, '--pedido', 'conferência do formato ' + nome);
    // aqui se prova o modelo, não um vídeo: as etapas de quem cria ficam de fora
    const pj = path.join(d, 'projeto.json'),
      { etapas, ...resto } = JSON.parse(fs.readFileSync(pj, 'utf8'));
    fs.writeFileSync(pj, JSON.stringify(resto, null, 2));
    if (modo === 'narrado') fs.writeFileSync(path.join(d, 'roteiro.txt'), TEXTO);
    preparar(d);
    roda('teste-audio.js')(d);
    return await fn(d);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
    await limpar();
  }
}
const marca = b => crypto.createHash('md5').update(b).digest('hex');

/* monta e assiste ao vídeo inteiro; devolve a lista de problemas */
async function assistir(d, exigente) {
  const { montar } = require('../motor/nucleo'),
    { varrer } = require('../motor/textos'),
    er = [],
    V = await montar(d),
    foto = async (W, t) => {
      await W.frame(t);
      return marca(W.sup.bytes());
    },
    T = [0.1, 0.35, 0.6, 0.85].map(x => V.D * x),
    ida = [];
  for (const t of T) ida.push(await foto(V, t));
  // de trás para a frente, e com a simulação calculada outra vez
  let W = await montar(d, { semCache: true });
  for (let i = T.length - 1; i >= 0; i--)
    if ((await foto(W, T[i])) !== ida[i])
      er.push(
        `a imagem de ${T[i].toFixed(1)} s muda conforme a ordem dos quadros (Math.random, Date ou estado guardado entre quadros?)`,
      );
  W = null;
  await limpar();
  const r = await varrer(V, exigente ? 0.2 : 0.4);
  for (const [k, t] of r.fora) er.push(`texto fora da zona segura: ${k} em ${t.toFixed(1)} s`);
  for (const [k, t] of r.sobre) er.push(`textos sobrepostos: ${k} em ${t.toFixed(1)} s`);
  for (const [a, b] of r.cortado) er.push(`personagem cortado pela borda de ${a.toFixed(1)} a ${b.toFixed(1)} s`);
  if (!V.def.capa || !V.def.capa.linhas) er.push('cena sem capa');
  else await V.frame(V.tempo.em(V.def.capa.em), { capa: true });
  if (!V.F.aviso) er.push('formato.js não tem a peça "aviso"');
  return er;
}

/* ---- referência escrita × código ---- */
const { ler, conferir } = require('../motor/referencia');
const funcoes = o => Object.keys(o).filter(k => typeof o[k] === 'function');
const AF = Object.getPrototypeOf(async () => {}).constructor;
/* ambiente em que os exemplos rodam */
async function bancada(d) {
  const V = await require('../motor/nucleo').montar(d),
    k = V.F.kit,
    c = V.contexto(V.cenas[0], 1, false),
    executa = cod => new AF('k', 'motor', 'c', cod)(k, V.motor, c);
  return {
    V,
    k,
    c,
    /* objetos criados no bloco "preparo" */
    objetos: async preparo =>
      executa(
        `${preparo}\nconst q = {};\n${['C', 'D', 'no', 'M', 'bicho', 'H'].map(n => `if (typeof ${n} !== 'undefined') q.${n} = ${n};`).join('\n')}\nreturn q;`,
      ),
    rodar: async cod => {
      V.sup.comeca();
      const antes = marca(V.sup.bytes());
      await executa(cod);
      return marca(V.sup.bytes()) !== antes;
    },
  };
}
const util = require('../motor/util');
async function conferirMotor() {
  const er = [],
    REF = path.join(RAIZ, 'referencias');
  const faz = async (arq, nomeFormato, monta) =>
    emProjeto(
      nomeFormato,
      'sem-fala',
      () => {},
      async d => {
        const B = await bancada(d),
          R = ler(path.join(REF, arq)),
          o = await B.objetos(R.preparo),
          donos = { k: B.k, c: B.c, motor: B.V.motor, ...o };
        if (o.D) donos['D.G'] = o.D.G;
        er.push(...(await conferir(R, donos, monta(B, o), B.rodar)).map(x => `${arq}: ${x}`));
        console.log(`${arq}: ${R.itens.length} funções conferidas`);
      },
    );
  const nos = o => ({ D: Object.keys(o.D).filter(k => k !== 'G'), 'D.G': Object.keys(o.D.G) });
  await faz('desenho-comum.md', '_esqueleto-2d', B => ({
    k: Object.keys(util),
    c: Object.keys(B.c),
    motor: Object.keys(B.V.motor).filter(k => !(k in util)),
  }));
  await faz('desenho-pixel.md', '_esqueleto-pixel', B => ({ k: funcoes(B.V.sup) }));
  await faz('desenho-2d.md', '_esqueleto-2d', B => ({ k: funcoes(B.V.sup) }));
  await faz('desenho-3d.md', '_esqueleto-pixel', (B, o) => ({ ...nos(o), no: ['malha', 'grupo', 'add', 'escala'] }));
  await faz('desenho-3d-liso.md', '_esqueleto-3d', (B, o) => nos(o));
  await faz('mapas.md', '_esqueleto-2d', (B, o) => ({ M: Object.keys(o.M) }));
  return er;
}
async function conferirKit(f, d) {
  const B = await bancada(d),
    R = ler(path.join(f.pasta, 'kit.md')),
    o = await B.objetos(R.preparo),
    m = B.V.motor,
    S = B.V.sup;
  const donos = { k: B.k, ...o },
    cobrar = { k: Object.keys(B.k).filter(x => x !== 'S' && !(x in S) && !(x in util)) };
  if (o.D) {
    // só o que o formato acrescentou ao mundo 3D do motor
    const base = S.tipo === 'pixel' ? m.criar3d(S) : m.criar3dLiso(S, { escala: 0.1 });
    cobrar.D = Object.keys(o.D).filter(
      x => !(x in base) || (typeof o.D[x] === 'function' && String(o.D[x]) !== String(base[x])),
    );
    if (o.bicho) cobrar.bicho = funcoes(o.bicho);
    if (o.H) cobrar.H = funcoes(o.H);
  }
  const er = await conferir(R, donos, cobrar, B.rodar);
  console.log(`${f.nome}/kit.md: ${R.itens.length} peças conferidas`);
  return er.map(x => 'kit.md: ' + x);
}

async function conferirFormato(nome) {
  let f;
  try {
    f = acharFormato(nome);
  } catch (e) {
    morre(e.message);
  }
  const er = [],
    P = x => path.join(f.pasta, x),
    interno = f.nome.startsWith('_');
  for (const x of [
    'formato.json',
    'formato.js',
    'modelo.js',
    'guia.md',
    'kit.md',
    ...(interno ? [] : ['exemplo/cena.js', 'exemplo/roteiro.txt', 'exemplo/capa.png']),
  ])
    if (!fs.existsSync(P(x))) er.push('falta ' + x);
  for (const c of ['titulo', 'resumo', 'bomPara', 'superficie', 'falas', 'ritmo'])
    if (!JSON.parse(fs.readFileSync(P('formato.json'), 'utf8'))[c]) er.push(`formato.json sem "${c}"`);
  if (!interno && /base para copiar|TODO/i.test(fs.readFileSync(P('formato.json'), 'utf8')))
    er.push('formato.json ainda é o do esqueleto');
  if (fs.existsSync(P('guia.md'))) {
    const g = fs.readFileSync(P('guia.md'), 'utf8');
    for (const s of SECOES) if (!g.includes('## ' + s)) er.push(`guia.md sem a seção "${s}"`);
    if (!interno && /^# Nome do formato/m.test(g)) er.push('guia.md ainda é o do esqueleto');
  }
  if (er.length) return er;
  for (const modo of f.falas) {
    const primeiro = modo === f.falas[0];
    await emProjeto(
      f.nome,
      modo,
      () => {},
      async d => {
        er.push(...(await assistir(d, false)).map(x => `modelo.js (${modo}): ${x}`));
        if (primeiro) er.push(...(await conferirKit(f, d)));
      },
    ).catch(e => er.push(`modelo.js (${modo}): ${e.message}`));
    console.log(`${f.nome}: modelo no modo ${modo}`);
  }
  if (!interno) {
    /* exemplo/ e, se houver, exemplo-<variante>/ */
    for (const ex of fs.readdirSync(f.pasta).filter(x => /^exemplo(-|$)/.test(x))) {
      const pj = fs.existsSync(P(ex + '/projeto.json')) ? JSON.parse(fs.readFileSync(P(ex + '/projeto.json'))) : {};
      await emProjeto(
        f.nome,
        pj.fala || f.falas[0],
        d => {
          for (const x of fs.readdirSync(P(ex))) if (x !== 'projeto.json') copiar(P(ex + '/' + x), path.join(d, x));
        },
        async d => {
          er.push(...(await assistir(d, true)).map(x => `${ex}: ${x}`));
        },
      ).catch(e => er.push(`${ex}: ${e.message}`));
      console.log(`${f.nome}: ${ex}`);
    }
  }
  return er;
}

(async () => {
  if (has('--todos')) {
    const L = ['--motor', ...listarFormatos(true).map(f => f.nome)],
      max = Math.max(1, Math.min(3, require('../motor/nucleo').trabalhos()));
    let ruim = 0;
    const um = async () => {
      while (L.length) {
        const n = L.shift();
        await new Promise(ok => {
          const p = spawn(process.execPath, [__filename, n]);
          let s = '';
          p.stdout.on('data', x => (s += x));
          p.stderr.on('data', x => (s += x));
          p.on('close', (c, sinal) => {
            if (sinal) s += `\nERRO: interrompido pelo sistema (${sinal}), provavelmente por falta de memória. Rode sozinho: validar-formato.js ${n}`;
            if (c || sinal) ruim++;
            console.log(`== ${n}\n${s.trim()}`);
            ok();
          });
        });
      }
    };
    await Promise.all([...Array(max)].map(um));
    console.log(ruim ? `\n${ruim} com problema` : '\nTudo certo');
    process.exit(ruim ? 1 : 0);
  }
  const er = has('--motor') ? await conferirMotor() : await conferirFormato(av[0]);
  if (er.length) morre(`${er.length} problema(s):\n  - ${er.join('\n  - ')}`);
  console.log(has('--motor') ? 'Referências do motor batem com o código' : `Formato ${av[0]} válido`);
})().catch(falhou);
