/* Quantas capivaras empilhadas até o espaço? Todas as alturas em metros, na mesma linha de base. */
module.exports = (k, motor) => {
  const { S, CX, CORES, BASE, peca } = k, g = S.ctx, TINTA = CORES.tinta;

  function capivara(_, o = {}) {
    const t = o.t || 0, i = o.i || 0, pisca = Math.sin(t * 1.9 + i) > 0.96, P = '#a8683a', E = '#7d4826';
    const perna = (x, c, l = 120) => { peca(`M${x - l / 2} -330V-46Q${x - l / 2} 0 ${x} 0H${x + l * 0.72}Q${x + l * 0.8} -62 ${x + l / 2} -70V-330Z`, { cor: c, larg: 16 }); };
    perna(-430, E, 130); perna(330, E, 110);
    peca('M-838 -470C-880 -760 -660 -930 -330 -930C-60 -930 120 -910 300 -900L470 -560C450 -330 330 -236 150 -214C-100 -184 -480 -184 -650 -232C-776 -270 -824 -372 -838 -470Z', {
      cor: P, larg: 18, sombra: [-10, -86], luz: [0, 46],
      dentro() {
        g.strokeStyle = 'rgba(70,30,10,.28)'; g.lineWidth = 13; g.lineCap = 'round';
        for (let j = 0; j < 46; j++) { const x = -790 + k.hash(j) * 1180, y = -860 + k.hash(j + 60) * 560; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 46, y + 20); g.stroke(); }
      },
    });
    perna(-590, P, 140); perna(190, P, 120);
    peca('M306 -930C286 -1000 330 -1012 372 -994C410 -976 408 -930 396 -900Z', { cor: E, larg: 14 });
    peca('M250 -900C330 -986 470 -984 580 -956C720 -930 860 -910 892 -810C914 -690 880 -604 806 -574C660 -524 480 -500 370 -528C236 -566 186 -760 250 -900Z', {
      cor: '#b57442', larg: 18, sombra: [-14, -60], luz: [6, 40],
      dentro() { g.fillStyle = E; g.beginPath(); g.ellipse(884, -742, 118, 150, 0.1, 0, 7); g.fill(); },
    });
    peca('M382 -918C372 -990 420 -1006 456 -986C492 -962 484 -916 466 -892Z', { cor: P, larg: 14 });
    g.fillStyle = TINTA; g.beginPath(); g.ellipse(846, -822, 22, 15, 0.5, 0, 7); g.fill();
    g.strokeStyle = TINTA; g.lineWidth = 15; g.lineCap = 'round';
    g.beginPath(); g.moveTo(872, -664); g.quadraticCurveTo(790, -628, 716, -652); g.stroke();
    if (pisca) { g.beginPath(); g.moveTo(560, -806); g.lineTo(640, -806); g.stroke(); }
    else {
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(602, -806, 46, 42, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = TINTA; g.beginPath(); g.ellipse(616, -800, 24, 28, 0, 0, 7); g.fill();
      g.fillStyle = '#b57442'; g.beginPath(); g.ellipse(602, -838, 58, 30, 0, 0, 7); g.fill();
      g.beginPath(); g.moveTo(548, -820); g.lineTo(656, -820); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(626, -808, 7, 0, 7); g.fill();
    }
  }

  function girafa(_, { t = 0 } = {}) {
    const A = '#f3b64a', M = '#a65a26', b = 9;
    const manchas = (lista, r) => { g.fillStyle = M; for (const [x, y, q] of lista) { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * 1.047 + x, d = r * q * (0.8 + 0.35 * k.hash(x + y + i)); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); g.fill(); } };
    const perna = (x, c, inc = 0) => { peca(`M${x - 24} -400L${x - 15 + inc} -200L${x - 14 + inc} -34H${x + 16 + inc}L${x + 17 + inc} -200L${x + 30} -400Z`, { cor: c, larg: b }); peca(`M${x - 18 + inc} -38H${x + 20 + inc}L${x + 26 + inc} 0H${x - 22 + inc}Z`, { cor: '#5b3520', larg: b }); };
    perna(-150, '#d99a36', -8); perna(84, '#d99a36', 10);
    g.strokeStyle = TINTA; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(-232, -500); g.quadraticCurveTo(-276 + 8 * Math.sin(t * 3), -420, -262 + 16 * Math.sin(t * 3), -330); g.stroke();
    // tronco e pescoço são uma peça só
    peca('M-238 -480C-240 -556 -160 -572 -60 -584C10 -592 66 -640 104 -724C130 -790 146 -850 156 -902L236 -884C222 -790 206 -680 186 -590C172 -500 172 -420 120 -390C40 -360 -120 -360 -190 -392C-226 -410 -238 -440 -238 -480Z', {
      cor: A, larg: b, sombra: [-16, -26], luz: [14, 16],
      dentro: () => manchas([[-190, -500, 1], [-120, -540, 0.9], [-110, -446, 1.15], [-30, -520, 1.1], [-20, -420, 0.9], [60, -560, 1], [58, -462, 1.15], [130, -520, 0.9], [120, -632, 0.9], [170, -580, 0.7], [140, -712, 0.72], [190, -680, 0.6], [164, -780, 0.6], [206, -760, 0.5], [180, -846, 0.52], [220, -830, 0.4], [140, -420, 0.7], [-190, -420, 0.8]], 44),
    });
    perna(-190, A, -4); perna(128, A, 6);
    // crina, chifres, cabeça
    peca('M150 -906C130 -820 108 -740 78 -664L98 -668C132 -740 152 -820 168 -900Z', { cor: M, larg: 6, sombra: null });
    for (const x of [186, 214]) { g.strokeStyle = TINTA; g.lineWidth = 18; g.beginPath(); g.moveTo(x, -940); g.lineTo(x - 4, -982); g.stroke(); g.fillStyle = '#5b3520'; g.beginPath(); g.arc(x - 4, -986, 13, 0, 7); g.fill(); }
    peca('M168 -930L112 -950C108 -920 130 -902 170 -900Z', { cor: A, larg: 7 });
    peca('M160 -944C190 -964 230 -956 262 -930C300 -906 352 -896 354 -864C354 -836 322 -826 284 -832C236 -838 180 -850 162 -880C152 -900 150 -930 160 -944Z', { cor: A, larg: b, sombra: [-6, -14], luz: [6, 10], dentro() { g.fillStyle = '#ffe2a6'; g.beginPath(); g.ellipse(346, -858, 46, 40, 0, 0, 7); g.fill(); } });
    g.fillStyle = TINTA; g.beginPath(); g.ellipse(236, -902, 11, 14, 0, 0, 7); g.fill(); g.beginPath(); g.arc(336, -872, 5, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(240, -907, 4, 0, 7); g.fill();
    g.strokeStyle = TINTA; g.lineWidth = 6; g.beginPath(); g.moveTo(344, -846); g.quadraticCurveTo(312 , -836 + 4 * Math.sin(t * 8), 292, -850); g.stroke();
  }

  /* estátua de 30 m sobre pedestal de 8 m: o pedestal ocupa 8/38 da altura */
  function cristo() {
    const C = '#e4ddcf', b = 8;
    peca('M-120 0L-104 -196H104L120 0Z', { cor: '#8b8494', larg: b, sombra: [-60, 0], dentro() { g.fillStyle = 'rgba(20,8,50,.16)'; for (let y = -160; y < 0; y += 40) g.fillRect(-130, y, 260, 6); } });
    peca('M-132 -192H132V-212H-132Z', { cor: '#a59eae', larg: b, luz: null, sombra: null });
    // braços e mangas
    for (const s of [-1, 1]) {
      peca(`M${s * 60} -850L${s * 300} -842L${s * 306} -790C${s * 250} -770 ${s * 190} -720 ${s * 150} -664L${s * 60} -690Z`, { cor: C, larg: b, sombra: [-6, -34], dentro() { g.strokeStyle = 'rgba(20,8,50,.22)'; g.lineWidth = 7; for (const [x, y] of [[110, 690], [160, 716], [210, 752]]) { g.beginPath(); g.moveTo(s * (x - 20), -836); g.quadraticCurveTo(s * (x + 6), -770, s * x, -y); g.stroke(); } } });
      peca(`M${s * 296} -838L${s * 364} -834Q${s * 374} -814 ${s * 362} -804L${s * 302} -798Z`, { cor: C, larg: 7, sombra: [-4, -10] });
    }
    peca('M-84 -868Q0 -890 84 -868L92 -700L74 -480L98 -210H-98L-74 -480L-92 -700Z', {
      cor: C, larg: b, sombra: [-44, 0], luz: [18, 10],
      dentro() { g.strokeStyle = 'rgba(20,8,50,.24)'; g.lineWidth = 7; for (const [a, z] of [[-46, -62], [-18, -26], [12, 14], [42, 58]]) { g.beginPath(); g.moveTo(a * 0.9, -790); g.quadraticCurveTo(a * 1.2, -500, z, -212); g.stroke(); } g.beginPath(); g.moveTo(-70, -800); g.quadraticCurveTo(10, -700, 76, -640); g.stroke(); },
    });
    peca('M-26 -900H26V-862H-26Z', { cor: C, larg: 6, sombra: null });
    peca('M-50 -932C-52 -1000 52 -1000 50 -932L60 -872C40 -866 36 -884 34 -900C24 -872 -24 -872 -34 -900C-36 -884 -40 -866 -60 -872Z', { cor: '#d3cbbb', larg: 7, sombra: [-14, -8] });
    peca('M-30 -944Q0 -966 30 -944Q34 -886 0 -872Q-34 -886 -30 -944Z', { cor: C, larg: 5, sombra: [-8, -6] });
  }

  const morro = k.montanha({ larg: 0.74, domo: true, cor: '#a89a94', sombra: '#75697a', mata: 0.3, semente: 4 });
  function paoDeAcucar(_, o = {}) {
    morro(_, o);
    // cabo e bondinho chegando ao topo
    g.strokeStyle = TINTA; g.lineWidth = 5; g.beginPath(); g.moveTo(-1500, -560); g.quadraticCurveTo(-640, -700, -30, -988); g.stroke();
    const u = 0.62 + 0.05 * Math.sin((o.t || 0) * 0.8), x = -1500 + 1470 * u, y = -560 - 428 * u ** 1.55;
    peca(`M${x - 34} ${y + 30}h68v44q0 12 -12 12h-44q-12 0 -12 -12Z`, { cor: '#ffd23f', larg: 6, sombra: [-8, -8] });
    g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 30); g.stroke();
  }

  /* 100 km: não há parede lá em cima, só uma linha combinada. As cores do ar somem antes dela */
  function espaco(_, { t = 0 } = {}) {
    g.strokeStyle = CORES.forte; g.lineWidth = 9; g.setLineDash([34, 26]); g.lineDashOffset = -t * 30;
    g.beginPath(); g.moveTo(-2000, -1000); g.lineTo(2000, -1000); g.stroke(); g.setLineDash([]);
  }

  const E = k.escalada({
    volta: 'volta',
    unidade: { valor: 0.6, nome: 'capivara', desenhar: capivara, larg: 1.75, cor: '#c98348' },
    itens: [
      { id: 'capivara', nome: 'CAPIVARA', valor: 0.6, sub: 'de altura', peso: 1.9, ceu: ['#4aa8ee', '#d6f2ff'], chao: ['#6cbf4b', '#2f7f3b'] },
      { id: 'girafa', nome: 'GIRAFA', valor: 5.5, sub: 'de altura', dx: 20, desenhar: girafa, peso: 2.4, ceu: ['#ff9d4d', '#ffe6ae'], chao: ['#d8a94a', '#96652c'] },
      { id: 'cristo', nome: 'CRISTO REDENTOR', valor: 38, sub: 'com o pedestal', dx: 30, desenhar: cristo, peso: 2.3, ceu: ['#2f7fe0', '#a9defa'], chao: ['#4f9d58', '#1f5c45'] },
      { id: 'pao', nome: 'PÃO DE AÇÚCAR', valor: 396, sub: 'acima do nível do mar', dx: 30, desenhar: paoDeAcucar, peso: 2.2, ceu: ['#ff6f61', '#ffd9a0'], chao: ['#2c8f9e', '#134e6b'] },
      { id: 'burj', nome: 'BURJ KHALIFA', valor: 828, sub: 'o prédio mais alto do mundo', dx: 60, desenhar: k.predio({ larg: 0.27, topo: 'degraus', andares: 44, colunas: 7 }), peso: 2.1, ceu: ['#5a4fcf', '#ffb199'], chao: ['#dcb877', '#9c7644'] },
      { id: 'neblina', nome: 'PICO DA NEBLINA', valor: 2995.3, texto: '2.995 m', sub: 'o ponto mais alto do Brasil', dx: 50, desenhar: k.montanha({ larg: 0.92, cor: '#6f8f78', sombra: '#41605c', mata: 0.72, nevoa: 0.9, semente: 7 }), peso: 2.1, ceu: ['#1f8f8a', '#c8f2dc'], chao: ['#2f8a4c', '#14503a'] },
      { id: 'everest', nome: 'EVEREST', valor: 8848.86, texto: '8.849 m', sub: 'acima do nível do mar', dx: 60, desenhar: k.montanha({ larg: 1.02, cor: '#8f93b8', sombra: '#555a8c', neve: 0.52, semente: 12 }), peso: 2.2, ceu: ['#1b3f9c', '#9fd0ff'], chao: ['#8f8aa6', '#4d4869'], nuvens: 0.8 },
      { id: 'espaco', nome: 'AQUI COMEÇA O ESPAÇO', valor: 1e5, texto: '100 km', sub: 'linha de Kármán', desenhar: espaco, peso: 4.6, ceu: ['#05040f', '#2f6fd6'], chao: ['#2f7f6a', '#123a4c'], nuvens: 0, estrelas: 1 },
    ],
    depois: [['volta', 1.7]],
    /* o ar visto de lado: a faixa clara acaba bem antes dos 100 km */
    fundo(c, e) {
      if (e.p < 6.1) return;
      const a = k.clamp((e.p - 6.1) / 0.7);
      S.ret(0, 0, 1080, BASE, { cor: S.degrade(0, e.y(1e5), 0, BASE, [[0, `rgba(5,4,15,${a})`], [0.45, `rgba(12,14,52,${a})`], [0.78, `rgba(38,84,190,${a})`], [1, `rgba(170,224,255,${a})`]]) });
      S.ret(0, 0, 1080, Math.max(0, e.y(1e5)), { cor: `rgba(5,4,15,${a})` });
      for (let i = 0; i < 130; i++) S.circ(k.hash(i) * 1080, k.hash(i + 500) * 900, 1.4 + 2.4 * k.hash(i + 9) ** 3, { cor: `rgba(255,255,255,${a * (1 - k.hash(i + 500) * 0.9) * (0.4 + 0.6 * Math.sin(c.t * 2 + i) ** 2)})` });
    },
  });
  const som = ['girafa', 'cristo', 'pao', 'burj', 'neblina', 'everest'];

  return {
    tempo: { duracao: 21.5, partes: E.partes },
    falas: { pergunta: { em: 'capivara+0.1', ate: 'girafa+0.45' }, conclusao: { em: 'espaco+2', ate: 'volta' } },
    capa: { em: 'girafa:92%', linhas: ['QUANTAS CAPIVARAS', 'ATÉ O ESPAÇO?'] },
    efeitos: [
      ...[...som, 'espaco'].flatMap((n, i) => [{ som: 'whoosh', em: n + '+0.35', dur: 0.8, g: 1.1 }, { som: 'pop', em: n + ':45%', f: k.nota(i, 330) }]),
      { som: 'sino', em: 'espaco:40%' },
      { som: 'queda', em: 'volta', ate: 'volta:fim', g: 1.3 },
      { som: 'impacto', em: 'volta:fim-0.12', g: 0.6 },
    ],
    cenas: [
      {
        id: 'passeio',
        desenhar(c) {
          const e = E.desenhar(c);
          if (c.capa) return;
          E.ficha(c, { conta: c.t < c.em('espaco+1.9') });
          const u = k.lin(c.t, c.em('espaco:46%'), c.em('espaco:46%') + 0.5), sai = c.t > c.em('volta');
          if (u > 0 && !sai) k.aqui(e.ox, BASE - 6, 'A CAPIVARA\nESTÁ AQUI', u, { dx: 330, dy: -190 });
        },
      },
    ],
  };
};
