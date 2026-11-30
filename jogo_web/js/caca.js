/* CAÇA: bichos de criação que escaparam andam pelo mundo. Eles pastam, se assustam e fogem; abaixado dá para
   chegar mais perto. Caído, o bicho é carneado com uma lâmina: carne crua, gordura e couro.
   Tudo em blocos. Números provisórios. Carregado depois de materiais.js. */
const Caca = (() => {
  if (typeof Inventario !== 'object' || !Inventario) return null;
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const angulo = a => Math.atan2(Math.sin(a), Math.cos(a));
  const f = () => NPCCena.ferramentas();
  const eu = () => f().api.jog;
  const aviso = (t, d = 2) => f().api.aviso(t, d);
  const bonus = c => typeof Progressao === 'object' && Progressao ? Progressao.bonus(c) : 0;

  /* corpo = [largura, altura, comprimento] · perna = altura das pernas · rende = [carne, gordura, couro] */
  const BICHOS = {
    galinha:{nome:'galinha', vida:16, anda:.45, foge:2.6, susto:4.5, perna:.17, corpo:[.22, .2, .3], pernas:2, cor:'#E9E4D4', cor2:'#C9C2AE', alto:.33, rende:[1, 0, 0], peso:16},
    porco:{nome:'porco', vida:75, anda:.4, foge:2.7, susto:5.5, perna:.24, corpo:[.4, .36, .74], pernas:4, cor:'#C98A7A', cor2:'#A86A5C', alto:.48, rende:[3, 2, 1], peso:3},
    cabra:{nome:'cabra', vida:55, anda:.55, foge:3.4, susto:7, perna:.42, corpo:[.3, .34, .66], pernas:4, cor:'#B9A88A', cor2:'#6E5A44', alto:.62, rende:[2, 1, 1], peso:3},
    boi:{nome:'boi', vida:180, anda:.38, foge:2.2, susto:4.5, perna:.62, corpo:[.62, .66, 1.3], pernas:4, cor:'#7A4E2E', cor2:'#E9E4D4', alto:.98, rende:[6, 4, 3], peso:1},
  };
  const N = {quantos:{teste:7, bairro:12}, reposicao:150, apodrece:420, laminas:['faca_combate', 'faca_amarrada', 'facao', 'machadinha', 'machado_placa']};
  let lista = [], semeado = false, falta = N.reposicao, proximo = 1;

  function sortearTipo(){ let a = Math.random() * Object.values(BICHOS).reduce((s, b) => s + b.peso, 0); for (const [t, b] of Object.entries(BICHOS)) if ((a -= b.peso) <= 0) return t; return 'galinha'; }
  function nascer(longe){
    for (let k = 0; k < 60; k++){
      const x = (Math.random() * 2 - 1) * (Cena.MEIO - 2), z = (Math.random() * 2 - 1) * (Cena.MEIO - 2);
      if (!NPCCena.livre(x, z) || Math.hypot(x - eu().x, z - eu().z) < longe) continue;
      const tipo = sortearTipo(), t = BICHOS[tipo];
      /* npc e bicho: o combate trata como um corpo atingível que não é zumbi */
      lista.push({id:'b' + proximo++, npc:true, bicho:true, tipo, t:{nome:t.nome}, x, z, rumo:Math.random() * 6.28, vida:t.vida, estado:'pasta', tempo:0, espera:Math.random() * 4, passo:0, vel:0, morto:0, pisca:0});
      return true;
    }
    return false;
  }
  const vivos = () => lista.filter(b => b.vida > 0);
  const livreParaBicho = (x, z) => NPCCena.livre(x, z);
  function assustar(b, de, quanto = 4){
    b.estado = 'foge'; b.tempo = quanto; b.de = {x:de.x, z:de.z};
  }
  function mover(b, dt, vel){
    /* tenta seguir; se bater, vai virando até achar passagem */
    for (const desvio of [0, .6, -.6, 1.3, -1.3, 2.2, -2.2]){
      const r = b.rumo + desvio, x = b.x + Math.sin(r) * vel * dt, z = b.z + Math.cos(r) * vel * dt;
      if (!livreParaBicho(b.x + Math.sin(r) * .45, b.z + Math.cos(r) * .45) || !livreParaBicho(x, z)) continue;
      b.x = x; b.z = z; if (desvio) b.rumo = r; b.vel = vel; b.passo += dt * vel * 6; return true;
    }
    b.vel = 0; b.rumo += 2.5; return false;
  }
  function passo(dt, ctx){
    if (Cena.nomeDoMapa === 'laboratorio') return;                       /* no laboratório só entra o que o menu põe */
    if (!semeado){ semeado = true; const n = N.quantos[Cena.nomeDoMapa] || N.quantos.teste; for (let k = 0; k < n; k++) nascer(9); }
    if ((falta -= dt) <= 0){ falta = N.reposicao; if (vivos().length < (N.quantos[Cena.nomeDoMapa] || N.quantos.teste)) nascer(22); }
    const j = eu(), agachado = (Cena.estado()?.agacha || 0) > .5, correndo = !!ctx?.correndo, m = f().mundo();
    for (let k = lista.length - 1; k >= 0; k--){
      const b = lista[k], t = BICHOS[b.tipo];
      b.pisca = Math.max(0, b.pisca - dt);
      if (b.vida <= 0){ if ((b.morto += dt) > N.apodrece) lista.splice(k, 1); continue; }
      const d = Math.hypot(b.x - j.x, b.z - j.z); if (d > 55) continue;
      /* susto: perto demais, ou correndo; abaixado e devagar chega-se bem mais perto */
      const alcance = t.susto * (agachado ? .35 : correndo ? 1.5 : 1);
      if (!m.jog.morto && d < alcance && b.estado !== 'foge') assustar(b, j, 3.5);
      const z = b.estado !== 'foge' && m.zumbis.find(q => Combate.vivo(q) && Math.hypot(q.x - b.x, q.z - b.z) < 4);
      if (z) assustar(b, z, 3);
      if (b.estado === 'foge'){
        b.rumo += angulo(Math.atan2(b.x - b.de.x, b.z - b.de.z) - b.rumo) * Math.min(1, dt * 5);
        mover(b, dt, t.foge * (b.vida < t.vida * .5 ? .65 : 1));
        if ((b.tempo -= dt) <= 0){ b.estado = 'pasta'; b.espera = 1 + Math.random() * 3; }
      } else if ((b.espera -= dt) > 0){ b.vel = 0; }
      else {
        mover(b, dt, t.anda);
        if (Math.random() < dt * .3){ b.espera = 1.5 + Math.random() * 5; b.rumo += (Math.random() - .5) * 2.4; }
      }
    }
  }

  /* ---------------------------------------------------------------- ser acertado */
  /* caixas do corpo e da cabeça no espaço do bicho (frente = +Z) */
  function caixasDe(b){
    const t = BICHOS[b.tipo], [w, h, d] = t.corpo, y = t.perna, c = h * .55;
    return [['torax', [-w / 2, w / 2, y, y + h, -d / 2, d / 2]], ['cabeca', [-c / 2, c / 2, y + h * .6, y + h * .6 + c, d / 2, d / 2 + c * 1.1]]];
  }
  function raio(o, d, melhor){
    const api = f().api;
    for (const b of lista){
      if (b.vida <= 0 || Math.hypot(b.x - o[0], b.z - o[2]) > 70) continue;
      const c = Math.cos(b.rumo), s = Math.sin(b.rumo), dx = o[0] - b.x, dz = o[2] - b.z;
      const lo = [dx * c - dz * s, o[1], dx * s + dz * c], ld = [d[0] * c - d[2] * s, d[1], d[0] * s + d[2] * c];
      for (const [peca, caixa] of caixasDe(b)){
        const r = api.raioCaixa(lo, ld, caixa);
        if (r && r.t >= 0 && r.t < melhor.t) melhor = {t:r.t, tipo:'zumbi', zumbi:b, peca, n:[r.n[0] * c + r.n[2] * s, r.n[1], r.n[2] * c - r.n[0] * s]};
      }
    }
    return melhor;
  }
  function atingir(b, parte, golpe){
    if (b.vida <= 0) return null;
    const dano = golpe.dano * (parte === 'cabeca' ? 1.8 : 1) * (golpe.forte && !golpe.tiro ? 1.4 : 1);
    b.vida -= Math.max(4, dano); b.pisca = .14;
    const matou = b.vida <= 0;
    if (matou){ b.vida = 0; b.estado = 'morto'; b.morto = 0; b.vel = 0; aviso('Você abateu: ' + BICHOS[b.tipo].nome + '. Chegue perto e carneie (E)', 2.8); }
    else assustar(b, eu(), 7);
    /* os outros por perto se assustam */
    for (const x of lista) if (x !== b && x.vida > 0 && Math.hypot(x.x - b.x, x.z - b.z) < 7) assustar(x, eu(), 5);
    return {matou, zona:parte, derrubou:false, membro:null, cambaleou:false};
  }
  const temLamina = () => N.laminas.includes(document.getElementById('arma').value) || Inventario.itens().some(i => i.tipo === 'arma' && N.laminas.includes(i.arma));
  function carnear(b){
    if (!temLamina()){ aviso('Para carnear você precisa de uma lâmina: faca, facão ou machadinha', 2.6); return; }
    const m = f().mundo();
    if (m.zumbis.some(z => Combate.vivo(z) && Math.hypot(z.x - eu().x, z.z - eu().z) < 4)){ aviso('Não dá para carnear com zumbi por perto'); return; }
    const [carne, gordura, couro] = BICHOS[b.tipo].rende, extra = bonus('caca');
    for (let k = 0; k < carne + extra; k++) Inventario.receber({tipo:'carne_crua', n:1, pct:Math.round(Math.max(30, 100 - b.morto / N.apodrece * 70))});
    if (gordura + (gordura ? extra : 0)) Inventario.receber({tipo:'gordura', n:gordura + extra});
    if (couro) Inventario.receber({tipo:'couro', n:couro});
    lista.splice(lista.indexOf(b), 1);
    Efeitos.sangue([b.x, .2, b.z], [0, 1, 0], .7);
    f().api.tocar('material', [b.x, .3, b.z], 'nenhum');
    aviso('Carneado: ' + (carne + extra) + '× carne crua' + (gordura ? ', gordura' : '') + (couro ? ', couro' : '') + '. Asse a carne na fogueira', 3);
    if (typeof Progressao === 'object') Progressao?.ganhar('caca');
  }
  function oferta(e, jogo){
    if (NPCCena.gancho.lenha?.carregando()) return null;
    const px = e.x + Math.sin(jogo.rumo) * .5, pz = e.z + Math.cos(jogo.rumo) * .5;
    const b = lista.find(x => x.vida <= 0 && Math.hypot(x.x - px, x.z - pz) < 1.15);
    if (!b) return null;
    return {tipo:'extra', pode:temLamina(), texto:temLamina() ? 'E: carnear (' + BICHOS[b.tipo].nome + ')' : 'Precisa de uma lâmina para carnear', faz:() => carnear(b)};
  }

  /* ---------------------------------------------------------------- o desenho em blocos */
  const malhas = {};
  function malhasDe(tipo){
    if (malhas[tipo]) return malhas[tipo];
    const api = f().api, t = BICHOS[tipo], [w, h, d] = t.corpo, y = t.perna, c = h * .55, corpo = [], perna = [];
    const b = (q, x0, x1, y0, y1, z0, z1, cor) => api.bloco(q, x0, x1, y0, y1, z0, z1, cor);
    b(corpo, -w / 2, w / 2, y, y + h, -d / 2, d / 2, t.cor);
    const cy = y + h * .6, cz = d / 2;
    b(corpo, -c / 2, c / 2, cy, cy + c, cz, cz + c * 1.1, tipo === 'boi' ? t.cor : t.cor);
    for (const x of [-1, 1]) b(corpo, x > 0 ? c / 2 : -c / 2 - .008, x > 0 ? c / 2 + .008 : -c / 2, cy + c * .6, cy + c * .78, cz + c * .6, cz + c * .82, '#17171A');
    if (tipo === 'galinha'){
      b(corpo, -.02, .02, cy + c, cy + c + .04, cz + .02, cz + .09, '#C4261E'); b(corpo, -.025, .025, cy + c * .3, cy + c * .55, cz + c * 1.1, cz + c * 1.1 + .05, '#E8A21E');
      b(corpo, -.06, .06, y + h * .6, y + h + .07, -d / 2 - .07, -d / 2, t.cor2);
      for (const x of [-1, 1]) b(corpo, x > 0 ? w / 2 : -w / 2 - .018, x > 0 ? w / 2 + .018 : -w / 2, y + h * .25, y + h * .75, -d * .3, d * .2, t.cor2);
    } else {
      b(corpo, -c * .36, c * .36, cy + c * .08, cy + c * .46, cz + c * 1.1, cz + c * 1.1 + c * .3, t.cor2);                          /* focinho */
      for (const x of [-1, 1]) b(corpo, x * c * .5 - .03, x * c * .5 + .03, cy + c, cy + c + h * .16, cz + c * .2, cz + c * .4, tipo === 'porco' ? t.cor2 : '#D9D2B8');   /* orelhas ou chifres */
      b(corpo, -.025, .025, y + h * .55, y + h * .95, -d / 2 - .05, -d / 2, t.cor2);                                              /* rabo */
      if (tipo === 'boi') for (const [x0, y0, z0] of [[-.32, .72, -.4], [.31, .95, .1], [-.32, 1.0, .25]]) b(corpo, x0, x0 + .012, y0, y0 + .24, z0, z0 + .3, t.cor2);
    }
    const g = tipo === 'galinha' ? .03 : tipo === 'boi' ? .13 : .085;
    b(perna, -g / 2, g / 2, -t.perna, 0, -g / 2, g / 2, tipo === 'galinha' ? '#E8A21E' : t.cor2);
    return (malhas[tipo] = {corpo:api.malha(corpo), perna:api.malha(perna)});
  }
  function desenhar(){
    const api = f().api, j = eu();
    for (const b of lista){
      if (Math.hypot(b.x - j.x, b.z - j.z) > 55) continue;
      const t = BICHOS[b.tipo], [w, h, d] = t.corpo, m = malhasDe(b.tipo), tinta = b.pisca > 0 ? [1.7, .75, .7] : [1, 1, 1];
      let q = api.qy(b.rumo), base = [b.x, 0, b.z];
      if (b.vida <= 0){ const s = Math.sin(.78), c = Math.cos(.78); q = api.qm(q, [0, 0, s, c]); base = [b.x, w / 2, b.z]; }      /* caído de lado */
      const leva = p => { const r = api.girar(q, p); return [base[0] + r[0], base[1] + r[1], base[2] + r[2]]; };
      api.desenha(m.corpo, api.matriz(base, q), tinta);
      const pernas = t.pernas === 2 ? [[-w * .25, 0], [w * .25, 0]] : [[-w * .32, d * .34], [w * .32, d * .34], [-w * .32, -d * .34], [w * .32, -d * .34]];
      pernas.forEach(([x, z], k) => {
        const balanco = b.vida > 0 && b.vel > .05 ? Math.sin(b.passo + (k === 1 || k === 2 ? Math.PI : 0)) * .55 : 0;
        api.desenha(m.perna, api.matriz(leva([x, t.perna, z]), api.qm(q, api.qx(balanco))), tinta);
      });
    }
  }

  NPCCena.gancho.caca = {raio, atingir, alvos:() => vivos().map(b => ({bicho:true, x:b.x, z:b.z, altura:BICHOS[b.tipo].alto}))};
  NPCCena.gancho.extras.push({passo, desenhar, zerar(){ lista = []; semeado = false; falta = N.reposicao; }});
  Cena.ofertasExtras.push(oferta);
  return {BICHOS, N, lista:() => lista, nascer, carnear};
})();
