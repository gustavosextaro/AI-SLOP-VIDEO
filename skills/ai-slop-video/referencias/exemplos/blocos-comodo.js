// Terror em blocos: cômodo fechado, porta que abre, corredor, vulto e câmera que não sai do cômodo. Roda como está.
// Guia: referencias/tecnicas/blocos.md, "Escuro que se lê" e "Cômodo fechado". Troque gente, lugar e objetos pelos da sua história.
// Medidas em metros: boneco 1,75 de altura; cômodo 4,4 x 5,2 x 2,7; porta 0,95 x 2,05. Chão em y = 0; z cresce para quem assiste.
const elenco = {
  lena: { /* exemplo: troque pelos seus */
    corpo: 'normal', pele: '#e0a47c', cabelo: { tipo: 'rabo', cor: '#5b3620' }, roupa: { tipo: 'sueter', cor: '#c9762e', cor2: '#efe0c0' }, calca: { cor: '#3c4658' }, sapato: '#2b2320', cilios: true,
  },
  vulto: { corpo: 'alto', pele: '#0e1214', cabelo: { tipo: 'careca' }, roupa: { tipo: 'tunica', cor: '#0e1214', cor2: '#0e1214' }, calca: { cor: '#0c1012' }, sapato: '#0c1012' },
};
const PI = Math.PI, X = 2.2, Z = 2.6, H = 2.7, PORTA = { x: 0.75, w: 0.95, h: 2.05 };

