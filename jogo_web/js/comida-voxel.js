/* COMIDA E BEBIDA em voxel fino: os 26 itens de comer e beber. Só o desenho; os números ficam em itens.js.
   Cada um é esculpido uma vez, em centímetros (x = lado, y = frente, z = altura), e vira uma peça só (com o mesmo
   montador dos .vox). Os rótulos são inventados: nenhuma marca de verdade.
   Aparece de perto no chão da partida e no acervo; de longe vale o desenho simples de itens.js. */
const ComidaVoxel = (() => {
  /* ---------------------------------------------------------------- o escultor */
  const acaso = (i, j = 0, k = 0) => { let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(k | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const mancha = (x, y, z, t) => acaso(Math.floor(x / t + 91), Math.floor(y / t + 37), Math.floor(z / t + 53));
  const fra = v => v - Math.floor(v);
  /* três tons em manchas: o primeiro é o que mais aparece */
  const tons = (lista, t = .8, a = .76, b = .9) => (x, y, z) => { const m = mancha(x, y, z, t); return lista[m < a ? 0 : m < b ? 1 : lista.length - 1]; };
  const interp = (pts, v) => { if (v <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (v <= pts[i][0]){ const [a, b] = pts[i - 1], [c, d] = pts[i]; return b + (d - b) * (v - a) / (c - a); } return pts[pts.length - 1][1]; };

  function escultor(S){
    const v = new Map(), chave = (i, j, k) => (i + 200) + 400 * ((j + 200) + 400 * (k + 20));
    const celula = x => Math.floor(x / S);
    const de = (a, b) => { let i = Math.ceil(a / S - .5 - 1e-6), j = Math.floor(b / S - .5 + 1e-6); if (j < i) i = j = Math.floor((a + b) / 2 / S); return [i, j]; };
    const cor = (c, x, y, z) => typeof c === 'function' ? c(x, y, z) : c;
    const G = {
      S, v,
      /* fn(x, y, z) no meio do cubinho: uma cor pinta, 0 tira, undefined não mexe */
      forma(x0, x1, y0, y1, z0, z1, fn){
        const [i0, i1] = de(x0, x1), [j0, j1] = de(y0, y1), [k0, k1] = de(z0, z1);
        for (let k = Math.max(0, k0); k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++){
          const c = fn((i + .5) * S, (j + .5) * S, (k + .5) * S); if (c === undefined || c === null) continue;
          if (c === 0) v.delete(chave(i, j, k)); else v.set(chave(i, j, k), [i, j, k, c]);
        }
      },
      tem:(x, y, z) => v.has(chave(celula(x), celula(y), celula(z))),
      por(x, y, z, c){ const i = celula(x), j = celula(y), k = Math.max(0, celula(z)); v.set(chave(i, j, k), [i, j, k, cor(c, x, y, z)]); },
      /* só pinta onde já há cubinho */
      pintar(x0, x1, y0, y1, z0, z1, fn){ G.forma(x0, x1, y0, y1, z0, z1, (x, y, z) => G.tem(x, y, z) ? (typeof fn === 'function' ? fn(x, y, z) : fn) : undefined); },
      /* caixa com as quinas (vistas de cima) arredondadas */
      caixa(x0, x1, y0, y1, z0, z1, c, quina = 0){
        G.forma(x0, x1, y0, y1, z0, z1, (x, y, z) => { if (quina){ const a = Math.max(0, x0 + quina - x, x - (x1 - quina)), b = Math.max(0, y0 + quina - y, y - (y1 - quina)); if (a * a + b * b > quina * quina) return undefined; } return cor(c, x, y, z); });
      },
      /* um sólido girado em volta do eixo de pé: raio = número ou [[z, raio], ...] */
      torno(cx, cy, z0, z1, raio, c, oco = 0, achata = 1){
        const R = Array.isArray(raio) ? z => interp(raio, z) : () => raio, maior = Array.isArray(raio) ? Math.max(...raio.map(p => p[1])) : raio;
        G.forma(cx - maior, cx + maior, cy - maior, cy + maior, z0, z1, (x, y, z) => { const d = Math.hypot(x - cx, (y - cy) / achata); return d <= R(z) && (!oco || d >= R(z) - oco) ? cor(c, x, y, z) : undefined; });
      },
      bola(cx, cy, cz, rx, ry, rz, c){ G.forma(cx - rx, cx + rx, cy - ry, cy + ry, cz - rz, cz + rz, (x, y, z) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 <= 1 ? cor(c, x, y, z) : undefined); },
      /* um cordão grosso entre dois pontos [x, y, z]; r1 afina a ponta */
      linha(a, b, r, c, r1 = r){
        const D = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L2 = D[0] ** 2 + D[1] ** 2 + D[2] ** 2 || 1, m = Math.max(r, r1);
        G.forma(Math.min(a[0], b[0]) - m, Math.max(a[0], b[0]) + m, Math.min(a[1], b[1]) - m, Math.max(a[1], b[1]) + m, Math.min(a[2], b[2]) - m, Math.max(a[2], b[2]) + m, (x, y, z) => {
          const s = Math.max(0, Math.min(1, ((x - a[0]) * D[0] + (y - a[1]) * D[1] + (z - a[2]) * D[2]) / L2));
          return Math.hypot(x - a[0] - D[0] * s, y - a[1] - D[1] * s, z - a[2] - D[2] * s) <= r + (r1 - r) * s ? cor(c, x, y, z) : undefined;
        });
      },
      caminho(pts, r, c, r1 = r){ for (let i = 0; i + 1 < pts.length; i++) G.linha(pts[i], pts[i + 1], r + (r1 - r) * i / (pts.length - 1), c, r + (r1 - r) * (i + 1) / (pts.length - 1)); },
      /* um fio de um cubinho */
      fio(pts, c){ for (let i = 0; i + 1 < pts.length; i++){ const a = pts[i], b = pts[i + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / (S * .3)) || 1; for (let s = 0; s <= n; s++){ const p = a.map((q, e) => q + (b[e] - q) * s / n); G.por(p[0], p[1], p[2], c); } } },
      /* uma folha: do cabo à ponta, com a nervura do meio */
      folha(a, b, larg, c1, c2){
        const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
        G.forma(Math.min(a[0], b[0]) - larg, Math.max(a[0], b[0]) + larg, Math.min(a[1], b[1]) - larg, Math.max(a[1], b[1]) + larg, a[2] - S, Math.max(a[2], b[2]) + S, (x, y, z) => {
          const s = ((x - a[0]) * ux + (y - a[1]) * uy) / L, d = -(x - a[0]) * uy + (y - a[1]) * ux;
          if (s < 0 || s > 1 || Math.abs(z - (a[2] + (b[2] - a[2]) * s + Math.abs(d) * .18)) > S * .55) return undefined;
          return Math.abs(d) <= larg * Math.sin(Math.PI * Math.min(1, s * .88 + .06)) ? (Math.abs(d) < S * .55 || fra(s * 4 - Math.abs(d) / larg) < .14 ? c2 : c1) : undefined;
        });
      },
      /* uma caixa girada no chão: fn(u, w, x, y, z), com u ao longo do giro e w atravessado */
      girada(cx, cy, giro, mu, mw, z0, z1, fn){
        const co = Math.cos(giro), se = Math.sin(giro), ax = Math.abs(co) * mu + Math.abs(se) * mw, ay = Math.abs(se) * mu + Math.abs(co) * mw;
        G.forma(cx - ax, cx + ax, cy - ay, cy + ay, z0, z1, (x, y, z) => { const u = (x - cx) * co + (y - cy) * se, w = -(x - cx) * se + (y - cy) * co; return Math.abs(u) <= mu && Math.abs(w) <= mw ? (typeof fn === 'function' ? fn(u, w, x, y, z) : fn) : undefined; });
      },
      /* um cilindro de pontas retas de a até b. r = número ou fn(s); fn(s de 0 a 1, distância do eixo, volta em torno dele, x, y, z) */
      tubo(a, b, r, fn){
        const D = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...D) || 1, n = D.map(v => v / L), apoio = Math.abs(n[2]) < .9 ? [0, 0, 1] : [1, 0, 0];
        const cruza = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
        let e1 = cruza(n, apoio); const m1 = Math.hypot(...e1); e1 = e1.map(v => v / m1); const e2 = cruza(n, e1);
        const R = typeof r === 'function' ? r : () => r, M = typeof r === 'function' ? Math.max(...[0, .25, .5, .75, 1].map(r)) : r;
        G.forma(Math.min(a[0], b[0]) - M, Math.max(a[0], b[0]) + M, Math.min(a[1], b[1]) - M, Math.max(a[1], b[1]) + M, Math.min(a[2], b[2]) - M, Math.max(a[2], b[2]) + M, (x, y, z) => {
          const p = [x - a[0], y - a[1], z - a[2]], t = (p[0] * n[0] + p[1] * n[1] + p[2] * n[2]) / L;
          if (t < 0 || t > 1) return undefined;
          const q = p.map((v, i) => v - n[i] * t * L), d = Math.hypot(...q);
          if (d > R(t)) return undefined;
          return typeof fn === 'function' ? fn(t, d, Math.atan2(q[0] * e2[0] + q[1] * e2[1] + q[2] * e2[2], q[0] * e1[0] + q[1] * e1[1] + q[2] * e1[2]), x, y, z) : fn;
        });
      },
      /* uma pedra: uma bola achatada com várias lascas retas tiradas */
      pedra(cx, cy, cz, rx, ry, rz, c, semente = 1){
        const cortes = Array.from({length:11}, (_, i) => { const h = 1 - 2 * (i + .5) / 11, a = i * 2.399 + semente, q = Math.sqrt(1 - h * h); return [Math.cos(a) * q, Math.sin(a) * q, h, .76 + acaso(i, semente) * .22]; });
        G.forma(cx - rx, cx + rx, cy - ry, cy + ry, cz - rz, cz + rz, (x, y, z) => { const u = (x - cx) / rx, v = (y - cy) / ry, w = (z - cz) / rz; return u * u + v * v + w * w <= 1.1 && cortes.every(k => u * k[0] + v * k[1] + w * k[2] <= k[3]) ? cor(c, x, y, z) : undefined; });
      },
      /* um desenho deitado por cima do que já existe: um pontinho por cubinho; a primeira linha fica atrás */
      emCima(desenho, mapa, cx, cy){
        const i0 = Math.round(cx / S - desenho[0].length / 2), j0 = Math.round(cy / S - desenho.length / 2);
        desenho.forEach((linha, l) => [...linha].forEach((ch, col) => {
          if (!mapa[ch]) return;
          const i = i0 + col, j = j0 + l;
          for (let k = 220; k >= 0; k--) if (v.has(chave(i, j, k))){ v.set(chave(i, j, k), [i, j, k, mapa[ch]]); break; }
        }));
      },
      /* desenho de letrinhas (linhas de texto) pintado na face da frente: cada letra do desenho é uma cor do mapa */
      naFrente(desenho, mapa, cx, zTopo, P = S){
        const larg = desenho[0].length;
        desenho.forEach((linha, l) => [...linha].forEach((ch, col) => {
          if (!mapa[ch]) return;
          const x = cx + (col - larg / 2 + .5) * P, z = zTopo - (l + .5) * P;
          let frente = null; for (let y = 14; y > -14; y -= S) if (G.tem(x, y, z)){ frente = y; break; }
          if (frente !== null) G.por(x, frente, z, mapa[ch]);
        }));
      },
      /* um texto: cada pontinho da letra cai em cima de um cubinho, pintado de frente (sai legível também no que é redondo) */
      texto(desenho, tinta, zTopo){
        const larg = desenho[0].length, i0 = -Math.ceil(larg / 2), k0 = Math.round(zTopo / S);
        desenho.forEach((linha, l) => [...linha].forEach((ch, col) => {
          if (ch !== 'a') return;
          const x = (i0 + col + .5) * S, z = (k0 - l - .5) * S;
          for (let y = 14; y > -14; y -= S) if (G.tem(x, y, z)){ G.por(x, y, z, tinta); break; }
        }));
      },
      /* o mesmo desenho enrolado num rótulo redondo de raio r, centrado na frente; ang = giro do meio dele */
      noRotulo(desenho, mapa, r, zTopo, P = S, ang = 0){
        const larg = desenho[0].length;
        G.forma(-r - S, r + S, -r - S, r + S, zTopo - desenho.length * P, zTopo, (x, y, z) => {
          if (!G.tem(x, y, z) || Math.hypot(x, y) < r - S * 1.6) return undefined;
          let a = Math.atan2(x, y) - ang; if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI;
          const col = Math.floor(a * r / P + larg / 2), l = Math.floor((zTopo - z) / P);
          return col >= 0 && col < larg && l >= 0 && l < desenho.length ? mapa[desenho[l][col]] : undefined;
        });
      },
    };
    return G;
  }

  /* ---------------------------------------------------------------- letrinhas de 3 x 5 */
  const LETRAS = {A:'.#.#.#####.##.#', B:'##.#.###.#.###.', C:'.###..#..#...##', D:'##.#.##.##.###.', E:'####..##.#..###', F:'####..##.#..#..', G:'.###..#.##.#.##', H:'#.##.#####.##.#', I:'###.#..#..#.###', J:'..#..#..##.#.#.',
    L:'#..#..#..#..###', M:'#.########.##.#', N:'#.#########.#.#', O:'.#.#.##.##.#.#.', P:'##.#.###.#..#..', R:'##.#.###.#.##.#', S:'.###...#...###.', T:'###.#..#..#..#.', U:'#.##.##.##.####', Z:'###..#.#.#..###', ' ':'...............'};
  /* devolve o texto como desenho de linhas; um ' acima da letra vira acento */
  function palavra(texto, tinta = 'x', fundo = '.'){
    const linhas = Array(7).fill('');
    for (const ch of texto){
      const acento = 'ÁÃÉÓ'.includes(ch), base = acento ? {Á:'A', Ã:'A', É:'E', Ó:'O'}[ch] : ch, bits = LETRAS[base] || LETRAS[' '];
      linhas[0] += acento ? fundo + fundo + tinta + fundo : fundo.repeat(4); linhas[1] += fundo.repeat(4);
      for (let l = 0; l < 5; l++) linhas[l + 2] += [...bits.slice(l * 3, l * 3 + 3)].map(b => b === '#' ? tinta : fundo).join('') + fundo;
    }
    return linhas.map(l => l.slice(0, -1));
  }

  /* ---------------------------------------------------------------- cores */
  const METAL = '#B9BEC6', METAL2 = '#8E949C', METAL3 = '#DDE1E6', METAL4 = '#6C727A';
  const BRANCO = '#F1F0EA', CREME = '#E9E1C8', PRETO = '#1D1E21';
  const MADEIRA = ['#8A6136', '#6E4A28', '#A87C4A'];
  const metal = tons([METAL, METAL2, METAL3], .7, .74, .9);

  const MODELOS = {};
  const modelo = (nome, voxel, fazer) => { MODELOS[nome] = {voxel, fazer}; };

  /* ================================================================ BEBIDAS */
  modelo('agua', .4, G => {
    const AZ = '#7FB6DD', AZ2 = '#5E98C4', AZ3 = '#B7DCF2', AGUA = '#5C9ED0', AGUA2 = '#4B8ABC';
    const perfil = [[0, 3.6], [.8, 4.4], [2.4, 4.4], [3, 4.0], [3.6, 4.4], [13.6, 4.4], [14.2, 3.9], [15, 4.4], [16.6, 4.3], [19.2, 2.6], [20.4, 1.7], [22, 1.6]];
    G.torno(0, 0, 0, 21.8, perfil, (x, y, z) => {
      const a = Math.atan2(x, y);
      if (a > -1.15 && a < -.78 && z > 1.5 && z < 18) return AZ3;                                   /* o brilho do plástico */
      if (z < 17) return (z > 3.9 && z < 5) || fra(z / 1.7) < .22 ? AGUA2 : AGUA;
      return fra(z / 1.2) < .24 ? AZ2 : AZ;
    });
    for (let n = 0; n < 5; n++){ const a = n * 1.2566; G.bola(Math.sin(a) * 2.6, Math.cos(a) * 2.6, .5, 1.3, 1.3, .9, AGUA2); }   /* os gomos do fundo */
    G.torno(0, 0, 6.4, 13, 4.75, (x, y, z) => z > 12.2 || z < 7.2 ? '#2E6FB0' : BRANCO);
    G.texto(palavra('ÁGUA', 'a'), '#174A80', 11.6);
    G.noRotulo(['...b...', '..bbb..', '..bbb..', '.bcbbb.', '.bcbbb.', '..bbb..'], {b:'#3E94D8', c:BRANCO}, 4.75, 11.4, .4, 3.14159);
    G.torno(0, 0, 21.8, 22.4, 2.15, '#D8D6CC');                                                      /* o anel do lacre */
    G.torno(0, 0, 22.4, 24.8, 1.9, (x, y, z) => fra(Math.atan2(x, y) * 3.2) < .35 ? '#C9C7BC' : BRANCO);
    G.torno(0, 0, 24.8, 25.2, 1.5, BRANCO);
  });

  function latinha(G, r, alto, corpo, corpo2){
    G.torno(0, 0, 0, .5, r - .4, METAL2);
    G.torno(0, 0, .5, 1.1, r, metal);
    G.torno(0, 0, 1.1, alto - 1.2, r + .05, (x, y, z) => { const a = Math.atan2(x, y); return a > -1.25 && a < -.95 ? corpo2 : corpo(x, y, z); });
    G.torno(0, 0, alto - 1.2, alto - .5, [[alto - 1.2, r], [alto - .5, r - .5]], metal);
    G.torno(0, 0, alto - .5, alto, r - .4, METAL3, .6);                                              /* a borda de cima */
    G.torno(0, 0, alto - .8, alto - .4, r - 1.0, METAL2);
    G.torno(0, .2, alto - .4, alto - .1, 1.0, METAL3, .4, 1.35);                                     /* o anel de puxar */
    G.caixa(-.3, .3, -.7, .3, alto - .4, alto - .1, METAL);
    G.caixa(-.9, .9, -2.6, -1.4, alto - .8, alto - .4, METAL4, .6);                                  /* o furo marcado */
  }
  modelo('refri', .35, G => {
    latinha(G, 4.4, 13, () => '#C22F28', '#E0625A');
    G.pintar(-5, 5, -5, 5, 1.2, 11.6, (x, y, z) => { if (Math.hypot(x, y) < 3.6) return undefined; const a = Math.atan2(x, y), onda = z - 4.2 - Math.sin(a * 1.6) * 1.5; return onda > 0 && onda < 1.1 ? BRANCO : onda > 1.5 && onda < 1.95 ? '#E9B7B2' : undefined; });
    G.texto(palavra('REFRI', 'a'), BRANCO, 11.2);
    for (let n = 0; n < 22; n++){ const a = n * 2.399, z = 1.8 + (n * 7) % 9; G.por(Math.sin(a) * 4.5, Math.cos(a) * 4.5, z, '#F3D9D6'); }   /* gotinhas geladas */
  });
  modelo('energetico', .35, G => {
    latinha(G, 3.4, 15.5, tons(['#222328', '#2B2D33', '#18191D'], 1.2), '#4A4D55');
    G.noRotulo(['.....bb', '....bb.', '...bb..', '..bbbb.', '.bbbb..', '...bb..', '..bb...', '.bb....', '.b.....'], {b:'#C8E02A'}, 3.4, 11.5, .55);
    G.pintar(-4, 4, -4, 4, 1.6, 2.6, '#C8E02A'); G.pintar(-4, 4, -4, 4, 12.6, 13.1, '#C8E02A');
    G.noRotulo(['bbb.bbb.bbb.bbb'], {b:'#8EA11E'}, 3.4, 3.8, .4, 3.14159);
  });

  function caixaLonga(G, mx, my, alto, corpo){
    G.caixa(-mx, mx, -my, my, 0, alto, corpo, .5);
    G.pintar(-mx - 1, mx + 1, -my - 1, my + 1, 0, alto, (x, y, z) => Math.abs(Math.abs(x) - (mx - .2)) < .25 && Math.abs(Math.abs(y) - (my - .2)) < .25 ? '#C9C6BA' : undefined);   /* os vincos */
  }
  modelo('suco', .35, G => {
    const LAR = ['#EC7A1E', '#F58E34', '#D2660F'];
    caixaLonga(G, 4, 3.4, 18, tons(LAR, 1.3));
    G.pintar(-5, 5, -5, 5, 0, 2.6, '#3F8A3A'); G.pintar(-5, 5, -5, 5, 2.6, 3.2, CREME);
    G.texto(palavra('SUCO', 'a'), BRANCO, 17.15);
    G.naFrente(['.....f.....', '....ff.....', '...oooo....', '.oooooooo..', 'oocoooooooo', 'ocooooooooo', 'ooooooooooo', 'ooooooooooo', '.ooooooooo.', '..ooooooo..', '....ooo....'],
      {o:'#FFB02E', c:'#FFE09A', f:'#3F8A3A'}, 0, 13.6, .4);
    G.caixa(-4, 4, -3.4, 3.4, 18, 18.7, '#C9640F', .5);
    G.caixa(-4, 4, -.35, .35, 18.7, 19.4, '#EC7A1E');                                                 /* a emenda dobrada de cima */
    for (const s of [-1, 1]) G.linha([s * 3.6, 0, 18.8], [s * 4.5, 0, 17], .5, '#D2660F');
    /* o canudo colado na lateral, com a dobra */
    G.caminho([[4.4, 1, 3], [4.45, 1, 15.5], [5.6, 1, 17.4]], .36, (x, y, z) => fra(z / 1.4) < .3 ? '#D9453A' : BRANCO);
    for (const z of [6, 12.5]) G.caixa(4, 4.8, -.1, 2.1, z, z + 1.1, '#D9DDE0');
  });
  modelo('leite', .4, G => {
    caixaLonga(G, 4.2, 3.7, 18.5, BRANCO);
    G.pintar(-5, 5, -5, 5, 0, 5.4, (x, y, z) => z > 4.4 + Math.sin(x * 1.3 + y) * .8 ? undefined : '#2E7BC4');
    G.pintar(-5, 5, -5, 5, 16.6, 17.4, '#2E7BC4');
    for (const [cx, cz, r] of [[-2.4, 8.2, 1.5], [2.8, 6.6, 1.1], [3.2, 10.4, .9]]) G.pintar(cx - r * 2, cx + r * 2, -5, 5, cz - r, cz + r, (x, y, z) => Math.abs(y) > 3 && Math.hypot((x - cx) / 1.3, z - cz) < r * (.75 + mancha(x, y, z, .9) * .5) ? PRETO : undefined);
    G.texto(palavra('LEITE', 'a'), '#174A80', 16);
    G.naFrente(['....ccccc....', '...c.....c...', '..pp.....pp..', '..ccpcccpcc..', '...cccccccc..', '...ccccccc...', '...rrrrrrr...', '...rprrrpr...', '....rrrrr....'], {c:'#D9D2C0', p:PRETO, r:'#E8A6A0'}, .2, 11, .4);
    /* o telhadinho com a tampa */
    G.forma(-4.2, 4.2, -3.7, 3.7, 18.5, 22, (x, y, z) => Math.abs(y) <= 3.7 - (z - 18.5) * 1.02 ? (z > 21.3 ? '#2E7BC4' : Math.abs(x) > 3.6 ? '#D6D4C8' : BRANCO) : undefined);
    G.caixa(-4.2, 4.2, -.4, .4, 22, 23.3, BRANCO); G.caixa(-4.2, 4.2, -.4, .4, 22.8, 23.3, '#D6D4C8');
    G.linha([1.6, 1.8, 20], [1.6, 3, 21], 1.2, '#2E7BC4');
  });
  modelo('cafe', .4, G => {
    const CORPO = ['#5A3520', '#4A2B19', '#6A4028'];
    G.torno(0, 0, 0, 1.4, 4.7, metal);
    G.torno(0, 0, 1.4, 17, 4.5, (x, y, z) => { const a = Math.atan2(x, y); return a > -1.2 && a < -.9 ? '#8A5A38' : tons(CORPO, 1.2)(x, y, z); });
    for (const z of [5, 14.2]) G.torno(0, 0, z, z + .8, 4.75, metal);
    G.torno(0, 0, 5.8, 14.2, 4.62, '#E4D3AE');
    G.texto(palavra('CAFÉ', 'a'), '#4A2812', 9.6);
    G.noRotulo(['..v..v...', '...v..v..', '..v..v...', '.xxxxxx..', '.xxxxxxxx', '.xxxxxx.x', '.xxxxxxxx', '..xxxx...', 'ppppppppp'], {x:'#7A4A28', v:'#A8896A', p:'#5A3520'}, 4.62, 13.9, .4);
    G.noRotulo(['.gg..gg.', 'gglg.glg', 'gglg.glg', '.gg..gg.'], {g:'#7A4A28', l:'#4A2B19'}, 4.62, 9.4, .5, 3.14159);
    G.torno(0, 0, 17, 18.2, [[17, 4.7], [18.2, 3.7]], metal);
    G.torno(0, 0, 18.2, 22.4, 3.5, (x, y, z) => fra(Math.atan2(x, y) * 3.4) < .3 ? '#2E3034' : PRETO);   /* a tampa que vira copo */
    G.torno(0, 0, 22.4, 23, 3.0, '#34363B'); G.torno(0, 0, 23, 23.4, 1.6, METAL2);
    G.caminho([[-4.4, 0, 15.4], [-6.8, 0, 14.2], [-7, 0, 7.8], [-4.4, 0, 6]], .7, PRETO);               /* a alça */
  });

  /* ================================================================ ENLATADOS E SECOS */
  function enlatado(G, r, alto, papel){
    G.torno(0, 0, 0, .7, r + .15, metal);
    G.torno(0, 0, .7, alto - .7, r - .15, (x, y, z) => fra(z / 1.1) < .3 ? METAL2 : METAL);            /* o aço com frisos */
    G.torno(0, 0, 1.5, alto - 1.5, r + .12, papel);
    G.torno(0, 0, alto - .7, alto, r + .15, metal, .55);
    G.torno(0, 0, alto - .8, alto - .35, r - .5, (x, y) => fra(Math.hypot(x, y) / 1.15) < .28 ? METAL2 : METAL3);
    G.torno(0, 1.3, alto - .35, alto, 1.15, METAL4, .45, 1.25); G.caixa(-.35, .35, -.3, .6, alto - .35, alto, METAL4);
  }
  modelo('lata', .35, G => {
    enlatado(G, 4.6, 12.4, (x, y, z) => z > 9.6 ? '#7A1F16' : z < 2.9 ? '#7A1F16' : mancha(x, y, z, 1.4) < .8 ? '#C98A2E' : '#B87A22');
    G.texto(palavra('FEIJÃO', 'a'), '#FFF6DC', 11.2);
    G.noRotulo(['....v...v....', '.....v...v...', '....v...v....', '..mmmmmmmmm..', '.mfbfmrfbfmm.', '.pffrffbfrfp.', 'ppffbffffffpp', '.pbffffrfbfp.', '.ppffbffffpp.', '..ppppppppp..', '...pp...pp...'],
      {v:CREME, m:'#4A2012', f:'#2A130C', b:'#6E3B22', r:'#C8503A', p:'#3A3C42'}, 4.7, 8.1, .45);
    G.noRotulo(['aaaa.aa.aaaaa', '.............', 'aa.aaaa.aaa..'], {a:'#5A2A10'}, 4.7, 6.6, .4, 3.14159);
  });
  modelo('milho', .35, G => {
    enlatado(G, 4.3, 12.2, (x, y, z) => z > 9.4 || z < 3 ? '#2F7A36' : mancha(x, y, z, 1.5) < .8 ? '#E8BE34' : '#D9AC24');
    G.texto(palavra('MILHO', 'a'), '#FFF6DC', 11.2);
    G.noRotulo(['....gg....', '...gaag...', '..gacacg..', '..gcacag..', '.fgacacgf.', '.fgcacagf.', 'ffgacacgff', 'ff.gcag.ff', '.ffgggfff.', '..fffff...', '....f.....'],
      {g:'#B98A12', a:'#FFE05A', c:'#F2C230', f:'#3F8A3A'}, 4.4, 8.0, .46);
  });
  modelo('sardinha', .35, G => {
    G.caixa(-8.8, 8.8, -5.6, 5.6, 0, .7, metal, 4);
    G.caixa(-8.5, 8.5, -5.3, 5.3, .7, 3.8, (x, y, z) => z > 1.2 && z < 3.3 ? '#2E5C99' : METAL, 3.8);
    G.caixa(-8.8, 8.8, -5.6, 5.6, 3.8, 4.6, metal, 4);
    G.caixa(-7.9, 7.9, -4.7, 4.7, 4.2, 4.7, '#2E5C99', 3.4);
    G.forma(-7, 7, -4.2, 4.2, 4.6, 4.9, (x, y) => {
      /* o peixe desenhado na tampa */
      const corpo = ((x + 1) / 4.6) ** 2 + (y / 2.1) ** 2;
      if (corpo <= 1) return Math.hypot(x + 4, y + .5) < .55 ? PRETO : y < -.2 ? '#E4E9EE' : fra((x + y * .6) / 1.3) < .3 ? '#7E93A8' : '#A8BCD0';
      if (x > 3.2 && x < 5.8 && Math.abs(y) < (x - 3.2) * .75) return '#8EA3B8';
      return Math.abs(corpo - 1.32) < .1 ? '#E8B83A' : undefined;
    });
    G.texto(palavra('SARDINHA', 'a'), CREME, 3.5);
    G.torno(7.1, 0, 4.9, 5.4, 1.5, METAL3, .6); G.caixa(4.9, 6.2, -.35, .35, 4.9, 5.25, METAL);          /* a lingueta */
  });
  modelo('biscoito', .35, G => {
    const VM = ['#C42E2A', '#D8453C', '#A8221F'];
    /* o pacote: gordinho no meio, achatado e serrilhado nas pontas fechadas */
    G.forma(-11.5, 8, -4.2, 4.2, 0, 5.8, (x, y, z) => {
      const ponta = x < -8.6, meia = ponta ? 4.1 : 3.9, alto = ponta ? 1.0 : 5.4 - Math.max(0, -x - 6) * 1.3 - ((y / 3.9) ** 4) * 1.6;
      if (Math.abs(y) > meia - (ponta ? 0 : Math.max(0, z - 3.6) * .6) || z > alto) return undefined;
      if (ponta) return fra(y / 1.1) < .45 ? '#D9DDE0' : x < -10.6 && fra(y / .9) < .5 ? undefined : '#C42E2A';
      return z > alto - .5 && fra((x + y * .5) / 4.2) < .1 ? VM[1] : tons(VM, 1.4)(x, y, z);
    });
    G.pintar(-6.2, -5, -5, 5, 0, 6, '#F2C230'); G.pintar(5.6, 6.8, -5, 5, 0, 6, '#F2C230');
    /* em cima: o nome e o desenho do biscoito */
    const emCima = (desenho, mapa, cx, cy, P) => desenho.forEach((linha, l) => [...linha].forEach((ch, c) => { if (!mapa[ch]) return; const x = cx + (c - linha.length / 2 + .5) * P, y = cy - (desenho.length / 2 - l - .5) * P; for (let z = 7; z > 0; z -= G.S) if (G.tem(x, y, z)){ G.por(x, y, z, mapa[ch]); break; } }));
    emCima(palavra('BISCOITO', 'a'), {a:BRANCO}, -.175, -1.925, .35);
    emCima(['..ooo..', '.oocoo.', 'ooooooo', 'ocoooco', 'ooocooo', '.ooooo.', '..ooo..'], {o:'#D9A556', c:'#4A2A16'}, -.2, 1.7, .42);
    /* a ponta aberta, com os biscoitos aparecendo */
    for (let n = 0; n < 3; n++) G.linha([8 + n * .95, 0, 2.6 - n * .15], [8.7 + n * .95, 0, 2.6 - n * .15], 2.5 - n * .12, (x, y, z) => mancha(x, y, z, .7) < .12 ? '#4A2A16' : fra((x - 8) / .95) < .3 ? '#B8833E' : '#D9A556');
    G.torno(12.8, 2.6, 0, .9, 2.2, (x, y, z) => mancha(x, y, z, .7) < .18 ? '#4A2A16' : Math.hypot(x - 12.8, y - 2.6) > 1.6 ? '#B8833E' : '#D9A556');
    for (const [x, y] of [[10.4, -3.4], [12.2, -2.2], [11.2, 4.8], [14.8, .4], [9.6, 3.6]]) G.por(x, y, .1, '#C9944A');
  });
  modelo('rapadura', .4, G => {
    const R = ['#8A541F', '#9C6428', '#734316', '#B07A38'];
    const doce = (x, y, z) => { const m = mancha(x, y, z, .55); return m < .1 ? R[3] : m < .25 ? R[2] : mancha(x, y, z, 1.6) < .7 ? R[0] : R[1]; };
    const tijolo = (cx, cy, z0, mx, my, alto) => G.forma(cx - mx, cx + mx, cy - my, cy + my, z0, z0 + alto, (x, y, z) => { const s = (z - z0) / alto * .9; return Math.abs(x - cx) <= mx - s && Math.abs(y - cy) <= my - s ? (z > z0 + alto - .5 ? (Math.abs(x - cx) < mx - 2 && Math.abs(y - cy) < my - 2 ? R[1] : R[3]) : doce(x, y, z)) : undefined; });
    tijolo(-2.6, -.4, 0, 6, 4.2, 4.6);
    tijolo(-2.2, .2, 4.6, 5.2, 3.6, 4);
    /* um pedaço quebrado do lado, com a beirada em dentes */
    G.forma(4.6, 10, -2.6, 3.4, 0, 3.8, (x, y, z) => x < 9.6 - mancha(y, z, 0, 1.1) * 2 && Math.abs(y - .4) < 3 - z * .2 ? (x > 7.6 ? '#C08A48' : doce(x, y, z)) : undefined);
    for (const [x, y] of [[9.8, -1.8], [10.6, 2.4], [8.8, 4.4], [5.4, -4.2], [11.4, .2]]) G.caixa(x - .5, x + .5, y - .4, y + .4, 0, .8, R[3]);
    /* a palha amarrando os dois tijolos */
    G.pintar(-4, -2.6, -5, 5, 0, 9, (x, y, z) => fra(z / 1.2 + x) < .35 ? '#B59A5A' : '#D9C078');
    for (const s of [-1, 1]) G.caminho([[-3.3, s * .4, 8.9], [-3.3 + s * 1.2, s * 2.2, 9.6], [-3.3 + s * 2.6, s * 3, 9]], .28, '#C9B06A');
    G.bola(-3.3, 0, 8.9, 1, .9, .7, '#B59A5A');
  });
  modelo('doce', .35, G => {
    const LEITE = ['#B8763A', '#A96A30', '#C98A4A'];
    G.torno(0, 0, 0, .6, 5.1, '#B9CDD0');
    G.torno(0, 0, .6, 9.6, 5.35, (x, y, z) => { const a = Math.atan2(x, y); return (a > -1.15 && a < -.9) || (a > 2 && a < 2.12) ? '#EBD9BC' : z > 8.7 ? '#C98A4A' : tons(LEITE, 1.5)(x, y, z); });
    G.torno(0, 0, 9.6, 10.6, [[9.6, 5.35], [10.6, 4.3]], '#CBDDE0');                                  /* o ombro de vidro */
    G.torno(0, 0, 10.6, 11.3, 4.3, '#B9CDD0');
    G.torno(0, 0, 2.2, 7.8, 5.52, (x, y, z) => z > 7.1 || z < 2.9 ? '#8A5A28' : CREME);
    G.texto(palavra('DOCE', 'a'), '#5E300E', 7.35);
    G.noRotulo(['.......cc..', 'cccccccccc.', '.......cc..'], {c:'#B8763A'}, 5.52, 3.9, .4);
    /* o paninho xadrez por cima da tampa, amarrado com barbante */
    const xadrez = (x, y) => { const a = Math.floor(x / 1.05) % 2 !== 0, b = Math.floor(y / 1.05) % 2 !== 0; return a && b ? '#B3302A' : a || b ? '#DB847C' : BRANCO; };
    G.torno(0, 0, 11.3, 12.4, 5.0, xadrez); G.torno(0, 0, 12.4, 13, 4.2, xadrez);
    G.forma(-6.4, 6.4, -6.4, 6.4, 9.6, 11.5, (x, y, z) => { const d = Math.hypot(x, y), a = Math.atan2(x, y), borda = 5.4 + Math.sin(a * 9) * .45 + (11.5 - z) * .35; return d <= borda && d > borda - .75 && z > 10.1 + Math.sin(a * 5) * .45 ? xadrez(x, y) : undefined; });
    G.torno(0, 0, 11.2, 11.8, 5.3, (x, y, z) => fra(Math.atan2(x, y) * 7) < .4 ? '#8F7A4A' : '#C2A877', .6);
    for (const s of [-1, 1]) G.caminho([[s * .5, 5.2, 11.4], [s * 2, 6, 10.4], [s * 1.6, 6.1, 8.6]], .22, '#C2A877');
    G.bola(0, 5.4, 11.5, .7, .6, .6, '#A68E5A');
  });
  modelo('chocolate', .3, G => {
    const CH = '#4A2A16', CH2 = '#5C361E', CH3 = '#381E0E';
    G.caixa(-7, 7, -3.8, 3.8, 0, 1.2, CH, .5);
    /* os quadradinhos, cada um com o relevo no meio */
    for (let c = 0; c < 6; c++) for (let l = 0; l < 3; l++){
      const x = -6.9 + c * 2.32, y = -3.6 + l * 2.42;
      G.caixa(x, x + 2.0, y, y + 2.1, 1.2, 2.0, CH);
      G.caixa(x + .35, x + 1.65, y + .4, y + 1.7, 2.0, 2.4, CH2);
      G.pintar(x + .35, x + .9, y + 1.2, y + 1.7, 2.0, 2.4, '#7A4E30');
    }
    /* a mordida no canto */
    G.forma(-8, -4.4, 1, 4.6, 0, 2.6, (x, y) => Math.hypot(x + 7.2, y - 3.9) < 2.2 + Math.sin(Math.atan2(y - 3.9, x + 7.2) * 7) * .3 ? 0 : undefined);
    for (const [x, y] of [[-8.4, 3.2], [-7.8, 4.8], [-9, 4.2]]) G.por(x, y, .1, CH3);
    /* a embalagem cobrindo a metade, com a beirada do papel de alumínio rasgada */
    G.forma(-1.2, 7.6, -4.2, 4.2, 0, 3.0, (x, y, z) => {
      const rasgo = -1.2 + mancha(y, 0, 0, .75) * 1.7;
      if (x < rasgo) return undefined;
      if (x < .7) return z > 2.4 || Math.abs(y) > 3.7 || x < rasgo + .5 ? (mancha(x, y, z, .45) < .5 ? METAL3 : METAL) : undefined;
      if (!(z > 2.4 || Math.abs(y) > 3.7 || x > 7.0 || z < .35)) return undefined;
      return x > 6.7 ? '#C9A23A' : x < 1.4 ? '#C9A23A' : mancha(x, y, z, 1.6) < .82 ? '#6A2A78' : '#7E3A8E';
    });
    const nome = palavra('CHOCO', 'a');
    nome.forEach((linha, l) => [...linha].forEach((ch, c) => { if (ch === 'a') G.por(4.05 - (3 - l) * .3, (Math.floor(linha.length / 2) - c - .5) * .3, 2.8, '#F2E2B0'); }));
  });

  /* ================================================================ FRESCOS */
  const casca = (x, y, z) => { const m = mancha(x, y, z, .75); return m < .14 ? '#A96A2A' : m < .3 ? '#D49A4C' : '#BF843A'; };
  modelo('pao', .4, G => {
    /* o pão francês, com a pestana aberta e a farinha por cima */
    G.forma(-10.5, 10.5, -5.6, 5.6, 0, 9, (x, y, z) => {
      const t = Math.abs(x) / 10.4, ry = 5.5 * Math.sqrt(Math.max(0, 1 - t ** 2.4)), rz = 4.4 * Math.sqrt(Math.max(0, 1 - t ** 3));
      if (ry <= 0 || (y / ry) ** 2 + ((z - 3.2) / (z < 3.2 ? 3.2 : rz)) ** 2 > 1) return undefined;
      const topo = z > 3.2 + rz * .52, risco = y - Math.sin(x * .33) * .7 - .4;
      if (topo && Math.abs(x) < 8.4){
        if (risco > -.75 && risco < .75) return mancha(x, y, z, .55) < .25 ? '#F3DFAE' : '#E6C484';       /* o miolo que aparece */
        if (risco >= .75 && risco < 1.7) return '#8E5620';                                               /* a beirada tostada */
      }
      if (z < 1) return '#C9A266';
      return topo ? (mancha(x, y, z, .5) < .1 ? '#EAD6A8' : casca(x, y, z)) : z < 2.4 ? '#C99450' : casca(x, y, z);
    });
    const beirada = [];
    G.forma(-8.4, 8.4, -1, 3, 6, 9, (x, y, z) => { const risco = y - Math.sin(x * .33) * .7 - .4; if (risco >= .75 && risco < 1.5 && G.tem(x, y, z - .4) && !G.tem(x, y, z) && Math.abs(x) < 6.4 - mancha(x, 0, 0, 1.4) * 2) beirada.push([x, y, z]); return undefined; });
    for (const [x, y, z] of beirada) G.por(x, y, z, '#9C6126');
    for (const [x, y] of [[-11.4, 2], [11.2, -2.6], [9.6, 5.4], [-8, -6]]) G.por(x, y, .1, '#D9AC62');
  });
  modelo('pao_queijo', .3, G => {
    const D = ['#E2B35A', '#EDC672', '#CF9A42'];
    G.forma(-4.6, 4.6, -4.6, 4.6, 0, 6.8, (x, y, z) => {
      const a = Math.atan2(x, y), r = 4.3 * (1 + Math.sin(a * 5 + z) * .035 + (mancha(x, y, z, 1.7) - .5) * .07);
      if ((x / r) ** 2 + (y / r) ** 2 + ((z - 2.8) / (z < 2.8 ? 2.9 : 3.7)) ** 2 > 1) return undefined;
      const m = mancha(x, y, z, .8), racha = Math.abs(x * .6 + y * .8 - Math.sin(x * 1.6) * .6);
      if (z > 4.6 && racha < .32) return '#F6E2A8';                                                     /* as rachaduras */
      if (z > 3.6 && m < .2) return m < .08 ? '#A96E26' : '#C48A34';                                     /* o queijo tostado */
      return z < .7 ? '#B98536' : D[mancha(x, y, z, 1.3) < .68 ? 0 : z > 3.5 ? 1 : 2];
    });
    /* um pedacinho partido, mostrando o miolo */
    G.bola(6.2, 2, 1.5, 2.1, 1.8, 1.8, (x, y, z) => x < 5.6 ? (mancha(x, y, z, .6) < .2 ? '#E9D28E' : '#F7EAB8') : '#DDAC52');
    for (const [x, y] of [[5.6, -2.6], [-5.6, 2.8], [7.4, -1]]) G.por(x, y, .1, '#E2B35A');
  });
  modelo('queijo', .4, G => {
    const C = ['#E4C25C', '#D6B14A', '#EBD077'], miolo = (x, y, z) => { const m = mancha(x, y, z, .75); return m < .08 ? '#D9BC6A' : m > .93 ? '#FBF0C4' : '#F4E3A0'; };
    const casca = (x, y, z) => { const m = mancha(x, y, z, 1.1); return m < .1 ? '#B8903A' : m < .28 ? C[1] : m > .86 ? C[2] : C[0]; };
    const fatia = a => a > .35 && a < 1.45;
    G.forma(-8.6, 8.6, -8.6, 8.6, 0, 6.4, (x, y, z) => {
      const d = Math.hypot(x, y), a = Math.atan2(x, y), r = z < .8 || z > 5.6 ? 7.8 : 8.4;
      if (d > r || (fatia(a) && d > .5)) return undefined;
      const corte = fatia(Math.atan2(x + .55, y)) || fatia(Math.atan2(x, y + .55)) || fatia(Math.atan2(x - .55, y)) || fatia(Math.atan2(x, y - .55));
      return corte && d < r - .55 && z > .5 && z < 5.9 ? miolo(x, y, z) : casca(x, y, z);
    });
    for (let n = 0; n < 9; n++){ const a = n % 2 ? .3 : 1.5, d = 1.6 + (n * 1.9) % 5.6, z = 1.4 + (n * 2.3) % 3.8; G.bola(Math.sin(a) * d, Math.cos(a) * d, z, .55, .55, .55, '#C9A94E'); }   /* os furinhos do corte */
    G.torno(0, 0, 6.4, 6.8, 5.6, casca); G.torno(0, 0, 6.4, 6.8, 3.4, '#D6B14A', .6);
    G.forma(-8, 8, -8, 8, 6.4, 6.8, (x, y) => fatia(Math.atan2(x, y)) ? 0 : undefined);
    /* a fatia tirada, deitada ao lado */
    G.forma(8.2, 14.6, -.4, 7.8, 0, 4.4, (x, y, z) => { const dx = x - 8.6, dy = y; if (dy < 0 || dy > 7.4 || dx < 0 || dx > dy * .78) return undefined; return dy > 6.5 ? casca(x, y, z) : z > 3.9 ? casca(x, y, z) : miolo(x, y, z); });
  });
  modelo('ovo', .3, G => {
    const forma = (x, y, z) => ((x + .6) / 3.7) ** 2 + (y / 2.75) ** 2 + ((z - 2.75) / 2.75) ** 2 * (1 + (x + .6) * .035) <= 1;
    /* meio descascado: a casca na parte de trás e o branco liso na frente */
    G.forma(-4.8, 4, -3.2, 3.2, 0, 6, (x, y, z) => {
      if (!forma(x, y, z)) return undefined;
      const quebra = .2 + Math.sin(Math.atan2(y, z - 2.75) * 5) * .55 + (mancha(0, y, z, .8) - .5) * .8;
      if (x > quebra) return y < -.7 && z > 3.6 && x > 1.2 ? '#FFFFFF' : '#F4F1E6';
      return x > quebra - .45 ? '#F9F0DA' : mancha(x, y, z, .45) < .08 ? '#B08A60' : mancha(x, y, z, 1.3) < .75 ? '#D9BC94' : '#CFAE84';
    });
    for (const [x, y, a] of [[4.4, 2.4, .4], [5.6, .6, 1.8], [4.8, -2.4, 2.9]]) G.forma(x - 1.3, x + 1.3, y - 1.3, y + 1.3, 0, .7, (px, py, pz) => { const u = (px - x) * Math.cos(a) + (py - y) * Math.sin(a), w = -(px - x) * Math.sin(a) + (py - y) * Math.cos(a); return Math.abs(u) < 1.1 - Math.abs(w) * .7 && (pz < .35 || Math.abs(u) > .5) ? '#D9BC94' : undefined; });
    /* a metade cortada, com a gema */
    G.forma(-2.6, 3.8, 4, 9, 0, 2.2, (x, y, z) => { const q = ((x - .6) / 3.0) ** 2 + ((y - 6.4) / 2.2) ** 2 + ((z - 2.2) / 2.2) ** 2; if (q > 1) return undefined; if (z < 1.5) return '#D9BC94'; const g = Math.hypot(x - .2, y - 6.4); return g < 1.25 ? (g < .5 ? '#FFC21E' : '#F4AE10') : '#F6F3E8'; });
  });

  /* ---- as frutas */
  function cabinho(G, de, ate){ G.linha(de, ate, .42, (x, y, z) => mancha(x, y, z, .6) < .4 ? '#4E351E' : '#6A4A2A', .34); }
  modelo('fruta', .35, G => {
    const V = ['#B22E24', '#9A241C', '#C8452E', '#D9A62E', '#8E1C16'];
    G.forma(-5, 5, -5, 5, 0, 9.6, (x, y, z) => {
      const a = Math.atan2(x, y), d = Math.hypot(x, y), r = interp([[0, 2.2], [.8, 3.5], [2.6, 4.4], [5.4, 4.9], [7.4, 4.55], [8.6, 3.7], [9.6, 2.2]], z) * (1 + Math.cos(a * 5) * .025);
      if (d > r || (z > 8.6 && d < 1.1 + (z - 8.6) * 1.4) || (z < .8 && d < 1.2)) return undefined;
      const listra = mancha(a * 5.2, z * .28, 0, 1), claro = Math.hypot(x + 2.2, z - 6.6) < 1.1 && y > 2;
      if (claro) return Math.hypot(x + 2.5, z - 7) < .5 ? '#F6C9B8' : '#E0705A';
      if (a > 1.4 && a < 2.9 && z < 5 + mancha(x, y, z, 1.4) * 2) return listra < .5 ? V[3] : V[2];       /* o lado que pegou menos sol */
      return listra < .16 ? V[1] : listra < .26 ? V[4] : listra > .86 ? V[2] : mancha(x, y, z, .4) < .045 ? '#E8B45A' : V[0];
    });
    cabinho(G, [0, 0, 7.8], [.9, -.3, 12]);
    G.folha([.7, -.2, 10.4], [6.2, 1.8, 11.4], 1.7, '#4E8A34', '#7AB04A');
    for (let n = 0; n < 5; n++){ const a = n * 1.2566; G.por(Math.sin(a) * .9, Math.cos(a) * .9, .2, '#5A3A1E'); }
  });
  modelo('laranja', .35, G => {
    G.forma(-5, 5, -5, 5, 0, 9.4, (x, y, z) => {
      if (Math.hypot(x, y, (z - 4.6) * 1.06) > 4.85) return undefined;
      if (Math.hypot(x + 2.1, z - 6.4) < 1 && y > 2) return Math.hypot(x + 2.4, z - 6.8) < .45 ? '#FFD9A0' : '#FFAE48';
      const m = mancha(x, y, z, .42);
      return m < .11 ? '#D26A12' : m > .92 ? '#FF9C34' : z < 2 ? '#DC741A' : '#EE8220';                   /* os furinhos da casca */
    });
    G.torno(0, 0, 9.0, 9.7, 1.5, (x, y) => fra(Math.atan2(x, y) * .8) < .5 ? '#6A7A2A' : '#8A9A3A');
    cabinho(G, [0, 0, 9.4], [-.3, .2, 10.6]);
    G.folha([-.2, .1, 10.2], [-5.6, 2.4, 10.6], 1.6, '#3F7A2E', '#6AA044');
    G.torno(0, 0, 0, .5, .9, '#B85A10', .4);
    /* uma rodela cortada ao lado */
    G.forma(5.4, 11.4, -1, 5.4, 0, 1.4, (x, y) => { const dx = x - 8.4, dy = y - 2.2, d = Math.hypot(dx, dy); if (d > 3) return undefined; if (d > 2.55) return '#EE8220'; if (d > 2.15) return '#FBE9C4'; if (d < .45) return '#FBE9C4'; const a = fra((Math.atan2(dx, dy) / 6.283) * 9); return a < .13 ? '#FBE0A8' : a < .55 ? '#FFAE38' : '#F59A24'; });
  });
  modelo('manga', .35, G => {
    G.forma(-6.4, 6.4, -4.6, 4.6, 0, 9.6, (x, y, z) => {
      /* o formato de rim: mais cheio em cima e puxado para um lado embaixo */
      const t = z / 9.4, cx = interp([[0, 2.2], [.25, .9], [.6, -.2], [1, -.8]], t), rx = interp([[0, .8], [.16, 3.1], [.45, 4.9], [.75, 4.8], [.92, 3.5], [1, 1.4]], t), ry = rx * .72;
      if (t > 1 || ((x - cx) / rx) ** 2 + (y / ry) ** 2 > 1) return undefined;
      const calor = (-(x - cx) / 5) * .6 + (t - .5) * 1.3 + (mancha(x, y, z, 1.3) - .5) * .45;
      if (Math.hypot(x + 2.2, z - 6.6) < .8 && y > 1.8) return '#FFD9A8';
      const cor = calor > .52 ? '#B23A2A' : calor > .26 ? '#D85A24' : calor > -.02 ? '#EE9A24' : calor > -.35 ? '#F2C22E' : '#A8B83A';
      return mancha(x, y, z, .4) < .04 ? '#F6D98A' : cor;
    });
    cabinho(G, [-.9, 0, 9], [-1.5, .2, 10.8]);
    G.folha([-1.3, .1, 10.2], [5.4, 2.2, 11.2], 1.4, '#3F7A2E', '#79B04C');
    G.folha([-1.4, 0, 10.4], [-6.4, -2.2, 10.2], 1.1, '#356A26', '#5C9A3C');
  });
  modelo('goiaba', .35, G => {
    const pele = (x, y, z) => { const m = mancha(x, y, z, 1.4); return mancha(x, y, z, .45) < .06 ? '#7A8A2A' : m < .2 ? '#B8C44C' : m > .86 ? '#D6C84E' : '#9CB23E'; };
    G.forma(-4.4, 4.4, -4.4, 4.4, .6, 9, (x, y, z) => Math.hypot(x, y) <= interp([[.6, 1.8], [1.8, 3.6], [3.8, 4.3], [5.8, 3.9], [7.4, 2.8], [9, 1.2]], z) * (1 + (mancha(x, y, z, 2.2) - .5) * .06) ? (Math.hypot(x + 1.9, z - 5.8) < .75 && y > 2 ? '#E2EE9A' : pele(x, y, z)) : undefined);
    for (let n = 0; n < 5; n++){ const a = n * 1.2566; G.linha([Math.sin(a) * .7, Math.cos(a) * .7, .9], [Math.sin(a) * 1.9, Math.cos(a) * 1.9, .1], .32, '#5E5A22'); }   /* a coroa de baixo */
    cabinho(G, [0, 0, 8.6], [.5, .1, 10.4]);
    G.folha([.4, 0, 9.8], [5.6, -1.4, 10.4], 1.5, '#3F7A2E', '#6AA044');
    /* a metade aberta, com a polpa e as sementes */
    G.forma(5, 12.4, .4, 8, 0, 3.4, (x, y, z) => {
      const dx = x - 8.7, dy = y - 4.2, q = (Math.hypot(dx, dy) / 3.5) ** 2 + ((z - 3.2) / 3.2) ** 2; if (q > 1) return undefined;
      if (z < 2.5) return pele(x, y, z);
      const d = Math.hypot(dx, dy);
      if (d > 2.95) return '#D9E08A'; if (d > 1.9) return '#E8808A';
      return mancha(x, y, z, .55) < .24 ? '#F6E2B0' : d < .6 ? '#F2A0A4' : '#D9606E';
    });
  });
  modelo('banana', .35, G => {
    const no = t => [-10.6 + t * 21.2, 3.6 - Math.sin(t * Math.PI) * 5.6, 2.0 + Math.pow(Math.abs(t - .5) * 2, 2.2) * 2.2];
    const raio = t => interp([[0, .75], [.08, 1.45], [.25, 2.15], [.6, 2.25], [.85, 1.8], [.95, 1.05], [1, .65]], t);
    const N = 34;
    for (let i = 0; i < N; i++){
      const t = i / N, u = (i + 1) / N;
      G.linha(no(t), no(u), raio(t), (x, y, z) => {
        if (t < .05) return '#5A3E1E'; if (t < .1) return '#8A9A2E';
        if (t > .955) return '#3E2A14'; if (t > .9) return '#B8A428';
        const p = no((t + u) / 2), cima = z - p[2], lado = y - p[1];
        if (Math.abs(cima - raio(t) * .55) < .3 || Math.abs(lado - raio(t) * .75) < .26) return '#F8E26A';   /* as quinas da casca */
        const m = mancha(x, y, z, .55);
        return m < .035 ? '#6A4A1A' : m < .075 ? '#B8901E' : cima < -.9 ? '#D9B41E' : '#EECA2A';
      }, raio(u));
    }
  });

  /* ---- as carnes */
  modelo('carne', .4, G => {
    /* carne seca: três mantas empilhadas, com a gordura entremeada e o sal por cima */
    const manta = (cx, cy, z0, mx, my, alto, giro, n) => G.forma(cx - mx - 2, cx + mx + 2, cy - my - 3, cy + my + 3, z0, z0 + alto + 1, (x, y, z) => {
      const u = (x - cx) * Math.cos(giro) + (y - cy) * Math.sin(giro), w = -(x - cx) * Math.sin(giro) + (y - cy) * Math.cos(giro);
      const borda = (mancha(u, w, n, 2.2) - .5) * 1.7, onda = Math.sin(u * .55 + n) * .55 + Math.sin(w * .9) * .3;
      if (Math.abs(u) > mx + borda || Math.abs(w) > my + borda * .7 || z < z0 + Math.max(0, onda * .5) || z > z0 + alto + onda) return undefined;
      const veio = fra(w * .34 + Math.sin(u * .4 + n * 2) * .55 + n * .3);
      if (veio < .1) return '#E2CBA4'; if (veio < .16) return '#B8906A';
      if (z > z0 + alto + onda - .5 && mancha(x, y, z, .42) < .05) return '#F4EFE4';                     /* o sal */
      const m = mancha(u * .6, w, z, .9);
      return m < .24 ? '#4E1D14' : m > .82 ? '#8E4230' : '#6E2C1F';
    });
    manta(-.6, .4, 0, 9.4, 5.8, 2.6, .06, 1); manta(.8, -.2, 2.6, 8.2, 5, 2.5, -.14, 2); manta(-.2, .2, 5.1, 6.8, 4, 2.3, .18, 3);
    /* o barbante em cruz */
    G.pintar(-.7, .5, -9, 9, 0, 9.4, (x, y, z) => !G.tem(x, y, z + .5) || Math.abs(y) > 3.6 ? (fra((y + z) / 1.1) < .35 ? '#8F7A4A' : '#CDB47C') : undefined);
    G.bola(-.1, .4, 8.2, 1, 1, .7, '#B59A60');
    for (const s of [-1, 1]) G.caminho([[-.1, .4, 8.4], [s * 2.2, .4 + s * 1.4, 9], [s * 3.4, .4 + s * 2.6, 7.8]], .26, '#CDB47C');
  });
  modelo('linguica', .35, G => {
    const pele = (x, y, z) => { const m = mancha(x, y, z, .75); return mancha(x, y, z, .42) < .07 ? '#D9B48A' : m < .22 ? '#5A2012' : m > .86 ? '#A24A2A' : '#823420'; };
    const gomo = (pts) => {
      const total = pts.length - 1;
      for (let i = 0; i < total; i++){
        const raio = s => interp([[0, .8], [.7, 2.1], [total / 2, 2.3], [total - .7, 2.1], [total, .8]], s);
        G.linha(pts[i], pts[i + 1], raio(i), (x, y, z) => z > pts[i][2] + 1.3 && mancha(x, y, z, .5) < .3 ? '#B8603A' : fra((x + y * .4) / 3.1) < .09 ? '#5A2012' : pele(x, y, z), raio(i + 1));
      }
      for (const [a, b] of [[pts[0], pts[1]], [pts[total], pts[total - 1]]]){
        const fora = a.map((q, e) => q + (q - b[e]) * .28);
        G.linha(a, fora, .5, '#C9AE82', .3);                                                           /* a ponta torcida e o barbante */
        G.bola(a[0], a[1], a[2], .95, .95, .95, '#D9C496');
      }
    };
    gomo([[-11, -1.2, 2.2], [-7, -4.2, 2.3], [-2, -5.2, 2.3], [3, -4.4, 2.3], [6.6, -2, 2.2]]);
    gomo([[7.6, .2, 2.2], [6.2, 3.6, 2.3], [1.8, 5, 2.3], [-3.4, 4.6, 2.3], [-7.8, 2.4, 2.2]]);
    G.caminho([[6.6, -2, 2.4], [8.2, -.8, 2.2], [7.6, .2, 2.4]], .35, '#C9AE82');
    for (const s of [-1, 1]) G.fio([[8, -.8, 3], [9.6, -.8 + s * 1.6, 2], [10.6, -.8 + s * 2.2, .3]], '#CDB47C');
  });
  /* o contorno irregular de um bife */
  const bife = (x, y, folga = 0) => { const a = Math.atan2(x, y); return Math.hypot(x / 9.2, y / 6.4) <= 1 + .08 * Math.sin(a * 3 + 1) + .05 * Math.sin(a * 5 + 2) - folga; };
  modelo('carne_crua', .4, G => {
    /* o papel de açougue embaixo */
    G.forma(-12.4, 12.4, -9.4, 9.4, 0, 1.2, (x, y, z) => { const u = x * .985 + y * .17, w = -x * .17 + y * .985; if (Math.abs(u) > 11.4 || Math.abs(w) > 8.2) return undefined; const dobra = Math.abs(u) > 10.2 || Math.abs(w) > 7; if (z > .5 && !dobra) return undefined; return mancha(x, y, 0, 2.6) < .2 ? '#C2A074' : '#D2B386'; });
    G.forma(-10.2, 10.2, -7.4, 7.4, .4, 4.4, (x, y, z) => {
      if (!bife(x, y, z > 3.9 ? .06 : 0)) return undefined;
      if (!bife(x, y, .13) && y > -1) return mancha(x, y, z, .7) < .25 ? '#E4D2B4' : '#F2E6CE';           /* a capa de gordura */
      const veio = Math.sin(x * .85 + Math.sin(y * .75) * 2.3) + Math.sin(y * 1.2 - x * .35);
      if (veio > 1.55) return '#F0D9D0'; if (veio > 1.34) return '#DB8A86';
      const m = mancha(x, y, z, 1.1);
      return m < .22 ? '#8E1A20' : m > .84 ? '#C9444A' : '#AC262E';
    });
    /* o osso cortado no meio */
    G.forma(-4.4, -.2, -2.6, 2.2, 3.4, 4.9, (x, y) => { const d = Math.hypot((x + 2.3) / 1.25, y + .2); return d < 1.65 ? (d < .75 ? '#B8605A' : d < 1.05 ? '#D9A88E' : '#EDE3CC') : undefined; });
    G.caminho([[-1.2, .2, 4.3], [2.6, 1.4, 4.3], [6.2, 1, 4.3]], .55, '#EDE3CC', .3);
    for (const [x, y] of [[3, -3], [4.6, 3], [-5.4, 3.2]]) G.pintar(x - .6, x + .6, y - .5, y + .5, 3.6, 4.6, '#E8A6A2');
  });
  modelo('carne_assada', .4, G => {
    G.forma(-10.2, 10.2, -7.4, 7.4, 0, 6, (x, y, z) => {
      const alto = 5.6 - ((x / 9.4) ** 4 + (y / 6.6) ** 4) * 2.6;
      if (!bife(x, y, z < .8 ? .07 : 0) || z > alto) return undefined;
      /* um lado já fatiado: o corte mostra o ponto */
      if (x > 4.8 && x < 5.8 && z > 1.4) return undefined;
      if (x > 3.9 && x < 6.7 && z > 1 && z < alto - .7 && (x < 4.8 || x > 5.8)) return mancha(x, y, z, .75) < .2 ? '#C9786A' : Math.abs(z - 2.9) < 1 ? '#B86052' : '#9A5A40';
      const topo = z > alto - .75;
      if (topo && fra((x * .55 + y * .83) / 3.3) < .17) return '#26100A';                                 /* as marcas da grelha */
      if (topo && mancha(x, y, z, .55) < .045) return '#F2C27A';                                          /* o brilho da gordura */
      if (!bife(x, y, .12) && y > 0 && z < 4) return mancha(x, y, z, .8) < .5 ? '#C98E4A' : '#B07836';
      const m = mancha(x, y, z, .95);
      return m < .26 ? '#4A200E' : m > .82 ? '#8E4A20' : '#6A3014';
    });
    /* o osso aparecendo, com a ponta arredondada */
    G.linha([-8, -.6, 2.6], [-13.4, -1.6, 3.4], 1.1, (x, y, z) => x > -9.6 ? '#8E5A30' : mancha(x, y, z, .8) < .25 ? '#D9C9A8' : '#EDE0C2', .95);
    for (const s of [-1, 1]) G.bola(-14, -1.6 + s * .9, 3.5, 1.3, 1.2, 1.25, '#EDE0C2');
    /* um galhinho de cheiro-verde por cima */
    G.caminho([[-4.4, 2.4, 5.9], [-1.6, .6, 6.1], [1.6, -1.2, 5.9]], .25, '#3F6E28');
    for (const [x, y] of [[-4.8, 2.8], [-3.2, .8], [-1.2, 1.8], [0, -1.4], [1.9, -.5], [2.2, -2]]) G.bola(x, y, 6.2, .75, .65, .4, mancha(x, y, 0, 1) < .5 ? '#4E8A34' : '#66A044');
    for (const [x, y] of [[-3.6, -3.6], [1, 3.8], [-6.2, 1.4], [2.6, 2]]) G.pintar(x - .4, x + .4, y - .4, y + .4, 4, 6, '#D9B45A');
  });

  /* ---------------------------------------------------------------- virar peça */
  const prontos = new Map();
  function montarModelo(nome){
    const M = MODELOS[nome], G = escultor(M.voxel); M.fazer(G);
    const lista = [...G.v.values()];
    const meiaX = Math.max(...lista.map(([i]) => Math.max(-i, i + 1))), meiaY = Math.max(...lista.map(([, j]) => Math.max(-j, j + 1)));
    const baixo = Math.min(...lista.map(a => a[2])), alto = Math.max(...lista.map(a => a[2]));
    const tamanho = [meiaX * 2, meiaY * 2, alto - baixo + 1], paleta = [null], indice = new Map();
    const voxels = lista.map(([i, j, k, c]) => { if (!indice.has(c)) indice.set(c, paleta.push(c) - 1); return [i + meiaX, j + meiaY, k - baixo, indice.get(c)]; });
    if (paleta.length > 256) throw new Error(nome + ': cores demais');
    const esc = M.voxel / 100, sobe = tamanho[2] / 2 * esc;
    const quads = ControleDrone.montar({malha:q => q}, {tamanho, voxels, paleta}, esc).map(f => ({...f, v:f.v.map(p => [p[0], p[1] + sobe, p[2]])}));
    quads.voxels = voxels.length; quads.cores = paleta.length - 1; quads.medida = tamanho.map(t => t * M.voxel);
    return quads;
  }
  const quads = nome => prontos.get(nome) || prontos.set(nome, montarModelo(nome)).get(nome);
  /* a oficina serve a quem acrescenta modelos de outra categoria (remedios-voxel.js) */
  return {MODELOS, tem:nome => !!MODELOS[nome] && typeof ControleDrone === 'object', quads, oficina:{modelo, tons, mancha, acaso, fra, interp, palavra, metal}};
})();
