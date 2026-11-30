/* LENHA: a machadinha derruba a árvore, a árvore vira toras no chão e o sobrevivente leva uma de cada vez.
   Árvore alta se parte em duas toras; árvore baixa dá uma. Dois jeitos de levar:
   - puxar de costas: lento, cansa pouco;
   - no ombro, como saco de cimento: mais rápido, cansa muito e puxa fome, sede e sono.
   Números provisórios em Lenha.N. Carregado depois de inventario.js. */
const Lenha = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena || !Cena.arvores) return null;
  const $ = id => document.getElementById(id);
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const suave = x => { const t = preso(x, 0, 1); return t * t * (3 - 2 * t); };
  const N = {
    machados:['machadinha', 'machado_placa'],
    golpesBase:4, golpesPorMetro:1, golpeForteVale:2, barulhoDoGolpe:12, barulhoDaQueda:22,
    duasTorasAcima:3.9,                     /* altura da árvore, em metros, a partir da qual ela dá duas toras */
    quilosPorMetro:20,
    arrastar:{velocidade:.95, folegoAndando:2.2, folegoParado:0, fome:.03, sede:.05, sono:.02},
    ombro:{velocidade:1.55, folegoAndando:8.5, folegoParado:3, fome:.2, sede:.34, sono:.14},
    pegar:.9,                               /* segundos para erguer a tora */
  };
  const f = () => NPCCena.ferramentas();
  const eu = () => f().api.jog;
  const bonus = c => typeof Progressao === 'object' && Progressao ? Progressao.bonus(c) : 0;
  const tem = () => typeof Inventario === 'object' && Inventario;

  let toras = [], levando = null, avisoDoMachado = -9, relogio = 0;

  /* ---------------------------------------------------------------- derrubar */
  const golpesDe = a => Math.max(3, Math.round((N.golpesBase + a.altura * N.golpesPorMetro) * (1 - bonus('lenhador'))));
  /* um golpe bateu no mundo em p. true = era uma árvore */
  function golpe(p){
    const arvore = Cena.arvores().find(a => a.estado === 'de pe' && Math.hypot(p[0] - a.x, p[2] - a.z) < .55 && p[1] < 2.6);
    if (!arvore) return false;
    const api = f().api, est = api.estado();
    if (est.f.tipo === 'tiro') return false;                      /* tiro no tronco não corta nem avisa nada */
    if (!N.machados.includes(est.id)){
      if (relogio - avisoDoMachado > 4){ avisoDoMachado = relogio; api.aviso('Para derrubar a árvore você precisa de uma machadinha', 2.2); }
      return true;
    }
    const forte = !!est.golpe?.forte, total = golpesDe(arvore);
    arvore.levou += forte ? N.golpeForteVale : 1; arvore.treme = .25;
    api.tocar('material', p, 'marreta');
    const sai = [p[0] - arvore.x, 0, p[2] - arvore.z], n = Math.hypot(sai[0], sai[2]) || 1;
    Efeitos.impacto(p, [sai[0] / n, .15, sai[2] / n], '#B58A55', 1.3);
    Combate.barulho(f().mundo(), {x:arvore.x, z:arvore.z}, N.barulhoDoGolpe);
    if (arvore.levou >= total){
      /* cai para longe de quem está cortando */
      const j = eu(); arvore.estado = 'caindo'; arvore.t = 0; arvore.dir = Math.atan2(arvore.x - j.x, arvore.z - j.z);
      api.aviso('A árvore vai cair!', 1.6);
    } else api.aviso('Árvore: ' + arvore.levou + ' de ' + total + ' machadadas', 1.1);
    return true;
  }
  const comprimentoDe = a => preso(a.altura * .34, 1.1, 2.2);
  function novaTora(x, z, rot, comp){ const t = {x, z, rot, comp, kg:Math.round(comp * N.quilosPorMetro)}; toras.push(t); return t; }
  function tombou(a){
    a.estado = 'toco'; Cena.cortarTronco(a);
    const dx = Math.sin(a.dir), dz = Math.cos(a.dir), comp = comprimentoDe(a), quantas = a.altura >= N.duasTorasAcima ? 2 : 1;
    for (let k = 0; k < quantas; k++){
      /* uma atrás da outra, na linha da queda; se bater em parede, fica mais perto do toco */
      let dist = .75 + comp / 2 + k * (comp + .2);
      while (dist > .8 && !NPCCena.livre(a.x + dx * dist, a.z + dz * dist)) dist -= .35;
      novaTora(a.x + dx * dist + (k ? dz * .12 : 0), a.z + dz * dist - (k ? dx * .12 : 0), a.dir + (k ? .12 : -.05), comp);
    }
    const api = f().api, onde = [a.x + dx * a.altura * .5, .3, a.z + dz * a.altura * .5];
    api.tocar('material', onde, 'marreta');
    for (let k = 0; k < 7; k++){ const d = .8 + k * a.altura * .12; Efeitos.impacto([a.x + dx * d, .15, a.z + dz * d], [0, 1, 0], k % 2 ? '#4B7A3A' : '#8C8477', 1.7); }
    Combate.barulho(f().mundo(), {x:onde[0], z:onde[2]}, N.barulhoDaQueda);
    if (typeof Itens === 'object') for (let k = 0; k < 3; k++){ const d = 1 + Math.random() * a.altura * .8, lado_ = (Math.random() - .5) * 1.6, x = a.x + dx * d + dz * lado_, z = a.z + dz * d - dx * lado_; if (NPCCena.livre(x, z)) Itens?.largar({tipo:'galho', n:1 + Math.floor(Math.random() * 2)}, x, z); }
    api.aviso(quantas > 1 ? 'A árvore se partiu em duas toras (leve uma de cada vez)' : 'A árvore pequena deu uma tora', 2.6);
    if (typeof Progressao === 'object') Progressao?.ganhar('arvore');
  }

  /* ---------------------------------------------------------------- as toras no chão */
  const distanciaDaTora = (t, x, z) => {
    const dx = Math.sin(t.rot), dz = Math.cos(t.rot), u = preso((x - t.x) * dx + (z - t.z) * dz, -t.comp / 2, t.comp / 2);
    return Math.hypot(x - t.x - dx * u, z - t.z - dz * u);
  };
  const perto = (x, z, raio) => toras.filter(t => distanciaDaTora(t, x, z) <= raio);
  function consumir(t){ const k = toras.indexOf(t); if (k >= 0) toras.splice(k, 1); return k >= 0; }

  /* ---------------------------------------------------------------- levar */
  const maisPerto = (x, z) => toras.reduce((m, t) => { const d = distanciaDaTora(t, x, z); return d < m.d ? {t, d} : m; }, {t:null, d:.95}).t;
  function erguer(t, modo){
    const j = f().mundo().jog;
    if (j.agarrado || j.morto || Cena.estado()?.modo !== 'chao') return;
    if (j.folego < 12){ f().api.aviso('Sem fôlego para erguer a tora', 1.6); return; }
    if (!consumir(t)) return;
    levando = {tora:t, modo, t:0, nasMaos:true};
    const api = f().api; api.parar(); Estande.esconderArma(true);
    if (modo === 'ombro') j.folego = Math.max(0, j.folego - 8);
    api.tocar('material', [t.x, .3, t.z], 'marreta');
    api.aviso(modo === 'ombro' ? 'No ombro: cansa muito e dá fome, sede e sono · E para largar ou trocar' : 'Puxando de costas: devagar, mas cansa pouco · E para largar ou trocar', 3);
    aplicar();
  }
  function aplicar(){
    if (!levando){ Cena.limitar('tora', null); Cena.carregar(null); return; }
    const M = N[levando.modo];
    Cena.limitar('tora', levando.t < N.pegar ? .01 : M.velocidade * (1 + bonus('passoCarga')));
    Cena.carregar({arrastando:levando.modo === 'arrastar', soltar:() => soltar('Você largou a tora para lutar')});
  }
  function lugarDaTora(){
    const j = eu(), r = Cena.estado()?.rumo ?? j.rumo, L = levando;
    if (L.modo === 'arrastar'){ const d = .46 + L.tora.comp / 2; return {x:j.x + Math.sin(r) * d, z:j.z + Math.cos(r) * d, rot:r}; }
    return {x:j.x - Math.cos(r) * .5, z:j.z + Math.sin(r) * .5, rot:r};
  }
  function soltar(motivo){
    if (!levando) return;
    const l = lugarDaTora(), livre = NPCCena.livre(l.x, l.z), j = eu();
    novaTora(livre ? l.x : j.x, livre ? l.z : j.z, l.rot, levando.tora.comp);
    f().api.tocar('material', [l.x, .15, l.z], 'marreta');
    levando = null; Estande.esconderArma(false); aplicar(); fecharEscolha();
    if (motivo) f().api.aviso(motivo, 2);
  }

  function passo(dt){
    relogio += dt;
    for (const a of Cena.arvores()){
      if (a.treme > 0) a.treme = Math.max(0, a.treme - dt);
      if (a.estado === 'caindo' && (a.t += dt) >= 1.5) tombou(a);
    }
    if (escolha && escolha.tora && distanciaDaTora(escolha.tora, eu().x, eu().z) > 1.6) fecharEscolha();
    if (!levando) return;
    const m = f().mundo(), j = m.jog, e = Cena.estado();
    if (j.morto || j.agarrado || j.levantando > 0) return soltar(j.morto ? null : 'Você soltou a tora');
    if (e && e.modo !== 'chao') return soltar('Você soltou a tora');
    levando.t += dt; aplicar();
    const M = N[levando.modo], andando = (e?.loco.vel || 0) > .15, tamanho = levando.tora.comp / 1.6;
    const gasto = (andando ? M.folegoAndando : M.folegoParado) * tamanho * (1 - bonus('forca'));
    if (gasto){ j.folego = Math.max(0, j.folego - gasto * dt); j.semGasto = 0; }
    if (tem()){ const k = (andando ? 1 : .35) * tamanho * (1 - bonus('forca')) * dt; Inventario.esforco(M.fome * k, M.sede * k, M.sono * k); }
    if (j.folego <= .5) soltar('Sem fôlego: a tora caiu');
  }

  /* ---------------------------------------------------------------- a escolha (arrastar, ombro, largar) */
  let caixa = null, escolha = null;
  function montarTela(){
    const tela = document.querySelector('.tela');
    caixa = document.createElement('div'); caixa.id = 'escolhaTora'; caixa.hidden = true;
    for (const t of ['pointerdown', 'mousedown', 'click']) caixa.addEventListener(t, e => e.stopPropagation());
    tela.append(caixa);
  }
  function abrirEscolha(titulo, opcoes, tora = null){
    escolha = {opcoes, tora}; f().api.parar(); Estande.soltarMouse?.();
    const t = document.createElement('b'); t.textContent = titulo;
    caixa.replaceChildren(t, ...opcoes.map((o, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = (i + 1) + '. ' + o.texto; b.addEventListener('click', () => { b.blur(); escolher(i); }); return b; }));
    caixa.hidden = false;
  }
  function fecharEscolha(){ if (!escolha) return; escolha = null; caixa.hidden = true; if (typeof Partida === 'object' && Partida.cheia() && !f().mundo().jog.morto) Partida.travar(); }
  function escolher(i){ const o = escolha?.opcoes[i]; if (!o) return; fecharEscolha(); o.faz(); }
  const kg = t => t.kg + ' kg';
  function oferta(e, jogo){
    if (levando){
      return {tipo:'extra', pode:true, texto:'E: largar a tora ou trocar o jeito de levar', faz:() => abrirEscolha('Tora de ' + kg(levando.tora), [
        levando.modo === 'ombro' ? {texto:'Puxar de costas (lento, cansa pouco)', faz:() => { if (levando){ levando.modo = 'arrastar'; levando.t = N.pegar * .4; aplicar(); } }}
          : {texto:'Pôr no ombro (mais rápido, cansa muito)', faz:() => { if (levando){ levando.modo = 'ombro'; levando.t = N.pegar * .4; aplicar(); } }},
        {texto:'Largar a tora', faz:() => soltar()},
        {texto:'Continuar assim', faz:() => {}},
      ])};
    }
    const t = maisPerto(e.x + Math.sin(jogo.rumo) * .5, e.z + Math.cos(jogo.rumo) * .5) || maisPerto(e.x, e.z);
    if (t) return {tipo:'extra', pode:true, texto:'E: pegar a tora (' + kg(t) + ')', faz:() => abrirEscolha('Como levar a tora de ' + kg(t) + '?', [
      {texto:'Puxar de costas: lento, cansa pouco', faz:() => erguer(t, 'arrastar')},
      {texto:'No ombro: mais rápido, cansa muito (fome, sede e sono)', faz:() => erguer(t, 'ombro')},
      {texto:'Deixar aí', faz:() => {}},
    ], t)};
    const a = Cena.arvores().find(x => x.estado === 'de pe' && Math.hypot(x.x - e.x, x.z - e.z) < 1.5);
    if (a){
      const certo = N.machados.includes(f().api.estado().id);
      return {tipo:'extra', pode:certo, texto:certo ? 'Árvore: bata com a machadinha (' + a.levou + '/' + golpesDe(a) + ')' : 'Árvore: precisa de uma machadinha na mão', faz:() => {}};
    }
    return null;
  }
  for (const tipo of ['keydown', 'keyup']) addEventListener(tipo, ev => {
    if (!escolha || ev.target?.matches?.('input[type=text], input[type=number], textarea')) return;
    const k = ev.key.toLowerCase();
    if (!/^[1-9]$/.test(k) && k !== 'escape' && k !== 'e') return;
    ev.stopImmediatePropagation();
    if (tipo !== 'keydown' || ev.repeat) return;
    if (/^[1-9]$/.test(k)) escolher(Number(k) - 1); else fecharEscolha();
  }, true);

  /* ---------------------------------------------------------------- a pose de quem leva */
  const eixo = (n, t) => { const r = [0, 0, 0, Math.cos(t / 2)]; r[n] = Math.sin(t / 2); return r; };
  const mul = (p, o) => [p[3]*o[0] + p[0]*o[3] + p[1]*o[2] - p[2]*o[1], p[3]*o[1] - p[0]*o[2] + p[1]*o[3] + p[2]*o[0],
                         p[3]*o[2] + p[0]*o[1] - p[1]*o[0] + p[2]*o[3], p[3]*o[3] - p[0]*o[0] - p[1]*o[1] - p[2]*o[2]];
  const giro = g => mul(eixo(1, g[1] || 0), mul(eixo(0, g[0] || 0), eixo(2, g[2] || 0)));
  const partes = o => Object.fromEntries(Object.entries(o).map(([n, g]) => [n, giro(g)]));
  const palma = lado => Animacao.pontoDaPeca('mao_' + lado, ESTRUTURA['mao_' + lado].tam.map(v => v / 2));
  function maoEm(rot, lado, onde, cotovelo, maoQ){
    const s = Animacao.esqueleto(rot);
    Object.assign(rot, Animacao.braco(lado, s.pos['braco_' + lado], Animacao.punhoPara(onde, maoQ, palma(lado)), cotovelo, maoQ, s.G.torax));
  }
  function pose(rot){
    if (!levando) return null;
    const u = suave(levando.t / N.pegar);
    /* primeiro ele se abaixa e agarra a ponta; depois assume o jeito de levar */
    const abaixado = {...rot, ...partes({quadril:[0], cintura:[.3], torax:[.75], cabeca:[-.5], coxa_d:[-1.05, 0, -.12], canela_d:[1.75], coxa_e:[-1.05, 0, .12], canela_e:[1.75]})};
    for (const [lado, s] of [['d', -1], ['e', 1]]) maoEm(abaixado, lado, [s * .14, -.42, .5], [s, -.2, -.5], eixo(0, -.4));
    for (const l of ['d', 'e']){ const q = mul(abaixado['coxa_' + l], abaixado['canela_' + l]); abaixado['pe_' + l] = [-q[0], -q[1], -q[2], q[3]]; }
    let alvo;
    if (levando.modo === 'arrastar'){
      alvo = {...rot, ...partes({quadril:[0], cintura:[.2], torax:[.52], cabeca:[-.45]})};
      maoEm(alvo, 'd', [-.12, -.18, .46], [-1, -.1, -.6], eixo(0, -.55));
      maoEm(alvo, 'e', [.12, -.18, .46], [1, -.1, -.6], eixo(0, -.55));
    } else {
      /* a mão direita segura a tora em cima do ombro; o tronco compensa para o outro lado */
      alvo = {...rot, ...partes({quadril:[0], cintura:[.12, 0, .05], torax:[.2, 0, .13], cabeca:[-.1, .1, -.18], braco_e:[-.2, 0, .42], antebraco_e:[-.55]})};
      const s = Animacao.esqueleto(alvo), o = s.pos.braco_d;
      maoEm(alvo, 'd', [o[0] - .07, o[1] + .22, o[2] + .24], [-.5, -1, .5], eixo(0, -2.2));
    }
    return u >= 1 ? alvo : u < .5 ? Animacao.misturar(rot, abaixado, suave(u * 2)) : Animacao.misturar(abaixado, alvo, suave((u - .5) * 2));
  }

  /* ---------------------------------------------------------------- desenho: tora quadrada em blocos, com a casca em ripas */
  const malhas = new Map();
  function malhaDaTora(comp){
    const chave = comp.toFixed(1);
    if (!malhas.has(chave)){
      const api = f().api, q = [], c = Number(chave) / 2;
      api.bloco(q, -.12, .12, -.12, .12, -c, c, '#5E442F');
      for (const s of [-1, 1]){
        api.bloco(q, -.095, .095, -.095, .095, s > 0 ? c : -c - .008, s > 0 ? c + .008 : -c, '#B58A55');
        api.bloco(q, -.045, .045, -.045, .045, s > 0 ? c + .008 : -c - .012, s > 0 ? c + .012 : -c - .008, '#8A6136');
        api.bloco(q, s > 0 ? .12 : -.127, s > 0 ? .127 : -.12, -.05, .01, -c + .1, c * .35, '#4C3626');
        api.bloco(q, -.06, .01, s > 0 ? .12 : -.127, s > 0 ? .127 : -.12, -c * .4, c - .1, '#4C3626');
      }
      malhas.set(chave, api.malha(q));
    }
    return malhas.get(chave);
  }
  const malhaDoToco = (() => { let m = null; return () => { if (!m){ const api = f().api, q = []; api.bloco(q, -.2, .2, 0, .34, -.2, .2, '#5E442F'); api.bloco(q, -.17, .17, .34, .348, -.17, .17, '#B58A55'); api.bloco(q, -.07, .07, .348, .352, -.07, .07, '#8A6136'); api.bloco(q, .2, .28, 0, .09, -.07, .07, '#4C3626'); api.bloco(q, -.07, .07, 0, .08, .2, .29, '#4C3626'); m = api.malha(q); } return m; }; })();
  function desenhar(){
    const api = f().api, j = api.jog;
    for (const a of Cena.arvores()) if (a.estado === 'toco' && Math.hypot(a.x - j.x, a.z - j.z) < 60) api.desenha(malhaDoToco(), api.matriz([a.x, 0, a.z], api.qy(a.rot)));
    for (const t of toras) if (Math.hypot(t.x - j.x, t.z - j.z) < 60) api.desenha(malhaDaTora(t.comp), api.matriz([t.x, .122, t.z], api.qy(t.rot)));
    if (!levando) return;
    const e = Cena.estado(), r = e?.rumo ?? j.rumo, base = e?.y || 0, comp = levando.tora.comp, u = suave((levando.t - N.pegar * .35) / (N.pegar * .65));
    const fx = Math.sin(r), fz = Math.cos(r);
    let meio, q;
    if (levando.modo === 'arrastar'){
      /* uma ponta nas mãos, a outra riscando o chão à frente dele (que é por onde ele já passou) */
      const alto = .13 + (.54 - .13) * u, chao_ = .13, deitado = Math.sqrt(Math.max(.2, comp * comp - (alto - chao_) ** 2));
      const d = .46 + deitado / 2; meio = [j.x + fx * d, base + (alto + chao_) / 2, j.z + fz * d]; q = api.qm(api.qy(r), api.qx(Math.atan2(alto - chao_, deitado)));
    } else {
      const m = Arena.medidas().meu, torax = m?.torax || [j.x, base + 1.15, j.z];
      const noOmbro = [torax[0] - Math.cos(r) * .25, torax[1] + .34, torax[2] + Math.sin(r) * .25];
      const noChao = [j.x + fx * .55, base + .13, j.z + fz * .55];
      meio = noChao.map((v, i) => v + (noOmbro[i] - v) * u); q = api.qm(api.qy(r + (1 - u) * 1.57), api.qx(-.07 * u));
    }
    api.desenha(malhaDaTora(comp), api.matriz(meio, q));
  }

  const estilo = document.createElement('style');
  estilo.textContent = `#escolhaTora{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);width:min(440px,calc(100% - 16px));z-index:8;background:rgba(17,17,20,.95);color:#fff;border-top:4px solid var(--laranja);padding:9px 12px;font:13px Inter,system-ui,sans-serif}
    #escolhaTora b{display:block;margin-bottom:5px}#escolhaTora button{display:block;width:100%;text-align:left;margin-top:4px;background:#2a2a30;color:#fff;border:1px solid rgba(255,255,255,.25);padding:7px 10px;font:700 13px Inter,system-ui,sans-serif;cursor:pointer}#escolhaTora button:hover{background:var(--laranja);color:#17171a}#escolhaTora[hidden]{display:none}`;
  document.head.append(estilo);
  montarTela();
  NPCCena.gancho.lenha = {golpe, pose, carregando:() => !!levando};
  NPCCena.gancho.extras.push({passo, desenhar, zerar(){ if (levando){ levando = null; Estande.esconderArma(false); } toras = []; fecharEscolha(); aplicar(); Cena.restaurarArvores(); }});
  Cena.ofertasExtras.push(oferta);

  /* uma tora de volta ao chão (parede desmontada) */
  const largarTora = (x, z) => novaTora(x, z, Math.random() * 3.14, 1.6);
  return {N, golpe, golpesDe, largarTora, perto, consumir, soltar, erguer, carregando:() => !!levando, estado:() => ({toras, levando})};
})();
