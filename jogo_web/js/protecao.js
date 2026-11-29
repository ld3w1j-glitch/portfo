/* PROTEÇÃO REFORÇADA DE CADA FACÇÃO. Quem manda numa facção veste uma armadura improvisada com a cara dela, e quanto
   mais território a facção domina, mais peças o chefe usa. Só aparência de jogo e números de jogo.
   boneco.reforco = {fac, nivel}:  2 = colete · 3 = + capacete e ombreiras · 4 = armadura completa e estandarte.
   Em volta do tórax (14 x 8 x 11): a frente é y menor. Cada camada sai um pouco mais que a de baixo, nunca no mesmo plano.
   Carregado depois de modelo.js (embrulha paleta() e equipar()). */
const Protecao = (() => {
  /* c0 = base, c1 = cor que marca, c2 = escuro, c3 = claro */
  const TIPOS = {
    asfalto:{nome:'Armadura de pneu e placa', capacete:'capacete de moto', c0:'#222327', c1:'#F2C230', c2:'#111215', c3:'#B9BEC6'},
    serra:{nome:'Couraça de madeira e corda', capacete:'capacete de escalada com lanterna', c0:'#2F5238', c1:'#E9EDE4', c2:'#6E4B2C', c3:'#A07A4A'},
    mandu:{nome:'Colete de rio com placas', capacete:'capacete de bote', c0:'#1E6270', c1:'#D8C79A', c2:'#0F333B', c3:'#EFE9D6'},
    tropeiros:{nome:'Gibão de couro ferrado', capacete:'chapéu de couro com aro de metal', c0:'#7A4C2C', c1:'#E0A84B', c2:'#3F2716', c3:'#B9BCC0'},
    safra:{nome:'Couraça de saca e chapa', capacete:'capuz com respirador', c0:'#9A825A', c1:'#B5652D', c2:'#261A14', c3:'#7E4526'},
    viralatas:{nome:'Armadura de sucata', capacete:'capacete de skate com grade', c0:'#767B83', c1:'#F16A32', c2:'#2F3138', c3:'#D9D9D4'},
  };
  /* por quanto o dano é multiplicado em cada parte do corpo (menor = protege mais) */
  const PROTEGE = {
    1:{cabeca:1, tronco:1, braco:1, perna:1},
    2:{cabeca:1, tronco:.72, braco:1, perna:1},
    3:{cabeca:.65, tronco:.65, braco:.82, perna:1},
    4:{cabeca:.5, tronco:.55, braco:.68, perna:.72},
  };
  const DESCRICAO = {1:'sem reforço', 2:'colete reforçado', 3:'colete, capacete e ombreiras', 4:'armadura completa'};

  /* ---------------------------------------------------------------- o colete: a mesma base, com a frente de cada facção */
  const T = 'torax';
  function base(cx){
    cx(T, 1.75, 12.25, -1.3, .1, .45, 8.1, 'rf0'); cx(T, 2.75, 11.25, -1.24, .08, 8.1, 9.9, 'rf0');            /* peito */
    cx(T, 1.75, 12.25, 7.9, 9.3, .45, 8.1, 'rf0'); cx(T, 2.75, 11.25, 7.92, 9.24, 8.1, 10.2, 'rf0');          /* costas */
    for (const x of [2.4, 9.5]){ cx(T, x, x + 2.1, -1.1, .06, 9.9, 11.35, 'rf2'); cx(T, x, x + 2.1, .06, 7.94, 10.95, 11.5, 'rf2'); cx(T, x, x + 2.1, 7.94, 9.1, 10.2, 11.42, 'rf2'); }
    for (const [x0, x1] of [[.95, 1.75], [12.25, 13.05]]){ cx(T, x0, x1, .15, 7.85, .8, 2.2, 'rf2'); cx(T, x0, x1, .15, 7.85, 3.4, 4.8, 'rf2'); }
    cx(T, 2.1, 11.9, -1.38, -1.3, .55, 1.15, 'rf2');
  }
  const FRENTE = {
    /* bandas de pneu com os sulcos, e no alto um pedaço de placa de obra listrada */
    asfalto(cx){
      for (let i = 0; i < 3; i++){ const z = 1.35 + i * 1.5; cx(T, 1.9, 12.1, -1.85, -1.3, z, z + 1.2, 'rf2'); for (let x = 2.4; x < 11.6; x += 1.55) cx(T, x, x + .55, -2.05, -1.85, z + .18, z + 1.02, 'rf0'); }
      cx(T, 2.6, 11.4, -1.75, -1.3, 6.1, 8.9, 'rf1');
      for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++){ const x = 2.9 + k * 1.75 + j * .45; cx(T, x, x + .62, -1.9, -1.75, 6.2 + j * .88, 7.02 + j * .88, 'rf2'); }
    },
    /* ripas de madeira em pé e a corda cruzando o peito em degraus */
    serra(cx){
      for (let k = 0; k < 6; k++){ const x = 2 + k * 1.7; cx(T, x, x + 1.45, -1.75 - (k % 2) * .12, -1.3, 1.3, k % 2 ? 8.6 : 8.1, k % 2 ? 'rf2' : 'rf3'); }
      for (let i = 0; i < 9; i++){ cx(T, 2.3 + i * 1.02, 3.2 + i * 1.02, -2.22, -1.87, 1.9 + i * .66, 2.5 + i * .66, 'rf1'); }
      for (const z of [2.6, 6.6]) cx(T, 1.9, 12.1, -2.05, -1.87, z, z + .3, 'rf2');
    },
    /* blocos de flutuação do colete salva-vidas, a faixa clara que reflete e o mosquetão */
    mandu(cx){
      for (const z of [1.4, 3.9]) for (const x of [2, 5.45, 8.9]){ cx(T, x, x + 3.1, -2.05, -1.3, z, z + 2.15, 'rf0'); cx(T, x + .35, x + 2.75, -2.3, -2.05, z + .3, z + 1.85, 'rf2'); }
      cx(T, 1.9, 12.1, -1.8, -1.3, 6.35, 7.2, 'rf3'); cx(T, 3, 11, -1.62, -1.3, 7.45, 9.1, 'rf1');
      cx(T, 2.7, 3.5, -2.6, -2.3, 3.2, 4.4, 'rf3'); cx(T, 2.95, 3.25, -2.72, -2.6, 3.45, 4.15, 'rf2');
    },
    /* couro grosso em duas folhas, tachas em fileiras e a ferradura no peito */
    tropeiros(cx){
      for (const x of [1.95, 7.2]) cx(T, x, x + 4.85, -1.72, -1.3, 1.25, 8.5, 'rf0');
      cx(T, 6.8, 7.2, -1.5, -1.3, 1.25, 8.5, 'rf2');
      for (const z of [1.6, 4.1]) for (let x = 2.35; x < 11.8; x += 1.35) if (x < 6.4 || x > 7.2) cx(T, x, x + .42, -1.9, -1.72, z, z + .42, 'rf3');
      cx(T, 2.7, 3.55, -2.05, -1.72, 5.4, 8, 'rf1'); cx(T, 5.35, 6.2, -2.05, -1.72, 5.4, 8, 'rf1'); cx(T, 3.55, 5.35, -2.05, -1.72, 7.2, 8, 'rf1');
      for (const x of [2.9, 5.6]) cx(T, x, x + .35, -2.16, -2.05, 5.8, 6.2, 'rf2');
    },
    /* pano de saca costurado, com uma chapa enferrujada parafusada em cima */
    safra(cx){
      cx(T, 2, 12, -1.62, -1.3, 1.25, 8.4, 'rf0');
      for (let z = 2; z < 8; z += 1.3) cx(T, 2.15, 11.85, -1.7, -1.62, z, z + .18, 'rf2');
      cx(T, 3.1, 10.9, -2.1, -1.7, 3.2, 7.1, 'rf3'); cx(T, 4.2, 9.8, -2.25, -2.1, 4, 6.3, 'rf1');
      for (const [x, z] of [[3.45, 3.5], [10.15, 3.5], [3.45, 6.4], [10.15, 6.4]]) cx(T, x, x + .42, -2.24, -2.1, z, z + .42, 'rf2');
      for (let i = 0; i < 4; i++) cx(T, 4.6 + i * 1.25, 5.3 + i * 1.25, -2.38, -2.25, 4.4 + (i % 2) * .8, 5.1 + (i % 2) * .8, 'rf2');
    },
    /* chapas diferentes umas das outras, um pedaço de placa laranja e fita segurando */
    viralatas(cx){
      cx(T, 1.95, 6.7, -1.85, -1.3, 1.3, 4.9, 'rf0'); cx(T, 6.95, 12.05, -1.7, -1.3, 1.5, 5.6, 'rf3'); cx(T, 2.6, 8.2, -1.76, -1.3, 5.75, 8.7, 'rf2');
      for (let i = 0; i < 4; i++) cx(T, 8.35 + i * .42, 11.9 - i * .42, -2.02 - i * .01, -1.7, 5.8 + i * .75, 6.55 + i * .75, 'rf1');
      cx(T, 1.8, 12.2, -2.12, -1.85, 3.05, 3.65, 'rf2'); cx(T, 3.1, 3.75, -2.02, -1.76, 5.2, 9.3, 'rf1');
      for (const [x, z] of [[2.3, 1.7], [5.9, 1.7], [7.4, 1.9], [11.1, 4.7]]) cx(T, x, x + .42, -2.2, -2.12, z, z + .42, 'rf3');
    },
  };
  /* nas costas: o emblema numa plaqueta. A Safra leva um pulverizador */
  function costas(c, cx, fac){
    if (fac === 'safra'){
      cx(T, 3.4, 10.6, 9.3, 12.4, 1, 8.6, 'rf2'); cx(T, 3.9, 10.1, 12.4, 12.9, 1.6, 8, 'rf3'); cx(T, 5.9, 8.1, 10, 11.6, 8.6, 9.6, 'rf1');
      for (const z of [2.6, 6.4]) cx(T, 3.25, 10.75, 9.45, 13.05, z, z + .5, 'rf1');
      cx(T, 10.6, 11.2, 10.2, 10.8, 2, 6.8, 'rf2');
      return;
    }
    cx(T, 3.5, 10.5, 9.3, 9.62, 1.9, 8.7, 'rf2');
    pintaEmblema(fac, (u0, u1, v0, v1, k, m) => cx(T, 9.7 - u1, 9.7 - u0, 9.62 + k * .14, 9.76 + k * .14, 2.6 + v0, 2.6 + v1, m), .6);
  }
  function emblemaNoBraco(cx, fac){
    pintaEmblema(fac, (u0, u1, v0, v1, k, m) => cx('braco_e', 3.35 + k * .14, 3.49 + k * .14, .55 + u0, .55 + u1, 5.6 + v0, 5.6 + v1, m), .3);
  }

  /* ---------------------------------------------------------------- a cabeça (14 x 13; o cabelo é cortado em z 17) */
  const C = 'cabeca';
  function casco(cx, mat, topo){
    camada(cx, C, -.45, 14.45, -.75, 13.85, 14.2, 18, mat, false, 1.1);
    camada(cx, C, .5, 13.5, .1, 12.95, 18, 19.5, mat, false, 1.4);
    camada(cx, C, 2.2, 11.8, 1.6, 11.4, 19.5, topo, mat, false, 1.4);
    for (const [a, b] of [[-.55, .35], [13.65, 14.55]]) cx(C, a, b, 5.2, 13.2, 8.2, 14.2, mat);          /* os lados, atrás das orelhas */
    cx(C, .35, 13.65, 13.05, 14, 7.4, 14.2, mat);                                                     /* a nuca */
  }
  const CABECA = {
    asfalto(cx){
      casco(cx, 'rf0', 20.4);
      cx(C, 5.5, 8.5, -.9, 12.9, 20.4, 20.75, 'rf1'); cx(C, 5.5, 8.5, -.9, -.75, 14.4, 18, 'rf1');
      cx(C, .2, 13.8, -1.35, -.75, 14, 15.3, 'rf2');                                                   /* a viseira levantada */
      for (const [a, b] of [[-.65, 1.5], [12.5, 14.65]]) cx(C, a, b, -.75, 5.2, 2.6, 14.2, 'rf0');     /* as laterais descem até o queixo */
      cx(C, 1.5, 12.5, -1.55, .1, 2.2, 5.2, 'rf0'); cx(C, 3.5, 10.5, -1.75, -1.55, 3, 4.4, 'rf1');
    },
    serra(cx){
      casco(cx, 'rf0', 20.3);
      for (const x of [2.8, 6.4, 10]) cx(C, x, x + 1.2, 2.4, 10.4, 20.3, 20.55, 'rf1');
      cx(C, 5.1, 8.9, -1.75, -.75, 15.2, 17.6, 'rf2'); cx(C, 5.9, 8.1, -2.05, -1.75, 15.7, 17.1, 'lanterna');
      for (const [a, b] of [[-.62, -.15], [14.15, 14.62]]) cx(C, a, b, 4.2, 5.1, 2.4, 8.2, 'rf2');
      cx(C, -.1, 14.1, -.6, 5.1, 1.9, 2.4, 'rf2');
    },
    mandu(cx){
      casco(cx, 'rf0', 20.1);
      cx(C, 1, 13, -2.2, -.75, 14.9, 15.7, 'rf2');
      for (const [a, b] of [[-1.05, -.55], [14.55, 15.05]]){ cx(C, a, b, 4.6, 10.6, 5.6, 12.6, 'rf1'); cx(C, a < 0 ? a - .2 : b, a < 0 ? a : b + .2, 6.2, 9, 7.2, 11, 'rf2'); }
      cx(C, -.55, 14.55, -.87, 13.97, 16.1, 16.75, 'rf3');
      for (const [a, b] of [[-.7, -.15], [14.15, 14.7]]) cx(C, a, b, 3.6, 4.6, 2.4, 8.2, 'rf2');
    },
    tropeiros(cx){
      camada(cx, C, -3, 17, -3.6, 16, 14.7, 15.5, 'rf2', false, 2.6);                                  /* a aba larga */
      camada(cx, C, -.3, 14.3, -.65, 13.75, 15.5, 18.8, 'rf0', false, 1.1);
      camada(cx, C, 1.4, 12.6, .8, 12.2, 18.8, 20.4, 'rf0', false, 1.4);
      camada(cx, C, -.5, 14.5, -.85, 13.95, 15.5, 16.5, 'rf3', false, 1.1);
      for (let x = 1.6; x < 12.2; x += 2.3) cx(C, x, x + .7, -1.02, -.85, 15.65, 16.35, 'rf1');
      cx(C, .35, 13.65, 12.9, 13.6, 7.6, 14.7, 'rf0');                                                 /* o couro que cobre a nuca */
      for (const [a, b] of [[-.4, .35], [13.65, 14.4]]) cx(C, a, b, 4.4, 6, 3, 14.7, 'rf2');
    },
    safra(cx){
      casco(cx, 'rf2', 19.9);
      for (const [a, b] of [[-.65, 1.1], [12.9, 14.65]]) cx(C, a, b, -.7, 5.2, 4, 14.2, 'rf2');        /* o capuz fecha o rosto pelos lados */
      cx(C, 1.1, 12.9, -1.15, -.75, 13.2, 14.4, 'rf0');
      cx(C, 2.4, 11.6, -1.5, .05, 2.8, 7.6, 'rf2'); cx(C, 5.2, 8.8, -2.5, -1.5, 3.4, 6.2, 'rf3');       /* o respirador */
      for (const x of [1.4, 9.8]){ cx(C, x, x + 2.8, -2.3, -1.1, 2.9, 5.7, 'rf1'); cx(C, x + .5, x + 2.3, -2.55, -2.3, 3.4, 5.2, 'rf2'); }
      for (const z of [17.2, 18.9]) cx(C, 6.4, 7.6, -.95, -.75, z - .9, z, 'rf1');
    },
    viralatas(cx){
      casco(cx, 'rf0', 20.2);
      cx(C, 2.2, 5.6, -.92, -.75, 15, 17.6, 'rf1'); cx(C, 8.8, 11, 3, 6.4, 20.2, 20.45, 'rf1'); cx(C, 3.4, 5, 7, 8.6, 20.2, 20.42, 'rf3');
      for (const [a, b] of [[-.7, -.05], [14.05, 14.7]]) cx(C, a, b, -1.6, 5.2, 8.6, 9.4, 'rf2');      /* a grade: as hastes dos lados e três barras na frente */
      for (const z of [3.2, 5.6, 8.6]) cx(C, -.05, 14.05, -2.15, -1.6, z, z + .6, 'rf3');
      for (const x of [.9, 12.4]) cx(C, x, x + .7, -2.05, -1.65, 3.8, 8.6, 'rf2');
    },
  };

  /* ---------------------------------------------------------------- ombreiras, braços e pernas */
  const braco = P => P === 'braco_d' ? -1 : 1;
  function ombreiras(cx, fac){
    for (const P of ['braco_d', 'braco_e']){
      const f = braco(P), fora = (a, b) => f < 0 ? [-b, -a] : [3 + a, 3 + b];              /* a e b = quanto sai do lado de fora do braço */
      const lado = (a, b, y0, y1, z0, z1, m) => cx(P, ...fora(a, b), y0, y1, z0, z1, m);
      cx(P, -.55, 3.55, -.55, 4.55, 10.2, 12.75, fac === 'viralatas' ? 'rf3' : 'rf0');
      if (fac === 'asfalto'){ for (let i = 0; i < 3; i++) lado(.55 + i * .06, 1.25 - i * .06, -.35 + i * .12, 4.35 - i * .12, 9.4 + i * 1.2, 10.4 + i * 1.2, 'rf2'); cx(P, -.65, 3.65, 1.4, 2.6, 12.75, 13.2, 'rf1'); }
      else if (fac === 'serra'){ for (let i = 0; i < 3; i++) lado(.55, 1.2 - i * .18, -.7 + i * .2, 4.7 - i * .2, 9.2 + i * 1.15, 10.15 + i * 1.15, i % 2 ? 'rf2' : 'rf3'); cx(P, -.65, 3.65, 1.7, 2.3, 12.75, 13.1, 'rf1'); }
      else if (fac === 'mandu'){ lado(.55, 1.6, -.4, 4.4, 10, 12.4, 'rf0'); lado(1.6, 1.9, .3, 3.7, 10.5, 11.9, 'rf1'); cx(P, -.65, 3.65, -.65, 4.65, 11.2, 11.65, 'rf3'); }
      else if (fac === 'tropeiros'){ for (let i = 0; i < 2; i++) lado(.55 + i * .35, .9 + i * .35, -.65 - i * .1, 4.65 + i * .1, 9.1 - i * .5, 12.2 - i * 1.1, i ? 'rf2' : 'rf0'); for (const y of [.2, 1.8, 3.4]) lado(1.25, 1.45, y, y + .4, 10.3, 10.7, 'rf3'); }
      else if (fac === 'safra'){ lado(.55, 1.1, -.8, 4.8, 9.6, 12.4, 'rf3'); lado(1.1, 1.4, .3, 3.7, 10.2, 11.8, 'rf1'); for (const y of [-.4, 4]) lado(1.1, 1.32, y, y + .4, 11.8, 12.2, 'rf2'); }
      else { lado(.55, 1.9, -.9, 4.9, 10.5, 12.6, 'rf3'); lado(1.9, 2.25, -.5, 4.5, 10.9, 12.2, 'rf1'); cx(P, -.7, 3.7, 1.5, 2.5, 12.75, 13.15, 'rf1'); }
    }
  }
  function membros(cx, fac){
    const alt = fac === 'serra' || fac === 'safra';
    for (const P of ['antebraco_d', 'antebraco_e']){                                     /* 3 x 3 x 9 */
      anel(cx, P, -.4, 3.4, -.4, 3.4, 1.6, 7, 'rf0', false, .4);
      for (const z of [2.1, 5.9]) anel(cx, P, -.55, 3.55, -.55, 3.55, z, z + .5, 'rf1', false, .2);
      cx(P, .35, 2.65, -.95, -.55, 2.7, 5.8, alt ? 'rf3' : 'rf2');
    }
    for (const [P, w, d] of [['canela_d', 3, 4], ['canela_e', 4, 3]]){                   /* a canela esquerda e a direita têm os lados trocados */
      anel(cx, P, -.45, w + .45, -.45, d + .45, 1.4, 7.1, 'rf0', false, .45);
      for (const z of [2, 5.9]) anel(cx, P, -.62, w + .62, -.62, d + .62, z, z + .55, 'rf2', false, .2);
      cx(P, .3, w - .3, -1.15, -.62, 2.6, 5.9, alt ? 'rf3' : 'rf1');
      cx(P, .05, w - .05, -1.35, -.45, 7.1, 9.4, 'rf2');
    }
  }
  function estandarte(cx, fac){
    const y = fac === 'safra' ? 13.4 : 9.9;
    cx(T, 11.3, 11.75, y, y + .45, 2, 38, 'rf2'); cx(T, 11.15, 11.9, y - .15, y + .6, 38, 38.8, 'rf1');
    cx(T, 11.75, 20.2, y + .1, y + .35, 30.2, 37.4, 'rf0'); cx(T, 11.75, 20.2, y + .06, y + .39, 31.2, 32.2, 'rf1');
    cx(T, 14, 18, y + .02, y + .43, 33.4, 36.2, 'rf1');
  }

  function pintar(c, cx){
    const fac = c.reforco?.fac, nivel = c.reforco?.nivel || 0; if (!TIPOS[fac] || nivel < 2) return;
    base(cx); FRENTE[fac](cx); costas(c, cx, fac);
    if (nivel >= 3){ CABECA[fac](cx); ombreiras(cx, fac); }
    emblemaNoBraco(cx, fac);
    if (nivel >= 4){ membros(cx, fac); estandarte(cx, fac); }
  }

  /* o boneco com a proteção: sai o que ela cobre (colete, mochila, capacete e proteções comuns) para nada se atravessar */
  function vestir(boneco, fac, nivel){
    if (!TIPOS[fac] || nivel < 2) return boneco;
    const c = structuredClone(boneco), sem = (k, mais) => { c[k] = {...c[k], ...mais}; };
    sem('colete', {estilo:'nenhum'}); sem('mochila', {estilo:'nenhum'}); sem('ombreiras', {usa:false}); sem('emblema', {estilo:'nenhum'});
    if (nivel >= 3){ sem('chapeu', {estilo:'rf', visao:false, fones:false, goggles:false}); sem('facial', {estilo:'nenhum'}); sem('mascara', {usa:false}); }
    if (nivel >= 4){ sem('joelheiras', {usa:false}); sem('cotoveleiras', {usa:false}); }
    c.reforco = {fac, nivel};
    return c;
  }

  const paletaDeAntes = paleta;
  paleta = function(c){
    const m = paletaDeAntes(c), t = TIPOS[c.reforco?.fac];
    if (t) for (let i = 0; i < 4; i++) m['rf' + i] = t['c' + i];
    return m;
  };
  const equiparDeAntes = equipar;
  equipar = function(c, cx){ equiparDeAntes(c, cx); if (c.reforco) pintar(c, cx); };

  return {TIPOS, PROTEGE, DESCRICAO, vestir};
})();
