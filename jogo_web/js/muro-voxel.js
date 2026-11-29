/* PEÇAS DO MURO EM VOXEL: carros de sucata, contêiner, chapas, pneus, concreto, toras, pilar, arame e estacas.
   Cada peça é esculpida numa grade de cubinhos (uma cor por cubinho, então não há faces sobrepostas) e só as faces
   à mostra viram malha, com as vizinhas iguais juntadas. Cada modelo é montado uma vez e repetido nos trechos.
   Medidas da peça: a = ao longo do muro, y = altura, p = para fora (+) ou para dentro (-) do meio do muro.
   Duas resoluções: fina (de perto) e grossa (de longe). Só formas, sem tela. Carregado antes de fortes-planta.js. */
const MuroVoxel = (() => {
  const FINO = .04, GROSSO = .1, MURO = 2.2, LARGO = 2.2;               /* LARGO = o comprimento em que o recheio é modelado */

  function semente(texto){ let h = 2166136261; for (const ch of texto) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); let n = h >>> 0 || 1; return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296; }
  const aleatorio = (i, j, k) => { let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(k | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  /* ruído em manchas de lado t (para a cor não virar chuvisco) */
  const manchinha = (a, y, p, t) => aleatorio(Math.floor(a / t), Math.floor(y / t), Math.floor(p / t));
  const hex = v => '#' + v.map(n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('');
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const tom = (c, f) => hex(rgb(c).map(v => v * f));

  /* ---------------------------------------------------------------- a grade */
  function grade(a0, a1, y0, y1, p0, p1, v){
    const o = [a0, y0, p0], n = [Math.round((a1 - a0) / v), Math.ceil((y1 - y0) / v - 1e-6), Math.round((p1 - p0) / v)];
    const t = [(a1 - a0) / n[0], v, (p1 - p0) / n[2]];                   /* o tamanho do cubinho em cada eixo */
    const dados = new Uint8Array(n[0] * n[1] * n[2]), cores = [null], indice = new Map();
    const cor = c => { let i = indice.get(c); if (i === undefined){ if (cores.length > 255) return 255; i = cores.push(c) - 1; indice.set(c, i); } return i; };
    /* os cubinhos cujo centro cai na faixa; uma faixa mais fina que o cubinho fica com um */
    const faixa = (e, m0, m1) => {
      let i0 = Math.ceil((m0 - o[e]) / t[e] - .5 - 1e-6), i1 = Math.floor((m1 - o[e]) / t[e] - .5 - 1e-6);
      if (i1 < i0) i0 = i1 = Math.floor(((m0 + m1) / 2 - o[e]) / t[e]);
      return [Math.max(0, i0), Math.min(n[e] - 1, i1)];
    };
    /* percorre uma caixa. f(a, y, p, atual) devolve: um texto = pinta; null = tira; undefined = não mexe */
    function cada(A0, A1, Y0, Y1, P0, P1, f, soCheios){
      const [i0, i1] = faixa(0, A0, A1), [j0, j1] = faixa(1, Y0, Y1), [k0, k1] = faixa(2, P0, P1);
      for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++){
        const x = (k * n[1] + j) * n[0] + i, atual = dados[x];
        if (soCheios && !atual) continue;
        const r = f(o[0] + (i + .5) * t[0], o[1] + (j + .5) * t[1], o[2] + (k + .5) * t[2], cores[atual]);
        if (r === null) dados[x] = 0; else if (r !== undefined) dados[x] = cor(r);
      }
    }
    const G = {v, o, n, t,
      por:(A0, A1, Y0, Y1, P0, P1, c) => cada(A0, A1, Y0, Y1, P0, P1, typeof c === 'function' ? c : () => c),
      tirar:(A0, A1, Y0, Y1, P0, P1) => cada(A0, A1, Y0, Y1, P0, P1, () => null),
      pintar:(A0, A1, Y0, Y1, P0, P1, c) => cada(A0, A1, Y0, Y1, P0, P1, typeof c === 'function' ? c : () => c, true),
      /* nos dois lados do muro: f recebe |p| */
      dois(A0, A1, Y0, Y1, q0, q1, c){ G.por(A0, A1, Y0, Y1, q0, q1, c); G.por(A0, A1, Y0, Y1, -q1, -q0, c); },
      doisTirar(A0, A1, Y0, Y1, q0, q1){ G.tirar(A0, A1, Y0, Y1, q0, q1); G.tirar(A0, A1, Y0, Y1, -q1, -q0); },
      doisPintar(A0, A1, Y0, Y1, q0, q1, c){ G.pintar(A0, A1, Y0, Y1, q0, q1, c); G.pintar(A0, A1, Y0, Y1, -q1, -q0, c); },
      /* uma linha de cubinhos de um ponto a outro, com a espessura dada */
      linha(de, ate, esp, c){
        const d = Math.hypot(ate[0] - de[0], ate[1] - de[1], ate[2] - de[2]), q = Math.max(1, Math.ceil(d / (Math.min(...t) * .6))), m = esp / 2;
        for (let i = 0; i <= q; i++){ const x = [0, 1, 2].map(e => de[e] + (ate[e] - de[e]) * i / q); G.por(x[0] - m, x[0] + m, x[1] - m, x[1] + m, x[2] - m, x[2] + m, typeof c === 'function' ? c : c); }
      },
      /* a mancha de ferrugem: bordas irregulares, só no que já existe */
      mancha(a, y, raio, c, c2){
        G.pintar(a - raio * 1.3, a + raio * 1.3, y - raio, y + raio, -.6, 1.2, (x, h) => { const d = Math.hypot((x - a) / 1.3, h - y) / raio, borda = manchinha(x, h, 0, .08) * .55; return d + borda < .85 ? c : d + borda < 1.15 && c2 ? c2 : undefined; });
      },
      quads(comFundo){
        const saida = [], N = n;
        for (let e = 0; e < 3; e++){
          const u = (e + 1) % 3, w = (e + 2) % 3, passo = [1, N[0], N[0] * N[1]], mascara = new Uint8Array(N[u] * N[w]);
          for (const s of [-1, 1]) for (let fatia = 0; fatia < N[e]; fatia++){
            let tem = false;
            for (let b = 0; b < N[w]; b++) for (let a_ = 0; a_ < N[u]; a_++){
              const x = fatia * passo[e] + a_ * passo[u] + b * passo[w], viz = fatia + s;
              let c = dados[x];
              if (c && viz >= 0 && viz < N[e] && dados[x + s * passo[e]]) c = 0;
              if (!comFundo && c && e === 1 && s < 0 && fatia === 0 && o[1] <= .001) c = 0;           /* o fundo, no chão, ninguém vê */
              mascara[b * N[u] + a_] = c; if (c) tem = true;
            }
            if (!tem) continue;
            for (let b = 0; b < N[w]; b++) for (let a_ = 0; a_ < N[u];){
              const c = mascara[b * N[u] + a_]; if (!c){ a_++; continue; }
              let lw = 1; while (a_ + lw < N[u] && mascara[b * N[u] + a_ + lw] === c) lw++;
              let lh = 1; busca: for (; b + lh < N[w]; lh++) for (let k = 0; k < lw; k++) if (mascara[(b + lh) * N[u] + a_ + k] !== c) break busca;
              for (let j = 0; j < lh; j++) mascara.fill(0, (b + j) * N[u] + a_, (b + j) * N[u] + a_ + lw);
              const plano = o[e] + (fatia + (s > 0 ? 1 : 0)) * t[e];
              const canto = (du, dw) => { const q = [0, 0, 0]; q[e] = plano; q[u] = o[u] + (a_ + du) * t[u]; q[w] = o[w] + (b + dw) * t[w]; return q; };
              const normal = [0, 0, 0]; normal[e] = s;
              const q = [canto(0, 0), canto(lw, 0), canto(lw, lh), canto(0, lh)];
              saida.push({v:s > 0 ? q : [q[0], q[3], q[2], q[1]], n:normal, cor:cores[c]});
              a_ += lw;
            }
          }
        }
        return saida;
      },
    };
    return G;
  }

  const PRETO = '#17171A', AMARELO = '#E8B92E', ACO = '#2C2F34', ACO2 = '#454A52', FERRO = '#7D838C', BORRACHA = '#1B1C1F', ARO = '#8E949B';
  const CONCRETO = '#7D796F', FERRUGEM = '#8A4A24', FERRUGEM2 = '#A8622C', FERRUGEM3 = '#5F351D', MADEIRA = '#86603A', MADEIRA2 = '#6A4A2C', MADEIRA3 = '#A07A4C', MIOLO = '#C9A878';

  /* o miolo escuro do recheio: não deixa ver através do muro */
  function miolo(g, meia, base, y1 = MURO - .06){ g.por(-LARGO / 2, LARGO / 2, .22, y1, -meia, meia, (a, y, p) => { const m = manchinha(a, y, p, .13); return m < .5 ? base : m < .8 ? tom(base, 1.25) : tom(base, .75); }); }
  /* a sapata de concreto com o rodapé listrado, dos dois lados */
  function sapata(g){
    const L = LARGO / 2;
    g.por(-L, L, 0, .22, -.46, .46, (a, y, p) => { const m = manchinha(a, y, p, .12); return m < .65 ? CONCRETO : m < .85 ? tom(CONCRETO, 1.1) : tom(CONCRETO, .88); });
    g.doisPintar(-L, L, .05, .17, .42, .46, (a, y, p) => Math.floor((a + y + 4) / .11) % 2 ? (manchinha(a, y, p, .05) < .86 ? AMARELO : CONCRETO) : PRETO);
    for (let i = 0; i < 7; i++){ const a = -L + .15 + aleatorio(i, 3, 9) * (LARGO - .3); g.doisTirar(a, a + .08, .18, .22, .42, .46); }        /* lascas na quina */
  }

  /* ================================================================ os carros de sucata */
  const interp = (pontos, u) => { if (u <= pontos[0][0]) return pontos[0][1]; for (let i = 1; i < pontos.length; i++) if (u <= pontos[i][0]){ const [a, b] = pontos[i - 1], [c, d] = pontos[i]; return b + (d - b) * (u - a) / (c - a); } return pontos[pontos.length - 1][1]; };
  /* o perfil de lado de cada carroceria: o contorno de cima, a linha da cintura e os vidros */
  const CARROCERIAS = {
    seda:{topo:[[-1.04, .43], [-.98, .5], [-.5, .55], [-.2, .88], [.34, .89], [.62, .58], [1, .56], [1.04, .46]], vidros:[[-.44, .02], [.1, .54]], teto:[-.24, .4]},
    hatch:{topo:[[-1.04, .43], [-.97, .51], [-.56, .56], [-.28, .9], [.7, .91], [.94, .6], [1.04, .52]], vidros:[[-.5, -.04], [.04, .42], [.5, .82]], teto:[-.32, .76]},
    picape:{topo:[[-1.04, .45], [-.98, .53], [-.62, .57], [-.4, .92], [.1, .93], [.16, .6], [1.04, .6]], vidros:[[-.55, -.19], [-.12, .06]], teto:[-.44, .12], cacamba:[.18, 1.0]},
    furgao:{topo:[[-1.04, .5], [-.9, .62], [-.72, .93], [1.0, .94], [1.04, .8]], vidros:[[-.76, -.4], [-.32, .04]], teto:[-.76, 1.0], faixas:true},
  };
  /* um carro de lado, com o chão das rodas em y0. giro = -1 vira a frente para o outro lado */
  function carro(g, y0, tipo, cor, r, op = {}){
    const C = CARROCERIAS[tipo], s = op.giro || 1, des = op.desvio || 0, L = .93;       /* L encolhe a altura, para dois caberem no muro */
    const U = a => (a - des) * s, A = u => des + u * s, Y = h => y0 + h * L;
    const faixaA = (u0, u1) => [Math.min(A(u0), A(u1)), Math.max(A(u0), A(u1))];
    const amassa = op.amassado ? u => Math.max(0, .13 - Math.abs(u - op.amassado) * .3) + (manchinha(u, 0, 7, .12) - .5) * .05 : () => 0;
    const topo = u => interp(C.topo, u) - amassa(u), cintura = u => Math.min(topo(u), interp([[-1.04, .43], [-.5, .55], [1.04, .57]], u));
    const largura = (u, h) => { const c = cintura(u); return (h <= c ? .37 : .36 - Math.min(.08, (h - c) * .22)) - (Math.abs(u) > .96 ? .04 : 0) - (h < .2 ? .04 : 0); };
    const tinta = (u, h, p) => { const m = manchinha(u, h, p, .09); return h > topo(u) - .045 ? tom(cor, 1.14) : m < .78 ? cor : m < .9 ? tom(cor, .9) : tom(cor, 1.07); };
    /* a lataria */
    g.por(...faixaA(-1.05, 1.05), Y(.13), Y(.97), -.38, .38, (a, y, p) => { const u = U(a), h = (y - y0) / L; return h >= .13 && h <= topo(u) && Math.abs(p) <= largura(u, h) ? tinta(u, h, p) : undefined; });
    /* a caçamba é oca, com sucata dentro */
    if (C.cacamba){
      const [c0, c1] = C.cacamba; g.tirar(...faixaA(c0 + .05, c1 - .05), Y(.4), Y(.7), -.29, .29);
      g.pintar(...faixaA(c0, c1), Y(.555), Y(.61), -.39, .39, tom(cor, .6));
      for (let i = 0; i < 6; i++){ const u = c0 + .08 + r() * (c1 - c0 - .3), h = .6 + r() * .12; g.por(...faixaA(u, u + .1 + r() * .2), Y(.4), Y(h), -.2 - r() * .12, .2 + r() * .12, [FERRUGEM, ACO2, FERRUGEM3, FERRO][i % 4]); }
    }
    /* os vidros: afundados um cubinho, com o reflexo inclinado. Um deles está estourado */
    const estourado = op.estourado ?? Math.floor(r() * C.vidros.length);
    C.vidros.forEach(([v0, v1], i) => {
      const dentroDoVidro = (u, h) => u >= v0 && u <= v1 && h >= cintura(u) + .045 && h <= topo(u) - .065 && h <= topo(u - .07) - .045 && h <= topo(u + .07) - .045;
      g.por(...faixaA(v0, v1), Y(.5), Y(.9), -.4, .4, (a, y, p, atual) => {
        const u = U(a), h = (y - y0) / L; if (!atual || !dentroDoVidro(u, h)) return undefined;
        const w = largura(u, h), q = Math.abs(p);
        if (i === estourado){
          const borda = !dentroDoVidro(u - .05, h) || !dentroDoVidro(u + .05, h) || !dentroDoVidro(u, h - .04) || !dentroDoVidro(u, h + .04);
          if (q > w - .04) return borda && manchinha(u, h, p, .04) < .45 ? '#8FB0BE' : null;
          if (q > w - .17) return null;
          return Math.hypot(u - (v0 + v1) / 2, (h - cintura(u) - .13) * 1.2) < .085 ? '#3B2F2A' : '#121316';                    /* o encosto do banco lá dentro */
        }
        if (q > w - .035) return null;
        const brilho = ((u * 1.0 + h * 1.3 + 8) % .46);
        return brilho < .055 ? '#6F8D9C' : brilho < .1 ? '#42596A' : h > topo(u) - .12 ? '#1A242C' : '#25343F';
      });
    });
    /* as portas: o vinco, o friso, a maçaneta e o bocal do tanque */
    const lateral = (u0, u1, h0, h1, c) => g.pintar(...faixaA(u0, u1), Y(h0), Y(h1), -.4, .4, (a, y, p) => Math.abs(p) > largura(U(a), (y - y0) / L) - .045 ? c : undefined);
    const vincos = tipo === 'picape' ? [-.6, .13] : tipo === 'furgao' ? [-.68, .08, .62] : [-.48, .06, .58];
    for (const u of vincos) lateral(u - .012, u + .012, .22, cintura(u) - .02, tom(cor, .45));
    lateral(-.46, .56, .215, .235, tom(cor, .5));
    lateral(-.5, .6, .33, .37, ACO2);
    for (const u of [vincos[1] - .2, vincos[1] + .3]) { if (u > .9) continue; g.dois(...faixaA(u, u + .11), Y(.44), Y(.475), .37, .40, FERRO); lateral(u - .02, u + .13, .405, .44, tom(cor, .55)); }
    lateral(.8, .9, .4, .5, tom(cor, .7)); lateral(.835, .875, .43, .47, ACO);
    if (C.faixas) for (const h of [.66, .72, .78]) lateral(.14, .94, h, h + .022, tom(cor, .72));
    /* o retrovisor */
    const re = vincos[0] - (tipo === 'furgao' ? .06 : .02);
    g.dois(...faixaA(re, re + .05), Y(cintura(re) + .01), Y(cintura(re) + .05), .34, .41, ACO);
    g.dois(...faixaA(re - .02, re + .07), Y(cintura(re) + .04), Y(cintura(re) + .13), .39, .45, tom(cor, .8));
    /* para-choques, grade, faróis e lanternas */
    for (const [u0, u1] of [[-1.1, -.99], [.99, 1.1]]){ g.por(...faixaA(u0, u1), Y(.19), Y(.31), -.37, .37, (a, y) => (y - y0) / L > .27 ? FERRO : ACO2); }
    for (let k = 0; k < 4; k++) g.por(...faixaA(-1.07, -1.02), Y(.33 + k * .03), Y(.345 + k * .03), -.17, .17, k % 2 ? ACO : FERRO);
    g.dois(...faixaA(-1.075, -.99), Y(.34), Y(.43), .2, .33, r() < .6 ? '#F1E6AE' : '#26282C');
    g.dois(...faixaA(.99, 1.075), Y(.37), Y(.5), .22, .33, '#A8302A'); g.dois(...faixaA(1.04, 1.075), Y(.33), Y(.37), .22, .33, '#D98A2B');
    lateral(-1.0, -.94, .39, .43, '#D98A2B'); lateral(.95, 1.0, .41, .46, '#A8302A');
    g.por(...faixaA(1.08, 1.12), Y(.21), Y(.28), -.13, .13, '#D8D6CC');                                  /* a placa em branco */
    /* o bagageiro amarrado no teto */
    if (op.bagageiro){
      const [t0, t1] = C.teto;
      for (const u of [t0 + .08, (t0 + t1) / 2, t1 - .08]) g.por(...faixaA(u - .02, u + .02), Y(topo(u)), Y(topo(u) + .05), -.3, .3, ACO);
      g.por(...faixaA(t0 + .06, t0 + .36), Y(topo(t0 + .2)), Y(topo(t0 + .2) + .12), -.22, .2, MADEIRA2);
    }
    /* os amassados: um cubinho para dentro, com o fundo mais escuro */
    for (let i = 0; i < 4; i++){
      const u = -.8 + r() * 1.6, h = .27 + r() * .22, raio = .07 + r() * .07;
      g.pintar(...faixaA(u - raio, u + raio), Y(h - raio * .7), Y(h + raio * .7), -.4, .4, (a, y, p, atual) => {
        const d = Math.hypot(U(a) - u, ((y - y0) / L - h) * 1.4) / raio, w = largura(U(a), (y - y0) / L);
        if (d > 1) return undefined;
        if (Math.abs(p) > w - .04) return null;
        return Math.abs(p) > w - .08 ? tom(cor, d < .55 ? .6 : .8) : undefined;
      });
    }
    /* as caixas de roda: o recorte e o arco escuro */
    for (const c of [-.66, .66]){
      g.pintar(...faixaA(c - .33, c + .33), Y(.13), Y(.55), -.4, .4, (a, y, p) => { const d = Math.hypot(U(a) - c, (y - y0) / L - .19); return d < .325 && d >= .27 && Math.abs(p) > .3 ? tom(cor, .45) : undefined; });
      g.doisTirar(...faixaA(c - .27, c + .27), Y(.0), Y(.47), .2, .42);
      g.dois(...faixaA(c - .27, c + .27), Y(.0), Y(.47), .12, .2, (a, y) => Math.hypot(U(a) - c, (y - y0) / L - .19) < .27 ? '#0D0E10' : undefined);
    }
    /* as rodas: pneu redondo em degraus, com a banda, a calota e os raios. Uma pode faltar, outra estar murcha */
    [-.66, .66].forEach((c, i) => {
      if (op.semRoda === i){
        g.dois(...faixaA(c - .13, c + .13), Y(.06), Y(.32), .2, .29, (a, y) => { const d = Math.hypot(U(a) - c, (y - y0) / L - .19); return d < .13 ? (d < .05 ? ACO : d < .09 ? FERRUGEM3 : FERRUGEM) : undefined; });
        g.dois(...faixaA(c - .15, c + .15), y0 - .02, y0 + .08 * L, .2, .34, MADEIRA2);                                /* o calço */
        return;
      }
      const murcha = op.murcha === i, cy = murcha ? .17 : .19, ry = murcha ? .185 : .22;
      g.dois(...faixaA(c - .24, c + .24), y0 - .03, Y(.45), .22, .405, (a, y) => {
        const du = U(a) - c, dh = (y - y0) / L - cy, d = Math.hypot(du / .22, dh / ry), ang = Math.atan2(dh, du);
        if (d > 1 || (y - y0) < -.03) return undefined;
        if (d > .8) return Math.floor((ang + 3.2) / .32) % 2 ? BORRACHA : '#303238';                 /* a banda de rodagem */
        if (d > .62) return d > .72 ? '#101113' : BORRACHA;
        return undefined;
      });
      g.dois(...faixaA(c - .15, c + .15), Y(cy - .15), Y(cy + .15), .22, .37, (a, y) => {
        const du = U(a) - c, dh = (y - y0) / L - cy, d = Math.hypot(du, dh), ang = Math.atan2(dh, du);
        if (d > .14) return undefined;
        if (d < .045) return FERRO;
        if (d > .105) return op.rodaVelha ? FERRUGEM : ARO;
        return ((ang + 6.2832) % 1.2566) < .6 ? ACO : (op.rodaVelha ? FERRUGEM2 : '#B4BAC1');
      });
      g.dois(...faixaA(c - .025, c + .025), Y(cy - .025), Y(cy + .025), .37, .41, ACO2);
    });
    /* a ferrugem: na soleira, em volta das rodas e em manchas soltas. E o fundo de tinta cinza, onde descascou */
    g.pintar(...faixaA(-1.02, 1.02), Y(.13), Y(.27), -.4, .4, (a, y, p, atual) => atual === cor && manchinha(a, y, 1, .075) < .46 ? (manchinha(a, y, 2, .04) < .5 ? FERRUGEM : FERRUGEM3) : undefined);
    const manchas = op.ferrugem ?? 6;
    for (let i = 0; i < manchas; i++) g.mancha(A(-.95 + r() * 1.9), Y(.22 + r() * .65), .05 + r() * .12, i % 3 ? FERRUGEM : FERRUGEM2, i % 3 ? FERRUGEM3 : FERRUGEM);
    g.mancha(A(-.8 + r() * 1.6), Y(.3 + r() * .2), .07 + r() * .05, '#9C9A92');
    for (let i = 0; i < 3; i++){ const u = -.7 + r() * 1.3, h = .28 + r() * .2; g.linha([A(u), Y(h), .365], [A(u + .15 + r() * .2), Y(h + .04 + r() * .06), .365], .02, tom(cor, 1.35)); }          /* riscos */
  }
  /* um fardo de lataria prensada: camadas de várias cores, tortas */
  function fardo(g, a0, a1, y0, y1, meia, r){
    const cores = ['#6E2F2A', '#2F4E6E', '#8C8F82', '#4B5340', FERRUGEM, ACO2, FERRUGEM3, '#A9A27C'], base = Math.floor(r() * 8), torto = (r() - .5) * .5;
    g.por(a0, a1, y0, y1, -meia, meia, (a, y, p) => {
      const faixa = Math.floor((y + (a - a0) * torto * .3 + manchinha(a, y, p, .1) * .05) / .055);
      const borda = (a < a0 + .045 || a > a1 - .045 || Math.abs(p) > meia - .045) && manchinha(a, y, p, .06) < .3;
      return borda ? undefined : cores[(base + faixa * 3) % 8];
    });
    for (const u of [a0 + (a1 - a0) * .3, a0 + (a1 - a0) * .72]) g.pintar(u - .02, u + .02, y0, y1, -meia, meia, ACO);       /* as cintas */
  }
  const PINTURAS = ['#7E3129', '#2C5377', '#9A9C90', '#B58A2A', '#44583B', '#6B6F78', '#C9C2AC', '#8C4F1F'];
  function carros(g, r, v){
    miolo(g, .09, '#2A211B');
    const [baixo, cima] = [['seda', 'hatch'], ['picape', 'furgao'], ['hatch', 'picape']][v], i = Math.floor(r() * 8);
    /* os fardos e as peças que tapam os vãos entre os carros */
    for (const lado of [-1, 1]){ fardo(g, lado > 0 ? .66 : -1.1, lado > 0 ? 1.1 : -.66, .72, 1.12, .22, r); fardo(g, lado > 0 ? .72 : -1.1, lado > 0 ? 1.1 : -.72, 1.72, 2.12, .2, r); }
    carro(g, .25, baixo, PINTURAS[i], r, {giro:v === 1 ? -1 : 1, semRoda:v === 0 ? 1 : v === 2 ? 0 : -1, ferrugem:7, rodaVelha:true});
    carro(g, 1.21, cima, PINTURAS[(i + 3) % 8], r, {giro:v === 1 ? 1 : -1, desvio:(r() - .5) * .1, amassado:v === 2 ? .15 : -.1, murcha:v === 1 ? 0 : -1, bagageiro:v === 0});
    for (const u of [-.66, .62]) g.por(u - .16, u + .16, 1.12, 1.2, -.3, .3, (a, y, p) => Math.floor((y - 1.12) / .04) % 2 ? MADEIRA2 : MADEIRA);                    /* os calços entre eles */
    g.por(-1.1, 1.1, 2.12, 2.18, -.07, .07, ACO);
  }

  /* ================================================================ o contêiner */
  const LETRAS = {'0':['111', '101', '101', '101', '111'], '1':['010', '110', '010', '010', '111'], '2':['111', '001', '111', '100', '111'], '4':['101', '101', '111', '001', '001'], '5':['111', '100', '111', '001', '111'], '7':['111', '001', '010', '010', '010'], 'W':['10001', '10001', '10101', '10101', '01010'], 'O':['111', '101', '101', '101', '111'], ' ':['00', '00', '00', '00', '00']};
  /* escreve nos dois lados, sem espelhar: por dentro o texto corre ao contrário no eixo a */
  function escrever(g, texto, a0, y0, px, cor){
    const entre = 1.7, largura = [...texto].reduce((s, ch) => s + (LETRAS[ch][0].length + entre) * px, -entre * px);
    for (const lado of [1, -1]){
      let x = 0;
      for (const ch of texto){
        const L = LETRAS[ch];
        L.forEach((linha, l) => { for (let i = 0; i < linha.length; i++) if (linha[i] === '1'){ const u = x + i * px, a = lado > 0 ? a0 + u : a0 + largura - u - px; g.pintar(a, a + px, y0 + (4 - l) * px, y0 + (5 - l) * px, lado > 0 ? .24 : -.5, lado > 0 ? .5 : -.24, cor); } });
        x += (L[0].length + entre) * px;
      }
    }
  }
  const CONTEINERES = ['#8B3A2C', '#2E5877', '#47673F', '#B0661F', '#4A4E59'];
  function conteiner(g, r, v, emblema){
    const cor = CONTEINERES[(v * 2 + Math.floor(r() * 2)) % 5], quadro = tom(cor, .62), L = LARGO / 2;
    miolo(g, .14, tom(cor, .3));
    const corpo = (a, y, p, fundo) => { const m = manchinha(a, y, p, .14); return m < .74 ? fundo : m < .88 ? tom(fundo, .93) : tom(fundo, 1.06); };
    if (v === 1){
      /* a ponta das portas: duas folhas com as quatro barras de trava */
      g.por(-L + .1, L - .1, .36, 2.04, -.32, .32, (a, y, p) => corpo(a, y, p, cor));
      for (const y of [.55, .98, 1.42, 1.86]) g.doisPintar(-L + .12, L - .12, y, y + .045, .28, .33, tom(cor, .78));
      g.doisTirar(-.02, .02, .36, 2.04, .24, .34);
      for (const [a0, a1] of [[-L + .11, -.03], [.03, L - .11]]){
        for (const [x0, x1, y0, y1] of [[a0, a1, .38, .42], [a0, a1, 1.98, 2.02], [a0, a0 + .04, .38, 2.02], [a1 - .04, a1, .38, 2.02]]) g.doisPintar(x0, x1, y0, y1, .28, .33, '#14161A');        /* a borracha */
      }
      for (const a of [-.66, -.22, .22, .66]){
        g.dois(a - .022, a + .022, .28, 2.12, .35, .395, (x, y) => manchinha(x, y, 3, .11) < .22 ? FERRUGEM : FERRO);
        for (const y of [.36, 2.0]){ g.dois(a - .07, a + .07, y, y + .09, .32, .42, ACO); g.dois(a - .025, a + .025, y + .025, y + .065, .42, .44, FERRO); }
        for (const y of [.78, 1.48]) g.dois(a - .055, a + .055, y, y + .06, .32, .41, ACO2);
        const para = a < 0 ? 1 : -1;
        g.dois(Math.min(a, a + para * .27), Math.max(a, a + para * .27), 1.06, 1.1, .4, .44, FERRO);
        g.dois(a + para * .24 - .035, a + para * .24 + .035, 1.0, 1.15, .32, .43, ACO);
      }
      for (const a of [-L + .13, L - .13]) for (const y of [.52, .9, 1.52, 1.9]){ g.dois(a - .06, a + .06, y, y + .13, .31, .385, ACO2); g.dois(a - .02, a + .02, y + .01, y + .12, .385, .41, FERRO); }
      g.doisPintar(.3, .58, 1.56, 1.82, .28, .33, '#D9D5C6'); for (let i = 0; i < 4; i++) g.doisPintar(.33, .55 - (i % 2) * .07, 1.6 + i * .05, 1.625 + i * .05, .28, .33, ACO);
      escrever(g, '4207', -.55, 1.58, .042, '#DAD7CB');
    } else {
      /* o lado ondulado: crista, rampa, vale, rampa */
      const fundo = a => { const t = ((a + 4) % .24) / .24; return t < .34 ? .375 : t < .5 ? .335 : t < .84 ? .295 : .335; };
      g.por(-L + .1, L - .1, .36, 2.06, -.38, .38, (a, y, p) => { const w = fundo(a); return Math.abs(p) <= w ? corpo(a, y, p, w > .36 ? tom(cor, 1.26) : w < .31 ? tom(cor, .72) : tom(cor, ((a + 4) % .24) / .24 < .5 ? .9 : 1.06)) : undefined; });
      g.dois(-.97, .27, 1.56, 1.91, .3, .385, (a, y, p) => manchinha(a, y, p, .14) < .8 ? tom(cor, .86) : tom(cor, .8));
      escrever(g, 'WO 4207', -.93, 1.62, .044, '#E4E1D4');
      for (let i = 0; i < 3; i++) g.doisPintar(.34, .9 - (i % 2) * .16, 1.3 + i * .08, 1.34 + i * .08, .24, .5, '#BDB9AC');           /* a tabela de peso */
      /* o respiro */
      g.dois(.64, .95, 1.74, 1.94, .36, .41, ACO2); for (let i = 0; i < 4; i++) g.dois(.67, .92, 1.76 + i * .045, 1.782 + i * .045, .39, .43, ACO);
    }
    /* o quadro: trilhos, colunas e os cantos de içar, com os furos */
    for (const [y0, y1] of [[.22, .37], [2.05, 2.2]]) g.por(-L, L, y0, y1, -.41, .41, (a, y, p) => corpo(a, y, p, quadro));
    g.doisPintar(-L, L, .29, .31, .36, .42, tom(cor, .4)); g.doisPintar(-L, L, 2.11, 2.13, .36, .42, tom(cor, .4));
    for (const a of [-.45, .25]){ g.doisTirar(a, a + .22, .25, .33, .33, .42); g.dois(a, a + .22, .25, .33, .3, .33, '#0F1012'); }                 /* os bolsos da empilhadeira */
    for (const s of [-1, 1]){
      const [a0, a1] = s < 0 ? [-L, -L + .11] : [L - .11, L];
      g.por(a0, a1, .36, 2.06, -.42, .42, (a, y, p) => corpo(a, y, p, quadro));
      for (const [y0, y1] of [[.22, .4], [2.02, 2.2]]){
        const c0 = s < 0 ? -L : L - .16, c1 = c0 + .16;
        g.por(c0, c1, y0, y1, -.46, .46, ACO2);
        g.doisTirar(c0 + .045, c1 - .045, y0 + .055, y1 - .055, .41, .47); g.dois(c0 + .045, c1 - .045, y0 + .055, y1 - .055, .38, .41, '#0C0D0F');
      }
    }
    for (let a = -L + .2; a < L - .2; a += .2){ g.dois(a, a + .035, .24, .28, .41, .44, FERRO); g.dois(a + .1, a + .135, 2.15, 2.19, .41, .44, FERRO); }
    if (v === 2){
      /* a fresta de vigia com as barras, o remendo soldado e o emblema pintado */
      g.doisTirar(-.82, -.22, 1.36, 1.56, .17, .5); g.dois(-.82, -.22, 1.36, 1.56, .12, .17, '#0A0B0D');
      for (const [x0, x1, y0, y1] of [[-.88, -.16, 1.56, 1.63], [-.88, -.16, 1.29, 1.36], [-.89, -.82, 1.29, 1.63], [-.22, -.15, 1.29, 1.63]]) g.dois(x0, x1, y0, y1, .3, .43, ACO);
      for (const a of [-.64, -.44]) g.dois(a, a + .045, 1.34, 1.58, .37, .41, FERRO);
      g.dois(.08, .86, .52, 1.12, .3, .42, (a, y, p) => manchinha(a, y, p, .09) < .6 ? '#6C7078' : '#585C63');
      for (let a = .12; a < .85; a += .17) for (const y of [.55, 1.04]) g.dois(a, a + .045, y, y + .045, .42, .45, ACO);
      for (let y = .66; y < 1.0; y += .15) for (const a of [.1, .79]) g.dois(a, a + .045, y, y + .045, .42, .45, ACO);
      for (let i = 0; i < 22; i++){ const a = .08 + i * .036; g.dois(a, a + .036, 1.12, 1.145 + (i % 2) * .015, .38, .43, i % 3 ? '#2A2A2E' : '#8A8F96'); }    /* o cordão da solda */
      if (emblema?.px) for (const lado of [1, -1]) emblema.px.forEach((linha, l) => { for (let i = 0; i < 9; i++) if (linha[i] === '1'){ const t = .058, u = i * t, a = lado > 0 ? .2 + u : .2 + 9 * t - u - t; g.pintar(a, a + t, .56 + (8 - l) * t * .98, .56 + (9 - l) * t * .98, lado > 0 ? .36 : -.46, lado > 0 ? .46 : -.36, emblema.simbolo); } });
    }
    /* a ferrugem escorrendo do trilho de cima, subindo do de baixo, e as batidas */
    for (let i = 0; i < 11; i++){
      const a = -L + .14 + r() * (LARGO - .3), comp = .12 + r() * .85, larg = .035 + r() * .05;
      g.doisPintar(a, a + larg, 2.05 - comp, 2.07, .24, .5, (x, y, p, atual) => { const u = (2.07 - y) / comp; return atual === '#E4E1D4' || atual === '#DAD7CB' ? undefined : manchinha(x, y, p, .045) > u * .8 ? (u < .45 ? FERRUGEM : tom(FERRUGEM, 1.15)) : undefined; });
    }
    for (let i = 0; i < 5; i++){ const a = -L + .15 + r() * (LARGO - .4), larg = .14 + r() * .24; g.doisPintar(a, a + larg, .22, .5, .24, .5, (x, y, p) => manchinha(x, y, p, .045) > (y - .22) / .24 + Math.abs((x - a) / larg - .5) * .8 ? (manchinha(x, y, p, .08) < .5 ? FERRUGEM : FERRUGEM3) : undefined); }
    for (let i = 0; i < 3; i++){ const a = -.8 + r() * 1.5, y = .6 + r() * .9; g.doisTirar(a, a + .1 + r() * .12, y, y + .08 + r() * .1, .345, .5); g.mancha(a + .07, y + .05, .07, tom(cor, .72)); }
    for (let i = 0; i < 4; i++){ const a = -.9 + r() * 1.5, y = .5 + r() * 1.3; g.linha([a, y, .372], [a + .16 + r() * .2, y + (r() - .5) * .16, .372], .02, tom(cor, 1.4)); }
  }

  /* ================================================================ as chapas remendadas */
  const METAIS = ['#6C7078', '#8A4A24', '#566069', '#6D5B39', '#475561', '#7B7F76', '#733A22'];
  function chapas(g, r, v){
    miolo(g, .16, '#26282D');
    const L = LARGO / 2;
    let a = -L, i = 0;
    while (a < L - .12){
      const w = Math.min(L - a, .4 + r() * .42), topo = MURO - .04 - r() * .2, cor = METAIS[Math.floor(r() * METAIS.length)], fundo = .34 - (i % 3) * .035, estilo = Math.floor(r() * 3), A0 = a;
      g.dois(A0 + .01, A0 + w - .01, .24, topo + .06, .14, fundo + .04, (x, y, p) => {
        const q = Math.abs(p), onda = estilo === 0 ? Math.floor((x - A0) / .08) % 2 : estilo === 1 ? Math.floor(y / .08) % 2 : 1;
        if (y > topo + (manchinha(x, 0, i, .08) - .5) * .12 || q > fundo + (onda ? .04 : 0)) return undefined;                  /* a borda de cima rasgada */
        const m = manchinha(x, y, p, .13), base = onda ? cor : tom(cor, .82);
        return m < .72 ? base : m < .86 ? tom(base, .9) : tom(base, 1.1);
      });
      /* rebites nas bordas e o escorrido deles */
      for (let y = .34; y < topo - .1; y += .3) for (const x of [A0 + .04, A0 + w - .08]){ g.dois(x, x + .04, y, y + .04, fundo + .02, fundo + .075, '#24262B'); if (r() < .4) g.doisPintar(x, x + .035, y - .16, y, .2, .5, FERRUGEM); }
      for (let k = 0; k < 3; k++) g.mancha(A0 + r() * w, .35 + r() * 1.6, .05 + r() * .13, FERRUGEM, FERRUGEM3);
      a += w; i++;
    }
    /* o cordão de solda numa emenda torta */
    for (let k = 0; k < 40; k++){ const y = .28 + k * .045; g.dois(-.18 + k * .006, -.13 + k * .006, y, y + .045, .3, .41 + (k % 2) * .015, k % 3 ? '#2A2A2E' : '#9AA0A8'); }
    /* as vigas em I, parafusadas */
    for (const y of [.7, 1.68]){
      g.dois(-L, L, y, y + .15, .33, .41, ACO2); g.dois(-L, L, y, y + .035, .41, .46, ACO2); g.dois(-L, L, y + .115, y + .15, .41, .46, ACO2);
      for (let x = -L + .12; x < L - .1; x += .34){ g.dois(x, x + .05, y + .05, y + .1, .41, .445, FERRO); }
      for (let k = 0; k < 4; k++) g.mancha(-L + r() * LARGO, y + .07, .05 + r() * .07, FERRUGEM);
    }
    g.linha([-.98, .3, .43], [-.3, .72, .43], .06, ACO); g.linha([-.98, .3, -.43], [-.3, .72, -.43], .06, ACO);
    g.linha([.98, .86, .43], [.34, 1.68, .43], .06, ACO); g.linha([.98, .86, -.43], [.34, 1.68, -.43], .06, ACO);
    if (v === 0){
      /* a placa de estrada: moldura branca, seta e as faixas do destino */
      g.dois(-.86, -.06, .98, 1.56, .36, .435, '#E3E1D6'); g.dois(-.82, -.1, 1.02, 1.52, .435, .45, '#27664A');
      g.doisPintar(-.74, -.28, 1.34, 1.42, .43, .5, '#E3E1D6'); g.doisPintar(-.74, -.42, 1.15, 1.23, .43, .5, '#E3E1D6');
      for (let k = 0; k < 4; k++) g.doisPintar(-.28 + k * .04, -.24 + k * .04, 1.19 - (3 - k) * .035, 1.19 + (3 - k) * .035 + .02, .43, .5, '#E3E1D6');
      g.doisPintar(-.4, -.28, 1.17, 1.21, .43, .5, '#E3E1D6');
      for (let i2 = 0; i2 < 4; i2++) g.mancha(-.8 + r() * .7, 1.0 + r() * .5, .04 + r() * .05, FERRUGEM, '#1F513A');
      g.dois(.3, .74, 1.0, 1.44, .36, .43, (x, y) => Math.abs(x - .52) + Math.abs(y - 1.22) < .22 ? (Math.abs(x - .52) + Math.abs(y - 1.22) > .17 ? PRETO : AMARELO) : undefined);
      g.doisPintar(.5, .545, 1.17, 1.33, .4, .5, PRETO); g.doisPintar(.5, .545, 1.09, 1.13, .4, .5, PRETO);
    } else {
      /* uma porta de carro soldada e uma grade de radiador */
      const cp = PINTURAS[Math.floor(r() * 8)];
      g.dois(-.9, -.08, .9, 1.62, .36, .43, (x, y) => (y > 1.34 && x < -.9 + (y - 1.34) * 1.2) ? undefined : manchinha(x, y, 0, .1) < .75 ? cp : tom(cp, .86));
      g.doisPintar(-.7, -.18, 1.34, 1.55, .36, .5, (x, y) => ((x + y + 8) % .3) < .05 ? '#5F7B8B' : '#222F39');
      g.dois(-.32, -.19, 1.2, 1.24, .43, .46, FERRO); g.doisPintar(-.86, -.12, 1.08, 1.11, .4, .5, tom(cp, .5));
      for (let k = 0; k < 4; k++) g.mancha(-.85 + r() * .7, .95 + r() * .35, .05 + r() * .06, FERRUGEM, FERRUGEM3);
      g.dois(.3, .94, .98, 1.5, .36, .42, ACO); for (let x = .34; x < .9; x += .08) g.dois(x, x + .035, 1.02, 1.46, .42, .445, FERRO);
      for (const y of [1.1, 1.34]) g.dois(.3, .94, y, y + .035, .445, .465, ACO2);
    }
    /* os espetos de vergalhão por cima */
    for (let x = -L + .12; x < L - .08; x += .22){ const h = .08 + r() * .16; g.por(x, x + .035, MURO - .2, MURO + h - .06, -.03, .03, FERRUGEM3); g.por(x + .004, x + .031, MURO + h - .06, MURO + h, -.02, .02, FERRO); }
  }

  /* ================================================================ os pneus */
  function pneus(g, r, v){
    miolo(g, .17, '#101114', MURO - .12);
    const L = LARGO / 2;
    if (v === 0){
      /* deitados e empilhados, vistos de lado: bojudos, com os sulcos */
      const alto = .274;
      for (let j = 0; j < 7; j++){
        const yc = .22 + j * alto + alto / 2, desloca = j % 2 ? .3 : 0, pintado = j === 5;
        for (let c = -L - .3 + desloca; c < L + .3; c += .6){
          const fundo = .39 + (aleatorio(j, Math.round(c * 10), 3) - .5) * .045, velho = aleatorio(Math.round(c * 10), j, 5);
          g.dois(Math.max(-L, c - .295), Math.min(L, c + .295), yc - .136, yc + .136, .17, .46, (a, y, p) => {
            const u = Math.abs(a - c) / .295, w = Math.abs(y - yc) / .136, q = Math.abs(p);
            if (u ** 4 + w ** 4 > 1) return undefined;
            const face = fundo * (1 - .2 * w ** 4 - .14 * u ** 6);
            const sulco = w < .52 && Math.floor((a - c + 5 + (y > yc ? .025 : 0) + Math.abs(y - yc) * .5) / .085) % 2;
            if (q > face - (sulco ? .042 : 0) || w < .07 && q > face - .042) return undefined;
            if (pintado && manchinha(a, y, p, .075) < .82) return sulco ? tom(AMARELO, .7) : AMARELO;
            if (w > .62 && w < .74) return '#3A3C42';
            if (w > .76 && w < .9 && u < .4 && Math.floor((a + 5) / .04) % 3 === 0) return '#6A6D74';            /* as letras do flanco */
            if (y > yc + .062 && y < yc + .104 && q > face - .05) return '#4A4D54';
            return sulco ? '#101113' : velho < .25 ? '#3A3732' : '#2B2D33';
          });
        }
      }
    } else {
      /* de frente, em colmeia: o pneu, o aro e os furos da roda */
      let fila = 0;
      for (let yc = .5; yc < 2.05; yc += .485, fila++) for (let c = -L + (fila % 2 ? .01 : .28); c < L + .2; c += .55){
        const tipo = aleatorio(Math.round(c * 20), fila, 11), prof = .39 + (aleatorio(fila, Math.round(c * 20), 7) - .5) * .05, pintado = tipo > .86;
        g.dois(Math.max(-L, c - .29), Math.min(L, c + .29), yc - .29, yc + .29, .17, .46, (a, y, p) => {
          const du = a - c, dh = y - yc, d = Math.hypot(du, dh) / .285, q = Math.abs(p), ang = Math.atan2(dh, du);
          if (d > 1) return undefined;
          if (d > .58){
            const bojo = prof - .09 * Math.abs(d - .79) / .21;
            const dente = d > .88 && Math.floor((ang + 3.2) / .24) % 2;
            if (q > bojo - (dente ? .05 : 0)) return undefined;
            if (pintado && d < .9) return manchinha(a, y, p, .07) < .85 ? '#C9C5B6' : BORRACHA;
            if (dh > .06 && d > .86 && !dente) return '#4A4D54';
            return d > .74 && d < .83 ? '#45474E' : dente ? '#101113' : '#2B2D33';
          }
          if (tipo < .3) return q > .2 ? undefined : '#08090A';                                   /* sem aro: o buraco */
          const velho = tipo < .6, face = d > .46 ? prof - .06 : d > .18 ? prof - .13 : prof - .05;
          if (q > face) return undefined;
          if (d > .22 && d < .44 && ((ang + 6.2832) % 1.2566) < .55) return '#14161A';
          return d > .46 ? (velho ? FERRUGEM : '#A6ABB2') : d > .18 ? (velho ? FERRUGEM3 : '#6E747C') : ACO2;
        });
      }
    }
    for (const a of [-.9, .06, .94]){
      g.dois(a - .04, a + .04, .2, MURO + .02, .395, .45, (x, y) => manchinha(x, y, 0, .15) < .35 ? FERRUGEM : ACO2);               /* os canos que seguram a pilha */
      g.dois(a - .055, a + .055, MURO - .02, MURO + .06, .385, .46, ACO);
      for (const y of [.62, 1.55]){ g.dois(a - .06, a + .06, y, y + .06, .43, .47, FERRO); }
    }
    for (const y of [1.08]) g.dois(-L, L, y, y + .035, .44, .47, '#6E7076');                                                        /* o cabo de aço */
  }

  /* ================================================================ o concreto com os sacos de areia */
  function concreto(g, r, v){
    miolo(g, .12, '#3A372F');
    const L = LARGO / 2;
    const massa = (a, y, p, c) => { const m = manchinha(a, y, p, .07); return m < .62 ? c : m < .76 ? tom(c, .93) : m < .9 ? tom(c, 1.07) : m < .955 ? tom(c, .82) : tom(c, 1.18); };
    /* as barreiras de estrada, com o pé largo */
    const meiaEm = y => y < .36 ? .45 : y < .56 ? .45 - (y - .36) / .2 * .17 : .28 - (y - .56) / .5 * .05;
    for (const [a0, a1] of [[-L, -.012], [.012, L]]){
      g.por(a0, a1, .22, 1.06, -.46, .46, (a, y, p) => Math.abs(p) <= meiaEm(y) ? massa(a, y, p, '#9A968B') : undefined);
      for (const a of [a0 + .2, a1 - .34]){ g.doisTirar(a, a + .14, .24, .32, .35, .47); g.dois(a, a + .14, .24, .32, .3, .35, '#27251F'); }         /* os furos de içar */
    }
    g.doisPintar(-L, L, .64, .84, .18, .47, (a, y, p) => manchinha(a, y, p, .05) < .84 ? (Math.floor((a + y * (v ? -1 : 1) + 5) / .15) % 2 ? AMARELO : PRETO) : undefined);
    /* rachaduras, em zigue-zague */
    for (let i = 0; i < 5; i++){
      let a = -L + .15 + r() * (LARGO - .3), y = .3 + r() * .6;
      for (let k = 0; k < 9; k++){ const b = a + (r() - .5) * .1, c = y + .035 + r() * .03; for (const s of [-1, 1]) g.pintar(Math.min(a, b) - .012, Math.max(a, b) + .012, y, c, s > 0 ? .17 : -.47, s > 0 ? .47 : -.17, '#4C493F'); a = b; y = Math.min(1.04, c); }
    }
    /* o pedaço quebrado, com o ferro aparecendo */
    const q = v ? -.7 : .46;
    g.por(q, q + .4, .8, 1.08, -.4, .4, (a, y, p) => y > .84 + (a - q) * .1 + manchinha(a, y, p, .09) * .22 ? null : undefined);
    for (const a of [q + .07, q + .21, q + .33]){ g.linha([a, .82, .1], [a + .03, 1.1 + r() * .05, .16 + r() * .06], .028, FERRUGEM); g.linha([a, .82, -.1], [a - .03, 1.08 + r() * .05, -.16], .028, FERRUGEM); }
    /* os blocos de encaixe, com as juntas e os pinos */
    for (let i = 0; i < 3; i++){
      const a0 = -L + i * LARGO / 3, a1 = a0 + LARGO / 3 - .03, c = ['#8C897F', '#A19C8E', '#7F7C73'][(i + v) % 3], sai = .27 - (i % 2) * .025;
      g.por(a0, a1, 1.08, 1.5, -sai, sai, (a, y, p) => massa(a, y, p, c));
      g.doisPintar(a0, a1, 1.28, 1.3, .18, .4, tom(c, .68));
      for (const a of [a0 + .1, a1 - .22]) g.por(a, a + .12, 1.5, 1.545, -.12, .12, tom(c, .9));
    }
    /* os sacos de areia: abaulados, com a costura e o nó amarrado */
    for (let j = 0; j < 4; j++){
      const yc = 1.545 + j * .17 + .085, desloca = j % 2 ? .235 : 0;
      for (let c = -L - .2 + desloca; c < L + .25; c += .47){
        const cor = ['#B09B71', '#8A7650', '#9D8A62', '#736647'][(j * 2 + Math.round((c + 3) / .47) + (aleatorio(j, Math.round(c * 30), 2) < .3 ? 1 : 0)) % 4], sai = .31 - j * .028 + (aleatorio(Math.round(c * 30), j, 4) - .5) * .045;
        g.por(Math.max(-L, c - .232), Math.min(L, c + .232), yc - .088, yc + .088, -.4, .4, (a, y, p) => {
          const u = Math.abs(a - c) / .232, w = Math.abs(y - yc) / .088;
          if (u ** 3.2 + w ** 3 > 1 || Math.abs(p) > sai * (1 - .34 * w ** 2.4 - .34 * u ** 3.5)) return undefined;
          if (w > .56 && y < yc || u > .86) return tom(cor, .58);
          if (y > yc + .012 && y < yc + .044 && u < .74) return tom(cor, 1.18);
          const m = manchinha(a, y, p, .04); return m < .66 ? cor : m < .84 ? tom(cor, .88) : tom(cor, 1.07);
        });
        const nx = c + .17; if (Math.abs(nx) < L - .06){ g.doisPintar(nx, nx + .035, yc - .09, yc + .09, .1, .45, tom(cor, .6)); g.dois(nx - .005, nx + .05, yc - .01, yc + .04, sai - .06, sai + .015, tom(cor, .72)); }
      }
    }
    for (const a of [-.78, .12, .86]){ g.por(a, a + .04, 2.18, 2.45, -.02, .02, FERRUGEM3); g.por(a - .02, a + .06, 2.4, 2.43, -.04, .04, ACO2); }
  }

  /* ================================================================ as toras */
  function toras(g, r, v){
    miolo(g, .14, '#2E2218', 1.95);
    const L = LARGO / 2, n = v ? 7 : 8, passo = LARGO / n;
    for (const fila of [1, -1]) for (let i = 0; i < n; i++){
      const c = -L + passo * (i + .5) + (fila < 0 ? passo * .12 : 0), raio = passo / 2 - .008, pc = fila * (.215 + (aleatorio(i, fila, 8) - .5) * .05), fundo = .16;
      const alto = MURO - .22 + aleatorio(i, 4, fila) * .2, casca = [MADEIRA, MADEIRA2, '#775232', '#94683E'][Math.floor(aleatorio(fila, i, 6) * 4)], ponta = .34;
      g.por(Math.max(-L, c - raio), Math.min(L, c + raio), .22, alto + ponta, pc - fundo, pc + fundo, (a, y, p) => {
        const afina = y > alto ? 1 - (y - alto) / ponta * .92 : 1;
        const du = (a - c) / (raio * afina), dq = (p - pc) / (fundo * afina);
        if (du * du + dq * dq > 1) return undefined;
        if (y > alto) return y > alto + ponta * .62 ? '#D8BC8C' : manchinha(a, y, p, .045) < .5 ? MIOLO : tom(MIOLO, .84);   /* a ponta lavrada a facão */
        const veio = aleatorio(Math.floor((Math.atan2(dq, du) + 4) * 4.2), i * 7 + fila, Math.floor(y / .42 + aleatorio(i, 1, 1)));
        return veio < .3 ? tom(casca, .74) : veio < .72 ? casca : veio < .9 ? tom(casca, 1.12) : tom(casca, .58);
      });
      /* o nó da madeira e uma rachadura */
      const ny = .45 + aleatorio(i, fila, 12) * 1.4;
      g.pintar(c - .06, c + .06, ny - .06, ny + .06, fila > 0 ? .25 : -.5, fila > 0 ? .5 : -.25, (a, y) => { const d = Math.hypot(a - c, (y - ny) * 1.3); return d < .025 ? '#3A271A' : d < .055 ? '#B08A5A' : undefined; });
      if (aleatorio(i, fila, 13) < .6){ const ry = .3 + aleatorio(i, fila, 14) * 1.1; g.pintar(c + .02, c + .052, ry, ry + .5, fila > 0 ? .25 : -.5, fila > 0 ? .5 : -.25, '#3A271A'); }
    }
    /* as travessas amarradas com corda, e os cravos de ferro */
    for (const y of [.68, 1.58]){
      g.dois(-L, L, y, y + .13, .37, .445, (a, h) => { const m = manchinha(a * .35, h, 0, .035); return m < .6 ? '#4F3825' : m < .85 ? '#5F452E' : '#3C2A1B'; });
      for (let i = 0; i < n; i++){
        const c = -L + passo * (i + .5);
        if (i % 2 === 0){ g.dois(c - .07, c + .07, y - .04, y + .17, .39, .47, (a, h) => Math.floor((a * .8 + h + 5) / .04) % 2 ? '#BFA373' : '#8F7650'); g.dois(c + .01, c + .045, y - .13, y - .04, .4, .44, '#A68C61'); }
        else { g.dois(c - .035, c + .035, y + .035, y + .1, .445, .475, ACO); g.dois(c - .015, c + .015, y + .05, y + .08, .475, .49, FERRO); }
      }
    }
    if (v){ g.linha([-.95, .78, .45], [-.28, 1.6, .45], .07, '#5F452E'); g.dois(.3, .92, .98, 1.4, .38, .46, (a, y) => Math.floor((y - .98) / .105) % 2 ? MADEIRA3 : MADEIRA); for (const a of [.34, .84]) for (let y = 1.02; y < 1.38; y += .105) g.dois(a, a + .035, y, y + .035, .46, .485, ACO); }
  }

  const RECHEIOS = {carros:[carros, 3], conteiner:[conteiner, 3], chapas:[chapas, 2], pneus:[pneus, 2], concreto:[concreto, 2], toras:[toras, 2]};

  /* ================================================================ o pilar, o arame e as estacas */
  function pilar(g, r, comLuz){
    g.por(-.13, .13, 0, .1, -.52, .52, ACO); for (const a of [-.09, .05]) g.dois(a, a + .04, .1, .14, .45, .49, FERRO);
    g.por(-.13, .13, .1, .36, -.5, .5, (a, y, p) => manchinha(a, y, p, .09) < .7 ? CONCRETO : tom(CONCRETO, .9));
    g.por(-.12, .12, .36, MURO + .34, -.47, .47, (a, y, p) => manchinha(a, y, p, .12) < .78 ? ACO : tom(ACO, 1.18));
    /* o perfil em I: o canal fundo no meio, com as chapas de reforço e os rebites */
    g.doisTirar(-.055, .055, .4, MURO, .42, .48);
    for (let y = .46; y < MURO - .02; y += .17) for (const a of [-.1, .065]) g.dois(a, a + .035, y, y + .035, .47, .5, FERRO);
    for (const y of [.72, 1.62]){ g.dois(-.125, .125, y, y + .08, .42, .495, ACO2); for (const a of [-.075, .045]) g.dois(a, a + .03, y + .025, y + .055, .495, .52, FERRO); }
    for (let k = 0; k < 5; k++) g.dois(-.025, .025, .36 + k * .045, .405 + k * .045, .47, .545 - k * .017, ACO2);              /* a mão-francesa do pé */
    g.pintar(-.14, .14, MURO + .06, MURO + .3, -.6, .6, (a, y) => Math.floor((a + y + 5) / .09) % 2 ? AMARELO : PRETO);
    g.mancha(0, .45, .11, FERRUGEM, FERRUGEM3); g.mancha(.04, 1.2 + r() * .5, .08, FERRUGEM);
    g.por(-.13, .13, MURO + .34, MURO + .43, -.5, .5, PRETO); g.por(-.06, .06, MURO + .43, MURO + .47, -.2, .2, ACO2);
    if (comLuz){
      g.por(-.03, .03, MURO + .47, MURO + .86, -.03, .03, ACO2);
      g.por(-.09, .09, MURO + .86, MURO + 1.08, -.11, .11, (a, y) => y > MURO + .94 && y < MURO + 1.02 ? '#FFF1BE' : '#F5C766');
      for (const a of [-.12, .08]) for (const p of [-.14, .1]) g.por(a, a + .04, MURO + .84, MURO + 1.1, p, p + .04, ACO);
      g.por(-.12, .12, MURO + .95, MURO + .98, -.14, .14, (a, y, p) => Math.abs(a) > .08 || Math.abs(p) > .1 ? ACO : undefined);
      g.por(-.14, .14, MURO + .82, MURO + .86, -.16, .16, ACO); g.por(-.14, .14, MURO + 1.1, MURO + 1.15, -.17, .17, PRETO); g.por(-.08, .08, MURO + 1.15, MURO + 1.2, -.1, .1, ACO2);
    } else {
      /* o braço que segura o arame, aberto para fora */
      g.linha([0, MURO + .45, .05], [0, MURO + .8, .38], .055, ACO2); g.linha([0, MURO + .45, -.05], [0, MURO + .62, -.1], .05, ACO2);
      for (const [y, p] of [[.55, .15], [.66, .25], [.76, .34]]) g.por(-.04, .04, MURO + y - .025, MURO + y + .025, p - .03, p + .03, '#D5D2C4');       /* os isoladores */
    }
  }
  /* o rolo de arame em espiral e os três fios esticados, com as farpas */
  function arame(g){
    const L = LARGO / 2;
    for (let t = -L + .03, i = 0; t < L - .03; t += .0035, i++){
      const ang = (t + L) / .21 * Math.PI * 2, a = t + Math.sin(ang * .5) * .012, y = MURO + .18 + Math.sin(ang) * .15, p = -.07 + Math.cos(ang) * .15;
      g.por(a - .008, a + .008, y - .008, y + .008, p - .008, p + .008, '#8A9199');
      if (i % 17 === 0){ g.por(a - .03, a + .03, y - .008, y + .008, p - .008, p + .008, '#B7BDC4'); g.por(a - .008, a + .008, y - .03, y + .03, p - .008, p + .008, '#B7BDC4'); }
    }
    for (const [y, p] of [[.55, .17], [.66, .27], [.76, .36]]){
      g.por(-L, L, MURO + y, MURO + y + .016, p, p + .016, '#9AA0A8');
      for (let a = -L + .09; a < L - .06; a += .19){ g.linha([a - .025, MURO + y - .025, p + .008], [a + .025, MURO + y + .04, p + .008], .016, '#C3C8CE'); g.linha([a + .025, MURO + y - .025, p + .008], [a - .025, MURO + y + .04, p + .008], .016, '#C3C8CE'); }
    }
  }
  /* do lado de fora: o monte de terra com pedras e capim, e as estacas apontadas para quem chega */
  const COMPRIDO = 2.46;                                       /* o comprimento em que o pé é modelado */
  function pe(g, r, v){
    const L = COMPRIDO / 2;
    g.por(-L, L, 0, .2, .46, .86, (a, y, p) => {
      const alto = .15 * (1 - (p - .46) / .42) + manchinha(a, 0, p, .11) * .075;
      if (y > alto) return undefined;
      const m = manchinha(a, y, p, .055); return m < .6 ? '#8A7354' : m < .84 ? '#76603F' : m < .93 ? '#9B8663' : '#8E8E86';
    });
    for (let i = 0; i < 12; i++){ const a = -L + .05 + r() * (COMPRIDO - .15), p = .55 + r() * .34, c = i % 3 ? '#5F7F38' : '#78964A'; for (let k = 0; k < 3; k++) g.por(a + k * .035, a + k * .035 + .025, 0, .07 + r() * .09, p, p + .025, c); }
    for (let i = 0; i < 6; i++){ const a = -L + .1 + r() * (COMPRIDO - .3), p = .62 + r() * .22, s = .05 + r() * .07; g.por(a, a + s * 1.3, 0, s, p, p + s, i % 2 ? '#7C7C74' : '#92928A'); }
    for (let a = -L + .17, i = 0; a < L - .12; a += .34 + r() * .12, i++){
      const alto = .47 + r() * .13, vai = .98 + r() * .1, torto = (r() - .5) * .12, c = i % 2 ? MADEIRA2 : MADEIRA;
      const em = u => [a + torto * u, .05 + (alto - .05) * u, .55 + (vai - .55) * u];
      g.linha(em(0), em(.7), .085, (x, y, p) => manchinha(x, y, p, .05) < .7 ? c : tom(c, .8));
      g.linha(em(.7), em(.88), .062, MIOLO); g.linha(em(.88), em(1), .034, '#E0C596');
    }
    if (v){ const a = -.7 + r() * 1.2; g.por(a, a + .46, 0, .2, .5, .96, (x, y, p) => { const d = Math.hypot(x - a - .23, p - .73); return d < .23 && d > .11 ? (y > .15 && Math.floor(d / .035) % 2 ? '#303238' : BORRACHA) : undefined; }); }
  }

  /* ================================================================ o bastião dos cantos */
  function bastiao(g, r){
    /* porFace: u = ao longo da face, w = o quanto sai do meio. f = qual das quatro faces */
    const caixaDaFace = (f, u0, u1, w0, w1) => f === 0 ? [u0, u1, w0, w1] : f === 1 ? [-u1, -u0, -w1, -w0] : f === 2 ? [w0, w1, -u1, -u0] : [-w1, -w0, u0, u1];
    const naFace = (op, f, u0, u1, y0, y1, w0, w1, c) => { const [a0, a1, p0, p1] = caixaDaFace(f, u0, u1, w0, w1); g[op](a0, a1, y0, y1, p0, p1, c); };
    const porFace = (...q) => naFace('por', ...q), pintarFace = (...q) => naFace('pintar', ...q), tirarFace = (...q) => naFace('tirar', ...q);
    const chapa = (c, t = .13) => (a, y, p) => { const m = manchinha(a, y, p, t); return m < .74 ? c : m < .88 ? tom(c, .86) : tom(c, 1.16); };
    /* a base de concreto, chanfrada, com a faixa de aviso */
    g.por(-.68, .68, 0, .28, -.68, .68, chapa(CONCRETO)); g.por(-.64, .64, .28, .36, -.64, .64, chapa(tom(CONCRETO, 1.1)));
    for (let f = 0; f < 4; f++){
      pintarFace(f, -.68, .68, .08, .21, .62, .69, (a, y, p) => Math.floor((a + p + y + 8) / .13) % 2 ? AMARELO : PRETO);
      for (let i = 0; i < 3; i++){ const u = -.55 + r() * 1.0; tirarFace(f, u, u + .1, .23, .29, .62, .7); }
    }
    /* o corpo: chapa grossa com o miolo ondulado */
    g.por(-.55, .55, .36, 2.98, -.55, .55, chapa('#33363D'));
    for (let f = 0; f < 4; f++){
      for (let u = -.45; u < .42; u += .14) pintarFace(f, u, u + .06, .4, 2.94, .5, .57, chapa('#2A2D33', .2));
      /* remendos soldados, com os parafusos nos cantos */
      for (let i = 0; i < 2; i++){
        const w = .26 + r() * .24, h = .26 + r() * .3, u = -.45 + r() * (.9 - w), y = i ? 1.84 + r() * (.66 - h) : .46 + r() * (.4), c = METAIS[Math.floor(r() * METAIS.length)];
        porFace(f, u, u + w, y, y + h, .53, .585, chapa(c, .09));
        for (const x of [u + .03, u + w - .07]) for (const z of [y + .03, y + h - .07]) porFace(f, x, x + .04, z, z + .04, .585, .62, FERRO);
      }
      /* as cintas rebitadas e a ferrugem que escorre delas */
      for (const y of [.94, 1.74, 2.6]){
        porFace(f, -.6, .6, y, y + .11, .54, .605, ACO);
        for (let u = -.52; u < .5; u += .2) porFace(f, u, u + .045, y + .035, y + .08, .605, .64, FERRO);
        for (let i = 0; i < 3; i++){ const u = -.46 + r() * .88, comp = .14 + r() * .34; pintarFace(f, u, u + .05, y - comp, y, .5, .61, (a, h, p) => manchinha(a, h, p, .045) > (y - h) / comp * .8 ? FERRUGEM : undefined); }
      }
      /* as seteiras, com a moldura grossa */
      for (const y of [1.24, 2.06]){
        porFace(f, -.17, .17, y - .06, y + .4, .54, .6, ACO2); tirarFace(f, -.07, .07, y, y + .34, .4, .62); porFace(f, -.07, .07, y, y + .34, .38, .42, '#08090A');
        porFace(f, -.2, .2, y + .4, y + .45, .54, .66, PRETO);
        for (const u of [-.15, .11]) for (const z of [y - .03, y + .33]) porFace(f, u, u + .04, z, z + .04, .6, .63, FERRO);
      }
    }
    /* as cantoneiras de ferro nas quatro quinas */
    for (const sa of [-1, 1]) for (const sp of [-1, 1]){
      g.por(sa > 0 ? .48 : -.62, sa > 0 ? .62 : -.48, .36, 2.98, sp > 0 ? .48 : -.62, sp > 0 ? .62 : -.48, chapa('#1F2126', .2));
      for (let y = .5; y < 2.9; y += .24){ g.por(sa > 0 ? .62 : -.65, sa > 0 ? .65 : -.62, y, y + .05, sp > 0 ? .52 : -.57, sp > 0 ? .57 : -.52, FERRO); g.por(sa > 0 ? .52 : -.57, sa > 0 ? .57 : -.52, y, y + .05, sp > 0 ? .62 : -.65, sp > 0 ? .65 : -.62, FERRO); }
    }
    /* a escada de ferro numa face */
    for (const u of [.24, .42]) porFace(0, u, u + .045, .36, 2.98, .64, .69, FERRO);
    for (let y = .56; y < 2.95; y += .23) porFace(0, .24, .465, y, y + .045, .64, .69, FERRO);
    /* o piso da guarita, com as mãos-francesas embaixo */
    g.por(-.78, .78, 2.98, 3.1, -.78, .78, chapa(ACO));
    for (let f = 0; f < 4; f++){
      pintarFace(f, -.78, .78, 3.0, 3.08, .72, .79, (a, y, p) => Math.floor((a + p + y + 8) / .12) % 2 ? AMARELO : PRETO);
      for (const u of [-.46, .38]) for (let k = 0; k < 4; k++) porFace(f, u, u + .08, 2.72 + k * .065, 2.8 + k * .065, .55, .6 + k * .05, MADEIRA2);
    }
    /* o parapeito: duas fileiras de sacos de areia abaulados */
    for (let f = 0; f < 4; f++) for (let j = 0; j < 2; j++){
      const yc = 3.1 + j * .15 + .078;
      for (let c = -.7 + (j ? .19 : 0); c < .66; c += .38){
        const cor = ['#B09B71', '#8A7650', '#9D8A62', '#736647'][(f + j * 2 + Math.round((c + 1) / .38)) % 4], [a0, a1, p0, p1] = caixaDaFace(f, c - .19, c + .19, .54, .78);
        g.por(a0, a1, yc - .078, yc + .078, p0, p1, (a, y, p) => {
          const u = ((f === 0 ? a : f === 1 ? -a : f === 2 ? -p : p) - c) / .19, w = (y - yc) / .078, q = ((f === 0 ? p : f === 1 ? -p : f === 2 ? a : -a) - .66) / .12;
          if (Math.abs(u) ** 3.2 + Math.abs(w) ** 3 > 1 || Math.abs(w) ** 3 + Math.abs(q) ** 3 > 1) return undefined;
          if (w < -.55 || Math.abs(u) > .86) return tom(cor, .6);
          return w > .1 && w < .5 && Math.abs(u) < .72 ? tom(cor, 1.18) : manchinha(a, y, p, .05) < .7 ? cor : tom(cor, .9);
        });
      }
    }
    /* os esteios, o guarda-corpo e o xis de reforço */
    for (const sa of [-1, 1]) for (const sp of [-1, 1]) g.por(sa > 0 ? .56 : -.66, sa > 0 ? .66 : -.56, 3.1, 4.12, sp > 0 ? .56 : -.66, sp > 0 ? .66 : -.56, chapa(MADEIRA, .1));
    for (let f = 0; f < 4; f++){
      porFace(f, -.62, .62, 3.66, 3.74, .6, .66, MADEIRA2);
      const [a0, a1, p0, p1] = caixaDaFace(f, -.56, .56, .6, .62);
      g.linha([f < 2 ? a0 : (a0 + a1) / 2, 3.74, f < 2 ? (p0 + p1) / 2 : p0], [f < 2 ? a1 : (a0 + a1) / 2, 4.1, f < 2 ? (p0 + p1) / 2 : p1], .05, MADEIRA2);
    }
    /* o telhado de zinco em degraus, com as ondas e a beirada amarela */
    for (let k = 0; k < 4; k++){
      const m = .9 - k * .17, y = 4.12 + k * .085;
      g.por(-m, m, y, y + .09, -m, m, (a, h, p) => { const onda = Math.floor((a + 8) / .12) % 2, mm = manchinha(a, h, p, .11); return mm < .1 ? FERRUGEM : mm < .17 ? FERRUGEM3 : onda ? '#7C858C' : '#626A71'; });
      for (let a = -m + .03; a < m - .08; a += .24) g.por(a, a + .09, y + .09, y + .12, -m + .02, m - .02, (x, h, p) => manchinha(x, h, p, .1) < .12 ? FERRUGEM : '#8B949B');
    }
    for (let f = 0; f < 4; f++) pintarFace(f, -.9, .9, 4.13, 4.19, .84, .91, AMARELO);
    /* o holofote pendurado num canto */
    g.por(.58, .8, 3.86, 4.06, .58, .8, ACO); g.por(.62, .76, 3.9, 4.02, .8, .86, '#FFE9A8'); g.por(.8, .86, 3.9, 4.02, .62, .76, '#FFE9A8');
    /* o mastro com a bandeira ondulando */
    g.por(-.03, .03, 4.4, 5.14, -.03, .03, FERRO); g.por(-.05, .05, 5.1, 5.15, -.05, .05, AMARELO);
    for (let a = .03; a < .62; a += .046){
      const p = Math.sin(a * 11) * .045, cai = a * .06;
      g.por(a, a + .046, 4.72 - cai, 5.06 - cai, p - .02, p + .02, (x, y) => (y > 4.84 - cai && y < 4.94 - cai) ? PRETO : AMARELO);
    }
  }

  /* ================================================================ a entrada: as guaritas, o pórtico e o portão */
  const aco = (c, t = .13) => (a, y, p) => { const m = manchinha(a, y, p, t); return m < .74 ? c : m < .88 ? tom(c, .86) : tom(c, 1.16); };
  /* o emblema nas duas faces, sem espelhar. w = a que distância do meio fica a face */
  function pintarEmblema(g, e, a0, y0, t, w0, w1){
    if (!e?.px) return;
    for (const lado of [1, -1]) e.px.forEach((linha, l) => { for (let i = 0; i < 9; i++) if (linha[i] === '1'){ const u = i * t, a = lado > 0 ? a0 + u : -a0 - u - t; g.por(a, a + t, y0 + (8 - l) * t, y0 + (9 - l) * t, lado > 0 ? w0 : -w1, lado > 0 ? w1 : -w0, e.simbolo); } });
  }
  function guarita(g, r){
    g.por(-.5, .5, 0, .28, -.6, .6, aco(CONCRETO)); g.por(-.47, .47, .28, .36, -.57, .57, aco(tom(CONCRETO, 1.1)));
    g.doisPintar(-.5, .5, .08, .21, .54, .61, (a, y) => Math.floor((a + y + 8) / .13) % 2 ? AMARELO : PRETO);
    g.por(-.42, .42, .36, 3.06, -.5, .5, aco('#33363D'));
    for (let u = -.34; u < .32; u += .14) g.doisPintar(u, u + .06, .4, 3.02, .44, .52, aco('#292C32', .2));
    /* as setas de aviso na face, em degraus */
    for (let k = 0; k < 3; k++){ const y = .5 + k * .24; g.dois(-.28, .28, y, y + .2, .48, .545, (a, h) => { const d = h - y - (.28 - Math.abs(a)) * .5; return d >= 0 && d < .07 ? AMARELO : undefined; }); }
    for (const y of [1.24, 2.18]){
      g.dois(-.16, .16, y - .06, y + .42, .49, .56, ACO2); g.doisTirar(-.07, .07, y, y + .36, .38, .58); g.dois(-.07, .07, y, y + .36, .34, .38, '#08090A');
      g.dois(-.19, .19, y + .42, y + .47, .49, .62, PRETO);
    }
    for (const y of [.92, 1.8, 2.72]){ g.por(-.455, .455, y, y + .11, -.555, .555, ACO); for (let u = -.38; u < .36; u += .17) g.dois(u, u + .045, y + .035, y + .08, .555, .59, FERRO); }
    for (const sa of [-1, 1]) for (const sp of [-1, 1]){
      g.por(sa > 0 ? .36 : -.47, sa > 0 ? .47 : -.36, .36, 3.06, sp > 0 ? .44 : -.56, sp > 0 ? .56 : -.44, aco('#1F2126', .2));
      for (let y = .5; y < 2.98; y += .23) g.por(sa > 0 ? .38 : -.43, sa > 0 ? .43 : -.38, y, y + .045, sp > 0 ? .56 : -.59, sp > 0 ? .59 : -.56, FERRO);
    }
    for (let i = 0; i < 7; i++){ const a = -.36 + r() * .66, y = .9 + r() * 1.7, comp = .14 + r() * .3; g.doisPintar(a, a + .05, y - comp, y, .4, .6, (x, h, p) => manchinha(x, h, p, .045) > (y - h) / comp * .8 ? FERRUGEM : undefined); }
    /* o refletor virado para quem chega */
    g.por(-.15, .15, 2.84, 3.04, .5, .72, ACO); g.por(-.11, .11, 2.87, 3.01, .72, .76, '#FFE9A8'); g.por(-.17, .17, 3.04, 3.07, .6, .79, PRETO);
    /* o piso da guarita e as mãos-francesas */
    g.por(-.6, .6, 3.06, 3.18, -.78, .78, aco(ACO));
    g.doisPintar(-.6, .6, 3.08, 3.16, .72, .79, (a, y) => Math.floor((a + y + 8) / .12) % 2 ? AMARELO : PRETO);
    for (const u of [-.34, .26]) for (let k = 0; k < 4; k++) g.dois(u, u + .08, 2.8 + k * .065, 2.88 + k * .065, .5, .55 + k * .055, MADEIRA2);
    /* as paredes: chapa enferrujada ondulada, o vão de olhar com as barras e a viga de cima */
    const parede = (a, y, p) => { const onda = Math.floor((a + p + 8) / .09) % 2, m = manchinha(a, y, p, .08); return m < .2 ? FERRUGEM3 : m < .34 ? '#6C7078' : onda ? FERRUGEM : tom(FERRUGEM, .8); };
    g.por(-.56, .56, 3.18, 3.94, -.72, .72, parede); g.tirar(-.49, .49, 3.18, 3.94, -.65, .65);
    g.tirar(-.45, .45, 3.52, 3.78, -.74, .74); g.tirar(-.58, .58, 3.52, 3.78, -.61, .61);
    for (let u = -.34; u < .36; u += .22) g.dois(u, u + .045, 3.5, 3.8, .66, .71, ACO2);
    for (let u = -.45; u < .46; u += .22) for (const sa of [-1, 1]) g.por(sa > 0 ? .5 : -.55, sa > 0 ? .55 : -.5, 3.5, 3.8, u, u + .045, ACO2);
    for (const y of [3.47, 3.78]) g.doisPintar(-.57, .57, y, y + .05, .6, .74, ACO);
    for (let u = -.5; u < .48; u += .16) g.dois(u, u + .04, 3.24, 3.28, .72, .755, FERRO);
    g.dois(-.36, .02, 3.22, 3.44, .72, .755, aco('#5C636B', .07)); for (const u of [-.33, -.03]) for (const y of [3.25, 3.38]) g.dois(u, u + .035, y, y + .035, .755, .79, ACO);
    /* o telhado em degraus e a antena */
    for (let k = 0; k < 4; k++){
      const ma = .68 - k * .13, mp = .84 - k * .17, y = 3.94 + k * .08;
      g.por(-ma, ma, y, y + .085, -mp, mp, (a, h, p) => { const m = manchinha(a, h, p, .11); return m < .1 ? FERRUGEM : Math.floor((a + 8) / .12) % 2 ? '#7C858C' : '#626A71'; });
      for (let a = -ma + .03; a < ma - .07; a += .24) g.por(a, a + .08, y + .085, y + .115, -mp + .02, mp - .02, '#8B949B');
    }
    g.doisPintar(-.7, .7, 3.95, 4.01, .78, .85, AMARELO);
    g.por(.2, .245, 4.24, 4.86, -.02, .025, FERRO); for (const y of [4.46, 4.62, 4.76]) g.por(.1, .35, y, y + .03, -.015, .02, FERRO);
  }
  /* a travessa em treliça sobre a passagem, com a placa do emblema */
  const MEIO_VAO = 1.7;
  function portico(g, r){
    for (const y of [3.0, 3.28]){ g.por(-MEIO_VAO, MEIO_VAO, y, y + .07, -.18, .18, aco(ACO)); for (let u = -1.62; u < 1.6; u += .27) g.dois(u, u + .045, y + .014, y + .056, .18, .21, FERRO); }
    for (let u = -MEIO_VAO, i = 0; u < MEIO_VAO - .3; u += .34, i++) for (const p of [-.145, .145]){
      g.linha([u, i % 2 ? 3.29 : 3.07, p], [u + .34, i % 2 ? 3.07 : 3.29, p], .055, '#3B3F46');
      g.linha([u, 3.05, p], [u, 3.33, p], .045, ACO);
    }
    g.dois(-MEIO_VAO, MEIO_VAO, 3.0, 3.07, .15, .185, (a) => Math.floor((a + 8) / .17) % 2 ? AMARELO : PRETO);
    /* a placa: chapa preta, moldura amarela, cantoneiras e os holofotinhos */
    g.por(-.84, .84, 3.35, 4.4, -.08, .08, aco(PRETO, .15));
    for (const [x0, x1, y0, y1] of [[-.9, .9, 4.36, 4.46], [-.9, .9, 3.35, 3.42], [-.9, -.83, 3.35, 4.46], [.83, .9, 3.35, 4.46]]) g.por(x0, x1, y0, y1, -.11, .11, AMARELO);
    pintarEmblema(g, emblema, -.43, 3.46, .095, .08, .12);
    for (const a of [-.77, .72]) for (const y of [3.46, 4.27]) g.dois(a, a + .05, y, y + .05, .11, .145, FERRO);
    for (let i = 0; i < 9; i++){ const a = -.76 + r() * 1.46, y = 3.45 + r() * .84, t = .03 + r() * .06; g.doisPintar(a, a + t, y, y + t * .8, .04, .09, i % 2 ? FERRUGEM : '#2C2A28'); }        /* a placa também enferruja */
    for (const a of [-.55, .45]){ g.dois(a, a + .1, 4.46, 4.52, .02, .09, ACO2); g.dois(a - .02, a + .12, 4.5, 4.58, .09, .2, ACO); g.dois(a + .01, a + .09, 4.51, 4.57, .2, .22, '#FFE9A8'); }
    /* os espetos em cima, as lamparinas e as correntes com gancho */
    for (let u = -1.6; u < 1.58; u += .19){ if (Math.abs(u) < .94) continue; g.por(u, u + .035, 3.35, 3.52 + r() * .1, -.02, .015, FERRUGEM3); g.por(u + .004, u + .031, 3.52, 3.66, -.015, .01, FERRO); }
    for (const a of [-1.14, 1.08]){ g.por(a + .02, a + .045, 2.86, 3.0, -.012, .012, ACO2); g.por(a - .04, a + .1, 2.7, 2.86, -.07, .07, '#F5C766'); for (const x of [a - .05, a + .09]) g.dois(x, x + .02, 2.69, 2.87, .05, .08, ACO); g.por(a - .06, a + .12, 2.86, 2.9, -.09, .09, ACO); g.por(a - .05, a + .11, 2.66, 2.7, -.08, .08, ACO); }
    for (const u of [-1.5, -1.36, 1.34, 1.47]){
      const n = 4 + Math.floor(r() * 5);
      for (let k = 0; k < n; k++){ const y = 3.0 - (k + 1) * .075; if (k % 2) g.por(u, u + .026, y, y + .09, .15, .22, ARO); else g.por(u - .022, u + .048, y, y + .09, .17, .2, '#767C83'); }
      const y = 3.0 - (n + 1) * .075; g.por(u, u + .026, y - .04, y + .05, .17, .2, ACO2); g.por(u + .02, u + .09, y - .04, y - .01, .17, .2, ACO2);
    }
  }
  /* o portão de correr da masmorra */
  function portao(g, r){
    const L = 1.69;
    g.por(-L, L, .08, 2.08, -.07, .07, aco('#33373E', .12));
    for (let u = -L + .04; u < L - .1; u += .21){ g.doisPintar(u, u + .02, .1, 2.06, .03, .08, '#17181C'); g.dois(u + .05, u + .15, .16, 2.0, .07, .095, aco(manchinha(u, 0, 0, .21) < .3 ? '#4A4038' : '#41464E', .1)); }
    for (const [x0, x1, y0, y1] of [[-L, L, .06, .2], [-L, L, 1.98, 2.1], [-L, -L + .12, .06, 2.1], [L - .12, L, .06, 2.1], [-.07, .07, .06, 2.1]]) g.por(x0, x1, y0, y1, -.13, .13, aco(ACO));
    for (const y of [.52, 1.46]){ g.por(-L, L, y, y + .17, -.15, .15, aco(AMARELO, .09)); for (let u = -L + .08; u < L - .06; u += .24){ g.dois(u, u + .06, y + .055, y + .115, .15, .185, '#9AA0A8'); } g.doisPintar(-L, L, y, y + .03, .1, .16, '#9A7A22'); }
    for (const s of [-1, 1]){ g.linha([s * .1, .74, .12], [s * 1.58, 1.42, .12], .085, ACO2); g.linha([s * .1, .74, -.12], [s * 1.58, 1.42, -.12], .085, ACO2); }
    pintarEmblema(g, emblema, .52, .82, .06, .1, .13);
    g.doisPintar(-L, L, .06, .2, .1, .14, (a, y) => Math.floor((a + y + 8) / .13) % 2 ? AMARELO : PRETO);
    /* a corrente atravessada e o cadeado */
    for (let k = 0; k < 34; k++){ const a = -.62 + k * .037, y = 1.18 - Math.sin(k / 33 * Math.PI) * .16; if (k % 2) g.dois(a, a + .045, y, y + .03, .15, .19, '#9AA0A8'); else g.dois(a, a + .03, y - .018, y + .048, .16, .18, '#7C828A'); }
    g.dois(-.13, .13, .76, 1.04, .13, .22, aco('#C9A24B', .07)); g.doisPintar(-.13, .13, .76, .81, .1, .25, '#97772F');
    for (const a of [-.1, .05]) g.dois(a, a + .05, 1.04, 1.2, .16, .2, FERRO); g.dois(-.1, .1, 1.17, 1.21, .16, .2, FERRO);
    g.doisPintar(-.03, .03, .85, .94, .2, .23, PRETO);
    /* os espetos, as roldanas do trilho, a ferrugem e as marcas de pancada */
    for (let u = -L + .08; u < L - .06; u += .17){ g.por(u, u + .05, 2.1, 2.2, -.04, .04, ACO2); g.por(u + .012, u + .038, 2.2, 2.3, -.015, .015, FERRO); }
    for (const a of [-1.45, -.3, .24, 1.39]){ g.por(a - .09, a + .09, 0, .12, -.1, .1, (x, y) => { const d = Math.hypot(x - a, y - .06); return d < .035 ? FERRO : d < .085 ? BORRACHA : undefined; }); }
    for (let i = 0; i < 12; i++) g.mancha(-L + .2 + r() * 3.0, .22 + r() * 1.7, .04 + r() * .09, FERRUGEM, FERRUGEM3);
    for (let i = 0; i < 14; i++){ const a = -L + .2 + r() * 2.9, y = .3 + r() * 1.5; g.doisTirar(a, a + .05, y, y + .05, .085, .1); g.doisPintar(a, a + .05, y, y + .05, .05, .085, '#101114'); }
  }

  /* ---------------------------------------------------------------- montar */
  let emblema = null;
  const guardados = new Map();
  /* as faces de um modelo. nome = 'carros0' … 'pilar0', 'pilar1', 'arame0', 'pe0', 'pe1', 'bastiao0', 'guarita0', 'portico0', 'portao0'. De longe, o arame não aparece */
  function quads(nome, fino = true){
    const chave = nome + (fino ? '+' : '-');
    if (guardados.has(chave)) return guardados.get(chave);
    const tipo = nome.replace(/\d+$/, ''), v = Number(nome.slice(tipo.length)) || 0, r = semente('muro-voxel:' + nome), c = fino ? FINO : GROSSO;
    let g = null;
    if (tipo === 'arame'){ if (fino){ g = grade(-LARGO / 2, LARGO / 2, MURO, MURO + .84, -.26, .4, .022); arame(g); } }
    else if (tipo === 'bastiao'){ g = grade(-.92, .92, 0, 5.16, -.92, .92, fino ? .046 : .115); bastiao(g, r); }
    else if (tipo === 'guarita'){ g = grade(-.72, .72, 0, 4.9, -.86, .86, fino ? .045 : .11); guarita(g, r); }
    else if (tipo === 'portico'){ g = grade(-MEIO_VAO, MEIO_VAO, 2.2, 4.7, -.24, .24, fino ? .036 : .09); portico(g, r); }
    else if (tipo === 'portao'){ g = grade(-1.69, 1.69, 0, 2.32, -.26, .26, fino ? .033 : .09); portao(g, r); }
    else if (tipo === 'pilar'){ g = grade(-.14, .14, 0, MURO + 1.22, -.56, .56, fino ? .033 : .09); pilar(g, r, v === 1); }
    else if (tipo === 'pe'){ g = grade(-COMPRIDO / 2, COMPRIDO / 2, 0, .72, .46, 1.14, fino ? .036 : .1); pe(g, r, v); }
    else { g = grade(-LARGO / 2, LARGO / 2, 0, MURO + .52, -.5, .5, c); RECHEIOS[tipo][0](g, r, v, emblema); if (tipo !== 'conteiner') sapata(g); else sapata(g); }
    const lista = g ? g.quads() : [];
    guardados.set(chave, lista);
    return lista;
  }
  const largar = (nome, fino) => guardados.delete(nome + (fino ? '+' : '-'));      /* depois de virar malha, as faces não precisam ficar na memória */
  return {grade, MURO, LARGO, COMPRIDO, TIPOS:Object.keys(RECHEIOS), variantes:t => RECHEIOS[t][1], quads, largar, usarEmblema:e => { emblema = e; }};
})();
