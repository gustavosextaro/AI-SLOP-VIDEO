/* Exemplo do formato: onde guardar senhas. Leia para aprender a técnica, não para reaproveitar o assunto nem as piadas.
   Cada item faz o mesmo caminho: nome colorido → piada desenhada → argumento → tabela, carimbo e reação da juíza.
   A lista ITENS alimenta a tabela: cada cartão entra sozinho no seu instante ("em") e fica até o fim.
   Funções k.* em kit.md e referencias/desenho-2d.md; c.* em referencias/desenho-comum.md. */
module.exports = k => {
  const { S, COR, CX, lerp, clamp, forma, bola, caixa, risco } = k;

  /* ---------- objetos do tema: desenhados uma vez, usados na piada e no cartão ---------- */
  function bilhete(x, y, e, rot = 0) {
    S.grupo({ x, y, esc: e, rot }, () => {
      forma([[-80, -80], [80, -84], [84, 50], [50, 84], [-82, 80]], { cor: '#ffe45c', suave: false, sombra: 14 });
      forma([[84, 50], [48, 48], [50, 84]], { cor: '#e0b92e', suave: false });
      S.decorativo(() => {
        S.texto('SENHA:', 0, -14, { tam: 42, fonte: 'redonda', al: 'c' });
        S.texto('1234', 0, 40, { tam: 54, fonte: 'redonda', al: 'c', cor: COR.vermelho });
      });
    });
  }
  function chave(x, y, e, rot = 0, cor = '#ffc83d') {
    S.grupo({ x, y, esc: e, rot }, () => {
      forma([[-10, -16], [96, -16], [96, 40], [74, 40], [74, 16], [58, 16], [58, 34], [38, 34], [38, 16], [-10, 16]], { cor, suave: false });
      bola(-46, 0, 48, 48, { cor, sombra: 12 });
      bola(-52, 0, 19, 19, { cor: '#fffdf5' });
    });
  }
  function caderno(x, y, e, rot = 0) {
    S.grupo({ x, y, esc: e, rot }, () => {
      caixa(-66, -84, 140, 172, { cor: '#fffdf5' });
      caixa(-74, -90, 140, 172, { cor: '#e8577a', sombra: 16 });
      caixa(-40, -58, 78, 50, { cor: '#fffdf5', larg: 7 });
      for (let i = 0; i < 5; i++) risco([[-88, -70 + i * 34], [-60, -70 + i * 34]], { larg: 9 });
      k.S.caminho('M0 12 C-10 0 -24 -4 -24 -18 C-24 -32 -4 -32 0 -20 C4 -32 24 -32 24 -18 C24 -4 10 0 0 12Z', { x: 0, y: -26, cor: COR.vermelho });
    });
  }
  /* o gerenciador é um cofre com cara */
  function cofre(x, y, e, t, o = {}) {
    S.grupo({ x, y, esc: e }, () => {
      for (const s of [-1, 1]) caixa(s * 74 - 22, 96, 44, 34, { cor: '#4a5a78' });
      caixa(-130, -110, 260, 212, { cor: '#7f9bd8', sombra: 24 });
      caixa(-104, -86, 208, 164, { cor: '#a9c1f2', larg: 7 });
      k.olhos(0, -34, 0.86, { olhar: [0, 0.2], tipo: o.tipo });
      k.boca(0, 28, 0.9, o.boca || 'riso');
      S.grupo({ x: 98, y: 44, rot: o.giro || 0 }, () => {
        for (let i = 0; i < 3; i++) risco([[Math.cos(i * 2.09) * 34, Math.sin(i * 2.09) * 34], [0, 0]], { larg: 13 });
        bola(0, 0, 15, 15, { cor: '#ffc83d', larg: 7 });
      });
    });
  }
  function porta(x, y, e, aberta, cor) {
    S.grupo({ x, y, esc: e }, () => {
      caixa(-86, -330, 172, 340, { cor: '#3b2f4a' });
      if (aberta < 1) S.grupo({ x: -72, y: 0, esc: [lerp(1, 0.12, aberta), 1] }, () => {
        caixa(0, -316, 144, 318, { cor, sombra: 16 });
        caixa(26, -284, 92, 104, { cor: '#ffffff55', larg: 7 });
        bola(118, -146, 13, 13, { cor: '#ffc83d', larg: 7 });
      });
    });
  }

  const ITENS = [
    { faixa: 'F', em: 'f1+0.04', cor: '#fff1a8', desenho: () => bilhete(0, 0, 0.95) },
    { faixa: 'D', em: 'f2+0.04', cor: '#cfe9ff', desenho: () => { chave(-4, -34, 0.84, -0.3); chave(4, 34, 0.84, -0.3); } },
    { faixa: 'B', em: 'f3+0.04', cor: '#ffe0ea', desenho: () => caderno(6, 0, 0.9) },
    { faixa: 'S', em: 'f4+0.04', cor: '#e3fff0', desenho: () => cofre(0, -4, 0.62, 0) },
  ];
  /* a cena de veredito é sempre a mesma: tabela em cima, juíza atrás da bancada, carimbo ao lado */
  const veredito = (i, id, de, cor, reacao) => ({
    id,
    de,
    entra: 'corte',
    efeitos: [{ som: 'whoosh', em: de }, { som: 'impacto', em: ITENS[i].em }],
    desenhar(c) {
      k.cenario(c.t, cor);
      const treme = 14 * c.batida(ITENS[i].em, 7) * Math.sin(c.t * 90);
      S.grupo({ x: treme, y: treme * 0.6 }, () => k.tabela(c, ITENS));
      const u = c.desde(ITENS[i].em);
      reacao(c, u);
      k.bancada({ cor: ['#8a4fa8', '#2f6fb0', '#c98a1e', '#b8323f'][i] });
      k.carimbo(ITENS[i].faixa, 832, 1112, u - 0.12, { esc: 0.86 });
    },
  });
  const sobe = c => 1464 + 420 * (1 - k.back(k.lin(c.tl, 0, 0.25)));

  return {
    marcos: {
      guardar: 'guardar', papel: 'Papelzinho', monitor: 'monitor', entregador: 'entregador', leu: 'leu', email: 'email', f1: 'Faixa', mesma: 'mesma', tudo: 'tudo', vazou: 'vazou', cairam: 'caíram', f2: 'Faixa#2',
      caderno: 'Caderno', gaveta: 'gaveta', vo: 'vó', hacker: 'hacker', abre: 'abre', f3: 'Faixa#3', gerenciador: 'Gerenciador', inventa: 'inventa', lembra: 'lembra', decora: 'decora', f4: 'Faixa#4', choro: 'choro',
    },
    destaques: ['F', 'D', 'B', 'S', 'senha', 'entregador', 'vó', 'hacker'],
    capa: { em: 'f4+0.6', linhas: ['ONDE VOCÊ GUARDA', 'SUA SENHA?'] },
    trilha: 'alegre',
    cenas: [
      {
        id: 'tema',
        efeitos: [{ som: 'pop', em: 0.1 }, { som: 'mola', em: 'guardar' }],
        desenhar(c) {
          k.cenario(c.t, '#ffb3c7', { raios: true });
          k.camera(CX, 900, 1 + 0.08 * c.ramp('guardar', 0.25), () => {
            // o título passa por cima da tabela vazia: aqui as letras dela são cenário
            S.decorativo(() => k.tabela(c, [], { y: -40 }));
            // chuva de bilhetes enquanto a juíza aparece
            for (let i = 0; i < 9; i++) {
              const u = (c.t * 0.55 + k.hash(i)) % 1;
              bilhete(230 + k.hash(i + 4) * 720, -120 + u * 1250, 0.62, Math.sin(c.t * 3 + i) * 0.5);
            }
            k.apresentadora({ x: 440, y: 1496 - 24 * c.batida('guardar', 6), esc: 0.9, t: c.t, maoE: [-190, -430], maoD: [215, -500 + 14 * Math.sin(c.t * 9)], gestoE: 'aponta', boca: c.falando ? 'fala' : 'sorriso', olhos: { palpebra: 0.3, olhar: [0.6, -0.4] } });
            chave(700, 1066 + 14 * Math.sin(c.t * 9), 1.3, -0.9 + 0.1 * Math.sin(c.t * 9));
          });
          k.bancada({ cor: '#c2477a' });
          if (!c.capa) k.escrita('SENHAS', CX, 610, { tam: 236, max: 880, cor: COR.amarelo, rot: -0.05, esc: c.pulo('inicio', 0.35) });
        },
      },
      {
        id: 'papel',
        de: 'papel-0.1',
        titulo: { texto: 'PAPELZINHO', cor: COR.amarelo, ate: 'entregador-0.1' },
        efeitos: [{ som: 'pop', em: 'papel' }, { som: 'estalo', em: 'monitor' }, { som: 'mola', em: 'entregador' }, { som: 'erro', em: 'leu' }],
        desenhar(c) {
          k.cenario(c.t, '#b7e3ff', { chao: '#c98d5e', y: 1180, bolas: false });
          const [cx, cy, z] = c.kf([['papel-0.1', 540, 840, 1], ['monitor', 560, 830, 1.15], ['entregador-0.1', 540, 880, 1], ['leu', 560, 860, 1.12]]);
          k.camera(cx, cy, z, () => {
            // janela
            caixa(70, 380, 250, 300, { cor: '#ffffff' });
            caixa(94, 404, 202, 252, { cor: '#8fd0ff', larg: 7 });
            risco([[196, 404], [196, 656]], { larg: 12, cor: '#ffffff' });
            bola(150, 560, 44, 26, { cor: '#ffffff', larg: 0 });
            // entregador invade por trás da mesa
            const u = c.pulo('entregador-0.12', 0.35);
            if (u > 0.01)
              k.gente({
                x: lerp(1350, 800, u), y: 1440, esc: 1.12, t: c.t, roupa: '#ff7a3d', pele: '#c98455', estilo: 'careca', maoE: [-250, -300], maoD: [150, -150], gestoE: 'aponta', cabeca: -0.12,
                olhos: { olhar: [-1, 0.1], tipo: c.t > c.em('leu') ? 'arregalado' : 'normal' }, boca: c.t > c.em('leu') ? 'riso' : 'sorriso',
                chapeu: () => {
                  forma([[-108, 0], [-104, -84], [-40, -140], [40, -140], [104, -84], [108, 0], [70, -30], [0, -40], [-70, -30]], { cor: '#ff5a3d', sombra: 18 });
                  risco([[-60, -88], [0, -110], [60, -88]], { cor: '#ffffff', larg: 16 });
                },
                estampa: () => S.ret(-120, -290, 240, 34, { cor: '#ffe45c' }),
              });
            // mesa e monitor
            forma([[-60, 1150], [540, 1140], [1140, 1150], [1140, 1216], [540, 1208], [-60, 1216]], { cor: '#8a5a34', suave: false, sombra: 14 });
            caixa(430, 1060, 110, 92, { cor: '#7a8499' });
            caixa(360, 1128, 250, 30, { cor: '#9aa5bd' });
            caixa(180, 640, 610, 430, { cor: '#4a5268', sombra: 20 });
            caixa(212, 672, 546, 350, { cor: '#dff3ff', larg: 7 });
            S.decorativo(() => {
              caixa(212, 672, 546, 56, { cor: COR.vermelho, larg: 7 });
              S.texto('MEUS E-MAILS', 240, 714, { tam: 36, fonte: 'redonda', cor: '#ffffff' });
              const lido = c.t > c.em('leu');
              for (let i = 0; i < 3; i++) {
                caixa(240, 750 + i * 84, 300, 62, { cor: lido ? '#ffe45c' : '#ffffff', larg: 6 });
                S.texto(lido ? ['lido', 'lido', 'lido'][i] : ['banco', 'chefe', 'mãe'][i], 262, 794 + i * 84, { tam: 38, fonte: 'redonda' });
              }
            });
            // o bilhete bate na tela
            const p = k.lin(c.t, c.em('monitor') - 0.3, c.em('monitor'));
            bilhete(lerp(640, 660, p), lerp(560, 900, p), lerp(2.1, 1.12, k.ease(p)), 0.1 + (1 - p) * 0.3);
            k.linhasDeImpacto(660, 900, 130, k.lin(c.t, c.em('monitor'), c.em('monitor') + 0.4), COR.amarelo);
          });
        },
      },
      veredito(0, 'nota-f', 'f1-0.28', '#f5b8f5', (c, u) => k.apresentadora({ x: 400, y: sobe(c), esc: 0.82, t: c.t, maoE: [-150, -170], maoD: [190, u > 0 ? -380 : -560], cabeca: u > 0.1 ? 0.08 * Math.sin(c.t * 16) : 0, boca: 'triste', olhos: { palpebra: 0.55, olhar: [0.4, 0] } })),
      {
        id: 'mesma',
        de: 'mesma-0.12',
        titulo: { texto: 'MESMA SENHA', cor: COR.azul, ate: 'vazou-0.15' },
        efeitos: [{ som: 'pop', em: 'mesma' }, { som: 'estalo', em: 'vazou' }, ...[0, 1, 2].map(i => ({ som: 'impacto', em: `cairam+${(i * 0.13).toFixed(2)}` }))],
        desenhar(c) {
          k.cenario(c.t, '#ffd29a', { chao: '#6fc27e', y: 1130 });
          const C = [COR.vermelho, COR.azul, COR.verde, COR.rosa],
            nomes = ['BANCO', 'E-MAIL', 'FOTOS', 'LOJA'];
          k.camera(540, 860, 1 + 0.03 * c.ramp('vazou', 0.3) + 0.02 * Math.sin(c.t * 60) * c.batida('cairam', 4), () => {
            for (let i = 0; i < 4; i++) {
              const quando = i ? c.em('cairam') - 0.05 + (i - 1) * 0.13 : c.em('vazou') - 0.05,
                a = k.ease(k.lin(c.t, quando, quando + 0.16)),
                x = 190 + i * 228;
              porta(x, 1200, 1.38, a, C[i]);
              k.escrita(nomes[i], x, 690, { tam: 54, max: 176 });
              // tudo que estava dentro pula para fora
              const q = c.t - quando;
              if (q > 0 && q < 1.1) for (let j = 0; j < 4; j++) S.grupo({ x: x + (k.hash(i * 4 + j) - 0.5) * 380 * q, y: 960 - 620 * q + 1100 * q * q, rot: q * 6 + j }, () => caixa(-34, -24, 68, 48, { cor: '#fffdf5', larg: 7 }));
              k.poeira(x, 1210, k.lin(c.t, quando + 0.08, quando + 0.6), 150);
            }
            // a mesma chave aponta para todas as portas
            if (c.t < c.em('vazou') + 0.1) {
              const v = c.lin('mesma', 1.3);
              chave(lerp(180, 860, v), 1010 - 60 * Math.abs(Math.sin(v * 12)), 1.5, -0.2);
            }
            const l = c.pulo('vazou-0.1', 0.3);
            if (l > 0.02)
              k.gente({
                x: 545, y: 1500, esc: 1.06 * l, t: c.t, roupa: '#fffdf5', calca: '#2b2733', estilo: 'careca', maoE: [-190, -480], maoD: [190, -480 + 20 * Math.sin(c.t * 14)], boca: 'riso', olhos: { olhar: [0.7 * Math.sin(c.t * 5), 0] },
                estampa: () => { for (let i = 0; i < 6; i++) S.linha([[-120, -350 + i * 40], [120, -350 + i * 40]], { cor: '#2b2733', larg: 18 }); },
                chapeu: () => {
                  forma([[-100, -26], [-86, -90], [0, -126], [86, -90], [100, -26], [0, -50]], { cor: '#2b2733', sombra: 14 });
                  caixa(-90, -46, 180, 14, { cor: '#2b2733' });
                },
              });
            if (l > 0.02) chave(770, 990 + 20 * Math.sin(c.t * 14), 1.1, -1.2);
          });
        },
      },
      veredito(1, 'nota-d', 'f2-0.28', '#a8d8ff', (c, u) => k.apresentadora({ x: 400, y: sobe(c), esc: 0.82, t: c.t, maoE: [-40, -500], maoD: [185, -240], gestoD: 'aponta', cabeca: 0.14, boca: 'torta', olhos: { palpebra: 0.62, olhar: [0, 0.6] } })),
      {
        id: 'caderno',
        de: 'caderno-0.1',
        entra: 'corte',
        titulo: { texto: 'CADERNO NA GAVETA', cor: '#ff8fae', ate: 'vo-0.25' },
        efeitos: [{ som: 'pop', em: 'caderno' }, { som: 'estalo', em: 'gaveta', f: 500 }, { som: 'sino', em: 'vo' }],
        desenhar(c) {
          k.cenario(c.t, '#ffe2a8', { chao: '#b98adf', y: 1190 });
          k.camera(540, 900, 1 + 0.1 * c.ramp('vo-0.2', 0.3), () => {
            // vovó atrás da cômoda
            const u = c.pulo('caderno-0.1', 0.3),
              dentro = c.ramp('gaveta-0.45', 0.35);
            k.gente({
              x: 520, y: 1390 + 300 * (1 - u), esc: 1.16, t: c.t, roupa: '#8a63d2', pele: '#f2c19c', cabelo: '#e9e6f2', estilo: 'coque', maoE: [-150, lerp(-440, -270, dentro)], maoD: [150, lerp(-440, -270, dentro)],
              boca: c.t > c.em('vo') - 0.1 ? 'riso' : 'sorriso', olhos: { tipo: c.t > c.em('vo') - 0.1 ? 'feliz' : 'normal', olhar: [0, 0.5] },
              chapeu: () => { for (const s of [-1, 1]) S.circ(s * 36, -14, 42, { borda: COR.tinta, larg: 9 }); risco([[-6, -14], [6, -14]], { larg: 9 }); bola(0, -140, 16, 16, { cor: '#ff8fae', larg: 7 }); },
              estampa: () => { for (let i = 0; i < 12; i++) S.circ(-90 + (i % 4) * 60, -340 + Math.floor(i / 4) * 66, 13, { cor: '#ffd1e0' }); },
            });
            if (dentro < 1) caderno(520, lerp(900, 1190, dentro), lerp(1.3, 0.9, dentro), 0.06 * Math.sin(c.t * 6));
            // cômoda
            caixa(170, 1130, 700, 60, { cor: '#a8683a', sombra: 12 });
            caixa(200, 1186, 640, 480, { cor: '#c07d48', sombra: 24 });
            for (let i = 0; i < 2; i++) {
              const a = i ? 0 : 26 * (1 - c.ramp('gaveta-0.1', 0.12));
              caixa(236, 1216 + i * 200 + a, 568, 168, { cor: '#dc9a5e', sombra: 12 });
              bola(520, 1300 + i * 200 + a, 26, 22, { cor: '#ffc83d' });
            }
            k.linhasDeImpacto(520, 1300, 60, c.lin('gaveta', 0.4), COR.amarelo);
          });
        },
      },
      {
        id: 'hacker',
        de: 'hacker-0.35',
        entra: 'corte',
        efeitos: [{ som: 'escrita', em: 'hacker', dur: 0.8 }, { som: 'erro', em: 'abre' }],
        titulo: { texto: 'ACESSO NEGADO', cor: COR.vermelho, de: 'abre+0.1' },
        desenhar(c) {
          k.cenario(c.t, '#2f6b52', { alto: '#17131c', bolas: false });
          S.decorativo(() => { for (let i = 0; i < 44; i++) S.texto(k.hash(i + Math.floor(c.t * 6)) > 0.5 ? '1' : '0', (i % 11) * 100 + 20, ((k.hash(i) * 1900 + c.t * 260) % 1900), { tam: 44, fonte: 'redonda', cor: '#5be07a55' }); });
          const bate = Math.abs(Math.sin(c.t * 13));
          k.camera(540, 880, 1.02 + 0.05 * c.p, () => {
            k.gente({ x: 300, y: 1500, esc: 1.16, t: c.t * 1.5, roupa: '#3a3f55', pele: '#e8b48c', maoE: [80, -250 + 18 * bate], maoD: [170, -250 + 18 * (1 - bate)], boca: c.t > c.em('abre') ? 'grito' : 'torta', olhos: { olhar: [1, -0.1], raiva: 0.9, tipo: c.t > c.em('abre') ? 'arregalado' : 'normal' }, estilo: 'careca',
              chapeu: () => { forma([[-116, 70], [-122, -30], [-86, -112], [0, -146], [86, -112], [122, -30], [116, 70], [84, 60], [88, -20], [54, -72], [0, -86], [-54, -72], [-88, -20], [-84, 60]], { cor: '#3a3f55', sombra: 16 }); } });
            // na tela, a gaveta: o cursor só consegue bater nela
            forma([[-60, 1270], [540, 1262], [1140, 1270], [1140, 2000], [-60, 2000]], { cor: '#5a4a7a', suave: false });
            caixa(640, 1150, 90, 120, { cor: '#7a8499' });
            caixa(450, 640, 500, 520, { cor: '#4a5268', sombra: 20 });
            caixa(480, 670, 440, 430, { cor: '#dff3ff', larg: 7 });
            const d = 8 * bate * (c.t > c.em('hacker') ? 1 : 0);
            caixa(530 + d, 790, 340, 210, { cor: '#c07d48', sombra: 16 });
            caixa(556 + d, 816, 288, 158, { cor: '#dc9a5e', larg: 7 });
            bola(700 + d, 894, 24, 20, { cor: '#ffc83d' });
            forma([[0, 0], [0, 100], [24, 78], [44, 118], [64, 108], [44, 70], [76, 66]].map(([a, b]) => [a + 726 + 70 * (1 - bate), b + 900 + 40 * (1 - bate)]), { cor: '#ffffff', suave: false });
            caixa(250, 1236, 330, 44, { cor: '#9aa5bd' });
            if (bate > 0.8) k.linhasDeImpacto(716, 894, 50, 0.4, '#ffffff');
          });
        },
      },
      veredito(2, 'nota-b', 'f3-0.28', '#fff0a0', (c, u) => k.apresentadora({ x: 400, y: sobe(c), esc: 0.82, t: c.t, maoE: [-150, -200], maoD: [195, -480], boca: 'sorriso', cabeca: -0.06, olhos: { palpebra: 0.35, olhar: [0.6, -0.3] } })),
      {
        id: 'cofre',
        de: 'gerenciador-0.1',
        entra: 'corte',
        titulo: { texto: 'GERENCIADOR', cor: COR.verde, ate: 'decora-0.2' },
        efeitos: [{ som: 'pop', em: 'gerenciador' }, ...[0, 1, 2, 3].map(i => ({ som: 'tique', em: `inventa+${(i * 0.2).toFixed(1)}`, f: 900 + i * 120 })), { som: 'sino', em: 'decora' }],
        desenhar(c) {
          k.cenario(c.t, '#a6f0c6', { raios: true, chao: '#5a8fe0', y: 1190 });
          k.camera(540, 880, 1 + 0.09 * c.ramp('decora-0.2', 0.3), () => {
            const u = Math.max(0.01, c.pulo('gerenciador-0.1', 0.35)),
              fim = c.ramp('decora-0.25', 0.3),
              x = lerp(540, 330, fim);
            // senhas malucas saem do cofre e giram em volta
            const S1 = ['x9$Kq!', '7&vTz#', 'Lm@4?w', 'Q!2p%R', '#eY8*u'];
            for (let i = 0; i < 5; i++) {
              const v = c.pulo(c.em('inventa') - 0.15 + i * 0.14, 0.4),
                a = -2.75 + i * 0.6 + 0.08 * Math.sin(c.t * 2 + i);
              if (v > 0.01 && fim < 1)
                S.grupo({ x: x + Math.cos(a) * 370 * v, y: 960 + Math.sin(a) * 440 * v, rot: 0.1 * Math.sin(c.t * 4 + i), esc: v * (1 - fim) }, () => {
                  caixa(-104, -44, 208, 88, { cor: '#fffdf5', sombra: 10 });
                  S.decorativo(() => S.texto(S1[i], 0, 17, { tam: 46, fonte: 'redonda', al: 'c', cor: ['#d43a55', '#2d7fd6', '#279c4a', '#a13bb0', '#d17a12'][i] }));
                });
            }
            for (const s of [-1, 1]) k.membro([x + s * 180, 1080], [x + s * 262, 960 + 34 * Math.sin(c.t * 10 + s)], { comp: 200, cor: '#7f9bd8', dobra: s });
            cofre(x, 1060, 1.55 * u, c.t, { giro: c.t * 3, tipo: fim > 0.5 ? 'feliz' : c.t > c.em('inventa') ? 'estrela' : 'normal' });
            if (fim > 0.02) k.apresentadora({ x: 770 + 500 * (1 - k.back(fim)), y: 1300, esc: 0.8, t: c.t, vira: true, maoE: [-150, -200], maoD: [150, -500 + 10 * Math.sin(c.t * 8)], boca: 'riso', olhos: { tipo: 'feliz' } });
            if (fim > 0.9) chave(650, 860 + 10 * Math.sin(c.t * 8), 1.15, -1.1);
          });
        },
      },
      {
        ...veredito(3, 'nota-s', 'f4-0.28', '#ff9a9a', c => {
          k.apresentadora({
            x: 400, y: sobe(c) - 18 * Math.abs(Math.sin(c.t * 7)) * c.ramp('f4+0.3', 0.2), esc: 0.82, t: c.t, maoE: [-185, -560 + 24 * Math.sin(c.t * 14)], maoD: [190, -560 - 24 * Math.sin(c.t * 14)], boca: 'riso', olhos: { tipo: c.t > c.em('f4') + 0.2 ? 'estrela' : 'normal', palpebra: 0 },
            chapeu: () => forma([[-60, -128], [-74, -178], [-34, -156], [0, -190], [34, -156], [74, -178], [60, -128]], { cor: '#ffc83d', suave: false, sombra: 14 }),
          });
          for (let i = 0; i < 26; i++) {
            const u = c.t - c.em('f4') - 0.25 - k.hash(i) * 0.4;
            if (u > 0) S.grupo({ x: k.hash(i + 9) * 1080, y: -40 + u * (520 + 300 * k.hash(i + 2)), rot: u * 5 + i }, () => S.ret(-16, -10, 32, 20, { r: 4, cor: [COR.amarelo, COR.azul, COR.verde, COR.rosa, '#ffffff'][i % 5] }));
          }
        }),
        aviso: { texto: 'OPINIÃO COM BASE NA CARTILHA DO CERT.BR', de: 'choro-0.3' },
        efeitos: [{ som: 'impacto', em: 'f4+0.04' }, { som: 'acerto', em: 'f4+0.35' }, { som: 'sino', em: 'choro' }],
      },
    ],
  };
};
