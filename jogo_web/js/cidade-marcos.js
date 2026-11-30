/* PONTOS DE REFERÊNCIA: a Catedral e o Mercado Municipal, em blocos.
   Feitos olhando as fotos que ele mandou (só como referência visual): nenhuma imagem ou textura foi copiada e o brasão
   da cidade não foi reproduzido (no lugar há um escudo simples). As medidas são aproximadas, no tamanho do jogo.
   A frente é o lado -z. Quem olha para a frente vê +x à esquerda. Carregado depois de cidade-predios.js. */
(() => {
  if (typeof Construcoes !== 'object' || !Construcoes.cidade) return;
  const {bloco, firme} = Construcoes.interno;
  const {letreiro, por, toldo, registrar} = Construcoes.cidade;
  const {ESTILOS, MOVEIS} = Construcoes;
  const um = (r, l) => l[r() * l.length | 0];

  /* ---------------------------------------------------------------- formas redondas feitas de fatias que não se sobrepõem */
  /* um disco deitado, em fatias ao longo de z. so = 'frente' (z menor), 'fundo' (z maior) ou null */
  function disco(B, cx, cz, R, ya, yb, cor, camada = 'base', passo = .32, so = null){
    const n = Math.max(2, Math.round(2 * R / passo)), p = 2 * R / n;
    for (let i = 0; i < n; i++){
      const z0 = cz - R + i * p, m = z0 + p / 2 - cz; if (so === 'frente' && m > 0 || so === 'fundo' && m < 0) continue;
      const h = Math.sqrt(Math.max(0, R * R - m * m)); if (h > .06) bloco(B, cx - h, cx + h, ya, yb, z0, z0 + p, cor, camada);
    }
  }
  /* uma cúpula de camadas, com as nervuras */
  function cupula(B, cx, cz, R, y, alto, cor, nervura, camada, so = null, camadas = 12){
    for (let i = 0; i < camadas; i++){
      const r = R * Math.cos(i / camadas * Math.PI / 2 * .93), ya = y + alto * Math.sin(i / camadas * Math.PI / 2), yb = y + alto * Math.sin((i + 1) / camadas * Math.PI / 2);
      disco(B, cx, cz, r, ya, yb, cor, camada, .28, so);
      if (nervura) for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4 + Math.PI / 8, x = cx + Math.sin(a) * (r - .02), z = cz + Math.cos(a) * (r - .02); if (so === 'fundo' && z < cz - .1) continue; bloco(B, x - .13, x + .13, ya + .01, yb + .03, z - .13, z + .13, nervura, camada); }
    }
  }
  /* um plano de parede. eixo 'x' = corre em x, na face z = linha; fora = para que lado sai (-1 ou 1). d = distância para fora */
  const plano = (B, eixo, linha, fora, camada = 'base') => (u0, u1, ya, yb, d0, d1, cor, cam = camada) => {
    const a = linha + fora * d0, b = linha + fora * d1, m0 = Math.min(a, b), m1 = Math.max(a, b);
    if (eixo === 'x') bloco(B, u0, u1, ya, yb, m0, m1, cor, cam); else bloco(B, m0, m1, ya, yb, u0, u1, cor, cam);
  };
  /* um arco cheio: reto embaixo e meia-volta em cima */
  function arco(P, c, y, w, h, d0, d1, cor, passo = .11){
    const R = w / 2, reto = Math.max(0, h - R);
    P(c - R, c + R, y, y + reto, d0, d1, cor);
    const n = Math.max(2, Math.round(R / passo));
    for (let i = 0; i < n; i++){ const a = i / n * R, b = (i + 1) / n * R, meia = Math.sqrt(Math.max(0, R * R - ((a + b) / 2) ** 2)); P(c - meia, c + meia, y + reto + a, y + reto + b, d0, d1, cor); }
  }
  function janelaArco(P, c, y, w, h, vidro, moldura, colunas = false){
    arco(P, c, y - .02, w + .26, h + .16, 0, .05, moldura);
    arco(P, c, y, w, h, .05, .072, vidro);
    P(c - .025, c + .025, y, y + h - w / 2, .072, .09, moldura); P(c - w / 2, c + w / 2, y + h - w / 2 - .03, y + h - w / 2 + .03, .073, .092, moldura);
    P(c - w / 2 - .2, c + w / 2 + .2, y - .14, y - .02, 0, .12, moldura);
    if (colunas) for (const s of [-1, 1]){ const u = c + s * (w / 2 + .2); P(u - .06, u + .06, y, y + h - w / 2, .05, .13, moldura); P(u - .1, u + .1, y + h - w / 2, y + h - w / 2 + .12, .05, .16, moldura); }
  }
  const VITRAL = ['#B8352C', '#2E5C99', '#C9A23A', '#3F8A5A', '#7A4A8A', '#C9793A', '#5FA8C8'];
  function vitral(P, r, c, y, w, h, moldura){
    arco(P, c, y - .02, w + .28, h + .18, 0, .05, moldura); arco(P, c, y, w, h, .05, .066, '#26323C');
    const lado = .2;
    for (let u = c - w / 2 + .05; u < c + w / 2 - lado; u += lado + .03) for (let v = y + .08; v < y + h - w / 2 + .05; v += lado + .05) P(u, u + lado, v, v + lado, .066, .078, um(r, VITRAL));
    P(c - .02, c + .02, y, y + h - .05, .078, .092, '#3A3D45'); for (const q of [.34, .66]) P(c - w / 2, c + w / 2, y + h * q - .02, y + h * q + .02, .079, .093, '#3A3D45');
    P(c - w / 2 - .18, c + w / 2 + .18, y - .14, y - .02, 0, .12, moldura);
  }
  function roda(P, c, y, R, d0, d1, cor, passo = .13){
    const n = Math.max(3, Math.round(2 * R / passo)), p = 2 * R / n;
    for (let i = 0; i < n; i++){ const v = -R + i * p, m = v + p / 2, h = Math.sqrt(Math.max(0, R * R - m * m)); if (h > .04) P(c - h, c + h, y + v, y + v + p, d0, d1, cor); }
  }
  function rosacea(P, c, y, R, moldura){
    roda(P, c, y, R + .22, 0, .08, moldura); roda(P, c, y, R, .08, .1, '#6E5A66'); roda(P, c, y, R - .16, .1, .112, '#241F2A');
    for (let k = 0; k < 12; k++){ const a = k * Math.PI / 6, cs = Math.cos(a), sn = Math.sin(a);
      for (let q = .3; q < R - .24; q += .13) P(c + cs * q - .045, c + cs * q + .045, y + sn * q - .045, y + sn * q + .045, .112, .128 + (k % 2) * .002, moldura);
      const q = R - .36, px = c + Math.cos(a + .26) * q, py = y + Math.sin(a + .26) * q; P(px - .09, px + .09, py - .09, py + .09, .112, .122, VITRAL[k % VITRAL.length]); }
    roda(P, c, y, .3, .13, .15, moldura); roda(P, c, y, .13, .15, .162, '#C9A23A');
  }
  function relogio(P, c, y){
    roda(P, c, y, .78, .04, .1, '#7A6A4A'); roda(P, c, y, .64, .1, .118, '#F4F1E6');
    for (let k = 0; k < 12; k++){ const a = k * Math.PI / 6; P(c + Math.cos(a) * .5 - .035, c + Math.cos(a) * .5 + .035, y + Math.sin(a) * .5 - .035, y + Math.sin(a) * .5 + .035, .118, .128, '#26262A'); }
    P(c - .03, c + .03, y - .02, y + .44, .129, .14, '#17171A'); P(c - .3, c + .03, y - .03, y + .03, .141, .15, '#17171A'); P(c - .06, c + .06, y - .06, y + .06, .15, .162, '#C9A23A');
  }
  const cruzNoAlto = (B, x, y, z, alto, camada, cor = '#E8E2CC') => { bloco(B, x - .06, x + .06, y, y + alto, z - .06, z + .06, cor, camada); bloco(B, x - alto * .28, x + alto * .28, y + alto * .6, y + alto * .6 + .11, z - .055, z + .055, cor, camada); };
  /* uma parede grossa com portas em arco: sai em tiras de 20 cm. eixo 'x' corre em x; a espessura vai de l0 a l1 */
  function paredeComArcos(B, eixo, l0, l1, a, b, ytopo, aberturas, cor, camada = 'base', solida = true){
    const passo = .2, n = Math.ceil((b - a) / passo - 1e-6), p = (b - a) / n;
    let ini = a, base = null;
    const solta = fim => { if (base === null || fim - ini < .01) return; const [x0, x1, z0, z1] = eixo === 'x' ? [ini, fim, l0, l1] : [l0, l1, ini, fim]; bloco(B, x0, x1, base, ytopo, z0, z1, cor, camada); if (solida) firme(B, x0, x1, base, ytopo, z0, z1, 'é a parede'); };
    for (let i = 0; i < n; i++){
      const u = a + (i + .5) * p; let h = 0;
      for (const o of aberturas){ const R = o.w / 2, d = u - o.c; if (Math.abs(d) < R) h = Math.max(h, o.h - R + Math.sqrt(R * R - d * d)); }
      h = Math.round(h * 20) / 20;
      if (h !== base){ solta(a + i * p); ini = a + i * p; base = h; }
    }
    solta(b);
  }

  /* ================================================================ A CATEDRAL ================================================ */
  const CT = {parede:'#E7E5DB', sombra:'#D4D2C6', friso:'#B4C6D4', moldura:'#F2F0E8', pedra:'#9A7150', pedra2:'#86603F', pedra3:'#AE8560', cupula:'#37302E', nervura:'#4C423D', telha:'#C6BFAA', telha2:'#B2AB96', agulha:'#DCDCD4', porta:'#5E3B26', vidro:'#2B3742'};
  ESTILOS.catedral = {parede:CT.parede, base:CT.pedra, relevo:'nada', teto:'laje', telha:CT.telha, telha2:CT.telha2};
  /* a base de pedra rústica numa face */
  function pedras(B, r, eixo, linha, fora, a, b, alto = 1.25){
    const P = plano(B, eixo, linha, fora);
    for (let y = 0, i = 0; y < alto - .05; y += .31, i++) for (let u = a + (i % 2) * .2; u < b - .08; ){ const w = Math.min(b - u, .34 + r() * .38); P(u + .012, u + w - .012, y + .012, y + .3, 0, .07 + r() * .06, um(r, [CT.pedra, CT.pedra2, CT.pedra3])); u += w; }
    P(a, b, alto, alto + .12, 0, .17, CT.moldura);
  }
  /* o friso com dentilhões */
  function cornija(B, eixo, linha, fora, a, b, y, camada = 'base'){
    const P = plano(B, eixo, linha, fora, camada);
    P(a, b, y, y + .2, 0, .2, CT.friso); P(a - .04, b + .04, y + .2, y + .3, 0, .27, CT.moldura);
    for (let u = a + .1; u < b - .15; u += .36) P(u, u + .16, y - .16, y, 0, .12, CT.moldura);
  }
  function pinaculo(B, x, y, z, camada){
    bloco(B, x - .2, x + .2, y, y + .5, z - .2, z + .2, CT.moldura, camada); bloco(B, x - .24, x + .24, y + .5, y + .58, z - .24, z + .24, CT.friso, camada);
    for (let i = 0; i < 5; i++){ const m = .17 - i * .031; bloco(B, x - m, x + m, y + .58 + i * .22, y + .58 + (i + 1) * .22, z - m, z + m, CT.agulha, camada); }
  }
  function torre(B, r, cx, cz){
    const ESTAGIOS = [{de:0, ate:6.4, m:2.2}, {de:6.4, ate:11.6, m:2.08}, {de:11.6, ate:14.8, m:1.96}, {de:14.8, ate:19.6, m:1.78}, {de:19.6, ate:23, m:1.42}];
    ESTAGIOS.forEach((s, i) => {
      const cam = s.de > 4 ? 'teto' : 'base', m = s.m;
      bloco(B, cx - m, cx + m, s.de, s.ate, cz - m, cz + m, CT.parede, cam);
      /* as quinas e a cornija */
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bloco(B, cx + sx * m - .2, cx + sx * m + .2, s.de, s.ate - .001, cz + sz * m - .2, cz + sz * m + .2, CT.moldura, cam);
      bloco(B, cx - m - .26, cx + m + .26, s.ate - .12, s.ate + .12, cz - m - .26, cz + m + .26, CT.friso, cam); bloco(B, cx - m - .34, cx + m + .34, s.ate + .12, s.ate + .22, cz - m - .34, cz + m + .34, CT.moldura, cam);
      if (i >= 2) for (const sx of [-1, 1]) for (const sz of [-1, 1]) pinaculo(B, cx + sx * (m + .06), s.ate + .22, cz + sz * (m + .06), 'teto');
      for (const [eixo, linha, fora, c] of [['x', cz - m, -1, cx], ['x', cz + m, 1, cx], ['z', cx - m, -1, cz], ['z', cx + m, 1, cz]]){
        const P = plano(B, eixo, linha, fora, cam);
        for (let u = c - m + .5; u < c + m - .55; u += .36) P(u, u + .16, s.ate - .32, s.ate - .14, 0, .13, CT.moldura);      /* dentilhões */
        if (i === 0){ janelaArco(P, c, 2.3, .95, 2.5, CT.vidro, CT.moldura, true); }
        if (i === 1) for (const q of [-.5, .5]) janelaArco(P, c + q, 7.4, .66, 2.7, CT.vidro, CT.moldura, true);
        if (i === 2){ relogio(P, c, 13.15); for (const q of [-1, 1]) P(c + q * 1.12 - .08, c + q * 1.12 + .08, 12.1, 14.3, 0, .1, CT.friso); }
        if (i === 3) for (const q of [-.5, .5]){ janelaArco(P, c + q, 15.7, .68, 3.1, '#1D2228', CT.moldura, true); for (let y = 16; y < 18.2; y += .3) P(c + q - .3, c + q + .3, y, y + .1, .093, .11, CT.friso); }
        if (i === 4) janelaArco(P, c, 20.2, .8, 2.1, '#1D2228', CT.moldura, true);
        if (i === 4){ for (let k = 0; k < 5; k++){ const w = .62 - k * .125; P(c - w, c + w, 23.22 + k * .2, 23.22 + (k + 1) * .2, .0, .12 + k * .001, CT.moldura); } }
      }
    });
    /* a agulha */
    let y = 23.22; for (let i = 0; i < 16; i++){ const m = 1.3 * Math.pow(1 - i / 16.6, 1.05); bloco(B, cx - m, cx + m, y, y + .4, cz - m, cz + m, i % 4 === 3 ? CT.friso : CT.agulha, 'teto'); y += .4; }
    bloco(B, cx - .14, cx + .14, y, y + .28, cz - .14, cz + .14, '#C9A23A', 'teto'); cruzNoAlto(B, cx, y + .28, cz, 1.3, 'teto');
    firme(B, cx - 2.2, cx + 2.2, 0, 6.4, cz - 2.2, cz + 2.2, 'é a torre');
    pedras(B, r, 'x', cz - 2.2, -1, cx - 2.2, cx + 2.2); pedras(B, r, 'z', cx + (cx < 0 ? -2.2 : 2.2), cx < 0 ? -1 : 1, cz - 2.2, cz + 2.2);
  }
  function catedral(B, r){
    const FZ = -16.6;                                                        /* a face da fachada do meio, um pouco para dentro das torres */
    for (const cx of [-6.8, 6.8]) torre(B, r, cx, -14.8);
    /* ---- a fachada do meio: três portais em arco, a rosácea e o frontão */
    const PORTAIS = [{c:0, w:2.5, h:4.5}, {c:-2.95, w:1.55, h:3.55}, {c:2.95, w:1.55, h:3.55}];
    paredeComArcos(B, 'x', FZ, FZ + .45, -4.6, 4.6, 11.4, PORTAIS, CT.parede);
    const F = plano(B, 'x', FZ, -1);
    for (const o of PORTAIS){
      /* as arquivoltas, as colunas, o frontãozinho e as folhas das portas abertas */
      const R = o.w / 2, reto = o.h - R;
      for (const [k, cor, d] of [[.16, CT.moldura, .3], [.34, CT.friso, .2], [.52, CT.moldura, .1]]) for (let i = 0; i <= 18; i++){ const a = i / 18 * Math.PI, u = o.c + Math.cos(a) * (R + k), v = reto + Math.sin(a) * (R + k); F(u - .1, u + .1, v - .1, v + .1, 0, d + (i % 2) * .004, cor); }
      for (const s of [-1, 1]) for (const [k, d] of [[.16, .3], [.34, .2], [.52, .1]]){ const u = o.c + s * (R + k); F(u - .09, u + .09, .24, reto, 0, d + .001, CT.moldura); F(u - .13, u + .13, reto - .16, reto, 0, d + .06, CT.friso); F(u - .13, u + .13, .24, .5, 0, d + .06, CT.pedra3); }
      const base = o.h + .55, meia = R + .75, alt = o.c ? 1.1 : 1.6;
      for (let i = 0; i < 9; i++){ const w = meia * (1 - i / 9); F(o.c - w, o.c + w, base + i * alt / 9, base + (i + 1) * alt / 9, 0, .14, i % 2 ? CT.moldura : CT.sombra); for (const s of [-1, 1]) F(o.c + s * w - .08, o.c + s * w + .08, base + i * alt / 9, base + (i + 1) * alt / 9 + .06, 0, .24, CT.friso); }
      F(o.c - .06, o.c + .06, base + alt, base + alt + .55, .02, .16, CT.moldura); F(o.c - .2, o.c + .2, base + alt + .3, base + alt + .4, .03, .15, CT.moldura);
      for (const s of [-1, 1]){ const x = o.c + s * (R - .09); bloco(B, x - .06, x + .06, .14, reto - .1, FZ + .46, FZ + .46 + R * .8, CT.porta, 'base'); for (let y = .5; y < reto - .5; y += .65) bloco(B, x - .075, x + .075, y, y + .4, FZ + .52, FZ + .4 + R * .75, '#74492F', 'base'); }
    }
    roda(F, 0, 5.7, .42, .02, .09, CT.friso); roda(F, 0, 5.7, .22, .09, .12, '#C9A23A');                       /* o medalhão sobre a porta */
    cornija(B, 'x', FZ, -1, -4.6, 4.6, 6.75);
    rosacea(F, 0, 8.75, 1.32, CT.moldura);
    for (const u of [-3.05, 3.05]) janelaArco(F, u, 7.55, .78, 2.55, CT.vidro, CT.moldura, true);
    for (const u of [-4.2, -1.95, 1.95, 4.2]) F(u - .13, u + .13, 7.05, 10.6, 0, .13, CT.friso);
    cornija(B, 'x', FZ, -1, -4.6, 4.6, 10.7);
    /* o frontão com a fileira de arquinhos subindo (acesos à noite, como na foto) */
    for (let i = 0; i < 16; i++){
      const w = 4.65 * (1 - i / 16.6), y = 11.4 + i * .3;
      bloco(B, -w, w, y, y + .3, FZ, FZ + .45, CT.parede, 'teto');
      for (const s of [-1, 1]){ F(s * w - .16, s * w + .16, y + .02, y + .34, .02, .3 + (s > 0 ? .002 : 0), CT.friso, 'teto'); if (i % 2 === 0) F(s * w - .1, s * w + .1, y + .34, y + .55, .04, .2, CT.moldura, 'teto'); }
    }
    const T_ = plano(B, 'x', FZ, -1, 'teto');
    for (let i = -4; i <= 4; i++){ const u = i * .72, y = 11.62 + (4 - Math.abs(i)) * .5; arco(T_, u, y, .54, 1.05, 0, .1, CT.moldura); arco(T_, u, y + .06, .34, .84, .1, .115, '#F0DD9A'); T_(u - .05, u + .05, y + .06, y + .52, .115, .135, CT.sombra); T_(u - .34, u + .34, y - .1, y, 0, .2, CT.friso); }
    cruzNoAlto(B, 0, 16.2, FZ + .2, 1.5, 'teto');
    /* os degraus da entrada */
    for (let i = 0; i < 2; i++){ bloco(B, -5.4 + i * .2, 5.4 - i * .2, i * .12, (i + 1) * .12, FZ - 1.5 + i * .5, FZ - .001, i ? '#B9B4A6' : '#A8A394', 'base'); firme(B, -5.4 + i * .2, 5.4 - i * .2, 0, (i + 1) * .12, FZ - 1.5 + i * .5, FZ - .6 + i * .2, 'é o degrau'); }

    /* ---- as naves laterais (do fundo das torres até o transepto) */
    for (const s of [-1, 1]){
      const xf = s * 7.2, x0 = Math.min(xf, xf - s * .4), x1 = Math.max(xf, xf - s * .4);
      bloco(B, x0, x1, 0, 7.4, -12.6, 1, CT.parede); firme(B, x0, x1, 0, 7.4, -12.6, 1);
      const L = plano(B, 'z', xf, s), Li = plano(B, 'z', xf - s * .4, -s);
      pedras(B, r, 'z', xf, s, -12.6, -3.6); pedras(B, r, 'z', xf, s, .6, 1);
      for (const z of [-10.9, -8.2, -5.5]){ vitral(L, r, z, 2.35, 1.05, 3.5, CT.moldura); vitral(Li, r, z, 2.35, 1.05, 3.5, CT.moldura); }
      for (const z of [-12.35, -9.55, -6.85, -4.15]){ L(z - .22, z + .22, 1.37, 7.1, 0, .2, CT.sombra); L(z - .27, z + .27, 6.8, 7.1, 0, .26, CT.moldura); }
      cornija(B, 'z', xf, s, -12.6, -3.7, 7.1);
      /* a capelinha redonda do lado, com a cupulazinha escura */
      const cx = s * 7.2, cz = -1.5;
      for (let i = 0; i < 12; i++){ const z = cz - 2.1 + i * .35, m = z + .175 - cz, h = Math.sqrt(Math.max(0, 4.41 - m * m)); if (h < .1) continue; const [a, b] = s > 0 ? [cx, cx + h] : [cx - h, cx]; bloco(B, a, b, 0, 1.3, z, z + .35, um(r, [CT.pedra, CT.pedra2]), 'base'); bloco(B, a + (s > 0 ? 0 : .06), b - (s > 0 ? .06 : 0), 1.3, 5.9, z + .001, z + .349, CT.parede, 'base'); bloco(B, a - (s < 0 ? .08 : 0), b + (s > 0 ? .08 : 0), 5.9, 6.15, z - .002, z + .352, CT.friso, 'base'); }
      firme(B, Math.min(cx, cx + s * 2), Math.max(cx, cx + s * 2), 0, 6.15, cz - 1.8, cz + 1.8, 'é a capela');
      for (let k = 0; k < 7; k++){ const R = 2.05 * Math.cos(k / 7 * 1.45); for (let i = 0; i < 12; i++){ const z = cz - R + i * 2 * R / 12, m = z + R / 12 - cz, h = Math.sqrt(Math.max(0, R * R - m * m)); if (h < .1) continue; bloco(B, s > 0 ? cx : cx - h, s > 0 ? cx + h : cx, 6.15 + k * .24, 6.15 + (k + 1) * .24, z, z + R / 6, CT.cupula, 'teto'); } }
      const C = plano(B, 'z', cx + s * 2.09, s);
      janelaArco(C, cz, 2.5, .62, 2.1, '#5A4A2E', CT.moldura);
      /* o telhado da nave lateral, descendo de dentro para fora */
      for (let i = 0; i < 7; i++){ const a = 4.6 + i * .4, b = a + .4, y = 8.9 - i * .22; bloco(B, Math.min(s * a, s * (b + (i === 6 ? .18 : 0))), Math.max(s * a, s * (b + (i === 6 ? .18 : 0))), y - .22, y, -12.6, 1, i % 2 ? CT.telha : CT.telha2, 'teto'); }
      /* a arcada de dentro, entre a nave do meio e a lateral, e a parede alta com as janelas */
      const ax = s * 4.35, vaos = [-10.5, -7.5, -4.5, -1.5].map(c => ({c, w:2.45, h:5.5}));
      paredeComArcos(B, 'z', ax - .25, ax + .25, -12.6, .2, 8.9, vaos, CT.sombra);
      for (const z of [-12.2, -9, -6, -3, -.1]) for (const f of [-1, 1]){ const P = plano(B, 'z', ax + f * .25, f); P(z - .2, z + .2, .02, 4.1, 0, .14, CT.parede); P(z - .32, z + .32, .02, .45, 0, .2, CT.pedra3); P(z - .34, z + .34, 4.1, 4.36, 0, .22, '#C9A23A'); P(z - .14, z + .14, 4.36, 8.7, 0, .09, CT.moldura); }
      bloco(B, ax - .25, ax + .25, 8.9, 11.4, -12.6, 1, CT.parede, 'teto');
      const A = plano(B, 'z', ax + s * .25, s, 'teto');
      for (const z of [-10.9, -9.1, -7.6, -5.8, -4.3, -2.5, -1]) vitral(A, r, z, 9.35, .62, 1.55, CT.moldura);
      cornija(B, 'z', ax + s * .25, s, -12.6, 1, 11.15, 'teto');
    }
    /* ---- o transepto: os braços da cruz, com porta lateral, rosácea e frontão */
    for (const s of [-1, 1]){
      const xf = s * 9, x0 = Math.min(xf, xf - s * .45), x1 = Math.max(xf, xf - s * .45);
      paredeComArcos(B, 'z', x0, x1, 1, 8, 9.6, [{c:4.5, w:1.7, h:3.5}], CT.parede);
      for (const z of [1, 7.6]){ bloco(B, Math.min(s * 7.2, s * 8.55), Math.max(s * 7.2, s * 8.55), 0, 9.6, z, z + .4, CT.parede); firme(B, Math.min(s * 7.2, s * 8.55), Math.max(s * 7.2, s * 8.55), 0, 9.6, z, z + .4); }
      pedras(B, r, 'z', xf, s, 1, 3.2); pedras(B, r, 'z', xf, s, 5.8, 8);
      const L = plano(B, 'z', xf, s);
      for (const [k, cor, d] of [[.14, CT.moldura, .26], [.32, CT.friso, .16]]) for (let i = 0; i <= 14; i++){ const a = i / 14 * Math.PI, u = 4.5 + Math.cos(a) * (.85 + k), v = 2.65 + Math.sin(a) * (.85 + k); L(u - .09, u + .09, v - .09, v + .09, 0, d + (i % 2) * .004, cor); }
      for (const z of [2.2, 6.8]){ vitral(L, r, z, 2.6, .72, 2.6, CT.moldura); L(z - .75 * Math.sign(z - 4.5) - .13, z - .75 * Math.sign(z - 4.5) + .13, 1.37, 9.4, 0, .16, CT.sombra); }
      rosacea(L, 4.5, 6.85, 1.15, CT.moldura);
      cornija(B, 'z', xf, s, 1, 8, 9.1);
      for (let i = 0; i < 10; i++){ const w = 3.6 * (1 - i / 10.5), y = 9.6 + i * .3; bloco(B, x0, x1, y, y + .3, 4.5 - w, 4.5 + w, CT.parede, 'teto'); for (const q of [-1, 1]) L(4.5 + q * w - .14, 4.5 + q * w + .14, y + .02, y + .34, 0, .22 + (q > 0 ? .002 : 0), CT.friso, 'teto');
        bloco(B, Math.min(s * 4.6, s * 8.55), Math.max(s * 4.6, s * 8.55), y, y + .3, 4.5 - w - .02, 4.5 + w + .02, i % 2 ? CT.telha : CT.telha2, 'teto'); }
      cruzNoAlto(B, s * 8.75, 12.6, 4.5, 1, 'teto');
      /* o corrimão da porta lateral */
      for (const z of [3.35, 5.65]){ for (let k = 0; k < 5; k++) bloco(B, s * (9.25 + k * .22) - .03, s * (9.25 + k * .22) + .03, 0, .95 - k * .08, z - .03, z + .03, '#26262A', 'base'); bloco(B, Math.min(s * 9.2, s * 10.2), Math.max(s * 9.2, s * 10.2), .93, .99, z - .045, z + .045, '#26262A', 'base'); }
    }
    /* o telhado da nave do meio */
    for (let i = 0; i < 9; i++){ const w = 4.9 * (1 - i / 9.6), y = 11.4 + i * .28; bloco(B, -w, w, y, y + .28, -16.15, .3, i % 2 ? CT.telha : CT.telha2, 'teto'); }
    /* ---- a cúpula sobre o cruzeiro: tambor com óculos, cúpula escura e lanternim */
    const dz = 4.5;
    bloco(B, -4.75, 4.75, 11.4, 12.2, dz - 4.3, dz + 4.3, CT.parede, 'teto'); bloco(B, -4.85, 4.85, 12.2, 12.42, dz - 4.4, dz + 4.4, CT.friso, 'teto');
    disco(B, 0, dz, 4.15, 12.42, 15.4, CT.parede, 'teto', .3); disco(B, 0, dz, 4.38, 15.4, 15.62, CT.friso, 'teto', .3); disco(B, 0, dz, 4.5, 15.62, 15.78, CT.moldura, 'teto', .3);
    for (let k = 0; k < 8; k++){
      const a = k * Math.PI / 4, sx = Math.sin(a), sz = Math.cos(a), reto = k % 2 === 0;
      if (reto){ const eixo = Math.abs(sz) > .5 ? 'x' : 'z', P = plano(B, eixo, eixo === 'x' ? dz + sz * 4.17 : sx * 4.17, eixo === 'x' ? Math.sign(sz) : Math.sign(sx), 'teto'), c = eixo === 'x' ? 0 : dz; roda(P, c, 13.95, .66, 0, .12, CT.moldura); roda(P, c, 13.95, .46, .12, .14, '#2B3742'); P(c - .03, c + .03, 13.5, 14.4, .14, .155, CT.moldura); P(c - .45, c + .45, 13.92, 13.98, .141, .156, CT.moldura); }
      else { const x = sx * 4.12, z = dz + sz * 4.12; bloco(B, x - .46, x + .46, 13.3, 14.6, z - .46, z + .46, CT.moldura, 'teto'); bloco(B, x + sx * .3 - .26, x + sx * .3 + .26, 13.5, 14.4, z + sz * .3 - .26, z + sz * .3 + .26, '#2B3742', 'teto'); }
      const x = Math.sin(a + Math.PI / 8) * 4.2, z = dz + Math.cos(a + Math.PI / 8) * 4.2; bloco(B, x - .2, x + .2, 12.42, 15.39, z - .2, z + .2, CT.moldura, 'teto');
    }
    /* as paredes que sustentam o tambor, e o corpo alto do presbitério até a capela-mor */
    for (const s of [-1, 1]){
      bloco(B, Math.min(s * 4.35, s * 4.72), Math.max(s * 4.35, s * 4.72), 8.9, 11.399, .3, 8.79, CT.parede, 'teto');
      bloco(B, Math.min(s * 3.95, s * 4.34), Math.max(s * 3.95, s * 4.34), 6.4, 9.8, 8.8, 11.9, CT.parede, 'teto');
      const L = plano(B, 'z', s * 4.34, s, 'teto'); for (const z of [9.6, 10.9]) janelaArco(L, z, 7.5, .55, 1.6, CT.vidro, CT.moldura);
      cornija(B, 'z', s * 4.34, s, 8.8, 11.6, 9.55, 'teto');
    }
    bloco(B, -4.34, 4.34, 8.9, 11.399, 8.4, 8.79, CT.parede, 'teto');
    for (let i = 0; i < 4; i++){ const w = 4.55 - i * 1.05; bloco(B, -w, w, 9.8 + i * .24, 10.04 + i * .24, 8.8, 11.95 - i * .002, i % 2 ? CT.telha : CT.telha2, 'teto'); }
    cupula(B, 0, dz, 4.05, 15.78, 4.5, CT.cupula, CT.nervura, 'teto', null, 14);
    disco(B, 0, dz, 1.35, 20.15, 20.45, CT.moldura, 'teto', .22);
    disco(B, 0, dz, .62, 20.45, 22.1, '#F4E9B8', 'teto', .18);
    for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4, x = Math.sin(a) * .92, z = dz + Math.cos(a) * .92; bloco(B, x - .11, x + .11, 20.45, 22.1, z - .11, z + .11, CT.moldura, 'teto'); }
    disco(B, 0, dz, 1.18, 22.1, 22.35, CT.moldura, 'teto', .2); cupula(B, 0, dz, 1.02, 22.35, 1.05, CT.agulha, null, 'teto', null, 5);
    bloco(B, -.16, .16, 23.4, 23.68, dz - .16, dz + .16, '#C9A23A', 'teto'); cruzNoAlto(B, 0, 23.68, dz, 1.35, 'teto');

    /* ---- a capela-mor redonda, com a meia cúpula clara, e o anexo dos fundos em dois pavimentos */
    const az = 11.6, RA = 4.4;
    for (let i = 0; i < 40; i++){
      const x = -RA + i * (2 * RA / 40), p = 2 * RA / 40, m = x + p / 2, fora = Math.sqrt(Math.max(0, RA * RA - m * m)), dentro = Math.sqrt(Math.max(0, (RA - .45) ** 2 - m * m));
      if (fora < .1) continue;
      bloco(B, x, x + p, 0, 6.6, az + dentro, az + fora, CT.parede, 'base'); firme(B, x, x + p, 0, 6.6, az + dentro, az + fora, 'é a capela-mor');
      bloco(B, x, x + p, 6.6, 9.8, az + dentro, az + fora, CT.parede, 'teto'); bloco(B, x, x + p, 9.8, 10.05, az + dentro - .02, az + fora + .16, CT.friso, 'teto'); bloco(B, x, x + p, 10.05, 10.2, az + dentro - .021, az + fora + .24, CT.moldura, 'teto');
    }
    cupula(B, 0, az, RA - .25, 10.2, 2.5, '#B9CBD6', '#A3B6C2', 'teto', 'fundo', 8);
    for (const a of [-1.15, -.58, 0, .58, 1.15]){ const x = Math.sin(a) * (RA + .02), z = az + Math.cos(a) * (RA + .02); bloco(B, x - .34, x + .34, 8.55, 9.4, z - .22, z + .16, CT.moldura, 'teto'); bloco(B, x - .2, x + .2, 8.7, 9.25, z - .16, z + .22, '#2B3742', 'teto'); }
    paredeComArcos(B, 'x', 16.6, 17, -7.2, 7.2, 6.4, [], CT.parede);
    for (const s of [-1, 1]){ bloco(B, Math.min(s * 6.8, s * 7.2), Math.max(s * 6.8, s * 7.2), 0, 6.4, 8, 16.6, CT.parede); firme(B, Math.min(s * 6.8, s * 7.2), Math.max(s * 6.8, s * 7.2), 0, 6.4, 8, 16.6);
      firme(B, Math.min(s * 4.5, s * 6.8), Math.max(s * 4.5, s * 6.8), 0, 6.4, 11.6, 16.6, 'é a sacristia');
      bloco(B, Math.min(s * 4.5, s * 6.8), Math.max(s * 4.5, s * 6.8), 0, 3, 11.6, 11.75, CT.sombra);
      pedras(B, r, 'z', s * 7.2, s, 8, 17, 1.35); const L = plano(B, 'z', s * 7.2, s);
      for (const z of [9.5, 12.4, 15.2]) for (const [y, h] of [[1.9, 1.7], [4.25, 1.5]]) for (const q of [-.34, .34]) janelaArco(L, z + q, y, .48, h, CT.vidro, CT.moldura);
      for (const z of [8.15, 10.95, 13.8, 16.75]) L(z - .15, z + .15, 1.47, 6.1, 0, .14, CT.friso);
      cornija(B, 'z', s * 7.2, s, 8, 17, 6.15); }
    const Z = plano(B, 'x', 17, 1);
    pedras(B, r, 'x', 17, 1, -7.2, 7.2, 1.35);
    for (const x of [-5.4, -2.7, 0, 2.7, 5.4]) for (const [y, h] of [[1.9, 1.7], [4.25, 1.5]]) for (const q of [-.34, .34]) janelaArco(Z, x + q, y, .48, h, CT.vidro, CT.moldura);
    for (const x of [-7.05, -4.05, -1.35, 1.35, 4.05, 7.05]) Z(x - .15, x + .15, 1.47, 6.1, 0, .14, CT.friso);
    cornija(B, 'x', 17, 1, -7.2, 7.2, 6.15);
    /* os telhados do anexo, em volta da capela-mor */
    for (let i = 0; i < 4; i++){ const y = 6.45 + i * .2; for (const s of [-1, 1]) bloco(B, Math.min(s * 4.45, s * (7.35 - i * .62)), Math.max(s * 4.45, s * (7.35 - i * .62)), y, y + .2, 8, 17.18 - i * .24, i % 2 ? CT.telha : CT.telha2, 'teto'); bloco(B, -4.45, 4.45, y, y + .2, az + RA + .05, 17.18 - i * .24, i % 2 ? CT.telha : CT.telha2, 'teto'); }
    /* a parede entre o cruzeiro e a capela-mor, com o arco grande */
    for (const s of [-1, 1]){ bloco(B, Math.min(s * 4.35, s * 6.8), Math.max(s * 4.35, s * 6.8), 0, 9.6, 8, 8.4, CT.sombra); firme(B, Math.min(s * 4.35, s * 6.8), Math.max(s * 4.35, s * 6.8), 0, 9.6, 8, 8.4); }

    /* ---------------------------------------------------------------- por dentro */
    for (let x = -6.8, i = 0; x < 6.75; x += .85, i++) for (let z = -16.15, j = 0; z < 11.5; z += .85, j++) bloco(B, x, Math.min(6.8, x + .85), 0, .018, z, Math.min(11.5, z + .85), (i + j) % 2 ? '#C9BFA8' : '#9A8A74', 'base');
    bloco(B, -.62, .62, .018, .028, -16.1, 8.9, '#8E2A2A'); for (const x of [-.7, .62]) bloco(B, x, x + .08, .018, .031, -16.1, 8.9, '#C9A23A');
    /* os bancos de madeira, em duas fileiras */
    for (let z = -11.4; z < .2; z += 1.18) for (const s of [-1, 1]){
      const x0 = s < 0 ? -3.85 : .95, x1 = x0 + 2.9;
      bloco(B, x0, x1, .4, .48, z, z + .42, '#6E4326', 'base'); bloco(B, x0 + .03, x1 - .03, .48, .98, z - .09, z - .01, '#5E3820', 'base'); bloco(B, x0, x1, .98, 1.03, z - .11, z + .01, '#7A4E2E', 'base');
      for (const x of [x0, x1 - .09]){ bloco(B, x - .01, x + .1, .03, .62, z - .1, z + .45, '#4C2C18', 'base'); }
      bloco(B, x0 + .1, x1 - .1, .16, .22, z + .46, z + .6, '#4C2C18', 'base'); firme(B, x0, x1, 0, .5, z - .09, z + .42, 'é o banco');
    }
    /* o presbitério: degrau, altar, ambão, velas e o retábulo dourado no fundo */
    bloco(B, -4.1, 4.1, 0, .24, 9, 11.6, '#B7A88C', 'base'); firme(B, -4.1, 4.1, 0, .24, 9, 11.6, 'é o presbitério'); disco(B, 0, 11.6, 3.9, 0, .239, '#B7A88C', 'base', .3, 'fundo');
    bloco(B, -1.5, 1.5, .24, .27, 9.5, 11.4, '#8E2A2A', 'base');
    bloco(B, -1.15, 1.15, .27, 1.1, 10.3, 11.0, '#EDE8DA', 'base'); bloco(B, -1.25, 1.25, 1.1, 1.18, 10.24, 11.06, '#F6F3EA', 'base'); bloco(B, -.75, .75, .45, .95, 10.27, 10.299, '#C9A23A', 'base'); bloco(B, -.06, .06, .5, .9, 10.255, 10.269, '#F4E9B8', 'base'); bloco(B, -.2, .2, .72, .8, 10.25, 10.254, '#F4E9B8', 'base');
    firme(B, -1.25, 1.25, 0, 1.18, 10.24, 11.06, 'é o altar');
    for (const x of [-.95, -.7, .65, .9]){ bloco(B, x, x + .06, 1.18, 1.48, 10.62, 10.68, '#F4F1E6', 'base'); bloco(B, x + .012, x + .048, 1.48, 1.56, 10.632, 10.668, '#FFC23A', 'base'); bloco(B, x - .035, x + .095, 1.18, 1.21, 10.585, 10.715, '#C9A23A', 'base'); }
    bloco(B, -2.7, -2.2, .24, 1.25, 9.6, 10.0, '#6E4326', 'base'); bloco(B, -2.74, -2.16, 1.25, 1.33, 9.55, 10.04, '#C9A23A', 'base'); firme(B, -2.74, -2.16, 0, 1.3, 9.55, 10.04, 'é o ambão');
    const R = plano(B, 'x', 15.15, -1);
    bloco(B, -2.4, 2.4, .02, 5.2, 15.15, 15.35, '#D9C9A0', 'base');
    arco(R, 0, .9, 2.2, 3.9, 0, .1, '#C9A23A'); arco(R, 0, 1.05, 1.7, 3.5, .1, .12, '#F4E4A8'); arco(R, 0, 1.2, 1.2, 3.0, .12, .13, '#FFF2C4');
    R(-.1, .1, 1.7, 3.9, .13, .2, '#6E4326'); R(-.55, .55, 3.05, 3.25, .131, .199, '#6E4326'); R(-.07, .07, 2.5, 3.2, .2, .26, '#E9D3B0'); R(-.4, .4, 3.07, 3.2, .201, .259, '#E9D3B0');
    for (const s of [-1, 1]){ for (const u of [1.45, 2.15]){ R(s * u - .13, s * u + .13, .24, 4.5, 0, .22, '#EDE8DA'); R(s * u - .19, s * u + .19, 4.5, 4.75, 0, .28, '#C9A23A'); R(s * u - .19, s * u + .19, .24, .55, 0, .28, '#C9A23A'); for (let y = .9; y < 4.3; y += .45) R(s * u - .15, s * u + .15, y, y + .06, .22, .24, '#C9A23A'); }
      /* os vasos de flores */
      bloco(B, s * 1.8 - .18, s * 1.8 + .18, .24, .62, 9.5, 9.86, '#C9A23A', 'base'); for (const [dx, dz, cor] of [[-.14, 0, '#E9E4D4'], [.06, .08, '#E9E4D4'], [0, -.1, '#E8C14A'], [.1, -.02, '#4B7A3A'], [-.08, .1, '#4B7A3A']]) bloco(B, s * 1.8 + dx - .07, s * 1.8 + dx + .07, .62, .78 + Math.abs(dx), 9.68 + dz - .07, 9.68 + dz + .07, cor, 'base'); }
    /* as grades de ferro trabalhado dos altares laterais */
    for (const s of [-1, 1]){
      const gz = 7.4, x0 = s < 0 ? -6.7 : 4.7, x1 = x0 + 2;
      for (let x = x0 + .06; x < x1; x += .17) bloco(B, x, x + .028, .02, 1.7, gz, gz + .03, '#2B2D31', 'base'); for (const y of [.1, 1.2, 1.68]) bloco(B, x0, x1, y, y + .05, gz - .008, gz + .038, '#2B2D31', 'base');
      for (let i = 0; i <= 16; i++){ const a = i / 16 * Math.PI, x = x0 + 1 + Math.cos(a) * .95, y = 1.73 + Math.sin(a) * .95; bloco(B, x - .05, x + .05, y - .05, y + .05, gz - .004 - (i % 2) * .004, gz + .034, '#2B2D31', 'base'); if (i % 3 === 1) bloco(B, x - .03, x + .03, y - .22, y - .06, gz, gz + .03, '#C9A23A', 'base'); }
      firme(B, x0, x1, 0, 1.7, gz - .02, gz + .05, 'é a grade');
      bloco(B, x0 + .45, x1 - .45, .02, .95, 7.7, 7.98, '#EDE8DA', 'base'); bloco(B, x0 + .75, x1 - .75, .95, 2.0, 7.85, 7.99, '#C9A23A', 'base'); for (const x of [x0 + .55, x1 - .62]) bloco(B, x, x + .06, .95, 1.2, 7.75, 7.81, '#F4F1E6', 'base');
    }
    /* os lustres e as velas das colunas */
    for (const z of [-9, -4.5, 0]){ bloco(B, -.025, .025, 3.9, 4.15, z - .025, z + .025, '#6E5A2A', 'base'); bloco(B, -.42, .42, 3.82, 3.9, z - .05, z + .05, '#C9A23A', 'base'); bloco(B, -.05, .05, 3.821, 3.899, z - .42, z - .051, '#C9A23A', 'base'); bloco(B, -.05, .05, 3.821, 3.899, z + .051, z + .42, '#C9A23A', 'base'); for (const [dx, dz_] of [[-.4, 0], [.34, 0], [0, -.4], [0, .34]]) bloco(B, dx, dx + .06, 3.9, 4.06, z + dz_, z + dz_ + .06, '#FFF2C4', 'base'); }
    B.salas.push({tipo:'salao', x0:-6.8, x1:6.8, z0:-16.1, z1:11.5, andar:0});
    B.marco = true; B.corte = 4.3;
    /* as luzes de enfeite que acendem à noite: roxo nas torres e azul dos lados */
    B.luzes = [{x:-6.8, y:5, z:-18.6, cor:[.78, .3, 1], raio:11}, {x:6.8, y:5, z:-18.6, cor:[.78, .3, 1], raio:11}, {x:-10.8, y:4.5, z:-4, cor:[.2, .75, 1], raio:9}, {x:10.8, y:4.5, z:-4, cor:[.2, .75, 1], raio:9}, {x:0, y:3.4, z:9.5, cor:[1, .8, .45], raio:7}];
    for (const x of [-9.4, -4.2, 4.2, 9.4]){ bloco(B, x - .22, x + .22, 0, .2, -18.4, -18.0, '#26262A', 'base'); bloco(B, x - .16, x + .16, .2, .26, -18.34, -18.06, '#D9A6FF', 'base'); }
  }

  /* ================================================================ O MERCADO MUNICIPAL ======================================== */
  const MC = {branco:'#E6E2D4', creme:'#D8BE8E', creme2:'#C4A877', azul:'#2B4E86', azulEsc:'#22406E', azulCla:'#3D66A6', rejunte:'#7F9CC4', moldura:'#F2F0E8', vidro:'#26313C', chapa:'#7E93A6', chapa2:'#6C8194', claraboia:'#93BCD8'};
  ESTILOS.mercadao = {parede:MC.branco, base:MC.azul, relevo:'nada', teto:'zinco', telha:MC.chapa, telha2:MC.chapa2};
  /* os azulejos azuis numa faixa de parede, desviando das portas */
  function azulejos(B, P, a, b, y0, y1, d, buracos = []){
    for (let y = y0, i = 0; y < y1 - .05; y += .3, i++) for (let u = a + (i % 2) * .001; u < b - .04; u += .3){
      const f = Math.min(b, u + .28); if (buracos.some(o => f > o.c - o.w / 2 - .04 && u < o.c + o.w / 2 + .04 && y < o.h)) continue;
      P(u, f, y + .012, Math.min(y1, y + .29), d, d + .018 + ((i * 7 + Math.round(u * 10)) % 3) * .0006, (i + Math.round(u / .3)) % 5 === 0 ? MC.azulCla : (i % 2 ? MC.azul : MC.azulEsc));
    }
  }
  function janelaAlta(P, c, y, w, h, moldura){
    P(c - w / 2 - .08, c + w / 2 + .08, y - .08, y + h + .08, 0, .04, moldura); P(c - w / 2, c + w / 2, y, y + h, .04, .058, MC.vidro);
    P(c - .02, c + .02, y, y + h, .058, .074, moldura); for (const q of [.33, .66]) P(c - w / 2, c + w / 2, y + h * q - .02, y + h * q + .02, .059, .075, moldura);
    P(c - w / 2 - .14, c + w / 2 + .14, y - .17, y - .081, 0, .11, '#BDB6A2');
  }
  function mercadao(B, r){
    const X = 8.2, ZF = -13, ZT = 13, alt = 6.6;
    const PORTAS_LADO = [-8.6, -3, 2.6, 8.2];
    /* as paredes: a porta grande na frente, a dos fundos e as portas das lojinhas dos lados */
    const comPortas = (eixo, l0, l1, a, b, portas, cor) => {
      let u = a;
      for (const o of [...portas].sort((p, q) => p.c - q.c)){
        const i = o.c - o.w / 2, f = o.c + o.w / 2;
        const solta = (p, q, ya, yb) => { const [x0, x1, z0, z1] = eixo === 'x' ? [p, q, l0, l1] : [l0, l1, p, q]; if (q - p > .02 && yb - ya > .02){ bloco(B, x0, x1, ya, yb, z0, z1, cor, 'base'); firme(B, x0, x1, ya, yb, z0, z1, 'é a parede'); } };
        solta(u, i, 0, alt); solta(i, f, o.h, alt); u = f;
      }
      const [x0, x1, z0, z1] = eixo === 'x' ? [u, b, l0, l1] : [l0, l1, u, b]; if (b - u > .02){ bloco(B, x0, x1, 0, alt, z0, z1, cor, 'base'); firme(B, x0, x1, 0, alt, z0, z1, 'é a parede'); }
    };
    comPortas('x', ZF, ZF + .3, -X, X, [{c:0, w:2.7, h:3.0}], MC.branco);
    comPortas('x', ZT - .3, ZT, -X, X, [{c:0, w:2.4, h:2.7}], MC.creme);
    for (const s of [-1, 1]) comPortas('z', s < 0 ? -X : X - .3, s < 0 ? -X + .3 : X, ZF + .3, ZT - .3, PORTAS_LADO.map(c => ({c, w:1.7, h:2.5})), MC.branco);
    /* ---- a frente */
    const F = plano(B, 'x', ZF, -1);
    azulejos(B, F, -X, -2.3, 0, 2.75, 0); azulejos(B, F, 2.3, X, 0, 2.75, 0);
    F(-X - .05, -2.3, 2.75, 2.95, 0, .12, MC.moldura); F(2.3, X + .05, 2.75, 2.95, 0, .12, MC.moldura);
    for (const s of [-1, 1]){
      for (const u of [3.05, 4.05, 5.35, 6.35, 7.35]) janelaAlta(F, s * u, 3.5, .62, 2.1, MC.moldura);
      for (const u of [4.7, 7.9]) F(s * u - .13, s * u + .13, 2.95, 6.6, 0, .1, MC.moldura);
      /* as portas das lojinhas (pintadas) e as placas sem nome */
      for (const u of [3.9, 6.4]){ F(s * u - .72, s * u + .72, .02, 2.28, .019, .05, '#26313C'); for (let y = .12; y < 2.2; y += .16) F(s * u - .66, s * u + .66, y, y + .05, .05, .064, '#6C7078'); F(s * u - .8, s * u + .8, 2.28, 2.62, .019, .075, MC.azulEsc); F(s * u - .5, s * u + .5, 2.39, 2.51, .075, .087, MC.moldura); }
    }
    /* o frontão em degraus, mais alto no meio */
    for (let i = 0; i < 8; i++){ const w = X - i * .78, y = alt + i * .24; bloco(B, -w, w, y, y + .24, ZF, ZF + .3, MC.branco, 'teto'); for (const s of [-1, 1]) F(s * w - .42, s * w + .42, y + .16, y + .3, 0, .13 + (s > 0 ? .002 : 0), MC.moldura, 'teto'); }
    /* a torre central de azulejo azul, com a porta, o janelão e o nome */
    const TZ = ZF - .42, T_ = plano(B, 'x', TZ, -1);
    for (const s of [-1, 1]){ const [a, b] = s < 0 ? [-2.3, -1.35] : [1.35, 2.3]; bloco(B, a, b, 0, alt, TZ, ZF - .001, MC.azulEsc, 'base'); firme(B, a, b, 0, alt, TZ, ZF, 'é a parede'); bloco(B, a, b, alt, 9.75, TZ, ZF + .3, MC.azulEsc, 'teto'); azulejos(B, T_, a, b, 0, 9.5, 0); }
    bloco(B, -1.35, 1.35, 3.05, alt, TZ, ZF - .001, MC.azulEsc, 'base'); bloco(B, -1.35, 1.35, alt, 9.75, TZ, ZF + .3, MC.azulEsc, 'teto'); azulejos(B, T_, -1.35, 1.35, 3.05, 3.5, 0); azulejos(B, T_, -1.35, 1.35, 6.35, 7.0, 0);
    bloco(B, -2.45, 2.45, 9.75, 9.98, TZ - .1, ZF + .4, MC.moldura, 'teto'); bloco(B, -1.5, 1.5, 9.98, 10.16, TZ - .04, ZF + .34, MC.azul, 'teto');
    /* o janelão sobre a porta */
    T_(-1.2, 1.2, 3.55, 6.25, 0, .05, MC.moldura); T_(-1.1, 1.1, 3.65, 6.15, .05, .07, MC.vidro);
    for (let u = -.75; u < .8; u += .37) T_(u - .022, u + .022, 3.65, 6.15, .07, .095, MC.moldura); for (const y of [4.45, 5.3]) T_(-1.1, 1.1, y, y + .05, .071, .096, MC.moldura);
    /* a grade e a bandeira da porta */
    bloco(B, -1.4, 1.4, 3.0, 3.18, TZ - .42, TZ - .001, '#C9C2AE', 'base');
    for (const s of [-1, 1]){ T_(s * 1.43 - .08, s * 1.43 + .08, 0, 3.0, .019, .1, MC.moldura); for (let k = 0; k < 6; k++){ const x = s * (1.28 - k * .001); bloco(B, x - .02, x + .02, .05, 2.5, ZF + .35 + k * .14, ZF + .39 + k * .14, '#2B2D31', 'base'); } bloco(B, s * 1.28 - .03, s * 1.28 + .03, 2.45, 2.52, ZF + .33, ZF + 1.12, '#2B2D31', 'base'); }
    for (let u = -1.3; u < 1.33; u += .17) bloco(B, u, u + .03, 2.55, 3.0, TZ - .01, TZ + .02, '#2B2D31', 'base'); bloco(B, -1.35, 1.35, 2.55, 2.6, TZ - .018, TZ + .028, '#2B2D31', 'base');
    /* o nome, em duas linhas, e um escudo simples (o brasão da cidade não é copiado) */
    T_(-1.95, 1.95, 7.05, 9.62, .019, .05, MC.azulEsc);
    letreiro(B, 'MERCADO', 0, 8.28, TZ - .06, 3.7, MC.azulEsc, MC.moldura, 'teto'); letreiro(B, 'MUNICIPAL', 0, 7.5, TZ - .06, 3.75, MC.azulEsc, MC.moldura, 'teto');
    T_(-.26, .26, 9.0, 9.42, .05, .13, MC.moldura); T_(-.18, .18, 8.9, 9.0, .05, .129, MC.moldura); T_(-.14, .14, 9.08, 9.34, .13, .145, '#C9A23A');
    /* ---- os lados: azulejo no térreo, lojinhas com toldo e a fileira de janelas */
    for (const s of [-1, 1]){
      const L = plano(B, 'z', s * X, s);
      azulejos(B, L, ZF, ZT, 0, 1.25, 0, PORTAS_LADO.map(c => ({c, w:1.7, h:2.5})));
      L(ZF, ZT, 2.95, 3.12, 0, .12, MC.moldura); L(ZF, ZT, 6.35, 6.6, 0, .16, MC.moldura);
      PORTAS_LADO.forEach((c, i) => {
        for (const q of [-1, 1]) L(c + q * .93 - .08, c + q * .93 + .08, 1.27, 2.55, 0, .09, MC.moldura);
        for (let k = 0; k < 6; k++){ const a = c - 1.1 + k * .367, cor = k % 2 ? MC.moldura : [MC.azul, '#B8352C', '#2F7A4F', '#C9793A'][i % 4]; L(a, a + .367, 2.56, 2.66, 0, .62, cor); L(a, a + .367, 2.42, 2.56, .56, .62, cor); }
      });
      for (let z = ZF + 1.2; z < ZT - .8; z += 1.55) janelaAlta(L, z, 3.75, .85, 1.75, s > 0 ? MC.moldura : '#D6D0BE');
      for (let z = ZF + .1; z < ZT; z += 4.65) L(z, z + .22, 3.12, 6.35, 0, .09, MC.moldura);
    }
    /* ---- os fundos em creme, com as faixas, a placa e a marquise */
    const Z = plano(B, 'x', ZT, 1);
    for (let u = -X + .5; u < X - .4; u += 1.35) if (Math.abs(u + .2) > 1.9) Z(u, u + .42, .02, 5.7, 0, .06, MC.creme2);
    Z(-X - .05, X + .05, 6.35, 6.6, 0, .14, MC.creme2);
    for (let i = 0; i < 8; i++){ const w = X - i * .88, y = alt + i * .23; bloco(B, -w, w, y, y + .23, ZT - .3, ZT, MC.creme, 'teto'); for (const s of [-1, 1]) Z(s * w - .46, s * w + .46, y + .15, y + .29, 0, .12 + (s > 0 ? .002 : 0), MC.creme2, 'teto'); }
    /* a placa dos fundos: o letreiro é virado para +z, por isso é montado e depois espelhado */
    { const antes = B.blocos.length; letreiro(B, 'MERCADO', 0, 5.4, -ZT - .12, 3.4, MC.azul, MC.moldura); letreiro(B, 'MUNICIPAL', 0, 4.66, -ZT - .12, 3.6, MC.azul, MC.moldura);
      for (let i = antes; i < B.blocos.length; i++){ const b = B.blocos[i]; B.blocos[i] = [-b[1], -b[0], b[2], b[3], -b[5], -b[4], b[6], b[7]]; } }
    bloco(B, -2.1, 2.1, 2.92, 3.08, ZT + .001, ZT + 1.5, '#8A7A5A'); for (const s of [-1, 1]) bloco(B, s * 1.95 - .05, s * 1.95 + .05, 3.08, 3.9, ZT + .02, ZT + .1, '#4D5661');
    /* o mastro com a bandeira azul */
    bloco(B, 6.5, 6.58, 0, 9.4, ZF - 1.4, ZF - 1.32, '#9AA0A8', 'base'); firme(B, 6.45, 6.63, 0, 4, ZF - 1.45, ZF - 1.27, 'é o mastro');
    for (let i = 0; i < 6; i++) bloco(B, 5.3 + i * .2, 5.5 + i * .2, 8.45 + (i % 2) * .06, 9.25 + (i % 2) * .06, ZF - 1.37, ZF - 1.35, i === 2 || i === 3 ? '#E9E7DD' : '#3D7AC4', 'base');
    /* ---- o telhado de chapa em duas águas, com a claraboia no alto */
    for (let i = 0; i < 9; i++){ const w = X + .12 - i * .74, y = alt + i * .22; bloco(B, -w, w, y, y + .22, ZF + .31, ZT - .31, i % 2 ? MC.chapa : MC.chapa2, 'teto'); for (let z = ZF + .8; z < ZT - .9; z += .9) for (const s of [-1, 1]){ const a = s * w, b = s * (w - .7); bloco(B, Math.min(a, b), Math.max(a, b), y + .22, y + .25, z, z + .08, '#5A6E80', 'teto'); } }
    bloco(B, -1.55, 1.55, 8.58, 9.2, ZF + 1.4, ZT - 1.4, MC.claraboia, 'teto'); bloco(B, -1.75, 1.75, 9.2, 9.34, ZF + 1.3, ZT - 1.3, MC.chapa2, 'teto');
    for (let z = ZF + 1.4; z < ZT - 1.4; z += 1.1) for (const s of [-1, 1]) bloco(B, s * 1.55 - .04, s * 1.55 + .04, 8.58, 9.199, z, z + .09, MC.moldura, 'teto');
    /* ---------------------------------------------------------------- por dentro: os boxes */
    const I = {x0:-X + .3, x1:X - .3, z0:ZF + .3, z1:ZT - .3};
    for (let x = I.x0, i = 0; x < I.x1 - .05; x += .7, i++) for (let z = I.z0, j = 0; z < I.z1 - .05; z += .7, j++) bloco(B, x, Math.min(I.x1, x + .7), 0, .018, z, Math.min(I.z1, z + .7), (i + j) % 2 ? '#B9AD94' : '#8E6A52', 'base');
    for (const x of [-3.3, 3.3]) for (const z of [-8.4, -2.8, 2.8, 8.4]){ bloco(B, x - .12, x + .12, .018, alt, z - .12, z + .12, '#2F5A4A', 'base'); bloco(B, x - .2, x + .2, .018, .3, z - .2, z + .2, '#26473A', 'base'); bloco(B, x - .22, x + .22, 2.9, 3.05, z - .22, z + .22, '#C9A23A', 'base'); firme(B, x - .14, x + .14, 0, 4, z - .14, z + .14, 'é a coluna'); }
    /* os produtos de cada box: queijos, doces, temperos, carnes, pastel, utensílios e frutas */
    const caixa = (x0, x1, y0, y1, z0, z1, cor) => bloco(B, x0, x1, y0, y1, z0, z1, cor, 'base');
    const BOXES = {
      queijos(x, z){ for (let i = 0; i < 4; i++) for (let j = 0; j < 3 - (i % 2); j++){ const a = z + .15 + i * .42, y = 1.02 + j * .13; caixa(x - .2, x + .2, y, y + .11, a, a + .34, j % 2 ? '#E8C86A' : '#F0DA92'); caixa(x - .202, x + .202, y + .04, y + .06, a + .01, a + .33, '#C9A23A'); } },
      doces(x, z){ for (let i = 0; i < 7; i++){ const a = z + .12 + i * .26, cor = um(r, ['#7A3A1E', '#B8352C', '#D9862A', '#6E8A2A', '#4A2A18']); caixa(x - .12, x + .12, 1.02, 1.3, a, a + .18, cor); caixa(x - .13, x + .13, 1.3, 1.34, a - .008, a + .188, '#E9E4D4'); if (i % 2) caixa(x - .07, x + .07, 1.34, 1.52, a + .02, a + .16, cor); } },
      temperos(x, z){ for (let i = 0; i < 5; i++){ const a = z + .1 + i * .38, cor = ['#C4352C', '#E8A23A', '#6FA23A', '#8A5A24', '#E8D83A'][i]; caixa(x - .22, x + .22, 1.02, 1.22, a, a + .32, '#B79A6A'); for (const [k, m] of [[0, .17], [1, .11], [2, .05]]) caixa(x - m, x + m, 1.22 + k * .06, 1.28 + k * .06, a + .16 - m * .9, a + .16 + m * .9, cor); } },
      carnes(x, z){ caixa(x - .3, x + .3, 1.02, 1.06, z + .05, z + 1.95, '#E9E7DD'); for (let i = 0; i < 6; i++) caixa(x - .2, x + .2, 1.06, 1.16, z + .12 + i * .31, z + .36 + i * .31, i % 2 ? '#9A2A2A' : '#B84A3A'); caixa(x - .03, x + .03, 2.3, 2.36, z + .1, z + 1.9, '#9AA0A8'); for (let i = 0; i < 5; i++){ const a = z + .2 + i * .36; caixa(x - .012, x + .012, 2.12, 2.3, a + .08, a + .1, '#9AA0A8'); caixa(x - .09, x + .09, 1.6 + (i % 2) * .1, 2.12, a, a + .2, i % 3 ? '#8E2A24' : '#C46A50'); } },
      pastel(x, z){ caixa(x - .25, x + .25, 1.02, 1.32, z + .1, z + .8, '#9AA0A8'); caixa(x - .2, x + .2, 1.32, 1.34, z + .15, z + .75, '#3A3D45'); for (let i = 0; i < 4; i++) caixa(x - .18, x + .18, 1.02, 1.08, z + .95 + i * .24, z + 1.13 + i * .24, '#D9A24A'); caixa(x - .1, x + .1, 1.02, 1.34, z + 1.9, z + 2.0, '#C4352C'); },
      utensilios(x, z){ for (let i = 0; i < 5; i++){ const a = z + .12 + i * .37, cor = um(r, ['#B9BCC0', '#8A6136', '#4D5661', '#C9793A']); caixa(x - .16, x + .16, 1.02, 1.2 + r() * .12, a, a + .28, cor); caixa(x - .18, x + .18, 1.18, 1.21, a - .01, a + .29, '#C4C9D0'); } },
    };
    const ORDEM = ['queijos', 'doces', 'temperos', 'carnes', 'pastel', 'utensilios', 'queijos', 'temperos', 'doces', 'carnes'];
    const CORES_DE_BOX = ['#2B4E86', '#B8352C', '#2F7A4F', '#C9793A', '#6E4B2C'];
    let n = 0;
    for (const s of [-1, 1]) for (const [za, zb] of [[-12.4, -9.7], [-7.5, -4.1], [-1.9, 1.5], [3.7, 7.1], [9.3, 12.4]]){
      const qual = ORDEM[n % ORDEM.length], cor = CORES_DE_BOX[n % CORES_DE_BOX.length]; n++;
      const zm = (za + zb) / 2 - 1.05, xb = s * 5.35;                                  /* xb = o balcão */
      const faixaX = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
      /* as divisórias, a parede do fundo com prateleiras, o balcão e a placa */
      for (const z of [za, zb - .08]){ const [a, b] = faixaX(5.7, 7.9); caixa(a, b, 0, 2.3, z, z + .08, '#D6CFBA'); firme(B, a, b, 0, 2.3, z, z + .08, 'é a divisória do box'); }
      for (const y of [1.2, 1.7, 2.15]){ const [a, b] = faixaX(7.55, 7.89); caixa(a, b, y, y + .05, za + .1, zb - .1, '#8A6136'); for (let z = za + .2; z < zb - .4; z += .3) if (r() < .75){ const [c, d] = faixaX(7.62, 7.85); caixa(c, d, y + .05, y + .16 + r() * .22, z, z + .2, um(r, ['#E8C86A', '#B8352C', '#E9E4D4', '#6E8A2A', '#7A3A1E', '#B9BCC0'])); } }
      { const [a, b] = faixaX(5.0, 5.7); caixa(a, b, 0, .96, zm, zm + 2.1, '#6E4B2C'); caixa(a - .05, b + .05, .96, 1.02, zm - .05, zm + 2.15, '#C9C5B8'); firme(B, a, b, 0, 1.02, zm, zm + 2.1, 'é o balcão'); const F_ = plano(B, 'z', s * 5.0, -s); for (let z = zm + .08; z < zm + 1.95; z += .35) F_(z, z + .24, .14, .82, 0, .014, cor); }
      BOXES[qual](s * 5.35, zm);
      for (const z of [zm - .04, zm + 2.08]) caixa(s * 5.02 - .03, s * 5.02 + .03, 1.02, 2.5, z, z + .06, '#4D5661');
      { const [a, b] = faixaX(4.94, 5.1); caixa(a, b, 2.5, 2.9, zm - .15, zm + 2.25, cor); const P_ = plano(B, 'z', s * 4.94, -s); for (let z = zm + .15; z < zm + 1.85; z += .3) P_(z, z + .18, 2.62, 2.78, 0, .016, '#F2F0E8'); }
      B.pontos.push({tipo:'atender', x:s * 6.4, z:zm + 1.05, y:0, rumo:s > 0 ? -Math.PI / 2 : Math.PI / 2, sala:'box de ' + qual}); B.baus.push({tipo:'comida', x:s * 6.9, z:zm + .6, y:0});
    }
    /* as bancas de frutas no corredor do meio */
    for (const z of [-7, -1.4, 4.2]) for (const [x, frente] of [[-.95, 'o'], [.1, 'l']]) por(B, r, 'banca_frutas', x, z, frente, 0, 'base', 'comida');
    /* bandeirinhas de enfeite e lâmpadas penduradas */
    for (const z of [-10.5, -5.5, -.5, 4.5, 9.5]){ caixa(-4.9, 4.9, 3.42, 3.44, z, z + .02, '#2B2D31'); for (let x = -4.75, i = 0; x < 4.7; x += .34, i++){ const c = ['#C4352C', '#E8C14A', '#2E5C99', '#2F7A4F', '#E9E7DD'][i % 5]; caixa(x, x + .22, 3.24, 3.42, z + .004, z + .016, c); caixa(x + .055, x + .165, 3.14, 3.239, z + .0042, z + .0158, c); } for (const x of [-2.2, 2.2]){ caixa(x - .008, x + .008, 3.1, 3.42, z + .55, z + .566, '#17171A'); caixa(x - .08, x + .08, 2.96, 3.1, z + .48, z + .63, '#FFE9A8'); } }
    B.salas.push({tipo:'loja', ...I, andar:0});
    B.marco = true; B.corte = 3.35;
    B.luzes = [{x:0, y:7.4, z:ZF - 2.2, cor:[1, .85, .6], raio:8}, {x:0, y:2.9, z:-4, cor:[1, .85, .55], raio:7}, {x:0, y:2.9, z:5, cor:[1, .85, .55], raio:7}];
  }

  registrar('catedral', 'Catedral', 21, 36, ['catedral'], catedral);
  registrar('mercado_municipal', 'Mercado Municipal', 17, 29, ['mercadao'], mercadao);
})();