/* ---------- o cômodo: quatro paredes, teto e um vão na parede do fundo ---------- */
const parede = (L, K, larg) => { // em pé, no meio da origem, olhando para +z. Frisos e rodapé dão onde a luz pegar
  L.por(K.caixa(larg, H, 0.12, 0.01), 'reboco', '#6d7f78', [0, H / 2, -0.06]);
  L.por(K.caixa(larg, 0.9, 0.05, 0.01), 'madeira', '#4a3326', [0, 0.45, 0.02]);
  L.por(K.caixa(larg, 0.07, 0.1, 0.02), 'madeira', '#6a4a35', [0, 0.93, 0.03]);
  L.por(K.caixa(larg, 0.14, 0.08, 0.02), 'madeira', '#33231a', [0, 0.07, 0.04]);
};
const folha = (L, K, cor, x = 0, z = 0) => { // a folha da porta, com a dobradiça em x
  const w = PORTA.w - 0.03, h = PORTA.h - 0.03; L.por(K.caixa(w, h, 0.06, 0.01), 'madeira', cor, [x + w / 2, h / 2, z]);
  for (const y of [0.3, 0.72]) for (const l of [-1, 1]) L.por(K.caixa(w * 0.68, h * 0.3, 0.03, 0.02), 'madeira', '#5c3a26', [x + w / 2, h * y, z + l * 0.03]);
  for (const l of [-1, 1]) L.por(K.bola(0.04, 1), 'ouro', '#ffffff', [x + w - 0.09, 1, z + l * 0.07]);
};
const lugares = {
  comodo: (L, g, K) => {
    g.userData.dentro = [[-X + 0.1, 0.15, -Z + 0.1], [X - 0.1, H - 0.12, Z - 0.1]]; // até onde a câmera pode ir: ela para aqui e abre a lente
    L.por(K.caixa(2 * X, 0.1, 2 * Z, 0.01), 'chao-madeira', '#6b4c38', [0, -0.05, 0]);
    L.por(K.caixa(2 * X, 0.1, 2 * Z, 0.01), 'reboco', '#3f4a48', [0, H + 0.05, 0]); // teto: é ele que apaga o sol
    L.em([0, 0, Z], PI, L => parede(L, K, 2 * X)); for (const l of [-1, 1]) L.em([l * X, 0, 0], -l * PI / 2, L => parede(L, K, 2 * Z));
    const esq = PORTA.x - PORTA.w / 2 + X, dir = X - PORTA.x - PORTA.w / 2; // a parede do fundo é feita de três pedaços em volta do vão
    L.em([-X + esq / 2, 0, -Z], 0, L => parede(L, K, esq)); L.em([X - dir / 2, 0, -Z], 0, L => parede(L, K, dir));
    L.por(K.caixa(PORTA.w, H - PORTA.h, 0.12, 0.01), 'reboco', '#6d7f78', [PORTA.x, (H + PORTA.h) / 2, -Z - 0.06]);
    for (const l of [-1, 1]) L.por(K.caixa(0.1, PORTA.h + 0.1, 0.2, 0.02), 'madeira', '#33231a', [PORTA.x + l * (PORTA.w / 2 + 0.04), PORTA.h / 2, -Z]);
    L.por(K.caixa(PORTA.w + 0.18, 0.1, 0.2, 0.02), 'madeira', '#33231a', [PORTA.x, PORTA.h + 0.05, -Z]);
    // do outro lado da porta: um pedaço de corredor com parede CLARA. É contra ela que o vulto se recorta
    L.por(K.caixa(2.4, 0.1, 2.6, 0.01), 'chao-madeira', '#4a382c', [PORTA.x, -0.05, -Z - 1.3]); L.por(K.caixa(2.4, H, 0.1, 0.01), 'reboco', '#9fb0a4', [PORTA.x, H / 2, -Z - 2.2]);
    for (const l of [-1, 1]) L.por(K.caixa(0.1, H, 2.3, 0.01), 'reboco', '#7f9086', [PORTA.x + l * 1.2, H / 2, -Z - 1.2]);
    // móveis na frente, no meio e no fundo
    L.em([-1.25, 0, -2.2], 0, L => K.PECAS.estante(L, { semente: 3 })); L.em([-0.2, 0, 0], 0, L => K.PECAS.tapete(L));
    L.em([-1.75, 0, 0.3], PI / 2, L => { K.PECAS.mesa(L, { w: 1.1, f: 0.6 }); L.em([0.25, 0.8, 0], 0, L => K.PECAS.abajur(L, { noite: true })); }); L.em([X - 0.04, 1.7, -0.6], -PI / 2, L => K.PECAS.quadro(L, { w: 0.6, h: 0.75, cor: '#3b4a52' }));
  },
  corredor: (L, g, K) => { // comprido e estreito, com as portas dos dois lados e uma parede clara no fim
    g.userData.dentro = [[-1.05, 0.15, -10.5], [1.05, 2.5, 3.5]];
    L.por(K.caixa(2.4, 0.1, 15, 0.01), 'chao-madeira', '#6b4c38', [0, -0.05, -3.5]); L.por(K.caixa(2.4, 0.1, 15, 0.01), 'reboco', '#39433f', [0, 2.65, -3.5]); L.por(K.caixa(0.8, 0.02, 13, 0.005), 'tecido', '#7a2f2c', [0, 0.01, -3.6]);
    for (const l of [-1, 1]) { L.por(K.caixa(0.1, 2.6, 15, 0.01), 'reboco', '#6d7f78', [l * 1.2, 1.3, -3.5]); L.por(K.caixa(0.05, 0.9, 15, 0.01), 'madeira', '#4a3326', [l * 1.14, 0.45, -3.5]); for (let i = 0; i < 4; i++) L.em([l * 1.13, 0, 0.6 - i * 2.7 - (l > 0 ? 1.2 : 0)], -l * PI / 2, L => { L.por(K.caixa(1.15, 2.15, 0.08, 0.02), 'madeira', '#33231a', [0, 1.07, 0]); folha(L, K, '#8a5a3a', -0.46, 0.05); }); }
    L.por(K.caixa(2.4, 2.6, 0.1, 0.01), 'reboco', '#b4c2b4', [0, 1.3, -10.9]);
  },
};

/* ---------- a porta: a origem da peça é a DOBRADIÇA, por isso girar em y abre. abre: 0 fechada, 1 escancarada para dentro ---------- */
const porta = (K, abre = 0) => K.coisa('porta', L => folha(L, K, '#7a4e33'), [PORTA.x + PORTA.w / 2 - 0.015, 0.01, -Z + 0.02], [0, PI + abre * 1.75, 0]); // dobradiça à direita de quem assiste

