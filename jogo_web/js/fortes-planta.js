/* PLANTA DOS FORTES: onde ficam e como são os fortes de uma facção no mapa do bairro. Só formas e posições (sem tela):
   caixas que seguram corpo e tiro, blocos que se veem, portão, mastro da bandeira e o posto de cada defensor.
   Começa só pelos Donos do Asfalto (escolha do usuário). Os cargos são os da hierarquia aprovada na história.
   Cada forte é uma COMUNIDADE: casas de construcoes.js em volta de uma praça, cada uma com a sua função.
   Cada forte varia conforme a semente. Números provisórios. Carregado depois de mapa-bairro.js e construcoes.js, antes de cena.js. */
const FortesPlanta = (() => {
  const nada = {ativa:false, fortes:[], dentro:() => false, caixas:() => [], edificioEm:() => null};
  if (typeof MapaBairro !== 'object' || !MapaBairro.ativo) return nada;

  const FAC = 'asfalto', LIDER = 'Graxa', MURO = 2.2, GROSSO = .8, VAO = 3.4;
  const PRETO = '#17171A', GRAFITE = '#3A3D45', AMARELO = '#F2C230', BORRACHA = '#1B1C1F', ARO = '#8B9097', FERRUGEM = '#8A4A24', CHAPA = '#6C7078', MADEIRA = '#8A6136', LONA = '#5C5F52', PEDRA = '#7E8288';
  const CARROS = ['#6E2F2A', '#2F4E6E', '#8C8F82', '#3A3D45', '#A9A27C', '#4B5340'];
  /* nível: nome, metade do lado e as construções da comunidade (as maiores primeiro, que são as mais difíceis de encaixar) */
  const NIVEIS = [
    {id:'acampamento', nome:'Acampamento', meio:12.2, ang:14, longe:.36, minimo:30, casas:['cozinha', 'tenda', 'tenda', 'banheiro', 'tenda']},
    {id:'povoado', nome:'Povoado', meio:13.5, ang:50, longe:.52, minimo:38, casas:['alojamento', 'cozinha', 'casa', 'enfermaria', 'abandonada', 'tenda', 'banheiro']},
    {id:'vilarejo', nome:'Vilarejo', meio:17.8, ang:14, longe:.74, minimo:52, casas:['sobrado', 'alojamento', 'cozinha', 'oficina', 'casa', 'enfermaria', 'abandonada', 'casa', 'banheiro', 'tenda']},
    {id:'reduto', nome:'Reduto de ' + LIDER, meio:21, ang:42, longe:.9, minimo:56, masmorra:true, casas:['comando', 'predio', 'armas', 'alojamento', 'cozinha', 'oficina', 'enfermaria', 'sobrado', 'banheiro', 'banheiro', 'tenda']},
  ];
  const PILOTO = {papel:'olheiro', titulo:'piloto', vida:100}, COBRADOR = {papel:'frente', titulo:'cobrador', vida:100};
  const DONO_DE_POSTO = {papel:'chefe', titulo:'dono de posto (elite)', vida:170, elite:true, comandante:true};
  const COMBOIO = {papel:'chefe', titulo:'chefe do comboio (elite)', vida:190, elite:true, comandante:true};
  const GUARDA_DE_ELITE = {papel:'frente', titulo:'guarda de elite', vida:150, elite:true};
  const CHEFAO = {papel:'chefe', titulo:LIDER + ' · líder (chefão)', vida:320, elite:true, comandante:true, chefao:true, balas:8};

  function semente(texto){ let h = 2166136261; for (const ch of texto) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); let n = h >>> 0 || 1; return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296; }

  /* quarto de volta: o lado "sul" da planta (-z) vai para o lado k; o portão fica virado para o meio do mapa */
  const girar = (k, x, z) => k === 1 ? [z, -x] : k === 2 ? [-x, -z] : k === 3 ? [-z, x] : [x, z];
  const ladoDoPortao = (x, z) => { const alvos = [[0, -1], [-1, 0], [0, 1], [1, 0]]; let melhor = 0, nota = -1e9; alvos.forEach(([a, b], i) => { const v = a * -x + b * -z; if (v > nota){ nota = v; melhor = i; } }); return melhor; };

  /* onde fica cada forte: o mais perto do ponto ideal, dentro do mapa, sem encostar em outro nem no começo */
  const postos_ = [];
  function lugarDoForte(nivel, meio){
    const limite = MapaBairro.MEIO - meio - 1.5, raio = Math.max(nivel.minimo, nivel.longe * MapaBairro.MEIO), a = nivel.ang * Math.PI / 180;
    const ix = Math.min(limite, raio * Math.sin(a)), iz = Math.min(limite, raio * Math.cos(a));
    let melhor = null, nota = 1e9;
    for (let x = -limite; x <= limite + .01; x += 1.5) for (let z = -limite; z <= limite + .01; z += 1.5){
      if (Math.max(Math.abs(x), Math.abs(z)) - meio < 13) continue;                       /* o começo fica livre */
      if (postos_.some(o => Math.abs(x - o.x) < meio + o.meio + 3 && Math.abs(z - o.z) < meio + o.meio + 3)) continue;
      const ang = Math.atan2(x, z), fora = Math.max(0, -ang, ang - Math.PI / 3);          /* de preferência na fatia deles */
      const v = Math.hypot(x - ix, z - iz) + fora * 45;
      if (v < nota){ nota = v; melhor = {x, z}; }
    }
    return melhor || {x:Math.min(limite, ix), z:Math.min(limite, iz)};
  }
  const escalaDoForte = () => MapaBairro.MEIO < 80 ? .86 : 1;
  const lugares = {};
  for (const nivel of [...NIVEIS].reverse()){ const meio = nivel.meio * escalaDoForte(), l = lugarDoForte(nivel, meio); lugares[nivel.id] = {...l, meio}; postos_.push(lugares[nivel.id]); }

  function montar(nivel, ordem){
    const {x:cx, z:cz, meio} = lugares[nivel.id], k = ladoDoPortao(cx, cz);
    const r = semente(FAC + ':' + nivel.id + ':' + Math.round(MapaBairro.MEIO));
    const um = lista => lista[Math.floor(r() * lista.length)];
    const F = {id:FAC + '-' + nivel.id, fac:FAC, nivel:ordem + 1, tipo:nivel.id, nome:nivel.nome, masmorra:!!nivel.masmorra, lider:LIDER, x:cx, z:cz, meio,
      visual:[], caixas:[], portao:null, postos:[], pintura:[], fogos:[], edificios:[], pontos:[], baus:[]};
    /* do lugar na planta para a cena */
    const ponto = (x, z) => { const [a_, b_] = girar(k, x, z); return {x:cx + a_, z:cz + b_}; };
    const caixaGirada = (x0, x1, z0, z1) => { const p = ponto(x0, z0), q = ponto(x1, z1); return {x0:Math.min(p.x, q.x), x1:Math.max(p.x, q.x), z0:Math.min(p.z, q.z), z1:Math.max(p.z, q.z)}; };
    const bloco = (x0, x1, y0, y1, z0, z1, cor, onde = F.visual) => { const c = caixaGirada(x0, x1, z0, z1); onde.push([c.x0, c.x1, y0, y1, c.z0, c.z1, cor]); };
    const solido = (x0, x1, y1, z0, z1, motivo = 'é o muro do forte') => F.caixas.push({...caixaGirada(x0, x1, z0, z1), y1, motivo});
    const rumoPara = (de, para) => Math.atan2(para.x - de.x, para.z - de.z);

    /* ================================================================ o muro
       Cada trecho é medido assim: a = ao longo do muro, y = altura, p = quanto sai PARA FORA do meio do muro.
       Nada fica no mesmo plano: cada camada de enfeite sai uma medida diferente. O que segura o corpo é só a caixa do trecho. */
    const rm = semente('muro:' + nivel.id + ':' + Math.round(MapaBairro.MEIO));          /* o muro tem o seu sorteio: não mexe nas casas */
    const umM = lista => lista[Math.floor(rm() * lista.length)];
    const CONCRETO = '#77736A', CONCRETO2 = '#8B867B', ACO = '#2C2F34', ACO2 = '#454A52', ARAME = '#9AA0A8', LUZ = '#FFD98A', TERRA = '#8C7656', SACO = '#9C8A66', SACO2 = '#85744F';
    const g = GROSSO / 2;
    function peca(x, z, deLado, fora){
      return (a0, a1, y0, y1, p0, p1, cor, onde) => {
        const q0 = Math.min(p0 * fora, p1 * fora), q1 = Math.max(p0 * fora, p1 * fora);
        if (deLado) bloco(x + q0, x + q1, y0, y1, z + a0, z + a1, cor, onde); else bloco(x + a0, x + a1, y0, y1, z + q0, z + q1, cor, onde);
      };
    }
    /* ---- os recheios: ocupam de -h a h */
    const RECHEIOS = {
      conteiner(b, h){
        const cor = umM(['#7A2F28', '#2F4E6E', '#3F5A3A', '#8A5A24', '#3A3D45']), claro = umM(['#9AA0A8', '#C9C2AE', AMARELO]);
        b(-h, h, .22, MURO, -g + .08, g - .08, cor);
        for (const s of [-1, 1]){
          for (let u = -h + .14; u < h - .16; u += .27) b(u, u + .11, .38, MURO - .16, s * (g - .08), s * (g - .035), cor);
          b(-h, h, .22, .34, s * (g - .08), s * (g - .015), ACO); b(-h, h, MURO - .12, MURO + .02, s * (g - .08), s * (g - .015), ACO);
        }
        /* as portas do contêiner: as travas de ferro, as maçanetas e a faixa pintada */
        for (const u of [-h * .42, -h * .16, h * .16, h * .42]){ b(u - .02, u + .02, .38, MURO - .16, g - .035, g + .015, ARAME); for (const y of [.52, 1.28, 1.86]) b(u - .05, u + .05, y, y + .07, g + .015, g + .045, ACO2); b(u - .02, u + .14, 1.06, 1.11, g + .015, g + .055, ARAME); }
        b(-h * .96, -h * .56, 1.62, 1.88, g - .035, g - .005, claro); for (let i = 0; i < 3; i++) b(-h * .92 + i * .12, -h * .86 + i * .12, 1.68, 1.82, g - .005, g + .008, ACO);
        for (let i = 0; i < 5; i++){ const u = -h + .1 + rm() * (2 * h - .5), y = .35 + rm() * 1.5; b(u, u + .1 + rm() * .25, y, y + .05 + rm() * .16, g - .035, g - .022 + i * .001, FERRUGEM); }
      },
      carros(b, h){
        /* dois carros amassados, um em cima do outro, com calços de madeira entre eles */
        for (const [andar, y] of [[0, .22], [1, 1.2]]){
          const cor = umM(CARROS), desvio = andar ? (rm() - .5) * .16 : 0, a0 = -h * .98 + desvio, a1 = h * .98 + desvio, L = a1 - a0;
          b(a0, a1, y + .16, y + .52, -g + .06, g - .06, cor);                                        /* a lataria */
          b(a0 + L * .22, a0 + L * .76, y + .52, y + .9, -g + .14, g - .14, cor);                     /* a cabine */
          for (const [u0, u1] of [[.25, .47], [.5, .72]]) b(a0 + L * u0, a0 + L * u1, y + .57, y + .84, -g + .115, g - .115, '#1F2B33');
          b(a0 + L * .24, a0 + L * .74, y + .9, y + .94, -g + .12, g - .12, ACO2);
          for (const s of [-1, 1]){
            b(a0 + L * .49, a0 + L * .49 + .015, y + .2, y + .5, s * (g - .06), s * (g - .048), ACO);    /* o vinco da porta */
            b(a0 + L * .55, a0 + L * .6, y + .4, y + .43, s * (g - .06), s * (g - .035), ARAME);
            for (const u of [.17, .83]){ const c = a0 + L * u; b(c - .22, c + .22, y, y + .36, s * (g - .1), s * (g + .005), BORRACHA); b(c - .1, c + .1, y + .1, y + .26, s * (g + .005), s * (g + .025), ARO); b(c - .03, c + .03, y + .15, y + .21, s * (g + .025), s * (g + .038), ACO); b(c - .26, c + .26, y + .36, y + .4, s * (g - .06), s * (g - .02), ACO); }
          }
          for (const [c, farol] of [[a0, '#F2E7B0'], [a1, '#B8352C']]){ const d = c === a0 ? 1 : -1; b(Math.min(c, c - d * .05), Math.max(c, c - d * .05), y + .18, y + .3, -g + .09, g - .09, ARAME); for (const s of [-1, 1]) b(Math.min(c, c - d * .03), Math.max(c, c - d * .03), y + .36, y + .47, s * (g - .22), s * (g - .1), farol); }
          for (let i = 0; i < 3; i++){ const u = a0 + .1 + rm() * (L - .5); b(u, u + .12 + rm() * .22, y + .2 + rm() * .2, y + .34 + rm() * .14, g - .06, g - .05 + i * .001, FERRUGEM); }
        }
        for (const u of [-h * .55, h * .4]) b(u, u + .24, 1.1, 1.2 + .001, -g + .1, g - .1, MADEIRA);
        b(-h, h, MURO - .09, MURO - .02, -.06, .06, ACO);
      },
      pneus(b, h){
        const larg = .62, n = Math.max(2, Math.floor(2 * h / larg)), passo = 2 * h / n;
        b(-h, h, .22, MURO - .2, -g + .2, g - .2, '#141518');
        for (let j = 0; j < 7; j++){
          const y = .22 + j * .282, meio = j % 2 ? passo / 2 : 0, pintado = j === 5;
          for (let i = 0; i < n + (j % 2 ? -1 : 0); i++){
            const u0 = -h + i * passo + meio, u1 = u0 + passo - .03, c = (u0 + u1) / 2, fundo = (i + j) % 2 * .018;
            b(u0, u1, y, y + .262, -g + .05 + fundo, g - .05 - fundo, pintado ? AMARELO : BORRACHA);
            for (const s of [-1, 1]){
              b(c - .16, c + .16, y + .055, y + .207, s * (g - .05 - fundo), s * (g - .03 - fundo), '#0E0F11');
              b(c - .075, c + .075, y + .09, y + .172, s * (g - .03 - fundo), s * (g - .015 - fundo), ARO);
              b(u0 + .04, u0 + .08, y + .02, y + .242, s * (g - .05 - fundo), s * (g - .041 - fundo), '#2A2C31'); b(u1 - .08, u1 - .04, y + .02, y + .242, s * (g - .05 - fundo), s * (g - .041 - fundo), '#2A2C31');
            }
          }
        }
        for (const u of [-h + .05, h - .13]) b(u, u + .08, .22, MURO - .04, g - .02, g + .035, ACO2);
      },
      chapas(b, h){
        b(-h, h, .22, MURO - .08, -g + .2, g - .2, ACO2);
        /* as chapas remendadas, cada uma saindo uma medida */
        let u = -h, i = 0;
        while (u < h - .15){
          const w = Math.min(h - u, .42 + rm() * .5), topo = MURO - rm() * .2, cor = umM([CHAPA, FERRUGEM, '#5C636B', CHAPA, '#6A5A3C', '#47525E']), sai = .14 - (i % 3) * .022;
          for (const s of [-1, 1]){
            b(u + .015, u + w - .015, .26, topo, s * (g - .2), s * (g - sai + .04), cor);
            for (let r_ = u + .1; r_ < u + w - .08; r_ += .16) b(r_, r_ + .035, .3, topo - .05, s * (g - sai + .04), s * (g - sai + .056), cor);
            for (const y of [.38, topo - .16]) for (const x of [u + .05, u + w - .09]) b(x, x + .04, y, y + .04, s * (g - sai + .056), s * (g - sai + .078), ACO);
          }
          u += w; i++;
        }
        /* a placa de estrada soldada: o triângulo de aviso em degraus */
        if (rm() < .6){ const c = (rm() - .5) * h; for (let k = 0; k < 6; k++) b(c - .34 + k * .055, c + .34 - k * .055, 1.12 + k * .095, 1.215 + k * .095, g - .04, g - .015, AMARELO); b(c - .03, c + .03, 1.24, 1.48, g - .015, g - .002, ACO); b(c - .03, c + .03, 1.17, 1.21, g - .015, g - .002, ACO); }
        else { const c = (rm() - .5) * h; b(c - .45, c + .45, 1.2, 1.62, g - .04, g - .012, '#2E6A48'); b(c - .37, c + .37, 1.44, 1.52, g - .012, g, '#E9E7DD'); b(c - .37, c + .1, 1.29, 1.36, g - .012, g, '#E9E7DD'); }
        for (let k = 0; k < 8; k++) b(-h + .1 + k * (2 * h - .3) / 8, -h + .26 + k * (2 * h - .3) / 8, .45 + k * .19, .55 + k * .19, g - .002, g + .03 + k * .0008, ACO);
      },
      toras(b, h){
        const n = Math.max(4, Math.round(2 * h / .27)), passo = 2 * h / n;
        for (let i = 0; i < n; i++){
          const u = -h + i * passo, alto = MURO - .06 + (i % 3) * .07 + rm() * .08, cor = umM([MADEIRA, '#74502E', '#6E4B2C', '#9A6F44']), fundo = (i % 2) * .028;
          b(u + .012, u + passo - .012, .22, alto, -g + .16 + fundo, g - .16 - fundo, cor);
          for (const s of [-1, 1]) b(u + passo * .3, u + passo * .7, .3, alto - .06, s * (g - .16 - fundo), s * (g - .13 - fundo), cor);
          b(u + passo * .22, u + passo * .78, alto, alto + .13, -g + .22 + fundo, g - .22 - fundo, cor);      /* a ponta afiada, em degraus */
          b(u + passo * .38, u + passo * .62, alto + .13, alto + .26, -.07, .07, '#C9A878');
        }
        for (const y of [.72, 1.74]) for (const s of [-1, 1]){ b(-h, h, y, y + .13, s * (g - .13), s * (g - .075), '#4C3626'); for (let u = -h + .12; u < h - .12; u += passo * 2) b(u, u + .07, y - .03, y + .16, s * (g - .075), s * (g - .06), '#C2A877'); }
      },
      concreto(b, h){
        /* blocos de concreto de estrada, com o pé mais largo, e sacos de areia em cima */
        b(-h, h, .22, .72, -g + .05, g - .05, CONCRETO2); b(-h, h, .72, 1.5, -g + .17, g - .17, CONCRETO2);
        for (const u of [-h / 3, h / 3]) for (const s of [-1, 1]){ b(u - .015, u + .015, .24, .7, s * (g - .05), s * (g - .038), '#55524B'); b(u - .015, u + .015, .74, 1.48, s * (g - .17), s * (g - .158), '#55524B'); }
        for (const s of [-1, 1]) for (let u = -h + .08; u < h - .3; u += .62) b(u, u + .3, .42, .54, s * (g - .05), s * (g - .035), (Math.round((u + h) / .62) % 2) ? AMARELO : ACO);
        for (let j = 0; j < 4; j++){ const meio = j % 2 * .24; for (let u = -h + meio; u < h - .3; u += .48){ const sai = .26 - j * .02 + ((u * 7) % 2 > 1 ? .015 : 0); b(u + .012, Math.min(h, u + .47), 1.5 + j * .2, 1.5 + j * .2 + .185, -g + .38 - sai, g - .38 + sai, (j + Math.round(u * 3)) % 2 ? SACO : SACO2); } }
        for (const u of [-h * .7, h * .15, h * .8]){ b(u, u + .025, 2.28, 2.28 + .18 + rm() * .12, -.02, .005, FERRUGEM); b(u + .09, u + .115, 2.26, 2.34 + rm() * .1, .03, .055, ACO2); }
      },
    };
    const ORDEM = ['carros', 'pneus', 'conteiner', 'chapas', 'concreto', 'toras'];
    let ultimoRecheio = '';
    /* ---- um pilar entre os trechos, com a chapa, os parafusos e a ponteira */
    function pilar(b, a, comLuz){
      b(a - .13, a + .13, 0, MURO + .34, -g - .085, g + .085, ACO);
      for (const s of [-1, 1]){ b(a - .07, a + .07, .26, MURO + .2, s * (g + .085), s * (g + .105), ACO2); for (const y of [.42, 1.1, 1.78, 2.32]) b(a - .035, a + .035, y, y + .07, s * (g + .105), s * (g + .128), ARAME); }
      for (let k = 0; k < 3; k++) b(a - .134, a + .134, MURO + .04 + k * .09, MURO + .085 + k * .09, -g - .092, g + .092, AMARELO);
      b(a - .17, a + .17, MURO + .34, MURO + .43, -g - .12, g + .12, PRETO);
      if (comLuz){
        b(a - .03, a + .03, MURO + .43, MURO + .86, -.03, .03, ACO2); b(a - .12, a + .12, MURO + .86, MURO + 1.06, -.12, .12, LUZ); b(a - .16, a + .16, MURO + 1.06, MURO + 1.13, -.16, .16, PRETO);
        for (const [u, p] of [[-.125, -.125], [.095, -.125], [-.125, .095], [.095, .095]]) b(a + u, a + u + .03, MURO + .84, MURO + 1.07, p, p + .03, ACO);
      } else {
        /* o braço em V que segura o arame, aberto para fora em degraus */
        for (let k = 0; k < 4; k++) b(a - .025, a + .025, MURO + .43 + k * .085, MURO + .53 + k * .085, .06 + k * .07, .13 + k * .07, ACO2);
      }
    }
    function arameFarpado(b, de, ate){
      for (const [y, p] of [[MURO + .54, .16], [MURO + .65, .25], [MURO + .76, .34]]){
        b(de + .13, ate - .13, y, y + .014, p, p + .014, ARAME);
        for (let u = de + .24; u < ate - .22; u += .24){ b(u, u + .018, y - .035, y + .048, p - .002, p + .016, ARAME); b(u - .028, u + .046, y - .002, y + .016, p + .016, p + .03, ARAME); }
      }
      /* o rolo de arame deitado em cima, em quadradinhos intercalados */
      for (let u = de + .2, i = 0; u < ate - .36; u += .2, i++){
        const alto = MURO + .06 + (i % 2) * .018;
        for (const [y0, y1, p0, p1] of [[0, .016, -.17, .03], [.2, .216, -.17, .03], [.016, .2, -.17, -.154], [.016, .2, .014, .03]]) b(u + (i % 2) * .05, u + (i % 2) * .05 + .016, alto + y0, alto + y1, p0, p1, '#7C838C');
      }
    }
    /* do lado de fora: o monte de terra e as estacas apontadas para quem chega */
    function pe(b, h){
      b(-h, h, 0, .1 + rm() * .03, g + .07, g + .34, TERRA);
      for (let u = -h + .16, i = 0; u < h - .14; u += .4 + rm() * .12, i++){
        for (let k = 0; k < 4; k++) b(u, u + .075, .07 + k * .1, .19 + k * .1, g + .2 + k * .105, g + .32 + k * .105, i % 2 ? '#74502E' : MADEIRA);
        b(u + .018, u + .057, .47, .55, g + .6, g + .68, '#D9BE8E');
      }
    }
    /* uma faixa pendurada com o emblema da facção */
    function bandeirola(b){
      const s = g + .14;
      b(-.56, .56, MURO - .02, MURO + .04, g + .09, s + .03, ACO2);
      b(-.5, .5, .62, MURO - .02, s - .03, s, PRETO); b(-.5, .5, .62, .72, s, s + .012, AMARELO); b(-.5, .5, MURO - .14, MURO - .07, s, s + .012, AMARELO);
      for (let i = 0; i < 5; i++) b(-.5 + i * .22, -.38 + i * .22, .5 + (i % 2) * .05, .62, s - .028, s - .002, PRETO);
      const E = EMBLEMAS[FAC]; if (!E?.px) return;
      const t = .082;
      E.px.forEach((linha, l) => { for (let i = 0; i < 9; i++) if (linha[i] === '1') b(-4.5 * t + i * t, -4.5 * t + (i + 1) * t, .94 + (8 - l) * t, .94 + (9 - l) * t, s, s + .024, E.simbolo); });
    }
    /* ---- um trecho de muro de comprimento c, centrado em (x, z). deLado = corre no eixo Z. fora = +1 ou -1 */
    function pedaco(x, z, c, deLado, fora, n, livre){
      const b = peca(x, z, deLado, fora), h = c / 2 - .13;
      if (deLado) solido(x - g, x + g, MURO, z - c / 2, z + c / 2); else solido(x - c / 2, x + c / 2, MURO, z - g, z + g);
      /* a sapata de concreto, com o rodapé listrado do lado de fora */
      b(-c / 2, c / 2, 0, .22, -g - .07, g + .07, CONCRETO);
      for (let u = -c / 2 + .1, i = 0; u < c / 2 - .22; u += .3, i++) b(u, u + .2, .06, .17, g + .07, g + .085, i % 2 ? PRETO : AMARELO);
      let tipo = umM(ORDEM); if (tipo === ultimoRecheio) tipo = ORDEM[(ORDEM.indexOf(tipo) + 1 + Math.floor(rm() * 4)) % ORDEM.length];
      ultimoRecheio = tipo;
      RECHEIOS[tipo](b, h);
      if (tipo !== 'toras') arameFarpado(b, -c / 2, c / 2);
      if (livre) pe(b, h);
      if (livre && n % 4 === 2 && tipo !== 'toras') bandeirola(b);
      /* por dentro, uma escora de madeira em um trecho sim, outro não */
      if (n % 2) { for (const u of [-h * .6, h * .55]) for (let k = 0; k < 6; k++) b(u, u + .09, k * .22, k * .22 + .26, -g - .2 + k * .022, -g - .09 + k * .022, '#5E442F'); }
      pilar(b, -c / 2, n % 3 === 0);
      /* a sua pintura, por cima da antiga: só aparece depois que o forte é tomado. Dos dois lados, à frente de tudo */
      b(-h * .86, h * .86, 1.0, 1.24, g + .155, g + .17, '#F16A32', F.pintura);
      b(-h * .86, h * .86, 1.0, 1.24, -g - .085, -g - .06, '#F16A32', F.pintura);
    }
    /* um lado do muro, de a até b, com um vão opcional no meio */
    function lado(fixo, de, ate, deLado, vao){
      const fora = fixo > 0 ? 1 : -1;
      const trechos = vao ? [[de, -VAO / 2], [VAO / 2, ate]] : [[de, ate]];
      let n = Math.floor(rm() * 4);
      for (const [i0, i1] of trechos){
        const q = Math.max(1, Math.round((i1 - i0) / 2.6)), c = (i1 - i0) / q;
        for (let i = 0; i < q; i++){ const m = i0 + c * (i + .5); if (deLado) pedaco(fixo, m, c, true, fora, n++, true); else pedaco(m, fixo, c, false, fora, n++, !vao || Math.abs(m) > VAO / 2 + 2.2); }
      }
    }
    /* o bastião de um canto: base de concreto, ameias, o parapeito de sacos e a cobertura de zinco */
    function bastiao(x, z){
      const c = (a0, a1, y0, y1, b0, b1, cor) => bloco(x + a0, x + a1, y0, y1, z + b0, z + b1, cor);
      c(-.62, .62, 0, .3, -.62, .62, CONCRETO);
      c(-.57, .57, .3, MURO + .78, -.57, .57, '#3A3D45');
      for (const y of [.8, 1.62, 2.44]) c(-.59, .59, y, y + .09, -.59, .59, ACO);
      for (const y of [1.15, 2.05]) for (const s of [-1, 1]){ c(s * .57, s * .582, y, y + .3, -.07, .07, '#0E0F11'); c(-.07, .07, y, y + .3, s * .57, s * .582, '#0E0F11'); }
      c(-.74, .74, MURO + .78, MURO + .9, -.74, .74, ACO);
      for (const s of [-1, 1]) for (let u = -.72, i = 0; u < .6; u += .36, i++){ c(u, u + .32, MURO + .9, MURO + 1.14, s * .6 - .1, s * .6 + .1, i % 2 ? SACO : SACO2); if (i > 0 && i < 3) c(s * .6 - .098, s * .6 + .098, MURO + .902, MURO + 1.12, u, u + .32, i % 2 ? SACO2 : SACO); }
      for (const a of [-.62, .54]) for (const b_ of [-.62, .54]) c(a, a + .08, MURO + 1.14, MURO + 1.9, b_, b_ + .08, MADEIRA);
      c(-.86, .86, MURO + 1.9, MURO + 1.98, -.86, .86, '#7C858C'); for (let u = -.8; u < .75; u += .3) c(u, u + .1, MURO + 1.98, MURO + 2.03, -.84, .84, '#666E75');
      c(-.87, .87, MURO + 1.905, MURO + 1.945, -.87, -.84, AMARELO); c(-.87, .87, MURO + 1.905, MURO + 1.945, .84, .87, AMARELO);
      c(-.04, .04, MURO + 2.03, MURO + 2.75, -.04, .04, ACO2); c(.04, .5, MURO + 2.46, MURO + 2.72, -.012, .012, AMARELO); c(.04, .5, MURO + 2.54, MURO + 2.62, -.018, .018, PRETO);
    }
    /* o portal: duas guaritas, a travessa com a placa do emblema e os refletores. Passa-se por baixo */
    function portal(z, fora){
      const b = peca(0, z, false, fora), meia = VAO / 2;
      for (const s of [-1, 1]){
        const c = s * (meia + .42), cx0 = c - .42, cx1 = c + .42;
        b(cx0 - .06, cx1 + .06, 0, .34, -g - .17, g + .17, CONCRETO);
        b(cx0, cx1, .34, MURO + .86, -g - .11, g + .11, '#33363D');
        for (const y of [.9, 1.78, 2.62]) b(cx0 - .014, cx1 + .014, y, y + .1, -g - .124, g + .124, ACO);
        for (let k = 0; k < 9; k++) b(cx0 + .09 + k * .05, cx0 + .2 + k * .05, .4 + k * .2, .56 + k * .2, g + .11, g + .122 + k * .0006, AMARELO);
        for (const y of [1.28, 2.14]) for (const p of [g + .11, -g - .122]) b(c - .09, c + .09, y, y + .34, p, p + .012, '#0E0F11');
        /* a guarita em cima */
        b(cx0 - .16, cx1 + .16, MURO + .86, MURO + .98, -g - .27, g + .27, ACO);
        for (const [p0, p1] of [[g + .17, g + .25], [-g - .25, -g - .17]]){ b(cx0 - .14, cx1 + .14, MURO + .98, MURO + 1.3, p0, p1, FERRUGEM); b(cx0 - .12, cx1 + .12, MURO + 1.58, MURO + 1.72, p0 + .005, p1 - .005, CHAPA); for (const u of [cx0 - .12, c - .035, cx1 + .05]) b(u, u + .07, MURO + 1.3, MURO + 1.58, p0 + .01, p1 - .01, ACO2); }
        for (const u of [cx0 - .13, cx1 + .06]) b(u, u + .07, MURO + .981, MURO + 1.719, -g - .165, g + .165, CHAPA);
        for (let k = 0; k < 3; k++) b(cx0 - .26 + k * .14, cx1 + .26 - k * .14, MURO + 1.72 + k * .1, MURO + 1.82 + k * .1, -g - .36 + k * .13, g + .36 - k * .13, k % 2 ? '#7C858C' : '#666E75');
        b(c - .13, c + .13, MURO + .62, MURO + .84, g + .124, g + .3, ACO); b(c - .1, c + .1, MURO + .65, MURO + .81, g + .3, g + .33, LUZ);
      }
      /* a travessa, listrada, e a placa no meio */
      b(-meia, meia, 3.02, 3.3, -.16, .16, ACO);
      for (let u = -meia + .06, i = 0; u < meia - .2; u += .28, i++) for (const s of [-1, 1]) b(u, u + .16, 3.07, 3.25, s * .16, s * .175, i % 2 ? PRETO : AMARELO);
      b(-.82, .82, 3.3, 4.36, -.06, .1, PRETO); b(-.88, .88, 4.36, 4.46, -.075, .115, AMARELO); b(-.88, .88, 3.3, 3.37, -.075, .115, AMARELO);
      for (const u of [-.88, .82]) b(u, u + .06, 3.37, 4.36, -.07, .11, AMARELO);
      const E = EMBLEMAS[FAC];
      if (E?.px) for (const [face, sai] of [[1, .1], [-1, -.06]]) E.px.forEach((linha, l) => { for (let i = 0; i < 9; i++) if (linha[i] === '1'){ const t = .095, u = face > 0 ? -4.5 * t + i * t : 4.5 * t - (i + 1) * t; b(u, u + t, 3.41 + (8 - l) * t, 3.41 + (9 - l) * t, sai, sai + face * .022, E.simbolo); } });
      /* correntes penduradas nos cantos da passagem */
      for (const u of [-meia + .12, meia - .16]) for (let k = 0; k < 6; k++) b(u + (k % 2) * .012, u + .045 - (k % 2) * .012, 2.62 + k * .066, 2.68 + k * .066, .17 + (k % 2 ? 0 : .012), .2 + (k % 2 ? .012 : 0), ARO);
    }
    /* o quadrado do muro. portaoEm = 'sul' ou 'norte' (na planta). Os lados de pé param onde os deitados começam */
    function cerca(m, portaoEm){
      lado(-m, -m - GROSSO / 2, m + GROSSO / 2, false, portaoEm === 'sul');
      lado(m, -m - GROSSO / 2, m + GROSSO / 2, false, portaoEm === 'norte');
      lado(-m, -m + GROSSO / 2, m - GROSSO / 2, true, false);
      lado(m, -m + GROSSO / 2, m - GROSSO / 2, true, false);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bastiao(sx * m, sz * m);
      portal(portaoEm === 'sul' ? -m : m, portaoEm === 'sul' ? -1 : 1);
    }

    /* ---- o que tem dentro ---- */
    function barraca(x, z){
      const cor = um([LONA, GRAFITE, '#6A5A3C']);
      for (let i = 0; i < 4; i++){ const l = 1.1 - i * .26; bloco(x - l, x + l, i * .34, (i + 1) * .34, z - .95 + i * .015, z + .95 - i * .015, cor); }
      bloco(x - .16, x + .16, 1.36, 1.44, z - .98, z + .98, AMARELO);
      bloco(x - .32, x + .32, 0, .7, z - .97, z - .9, PRETO);
      solido(x - 1.05, x + 1.05, 1.3, z - .9, z + .9, 'é uma barraca');
    }
    function fogueira(x, z){
      for (const [a_, b_] of [[-.34, 0], [.34, 0], [0, -.34], [0, .34], [-.24, -.24], [.24, .24], [-.24, .24], [.24, -.24]]) bloco(x + a_ - .09, x + a_ + .09, 0, .14, z + b_ - .09, z + b_ + .09, PEDRA);
      bloco(x - .26, x + .26, .02, .1, z - .06, z + .06, MADEIRA); bloco(x - .06, x + .06, .1, .18, z - .24, z + .24, '#6E4B2C');
      F.fogos.push(ponto(x, z));
    }
    function tambor(x, z){
      bloco(x - .26, x + .26, 0, .86, z - .26, z + .26, um([PRETO, '#2F4E6E', FERRUGEM]));
      for (const y of [.2, .6]) bloco(x - .275, x + .275, y, y + .07, z - .275, z + .275, AMARELO);
      solido(x - .26, x + .26, .86, z - .26, z + .26, 'é um tambor');
    }
    function pilhaDePneus(x, z){
      const alto = 2 + Math.floor(r() * 3);
      for (let j = 0; j < alto; j++){ bloco(x - .36, x + .36, j * .23, j * .23 + .2, z - .36, z + .36, BORRACHA); bloco(x - .14, x + .14, j * .23 + .2, j * .23 + .215, z - .14, z + .14, ARO); }
      solido(x - .36, x + .36, alto * .23, z - .36, z + .36, 'é uma pilha de pneus');
    }
    function barraco(x, z){
      const w = 1.5, d = 1.2, parede = um([CHAPA, FERRUGEM, MADEIRA]);
      for (const [x0, x1, z0, z1] of [[-w, w, d - .14, d], [-w, -w + .14, -d, d - .14], [w - .14, w, -d, d - .14]]){ bloco(x + x0, x + x1, 0, 2.05, z + z0, z + z1, parede); solido(x + x0, x + x1, 2.05, z + z0, z + z1, 'é um barraco'); }
      bloco(x - w - .2, x + w + .2, 2.05, 2.2, z - d - .25, z + d + .15, GRAFITE);
      bloco(x - w - .21, x + w + .21, 2.06, 2.14, z - d - .26, z - d - .2, AMARELO);
      bloco(x - .8, x + .8, 0, .45, z + .4, z + .95, MADEIRA);
    }
    function torre(x, z){
      for (const [a_, b_] of [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]){ bloco(x + a_ - .09, x + a_ + .09, 0, 3.1, z + b_ - .09, z + b_ + .09, MADEIRA); solido(x + a_ - .09, x + a_ + .09, 3.1, z + b_ - .09, z + b_ + .09, 'é a perna da torre'); }
      bloco(x - .95, x + .95, 3.1, 3.24, z - .95, z + .95, GRAFITE);
      for (const s of [-1, 1]){ bloco(x - .95, x + .95, 3.62, 3.72, z + s * .89 - .04, z + s * .89 + .04, MADEIRA); bloco(x + s * .89 - .04, x + s * .89 + .04, 3.62, 3.72, z - .85, z + .85, MADEIRA); }
      bloco(x - 1.05, x + 1.05, 4.6, 4.74, z - 1.05, z + 1.05, PRETO); bloco(x - 1.06, x + 1.06, 4.62, 4.68, z - 1.06, z + 1.06, AMARELO);
      for (const [a_, b_] of [[-.8, -.8], [.8, .8], [-.8, .8], [.8, -.8]]) bloco(x + a_ - .05, x + a_ + .05, 3.24, 4.6, z + b_ - .05, z + b_ + .05, MADEIRA);
    }
    function galpao(x, z, w, d){
      for (const a_ of [-w, 0, w]) for (const b_ of [-d, d]){ bloco(x + a_ - .11, x + a_ + .11, 0, 3.15, z + b_ - .11, z + b_ + .11, CHAPA); solido(x + a_ - .11, x + a_ + .11, 3.15, z + b_ - .11, z + b_ + .11, 'é a coluna do galpão'); }
      bloco(x - w - .35, x + w + .35, 3.15, 3.32, z - d - .35, z + d + .35, PRETO);
      bloco(x - w - .36, x + w + .36, 3.18, 3.28, z - d - .36, z - d - .3, AMARELO);
      for (let u = -w; u < w; u += .9) bloco(x + u + .05, x + u + .5, 3.32, 3.38, z - d - .2, z + d + .2, GRAFITE);
      /* a bancada da oficina, encostada atrás */
      bloco(x - w * .7, x + w * .7, 0, .85, z + d - .75, z + d - .2, MADEIRA); solido(x - w * .7, x + w * .7, .85, z + d - .75, z + d - .2, 'é a bancada');
      for (const u of [-.8, -.1, .6]) bloco(x + u, x + u + .35, .85, .95 + r() * .2, z + d - .62, z + d - .35, um([FERRUGEM, ARO, GRAFITE]));
    }
    function bombas(x, z){
      bloco(x - 1.4, x + 1.4, 0, .12, z - .5, z + .5, PEDRA);
      for (const s of [-.75, .75]){ bloco(x + s - .25, x + s + .25, .12, 1.35, z - .2, z + .2, AMARELO); bloco(x + s - .17, x + s + .17, .85, 1.18, z - .215, z + .215, PRETO); solido(x + s - .25, x + s + .25, 1.35, z - .2, z + .2, 'é uma bomba de combustível'); }
    }
    const m = meio, e = m - 1.7;                          /* e = encostado no muro, por dentro */

    cerca(m, 'sul');

    /* ---------------- as construções: encostadas nos fundos e nos lados, de frente para a praça; as miúdas perto do portão */
    const ocupado = [{x0:-3.6, x1:3.6, z0:-3.2, z1:3.4}, {x0:-2.4, x1:2.4, z0:-m, z1:-3.2}];      /* a praça e a entrada */
    const bate = (q, folga) => ocupado.some(o => q.x0 < o.x1 + folga && q.x1 > o.x0 - folga && q.z0 < o.z1 + folga && q.z1 > o.z0 - folga);
    const I = m - .95;
    /* lado: giro da construção na planta (a frente dela é -z) e onde ela encosta. u = posição ao longo do lado */
    const LADOS = {
      fundo:{k:0, ret:(u, w, d) => ({x0:u - w / 2, x1:u + w / 2, z0:I - d, z1:I})},
      esquerda:{k:3, ret:(u, w, d) => ({x0:-I, x1:-I + d, z0:u - w / 2, z1:u + w / 2})},
      direita:{k:1, ret:(u, w, d) => ({x0:I - d, x1:I, z0:u - w / 2, z1:u + w / 2})},
      frente:{k:2, ret:(u, w, d) => ({x0:u - w / 2, x1:u + w / 2, z0:-I, z1:-I + d})},
    };
    const varrer = (centro) => { const lista = []; for (let u = -I; u <= I; u += .4) lista.push(u); return lista.sort((a, b) => centro ? Math.abs(a) - Math.abs(b) : Math.abs(b) - Math.abs(a)); };
    nivel.casas.forEach((tipo, n) => {
      const miuda = tipo === 'banheiro' || tipo === 'tenda';
      const ordemDosLados = tipo === 'comando' ? ['fundo'] : miuda ? ['frente', 'esquerda', 'direita', 'fundo'] : [...(r() < .5 ? ['esquerda', 'direita'] : ['direita', 'esquerda']), 'fundo', 'frente'];
      if (!miuda && tipo !== 'comando' && r() < .4) ordemDosLados.unshift('fundo');
      for (let tentativa = 0; tentativa < 6; tentativa++){
        const aperto = tentativa * .45, T_ = Construcoes.TIPOS[tipo];
        const B = Construcoes.gerar(tipo, {semente:Math.floor(r() * 1e6) + tentativa, ...(tentativa > 1 && !T_.especial ? {maxW:Math.max(T_.w[0], T_.w[1] - aperto), maxD:Math.max(T_.d[0], T_.d[1] - aperto)} : {})});
        let posto_ = null;
        for (const nome of ordemDosLados){
          const L = LADOS[nome];
          for (const u of varrer(tipo === 'comando')){
            const q = L.ret(u, B.w, B.d);
            if (q.x0 < -I - .001 || q.x1 > I + .001 || q.z0 < -I - .001 || q.z1 > I + .001 || bate(q, miuda ? .85 : 1.15)) continue;
            posto_ = {L, q}; break;
          }
          if (posto_) break;
        }
        if (!posto_) continue;
        const {L, q} = posto_, meioLocal = ponto((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2);
        const W = Construcoes.colocar(B, meioLocal.x, meioLocal.z, (L.k + k) % 4);
        W.id = F.id + ':' + n; W.forte = F.id;
        F.edificios.push(W); ocupado.push(q);
        break;
      }
    });

    /* o que cada construção traz: o que segura o corpo, os lugares de uso e os baús */
    for (const W of F.edificios){
      for (const s of W.solidos) F.caixas.push({x0:s.x0, x1:s.x1, y0:s.y0, y1:s.y1, z0:s.z0, z1:s.z1, motivo:s.motivo});
      W.pontos.forEach((p, i) => F.pontos.push({...p, id:W.id + ':' + i, edificio:W}));
      W.baus.forEach((b, i) => F.baus.push({...b, id:W.id + ':b' + i, edificio:W}));
    }

    /* ---------------- o chão: terra batida, a praça calçada e um caminho até cada porta. Cada camada numa altura sua */
    bloco(-m + .42, m - .42, 0, .006, -m + .42, m - .42, '#7E6A4C');
    for (let n = 0; n < 90; n++){ const x = -e - .3 + r() * (2 * e + .2), z = -e - .3 + r() * (2 * e + .2); bloco(x, x + .3 + r() * .7, .006, .0065 + (n % 7) * .0001, z, z + .2 + r() * .5, um(['#756245', '#887354', '#6E5C41'])); }
    for (let x = -3.4, i = 0; x < 3.35; x += .85, i++) for (let z = -3, j = 0; z < 3.15; z += .775, j++) bloco(x + .025, x + .825, .006, .016, z + .025, z + .75, (i + j) % 2 ? '#8E8D86' : '#9C9A92');
    bloco(-1.1, 1.1, .006, .0145, -m + .42, -3, '#908E86');
    F.edificios.forEach((W, n) => {
      const porta = W.vaos.find(v => v.tipo === 'porta' && v.externo && v.y === 0); if (!porta) return;
      const saiX = porta.eixo === 'z' ? porta.nx : 0, saiZ = porta.eixo === 'x' ? porta.nz : 0, x = porta.eixo === 'x' ? porta.c : porta.linha, z = porta.eixo === 'x' ? porta.linha : porta.c;
      /* do degrau da porta, um passo para fora e depois em linha até a praça */
      const fora = {x:x + saiX * 1.05, z:z + saiZ * 1.05}, meioP = {x:cx, z:cz}, alto = .0085 + n * .00042;
      const faixa = (ax, az, bx, bz) => { const x0 = Math.min(ax, bx) - .45, x1 = Math.max(ax, bx) + .45, z0 = Math.min(az, bz) - .45, z1 = Math.max(az, bz) + .45; F.visual.push([x0, x1, .006, alto, z0, z1, '#A08A66']); };
      faixa(x + saiX * .15, z + saiZ * .15, fora.x, fora.z);
      if (saiX){ faixa(fora.x, fora.z, fora.x, meioP.z); faixa(fora.x, meioP.z, meioP.x + (fora.x > meioP.x ? 3.2 : -3.2), meioP.z); }
      else { faixa(fora.x, fora.z, meioP.x, fora.z); faixa(meioP.x, fora.z, meioP.x, meioP.z + (fora.z > meioP.z ? 2.9 : -2.9)); }
    });

    /* ---------------- a praça e os cantos que sobraram */
    function mesaDaPraca(x, z){
      bloco(x - .8, x + .8, .68, .76, z - .38, z + .38, MADEIRA); for (const a of [-.66, .56]) for (const b of [-.28, .18]) bloco(x + a, x + a + .1, .016, .68, z + b, z + b + .1, '#4C3626');
      for (const s of [-1, 1]){ bloco(x - .74, x + .74, .38, .45, z + s * .66 - .12, z + s * .66 + .12, '#6E4B2C'); for (const a of [-.6, .5]) bloco(x + a, x + a + .08, .016, .38, z + s * .66 - .06, z + s * .66 + .06, '#4C3626'); }
      bloco(x - .35, x - .2, .76, .98, z - .08, z + .07, '#4B7A3A'); bloco(x + .25, x + .45, .76, .81, z - .1, z + .1, '#DDE3E6');
      solido(x - .8, x + .8, .76, z - .38, z + .38, 'é uma mesa');
      for (const [dx, s] of [[-.4, -1], [.4, 1]]){ const p = ponto(x + dx, z + s * .66), q = ponto(x + dx, z); F.pontos.push({id:F.id + ':praca:' + F.pontos.length, tipo:'comer', x:p.x, z:p.z, y:0, rumo:rumoPara(p, q), sala:'praça', sentado:true, chega:{x:p.x, z:p.z}}); }
    }
    mesaDaPraca(1.6, 2.05);
    fogueira(1.9, -1.1);
    const naPraca = (tipo, x, z, olhaX, olhaZ) => { const p = ponto(x, z), q = ponto(olhaX, olhaZ); F.pontos.push({id:F.id + ':praca:' + F.pontos.length, tipo, x:p.x, z:p.z, y:0, rumo:rumoPara(p, q), sala:'praça'}); };
    naPraca('conversar', 2.9, -1.1, 1.9, -1.1); naPraca('conversar', 1.9, -.1, 1.9, -1.1); naPraca('conversar', .9, -1.1, 1.9, -1.1);
    naPraca('vigiar', -1.9, -m + 1.7, -1.9, -m - 4); naPraca('vigiar', 1.9, -m + 1.7, 1.9, -m - 4);
    const livreNo = (x, z, a, b) => { const q = {x0:x - a, x1:x + a, z0:z - b, z1:z + b}; if (Math.abs(x) + a > m - .45 || Math.abs(z) + b > m - .45 || bate(q, .55)) return false; ocupado.push(q); return true; };
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if ((nivel.id === 'vilarejo' || nivel.masmorra) && livreNo(sx * (m - 1.55), sz * (m - 1.55), 1.1, 1.1)) torre(sx * (m - 1.55), sz * (m - 1.55));
    if ((nivel.id === 'vilarejo' || nivel.masmorra) && livreNo(-4.9, -2.2, 1.5, .6)) bombas(-4.9, -2.2);
    let tambores = 0, pneus = 0;
    for (let n = 0; n < 160 && (tambores < 5 || pneus < 4); n++){
      const lado = r() * 4 | 0, t = -e + r() * 2 * e, x = lado < 2 ? (lado ? e + .4 : -e - .4) : t, z = lado < 2 ? t : lado === 2 ? e + .4 : -e - .4;
      if (n % 2 && pneus < 4 && livreNo(x, z, .38, .38)){ pilhaDePneus(x, z); pneus++; }
      else if (tambores < 5 && livreNo(x, z, .28, .28)){ tambor(x, z); tambores++; }
    }

    /* ---------------- quem defende, e onde fica cada um */
    const livre = (x, z) => { const p = ponto(x, z); return !F.caixas.some(c => (c.y0 || 0) < 1.2 && c.y1 > .45 && p.x > c.x0 - .4 && p.x < c.x1 + .4 && p.z > c.z0 - .4 && p.z < c.z1 + .4); };
    const posto = (x, z, quem) => {
      let a = x, b = z;
      for (let raio = .5; raio < 5 && !livre(a, b); raio += .5) for (let g = 0; g < 6.28; g += .5) if (livre(x + Math.sin(g) * raio, z + Math.cos(g) * raio)){ a = x + Math.sin(g) * raio; b = z + Math.cos(g) * raio; break; }
      const p = ponto(a, b), porta = ponto(0, -meio); F.postos.push({...quem, x:p.x, z:p.z, rumo:rumoPara(p, porta)});
    };
    const postoEm = (alvo, quem) => F.postos.push({...quem, x:alvo.x, z:alvo.z, rumo:alvo.rumo});
    if (nivel.id === 'acampamento'){ posto(-1.4, -m * .55, PILOTO); posto(2.8, .4, COBRADOR); posto(-1.2, 2.2, DONO_DE_POSTO); }
    else if (nivel.id === 'povoado'){ posto(-1.6, -m * .62, PILOTO); posto(3, .6, COBRADOR); posto(-3, .2, COBRADOR); posto(0, 2.4, DONO_DE_POSTO); }
    else if (nivel.id === 'vilarejo'){ posto(-1.8, -m * .68, PILOTO); posto(1.8, -m * .68, PILOTO); posto(-3.2, .4, COBRADOR); posto(3.2, .8, COBRADOR); posto(0, 2.6, COMBOIO); }
    else {
      posto(-1.8, -m * .72, COBRADOR); posto(1.8, -m * .72, COBRADOR); posto(-3.2, 0, PILOTO); posto(3.4, 0, COMBOIO);
      /* o chefão e a escolta dentro da casa dele, no salão */
      const casa = F.edificios.find(b => b.tipo === 'comando'), salao = casa && F.pontos.filter(p => p.edificio === casa && p.sala === 'salao' && p.y < 1);
      const trono = salao && (salao.find(p => p.tipo === 'comandar') || salao[0]), junto = salao ? salao.filter(p => p !== trono && (p.tipo === 'planejar' || p.tipo === 'vigiar' || p.tipo === 'radio' || p.tipo === 'descansar')) : [];
      if (junto[0]) postoEm(junto[0], GUARDA_DE_ELITE); else posto(-1.8, 3, GUARDA_DE_ELITE);
      if (junto[1]) postoEm(junto[1], GUARDA_DE_ELITE); else posto(1.8, 3, GUARDA_DE_ELITE);
      if (trono) postoEm(trono.chega ? {...trono, ...trono.chega} : trono, CHEFAO); else posto(0, 3, CHEFAO);
      F.bau = ponto(-2.7, 2.3);
      /* o portão da masmorra, fechado até os outros três serem tomados */
      const g = {...caixaGirada(-VAO / 2, VAO / 2, -m - .18, -m + .18), y1:MURO, motivo:'é o portão da masmorra, trancado'};
      const folha = [];
      bloco(-VAO / 2 + .02, VAO / 2 - .02, 0, MURO - .05, -m - .09, -m + .09, GRAFITE, folha);
      for (let u = -VAO / 2 + .2; u < VAO / 2 - .2; u += .42) bloco(u, u + .12, .1, MURO - .18, -m - .12, -m + .12, PRETO, folha);
      for (const y of [.55, 1.45]){ bloco(-VAO / 2 + .02, VAO / 2 - .02, y, y + .16, -m - .135, -m + .135, AMARELO, folha); for (let u = -VAO / 2 + .12; u < VAO / 2 - .12; u += .3) bloco(u, u + .06, y + .05, y + .11, -m - .165, -m + .165, '#9AA0A8', folha); }
      for (let k = 0; k < 10; k++) for (const s of [-1, 1]) bloco(s * (.2 + k * .14), s * (.2 + k * .14) + s * .17, .74 + k * .07, .84 + k * .07, -m - .145 - k * .0006, -m + .145 + k * .0006, '#454A52', folha);
      bloco(-.17, .17, .92, 1.26, -m - .2, -m + .2, '#C9A24B', folha); bloco(-.1, .1, 1.26, 1.42, -m - .18, -m + .18, '#8B9097', folha); bloco(-.035, .035, 1.0, 1.12, -m - .22, -m + .22, '#17171A', folha);
      F.portao = {caixa:g, visual:folha};
    }
    /* o mastro da bandeira, e o lugar por onde se chega */
    F.mastro = ponto(-1.9, 1.2);
    F.entrada = ponto(0, -m - 1.6); F.portaoEm = ponto(0, -m); F.longe = ponto(0, -m - 22);
    bloco(-1.99, -1.81, 0, 4.6, 1.11, 1.29, ARO);
    if (F.bau){ const b = F.bau; F.visual.push([b.x - .45, b.x + .45, 0, .5, b.z - .3, b.z + .3, MADEIRA], [b.x - .47, b.x + .47, .5, .62, b.z - .32, b.z + .32, '#6E4B2C'], [b.x - .08, b.x + .08, .3, .56, b.z - .335, b.z + .335, AMARELO]); }
    return F;
  }

  const fortes = NIVEIS.map(montar);
  /* dentro do terreno de um forte (com folga): ali o bairro não põe casa, lixo nem árvore */
  const dentro = (x, z, folga = 0) => fortes.some(f => Math.abs(x - f.x) < f.meio + 1 + folga && Math.abs(z - f.z) < f.meio + 1 + folga);
  const caixas = () => fortes.flatMap(f => f.caixas);
  const edificios = fortes.flatMap(f => f.edificios);
  /* em que construção está este ponto (ou null) */
  const edificioEm = (x, z) => edificios.find(b => x > b.x0 + .1 && x < b.x1 - .1 && z > b.z0 + .1 && z < b.z1 - .1) || null;
  return {ativa:true, FAC, LIDER, MURO, fortes, dentro, caixas, edificios, edificioEm};
})();
