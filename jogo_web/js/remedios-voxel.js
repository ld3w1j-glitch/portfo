/* REMÉDIOS em voxel fino: bandagem, kit de socorro, remédio e chá de ervas. Só o desenho; os números ficam em itens.js.
   Usa o mesmo escultor da comida (comida-voxel.js, carregar antes) e entra na mesma lista de modelos, então aparece
   de perto no chão da partida e no acervo. Em centímetros (x = lado, y = frente, z = altura). Rótulos inventados. */
(() => {
  if (typeof ComidaVoxel !== 'object') return;
  const {modelo, tons, mancha, fra, interp, palavra, metal} = ComidaVoxel.oficina;
  const METAL2 = '#8E949C', METAL3 = '#DDE1E6', METAL4 = '#6C727A', BRANCO = '#F1F0EA', PRETO = '#1D1E21';
  const DUPLO_PI = Math.PI * 2;

  /* ================================================================ BANDAGEM */
  modelo('bandagem', .25, G => {
    const X0 = -3.6, X1 = 3.0, CY = -2, CZ = 2.9, R = 2.9;
    /* a trama do pano: dois tons alternados, com um fio mais claro de vez em quando */
    const trama = (u, v) => mancha(u, v, 0, .5) < .08 ? '#F9F7EF' : (Math.floor(u / .5) + Math.floor(v / .5)) % 2 ? '#EEEADB' : '#E2DDC9';
    /* o rolo deitado: o desenho em caracol nas duas pontas e o tubinho de papelão no meio */
    G.forma(X0, X1, CY - R, CY + R, 0, CZ + R, (x, y, z) => {
      const d = Math.hypot(y - CY, z - CZ), ang = Math.atan2(y - CY, z - CZ);
      if (d > R) return undefined;
      const ponta = x < X0 + .5 || x > X1 - .5;
      if (d < .8) return x < X0 + 1.3 || x > X1 - 1.3 ? undefined : '#7A5E36';
      if (d < 1.15) return '#B89868';
      if (ponta && d < R - .3) return fra(d / .6 - ang / DUPLO_PI) < .34 ? '#C9C1A8' : '#F4F1E6';
      if (x < X0 + .3 || x > X1 - .3) return '#D6D0BA';
      if (ang > 1.85 && ang < 2.05) return '#C4BDA4';                                                    /* a beirada da última volta */
      return trama(x + 8, ang * R + 12);
    });
    /* a ponta solta, desenrolada para a frente e desfiando */
    G.forma(X0, X1, CY, 7.6, 0, 1.6, (x, y, z) => {
      const sobe = y > 4.6 ? (y - 4.6) * .22 : 0, fim = 6.4 + (mancha(x, 0, 0, .55) - .5) * 1.3;
      if (y > fim || z < sobe || z > sobe + .5) return undefined;
      return x < X0 + .3 || x > X1 - .3 ? '#D6D0BA' : trama(x + 8, y + 12);
    });
    for (let n = 0; n < 9; n++){ const x = X0 + .4 + n * .72, c = (mancha(n, 0, 0, 1) - .5) * .9; G.fio([[x, 6.1, .55], [x + c, 7.5 + mancha(n, 3, 0, 1) * 1.1, .12]], n % 3 ? '#E2DDC9' : '#F4F1E6'); }
    /* a cinta de papel em volta do rolo */
    G.forma(-2.8, 2.4, CY - R - .35, CY + R + .35, .6, CZ + R + .35, (x, y, z) => {
      const d = Math.hypot(y - CY, z - CZ);
      if (d > R + .3 || d < R - .3) return undefined;
      return x < -2.3 || x > 1.9 ? '#2E8A6A' : x < -2.05 || x > 1.65 ? '#BFE0D0' : BRANCO;
    });
    G.texto(palavra('GAZE', 'a'), '#8E241C', CZ + 1.25);
    /* o alfinete de segurança preso na ponta */
    G.fio([[-2.6, 4.1, .75], [1.4, 4.1, .75]], METAL3);
    G.fio([[-2.6, 4.9, .75], [1.2, 4.35, .75]], METAL2);
    G.forma(-3.2, -2.4, 3.9, 5.1, .5, 1.0, (x, y) => { const d = Math.hypot(x + 2.75, y - 4.5); return d < .55 && d > .18 ? METAL3 : undefined; });
    G.caixa(1.25, 2.1, 3.85, 4.55, .5, 1.25, METAL4, .2); G.caixa(1.45, 1.95, 3.95, 4.45, 1.0, 1.25, METAL3);
    /* três gazes dobradas, uma em cima da outra */
    [[6.5, -1.6, 0], [6.8, -1.3, .75], [6.4, -1.5, 1.5]].forEach(([cx, cy, z0], n) => G.forma(cx - 2.2, cx + 2.2, cy - 2.2, cy + 2.2, z0, z0 + .75, (x, y, z) => {
      const borda = Math.max(Math.abs(x - cx), Math.abs(y - cy));
      if (z < z0 + .25) return '#C9C2AA';
      return borda > 1.9 ? '#DDD7C2' : (Math.floor(x / .5) + Math.floor(y / .5) + n) % 2 ? '#F4F1E6' : '#E8E3D1';
    }));
    /* dois curativos adesivos do outro lado */
    const curativo = (cx, cy, giro, z0) => G.forma(cx - 3.2, cx + 3.2, cy - 3.2, cy + 3.2, z0, z0 + .5, (x, y, z) => {
      const u = (x - cx) * Math.cos(giro) + (y - cy) * Math.sin(giro), w = -(x - cx) * Math.sin(giro) + (y - cy) * Math.cos(giro);
      if (Math.abs(w) > .85 || Math.hypot(Math.max(0, Math.abs(u) - 2.3), w) > .85) return undefined;
      if (Math.abs(u) < 1.0 && Math.abs(w) < .65) return z > z0 + .25 ? '#F0DCC4' : '#D9A878';
      return z > z0 + .25 && Math.abs(u) > 1.3 && (Math.floor(u / .5) + Math.floor(w / .5)) % 2 && Math.abs(w) < .55 ? '#B98458' : '#D9A878';
    });
    curativo(-6.8, -1.4, 1.35, 0); curativo(-6.4, .9, .35, .5);
  });

  /* ================================================================ REMÉDIO: a caixa, o frasco, a cartela e os comprimidos soltos */
  modelo('remedio', .25, G => {
    const AZ = '#1F5E8A', VERDE = '#1F8A8A', VM = '#C23A34';
    /* a caixinha */
    G.caixa(-4.2, 4.2, -3.8, -.6, 0, 9.6, (x, y, z) => {
      if (z < 2.6) return VERDE;
      if (z < 3.1) return VM;
      if (z > 9.25) return Math.abs(y + 2.2) < .25 || Math.abs(x) > 3.7 ? '#C9C6BA' : BRANCO;              /* as abas de cima */
      return Math.abs(Math.abs(x) - 4.0) < .2 && Math.abs(Math.abs(y + 2.2) - 1.4) < .25 ? '#C9C6BA' : BRANCO;
    }, .25);
    G.texto(palavra('REMÉDIO', 'a'), AZ, 9.0);
    /* a cápsula desenhada na frente */
    G.pintar(-4, 4, -1.1, 0, 3.3, 7.2, (x, y, z) => {
      const d = Math.hypot(Math.max(0, Math.abs(x) - 1.75), z - 5.2);
      if (d > 1.25) return undefined;
      if (d > .95) return AZ;
      if (Math.abs(x) < .18) return AZ;
      return x < 0 ? (z > 5.55 && z < 5.95 && x > -2.3 ? '#F08A80' : VM) : (z > 5.55 && z < 5.95 && x < 2.3 ? '#FFFFFF' : '#E4E2D8');
    });
    for (const [z, w] of [[2.0, 2.9], [1.3, 2.2], [.6, 2.5]]) G.pintar(-w, w, -1.1, 0, z, z + .25, (x) => mancha(x, z, 0, .5) < .22 ? undefined : '#CDEDEA');   /* as linhas de texto miúdo */
    G.pintar(3.9, 4.5, -3.4, -1, 3.6, 8.4, (x, y, z) => fra(z / 1.2) < .3 && y < -1.4 - (fra(z / 3.1)) ? '#8FA9B8' : undefined);
    G.pintar(-2.6, 2.6, -4.2, -3.4, 3.8, 6.2, (x) => mancha(x, 0, 0, .25) < .52 ? PRETO : '#F9F9F4');          /* as barrinhas atrás */
    /* o frasco de vidro âmbar com a tampa */
    const FX = -7.4, FY = -.9;
    const anel = (z0, z1, raio, c) => G.forma(FX - 3, FX + 3, FY - 3, FY + 3, z0, z1, (x, y, z) => { const d = Math.hypot(x - FX, y - FY), r = typeof raio === 'function' ? raio(z) : raio; return d <= r ? (typeof c === 'function' ? c(x, y, z, d) : c) : undefined; });
    anel(0, 7.0, z => z < .5 ? 2.35 : 2.6, (x, y, z) => {
      const a = Math.atan2(x - FX, y - FY);
      if (a > -1.05 && a < -.75) return '#C98A3E';                                                        /* o brilho do vidro */
      if (z < 4.9 && mancha(x, y, z, .65) < .24) return mancha(x, y, z, .65) < .1 ? '#C08034' : '#A86C28';   /* os comprimidos lá dentro */
      return mancha(x, y, z, 1.6) < .75 ? '#8A5420' : '#7A4818';
    });
    anel(1.6, 5.6, 2.8, (x, y, z) => {
      const a = Math.atan2(x - FX, y - FY), u = a * 2.8;
      if (z < 2.1 || z > 5.1) return VERDE;
      if ((Math.abs(u) < .38 && Math.abs(z - 3.9) < .95) || (Math.abs(u) < .95 && Math.abs(z - 3.9) < .38)) return VERDE;
      return fra(z / .75) < .34 && Math.abs(u) > 1.3 && Math.abs(u) < 2.9 ? '#9A9684' : '#EDE3C4';
    });
    anel(7.0, 7.75, z => 2.6 - (z - 7.0) * 1.0, '#8A5420');
    anel(7.75, 8.25, 1.75, '#6E4216');
    anel(8.25, 8.5, 2.15, '#C9C7BC');
    anel(8.5, 10.4, 2.25, (x, y) => fra(Math.atan2(x - FX, y - FY) * 3.4) < .34 ? '#D2D0C4' : BRANCO);
    anel(10.4, 10.65, 1.85, (x, y, z, d) => d > 1.35 ? '#DEDCD0' : Math.abs(y - FY) < .2 && Math.abs(x - FX) < 1 ? '#B0AEA2' : BRANCO);
    /* a cartela, com alguns já tirados */
    const GIRO = -.18, CX = -.4, CY = 3.6;
    const gira = (u, w) => [CX + u * Math.cos(GIRO) - w * Math.sin(GIRO), CY + u * Math.sin(GIRO) + w * Math.cos(GIRO)];
    G.forma(CX - 5, CX + 5, CY - 3.4, CY + 3.4, 0, .5, (x, y, z) => {
      const u = (x - CX) * Math.cos(GIRO) + (y - CY) * Math.sin(GIRO), w = -(x - CX) * Math.sin(GIRO) + (y - CY) * Math.cos(GIRO);
      if (Math.abs(u) > 4.3 || Math.abs(w) > 2.4 || (Math.abs(u) > 3.9 && Math.abs(w) > 2.0)) return undefined;
      if (Math.abs(w) < .15 || Math.abs(Math.abs(u) - 2.05) < .13 || Math.abs(u) < .13) return METAL2;      /* os picotes */
      return mancha(x, y, z, .5) < .2 ? '#B9BEC6' : '#CDD2D8';
    });
    for (let c = 0; c < 4; c++) for (let l = 0; l < 2; l++){
      const [x, y] = gira(-3.08 + c * 2.05, -1.2 + l * 2.4), vazio = (c === 3 && l === 1) || (c === 2 && l === 1) || (c === 3 && l === 0);
      if (vazio){
        G.forma(x - .9, x + .9, y - .9, y + .9, .25, .75, (px, py, pz) => { const d = Math.hypot(px - x, py - y); if (d > .85) return undefined; if (d < .45) return pz < .5 ? METAL4 : 0; return mancha(px, py, pz, .3) < .4 ? METAL3 : pz < .5 ? METAL2 : undefined; });
      } else {
        G.bola(x, y, .45, .85, .85, .75, (px, py, pz) => px - x < -.2 && py - y > .1 && pz > .8 ? '#FFFFFF' : pz > .75 ? '#E6ECF2' : '#C4D2DE');
      }
    }
    /* cápsulas e comprimidos soltos */
    const capsula = (a, b, c1, c2) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1]; G.linha([a[0], a[1], .55], [b[0], b[1], .55], .58, (x, y, z) => (x - mx) * dx + (y - my) * dy < 0 ? c1 : z > .85 ? '#FFFFFF' : c2); };
    capsula([5.4, 1.0], [7.0, 2.0], VM, BRANCO);
    capsula([6.8, -1.4], [6.2, -3.0], VM, BRANCO);
    capsula([4.9, 4.4], [6.7, 4.0], '#1F5E8A', '#E8C23A');
    for (const [x, y] of [[-6.4, 3.4], [-7.9, 4.9], [8.2, .2]]) G.torno(x, y, 0, .55, .85, (px, py, pz) => Math.abs((px - x) * .5 - (py - y) * .86) < .14 && pz > .25 ? '#B9B7AC' : pz > .25 ? '#FBFAF4' : '#DDDBD0');
  });

  /* ================================================================ KIT DE SOCORRO: o estojo, e do lado o que não coube */
  modelo('kit', .4, G => {
    const VM = ['#B8352C', '#A82E26', '#C4433A'], ESC = '#3A3D42', ESC2 = '#50545A';
    const corpo = tons(VM, 2.2, .8, .92);
    G.caixa(-13, 13, -9, 9, 0, 7.2, corpo, 2.6);
    G.caixa(-12.6, 12.6, -8.6, 8.6, 7.2, 7.6, '#5E1A16', 2.4);                                            /* a fresta entre a base e a tampa */
    G.caixa(-13, 13, -9, 9, 7.6, 11.2, corpo, 2.6);
    G.caixa(-12.4, 12.4, -8.4, 8.4, 11.2, 11.6, '#C4433A', 2.4);
    /* a faixa que brilha no escuro, em volta da base */
    G.pintar(-14, 14, -10, 10, 1.2, 2.0, (x, y) => fra((x + y) / 2.4) < .22 ? '#9AA0A8' : '#D6DADF');
    G.pintar(-14, 14, -10, 10, 6.6, 7.2, '#8E241E'); G.pintar(-14, 14, -10, 10, 7.6, 8.2, '#8E241E');
    /* as cantoneiras */
    for (const [z0, z1] of [[0, 2.8], [9.2, 11.6]]) G.pintar(-14, 14, -10, 10, z0, z1, (x, y, z) => Math.abs(x) > 10.2 && Math.abs(y) > 6.2 ? (Math.abs(x) > 12.2 && Math.abs(y) > 7.4 && fra(z / 1.2) < .35 ? ESC2 : ESC) : undefined);
    G.texto(palavra('SOCORRO', 'a'), BRANCO, 6.2);
    /* os dois fechos */
    for (const s of [-1, 1]){
      G.caixa(s * 9 - 1.6, s * 9 + 1.6, 9, 9.8, 4.6, 7.2, METAL2);
      G.caixa(s * 9 - 1.2, s * 9 + 1.2, 9, 9.8, 7.2, 9.6, METAL3);
      G.caixa(s * 9 - .8, s * 9 + .8, 9.8, 10.2, 6.4, 8.4, metal);
      G.caixa(s * 9 - .4, s * 9 + .4, 9.8, 10.2, 5.0, 5.8, ESC);
    }
    /* o adesivo com a lista do que tem dentro */
    G.pintar(-4, 4, 8, 10, 8.4, 10.8, (x, y, z) => x < -2.4 ? (fra(z / .8) < .5 ? '#2E8A5A' : BRANCO) : fra(z / .8) < .5 && x < 3.2 - mancha(z, 0, 0, .8) * 2.4 ? '#6A6E74' : BRANCO);
    /* os lados com ranhuras e as dobradiças atrás */
    G.pintar(-14, -12.2, -4.8, 4.8, 2.8, 6.2, (x, y) => fra(y / 1.6) < .3 ? '#8E241E' : undefined);
    G.pintar(12.2, 14, -4.8, 4.8, 2.8, 6.2, (x, y) => fra(y / 1.6) < .3 ? '#8E241E' : undefined);
    for (const s of [-1, 1]){ G.linha([s * 8 - 2, -9.2, 7.4], [s * 8 + 2, -9.2, 7.4], .7, (x) => fra(x / 1.2) < .3 ? METAL4 : METAL2); }
    /* a cruz branca em cima, em relevo */
    const cruz = (x, y, f) => (Math.abs(x) < 1.8 + f && Math.abs(y - 1.8) < 5 + f) || (Math.abs(x) < 5 + f && Math.abs(y - 1.8) < 1.8 + f);
    G.pintar(-6, 6, -4, 8, 11.2, 11.6, (x, y) => cruz(x, y, .5) ? '#7E201A' : undefined);
    G.forma(-5.2, 5.2, -3.4, 7, 11.6, 12.0, (x, y) => cruz(x, y, 0) ? (mancha(x, y, 0, 1.2) < .16 ? '#E4E2D8' : '#F4F2EA') : undefined);
    /* a alça, na parte de trás da tampa */
    for (const s of [-1, 1]){ G.caixa(s * 4.6 - 1, s * 4.6 + 1, -7.4, -5, 11.6, 12.4, METAL2, .4); G.linha([s * 4.6, -6.2, 12], [s * 3.6, -6.2, 13.8], .7, ESC); }
    G.linha([-3.6, -6.2, 13.8], [3.6, -6.2, 13.8], .75, (x, y, z) => Math.abs(x) < 2.4 && fra(x / 1.2) < .35 ? ESC2 : ESC);
    /* o rolo de esparadrapo do lado */
    G.torno(16.2, 3.4, 0, 2.4, 2.9, (x, y, z) => { const d = Math.hypot(x - 16.2, y - 3.4); return d < 1.2 ? undefined : d < 1.65 ? '#B89868' : z > 1.9 ? (fra(d / .8) < .4 ? '#DCD6C2' : '#F1EDDF') : '#E6E1CE'; });
    G.forma(16, 19, 5.6, 9.6, 0, .4, (x, y) => Math.abs(x - 18.5 + (y - 6) * .25) < .9 && y < 9 + mancha(x, 0, 0, .5) * .6 ? '#F1EDDF' : undefined);
    /* a tesoura de ponta redonda na frente */
    for (const s of [-1, 1]){
      const cx = -9.4, cy = 12 + s * 1.5;
      G.torno(cx, cy, 0, .8, 1.5, (x, y) => Math.hypot(x - cx, y - cy) > .65 ? '#2E7BC4' : undefined);
      G.linha([cx + 1.2, cy - s * .4, .4], [-5.2, 12, .4], .45, '#2E7BC4');
      G.linha([-5.2, 12, .5], [.6, 12 - s * 1.25, .5], .55, (x, y, z) => z > .8 ? METAL3 : METAL2, .35);
    }
    G.bola(-5.2, 12, .9, .65, .65, .55, METAL4);
    /* o termômetro */
    G.linha([3.4, 11.8, .75], [11.6, 12.6, .75], .8, (x) => x > 10.6 ? '#2E7BC4' : BRANCO, .65);
    G.linha([11.8, 12.62, .75], [13.2, 12.76, .75], .38, METAL3);
    G.pintar(5.2, 8.6, 11, 13.2, 1.0, 1.7, (x) => x > 5.6 && x < 8.2 && fra(x / .9) < .5 ? '#2F4A30' : '#9CCB8A');
    G.bola(9.7, 12.4, 1.45, .55, .55, .4, '#2E7BC4');
  });

  /* ================================================================ CHÁ DE ERVAS: na garrafa reaproveitada */
  modelo('cha', .35, G => {
    const perfil = [[0, 3.9], [.7, 4.4], [13.6, 4.4], [15.4, 3.7], [17.4, 2.1], [18.6, 1.7], [21.4, 1.7], [21.8, 2.15], [22.6, 2.15]];
    const CHA = ['#9A8328', '#8A7420', '#AC9634'];
    G.torno(0, 0, 0, 22.6, perfil, (x, y, z) => {
      const a = Math.atan2(x, y), brilho = a > -1.12 && a < -.82 && z > 1.2 && z < 15;
      if (z < 14.4) return brilho ? '#D9C468' : z > 13.7 ? '#C9B04A' : z < .7 ? '#6A5818' : tons(CHA, 1.8)(x, y, z);
      return brilho ? '#EAF4E2' : z > 21.6 ? '#A8C4AC' : mancha(x, y, z, 1.4) < .75 ? '#BFD6C0' : '#B0CAB4';
    });
    /* as folhinhas boiando lá dentro, que se vê pelo vidro */
    for (let n = 0; n < 26; n++){
      const a = n * 2.399, z = n % 3 ? 1.4 + (n * .83) % 2.6 : 11.6 + (n * .61) % 2.4, r = 4.35;
      G.pintar(Math.sin(a) * r - .9, Math.sin(a) * r + .9, Math.cos(a) * r - .9, Math.cos(a) * r + .9, z - .5, z + .5, (x, y, pz) => Math.hypot(x - Math.sin(a) * r, y - Math.cos(a) * r, (pz - z) * 1.8) < .85 ? (n % 4 ? '#4E6420' : '#6E8A2C') : undefined);
    }
    /* o rótulo de papel, rasgado nas beiradas */
    G.torno(0, 0, 4.4, 11.9, 4.62, (x, y, z) => {
      const a = Math.atan2(x, y);
      if (z > 11.4 + (mancha(a * 4.6, 0, 0, .7) - .5) * .8 || z < 4.9 + (mancha(a * 4.6, 5, 0, .7) - .5) * .8) return undefined;
      return mancha(x, y, z, 1.3) < .16 ? '#D6C496' : '#E4D7B0';
    });
    G.texto(palavra('CHÁ', 'a'), '#4A2E10', 10.85);
    G.naFrente(['.....g.....', '.gg..g..gg.', 'gllg.g.gllg', '.gllgggllg.', '..gg.g.gg..', '.....g.....', '....ggg....'], {g:'#3F6E28', l:'#6A9A3C'}, 0, 8.05, .35);
    /* a rolha */
    G.torno(0, 0, 22.6, 24.8, [[22.6, 1.55], [24.8, 1.8]], (x, y, z) => { const m = mancha(x, y, z, .45); return m < .18 ? '#8A6436' : m > .86 ? '#D2AA72' : '#B88E56'; });
    /* o barbante no gargalo e a etiqueta pendurada */
    G.torno(0, 0, 19.2, 20.3, 2.05, (x, y, z) => fra(z / .7 + Math.atan2(x, y)) < .4 ? '#8F7A4A' : '#C2A877', .5);
    G.caminho([[.6, 2.0, 19.6], [2.0, 3.4, 18.2], [2.8, 4.8, 16.4]], .2, '#C2A877');
    G.forma(1.4, 4.8, 4.6, 5.3, 12.6, 16.6, (x, y, z) => {
      const u = x - 3.1, w = z - 14.6;
      if (Math.abs(u) > 1.5 || Math.abs(w) > 1.9 || w > 1.9 - Math.max(0, Math.abs(u) - .5) * .8 || y > 5.1) return undefined;
      if (Math.hypot(u, w - 1.2) < .35) return '#6A4A28';
      return Math.hypot(u * 1.5, (w + .4) - u * .4) < .9 ? (Math.abs(w + .4 - u * .4) < .2 ? '#2E5A1E' : '#5C9A3C') : '#C9A872';
    });
    G.bola(0, 2.2, 19.7, .6, .55, .5, '#A68E5A');
    /* o maço de ervas amarrado, do lado */
    const talos = [[[5.6, 3.6, .3], [8.2, .4, .8], [11.6, -3.2, .5]], [[5.2, 2.4, .3], [8.0, .3, 1.1], [12.4, -1.4, .6]], [[6.4, 4.2, .3], [8.3, .5, .7], [9.8, -4.4, .5]]];
    for (const t of talos) G.caminho(t, .26, '#4E7A2A');
    for (const [de, ate, larg] of [[[10.2, -1.9, 1.0], [14.0, -3.8, 1.0], 1.0], [[10.4, -1.2, 1.2], [13.8, .4, 1.4], .95], [[9.2, -2.6, .8], [9.4, -6.2, .8], .9], [[9.6, -.8, 1.2], [12.2, 2.2, 1.2], .8], [[11.2, -2.8, .6], [12.0, -5.8, .6], .75]]) G.folha(de, ate, larg, '#4E8A34', '#7AB04A');
    for (const s of [-1, 0, 1]) G.linha([7.6 + s * .3, .1 + s * .3, .4], [8.7 + s * .3, .9 + s * .3, 1.3], .3, '#C2A877');
    /* as florzinhas */
    for (const [cx, cy, r] of [[6.4, 5.4, 1.5], [9.4, 3.8, 1.3], [-6.6, 2.8, 1.4], [-5.4, 5.2, 1.0]]){
      G.forma(cx - r, cx + r, cy - r, cy + r, 0, .35, (x, y) => { const d = Math.hypot(x - cx, y - cy), a = Math.atan2(x - cx, y - cy); return d <= r * (.62 + .38 * Math.abs(Math.cos(a * 4))) ? (mancha(x, y, 0, .5) < .2 ? '#DEDCCC' : '#F6F4E8') : undefined; });
      G.bola(cx, cy, .45, r * .38, r * .38, .5, (x, y, z) => mancha(x, y, z, .3) < .3 ? '#D9A012' : '#F2C21E');
    }
    G.folha([-5.6, -.6, .4], [-9.4, -2.4, .5], 1.2, '#3F7A2E', '#6AA044');
  });
})();