/* ---------- luz de interior: três receitas. Uma luz quente perto de quem importa, uma fria atrás do perigo, e mais nada ---------- */
const abajur = (K, g = 1) => { K.lugar('comodo', 'escuro'); K.lampada([-1.25, 1.75, 0.5], { cor: '#ffbe78', forca: 5 * g, alcance: 6 }); };
const atrasDaPorta = (K, g = 1) => K.lampada([PORTA.x, 2.2, -Z - 1.3], { cor: '#cfe6dc', forca: 7 * g, alcance: 5 }); // acende a parede clara, e o vulto fica preto na frente dela

export default palco => palco.blocos({
  elenco, lugares,
  estudos: {
    sozinha: (K, c) => { // interior: a luz quente é dela, o resto do cômodo some
      abajur(K); porta(K, 0);
      K.ator('lena', { p: [-0.35, 0, -0.9], ry: 12, pose: ['parado', 'espia', K.suave(c.u(0.4, 1))], cara: ['neutro', 'desconfia', c.u(0.4, 0.8)], px: K.mix(0, 0.9, c.u(0.3, 0.6)) });
      K.camera({ alvo: 'lena', plano: 'medio', gira: 16, alto: 2 });
    },
    porta: (K, c) => { // a porta se abre sozinha, devagar; ela está de lado, no canto
      const u = K.suave(c.u(0.1, 1.6)); abajur(K, 0.7); atrasDaPorta(K); porta(K, u);
      K.ator('lena', { p: [-0.3, 0, -1.2], ry: 50, pose: ['parado', 'susto', K.chega(c.u(0.5, 0.9))], cara: ['desconfia', 'susto', c.u(0.5, 0.8)] });
      K.camera({ alvo: [0.3, 1.1, -1.6], plano: 'aberto', gira: -10, alto: 3, folga: 1.12, avanca: 0.12 });
    },
    vulto: (K, c) => { // a silhueta se lê porque o fundo DELA está aceso
      abajur(K, 0.25); atrasDaPorta(K, 1.2); porta(K, 1);
      K.vulto('vulto', { p: [PORTA.x, 0, -Z - 0.35], pose: 'parado', com: { bE: [0, 12, 0, 4], bD: [0, 12, 0, 4] }, olhos: K.chega(c.u(0.5, 0.7)) });
      K.camera({ alvo: 'vulto', plano: 'aberto', gira: -6, alto: -2, avanca: 0.16, dentro: [[-X + 0.1, 0.15, -3.2], [X - 0.1, 2.58, Z - 0.1]] });
    },
    corredor: (K, c) => { // três lâmpadas: a do fundo desenha o vulto, a do meio pisca, a quente mostra o chão perto da câmera
      const pisca = Math.sin(c.tl * 23) * Math.sin(c.tl * 7.3) > -0.1 ? 1 : 0.15; K.lugar('corredor', 'escuro');
      K.lampada([0, 2.3, -9.4], { cor: '#d6ead9', forca: 9, alcance: 6 }); K.lampada([0, 2.3, -4.6], { cor: '#cfe0cf', forca: 5 * pisca, alcance: 5 }); K.lampada([0, 1.9, 1.2], { cor: '#ffc98a', forca: 4, alcance: 6 });
      K.vulto('vulto', { p: [0, 0, K.mix(-7.6, -6.6, c.p)], e: 1.15, pose: 'parado', olhos: 1 });
      K.camera({ alvo: [0, 1.25, -5.6], plano: 'geral', alto: 1 });
    },
    rosto: (K, c) => { // close: o rosto se lê, e metade dele fica na sombra
      abajur(K); atrasDaPorta(K, 0.8); porta(K, 0.8);
      K.ator('lena', { p: [-0.3, 0, -0.5], ry: 6, pose: 'medo', cara: ['medo', 'susto', K.chega(c.u(0.6, 0.8))], pisca: 0 });
      K.camera({ alvo: 'lena', plano: 'close', gira: 10, avanca: 0.12 });
    },
  },
  planos: {},
});
