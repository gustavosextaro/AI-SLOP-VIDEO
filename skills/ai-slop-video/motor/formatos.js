/* Lista e localiza formatos. Não depende de nenhuma biblioteca instalada.
   A pasta da skill é trocada inteira a cada atualização. Por isso o que é da pessoa mora fora dela, em PESSOAL:
     node_modules/   biblioteca de desenho      formatos/   formatos que ela criou      modelos/   transcrição
   Padrão: ~/.ai-slop-video. A variável AI_SLOP_VIDEO aponta para outro lugar. */
const fs = require('fs'),
  path = require('path'),
  os = require('os'),
  Modulo = require('module');
const RAIZ = path.join(__dirname, '..'),
  PASTA = path.join(RAIZ, 'formatos'),
  PESSOAL = path.resolve(process.env.AI_SLOP_VIDEO || path.join(os.homedir(), '.ai-slop-video')),
  MEUS = path.join(PESSOAL, 'formatos');

/* a biblioteca de desenho vem de PESSOAL, para quem quer que a peça (motor, formato ou cena) */
const LIB = '@napi-rs/canvas',
  procura = Modulo._resolveFilename;
Modulo._resolveFilename = function (pedido, ...resto) {
  if (pedido === LIB)
    try {
      return procura.call(this, path.join(PESSOAL, 'node_modules', LIB), ...resto);
    } catch {}
  return procura.call(this, pedido, ...resto);
};

/* narrado: a voz manda no tempo · pouca-fala: a cena manda, com frases curtas · sem-fala: só tela, trilha e efeitos */
const FALAS = ['narrado', 'pouca-fala', 'sem-fala'];

/* pastas que começam com _ são esqueletos para copiar: só aparecem com todos = true.
   Um formato da pessoa com o mesmo nome de um da skill vale no lugar dele */
function listarFormatos(todos = false) {
  const achados = new Map();
  for (const [base, meu] of [
    [PASTA, false],
    [MEUS, true],
  ])
    for (const f of fs.existsSync(base) ? fs.readdirSync(base) : []) {
      const j = path.join(base, f, 'formato.json');
      if ((!todos && f.startsWith('_')) || !fs.existsSync(j)) continue;
      try {
        achados.set(f, { falas: ['narrado'], ...JSON.parse(fs.readFileSync(j, 'utf8')), pasta: path.join(base, f), nome: f, meu });
      } catch (e) {
        console.error(`Aviso: ignorei ${j}, que tem erro de escrita (${e.message})`);
      }
    }
  return [...achados.values()];
}

/* aceita a pasta ("low-poly-retro") ou o nome mostrado ("Low-poly retrô"), com ou sem acento e maiúscula */
const simples = s =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
function acharFormato(nome) {
  const L = listarFormatos(true),
    n = simples(String(nome)),
    f = L.find(f => f.nome === nome) || L.find(f => !f.nome.startsWith('_') && (f.nome === n || simples(f.titulo || '') === n));
  if (!f)
    throw Error(
      `formato "${nome}" não existe. Disponíveis: ${listarFormatos()
        .map(f => f.nome)
        .join(', ')}`,
    );
  return f;
}
module.exports = { RAIZ, PESSOAL, MEUS, LIB, FALAS, listarFormatos, acharFormato };
