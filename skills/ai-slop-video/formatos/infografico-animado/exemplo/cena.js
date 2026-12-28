/* Exemplo do formato: quanta água vai embora na ducha. Leia para aprender a técnica, não para reaproveitar o assunto.
   Cada frase vira UMA imagem: ducha que engole água → galões enchendo → comparação com um dia → registro → queda → festa.
   Funções k.* em kit.md e referencias/desenho-2d.md; c.* em referencias/desenho-comum.md. */
module.exports = k => {
  const { S, COR, FORMA, CX, lerp, clamp } = k,
    PELE = '#c9703f',
    TAU = Math.PI * 2;

  /* ---------- objetos do tema ---------- */
  /* chuveiro com cara: é ele o vilão da história. Origem no centro do crivo */
  function chuveiro(x, y, e, t, o = {}) {
    S.grupo({ x, y, esc: e, rot: o.rot }, () => {
      S.linha([[0, -150], [0, -330], [-230, -330]], { cor: '#5b6fd8', larg: 46 });
      S.linha([[-8, -150], [-8, -322], [-230, -338]], { cor: '#a9b8ff', larg: 12 });
      k.solido('M-60 -170 L60 -170 C84 -150 190 -70 200 0 L-200 0 C-190 -70 -84 -150 -60 -170Z', '#8fa4ff', { vol: 30 });
      k.solido(P => P.roundRect(-214, -10, 428, 48, 24), '#4f62d6', { vol: 14 });
      for (let i = -5; i <= 5; i++) S.circ(i * 34, 26, 7, { cor: '#1b2a8c' });
      k.rosto(0, -88, 0.8, { t, olho: 'grande', bochecha: false, ...o.rosto });
    });
  }
  /* banheiro: parede de azulejo, janela, prateleira e box. Desenhado uma vez */
  const BANHEIRO = k.tela(1080, 1920, g => {
    const d = g.createLinearGradient(0, 0, 0, 1920);
    d.addColorStop(0, '#0b56d8');
    d.addColorStop(0.7, '#12b4ee');
    d.addColorStop(1, '#5fe6f5');
    g.fillStyle = d;
    g.fillRect(0, 0, 1080, 1920);
    for (let y = 0; y < 13; y++)
      for (let x = -1; x < 8; x++) {
        const h = k.h2(x, y);
        g.fillStyle = h > 0.86 ? '#ffffff2e' : h > 0.6 ? '#ffffff16' : '#0632a814';
        g.beginPath();
        g.roundRect(x * 156 + (y % 2) * 78 + 5, y * 126 + 5, 146, 116, 12);
        g.fill();
      }
    // luz entrando
    g.fillStyle = '#ffffff1c';
    g.beginPath();
    g.moveTo(1080, 360);
    g.lineTo(1080, 820);
    g.lineTo(120, 1640);
    g.lineTo(-100, 1300);
    g.fill();
  });
  function prateleira() {
    S.ret(806, 948, 330, 30, { r: 12, cor: '#0a3fb0' });
    S.ret(806, 940, 330, 26, { r: 12, cor: '#ffd84a' });
    k.solido(FORMA.garrafa, COR.rosa, { x: 876, y: 852, esc: 0.82, vol: 20, dentro: () => S.ret(-60, 10, 130, 54, { cor: '#fff3fb' }) });
    k.solido(P => P.roundRect(-16, -26, 32, 34, 6), COR.tinta, { x: 876, y: 742, vol: 6 });
    k.solido(FORMA.pote, COR.menta, { x: 1000, y: 868, esc: 0.66, vol: 24, dentro: () => S.ret(-100, -20, 200, 64, { cor: '#eafff8' }) });
  }
  /* espuma na cabeça da pessoa: substitui o cabelo */
  const espuma = () => {
    for (const [x, y, r] of [[-62, -56, 36], [-30, -92, 44], [24, -100, 46], [64, -60, 36], [0, -64, 46], [40, -128, 26], [-8, -140, 24]]) S.circ(x + 5, y + 8, r, { cor: '#a9d8ff' });
    for (const [x, y, r] of [[-62, -56, 36], [-30, -92, 44], [24, -100, 46], [64, -60, 36], [0, -64, 46], [40, -128, 26], [-8, -140, 24]]) S.circ(x, y, r * 0.93, { cor: '#ffffff' });
  };
  const banhista = (c, o) => k.pessoa({ pele: PELE, roupa: PELE, manga: 0.02, estilo: 'careca', chapeu: espuma, busto: true, t: c.t, ...o });
  /* mureta de vidro: esconde o corpo e deixa ver as gotas */
  function vidro(y) {
    S.ret(-20, y, 1120, 1000, { cor: S.degrade(0, y, 0, y + 700, ['#d9fbffcc', '#7fdcf2f2']) });
    S.area([[120, y], [300, y], [-60, y + 760], [-240, y + 760]], { cor: '#ffffff55' });
    S.area([[380, y], [430, y], [70, y + 760], [20, y + 760]], { cor: '#ffffff55' });
    S.ret(-20, y - 14, 1120, 34, { cor: '#ffd84a' });
    S.ret(-20, y + 12, 1120, 10, { cor: '#e08a14' });
  }
  const galao = (x, y, e, v, t, i = 0) => {
    k.sombra(x, y + 116 * e, 96 * e);
    k.recipiente(FORMA.galao, v, { x, y, esc: e, t: t + i, larg: 6, faixa: [-60, 112], cor: '#19d3f3', vidro: '#0b3a9c' });
    k.solido(P => P.roundRect(-38, -136, 76, 34, 10), COR.coral, { x, y, esc: e, vol: 8 });
  };

  /* registro visto de frente: gira de aberto (0) a fechado (1) */
  function registro(x, y, e, u) {
    S.grupo({ x, y, esc: e }, () => {
      S.ret(-560, -62, 1120, 136, { cor: '#21104a44' });
      S.ret(-560, -74, 1120, 128, { cor: S.degrade(0, -74, 0, 54, ['#c9d4ff', '#8fa4ff', '#4f62d6']) });
      for (const s of [-1, 1]) k.solido(P => P.roundRect(-34, -100, 68, 186, 18), '#ffd84a', { x: s * 250, vol: 14 });
      S.circ(8, 22, 196, { cor: '#21104a55' });
      k.solido(P => P.arc(0, 0, 176, 0, TAU), '#8fa4ff', { vol: 24 });
      S.grupo({ rot: u * 1.9 }, () => {
        for (let i = 0; i < 4; i++) S.grupo({ rot: (i * TAU) / 4 }, () => k.solido(P => P.roundRect(-46, -236, 92, 236, 46), COR.coral, { vol: 18 }));
        k.solido(P => P.arc(0, 0, 92, 0, TAU), '#ff7a6a', { vol: 16 });
      });
      S.circ(0, 0, 58, { cor: '#fffaf0' });
      k.solido(FORMA.gota, COR.azul, { y: 2, esc: 0.36, vol: 20 });
    });
  }

  return {
    marcos: {
      n135: 'cento', litros: 'litros', quinze: 'quinze', enche: 'enche', sete: 'sete', vinte: 'vinte', dez: 'dez', pessoa: 'pessoa', dia: 'dia',
      agora: 'Agora', registro: 'registro', saia: 'saia', cinco: 'cinco#2', despenca: 'despenca', quarenta: 'quarenta', noventa: 'noventa', salvos: 'salvos', cada: 'cada',
    },
    destaques: ['cento', 'trinta', 'cinco', 'sete', 'galões', 'dez', 'registro', 'quarenta', 'noventa'],
    capa: { em: 'litros+0.5', linhas: ['SUA DUCHA ENGOLE', '135 LITROS'] },
    trilha: 'curiosa',
    cenas: [
      {
        id: 'ducha',
        entra: 'corte',
        efeitos: [
          { som: 'agua', em: 'inicio', ate: 'enche-0.2', g: 0.7 },
          { som: 'impacto', em: 'n135' },
          { som: 'subida', em: 'n135', dur: 1.2 },
          { som: 'sino', em: 'quinze' },
        ],
        desenhar(c) {
          const z = c.kf([['inicio', 1.16], ['n135', 1], ['quinze', 1.05], ['enche-0.1', 1.12]])[0];
          k.camera(CX, c.capa ? 560 : lerp(790, 860, c.ramp('inicio', 0.8)), z, () => {
            S.ctx.drawImage(BANHEIRO, -20, -400, 1120, 2350);
            prateleira();
            const y = 1590 + 6 * Math.sin(c.t * 9);
            k.gotas([190, 540], 700, [90, 620], 1500, c.t, { n: 80, larg: 11, comp: 84, vel: 1.9 });
            banhista(c, { x: 372, y, esc: 1.12, maoE: [-104, -700 + 10 * Math.sin(c.t * 13)], maoD: [108, -704 - 10 * Math.sin(c.t * 13)], boca: c.tl < 1.4 ? 'riso' : 'o', cabeca: 0.09 * Math.sin(c.t * 7), olhar: [0.3, -0.9], sobrancelha: c.tl < 1.4 ? 0.2 : 1 });
            k.gotas([200, 530], 700, [110, 600], 1240, c.t + 0.3, { n: 26, larg: 11, comp: 84, vel: 1.9, respingo: false });
            chuveiro(366, 640, 1, c.t, { rot: 0.03 * Math.sin(c.t * 11), rosto: { boca: 'riso', sobrancelha: -0.9, olhar: [-0.1 + 0.7 * c.ramp('n135', 0.3), 0.5] } });
            vidro(1290);
            // vapor
            for (let i = 0; i < 9; i++) {
              const u = (c.t * 0.22 + k.hash(i)) % 1;
              S.circ(80 + k.hash(i + 5) * 920, 1330 - u * 460, 60 + 70 * u, { cor: S.degradeRadial(80 + k.hash(i + 5) * 920, 1330 - u * 460, 60 + 70 * u, [`rgba(255,255,255,${0.42 * Math.sin(u * 3.14)})`, 'rgba(255,255,255,0)']) });
            }
          });
          const n = Math.round(135 * c.ate('n135', 'litros+0.2'));
          if (c.t > c.em('n135') || c.capa) {
            if (!c.capa) k.numero(n, 752, 480, { tam: 280, max: 370, esc: c.pulo('n135', 0.3) * (1 + 0.1 * c.batida('litros', 9)), un: 'LITROS' });
          }
          if (c.t > c.em('quinze')) S.grupo({ x: 800, y: 1090, esc: 0.88 * c.pulo('quinze', 0.35) }, () => {
            k.relogio(0, 0, 150, 0.25 * c.ate('quinze', 'quinze+0.7'));
            k.faixa('15 MIN', 0, 190, { tam: 62 });
          });
        },
      },
      {
        id: 'galoes',
        de: 'enche-0.35',
        titulo: { texto: 'QUASE 7 GALÕES', sub: 'de 20 litros cada', de: 'enche-0.1' },
        aviso: { texto: '6,75 GALÕES = 135 LITROS', de: 'vinte' },
        efeitos: [0, 1, 2, 3, 4, 5, 6].map(i => ({ som: 'bolhas', em: `enche+${(i * 0.24).toFixed(2)}`, dur: 0.25, g: 0.8 })),
        desenhar(c) {
          k.fundo(c.t, 'uva', { raios: true, chao: 1090 });
          const z = 1 + 0.05 * c.p;
          k.camera(CX, 860, z, () => {
            k.solido(P => P.roundRect(-440, 0, 880, 34, 14), '#ffb52e', { x: CX, y: 846 + 500 * (1 - k.back(k.lin(c.tl, 0, 0.3))), vol: 10 });
            for (let i = 0; i < 7; i++) {
              const cima = i < 3,
                x = cima ? CX + (i - 1) * 262 : CX + (i - 4.5) * 226,
                y = cima ? 710 : 1070,
                e = cima ? 1.18 : 1.05,
                v = clamp((c.t - c.em('enche') - i * 0.24) / 0.5) * (i === 6 ? 0.75 : 1),
                p = k.back(k.lin(c.tl, i * 0.05, 0.3 + i * 0.05));
              if (p > 0) S.grupo({ x: 0, y: (1 - p) * 500 }, () => galao(x, y - 14 * Math.max(0, 1 - Math.abs(c.t - c.em('enche') - i * 0.24 - 0.5) * 6), e, v * 0.98, c.t, i));
            }
            // jato que corre de galão em galão
            const q = (c.t - c.em('enche')) / 0.24;
            if (q > 0 && q < 7.6) {
              const i = Math.min(6, Math.floor(q)),
                x = i < 3 ? CX + (i - 1) * 262 : CX + (i - 4.5) * 226,
                y = i < 3 ? 550 : 930,
                y0 = i < 3 ? y - 130 : 890;
              S.linha([[x, y0], [x, y + 30]], { cor: '#d6f8ff', larg: 30 });
              S.linha([[x + 6, y0], [x + 6, y + 30]], { cor: '#19d3f3', larg: 12 });
            }
          });
        },
      },
      {
        id: 'dia',
        de: 'vinte+0.85',
        titulo: { texto: 'UM DIA INTEIRO', sub: 'cabe em 110 litros' },
        aviso: { texto: 'REFERÊNCIA DE 110 L ATRIBUÍDA À ONU', de: 'dez' },
        efeitos: [{ som: 'pop', em: 'dez' }, { som: 'impacto', em: 'pessoa' }],
        desenhar(c) {
          k.fundo(c.t, 'menta');
          k.palco(1180, '#06525e', '#12c4a4');
          k.camera(CX, 860, 1 + 0.06 * c.p, () => {
            // galões de 135 e 110 na mesma régua: altura proporcional aos litros
            const H = l => l * 4.4,
              tubo = (x, l, cor, u, nome) => {
                const h = H(l),
                  P = p => p.roundRect(-105, -h, 210, h, 34);
                k.sombra(x, 1170, 150);
                k.recipiente(P, 0.96 * u, { x, y: 1170, faixa: [-h, 0], t: c.t, cor, vidro: '#0a5f7a', larg: 8 });
                if (u > 0.05) k.letra(Math.round(l * u) + ' L', x, 1170 - h - 56, { tam: 84, cor: '#ffffff', contorno: COR.tinta, larg: 16 });
                S.texto(nome, x, 1226, { tam: 42, al: 'c', cor: '#ffffff' });
              };
            tubo(210, 135, COR.coral, 1, '1 ducha');
            tubo(505, 110, COR.ciano, c.ate('dez-0.4', 'dez+0.5'), '1 dia');
            const u = c.pulo('pessoa-0.15', 0.45);
            if (u > 0) k.pessoa({ x: 800, y: 1205 + (1 - u) * 700, esc: 0.98, t: c.t, pele: '#a85a34', cabelo: '#2b1650', estilo: 'cacheado', roupa: '#ffcf2e', calca: '#5a2bd0', sapato: '#ff4f5e', maoE: [-118, -292], maoD: [168, -500 - 16 * Math.sin(c.t * 5)], boca: 'o', olhar: [-1, 0], sobrancelha: 1 });
            if (u > 0.5) k.solido(FORMA.gota, COR.azul, { x: 966, y: 640 + 10 * Math.sin(c.t * 4), esc: 0.5, vol: 24 });
          });
        },
      },
      {
        id: 'registro',
        de: 'agora-0.05',
        titulo: { texto: 'FECHE O REGISTRO', sub: 'enquanto se ensaboa' },
        efeitos: [{ som: 'chiado', em: 'agora', dur: 0.9, g: 0.6 }, { som: 'estalo', em: 'registro' }, { som: 'estalo', em: 'registro+0.25', f: 700 }],
        desenhar(c) {
          k.fundo(c.t, 'sol', { raios: true, y: 820 });
          const u = k.ease(c.lin('registro-0.25', 0.75));
          k.camera(CX, 860, 1 + 0.08 * c.ramp('registro', 0.4), () => {
            registro(CX, 800, 1.12, u);
            // o fio de água seca
            const f = 1 - u;
            const bico = P => (P.moveTo(-62, 0), P.lineTo(62, 0), P.lineTo(62, 130), P.lineTo(84, 168), P.lineTo(-84, 168), P.lineTo(-62, 130), P.closePath());
            if (f > 0.02) {
              S.ret(150 - 62 * f, 990, 124 * f, 900, { r: 20, cor: '#7fdcff' });
              S.ret(150 - 40 * f, 990, 34 * f, 900, { cor: '#eafcff' });
            } else {
              const p = (c.t * 1.3) % 1;
              k.solido(FORMA.gota, '#4fc3ff', { x: 150, y: 1010 + p * p * 800, esc: 0.26, vol: 20 });
            }
            k.solido(bico, '#8fa4ff', { x: 150, y: 836, vol: 22 });
            const a = u * 1.9 - 0.7,
              m = [CX + Math.cos(a) * 250, 800 + Math.sin(a) * 250];
            k.membro([1260, 1580], m, { comp: 1040, larg: 124, cor: PELE, mao: PELE, dobra: -0.3, manga: COR.menta, ateManga: 0.3 });
          });
        },
      },
      {
        id: 'cinco',
        de: 'saia-0.05',
        entra: 'corte',
        titulo: { texto: 'SAIA EM 5 MINUTOS', cor: '#1fe0b0' },
        efeitos: [{ som: 'tique', em: 'saia' }, { som: 'tique', em: 'saia+0.3' }, { som: 'sino', em: 'cinco' }],
        desenhar(c) {
          k.fundo(c.t, 'noite', { raios: true, y: 860, chao: 1270 });
          const r = 300 * c.pulo('saia-0.05', 0.35),
            v = (1 / 12) * c.ate('saia', 'cinco');
          S.grupo({ x: CX, y: 900, rot: 0.05 * Math.sin(c.t * 24) * c.batida('cinco', 3) }, () => {
            for (const s of [-1, 1]) {
              k.membro([s * 270, 40], [s * 410, -150 + 30 * Math.sin(c.t * 9 + s)], { comp: 260, larg: 44, cor: '#b81f4a', mao: '#ffffff', dobra: s });
              k.membro([s * 110, 270], [s * 130, 420], { comp: 170, larg: 48, cor: '#b81f4a' });
              k.solido(P => P.roundRect(-50, -30, 110, 58, [36, 36, 14, 14]), COR.amarelo, { x: s * 130 + (s > 0 ? 6 : -14), y: 430, vol: 12 });
            }
            k.relogio(0, 0, Math.max(1, r), v, { fatia: '#1fe0b0' });
            k.rosto(0, 84, 0.9, { t: c.t, boca: 'riso', olhar: [0.2, -0.6], bochecha: '#ff4f7a55' });
          });
        },
      },
      {
        id: 'queda',
        de: 'despenca-0.55',
        titulo: { texto: 'DESPENCOU!', de: 'despenca', cor: '#19d3f3' },
        efeitos: [{ som: 'queda', em: 'despenca', dur: 0.8 }, { som: 'impacto', em: 'quarenta' }],
        desenhar(c) {
          k.fundo(c.t, 'mar', { raios: true, chao: 1230 });
          const u = c.ate('despenca', 'quarenta+0.1'),
            l = lerp(135, 45, u),
            tr = 8 * Math.sin(c.t * 70) * c.batida('quarenta', 6);
          S.grupo({ x: tr, y: 0 }, () => {
            const h = 760,
              P = p => p.roundRect(-190, -h, 380, h, 60);
            k.sombra(330, 1270, 260);
            k.recipiente(P, (l / 135) * 0.94, { x: 330, y: 1270, faixa: [-h, 0], t: c.t * 1.6, cor: '#19d3f3', vidro: '#0a2c86', larg: 12 });
            for (let i = 1; i < 6; i++) S.ret(330 + 110, 1270 - (h * 0.94 * i) / 6 - 5, 66, 10, { r: 5, cor: '#ffffff99' });
            // boia que desce com o nível
            const y = 1270 - h * 0.94 * (l / 135);
            S.grupo({ x: 330, y: y - 40, rot: 0.1 * Math.sin(c.t * 4) }, () => {
              k.solido(P2 => P2.arc(0, 0, 96, 0, TAU), COR.amarelo, { vol: 22 });
              k.rosto(0, -8, 0.72, { t: c.t, boca: u > 0.02 && u < 0.98 ? 'grito' : u >= 0.98 ? 'riso' : 'serio', olhar: [0.3, u < 0.98 ? 1 : 0], sobrancelha: u < 0.98 ? 1 : undefined });
            });
            k.numero(Math.round(l), 756, 800, { tam: 340, max: 380, un: 'LITROS', cor: u > 0.98 ? COR.amarelo : '#ffffff', esc: 1 + 0.16 * c.batida('quarenta', 6) });
            k.seta([[756, 1040], [756, 1170]], c.ramp('despenca', 0.3), { cor: COR.menta, larg: 44 });
          });
        },
      },
      {
        id: 'salvos',
        de: 'noventa-0.4',
        titulo: { texto: 'SALVOS!', de: 'salvos-0.1' },
        aviso: { texto: 'ESTIMATIVA DA SABESP PARA DUCHA', de: 'cada-0.2' },
        efeitos: [{ som: 'acerto', em: 'noventa' }, { som: 'sino', em: 'cada', f: 988 }],
        desenhar(c) {
          k.fundo(c.t, 'uva', { raios: true, y: 900, chao: 1160 });
          const p = c.pulo('noventa-0.35', 0.4);
          // 90 L = 4 galões e meio, empilhados
          for (let i = 0; i < 5; i++) {
            const dir = i % 2,
              n = i >> 1,
              q = c.lin(c.em('noventa') - 0.3 + i * 0.1, 0.25);
            if (q > 0) galao(CX + (dir ? 312 : -312), 1130 - n * 212 - (1 - q * q) * 500, 0.86, i === 4 ? 0.5 : 0.96, c.t, i);
          }
          // a gota comemora
          S.grupo({ x: CX, y: 900 - 34 * Math.abs(Math.sin(c.t * 5)), esc: Math.max(0.01, p) }, () => {
            for (const s of [-1, 1]) {
              k.membro([s * 150, 60], [s * 250, -120 + 34 * Math.sin(c.t * 10 + s)], { comp: 250, larg: 38, cor: '#0f5fd0', mao: '#ffffff', dobra: s });
              k.membro([s * 70, 230], [s * 86, 350], { comp: 140, larg: 42, cor: '#0f5fd0' });
              k.solido(P => P.roundRect(-44, -26, 96, 50, [30, 30, 12, 12]), COR.coral, { x: s * 86 + (s > 0 ? 6 : -14), y: 358, vol: 10 });
            }
            k.solido(FORMA.gota, '#1f9bff', { esc: 2.35, vol: 18 });
            S.circ(-86, 40, 20, { ry: 54, rot: 0.35, cor: '#ffffffaa' });
            k.rosto(0, 30, 1.05, { t: c.t, boca: 'riso', olhar: [0, -0.3] });
          });
          k.confete(CX, 760, c.lin('noventa', 2.4), 54);
          k.numero('90 L', CX + 60, 470, { tam: 250, max: 620, cor: COR.amarelo, esc: c.pulo('noventa', 0.35) });
        },
      },
    ],
  };
};
