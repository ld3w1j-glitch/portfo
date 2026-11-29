/* O CACHORRO EM VOXEL: o corpo em peças que se mexem (tronco, pescoço com a cabeça, queixo, rabo e pernas em dois
   pedaços), com as pelagens e a coleira de cada um, e as poses (andar, correr, sentar, deitar, farejar, latir).
   Usa a grade de muro-voxel.js: uma cor por cubinho, sem faces sobrepostas. Só formas, sem tela. */
const CachorroModelo = (() => {
  if (typeof MuroVoxel !== 'object') return null;
  const V = .021;
  const aleatorio = (i, j, k) => { let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(k | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const mancha = (a, y, p, t) => aleatorio(Math.floor(a / t), Math.floor(y / t), Math.floor(p / t));
  const hex = v => '#' + v.map(n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('');
  const tom = (c, f) => hex([1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) * f));

  const PELAGENS = {
    caramelo:{nome:'Caramelo', pelo:'#C07F36', claro:'#E4BC86', escuro:'#9A6126', orelhas:'uma', rabo:'enrolado'},
    pretinho:{nome:'Pretinho', pelo:'#2B2A30', claro:'#B98450', escuro:'#1D1C22', orelhas:'caidas', rabo:'enrolado', sobrancelha:true},
    mancha:{nome:'Mancha', pelo:'#E4DED0', claro:'#F2EEE4', escuro:'#C9C1AF', orelhas:'caidas', rabo:'caido', pintas:'#6B4426'},
    guarda:{nome:'cão de guarda', pelo:'#96652F', claro:'#C99B63', escuro:'#26222A', orelhas:'em_pe', rabo:'caido', capa:true, mascara:true},
    guarda_escuro:{nome:'cão de guarda', pelo:'#25232A', claro:'#A9662B', escuro:'#17161B', orelhas:'em_pe', rabo:'caido', sobrancelha:true},
  };
  const COLEIRAS = {nenhuma:null, companheiro:{cor:'#F16A32', chapa:'#F2C230'}, guarda:{cor:'#17171A', chapa:'#F2C230', cravos:true}};
  /* onde cada peça se prende, no espaço da peça de que ela sai */
  const ENCAIXE = {ombro:[.082, -.035, .37], quadril:[.082, -.035, .02], pescoco:[0, .045, .42], rabo:[0, .055, -.075], queixo:[0, .128, .152], joelho:[0, -.16, 0]};
  const ALTURA = .375, ATRAS = -.22;                     /* a altura do quadril em pé, e o quanto ele fica atrás do meio do cachorro */

  const interp = (pontos, u) => { if (u <= pontos[0][0]) return pontos[0][1]; for (let i = 1; i < pontos.length; i++) if (u <= pontos[i][0]){ const [a, b] = pontos[i - 1], [c, d] = pontos[i]; return b + (d - b) * (u - a) / (c - a); } return pontos[pontos.length - 1][1]; };
  const grade = (a0, a1, y0, y1, p0, p1) => MuroVoxel.grade(a0, a1, y0, y1, p0, p1, V);
  /* o pelo em tufos: pequenas variações de tom, mais a pintura da raça */
  const pelagem = P => (a, y, p, base) => {
    if (P.pintas && mancha(a + .31, y + .17, p + .09, .105) < .24) base = P.pintas;
    const m = mancha(a, y, p, .042); return m < .7 ? base : m < .85 ? tom(base, .92) : tom(base, 1.08);
  };
  /* um cordão grosso de um ponto a outro, afinando */
  function cordao(g, de, ate, r0, r1, cor){
    const d = [0, 1, 2].map(i => ate[i] - de[i]), L2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1, m = Math.max(r0, r1);
    g.por(Math.min(de[0], ate[0]) - m, Math.max(de[0], ate[0]) + m, Math.min(de[1], ate[1]) - m, Math.max(de[1], ate[1]) + m, Math.min(de[2], ate[2]) - m, Math.max(de[2], ate[2]) + m, (a, y, p) => {
      const t = Math.max(0, Math.min(1, ((a - de[0]) * d[0] + (y - de[1]) * d[1] + (p - de[2]) * d[2]) / L2)), r = r0 + (r1 - r0) * t;
      return Math.hypot(a - de[0] - d[0] * t, y - de[1] - d[1] * t, p - de[2] - d[2] * t) <= r ? (typeof cor === 'function' ? cor(a, y, p, t) : cor) : undefined;
    });
  }
  /* uma caixa de cantos arredondados */
  function bolha(g, c, m, e, cor){
    g.por(c[0] - m[0], c[0] + m[0], c[1] - m[1], c[1] + m[1], c[2] - m[2], c[2] + m[2], (a, y, p) =>
      Math.abs((a - c[0]) / m[0]) ** e + Math.abs((y - c[1]) / m[1]) ** e + Math.abs((p - c[2]) / m[2]) ** e <= 1 ? (typeof cor === 'function' ? cor(a, y, p) : cor) : undefined);
  }

  function tronco(P){
    const g = grade(-.136, .136, -.17, .14, -.105, .483), pelo = pelagem(P);
    const cima = [[-.1, .03], [-.05, .09], [.06, .098], [.19, .078], [.3, .098], [.42, .09], [.49, .03]];
    const baixo = [[-.1, -.03], [0, -.09], [.08, -.084], [.19, -.052], [.3, -.142], [.42, -.122], [.49, -.03]];
    const largo = [[-.1, .062], [0, .108], [.1, .092], [.19, .078], [.3, .122], [.42, .114], [.49, .062]];
    g.por(-.14, .14, -.17, .14, -.105, .483, (a, y, p) => {
      const t = interp(cima, p), b = interp(baixo, p), meio = (t + b) / 2, alto = (t - b) / 2, w = interp(largo, p);
      if (Math.abs(a / w) ** 3 + Math.abs((y - meio) / alto) ** 3 > 1) return undefined;
      const h = (y - meio) / alto;
      let c = P.pelo;
      if (h < -.42 || p > .39 && y < .015) c = P.claro;
      else if (P.capa && h > -.05 && p > -.02 && p < .4) c = P.escuro;
      else if (h > .68) c = tom(P.pelo, .88);
      return pelo(a, y, p, c);
    });
    return g;
  }
  function pescoco(P, coleira){
    const g = grade(-.14, .14, -.085, .36, -.09, .32), pelo = pelagem(P);
    cordao(g, [0, -.02, 0], [0, .15, .075], .078, .064, (a, y, p) => pelo(a, y, p, p > .03 && y < .09 ? P.claro : P.capa && p < .01 ? P.escuro : P.pelo));
    /* a cabeça e o focinho */
    bolha(g, [0, .195, .105], [.092, .078, .09], 3.4, (a, y, p) => pelo(a, y, p, y < .16 ? P.claro : P.mascara && p > .15 ? P.escuro : P.pelo));
    bolha(g, [0, .164, .21], [.05, .038, .075], 3.2, (a, y, p) => pelo(a, y, p, P.mascara ? P.escuro : y < .166 || Math.abs(a) > .026 ? P.claro : P.pelo));
    g.pintar(-.05, .05, .12, .138, .13, .29, '#5E2A2A');                                          /* o céu da boca */
    g.por(-.028, .028, .166, .198, .262, .292, '#17130F'); g.por(-.016, .016, .186, .2, .264, .29, '#34302C');          /* o nariz */
    g.pintar(-.006, .006, .13, .166, .24, .29, '#3A2318');
    /* os olhos, com o brilho */
    for (const s of [-1, 1]){
      const a0 = s > 0 ? .031 : -.063, a1 = a0 + .032;
      g.pintar(a0, a1, .204, .232, .155, .21, '#160F0A');
      g.pintar(s > 0 ? a0 : a1 - .016, s > 0 ? a0 + .016 : a1, .219, .233, .155, .21, '#EFE7DA');
      g.pintar(a0 - .006, a1 + .006, .234, .252, .155, .21, P.sobrancelha ? P.claro : tom(P.mascara ? P.escuro : P.pelo, .72));
    }
    /* as orelhas: em pé, caídas, ou uma de cada (o caramelo) */
    for (const s of [-1, 1]){
      const emPe = P.orelhas === 'em_pe' || P.orelhas === 'uma' && s > 0;
      if (emPe) for (let k = 0; k < 5; k++){
        const x0 = .042 + k * .006, x1 = .098 - k * .007, y = .252 + k * .021;
        g.por(s > 0 ? x0 : -x1, s > 0 ? x1 : -x0, y, y + .022, .06, .104, (a, h, p) => pelo(a, h, p, p > .088 && k < 4 && Math.abs(a) > x0 + .012 && Math.abs(a) < x1 - .012 ? '#B97A6A' : P.capa || P.mascara ? P.escuro : tom(P.pelo, .85)));
      } else {
        const cor = P.pintas && s < 0 ? P.pintas : tom(P.mascara ? P.escuro : P.pelo, .76);
        g.por(s > 0 ? .082 : -.122, s > 0 ? .122 : -.082, .125, .258, .055, .14, (a, h, p) => {
          const u = (h - .125) / .133, fora = Math.abs(a) - .082;
          return fora < .016 + (1 - u) * .026 && p > .055 + (1 - u) * .02 && p < .14 - (1 - u) * .012 ? pelo(a, h, p, cor) : undefined;
        });
      }
    }
    /* a coleira, com a plaquinha; a do cão de guarda tem cravos */
    const C = COLEIRAS[coleira];
    if (C){
      const eixo = [0, .17, .075], L = Math.hypot(...eixo);
      g.por(-.11, .11, -.02, .13, -.075, .15, (a, y, p) => {
        const t = (y * eixo[1] + (p) * eixo[2]) / (L * L), fora = Math.hypot(a, y - eixo[1] * t, p - eixo[2] * t);
        return t > .24 && t < .44 && fora < .094 && fora > .05 ? C.cor : undefined;
      });
      g.por(-.022, .022, -.012, .036, .092, .118, C.chapa);
      if (C.cravos) for (let k = 0; k < 8; k++){
        const ang = k / 8 * Math.PI * 2, y = .058 - Math.cos(ang) * .0 - Math.cos(ang) * .036, p = .026 + Math.cos(ang) * .088, a = Math.sin(ang) * .096;
        g.por(a - .01, a + .01, y - .01, y + .01, p - .01, p + .01, '#C9CDD3');
      }
    }
    return g;
  }
  function queixo(P){
    const g = grade(-.052, .052, -.052, .021, -.01, .136), pelo = pelagem(P);
    bolha(g, [0, -.02, .062], [.046, .024, .074], 3.4, (a, y, p) => y > -.008 ? '#7A2C2E' : pelo(a, y, p, P.mascara ? P.escuro : P.claro));
    g.por(-.017, .017, -.008, .006, .035, .128, '#D9707C');                                        /* a língua */
    for (const s of [-1, 1]) g.por(s > 0 ? .022 : -.038, s > 0 ? .038 : -.022, -.008, .014, .112, .128, '#F1ECDF');
    return g;
  }
  function rabo(P){
    const g = grade(-.052, .052, -.25, .24, -.25, .075), pelo = pelagem(P);
    if (P.rabo === 'enrolado'){
      const pts = [[0, 0, .01], [0, .075, -.07], [0, .15, -.075], [0, .19, -.025], [0, .165, .03]];
      for (let i = 0; i + 1 < pts.length; i++) cordao(g, pts[i], pts[i + 1], .038 - i * .003, .035 - i * .003, (a, y, p) => pelo(a, y, p, i === 3 ? P.claro : P.pelo));
    } else {
      const pts = [[0, 0, .01], [0, -.035, -.09], [0, -.11, -.165], [0, -.2, -.19]];
      for (let i = 0; i + 1 < pts.length; i++) cordao(g, pts[i], pts[i + 1], .04 - i * .001, .046 - i * .012, (a, y, p) => pelo(a, y, p, i === 2 ? (P.capa ? P.escuro : P.claro) : P.capa ? P.escuro : P.pelo));
    }
    return g;
  }
  function coxa(P, traseira){
    const g = grade(-.063, .063, -.19, .063, -.084, .084), pelo = pelagem(P);
    cordao(g, [0, .015, traseira ? -.008 : 0], [0, -.165, 0], traseira ? .06 : .046, .031, (a, y, p) => pelo(a, y, p, P.capa && y > -.02 ? P.escuro : P.pelo));
    return g;
  }
  function canela(P){
    const g = grade(-.052, .052, -.181, .03, -.052, .073), pelo = pelagem(P);
    cordao(g, [0, .012, 0], [0, -.15, .006], .031, .025, (a, y, p) => pelo(a, y, p, y < -.09 ? P.claro : P.pelo));
    bolha(g, [0, -.157, .018], [.038, .025, .05], 3, (a, y, p) => pelo(a, y, p, P.claro));          /* a pata */
    for (const a of [-.014, .014]) g.pintar(a - .004, a + .004, -.18, -.15, .045, .075, tom(P.claro, .6));
    return g;
  }

  const guardados = new Map();
  /* as faces de uma peça. coleira só vale para o pescoço */
  function quads(peca, raca, coleira = 'nenhuma'){
    const chave = peca + ':' + raca + (peca === 'pescoco' ? ':' + coleira : '');
    if (!guardados.has(chave)){
      const P = PELAGENS[raca];
      const g = peca === 'tronco' ? tronco(P) : peca === 'pescoco' ? pescoco(P, coleira) : peca === 'queixo' ? queixo(P) : peca === 'rabo' ? rabo(P) : peca === 'coxa_f' ? coxa(P, false) : peca === 'coxa_t' ? coxa(P, true) : canela(P);
      guardados.set(chave, g.quads(true));
    }
    return guardados.get(chave);
  }

  /* ---------------------------------------------------------------- as poses
     alt = altura do quadril · inclina = tronco (negativo levanta o peito) · cabeca (positivo abaixa) · vira = cabeça para o lado
     boca = queixo aberto · rabo = de lado · raboAlto · pernas = [[coxa, canela] × 4]: frente esq., frente dir., trás esq., trás dir. */
  const parado = () => ({alt:ALTURA, inclina:0, cabeca:0, vira:0, boca:0, rabo:0, raboAlto:0, abre:0, pernas:[[0, 0], [0, 0], [0, 0], [0, 0]]});
  /* jeito = 'em_pe' | 'andando' | 'correndo' | 'sentado' | 'deitado' | 'dormindo' | 'farejando' | 'alerta' | 'comendo' | 'machucado'
     fase = o passo (rad) · t = o tempo · late = 0..1 enquanto late · feliz = 0..1 */
  function pose(jeito, fase, t, late = 0, feliz = 0){
    const P = parado(), s = Math.sin;
    P.rabo = s(t * (feliz ? 15 : 2.2)) * (feliz ? .6 * feliz : .12);
    if (jeito === 'andando'){
      for (const [i, d] of [[0, 0], [1, Math.PI], [2, Math.PI], [3, 0]]){ const f = fase + d; P.pernas[i] = [s(f) * .44, Math.max(0, -Math.cos(f)) * .62]; }
      P.alt += Math.abs(s(fase)) * .009; P.cabeca = s(fase * 2) * .05;
    } else if (jeito === 'correndo'){
      for (const [i, d] of [[0, 0], [1, .45], [2, 2.5], [3, 2.95]]){ const f = fase + d; P.pernas[i] = [s(f) * .86, Math.max(0, -Math.cos(f)) * 1.05]; }
      P.inclina = s(fase + 1.2) * .11; P.alt += Math.max(0, s(fase + .4)) * .045; P.cabeca = .12; P.raboAlto = -.3;
    } else if (jeito === 'sentado'){
      P.alt = .128; P.inclina = -.72; P.cabeca = .62; P.raboAlto = .85; P.abre = .018;
      P.pernas = [[.72, 0], [.72, 0], [-.63, 2.55], [-.63, 2.55]];
    } else if (jeito === 'deitado' || jeito === 'dormindo' || jeito === 'machucado'){
      P.alt = .137; P.abre = .03; P.raboAlto = .5; P.rabo *= jeito === 'deitado' ? 1 : .15;
      P.pernas = [[-1.25, -.32], [-1.25, -.32], [-1.38, 2.8], [-1.38, 2.8]];
      P.cabeca = jeito === 'dormindo' ? .86 : jeito === 'machucado' ? .55 : -.05;
      P.alt += s(t * (jeito === 'machucado' ? 4.4 : 1.8)) * .004;
    } else if (jeito === 'farejando'){
      P.inclina = .17; P.cabeca = .92 + s(t * 9) * .06; P.vira = s(t * 1.7) * .35; P.pernas = [[-.1, .06], [-.14, .08], [0, 0], [0, 0]];
    } else if (jeito === 'alerta'){
      P.alt = .352; P.inclina = .08; P.cabeca = .24; P.boca = .16 + s(t * 31) * .03; P.raboAlto = -.5; P.rabo = s(t * 21) * .05;
      P.pernas = [[-.2, .16], [-.24, .2], [.18, .2], [.2, .22]];
    } else if (jeito === 'comendo'){
      P.inclina = .22; P.cabeca = .98 + s(t * 11) * .09; P.boca = Math.max(0, s(t * 11)) * .34; P.pernas = [[-.16, .1], [-.16, .1], [0, 0], [0, 0]];
    } else { P.boca = feliz ? .24 + s(t * 7) * .06 : 0; P.cabeca = s(t * 1.3) * .03; }
    if (late > 0){ const k = Math.sin(Math.min(1, late) * Math.PI); P.cabeca -= k * .42; P.boca = Math.max(P.boca, k * .62); P.inclina -= k * .05; }
    return P;
  }
  /* aproxima a pose atual da que se quer, sem estalos */
  function misturar(de, para, k){
    if (!de) return para;
    for (const c of ['alt', 'inclina', 'cabeca', 'vira', 'boca', 'rabo', 'raboAlto', 'abre']) de[c] += (para[c] - de[c]) * k;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) de.pernas[i][j] += (para.pernas[i][j] - de.pernas[i][j]) * k;
    return de;
  }
  return {V, PELAGENS, COLEIRAS, ENCAIXE, ALTURA, ATRAS, quads, pose, misturar};
})();
