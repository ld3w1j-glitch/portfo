/* PILHAS DE ZUMBIS E BARREIRAS COM ZUMBIS PENDURADOS (pedido do usuário). São objetos do cenário: não se mexem nem
   atacam. Cada zumbi é montado em blocos com juntas, para cair, se empilhar e se dobrar sobre a barreira. São poucos
   modelos, montados uma vez cada e repetidos pelo mapa (por isso pesam pouco). Carregado antes de cena.js. */
const EnfeitesZumbi = (() => {
  const acaso = s => { let a = (s * 2654435761) >>> 0 || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; };
  const um = (r, l) => l[r() * l.length | 0];
  const tom = (hex, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');

  /* ---------------------------------------------------------------- juntas e blocos girados */
  const girar = ([rx = 0, ry = 0, rz = 0]) => {
    const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
    return ([x, y, z]) => { const x1 = x * cz - y * sz, y1 = x * sz + y * cz, y2 = y1 * cx - z * sx, z2 = y1 * sx + z * cx; return [x1 * cy + z2 * sy, y2, -x1 * sy + z2 * cy]; };
  };
  const soma = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  /* uma junta: posição e giro em relação à de cima. Devolve a função que leva um ponto dali para o mundo */
  const junta = (pai, pos, rot) => { const R = girar(rot || [0, 0, 0]); return p => pai(soma(pos, R(p))); };
  const mundo = p => p;
  const FACES = [[[0, 1, 0], [3, 7, 6, 2]], [[0, -1, 0], [0, 1, 5, 4]], [[1, 0, 0], [1, 2, 6, 5]], [[-1, 0, 0], [0, 4, 7, 3]], [[0, 0, 1], [4, 5, 6, 7]], [[0, 0, -1], [0, 3, 2, 1]]];
  /* um bloco [x0,x1,y0,y1,z0,z1] preso a uma junta. chao = não deixa afundar (cada corpo tem a sua folga) */
  function bloco(q, T, x0, x1, y0, y1, z0, z1, cor, chao = .004){
    const P = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]].map(p => { const w = T(p); return [w[0], Math.max(chao, w[1]), w[2]]; });
    const o = T([0, 0, 0]);
    for (const [n, ids] of FACES){
      const e = T(n), v = [e[0] - o[0], e[1] - o[1], e[2] - o[2]];
      q.push({v:ids.map(i => P[i]), n:v, cor});
    }
  }

  const PELES = ['#7E8F6A', '#8C927C', '#6F7D62', '#9A9A86', '#77836E', '#8B8368'];
  const BLUSAS = ['#5B4A3A', '#3F5266', '#6E3A34', '#4B5340', '#8A857A', '#2F3136', '#7A6A3A', '#566A6E'];
  const CALCAS = ['#2F3A4A', '#3A3630', '#4A4F57', '#5A4632', '#26282C'];
  const CABELOS = ['#1D1A17', '#3A2A1C', '#5A4630', '#6E6A64', '#171515'];
  const SANGUE = '#4A1512', SANGUE2 = '#651C16', OSSO = '#C9C2AE';

  /* um zumbi. pose = giros das juntas; raiz = onde fica a bacia e para onde o corpo está virado */
  function zumbi(q, r, raiz, pose = {}, chao = .004){
    const pele = um(r, PELES), blusa = um(r, BLUSAS), calca = um(r, CALCAS), cabelo = um(r, CABELOS), sapato = um(r, ['#1D1E21', '#4C3626', '#3A3D45']);
    const careca = r() < .18, semBlusa = r() < .1, roupa = semBlusa ? tom(pele, .94) : blusa;
    const B = (T, x0, x1, y0, y1, z0, z1, cor) => bloco(q, T, x0, x1, y0, y1, z0, z1, cor, chao);
    const bacia = junta(mundo, raiz.pos, raiz.rot);
    B(bacia, -.16, .16, -.09, .09, -.1, .1, calca); B(bacia, -.165, .165, .05, .092, -.104, .104, '#26221C'); B(bacia, -.03, .03, .054, .088, .104, .112, '#8A7A4A');
    /* o tronco, com a roupa rasgada, as costelas e as manchas */
    const tronco = junta(bacia, [0, .09, 0], pose.tronco);
    B(tronco, -.15, .15, 0, .2, -.095, .095, roupa); B(tronco, -.19, .19, .2, .44, -.11, .11, roupa); B(tronco, -.12, .12, .44, .47, -.08, .08, tom(roupa, .82));
    const lado = r() < .5 ? -1 : 1;
    B(tronco, lado * .03 - .055, lado * .03 + .055, .1, .24, .096, .112, tom(pele, .86)); for (let i = 0; i < 3; i++) B(tronco, lado * .03 - .042, lado * .03 + .042, .125 + i * .04, .14 + i * .04, .112, .118, OSSO);
    B(tronco, -lado * .1 - .05, -lado * .1 + .06, .24 + r() * .08, .36 + r() * .06, .11, .116, SANGUE); B(tronco, -.08, .02, .02, .13, -.103, -.095, SANGUE2); B(tronco, lado * .12 - .03, lado * .12 + .03, .02, .09, .095, .1, tom(roupa, .7));
    for (let i = 0; i < 4; i++){ const x = -.15 + r() * .26, y = .04 + r() * .34; B(tronco, x, x + .02 + r() * .04, y, y + .015 + r() * .035, -.117 - i * .001, -.11, i % 2 ? SANGUE : tom(roupa, .74)); }
    /* a cabeça */
    const cabeca = junta(tronco, [0, .47, 0], pose.cabeca);
    B(cabeca, -.045, .045, -.02, .05, -.045, .045, tom(pele, .82));
    B(cabeca, -.11, .11, .04, .25, -.11, .11, pele); B(cabeca, -.085, .085, .02, .06, -.05, .118, tom(pele, .9));
    for (const s of [-1, 1]){ B(cabeca, s * .05 - .03, s * .05 + .03, .145, .185, .11, .116, '#23201A'); if (r() < .6) B(cabeca, s * .05 - .012, s * .05 + .012, .155, .173, .116, .121, '#C9BE5A'); }
    B(cabeca, -.055, .055, .067, .1, .118, .122, '#2A0F0D'); for (let i = 0; i < 4; i++) if (r() < .7) B(cabeca, -.045 + i * .025, -.032 + i * .025, .088, .1, .122, .126, OSSO);
    B(cabeca, -.018, .018, .11, .15, .11, .128, tom(pele, .94)); for (const s of [-1, 1]) B(cabeca, Math.min(s * .11, s * .128), Math.max(s * .11, s * .128), .11, .17, -.025, .025, tom(pele, .85));
    if (!careca){ B(cabeca, -.118, .118, .205, .268, -.118, .098, cabelo); B(cabeca, -.118, .118, .09, .205, -.126, -.11, cabelo); for (const s of [-1, 1]) B(cabeca, Math.min(s * .11, s * .121), Math.max(s * .11, s * .121), .17, .21, -.1, .05, cabelo); if (r() < .5) B(cabeca, -.06, .09, .19, .235, .098, .12, cabelo); }
    else B(cabeca, -.07, .05, .25, .262, -.05, .06, SANGUE);
    B(cabeca, .02, .085, .2, .235, .111, .117, SANGUE2);
    /* braços: ombro, cotovelo e a mão com os dedos */
    for (const [s, n] of [[-1, 'd'], [1, 'e']]){
      const ombro = junta(tronco, [s * .235, .41, 0], pose['ombro_' + n]), curta = r() < .45;
      B(ombro, -.055, .055, -.14, .045, -.058, .058, roupa); B(ombro, -.047, .047, -.3, -.14, -.05, .05, curta ? pele : tom(roupa, .94));
      if (curta) B(ombro, -.058, .058, -.16, -.13, -.061, .061, tom(roupa, .8));
      const cotovelo = junta(ombro, [0, -.3, 0], pose['cotovelo_' + n]);
      B(cotovelo, -.043, .043, -.26, .012, -.045, .045, curta || r() < .4 ? pele : tom(roupa, .9)); if (r() < .5) B(cotovelo, -.046, .046, -.15, -.06, -.048, .03, SANGUE);
      B(cotovelo, -.042, .042, -.335, -.26, -.032, .032, tom(pele, .9)); for (let i = 0; i < 3; i++) B(cotovelo, -.04 + i * .029, -.019 + i * .029, -.39 + (i % 2) * .012, -.335, -.012, .012, tom(pele, .76)); B(cotovelo, Math.min(-s * .042, -s * .066), Math.max(-s * .042, -s * .066), -.32, -.27, -.012, .012, tom(pele, .82));
    }
    /* pernas */
    for (const [s, n] of [[-1, 'd'], [1, 'e']]){
      const quadril = junta(bacia, [s * .088, -.07, 0], pose['quadril_' + n]);
      B(quadril, -.072, .072, -.42, .01, -.078, .078, calca);
      if (r() < .45){ B(quadril, -.04, .045, -.36, -.27, .078, .086, tom(pele, .84)); B(quadril, -.02, .03, -.34, -.3, .086, .09, SANGUE); }
      const joelho = junta(quadril, [0, -.42, 0], pose['joelho_' + n]);
      B(joelho, -.062, .062, -.36, .015, -.066, .066, tom(calca, .92)); B(joelho, -.05, .05, -.4, -.36, -.052, .052, tom(pele, .8));
      if (r() < .85){ B(joelho, -.066, .066, -.47, -.39, -.075, .15, sapato); B(joelho, -.069, .069, -.486, -.47, -.078, .156, '#101114'); } else { B(joelho, -.052, .052, -.45, -.4, -.06, .13, tom(pele, .86)); for (let i = 0; i < 4; i++) B(joelho, -.048 + i * .026, -.028 + i * .026, -.45, -.425, .13, .17, tom(pele, .74)); }
    }
  }
  /* membros soltos, cada um para um lado */
  const mole = r => ({
    tronco:[(r() - .5) * .35, (r() - .5) * .5, (r() - .5) * .3], cabeca:[(r() - .5) * .5, (r() - .5) * 1.4, (r() - .5) * .5],
    ombro_d:[-r() * 2.4 + .3, 0, -r() * 1.3], ombro_e:[-r() * 2.4 + .3, 0, r() * 1.3], cotovelo_d:[-r() * 1.4], cotovelo_e:[-r() * 1.4],
    quadril_d:[(r() - .55) * .8, 0, -r() * .45], quadril_e:[(r() - .55) * .8, 0, r() * .45], joelho_d:[r() * 1.2], joelho_e:[r() * 1.2],
  });
  /* manchas no chão, cada uma na sua altura */
  function poca(q, r, cx, cz, raio, quantas){
    for (let i = 0; i < quantas; i++){
      const a = r() * 6.283, d = Math.sqrt(r()) * raio, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, w = .1 + r() * .34, p = .08 + r() * .26, y = .0125 + i * .00022;
      q.push({v:[[x - w / 2, y, z - p / 2], [x + w / 2, y, z - p / 2], [x + w / 2, y, z + p / 2], [x - w / 2, y, z + p / 2]], n:[0, 1, 0], cor:um(r, [SANGUE, SANGUE2, '#3A100E', '#521812'])});
    }
  }

  /* ---------------------------------------------------------------- os modelos */
  function pilha(q, semente){
    const r = acaso(semente), deita = (x, y, z, yaw, bruco, extra, folga) => zumbi(q, r, {pos:[x, y, z], rot:[bruco ? Math.PI / 2 : -Math.PI / 2, yaw, (r() - .5) * .35]}, {...mole(r), ...extra}, folga);
    poca(q, r, 0, 0, 1.15, 22);
    const base = 3 + (semente % 2);
    for (let i = 0; i < base; i++){ const a = i / base * 6.283 + r() * .6; deita(Math.cos(a) * .36, .125, Math.sin(a) * .32, a + 1.6 + (r() - .5) * .9, r() < .5, {}, .016 + i * .0011); }
    for (let i = 0; i < 2 + (semente % 3 === 0 ? 1 : 0); i++) deita((r() - .5) * .45, .33 + i * .025, (r() - .5) * .4, r() * 6.283, r() < .65, {}, .022 + i * .0013);
    deita((r() - .5) * .24, .56, (r() - .5) * .2, r() * 6.283, true, {ombro_d:[-2.7, 0, -.35], cotovelo_d:[-.3], cabeca:[.55, .5, .2]}, .03);
  }
  /* cavalete de madeira e um zumbi dobrado por cima, com os braços pendendo para um lado e as pernas para o outro */
  function cavalete(q, semente){
    const r = acaso(semente), T = mundo, M = '#8A6136', E = '#5E442F';
    for (const x of [-1.08, 1.0]){ for (const [z0, y0] of [[-.27, 0], [.19, 0]]) bloco(q, T, x, x + .08, y0, .98, z0, z0 + .08, E); bloco(q, T, x - .005, x + .085, .88, .99, -.275, .275, '#4C3626'); bloco(q, T, x + .01, x + .07, .3, .36, -.19, .19, E); }
    for (const [y, cor] of [[.52, M], [.92, '#9A6F44']]) bloco(q, T, -1.2, 1.2, y, y + .13, -.07, .07, cor);
    for (let x = -1.12, i = 0; x < 1.05; x += .3, i++){ bloco(q, T, x, x + .15, .925, 1.045, .07, .082, i % 2 ? '#E9E4D4' : '#B8352C'); bloco(q, T, x, x + .15, .925, 1.045, -.082, -.07, i % 2 ? '#E9E4D4' : '#B8352C'); }
    for (const x of [-.9, -.2, .55, .98]) bloco(q, T, x, x + .035, .56, .595, .071, .088, '#6C7078');
    const x = (r() - .5) * .7;
    zumbi(q, r, {pos:[x, 1.17, -.02], rot:[.12, (r() - .5) * .2, (r() - .5) * .12]}, {
      tronco:[2.5, (r() - .5) * .3, (r() - .5) * .2], cabeca:[.35, (r() - .5) * .8, .15],
      ombro_d:[-2.55 + r() * .3, 0, -.18], ombro_e:[-2.7 + r() * .35, 0, .32], cotovelo_d:[-.25], cotovelo_e:[-.5],
      quadril_d:[.42, 0, -.1], quadril_e:[.58, 0, .14], joelho_d:[.35], joelho_e:[.65]});
    poca(q, r, x, .55, .55, 10);
  }
  /* cerca de arame farpado, e um zumbi enroscado, jogado por cima dela */
  function arame(q, semente){
    const r = acaso(semente), T = mundo;
    for (const x of [-1.2, -.4, .4, 1.14]){ bloco(q, T, x, x + .09, 0, 1.18, -.045, .045, '#5E442F'); bloco(q, T, x - .008, x + .098, 1.18, 1.22, -.053, .053, '#4C3626'); }
    for (const [i, y] of [.42, .72, 1.02].entries()) for (let x = -1.2, k = 0; x < 1.16; x += .24, k++){ const cai = Math.sin(k * 1.7 + i) * .018; bloco(q, T, x, x + .245, y + cai, y + cai + .016, -.008 + (k % 2) * .004, .008 + (k % 2) * .004, '#6C7078'); bloco(q, T, x + .1, x + .118, y + cai - .03, y + cai + .05, -.016, -.009, '#9AA0A8'); bloco(q, T, x + .085, x + .135, y + cai + .002, y + cai + .014, -.03, .03, '#8A9097'); }
    for (let i = 0; i < 9; i++){ const x = -1.0 + i * .24, y = .5 + (i % 3) * .2; bloco(q, T, x, x + .2, y, y + .012, .012 + (i % 2) * .008, .024 + (i % 2) * .008, '#7E838A'); }
    const x = (r() - .5) * .9;
    zumbi(q, r, {pos:[x, .93, -.27], rot:[.18, (r() - .5) * .3, (r() - .5) * .2]}, {
      tronco:[.98, (r() - .5) * .4, (r() - .5) * .25], cabeca:[.45, (r() - .5) * .9, .3],
      ombro_d:[-2.25, 0, -.55], cotovelo_d:[-.35], ombro_e:[-.75, 0, .4], cotovelo_e:[-1.1],
      quadril_d:[-.18, 0, -.12], quadril_e:[.35, 0, .16], joelho_d:[.3], joelho_e:[.9]});
    bloco(q, T, x - .24, x + .02, .72, .735, .03, .06, '#566A6E');                                        /* um farrapo preso no arame */
    poca(q, r, x, .25, .4, 7);
  }
  /* mureta de concreto, com um zumbi atravessado de bruços */
  function mureta(q, semente){
    const r = acaso(semente), T = mundo, C = '#A8A498';
    bloco(q, T, -1.2, 1.2, 0, .22, -.26, .26, tom(C, .86)); bloco(q, T, -1.19, 1.19, .22, .5, -.18, .18, C); bloco(q, T, -1.18, 1.18, .5, .88, -.11, .11, tom(C, 1.06));
    for (let x = -1.1, i = 0; x < 1.0; x += .42, i++){ bloco(q, T, x, x + .21, .62, .8, .11, .118, i % 2 ? '#E8C14A' : '#1D1E21'); bloco(q, T, x, x + .21, .62, .8, -.118, -.11, i % 2 ? '#E8C14A' : '#1D1E21'); }
    for (let i = 0; i < 9; i++){ const x = -1.12 + r() * 2.1, y = .03 + r() * .14; bloco(q, T, x, x + .04 + r() * .08, y, y + .02 + r() * .03, .26, .267 + i * .0003, tom(C, .68)); }
    const x = (r() - .5) * .8;
    zumbi(q, r, {pos:[x, 1.0, -.14], rot:[1.42, (r() - .5) * .35, (r() - .5) * .15]}, {
      tronco:[.75, (r() - .5) * .3, 0], cabeca:[.55, (r() - .5) * 1.0, .2],
      ombro_d:[-2.0 + r() * .3, 0, -.25], ombro_e:[-2.15, 0, .5], cotovelo_d:[-.2], cotovelo_e:[-.45],
      quadril_d:[-.55, 0, -.16], quadril_e:[-.38, 0, .2], joelho_d:[.25], joelho_e:[.7]});
    poca(q, r, x, .55, .45, 8);
  }

  /* meia = metade do que ocupa [em x, em z]; alto = até onde segura o corpo */
  const MODELOS = {
    pilha_a:{fazer:q => pilha(q, 11), meia:[.85, .8], alto:.52, nome:'é uma pilha de zumbis', pilha:true},
    pilha_b:{fazer:q => pilha(q, 24), meia:[.85, .8], alto:.52, nome:'é uma pilha de zumbis', pilha:true},
    pilha_c:{fazer:q => pilha(q, 39), meia:[.85, .8], alto:.52, nome:'é uma pilha de zumbis', pilha:true},
    pilha_d:{fazer:q => pilha(q, 52), meia:[.85, .8], alto:.52, nome:'é uma pilha de zumbis', pilha:true},
    cavalete:{fazer:q => cavalete(q, 7), meia:[1.2, .24], alto:1.05, nome:'é uma barricada com um zumbi pendurado'},
    arame:{fazer:q => arame(q, 17), meia:[1.24, .16], alto:1.16, nome:'é uma barricada de arame com um zumbi enroscado'},
    mureta:{fazer:q => mureta(q, 29), meia:[1.2, .22], alto:.92, nome:'é uma barricada de concreto com um zumbi em cima'},
  };
  const NOMES_PILHA = ['pilha_a', 'pilha_b', 'pilha_c', 'pilha_d'], NOMES_BARREIRA = ['cavalete', 'arame', 'mureta'];
  const quadros = new Map(), malhas = new Map();
  const quadrosDe = tipo => { if (!quadros.has(tipo)){ const q = []; MODELOS[tipo].fazer(q); quadros.set(tipo, q); } return quadros.get(tipo); };

  /* as caixas que seguram o corpo, mesmo com o objeto torto: pedaços ao longo do comprimento */
  function caixasDe(o){
    const M = MODELOS[o.tipo], c = Math.cos(o.rot), s = Math.sin(o.rot), [mx, mz] = M.meia, partes = M.pilha ? 1 : 4, saida = [];
    for (let i = 0; i < partes; i++){
      const u = M.pilha ? 0 : -mx + mx * 2 * (i + .5) / partes, lx = M.pilha ? mx * .78 : mx / partes, lz = M.pilha ? mz * .78 : mz;
      const x = o.x + u * c, z = o.z - u * s, hx = Math.abs(c) * lx + Math.abs(s) * lz, hz = Math.abs(s) * lx + Math.abs(c) * lz;
      saida.push({x0:x - hx, x1:x + hx, z0:z - hz, z1:z + hz, y1:M.alto, motivo:M.nome});
    }
    return saida;
  }
  /* espalha pelo mapa. pontos = lugares de rua [{x, z, rumo?}]; livre(x, z, raio) diz se cabe */
  function espalhar({pontos = [], pilhas = 0, barreiras = 0, livre, comeco = {x:0, z:0}, semente = 3}){
    const r = acaso(semente * 131 + 7), lista = [], fila = pontos.map(p => [p, r()]).sort((a, b) => a[1] - b[1]).map(a => a[0]);
    let np = 0, nb = 0;
    for (const p of fila){
      if (np >= pilhas && nb >= barreiras) break;
      const barreira = nb < barreiras && (np >= pilhas || (nb + np) % 2 === 1), rumo = p.rumo ?? r() * 6.283;
      /* de lado na rua, deixando passagem; a barreira fica atravessada */
      const desvio = (r() < .5 ? -1 : 1) * (barreira ? 1.5 + r() * .5 : 2.1 + r() * 1.1), x = p.x + Math.cos(rumo) * desvio, z = p.z - Math.sin(rumo) * desvio;
      const raio = barreira ? 1.35 : 1.15;
      if (Math.hypot(x - comeco.x, z - comeco.z) < 9 || lista.some(o => Math.hypot(o.x - x, o.z - z) < 13) || !livre(x, z, raio)) continue;
      const tipo = barreira ? NOMES_BARREIRA[nb % 3] : NOMES_PILHA[np % 4];
      lista.push({tipo, x, z, rot:barreira ? rumo + (r() - .5) * .25 : r() * 6.283});
      if (barreira) nb++; else np++;
    }
    return lista;
  }
  /* um por quadro é montado, para não engasgar */
  function desenhar(api, lista, jog, longe = 62){
    let montou = false;
    for (const o of lista){
      if (Math.abs(o.x - jog.x) > longe || Math.abs(o.z - jog.z) > longe) continue;
      if (!malhas.has(o.tipo)){ if (montou) continue; malhas.set(o.tipo, api.malha(quadrosDe(o.tipo))); montou = true; }
      api.desenha(malhas.get(o.tipo), api.matriz([o.x, 0, o.z], api.qy(o.rot)));
    }
  }
  return {MODELOS, quadrosDe, caixasDe, espalhar, desenhar};
})();
