/* AS CONSTRUÇÕES DA CIDADE (pedido do usuário): prédio de apartamentos (só um abre, com escada até o terraço), base da
   polícia, posto de saúde, hospital, supermercado, conveniência, eletrônicos, loja de armas, oficina mecânica, posto de
   combustível, barraquinhas e pontos de ônibus. Entram no gerador (Construcoes.TIPOS), então aparecem no construtor.html.
   Tudo inventado e genérico: nenhuma marca, nenhum brasão de verdade, nenhum lugar de verdade. As armas são só aparência.
   A frente de cada construção é o lado -z. Carregado depois de construcoes.js e moveis-detalhados.js. */
(() => {
  if (typeof Construcoes !== 'object' || !Construcoes.interno) return;
  const {bloco, firme, parede, dividir, portasDeDentro, mobiliar, pintarMovel, T, t} = Construcoes.interno;
  const {TIPOS, ESTILOS, COMODOS, MOVEIS, CENTRAIS, NOME_DO_COMODO} = Construcoes;
  const H = 2.8, LAJE = .18;                                   /* altura de um andar e espessura da laje */
  const um = (r, l) => l[r() * l.length | 0];
  const camadaDe = k => k ? 'a' + k : 'base';

  ESTILOS.cidade_claro = {parede:'#D9D5C8', base:'#8E8A7E', relevo:'nada', teto:'laje', telha:'#6E6C65', telha2:'#55565A'};
  ESTILOS.cidade_azul = {parede:'#B7C4CF', base:'#2F4E6E', relevo:'nada', teto:'laje', telha:'#55565A', telha2:'#43444A'};
  ESTILOS.cidade_areia = {parede:'#C9B089', base:'#7C5A31', relevo:'nada', teto:'laje', telha:'#55565A', telha2:'#43444A'};
  ESTILOS.cidade_telha = {parede:'#B9775A', base:'#6E3B2C', relevo:'tijolo', rejunte:'#D6C6B2', teto:'laje', telha:'#55565A', telha2:'#43444A'};
  ESTILOS.cidade_verde = {parede:'#BFCFC0', base:'#3D6B52', relevo:'nada', teto:'laje', telha:'#55565A', telha2:'#43444A'};
  ESTILOS.cidade_cinza = {parede:'#8C9096', base:'#4D5258', relevo:'chapa', rejunte:'#A3A8AE', teto:'laje', telha:'#4D5258', telha2:'#3C4147'};

  /* ---------------------------------------------------------------- letras de blocos para as placas (3 x 5) */
  const LETRAS = {A:'010101111101101', B:'110101110101110', C:'011100100100011', D:'110101101101110', E:'111100110100111', F:'111100110100100', G:'011100101101011', H:'101101111101101',
    I:'111010010010111', L:'100100100100111', M:'101111111101101', N:'110101101101101', O:'010101101101010', P:'110101110100100', R:'110101110101101', S:'011100010001110',
    T:'111010010010010', U:'101101101101111', V:'101101101101010', Z:'111001010100111'};
  /* placa virada para a frente (-z), com o centro em cx, y e encostada na face z. Quem olha para a frente vê +x à esquerda */
  function letreiro(B, texto, cx, y, z, largo, fundo, letra, camada = 'base'){
    const colunas = texto.length * 4 - 1, px = Math.min(.1, (largo - .3) / colunas), w = colunas * px + .3, alto = 5 * px + .22;
    bloco(B, cx - w / 2, cx + w / 2, y - alto / 2, y + alto / 2, z - .09, z - .002, fundo, camada);
    bloco(B, cx - w / 2 - .04, cx + w / 2 + .04, y + alto / 2, y + alto / 2 + .05, z - .12, z - .003, '#2B2D31', camada);
    const comeco = cx + colunas * px / 2;
    [...texto].forEach((c, i) => {
      const m = LETRAS[c]; if (!m) return;
      for (let l = 0; l < 5; l++) for (let k = 0; k < 3; k++){
        if (m[l * 3 + k] !== '1') continue;
        let fim = k; while (fim < 2 && m[l * 3 + fim + 1] === '1') fim++;
        const x1 = comeco - (i * 4 + k) * px, x0 = comeco - (i * 4 + fim + 1) * px, yy = y + 2.5 * px - l * px;
        bloco(B, x0, x1, yy - px, yy, z - .115, z - .091, letra, camada); k = fim;
      }
    });
  }
  const cruzVerde = (B, x, y, z, cor, camada = 'base') => { bloco(B, x - .36, x + .36, y - .12, y + .12, z - .09, z - .002, cor, camada); bloco(B, x - .12, x + .12, y - .36, y + .36, z - .0915, z - .0035, cor, camada); };

  /* ---------------------------------------------------------------- os móveis de comércio: b(u0,u1,v0,v1,y0,y1,cor) */
  const PRODUTOS = ['#B8352C', '#C9A23A', '#2E5C99', '#E9E4D4', '#4B7A3A', '#C9793A', '#7A4A8A', '#3FA79C'];
  const novo = (id, o) => { if (!MOVEIS[id]) MOVEIS[id] = o; };
  novo('gondola', {l:2, p:.7, desenhar(b, r){ b(.05, 1.95, .3, .4, 0, 1.55, '#4D5661'); for (const u of [0, 1.94]) b(u, u + .06, .02, .68, 0, 1.6, '#6C7078');
    for (const y of [.1, .55, 1.0]) for (const [v0, v1] of [[.02, .3], [.4, .68]]){ b(.06, 1.94, v0, v1, y, y + .04, '#B9BCC0'); b(.06, 1.94, v0 ? v1 : v0 - .012, v0 ? v1 + .012 : v0, y - .02, y + .04, '#E9E4D4');
      let u = .1; while (u < 1.78){ const w = .1 + r() * .1, h = .14 + r() * .2, cor = um(r, PRODUTOS); if (r() < .74){ b(u, u + w, v0 + .03, v1 - .03, y + .04, y + .04 + h, cor); b(u + .015, u + w - .015, v0 ? v1 - .03 : v0 + .022, v0 ? v1 - .022 : v0 + .03, y + .08, y + .04 + h * .7, '#E9E4D4'); } u += w + .03; } }
    b(0, 2, .28, .42, 1.55, 1.62, '#C9A23A'); }, firme:[[0, 2, 0, .7, 1.55]]});
  novo('geladeira_bebidas', {l:1.2, p:.62, alto:2, desenhar(b, r){ b(0, 1.2, 0, .55, 0, 2, '#DAD8CE'); b(.06, 1.14, .55, .56, .2, 1.82, '#1D2A33');
    for (let y = .26; y < 1.7; y += .39){ b(.07, 1.13, .56, .565, y - .03, y, '#9AA0A8'); for (let u = .12; u < 1.05; u += .13) if (r() < .72){ const c = um(r, PRODUTOS); b(u, u + .08, .56, .578, y, y + .22, c); b(u + .02, u + .06, .563, .575, y + .22, y + .28, '#E9E4D4'); } }
    for (const u of [.04, .585, 1.13]) b(u, u + .03, .56, .6, .2, 1.82, '#B9BCC0'); for (const u of [.5, .66]) b(u, u + .03, .6, .64, .8, 1.3, '#C4C9D0'); b(.04, 1.16, .55, .6, 1.82, 1.96, '#B8352C'); b(.04, 1.16, .55, .59, .02, .18, '#4D5661'); }, firme:[[0, 1.2, 0, .62, 2]], usa:{tipo:'arrumar', u:.6, v:1.05}});
  novo('freezer', {l:1.2, p:.65, desenhar(b, r){ b(0, 1.2, 0, .65, .08, .82, '#E9E7DD'); for (const u of [.05, 1.07]) b(u, u + .08, .05, .6, 0, .08, '#4D5661'); b(.05, 1.15, .06, .59, .82, .86, '#8FB4BC'); for (let u = .1; u < 1.0; u += .22) b(u, u + .17, .12, .52, .861, .87, um(r, PRODUTOS)); b(.59, .61, .05, .6, .86, .9, '#C4C9D0'); b(-.01, 1.21, -.01, .66, .78, .83, '#9AA0A8'); b(.2, 1.0, .65, .662, .3, .56, '#2E5C99'); }, firme:[[0, 1.2, 0, .65, .88]]});
  novo('caixa_mercado', {l:1.7, p:.7, desenhar(b){ b(0, 1.7, .05, .6, 0, .8, '#6C7078'); b(-.02, 1.72, .02, .63, .8, .86, '#B9BCC0'); b(.08, 1.08, .12, .52, .86, .875, '#1D1E21'); for (let u = .14; u < 1.0; u += .14) b(u, u + .012, .12, .52, .875, .878, '#4D5661');
    b(1.22, 1.58, .14, .42, .86, 1.0, '#2B2D31'); b(1.28, 1.52, .2, .26, 1.0, 1.24, '#3A3D45'); b(1.29, 1.51, .26, .268, 1.04, 1.2, '#7FD0A8'); b(1.18, 1.62, .44, .56, .86, .9, '#C9C5B8'); b(.1, 1.6, .6, .612, .1, .66, '#B8352C'); b(1.64, 1.68, .08, .12, .86, 1.9, '#9AA0A8'); b(1.5, 1.82, .06, .14, 1.9, 2.1, '#C9A23A'); }, firme:[[0, 1.7, 0, .65, .9]], usa:{tipo:'atender', u:.85, v:1.1}});
  novo('banca_frutas', {l:1.5, p:.85, desenhar(b, r){ for (const u of [.04, 1.4]) for (const v of [.05, .72]) b(u, u + .06, v, v + .06, 0, .5, '#6E4B2C'); const frutas = ['#C4352C', '#E8A23A', '#E8D83A', '#6FA23A', '#7A3A6A', '#D9662B'];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++){ const u = .03 + i * .49, v = .04 + j * .4, y = .5 + (1 - j) * .16, c = um(r, frutas); b(u, u + .46, v, v + .38, y, y + .1, '#AD8150'); for (let a = 0; a < 4; a++) for (let q = 0; q < 3; q++) b(u + .03 + a * .105, u + .12 + a * .105, v + .04 + q * .105, v + .13 + q * .105, y + .1, y + .17 + ((a + q) % 2) * .02, c); b(u + .15, u + .31, v + .381 , v + .39, y + .02, y + .09, '#E9E4D4'); }
    b(0, 1.5, 0, .04, .5, .8, '#8A6136'); }, firme:[[0, 1.5, 0, .85, .85]]});
  const vitrine = itens => ({l:1.6, p:.6, desenhar(b, r){ b(.02, 1.58, .04, .56, 0, .62, '#4C3626'); b(0, 1.6, .02, .58, .62, .66, '#8A6136'); itens(b, r); for (const u of [0, .77, 1.56]) for (const v of [.02, .54]) b(u, u + .04, v, v + .04, .66, .96, '#B9BCC0'); for (const v of [.02, .54]) b(0, 1.6, v, v + .04, .96, .99, '#C4C9D0'); for (const u of [0, 1.56]) b(u, u + .04, .06, .54, .96, .99, '#C4C9D0'); }, firme:[[0, 1.6, 0, .6, 1]], usa:{tipo:'atender', u:.8, v:1.05}});
  novo('vitrine_eletro', vitrine((b, r) => { for (let u = .1; u < 1.4; u += .24){ const c = um(r, ['#1D1E21', '#3A3D45', '#E9E4D4', '#2E5C99']); b(u, u + .14, .16, .42, .66, .69, c); b(u + .02, u + .12, .2, .36, .69, .693, '#7FB8D0'); if (r() < .5) b(u + .02, u + .1, .44, .5, .66, .74, um(r, PRODUTOS)); } }));
  /* na vitrine e na estante da loja, formas escuras genéricas, sem copiar arma nenhuma */
  novo('vitrine_armas', vitrine((b, r) => { b(.08, 1.52, .1, .5, .66, .672, '#6E2F2A'); for (let u = .14; u < 1.4; u += .3){ b(u, u + .2, .2, .25, .672, .71, '#2F3238'); b(u + .13, u + .19, .25, .36, .672, .705, '#3A2A1E'); if (r() < .6) for (let k = 0; k < 4; k++) b(u + k * .045, u + k * .045 + .025, .41, .46, .672, .7, '#C9A23A'); } }));
  novo('parede_tv', {l:1.8, p:.4, alto:1.9, desenhar(b, r){ b(0, 1.8, 0, .06, 0, 1.9, '#3A3D45'); b(.02, 1.78, .06, .38, .38, .45, '#6C7078'); for (const u of [.05, 1.69]) b(u, u + .06, .06, .3, 0, .38, '#4D5661');
    for (const [u, y, w, h] of [[.08, .45, .8, .5], [.96, .45, .76, .5], [.1, 1.12, .52, .36], [.68, 1.12, 1.02, .62]]){ b(u, u + w, .08, .14, y, y + h, '#141518'); b(u + .03, u + w - .03, .14, .148, y + .03, y + h - .03, r() < .35 ? um(r, ['#2E5C99', '#3FA79C', '#7A4A8A']) : '#1D2A33'); b(u + w * .2, u + w * .45, .149, .152, y + h * .55, y + h * .7, '#8FB4C4'); }
    for (let u = .12; u < 1.6; u += .26) b(u, u + .18, .16, .34, .03, .2, um(r, PRODUTOS)); }, firme:[[0, 1.8, 0, .4, 1.9]]});
  novo('mesa_pc', {l:1.3, p:.65, desenhar(b, r){ for (const u of [.04, 1.2]) b(u, u + .06, .06, .56, 0, .72, '#4D5661'); b(0, 1.3, 0, .62, .72, .77, '#8A6136'); b(.38, .86, .1, .16, .88, 1.22, '#1D1E21'); b(.41, .83, .16, .168, .91, 1.19, um(r, ['#2E5C99', '#1D2A33', '#3FA79C'])); b(.58, .66, .1, .15, .77, .88, '#3A3D45'); b(.5, .74, .08, .2, .77, .79, '#3A3D45'); b(.36, .86, .3, .46, .77, .79, '#2B2D31'); b(.92, 1.0, .34, .44, .77, .79, '#2B2D31'); b(.06, .3, .1, .44, .77, .8, '#E9E4D4'); b(1.04, 1.2, .1, .34, .77, 1.0, '#6C7078'); b(.45, .85, .7, .72, .45, .9, '#2B2D31'); b(.45, .85, .56, .72, .42, .47, '#3A3D45'); b(.62, .68, .61, .67, 0, .42, '#4D5661'); }, firme:[[0, 1.3, 0, .62, .8]], usa:{tipo:'planejar', u:.65, v:1.0}});
  novo('cadeiras_espera', {l:1.8, p:.55, desenhar(b, r){ const c = um(r, ['#2E5C99', '#4B7A3A', '#6E2F2A']); b(.05, 1.75, .22, .3, .34, .4, '#9AA0A8'); for (const u of [.1, 1.64]) b(u, u + .06, .22, .3, 0, .34, '#9AA0A8'); for (let i = 0; i < 3; i++){ const u = .04 + i * .59; b(u, u + .52, .1, .5, .4, .47, c); b(u, u + .52, .06, .12, .47, .92, c); b(u + .06, u + .46, .12, .128, .6, .82, '#E9E4D4'); } }, senta:[{u:.3, v:.34}, {u:.9, v:.34}, {u:1.49, v:.34}]});
  novo('recepcao', {l:2.2, p:.7, desenhar(b){ b(0, 2.2, .4, .62, 0, 1.08, '#D9D5C8'); b(-.03, 2.23, .36, .68, 1.08, 1.14, '#8A6136'); b(0, .2, .05, .4, 0, .78, '#D9D5C8'); b(0, 2.2, .05, .4, .72, .78, '#B7AF98'); for (let u = .12; u < 2; u += .42) b(u, u + .3, .62, .632, .12, .9, '#C4BEAB'); b(.5, .92, .12, .16, .86, 1.12, '#1D1E21'); b(.62, .8, .14, .22, .78, .86, '#3A3D45'); b(1.2, 1.5, .14, .34, .78, .8, '#E9E4D4'); b(1.7, 1.86, .44, .56, 1.14, 1.3, '#4B7A3A'); }, firme:[[0, 2.2, .36, .68, 1.14]], usa:{tipo:'atender', u:1.1, v:1.05}});
  novo('arquivo', {l:.6, p:.5, alto:1.4, desenhar(b){ b(0, .6, 0, .46, 0, 1.36, '#7E838A'); for (let y = .08; y < 1.2; y += .32){ b(.04, .56, .46, .475, y, y + .28, '#9AA0A8'); b(.22, .38, .475, .495, y + .18, y + .21, '#2B2D31'); b(.2, .4, .476, .48, y + .07, y + .13, '#E9E4D4'); } }, firme:[[0, .6, 0, .5, 1.36]], bau:true});
  novo('vestiario', {l:1.2, p:.45, alto:1.9, desenhar(b, r){ b(0, 1.2, 0, .4, .06, 1.9, '#3F5A6E'); for (let i = 0; i < 3; i++){ const u = .02 + i * .395; b(u, u + .37, .4, .415, .1, 1.84, '#527186'); for (let y = 1.5; y < 1.76; y += .07) b(u + .08, u + .29, .415, .422, y, y + .025, '#2C3F4E'); b(u + .29, u + .32, .415, .44, .95, 1.08, '#C4C9D0'); if (r() < .35) b(u + .06, u + .2, .416, .424, 1.2, 1.34, '#E9E4D4'); } for (const u of [.04, 1.1]) b(u, u + .06, .04, .36, 0, .06, '#2B2D31'); }, firme:[[0, 1.2, 0, .45, 1.9]], usa:{tipo:'arrumar', u:.6, v:.85}});
  novo('compressor', {l:.95, p:.5, desenhar(b){ b(.08, .86, .08, .42, .22, .56, '#B8352C'); b(.04, .9, .12, .38, .26, .52, '#8E2A22'); for (const u of [.14, .7]) b(u, u + .1, .1, .4, 0, .22, '#1D1E21'); b(.24, .56, .14, .36, .56, .82, '#3A3D45'); b(.62, .78, .18, .32, .56, .72, '#6C7078'); b(.66, .74, .32, .34, .62, .7, '#E9E4D4'); b(.86, .9, .2, .24, .4, 1.0, '#2B2D31'); b(.6, .9, .2, .24, 1.0, 1.04, '#2B2D31'); }, firme:[[0, .95, 0, .5, .84]]});

  /* ---------------------------------------------------------------- ferramentas de montar */
  /* põe um móvel numa posição escolhida. (x, z) = o canto de menor x e z do espaço dele; frente = para onde a frente olha */
  const RUMO_DA_PAREDE = {s:0, n:Math.PI, l:-Math.PI / 2, o:Math.PI / 2};
  function por(B, r, nome, x, z, frente = 's', y0 = 0, camada = 'base', bau = null, sala = ''){
    const m = MOVEIS[nome]; if (!m) return;
    const em = (u, v) => frente === 's' ? [x + u, z + m.p - v] : frente === 'n' ? [x + u, z + v] : frente === 'l' ? [x + v, z + u] : [x + m.p - v, z + u];
    const caixa = (u0, u1, v0, v1) => { const [ax, az] = em(u0, v0), [bx, bz] = em(u1, v1); return [Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz)]; };
    const desenho = (u0, u1, v0, v1, ya, yb, cor) => { const [x0, x1, z0, z1] = caixa(u0, u1, v0, v1); bloco(B, x0, x1, y0 + ya, y0 + yb, z0, z1, cor, camada); };
    pintarMovel(m, desenho, r, x, y0, z);
    for (const [u0, u1, v0, v1, h] of m.firme || []){ const [x0, x1, z0, z1] = caixa(u0, u1, v0, v1); firme(B, x0, x1, y0, y0 + h, z0, z1, 'é um móvel'); }
    if (m.usa){ const [px, pz] = em(m.usa.u, m.usa.v); B.pontos.push({tipo:m.usa.tipo, x:px, z:pz, y:y0, rumo:RUMO_DA_PAREDE[frente] + (m.usa.deCostas ? Math.PI : 0), sala}); }
    if (m.bau || bau){ const [px, pz] = em(m.l / 2, m.p / 2); B.baus.push({tipo:bau || 'ferramentas', x:px, z:pz, y:y0}); }
  }
  const sala = (B, tipo, x0, x1, z0, z1, andar = 0, piso = null) => { B.salas.push({tipo, x0, x1, z0, z1, andar}); if (piso) bloco(B, x0, x1, andar * H, andar * H + .022 + (andar ? 0 : .002), z0, z1, piso, camadaDe(andar)); };
  const porta = (c, l = 1, mais = {}) => ({tipo:'porta', c, l, inicio:mais});
  const janela = (c, l, sill = .9, h = 1.1, mais = {}) => ({tipo:'janela', c, l, sill, h, inicio:mais});
  const divisoria = (B, eixo, linha, a, b, vaos = [], y0 = 0, alt = ALTURA, camada = 'base', cor = '#C9C2AE') => parede(B, {eixo, linha, a, b, y0, alt, esp:t, vaos, camada, cor});
  const ALTURA = 2.9;
  /* as quatro paredes de fora de um retângulo. vaos = {frente, fundo, esquerda (-x), direita (+x)} */
  function casca(B, x0, x1, z0, z1, y0, alt, vaos, camada){
    const est = ESTILOS[B.estilo], lado = (eixo, linha, a, b, fora, v) => parede(B, {eixo, linha, a, b, y0, alt, esp:T, vaos:v || [], fora, camada, cor:est.parede, estilo:est});
    lado('x', z0 + T / 2, x0, x1, -1, vaos.frente); lado('x', z1 - T / 2, x0, x1, 1, vaos.fundo);
    lado('z', x0 + T / 2, z0 + T, z1 - T, -1, vaos.esquerda); lado('z', x1 - T / 2, z0 + T, z1 - T, 1, vaos.direita);
  }
  /* cobertura reta com platibanda e o que fica em cima */
  function cobertura(B, r, x0, x1, z0, z1, y){
    const e = ESTILOS[B.estilo];
    bloco(B, x0 - .05, x1 + .05, y, y + .16, z0 - .05, z1 + .05, e.telha, 'teto');
    for (const [a, c, f, g] of [[x0, x1, z0, z0 + .16], [x0, x1, z1 - .16, z1], [x0, x0 + .16, z0 + .16, z1 - .16], [x1 - .16, x1, z0 + .16, z1 - .16]]){ bloco(B, a, c, y + .16, y + .52, f, g, e.parede, 'teto'); bloco(B, a - .03, c + .03, y + .52, y + .58, f - .03, g + .03, e.base, 'teto'); }
    for (let i = 0; i < 3; i++){ const x = x0 + 1 + r() * (x1 - x0 - 3), z = z0 + 1 + r() * (z1 - z0 - 2.4); bloco(B, x, x + .9, y + .16, y + .6, z, z + .6, '#B9BCC0', 'teto'); for (let u = x + .08; u < x + .84; u += .12) bloco(B, u, u + .05, y + .6, y + .63, z + .06, z + .54, '#6C7078', 'teto'); }
  }
  const toldo = (B, x0, x1, y, z, fundo, cores, camada = 'base') => { for (let x = x0, i = 0; x < x1 - .05; x += .45, i++){ const f = Math.min(x1, x + .45); bloco(B, x, f, y, y + .08, z - fundo, z, cores[i % 2], camada); bloco(B, x, f, y - .18, y, z - fundo, z - fundo + .06, cores[i % 2], camada); } };

  /* ---------------------------------------------------------------- a escada de vários andares
     dois lances lado a lado, em vai e volta: 5,4 m (x) por 2,4 m (z). Cada lance tem 10 degraus de 28 cm */
  const ESCADA = {comp:5.4, larg:2.4};
  function escada(B, x0, z0, andares){
    for (let k = 0; k < andares; k++){
      const za = k % 2 ? z0 + 1.2 : z0, fx0 = x0 + 1.2, fx1 = x0 + 4.2;
      for (let i = 0; i < 10; i++){
        const a = k % 2 ? fx1 - .3 * (i + 1) : fx0 + .3 * i, topo = k * H + .28 * (i + 1), baixo = k ? topo - .3 : 0, camada = camadaDe(k);
        bloco(B, a, a + .3, baixo, topo - .045, za + .05, za + 1.15, i % 2 ? '#7E7A70' : '#8C887C', camada); bloco(B, a - .012, a + .312, topo - .045, topo, za + .038, za + 1.162, '#B7B2A4', camada);
        firme(B, a, a + .3, baixo, topo, za + .05, za + 1.15, 'é a escada');
        if (i % 3 === 1){ const lz = za + (k % 2 ? .07 : 1.1); bloco(B, a + .12, a + .17, topo, topo + .86, lz, lz + .04, '#3A3D45', camada); bloco(B, a - .3, a + .6, topo + .86, topo + .9, lz - .012, lz + .052, '#6E4B2C', camada); }
      }
    }
  }
  /* a laje de um andar, com o buraco do lance que chega nela. area = {x0,x1,z0,z1}; e = o canto da escada */
  function laje(B, area, e, nivel, cor, camada){
    const y = nivel * H, lance = (nivel - 1) % 2, hz0 = e.z0 + (lance ? 1.2 : 0), hz1 = hz0 + 1.2, hx0 = e.x0 + 1.2, hx1 = e.x0 + 4.2;
    for (const [a, c, f, g] of [[area.x0, hx0, area.z0, area.z1], [hx1, area.x1, area.z0, area.z1], [hx0, hx1, area.z0, hz0], [hx0, hx1, hz1, area.z1]])
      if (c - a > .01 && g - f > .01){ bloco(B, a, c, y - LAJE, y, f, g, cor, camada); firme(B, a, c, y - LAJE, y, f, g, 'é o piso de cima'); }
  }
  /* a casinha da escada no terraço: sai para o lado da frente, do lado em que o último lance chega */
  function casinha(B, e, andares){
    const y = andares * H, chegaNoFim = (andares - 1) % 2 === 0, x0 = e.x0 - .06, x1 = e.x0 + ESCADA.comp + .06, z0 = e.z0 - .12, z1 = e.z0 + ESCADA.larg + .06;
    const vx0 = chegaNoFim ? e.x0 + 4.25 : e.x0 + .1, vx1 = vx0 + 1.05, cor = ESTILOS[B.estilo].base;
    const muro = (a, c, f, g, ya, yb) => { bloco(B, a, c, ya, yb, f, g, cor, 'teto'); firme(B, a, c, ya, yb, f, g, 'é a casinha da escada'); };
    muro(x0, vx0, z0, z0 + .12, y, y + 2.3); muro(vx1, x1, z0, z0 + .12, y, y + 2.3); muro(vx0, vx1, z0, z0 + .12, y + 2.1, y + 2.3);
    muro(x0, x1, z1 - .12, z1, y, y + 2.3); muro(x0, x0 + .12, z0 + .12, z1 - .12, y, y + 2.3); muro(x1 - .12, x1, z0 + .12, z1 - .12, y, y + 2.3);
    bloco(B, x0 - .15, x1 + .15, y + 2.3, y + 2.44, z0 - .3, z1 + .15, '#43444A', 'teto'); firme(B, x0, x1, y + 2.3, y + 2.44, z0, z1, 'é o teto da casinha');
    bloco(B, vx0 - .06, vx0, y, y + 2.14, z0 - .04, z0 - .002, '#E3DCC8', 'teto'); bloco(B, vx1, vx1 + .06, y, y + 2.14, z0 - .04, z0 - .002, '#E3DCC8', 'teto');
  }

  /* ---------------------------------------------------------------- o prédio de apartamentos: só um abre */
  /* porta e janela de um apartamento trancado, pintadas por fora da parede (não abrem) */
  function janelaVedada(B, eixo, linha, fora, c, l, y, jeito, camada){
    const p = (a, b, ya, yb, f0, f1, cor) => { const l0 = linha + fora * f0, l1 = linha + fora * f1, m0 = Math.min(l0, l1), m1 = Math.max(l0, l1); if (eixo === 'x') bloco(B, a, b, ya, yb, m0, m1, cor, camada); else bloco(B, m0, m1, ya, yb, a, b, cor, camada); };
    const a = c - l / 2, b = c + l / 2, E = T / 2;
    p(a - .06, b + .06, y - .07, y, E, E + .07, '#E3DCC8'); p(a - .05, b + .05, y + 1.05, y + 1.11, E, E + .04, '#E3DCC8');
    p(a, b, y, y + 1.05, E, E + .016, jeito === 'cortina' ? '#47565E' : jeito === 'tabuas' ? '#17181B' : jeito === 'veneziana' ? '#5E442F' : '#2E3A42');
    if (jeito === 'veneziana') for (let h = y + .08; h < y + .98; h += .12) p(a + .04, b - .04, h, h + .05, E + .016, E + .034, '#8A6136');
    else if (jeito === 'tabuas') for (let i = 0; i < 3; i++) p(a - .1 + i * .03, b + .08 - i * .03, y + .12 + i * .33, y + .28 + i * .33, E + .02 + i * .004, E + .045 + i * .004, ['#9A6F44', '#86603A', '#AA7E50'][i]);
    else { p(c - .02, c + .02, y, y + 1.05, E + .017, E + .032, '#D6D0BE'); p(a, b, y + .52, y + .555, E + .018, E + .028, '#D6D0BE'); if (jeito === 'cortina') p(a + .05, a + l * .42, y + .05, y + 1.0, E + .0162, E + .022, '#9A6A5A'); }
  }
  function edificio(B, r){
    const W = B.w, D = B.d, andares = B.andares, est = ESTILOS[B.estilo];
    const I = {x0:-W / 2 + T, x1:W / 2 - T, z0:-D / 2 + T, z1:D / 2 - T};
    const E = {x0:-ESCADA.comp / 2, z0:I.z1 - ESCADA.larg}, zs = E.z0 - 1.35, P = .86;       /* zs = parede dos apartamentos; P = meia largura do corredor de entrada */
    const abre = {andar:Math.floor(r() * andares), lado:r() < .5 ? -1 : 1}; B.apartamentoAberto = abre;
    escada(B, E.x0, E.z0, andares);
    for (let k = 0; k < andares; k++){
      const y = k * H, cam = camadaDe(k), frente = [], laterais = {'-1':[], '1':[]};
      if (!k) frente.push(porta(0, 1.2)); else frente.push(janela(0, .9));
      for (const s of [-1, 1]) if (abre.andar === k && abre.lado === s){ frente.push(janela(s * (P + (I.x1 - P) * .3), 1.1), janela(s * (P + (I.x1 - P) * .74), 1.1)); laterais[s].push(janela(-1.9, 1)); }
      casca(B, -W / 2, W / 2, -D / 2, D / 2, y, H, {frente, esquerda:laterais[-1], direita:laterais[1], fundo:[janela(-W / 2 + 1.2, .6, 1.5, .5), janela(W / 2 - 1.2, .6, 1.5, .5)]}, cam);
      if (k) laje(B, I, E, k, '#9A9488', cam);
      else { bloco(B, I.x0, I.x1, 0, .02, I.z0, I.z1, '#8E8A7E', cam); for (let x = -P + .1; x < P - .3; x += .5) for (let z = I.z0 + .1, j = 0; z < zs - .2; z += .5, j++) bloco(B, x + (j % 2) * .25, x + (j % 2) * .25 + .25, .02, .024, z, z + .25, '#6E6C65', cam); }
      /* o corredor: as paredes dos lados e as do fundo dos apartamentos */
      for (const s of [-1, 1]){
        const meu = abre.andar === k && abre.lado === s, cx = s * 1.85, num = (k + 1) + '0' + (s < 0 ? 1 : 2);
        divisoria(B, 'z', s * P, I.z0, zs, [], y, H - LAJE, cam);
        const [a, c] = s < 0 ? [I.x0, -P + t / 2] : [P - t / 2, I.x1];
        divisoria(B, 'x', zs, a, c, meu ? [porta(cx, 1)] : [], y, H - LAJE, cam);
        /* o número na porta; a trancada é pintada na parede, com cadeado, tábua ou grade */
        bloco(B, cx - .14, cx + .14, y + 2.24, y + 2.4, zs + t / 2, zs + t / 2 + .025, '#C9A23A', cam);
        if (!meu){
          const f = zs + t / 2, tipo = um(r, ['cadeado', 'tabua', 'grade', 'liso']);
          bloco(B, cx - .5, cx + .5, y + .022, y + 2.14, f, f + .03, um(r, ['#6A472C', '#5E442F', '#4D5661', '#3F5A4A']), cam);
          bloco(B, cx - .56, cx - .5, y + .022, y + 2.2, f, f + .045, '#E3DCC8', cam); bloco(B, cx + .5, cx + .56, y + .022, y + 2.2, f, f + .045, '#E3DCC8', cam); bloco(B, cx - .5, cx + .5, y + 2.14, y + 2.2, f, f + .045, '#E3DCC8', cam);
          bloco(B, cx + .28, cx + .38, y + 1.0, y + 1.1, f + .03, f + .07, '#C9A23A', cam);
          if (tipo === 'tabua') for (let i = 0; i < 2; i++) bloco(B, cx - .62 + i * .05, cx + .6 - i * .03, y + .7 + i * .75, y + .87 + i * .75, f + .046 + i * .004, f + .072 + i * .004, '#9A6F44', cam);
          if (tipo === 'grade'){ for (let x = cx - .46; x < cx + .46; x += .17) bloco(B, x, x + .028, y + .05, y + 2.1, f + .075, f + .095, '#2B2D31', cam); for (const h of [.4, 1.5]) bloco(B, cx - .5, cx + .5, y + h, y + h + .05, f + .096, f + .11, '#2B2D31', cam); }
          if (tipo === 'cadeado'){ bloco(B, cx + .24, cx + .42, y + .74, y + .9, f + .03, f + .075, '#9AA0A8', cam); bloco(B, cx + .29, cx + .37, y + .9, y + .98, f + .04, f + .06, '#4D5661', cam); }
          /* as janelas trancadas por fora */
          const jeito = () => um(r, ['cortina', 'veneziana', 'tabuas', 'vidro', 'cortina']);
          for (const q of [.3, .74]) janelaVedada(B, 'x', -D / 2 + T / 2, -1, s * (P + (I.x1 - P) * q), 1.1, y + .9, jeito(), cam);
          janelaVedada(B, 'z', s * (W / 2 - T / 2), s, -1.9, 1, y + .9, jeito(), cam);
        }
        B.etiquetas = B.etiquetas || []; B.etiquetas.push({num, andar:k, aberto:meu});
        if (meu){
          /* o apartamento que abre: sala, quarto, cozinha e banheiro, mobiliados pelo gerador */
          const area = {x0:s < 0 ? I.x0 : P + t / 2, x1:s < 0 ? -P - t / 2 : I.x1, z0:I.z0, z1:zs - t / 2};
          let salas = [], internas = [];
          for (let v = 0; v < 30; v++){
            salas = []; internas = []; dividir(r, area, ['sala', 'quarto', 'cozinha', 'banheiro'], [], salas, internas);
            const entrada = salas.find(q => cx > q.x0 + .55 && cx < q.x1 - .55 && q.z1 > area.z1 - .05);
            if (entrada && entrada.tipo !== 'banheiro' && salas.length > 2) break;
          }
          portasDeDentro(r, internas, []);
          for (const p of internas) divisoria(B, p.eixo, p.linha, p.a, p.b, p.vaos || [], y, H - LAJE, cam);
          for (const q of salas){ B.salas.push({...q, andar:k}); const c = COMODOS[q.tipo]; bloco(B, q.x0, q.x1, y, y + (k ? .012 : .026), q.z0, q.z1, c.piso, cam); mobiliar(B, r, q, y, cam, [], []); }
        }
      }
      /* o que fica no corredor do fundo, ao lado da escada */
      for (const s of [-1, 1]){
        if (r() < .7) por(B, r, um(r, ['caixotes', 'tambor', 'bau']), s < 0 ? I.x0 + .08 : I.x1 - 1.1, I.z1 - .75, 's', y, cam, 'ferramentas', 'corredor');
        bloco(B, s * 3.4 - .12, s * 3.4 + .12, y + 1.9, y + 2.1, zs + t / 2, zs + t / 2 + .05, '#E8C14A', cam);
      }
      /* sacada na frente dos andares de cima */
      if (k) for (const s of [-1, 1]){ const cx = s * (P + (I.x1 - P) * .52); bloco(B, cx - 2.2, cx + 2.2, y - .14, y - .02, -D / 2 - .6, -D / 2 - .02, est.base, cam); for (let x = cx - 2.15; x < cx + 2.15; x += .3) bloco(B, x, x + .04, y - .02, y + .52, -D / 2 - .58, -D / 2 - .54, '#2B2D31', cam); bloco(B, cx - 2.2, cx + 2.2, y + .52, y + .57, -D / 2 - .6, -D / 2 - .52, '#2B2D31', cam); if (r() < .6){ const x = cx - 1.6 + r() * 2.6; bloco(B, x, x + .5, y + .02, y + .5, -D / 2 - .5, -D / 2 - .2, um(r, ['#8E4A34', '#4B7A3A', '#2E5C99']), cam); } }
    }
    /* o terraço */
    const topo = andares * H;
    laje(B, {x0:-W / 2, x1:W / 2, z0:-D / 2, z1:D / 2}, E, andares, '#7E7A70', 'teto'); casinha(B, E, andares);
    for (const [a, c, f, g] of [[-W / 2, W / 2, -D / 2, -D / 2 + .16], [-W / 2, W / 2, D / 2 - .16, D / 2], [-W / 2, -W / 2 + .16, -D / 2 + .16, D / 2 - .16], [W / 2 - .16, W / 2, -D / 2 + .16, D / 2 - .16]]){ bloco(B, a, c, topo, topo + 1.02, f, g, est.parede, 'teto'); bloco(B, a - .03, c + .03, topo + 1.02, topo + 1.08, f - .03, g + .03, est.base, 'teto'); firme(B, a, c, topo, topo + 1.05, f, g, 'é a mureta do terraço'); }
    /* a caixa-d'água, o varal, a parabólica e a antena */
    const ax = -W / 2 + .7, az = -D / 2 + .8;
    for (const [dx, dz] of [[0, 0], [1.3, 0], [0, 1.1], [1.3, 1.1]]) bloco(B, ax + dx, ax + dx + .14, topo, topo + .6, az + dz, az + dz + .14, '#6C7078', 'teto');
    bloco(B, ax - .08, ax + 1.52, topo + .6, topo + 1.5, az - .08, az + 1.32, '#2F4E6E', 'teto'); bloco(B, ax - .12, ax + 1.56, topo + 1.5, topo + 1.6, az - .12, az + 1.36, '#26415C', 'teto'); firme(B, ax - .08, ax + 1.52, topo, topo + 1.6, az - .08, az + 1.32, 'é a caixa-d’água');
    for (const x of [1.6, 4.4]) bloco(B, x, x + .07, topo, topo + 1.6, -D / 2 + 1.2, -D / 2 + 1.27, '#6C7078', 'teto');
    bloco(B, 1.67, 4.4, topo + 1.5, topo + 1.52, -D / 2 + 1.22, -D / 2 + 1.25, '#2B2D31', 'teto'); for (let x = 1.85; x < 4.2; x += .55) bloco(B, x, x + .4, topo + .85 + r() * .2, topo + 1.5, -D / 2 + 1.205, -D / 2 + 1.265, um(r, ['#E9E4D4', '#2E5C99', '#B8352C', '#C9A23A', '#4B7A3A']), 'teto');
    bloco(B, W / 2 - 1.4, W / 2 - 1.32, topo, topo + .6, -.4, -.32, '#6C7078', 'teto'); bloco(B, W / 2 - 1.75, W / 2 - .97, topo + .6, topo + 1.3, -.42, -.36, '#C4C9D0', 'teto'); bloco(B, W / 2 - 1.4, W / 2 - 1.32, topo + .9, topo + .96, -.66, -.42, '#4D5661', 'teto');
    bloco(B, -.4, -.35, topo, topo + 2.2, -D / 2 + .5, -D / 2 + .55, '#9AA0A8', 'teto'); for (const [h, l] of [[2.15, .5], [1.9, .4], [1.65, .3]]) bloco(B, -.4 - l, -.35 + l, topo + h, topo + h + .03, -D / 2 + .515, -D / 2 + .535, '#9AA0A8', 'teto');
    /* a marquise da entrada */
    bloco(B, -1.3, 1.3, 2.42, 2.56, -D / 2 - .9, -D / 2 - .02, est.base, 'base');
  }

  /* ---------------------------------------------------------------- os comércios e serviços (um andar) */
  function loja(B, r, o){
    const x0 = -B.w / 2, x1 = B.w / 2, z0 = -B.d / 2, z1 = B.d / 2, I = {x0:x0 + T, x1:x1 - T, z0:z0 + T, z1:z1 - T};
    casca(B, x0, x1, z0, z1, 0, ALTURA, o.vaos, 'base');
    bloco(B, I.x0, I.x1, 0, .02, I.z0, I.z1, o.piso, 'base');
    if (o.xadrez) for (let x = I.x0 + .02, i = 0; x < I.x1 - .55; x += .6, i++) for (let z = I.z0 + .02 + (i % 2) * .6; z < I.z1 - .55; z += 1.2) bloco(B, x, x + .58, .02, .024, z, z + .58, o.xadrez, 'base');
    cobertura(B, r, x0, x1, z0, z1, ALTURA);
    if (o.nome) letreiro(B, o.nome, o.nomeEm || 0, ALTURA + .02, z0 - .05, B.w - .3, o.fundo, o.letra);
    for (const x of [I.x0 + 1.2, I.x1 - 1.6]) for (const z of [I.z0 + 1.2, I.z1 - 1.4]){ bloco(B, x, x + .4, ALTURA - .1, ALTURA - .04, z, z + .16, '#3A3D45', 'base'); bloco(B, x + .03, x + .37, ALTURA - .12, ALTURA - .1, z + .03, z + .13, '#F4EFD0', 'base'); }
    return I;
  }
  const grades = (B, x, l, ya, yb, z) => { for (let u = x - l / 2 + .08; u < x + l / 2; u += .16) bloco(B, u, u + .03, ya, yb, z - .15, z - .12, '#2B2D31', 'base'); for (const y of [ya + .1, yb - .15]) bloco(B, x - l / 2, x + l / 2, y, y + .04, z - .17, z - .15, '#2B2D31', 'base'); };

  function delegacia(B, r){
    const I = loja(B, r, {nome:'POLICIA', fundo:'#1F3A5F', letra:'#F4F1E6', piso:'#8E8A7E', xadrez:'#7E7A70', vaos:{frente:[porta(0, 1.4), janela(-4.2, 1.6), janela(4.2, 1.6)], fundo:[janela(-5, .6, 1.8, .4), janela(.0, .9)], esquerda:[janela(-2.4, 1.2)], direita:[janela(-2.4, 1.2)]}});
    const meio = .2, c1 = -2.9, c2 = 2;
    divisoria(B, 'x', meio, c1 + t / 2, c2 - t / 2, [porta(-.5, 1.1, {aberta:true})]); divisoria(B, 'x', meio, c2 + t / 2, I.x1, [porta(3, 1)], 0, ALTURA, 'base', '#8C9096');
    divisoria(B, 'z', c1, meio, I.z1); divisoria(B, 'z', c2, meio, I.z1, [], 0, ALTURA, 'base', '#8C9096');
    /* a cela (do lado -x): grade com a porta aberta */
    for (let x = I.x0 + .08; x < c1 - 1.2; x += .15) bloco(B, x, x + .035, 0, 2.4, meio - .02, meio + .02, '#3A3D45'); firme(B, I.x0, c1 - 1.15, 0, 2.4, meio - .04, meio + .04, 'é a grade da cela');
    for (const y of [.1, 1.2, 2.34]) bloco(B, I.x0, c1 - t / 2, y, y + .06, meio - .035, meio + .035, '#2B2D31');
    for (let z = meio + .1; z < meio + 1.0; z += .15) bloco(B, c1 - 1.15, c1 - 1.11, .02, 2.32, z, z + .035, '#3A3D45');
    sala(B, 'salao', I.x0, I.x1, I.z0, meio, 0); sala(B, 'guarda', c1, c2, meio, I.z1, 0, '#6E6256'); sala(B, 'arsenal', c2, I.x1, meio, I.z1, 0, '#55585C'); sala(B, 'quarto', I.x0, c1, meio, I.z1, 0, '#6C6F73');
    por(B, r, 'recepcao', -3.7, -1.9, 's', 0, 'base', null, 'recepção'); por(B, r, 'cadeiras_espera', 2.6, I.z0 + .5, 'n'); por(B, r, 'arquivo', I.x0 + .05, -1.4, 'l', 0, 'base', 'ferramentas'); por(B, r, 'radio_mesa', I.x1 - .65, -2.2, 'o');
    por(B, r, 'mesa_pc', c1 + .2, I.z1 - .68, 's'); por(B, r, 'mesa_pc', c1 + 1.75, I.z1 - .68, 's'); por(B, r, 'vestiario', c2 - .55, 1.4, 'o', 0, 'base', 'roupa'); por(B, r, 'arquivo', c1 + .12, 1.5, 'l');
    por(B, r, 'estante_armas', c2 + .3, I.z1 - .34, 's', 0, 'base', 'armas'); por(B, r, 'estante_armas', c2 + 2.1, I.z1 - .34, 's', 0, 'base', 'armas'); por(B, r, 'cofre', I.x1 - .58, 1.5, 'o', 0, 'base', 'armas'); por(B, r, 'cofre', I.x1 - .58, 2.5, 'o', 0, 'base', 'armas'); por(B, r, 'bancada', c2 + .12, 1.3, 'l'); por(B, r, 'caixotes', I.x1 - .75, 3.55, 'o', 0, 'base', 'armas');
    por(B, r, 'beliche', I.x0 + .05, I.z1 - 1.98, 'l'); por(B, r, 'privada', c1 - .75, I.z1 - .75, 's');
    for (const x of [-B.w / 2 + .05, 2.2]) bloco(B, x, x + (x < 0 ? B.w / 2 - 2.25 : B.w / 2 - 2.25), 1.35, 1.5, -B.d / 2 - .045, -B.d / 2 - .012, '#1F3A5F');
    /* um distintivo genérico, a luz de alerta e a antena */
    bloco(B, 1.55, 1.95, 1.7, 2.15, -B.d / 2 - .07, -B.d / 2 - .004, '#C9A23A'); bloco(B, 1.63, 1.87, 1.6, 1.7, -B.d / 2 - .069, -B.d / 2 - .0045, '#C9A23A'); bloco(B, 1.67, 1.83, 1.84, 2.0, -B.d / 2 - .085, -B.d / 2 - .071, '#1F3A5F');
    bloco(B, -.5, 0, 2.46, 2.58, -B.d / 2 - .3, -B.d / 2 - .04, '#B8352C'); bloco(B, 0, .5, 2.46, 2.58, -B.d / 2 - .301, -B.d / 2 - .041, '#2E5C99');
    bloco(B, 4.8, 4.88, ALTURA + .16, ALTURA + 3.6, 2.4, 2.48, '#9AA0A8', 'teto'); for (const [h, l] of [[3.5, .7], [3.0, .5], [2.5, .35]]) bloco(B, 4.84 - l, 4.84 + l, ALTURA + h, ALTURA + h + .05, 2.42, 2.46, '#9AA0A8', 'teto');
  }
  function postoSaude(B, r){
    const I = loja(B, r, {nome:'POSTO DE SAUDE', fundo:'#2F7A4F', letra:'#F4F1E6', piso:'#C9CEC6', xadrez:'#B7BDB6', vaos:{frente:[porta(0, 1.4), janela(-3.1, 1.6), janela(3.1, 1.6)], fundo:[janela(-3, 1), janela(1, .9)], esquerda:[janela(-1.6, 1.2)], direita:[janela(-1.6, 1.2)]}});
    const m = .1, a = -1.4, c = 2.4;
    divisoria(B, 'x', m, I.x0, I.x1, [porta(-3.2, 1), porta(.4, 1), porta(3.6, .9)]); divisoria(B, 'z', a, m + t / 2, I.z1); divisoria(B, 'z', c, m + t / 2, I.z1);
    sala(B, 'salao', I.x0, I.x1, I.z0, m); sala(B, 'enfermaria', I.x0, a, m, I.z1); sala(B, 'deposito_remedio', a, c, m, I.z1, 0, '#A8ADA8'); sala(B, 'banheiro', c, I.x1, m, I.z1, 0, '#A9C4C9');
    por(B, r, 'recepcao', -3.3, -1.5, 's'); por(B, r, 'cadeiras_espera', 2, I.z0 + .45, 'n'); por(B, r, 'cadeiras_espera', I.x1 - .56, -2.9, 'o');
    por(B, r, 'maca', I.x0 + .1, I.z1 - .82, 's'); por(B, r, 'mesa_pc', I.x0 + .1, 1.2, 'l'); por(B, r, 'armario', a - .55, 2.2, 'o', 0, 'base', 'remedio');
    por(B, r, 'remedios', a + .15, I.z1 - .42, 's', 0, 'base', 'remedio'); por(B, r, 'remedios', a + 1.3, I.z1 - .42, 's', 0, 'base', 'remedio'); por(B, r, 'geladeira', c - .72, 1.4, 'o', 0, 'base', 'remedio'); por(B, r, 'lavatorio', a + .1, 1.5, 'l');
    por(B, r, 'privada', c + .5, I.z1 - .74, 's'); por(B, r, 'lavatorio', I.x1 - .47, 1.4, 'o');
    cruzVerde(B, B.w / 2 - .75, 2.15, -B.d / 2 - .005, '#2F9A5F'); toldo(B, -1.3, 1.3, 2.36, -B.d / 2 - .02, .8, ['#2F7A4F', '#E9E7DD']);
  }
  function mercado(B, r){
    const I = loja(B, r, {nome:'SUPERMERCADO', fundo:'#B8352C', letra:'#F4F1E6', piso:'#C9C5B8', xadrez:'#B9B2A2', vaos:{frente:[janela(-5.5, 2.6, .35, 1.9), porta(-1.2, 1.4), porta(1.2, 1.4), janela(5.5, 2.6, .35, 1.9)], fundo:[porta(-6.2, 1)], esquerda:[janela(-2, 1.4, 1.7, .6)], direita:[janela(-2, 1.4, 1.7, .6)]}});
    const dep = 3.5;                                              /* o depósito, atrás, do lado -x */
    divisoria(B, 'z', -4.6, dep - 1.6, I.z1); divisoria(B, 'x', dep - 1.6, I.x0, -4.6 - t / 2, [porta(-6.2, 1)]);
    sala(B, 'loja', -4.6, I.x1, I.z0, I.z1); sala(B, 'deposito', I.x0, -4.6, dep - 1.6, I.z1, 0, '#77726A');
    for (const z of [-1.5, .9, 3.1]) for (const x of [-3.6, -1, 1.6, 4.2]) if (!(x > 3.5 && z > 2.5)) por(B, r, 'gondola', x, z, 's', 0, 'base', 'comida');
    for (const x of [-3.5, -.9, 1.7]) por(B, r, 'caixa_mercado', x, -3.55, 's', 0, 'base', null, 'caixas');
    for (let i = 0; i < 4; i++) por(B, r, 'geladeira_bebidas', -4.4 + i * 1.28, I.z1 - .64, 's', 0, 'base', 'comida');
    for (const z of [-1.6, .0, 1.6]) por(B, r, 'freezer', I.x1 - .66, z, 'o', 0, 'base', 'comida');
    por(B, r, 'banca_frutas', I.x0 + .05, -3.2, 'l'); por(B, r, 'banca_frutas', I.x0 + .05, -1.5, 'l');
    for (const [x, z] of [[I.x0 + .1, I.z1 - .75], [I.x0 + 1.25, I.z1 - .75]]) por(B, r, 'caixotes', x, z, 's', 0, 'base', 'comida'); por(B, r, 'prateleira', I.x0 + .05, dep - .6, 'l', 0, 'base', 'comida');
    toldo(B, -B.w / 2 + .3, B.w / 2 - .3, 2.34, -B.d / 2 - .02, .75, ['#B8352C', '#E9E7DD']);
  }
  function convenienciaDentro(B, r, I){
    por(B, r, 'recepcao', I.x1 - 2.5, I.z0 + 1.0, 's', 0, 'base', 'comida', 'balcão');
    por(B, r, 'gondola', I.x0 + 1.2, -.35, 's', 0, 'base', 'comida');
    for (let i = 0; i < 3; i++) por(B, r, 'geladeira_bebidas', I.x0 + .15 + i * 1.28, I.z1 - .64, 's', 0, 'base', 'comida');
    por(B, r, 'prateleira', I.x1 - .42, .5, 'o', 0, 'base', 'comida'); por(B, r, 'freezer', I.x0 + .05, -2.1, 'l', 0, 'base', 'comida'); por(B, r, 'prateleira', I.x1 - 1.5, I.z1 - .42, 's', 0, 'base', 'comida');
  }
  function conveniencia(B, r){
    const I = loja(B, r, {nome:'CONVENIENCIA', fundo:'#E8A23A', letra:'#1D1E21', piso:'#C9C5B8', xadrez:'#B9B2A2', vaos:{frente:[porta(1.2, 1.2), janela(-1.9, 2.6, .5, 1.7)], esquerda:[janela(.4, 1, 1.7, .5)]}});
    sala(B, 'loja', I.x0, I.x1, I.z0, I.z1); convenienciaDentro(B, r, I);
    toldo(B, -B.w / 2 + .2, B.w / 2 - .2, 2.34, -B.d / 2 - .02, .7, ['#E8A23A', '#2B2D31']);
  }
  function eletronicos(B, r){
    const I = loja(B, r, {nome:'ELETRONICOS', fundo:'#2B2D31', letra:'#5FD0E8', piso:'#6C6F73', xadrez:'#62656A', vaos:{frente:[porta(-1.9, 1.2), janela(1.4, 3, .5, 1.7)], direita:[janela(.2, 1, 1.7, .5)]}});
    sala(B, 'loja', I.x0, I.x1, I.z0, I.z1);
    for (let i = 0; i < 3; i++) por(B, r, 'parede_tv', I.x0 + .2 + i * 2.1, I.z1 - .42, 's', 0, 'base', 'ferramentas');
    por(B, r, 'vitrine_eletro', -2.6, -.5, 's', 0, 'base', 'ferramentas'); por(B, r, 'vitrine_eletro', .6, -.5, 's', 0, 'base', 'ferramentas'); por(B, r, 'vitrine_eletro', I.x1 - 2, 1.2, 's');
    por(B, r, 'bancada', I.x0 + .05, .3, 'l', 0, 'base', 'ferramentas'); por(B, r, 'mesa_pc', I.x1 - .68, -1.9, 'o'); por(B, r, 'prateleira', I.x0 + .05, -2.3, 'l', 0, 'base', 'ferramentas');
  }
  function lojaArmas(B, r){
    const I = loja(B, r, {nome:'ARMAS', fundo:'#3F4A2E', letra:'#E8C14A', piso:'#55585C', vaos:{frente:[porta(1.8, 1.1), janela(-1.5, 2, 1.0, 1.1)]}});
    sala(B, 'balcao', I.x0, I.x1, I.z0, .4); sala(B, 'arsenal', I.x0, I.x1, .4, I.z1);
    grades(B, -1.5, 2.1, 1.0, 2.1, -B.d / 2);
    por(B, r, 'vitrine_armas', -3.3, -.2, 's', 0, 'base', 'armas'); por(B, r, 'vitrine_armas', -1.55, -.2, 's', 0, 'base', 'armas'); por(B, r, 'vitrine_armas', .2, -.2, 's');
    for (let i = 0; i < 3; i++) por(B, r, 'estante_armas', I.x0 + .2 + i * 1.7, I.z1 - .34, 's', 0, 'base', 'armas');
    por(B, r, 'cofre', I.x1 - .58, 1.4, 'o', 0, 'base', 'armas'); por(B, r, 'bancada', I.x0 + .05, .9, 'l'); por(B, r, 'prateleira', I.x0 + .05, -2.4, 'l', 0, 'base', 'ferramentas'); por(B, r, 'posto', I.x1 - .62, -2.2, 'o');
  }
  /* um carro sem marca no elevador */
  function carroNoElevador(B, x, z){
    for (const dx of [-1.15, 1.05]){ bloco(B, x + dx, x + dx + .1, 0, 2.1, z - .12, z + .12, '#C9A23A'); firme(B, x + dx, x + dx + .1, 0, 2.1, z - .12, z + .12, 'é a coluna do elevador'); bloco(B, x + dx - .08, x + dx + .18, 0, .04, z - .22, z + .22, '#4D5661'); }
    for (const dz of [-.9, .82]) bloco(B, x - 1.05, x + 1.05, .86, .93, z + dz, z + dz + .08, '#6C7078');
    if (typeof construirCarro !== 'function'){ bloco(B, x - .85, x + .85, .93, 1.35, z - 1.75, z + 1.75, '#7A2A24'); bloco(B, x - .78, x + .78, 1.35, 1.85, z - .75, z + .95, '#7A2A24'); bloco(B, x - .8, x + .8, 1.45, 1.74, z - .62, z + .82, '#33434C'); bloco(B, x - .74, x + .74, 1.46, 1.73, z - .765, z + .965, '#33434C'); bloco(B, x - .82, x + .82, 1.45, 1.74, z + .05, z + .13, '#5A1E1A'); }
    if (carroDaGaragem(B, x, z)){ firme(B, x - 1.06, x + 1.06, .7, 2.5, z - 2.26, z + 2.26, 'é o carro no elevador'); return; }
    for (const dx of [-.95, .73]) for (const dz of [-1.35, .85]){ bloco(B, x + dx, x + dx + .22, .72, 1.16, z + dz, z + dz + .5, '#17171A'); bloco(B, x + dx - (dx < 0 ? .015 : -.22), x + dx + (dx < 0 ? 0 : .235), .84, 1.04, z + dz + .15, z + dz + .35, '#9AA0A8'); }
    for (const dx of [-.62, .34]){ bloco(B, x + dx, x + dx + .28, 1.08, 1.22, z - 1.77, z - 1.75, '#F4EFD0'); bloco(B, x + dx, x + dx + .28, 1.08, 1.22, z + 1.75, z + 1.77, '#C4352C'); }
    firme(B, x - 1.06, x + 1.06, .7, 2.5, z - 2.26, z + 2.26, 'é o carro no elevador');
  }
  /* o carro é o mesmo modelo da Garagem (veiculos.js). Sem ele carregado, fica o desenho simples */
  function carroDaGaragem(B, x, z){
    if (typeof construirCarro !== 'function' || typeof paletaCarro !== 'function') return false;
    const carro = construirCarro('sedan', {estado:'abandonado', ferrugem:1}), pega = paletaCarro('#7A2A24'), alto = .72;
    for (const parte of carro.partes){
      if (parte.grupo === 'interior') continue;
      for (const [cx, cy, cz, w, h, d, mat] of parte.caixas){
        if (Math.max(w * h, w * d, h * d) < .004) continue;
        const cor = mat === 'v_vidro' ? '#33434C' : pega(mat);
        bloco(B, x + cx - w / 2, x + cx + w / 2, alto + cy, alto + cy + h, z + cz - d / 2, z + cz + d / 2, /^#[0-9a-fA-F]{6}$/.test(cor) ? cor : '#7A2A24', 'base');
      }
    }
    return true;
  }
  function oficinaMec(B, r){
    /* a frente da oficina é um portão grande aberto: duas paredes e a verga */
    const x0 = -B.w / 2, x1 = B.w / 2, z0 = -B.d / 2, z1 = B.d / 2, I = {x0:x0 + T, x1:x1 - T, z0:z0 + T, z1:z1 - T}, e = ESTILOS[B.estilo];
    const lado = (eixo, linha, a, b, fora, v = []) => parede(B, {eixo, linha, a, b, y0:0, alt:ALTURA, esp:T, vaos:v, fora, cor:e.parede, estilo:e});
    lado('x', z0 + T / 2, x0, -3.2, -1, [janela(-4.6, 1.2, 1.2, .9)]); lado('x', z0 + T / 2, 2.2, x1, -1, [porta(4.1, 1)]);
    bloco(B, -3.2, 2.2, 2.5, ALTURA, z0, z0 + T, e.parede); firme(B, -3.2, 2.2, 2.5, ALTURA, z0, z0 + T);
    bloco(B, -3.2, 2.2, 2.3, 2.5, z0 - .08, z0 - .002, '#4D5661'); for (let y = 2.33; y < 2.48; y += .05) bloco(B, -3.15, 2.15, y, y + .02, z0 - .095, z0 - .081, '#9AA0A8');
    for (const x of [-3.2, 2.12]) for (let y = 0; y < 2.3; y += .32) bloco(B, x, x + .08, y + .02, y + .16, z0 - .05, z0 - .002, '#E8C14A');
    lado('x', z1 - T / 2, x0, x1, 1, [janela(-3, 1.2, 1.7, .6), janela(1, 1.2, 1.7, .6)]); lado('z', x0 + T / 2, z0 + T, z1 - T, -1); lado('z', x1 - T / 2, z0 + T, z1 - T, 1, [janela(1.8, .9)]);
    bloco(B, I.x0, I.x1, 0, .02, I.z0, I.z1, '#5E5C58'); for (let i = 0; i < 24; i++){ const x = I.x0 + .3 + r() * (B.w - 1.6), z = I.z0 + .3 + r() * (B.d - 1.4); bloco(B, x, x + .2 + r() * .5, .02, .021 + i * .0002, z, z + .15 + r() * .4, um(r, ['#3A3936', '#4A4844', '#6E6C66'])); }
    cobertura(B, r, x0, x1, z0, z1, ALTURA); letreiro(B, 'OFICINA', -.5, ALTURA + .1, z0 - .1, 6, '#E8C14A', '#1D1E21');
    divisoria(B, 'z', 3, -.2, I.z1, [porta(1.2, 1, {aberta:true})]); divisoria(B, 'x', -.2, 3 + t / 2, I.x1);
    sala(B, 'oficina', I.x0, 3, I.z0, I.z1); sala(B, 'loja', 3, I.x1, I.z0, -.2); sala(B, 'guarda', 3, I.x1, -.2, I.z1, 0, '#6E6256');
    carroNoElevador(B, -1.3, .1);
    por(B, r, 'bancada', I.x0 + .1, I.z1 - .6, 's', 0, 'base', 'ferramentas'); por(B, r, 'bancada', .2, I.z1 - .6, 's', 0, 'base', 'ferramentas'); por(B, r, 'compressor', I.x0 + .05, -.2, 'l');
    por(B, r, 'pneus', I.x0 + .08, -3.9, 'l'); por(B, r, 'pneus', I.x0 + .08, -2.9, 'l'); por(B, r, 'pneus', I.x0 + .08, 1.4, 'l'); por(B, r, 'tambor', 2.22, I.z1 - .66, 's'); por(B, r, 'tambor', 2.25, 2.4, 'o');
    por(B, r, 'mesa_pc', I.x1 - .68, 2.0, 'o'); por(B, r, 'arquivo', I.x1 - .55, 3.4, 'o'); por(B, r, 'recepcao', 3.3, -1.7, 's'); por(B, r, 'prateleira', I.x1 - .42, -3.3, 'o', 0, 'base', 'ferramentas');
  }
  function postoCombustivel(B, r){
    /* a loja nos fundos e, na frente, a cobertura com três bombas */
    const x0 = -B.w / 2, z0 = -B.d / 2, frenteDaLoja = .8, lx0 = -5, lx1 = 5, z1 = B.d / 2, e = ESTILOS[B.estilo];
    casca(B, lx0, lx1, frenteDaLoja, z1, 0, ALTURA, {frente:[porta(1.4, 1.3), janela(-2, 3, .5, 1.7)], esquerda:[janela((frenteDaLoja + z1) / 2, 1.2, 1.7, .5)]}, 'base');
    const I = {x0:lx0 + T, x1:lx1 - T, z0:frenteDaLoja + T, z1:z1 - T};
    bloco(B, I.x0, I.x1, 0, .022, I.z0, I.z1, '#C9C5B8'); cobertura(B, r, lx0, lx1, frenteDaLoja, z1, ALTURA); letreiro(B, 'CONVENIENCIA', 0, ALTURA + .02, frenteDaLoja - .05, 8, '#E8A23A', '#1D1E21');
    sala(B, 'loja', I.x0, I.x1, I.z0, I.z1);
    por(B, r, 'recepcao', I.x1 - 2.4, I.z0 + 1.4, 's', 0, 'base', 'comida'); por(B, r, 'gondola', I.x0 + 1.2, 3.6, 's', 0, 'base', 'comida');
    for (let i = 0; i < 4; i++) por(B, r, 'geladeira_bebidas', I.x0 + .2 + i * 1.3, I.z1 - .64, 's', 0, 'base', 'comida'); por(B, r, 'freezer', I.x0 + .05, 2.2, 'l', 0, 'base', 'comida'); por(B, r, 'prateleira', I.x1 - .42, 4.2, 'o', 0, 'base', 'comida');
    /* o pátio e a cobertura alta das bombas ('rua' = sempre desenhado, mesmo de longe) */
    bloco(B, x0, -x0, 0, .012, z0, frenteDaLoja - .02, '#6E6C66', 'rua');
    for (const x of [-6, 6]) for (const z of [-5.6, -1.8]){ bloco(B, x - .15, x + .15, .012, 3.7, z - .15, z + .15, '#B9BCC0', 'rua'); firme(B, x - .15, x + .15, 0, 3.7, z - .15, z + .15, 'é a coluna'); bloco(B, x - .19, x + .19, .012, .5, z - .19, z + .19, '#E8C14A', 'rua'); }
    bloco(B, -6.8, 6.8, 3.7, 4.1, -6.5, -1, '#E9E7DD', 'teto'); bloco(B, -6.86, 6.86, 3.78, 4.0, -6.56, -.94, '#B8352C', 'teto'); bloco(B, -6.5, 6.5, 4.1, 4.18, -6.2, -1.3, '#9AA0A8', 'teto');
    letreiro(B, 'COMBUSTIVEL', 0, 3.89, -6.56, 9, '#2B2D31', '#E8C14A', 'teto');
    for (const x of [-3.8, 0, 3.8]){
      bloco(B, x - .45, x + .45, .012, .16, -4.8, -2.5, '#A29D90', 'rua');
      for (const z of [-4.25, -3.15]){ bloco(B, x - .26, x + .26, .16, 1.45, z - .2, z + .2, '#B8352C', 'rua'); bloco(B, x - .3, x + .3, 1.45, 1.65, z - .24, z + .24, '#E9E7DD', 'rua'); for (const s of [-1, 1]){ bloco(B, x - .18, x + .18, .95, 1.3, z + s * .2, z + s * .215, '#1D2A33', 'rua'); bloco(B, x - .14, x + .14, 1.12, 1.2, z + s * .215, z + s * .222, '#7FD0A8', 'rua'); } bloco(B, x + .26, x + .36, .5, 1.1, z - .06, z + .06, '#17171A', 'rua'); bloco(B, x + .36, x + .4, .2, .5, z - .03, z + .03, '#17171A', 'rua'); }
      firme(B, x - .45, x + .45, 0, 1.65, -4.8, -2.5, 'é a bomba de combustível');
    }
    /* o totem dos preços (sem número) */
    bloco(B, -x0 - .5, -x0 - .35, 0, 3.2, z0 + .3, z0 + .45, '#6C7078', 'rua'); bloco(B, -x0 - 1.15, -x0 - .02, 2.0, 3.6, z0 + .26, z0 + .49, '#B8352C', 'rua'); for (let y = 2.16; y < 3.4; y += .34) bloco(B, -x0 - 1.03, -x0 - .14, y, y + .22, z0 + .22, z0 + .259, '#1D1E21', 'rua'); firme(B, -x0 - .5, -x0 - .35, 0, 3.2, z0 + .3, z0 + .45, 'é o totem');
  }
  function hospital(B, r){
    const W = B.w, D = B.d, I = {x0:-W / 2 + T, x1:W / 2 - T, z0:-D / 2 + T, z1:D / 2 - T}, E = {x0:-ESCADA.comp / 2, z0:I.z1 - ESCADA.larg};
    escada(B, E.x0, E.z0, B.andares);
    for (let k = 0; k < B.andares; k++){
      const y = k * H, cam = camadaDe(k), fila = [-7, -4.4, 4.4, 7].map(x => janela(x, 1.6, .9, 1.15));
      casca(B, -W / 2, W / 2, -D / 2, D / 2, y, H, {frente:k ? [...fila, janela(-1.5, 1.6, .9, 1.15), janela(1.5, 1.6, .9, 1.15)] : [...fila, porta(-.9, 1.5), porta(.9, 1.5)], esquerda:[janela(-2.6, 1.4), janela(1.4, 1.4)], direita:[janela(-2.6, 1.4), janela(1.4, 1.4)], fundo:[janela(-6, 1.2), janela(6, 1.2)]}, cam);
      if (k) laje(B, I, E, k, '#A8ADA8', cam);
      bloco(B, I.x0, E.x0 - .1, y, y + (k ? .012 : .024), I.z0, I.z1, '#C9CEC6', cam); bloco(B, E.x0 + ESCADA.comp + .1, I.x1, y, y + (k ? .012 : .024), I.z0, I.z1, '#C9CEC6', cam); bloco(B, E.x0 - .1, E.x0 + ESCADA.comp + .1, y, y + (k ? .011 : .023), I.z0, E.z0 - .1, '#B7BDB6', cam);
      const alto = H - LAJE;
      for (const s of [-1, 1]){
        divisoria(B, 'z', s * 3.3, I.z0 + 2.6, I.z1, [porta(-.4, 1.3, {aberta:true})], y, alto, cam, '#D5DAD2');
        divisoria(B, 'x', 2, s < 0 ? I.x0 : 3.3 + t / 2, s < 0 ? -3.3 - t / 2 : I.x1, [porta(s * 5.2, 1.2)], y, alto, cam, '#D5DAD2');
        const bx = x => s < 0 ? -x : x;
        /* os leitos: térreo = pronto-socorro; em cima = internação */
        for (let i = 0; i < (k ? 3 : 2); i++){ const z = -4.6 + i * 2.05; por(B, r, 'maca', s < 0 ? I.x0 + .08 : I.x1 - 1.98, z, 's', y, cam, null, k ? 'internação' : 'pronto-socorro'); bloco(B, bx(I.x1 - 2.1), bx(I.x1 - 2.1) + .05, y + .02, y + 1.7, z + .9, z + .95, '#9AA0A8', cam); bloco(B, bx(I.x1 - 2.1) - .06, bx(I.x1 - 2.1) + .11, y + 1.5, y + 1.7, z + .89, z + .96, '#8FB4BC', cam); }
        por(B, r, 'armario', s < 0 ? -4.55 : 3.5, .8, s < 0 ? 'o' : 'l', y, cam, 'remedio');
        if (s < 0){ por(B, r, 'remedios', I.x0 + .3, I.z1 - .42, 's', y, cam, 'remedio'); por(B, r, 'remedios', I.x0 + 1.5, I.z1 - .42, 's', y, cam, 'remedio'); por(B, r, k ? 'maca' : 'geladeira', -5.8, 2.6, 'n', y, cam, 'remedio'); por(B, r, 'lavatorio', I.x0 + .05, 2.8, 'l', y, cam); }
        else { por(B, r, 'mesa_pc', 6.6, I.z1 - .68, 's', y, cam); por(B, r, 'maca', 3.6, I.z1 - .82, 's', y, cam); por(B, r, 'arquivo', I.x1 - .55, 2.5, 'o', y, cam); }
        B.salas.push({tipo:'enfermaria', x0:s < 0 ? I.x0 : 3.3, x1:s < 0 ? -3.3 : I.x1, z0:I.z0, z1:2, andar:k}, {tipo:s < 0 ? 'deposito_remedio' : 'guarda', x0:s < 0 ? I.x0 : 3.3, x1:s < 0 ? -3.3 : I.x1, z0:2, z1:I.z1, andar:k});
      }
      if (!k){ por(B, r, 'recepcao', -1.1, -.4, 's', y, cam, null, 'recepção'); for (const x of [-3.1, 1.3]) por(B, r, 'cadeiras_espera', x, I.z0 + 1.5, 'n', y, cam); }
      else { por(B, r, 'recepcao', -1.1, -.6, 's', y, cam, null, 'posto de enfermagem'); for (const x of [-3.0, 1.2]) por(B, r, 'cadeiras_espera', x, I.z0 + .2, 'n', y, cam); }
      B.salas.push({tipo:'salao', x0:-3.3, x1:3.3, z0:I.z0, z1:E.z0, andar:k});
    }
    /* o terraço com o heliponto, a mureta e a casinha */
    const topo = B.andares * H, e = ESTILOS[B.estilo];
    laje(B, {x0:-W / 2, x1:W / 2, z0:-D / 2, z1:D / 2}, E, B.andares, '#7E7A70', 'teto'); casinha(B, E, B.andares);
    for (const [a, c, f, g] of [[-W / 2, W / 2, -D / 2, -D / 2 + .16], [-W / 2, W / 2, D / 2 - .16, D / 2], [-W / 2, -W / 2 + .16, -D / 2 + .16, D / 2 - .16], [W / 2 - .16, W / 2, -D / 2 + .16, D / 2 - .16]]){ bloco(B, a, c, topo, topo + 1.02, f, g, e.parede, 'teto'); bloco(B, a - .03, c + .03, topo + 1.02, topo + 1.08, f - .03, g + .03, e.base, 'teto'); firme(B, a, c, topo, topo + 1.05, f, g, 'é a mureta do terraço'); }
    for (const [a, c, f, g] of [[-8.2, -4.2, -4.6, -4.4], [-8.2, -4.2, -.8, -.6], [-8.2, -8.0, -4.4, -.8], [-4.4, -4.2, -4.4, -.8], [-7.2, -6.9, -3.7, -1.5], [-5.5, -5.2, -3.7, -1.5], [-6.9, -5.5, -2.75, -2.45]]) bloco(B, a, c, topo, topo + .012, f, g, '#F4F1E6', 'teto');
    letreiro(B, 'HOSPITAL', 0, topo + .5, -D / 2 - .1, 9, '#E9E7DD', '#B8352C', 'teto');
    cruzVerde(B, -4.6, topo + .5, -D / 2 - .11, '#C4352C', 'teto'); cruzVerde(B, 4.6, topo + .5, -D / 2 - .11, '#C4352C', 'teto');
    bloco(B, -3, 3, 2.5, 2.66, -D / 2 - 2.2, -D / 2 - .02, '#E9E7DD'); bloco(B, -3.04, 3.04, 2.52, 2.62, -D / 2 - 2.24, -D / 2 - 2.18, '#B8352C');
    for (const x of [-2.9, 2.78]){ bloco(B, x, x + .12, 0, 2.5, -D / 2 - 2.12, -D / 2 - 2.0, '#9AA0A8', 'rua'); firme(B, x, x + .12, 0, 2.5, -D / 2 - 2.12, -D / 2 - 2.0, 'é a coluna'); }
  }

  /* ---------------------------------------------------------------- barraquinhas e pontos de ônibus (ficam na calçada) */
  function barraca(B, r, o){
    for (const x of [-1.05, .99]) for (const z of [-.62, .56]) { bloco(B, x, x + .06, 0, 2.12, z, z + .06, '#6C7078', 'rua'); firme(B, x, x + .06, 0, 2.12, z, z + .06, 'é a barraca'); }
    bloco(B, -.98, .98, .08, .94, -.5, .1, o.corpo, 'rua'); bloco(B, -1.02, 1.02, .94, 1.0, -.58, .16, '#C9C5B8', 'rua'); firme(B, -1.0, 1.0, 0, 1.0, -.55, .12, 'é o balcão da barraca');
    for (let x = -.9; x < .85; x += .36) bloco(B, x, x + .28, .2, .78, -.515, -.501, o.faixa, 'rua');
    for (const x of [-.8, .68]) bloco(B, x, x + .12, 0, .2, -.58, -.46, '#17171A', 'rua');
    for (let x = -1.18, i = 0; x < 1.14; x += .29, i++){ const c = o.lona[i % 2]; bloco(B, x, x + .29, 2.12, 2.2, -.5, .5, c, 'rua'); bloco(B, x, x + .29, 2.04, 2.12, -.8, -.5, c, 'rua'); bloco(B, x, x + .29, 1.92, 2.04, -.84, -.79, c, 'rua'); bloco(B, x, x + .29, 2.04, 2.12, .5, .72, c, 'rua'); }
    o.coisas(B, r);
  }
  const monte = (B, x, y, z, cor, nx = 4, nz = 3) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) bloco(B, x + i * .085, x + i * .085 + .075, y, y + .07 + ((i + j) % 2) * .025, z + j * .085, z + j * .085 + .075, cor, 'rua'); };
  const BARRACAS = {
    barraca_lanche:{nome:'Barraca de pastel e lanche', corpo:'#B8352C', faixa:'#E9E4D4', lona:['#B8352C', '#E9E4D4'], coisas(B){ bloco(B, -.85, -.2, 1.0, 1.2, -.4, .05, '#9AA0A8', 'rua'); bloco(B, -.8, -.25, 1.2, 1.22, -.35, 0, '#3A3D45', 'rua'); for (let i = 0; i < 5; i++) bloco(B, -.05 + i * .13, .06 + i * .13, 1.0, 1.05, -.42, -.2, '#D9A24A', 'rua'); bloco(B, .6, .72, 1.0, 1.3, -.1, .04, '#C4352C', 'rua'); bloco(B, .76, .88, 1.0, 1.3, -.1, .04, '#E8C14A', 'rua'); bloco(B, .45, .95, .1, .75, .2, .5, '#3F5A6E', 'rua'); }},
    barraca_frutas:{nome:'Barraca de frutas', corpo:'#6E4B2C', faixa:'#AD8150', lona:['#4B7A3A', '#E9E4D4'], coisas(B){ ['#C4352C', '#E8A23A', '#E8D83A', '#6FA23A', '#7A3A6A'].forEach((c, i) => { const x = -.94 + i * .38; bloco(B, x, x + .35, 1.0, 1.05, -.46, -.14, '#AD8150', 'rua'); monte(B, x + .01, 1.05, -.44, c); }); for (const x of [-.8, .35]){ bloco(B, x, x + .45, 0, .3, .24, .6, '#8A6136', 'rua'); monte(B, x + .04, .3, .28, '#E8A23A', 4, 3); } }},
    barraca_camelo:{nome:'Barraca de camelô', corpo:'#2F4E6E', faixa:'#527186', lona:['#2F4E6E', '#E8C14A'], coisas(B, r){ for (let x = -.9; x < .8; x += .2){ const c = um(r, PRODUTOS); bloco(B, x, x + .14, 1.0, 1.03, -.46, -.3, c, 'rua'); bloco(B, x + .02, x + .12, 1.0, 1.02 + r() * .08, -.22, -.08, um(r, ['#1D1E21', '#E9E4D4']), 'rua'); } bloco(B, -.95, .95, 1.9, 1.94, .02, .06, '#9AA0A8', 'rua'); for (let x = -.88; x < .8; x += .3) bloco(B, x, x + .22, 1.3 + r() * .15, 1.9, .025, .055, um(r, PRODUTOS), 'rua'); }},
    barraca_caldo:{nome:'Carrinho de caldo e bebidas', corpo:'#E8A23A', faixa:'#6E4B2C', lona:['#E8A23A', '#2F7A4F'], coisas(B){ for (const x of [-.78, -.38]){ bloco(B, x, x + .3, 1.0, 1.34, -.4, -.1, '#C4C9D0', 'rua'); bloco(B, x - .02, x + .32, 1.34, 1.38, -.42, -.08, '#9AA0A8', 'rua'); bloco(B, x + .12, x + .18, 1.08, 1.13, -.45, -.4, '#17171A', 'rua'); } for (let i = 0; i < 5; i++) bloco(B, .1 + i * .15, .19 + i * .15, 1.0, 1.14, -.4, -.31, '#E9E4D4', 'rua'); bloco(B, .15, .85, 1.0, 1.28, -.14, .1, '#2E5C99', 'rua'); }},
  };
  function pontoCoberto(B){
    bloco(B, -1.7, 1.7, 0, .04, -.75, .75, '#A29D90', 'rua');
    for (const x of [-1.6, 1.5]){ bloco(B, x, x + .1, .04, 2.35, .5, .6, '#3F5A6E', 'rua'); firme(B, x, x + .1, 0, 2.35, .5, .6, 'é o ponto de ônibus'); }
    bloco(B, -1.75, 1.75, 2.35, 2.45, -.7, .75, '#2F4E6E', 'rua'); bloco(B, -1.78, 1.78, 2.45, 2.5, -.73, .78, '#B9BCC0', 'rua');
    bloco(B, -1.5, -.2, .7, 1.9, .52, .56, '#8FB4BC', 'rua'); bloco(B, .2, 1.5, .7, 1.9, .52, .56, '#8FB4BC', 'rua'); firme(B, -1.6, 1.6, 0, 1.9, .5, .6, 'é o ponto de ônibus'); for (const y of [.66, 1.9]) bloco(B, -1.5, 1.5, y, y + .05, .51, .57, '#3F5A6E', 'rua');
    bloco(B, -.18, .18, 1.0, 1.8, .5, .519, '#E9E4D4', 'rua'); for (let y = 1.12; y < 1.7; y += .13) bloco(B, -.13, .13, y, y + .04, .492, .499, '#6C7078', 'rua');
    bloco(B, -1.2, 1.2, .42, .5, .12, .46, '#8A6136', 'rua'); for (const x of [-1.1, -.04, 1.0]) bloco(B, x, x + .08, .04, .42, .2, .4, '#4D5661', 'rua'); firme(B, -1.2, 1.2, 0, .5, .14, .46, 'é o banco');
    letreiro(B, 'ONIBUS', 0, 2.2, -.66, 2.4, '#E8C14A', '#1D1E21', 'rua');
  }
  function pontoSimples(B){
    bloco(B, -.04, .04, 0, 2.4, -.04, .04, '#9AA0A8', 'rua'); firme(B, -.05, .05, 0, 2.4, -.05, .05, 'é o poste do ponto'); bloco(B, -.16, .16, 0, .05, -.16, .16, '#8C887C', 'rua');
    letreiro(B, 'ONIBUS', 0, 2.55, -.02, 1.6, '#2F4E6E', '#F4F1E6', 'rua');
    bloco(B, -.14, .14, 1.35, 1.75, -.07, -.045, '#E9E4D4', 'rua'); for (let y = 1.43; y < 1.7; y += .08) bloco(B, -.1, .1, y, y + .025, -.078, -.071, '#6C7078', 'rua');
    bloco(B, .3, 1.3, .4, .47, -.12, .22, '#8A6136', 'rua'); for (const x of [.36, 1.18]) bloco(B, x, x + .07, 0, .4, -.05, .15, '#4D5661', 'rua'); firme(B, .3, 1.3, 0, .47, -.12, .22, 'é o banco');
  }

  /* ---------------------------------------------------------------- entram no gerador */
  const registrar = (id, nome, w, d, estilos, montar, andares = 1) => { TIPOS[id] = {nome, w:[w, w], d:[d, d], estilos, especial:'cidade', montar, andares, cidade:true}; };
  registrar('edificio', 'Prédio de apartamentos', 12.4, 10, ['cidade_claro', 'cidade_areia', 'cidade_telha', 'cidade_azul', 'cidade_verde'], edificio, 4);
  registrar('delegacia', 'Base da polícia', 13, 10, ['cidade_azul', 'cidade_claro'], delegacia);
  registrar('posto_saude', 'Posto de saúde', 10, 8, ['cidade_verde', 'cidade_claro'], postoSaude);
  registrar('hospital', 'Hospital', 18, 11, ['cidade_claro', 'cidade_azul'], hospital, 2);
  registrar('supermercado', 'Supermercado', 16, 11, ['cidade_areia', 'cidade_claro'], mercado);
  registrar('conveniencia', 'Loja de conveniência', 8, 6.4, ['cidade_claro', 'cidade_areia'], conveniencia);
  registrar('eletronicos', 'Loja de eletrônicos', 8, 7, ['cidade_cinza', 'cidade_azul'], eletronicos);
  registrar('loja_armas', 'Loja de armas', 8, 7, ['cidade_cinza', 'cidade_telha'], lojaArmas);
  registrar('oficina_mecanica', 'Oficina mecânica', 12, 9, ['cidade_cinza', 'cidade_telha'], oficinaMec);
  registrar('posto_combustivel', 'Posto de combustível', 16, 14, ['cidade_claro'], postoCombustivel);
  for (const [id, o] of Object.entries(BARRACAS)) registrar(id, o.nome, 2.4, 1.7, ['cidade_claro'], (B, r) => barraca(B, r, o));
  registrar('ponto_onibus', 'Ponto de ônibus coberto', 3.6, 1.6, ['cidade_claro'], pontoCoberto);
  registrar('ponto_simples', 'Ponto de ônibus simples', 2.8, .6, ['cidade_claro'], pontoSimples);
  /* para os pontos de referência (cidade-marcos.js) */
  Construcoes.cidade = {H, letreiro, por, toldo, registrar};
})();
