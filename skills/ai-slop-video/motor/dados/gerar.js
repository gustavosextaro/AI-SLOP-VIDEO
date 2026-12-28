#!/usr/bin/env node
/* Só para quem mantém a skill: refaz os mapas compactos a partir dos GeoJSON do Natural Earth (domínio público).
   Baixe em https://github.com/nvkelso/natural-earth-vector/tree/master/geojson e rode:
   node gerar.js PASTA_COM_OS_GEOJSON
   Cada anel vira uma lista de inteiros: centésimos de grau, cada ponto como diferença do anterior. */
const fs = require('fs'),
  path = require('path');
const de = process.argv[2];
if (!de) {
  console.log('Uso: node gerar.js PASTA_COM_OS_GEOJSON');
  process.exit(1);
}
const anel = r => {
  const o = [];
  let x = 0,
    y = 0;
  r.slice(0, -1).forEach(([a, b], i) => {
    const X = Math.round(a * 100),
      Y = Math.round(b * 100);
    if (i && X === x && Y === y) return;
    o.push(X - x, Y - y);
    x = X;
    y = Y;
  });
  return o;
};
const pols = g => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map(p => p.map(anel).filter(a => a.length > 5)).filter(p => p.length);
const casas = v => Math.round(v * 100) / 100;
for (const [saida, arq, info] of [
  ['mundo', 'ne_110m_admin_0_countries', pais],
  ['mundo-detalhado', 'ne_50m_admin_0_countries', pais],
  ['estados', 'ne_50m_admin_1_states_provinces', estado],
]) {
  const j = JSON.parse(fs.readFileSync(path.join(de, arq + '.geojson'), 'utf8')),
    itens = j.features.map(f => ({ ...info(f.properties), p: pols(f.geometry) }));
  fs.writeFileSync(path.join(__dirname, saida + '.json'), JSON.stringify({ fonte: 'Natural Earth, domínio público', arquivo: arq, itens }));
  console.log(saida, itens.length, 'itens');
}
function pais(p) {
  return { id: p.ADM0_A3, nome: p.NAME_PT || p.NAME, en: p.NAME_EN || p.NAME, grupo: p.CONTINENT, c: [casas(p.LABEL_X), casas(p.LABEL_Y)] };
}
function estado(p) {
  return { id: p.iso_3166_2, nome: p.name_pt || p.name, en: p.name_en || p.name, grupo: p.adm0_a3, c: [casas(p.longitude), casas(p.latitude)] };
}
