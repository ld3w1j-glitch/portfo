/* FOGO, ENERGIA E A PRIMEIRA AUTOMAÇÃO. Coisas que se montam no chão:
   - fogueira: assa carne, ferve água, faz carvão e rende gordura em combustível;
   - gerador: queima combustível e dá energia para o que estiver perto (faz barulho e chama zumbi);
   - lâmpada: acende com energia;
   - alarme com sensor: com energia, avisa quando alguém se aproxima. É a primeira automação de segurança.
   São regras de jogo, sem processo real de fabricação. Números provisórios. Carregado depois de caca.js. */
const Energia = (() => {
  if (typeof Inventario !== 'object' || !Inventario) return null;
  const f = () => NPCCena.ferramentas();
  const eu = () => f().api.jog;
  const aviso = (t, d = 2) => f().api.aviso(t, d);
  const N = {
    fogo:{aoMontar:150, graveto:25, galho:60, carvao:150, tora:600, maximo:900, assar:20, ferver:15, carvaoCusta:30, render:45},
    gerador:{porCombustivel:240, maximo:1200, alcance:12, barulho:14, cadaBarulho:4},
    alarme:{alcance:11, repete:8},
  };
  const KIT = {fogueira:'fogueira', gerador:'gerador', lampada:'lampada', alarme:'alarme'};
  let postos = [], relogio = 0, caixa = null, escolha = null;

  function montar(tipo){
    const j = eu();
    for (const [d, a] of [[1.15, 0], [1.15, .6], [1.15, -.6], [1.5, 0], [.95, 1.3], [.95, -1.3]]){
      const x = j.x + Math.sin(j.rumo + a) * d, z = j.z + Math.cos(j.rumo + a) * d;
      if (!NPCCena.livre(x, z) || postos.some(p => Math.hypot(p.x - x, p.z - z) < .8)) continue;
      const p = {tipo, x, z, rot:j.rumo + Math.PI, tanque:tipo === 'fogueira' ? N.fogo.aoMontar : 0, ligado:tipo === 'fogueira', barulho:0, aviso:0, pisca:0};
      postos.push(p);
      f().api.tocar('material', [x, .3, z], 'taco_pregos');
      aviso({fogueira:'Fogueira acesa. E perto dela para cozinhar e fazer carvão', gerador:'Gerador montado. E para abastecer com combustível', lampada:'Lâmpada montada: precisa de um gerador ligado por perto', alarme:'Alarme montado: precisa de um gerador ligado por perto'}[tipo], 3);
      return true;
    }
    aviso('Não há espaço livre à sua frente'); return false;
  }
  const geradores = () => postos.filter(p => p.tipo === 'gerador' && p.ligado && p.tanque > 0);
  const comEnergia = p => geradores().some(g => Math.hypot(g.x - p.x, g.z - p.z) <= N.gerador.alcance);
  const aceso = p => p.tipo === 'fogueira' ? p.ligado && p.tanque > 0 : p.tipo === 'gerador' ? p.ligado && p.tanque > 0 : comEnergia(p);

  const RUMOS = ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste'];
  /* +X é o oeste (à esquerda de quem olha para o norte) */
  const paraOnde = (de, ate) => RUMOS[((Math.round(Math.atan2(-(ate.x - de.x), ate.z - de.z) / (Math.PI / 4)) % 8) + 8) % 8];
  function passo(dt){
    relogio += dt;
    const m = f().mundo();
    for (const p of postos){
      p.pisca = Math.max(0, p.pisca - dt);
      if ((p.tipo === 'fogueira' || p.tipo === 'gerador') && p.ligado){
        if ((p.tanque -= dt) <= 0){ p.tanque = 0; p.ligado = false; if (Math.hypot(p.x - eu().x, p.z - eu().z) < 18) aviso(p.tipo === 'fogueira' ? 'A fogueira apagou' : 'O gerador parou: sem combustível', 2); }
        else if (p.tipo === 'gerador' && (p.barulho -= dt) <= 0){ p.barulho = N.gerador.cadaBarulho; Combate.barulho(m, p, N.gerador.barulho); }
      }
      if (p.tipo === 'alarme' && (p.aviso -= dt) <= 0 && comEnergia(p)){
        const perto = [...m.zumbis.filter(Combate.vivo), ...NPCCena.estado().lista.filter(n => NPCs.vivo(n) && !n.evento && (n.traidor || NPCs.emAlerta(n)))]
          .map(x => ({x, d:Math.hypot(x.x - p.x, x.z - p.z)})).filter(a => a.d < N.alarme.alcance).sort((a, b) => a.d - b.d);
        if (perto.length){
          p.aviso = N.alarme.repete; p.pisca = 3;
          f().api.tocar('toqueCelular', [p.x, 1.2, p.z]);
          aviso('🚨 Alarme: ' + perto.length + (perto.length > 1 ? ' se aproximando' : ' alguém se aproximando') + ' a ' + paraOnde(p, perto[0].x) + ' (' + Math.round(perto[0].d) + ' m)', 3.2);
        } else p.aviso = .5;
      }
    }
    if (escolha && Math.hypot(escolha.p.x - eu().x, escolha.p.z - eu().z) > 2.2) fechar();
  }

  /* ---------------------------------------------------------------- o que dá para fazer em cada um */
  const tem = (t, q = 1) => Inventario.contar(t) >= q;
  function gastarFogo(p, s){ p.tanque = Math.max(1, p.tanque - s); }
  function opcoesDe(p){
    const o = [];
    if (p.tipo === 'fogueira'){
      const quente = aceso(p);
      if (quente && tem('carne_crua')) o.push(['Assar uma carne crua (você tem ' + Inventario.contar('carne_crua') + ')', () => { Inventario.gastar('carne_crua', 1); Inventario.receber({tipo:'carne_assada', n:1, pct:100}); gastarFogo(p, N.fogo.assar); aviso('Carne assada'); ganhar(); }]);
      const turva = quente && Inventario.itens().find(i => i.tipo === 'agua' && (i.pct ?? 100) < 100);
      if (turva) o.push(['Ferver a água (' + Math.round(turva.pct) + '% → 100%)', () => { turva.pct = 100; gastarFogo(p, N.fogo.ferver); aviso('Água fervida'); }]);
      if (quente && tem('galho', 3)) o.push(['Fazer carvão (3 galhos → 2 carvões)', () => { Inventario.gastar('galho', 3); Inventario.receber({tipo:'carvao', n:2}); gastarFogo(p, N.fogo.carvaoCusta); ganhar(); }]);
      if (quente && tem('gordura', 3) && tem('garrafa_vazia')) o.push(['Render combustível (3 gorduras + 1 garrafa vazia)', () => { Inventario.gastar('gordura', 3); Inventario.gastar('garrafa_vazia', 1); Inventario.receber({tipo:'combustivel', n:1}); gastarFogo(p, N.fogo.render); ganhar(); }]);
      if (tem('galho')) o.push(['Pôr um galho no fogo', () => alimentar(p, 'galho', N.fogo.galho)]);
      if (tem('graveto')) o.push(['Pôr um graveto no fogo', () => alimentar(p, 'graveto', N.fogo.graveto)]);
      if (tem('carvao')) o.push(['Pôr carvão no fogo', () => alimentar(p, 'carvao', N.fogo.carvao)]);
      const tora = typeof Lenha === 'object' && Lenha?.perto(p.x, p.z, 2.5)[0];
      if (tora) o.push(['Pôr no fogo a tora que está ao lado', () => { Lenha.consumir(tora); p.tanque = Math.min(N.fogo.maximo, p.tanque + N.fogo.tora); p.ligado = true; }]);
      o.push([p.ligado ? 'Apagar o fogo' : 'Acender', () => { if (!p.ligado && p.tanque <= 0) aviso('Sem lenha: ponha um galho ou carvão'); else p.ligado = !p.ligado; }]);
    }
    if (p.tipo === 'gerador'){
      if (tem('combustivel')) o.push(['Abastecer com um combustível', () => { Inventario.gastar('combustivel', 1); p.tanque = Math.min(N.gerador.maximo, p.tanque + N.gerador.porCombustivel); }]);
      o.push([p.ligado ? 'Desligar' : 'Ligar', () => { if (!p.ligado && p.tanque <= 0) aviso('Sem combustível: renda gordura na fogueira'); else p.ligado = !p.ligado; }]);
    }
    o.push(['Desmontar e levar', () => { const k = postos.indexOf(p); if (k < 0) return; postos.splice(k, 1); Inventario.receber({tipo:KIT[p.tipo], n:1}); }]);
    return o;
  }
  function alimentar(p, tipo, s){ Inventario.gastar(tipo, 1); p.tanque = Math.min(N.fogo.maximo, p.tanque + s); p.ligado = true; }
  const ganhar = () => { if (typeof Progressao === 'object') Progressao?.ganhar('fabricar'); };
  const tempo = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const titulo = p => ({fogueira:'Fogueira', gerador:'Gerador', lampada:'Lâmpada', alarme:'Alarme com sensor'}[p.tipo]) + ' · ' +
    (p.tipo === 'fogueira' || p.tipo === 'gerador' ? (aceso(p) ? 'funcionando, ' : 'parado, ') + 'resta ' + tempo(p.tanque) : comEnergia(p) ? 'com energia' : 'sem energia (precisa de gerador ligado a até ' + N.gerador.alcance + ' m)');

  function abrir(p){
    escolha = {p, opcoes:opcoesDe(p)}; f().api.parar(); Estande.soltarMouse?.();
    const t = document.createElement('b'); t.textContent = titulo(p);
    const botoes = [...escolha.opcoes, ['Fechar', null]].map(([texto], k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = (k + 1) + '. ' + texto; b.addEventListener('click', () => { b.blur(); escolher(k); }); return b; });
    caixa.replaceChildren(t, ...botoes); caixa.hidden = false;
  }
  function fechar(){ if (!escolha) return; escolha = null; caixa.hidden = true; if (typeof Partida === 'object' && Partida.cheia() && !f().mundo().jog.morto) Partida.travar(); }
  function escolher(k){
    if (!escolha) return;
    const p = escolha.p, o = escolha.opcoes[k]; if (!o){ fechar(); return; }
    o[1]();
    /* continua aberta para fazer várias coisas seguidas */
    if (postos.includes(p)) abrir(p); else fechar();
  }
  for (const tipo of ['keydown', 'keyup']) addEventListener(tipo, e => {
    if (!escolha || e.target?.matches?.('input[type=text], input[type=number], textarea')) return;
    const k = e.key.toLowerCase();
    if (!/^[1-9]$/.test(k) && k !== 'escape' && k !== 'e') return;
    e.stopImmediatePropagation();
    if (tipo !== 'keydown' || e.repeat) return;
    if (/^[1-9]$/.test(k)) escolher(Number(k) - 1); else fechar();
  }, true);

  function oferta(e, jogo){
    if (NPCCena.gancho.lenha?.carregando()) return null;
    const px = e.x + Math.sin(jogo.rumo) * .6, pz = e.z + Math.cos(jogo.rumo) * .6;
    const p = postos.find(x => Math.hypot(x.x - px, x.z - pz) < 1.05);
    return p ? {tipo:'extra', pode:true, texto:'E: ' + titulo(p), faz:() => abrir(p)} : null;
  }

  /* ---------------------------------------------------------------- o desenho */
  const malhas = {};
  function malhaDe(tipo){
    if (malhas[tipo]) return malhas[tipo];
    const api = f().api, q = [], b = (x, y, z, w, h, d, cor) => api.bloco(q, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, cor);
    if (tipo === 'fogueira'){
      for (const [x, z] of [[-.3, -.3], [0, -.36], [.3, -.3], [.36, 0], [.3, .3], [0, .36], [-.3, .3], [-.36, 0]]) b(x, 0, z, .18, .12, .18, '#827E76');
      b(0, 0, 0, .44, .06, .09, '#4C3626'); b(0, .06, 0, .09, .06, .44, '#5E442F');
    } else if (tipo === 'gerador'){
      b(0, 0, 0, .9, .08, .56, '#26262A'); b(-.16, .08, 0, .46, .4, .46, '#C9302C'); b(.28, .08, 0, .3, .28, .4, '#6C7078');
      b(-.16, .48, 0, .3, .1, .3, '#8E9297'); b(.32, .36, .1, .08, .34, .08, '#17171A'); b(-.16, .2, .236, .24, .16, .012, '#26262A');
      for (const x of [-.4, .4]) b(x, .08, -.3, .05, .56, .05, '#4D5661');
      b(0, .64, -.3, .85, .05, .05, '#4D5661');
    } else if (tipo === 'lampada'){
      b(0, 0, 0, .34, .07, .34, '#4D5661'); b(0, .07, 0, .08, 1.65, .08, '#6C7078'); b(0, 1.95, 0, .34, .06, .34, '#26262A');
    } else {
      b(0, 0, 0, .26, .06, .26, '#4D5661'); b(0, .06, 0, .07, .85, .07, '#6C7078'); b(0, .91, 0, .26, .18, .18, '#3a3d42'); b(0, .95, .096, .12, .09, .012, '#17171A'); b(.1, 1.09, -.04, .014, .26, .014, '#9AA0A8');
    }
    return (malhas[tipo] = api.malha(q));
  }
  /* de perto vale o voxel fino (montados-voxel.js), com o fogo, a fumaça e as luzes em cubinhos por cima */
  const PERTO = Cena.nomeDoMapa === 'laboratorio' ? 70 : 25, finas = {};
  let porMontar = 1;
  function desenharFino(p, t){
    if (typeof Montados !== 'object' || !Montados?.tem(p.tipo)) return false;
    const api = f().api;
    /* montar um modelo leva alguns décimos de segundo: um por quadro; enquanto isso vale o simples */
    if (!finas[p.tipo] && porMontar > 0){ porMontar--; finas[p.tipo] = api.malha(Montados.quads(p.tipo)); }
    if (!finas[p.tipo]) return false;
    const ligado = aceso(p), giro = api.qy(p.rot), c = Math.cos(p.rot), s = Math.sin(p.rot);
    /* o gerador treme enquanto funciona */
    const treme = p.tipo === 'gerador' && ligado ? Math.sin(t * 7) * .0022 : 0;
    api.desenha(finas[p.tipo], api.matriz([p.x, Math.abs(treme), p.z], giro));
    for (const [x, y, z, w, h, d, cor, brilha] of Montados.vivos(p.tipo, {ligado, forte:Math.min(1, .45 + p.tanque / 200), alerta:p.pisca > 0}, t))
      api.cubo([p.x + x * c + z * s, y + h / 2, p.z - x * s + z * c], giro, [w, h, d], cor, brilha);
    return true;
  }
  /* a luz de cada um: o fogo treme; os aparelhos ligados têm só uma luzinha */
  const FOGO = [1, .52, .17], BRANCA = [1, .92, .7], VERDE = [.28, 1, .46], VERMELHA = [1, .2, .14];
  const tremor = s => .86 + .08 * Math.sin(s * 9.3) + .05 * Math.sin(s * 23.1 + 1.7) + .035 * Math.sin(s * 41 + .4);
  function iluminar(api, p, t){
    if (!api.luz || !aceso(p) && !(p.tipo !== 'fogueira' && comEnergia(p))) return;
    const c = Math.cos(p.rot), s = Math.sin(p.rot), em = (x, y, z) => [p.x + x * c + z * s, y, p.z - x * s + z * c];
    if (p.tipo === 'fogueira'){
      const forte = Math.min(1, .45 + p.tanque / 200), k = tremor(relogio + p.x);
      api.luz(em(Math.sin(relogio * 6.1) * .04, .62, Math.cos(relogio * 5.3) * .04), FOGO, 6 + 3 * forte, (1.1 + .65 * forte) * k);
    } else if (p.tipo === 'lampada') api.luz(em(0, 1.82, 0), BRANCA, 9.5, 1.2);
    else if (p.tipo === 'gerador') api.luz(em(.25, .34, .34), VERDE, 1.5, .34);
    else api.luz(em(0, 1.22, 0), p.pisca > 0 ? VERMELHA : VERDE, p.pisca > 0 ? 2.6 : 1.5, p.pisca > 0 ? (Math.sin(t * 2) > 0 ? .8 : .15) : .34);
  }
  function desenhar(){
    const api = f().api, j = eu();
    porMontar = 1;
    for (const p of postos){
      const longe = Math.hypot(p.x - j.x, p.z - j.z);
      if (longe > 60) continue;
      const t = relogio * 9 + p.x;
      iluminar(api, p, t);
      if (longe < PERTO && desenharFino(p, t)) continue;
      api.desenha(malhaDe(p.tipo), api.matriz([p.x, 0, p.z], api.qy(p.rot)));
      if (p.tipo === 'fogueira' && aceso(p)){
        const forte = Math.min(1, .45 + p.tanque / 200);
        for (const [x, z, h, cor, fase] of [[0, 0, .34, '#E8741E', 0], [.08, .05, .22, '#F5C518', 2], [-.07, -.04, .26, '#E0453A', 4], [.01, .07, .16, '#F5C518', 1]]){
          const alto = h * forte * (.75 + .25 * Math.sin(t + fase));
          api.cubo([p.x + x, .12 + alto / 2, p.z + z], null, [.11, alto, .11], cor, 1);
        }
      }
      if (p.tipo === 'gerador' && aceso(p)) api.cubo([p.x - Math.cos(p.rot) * .16, .64 + Math.sin(t * 2) * .01, p.z + Math.sin(p.rot) * .16], null, [.07, .05, .07], '#35E06C', 1);
      if (p.tipo === 'lampada') api.cubo([p.x, 1.83, p.z], null, [.24, .22, .24], comEnergia(p) ? '#FFF3B0' : '#8A8676', comEnergia(p) ? 1 : 0);
      if (p.tipo === 'alarme' && comEnergia(p)) api.cubo([p.x, 1.14, p.z], null, [.1, .08, .1], p.pisca > 0 && Math.sin(t * 2) > 0 ? '#FF3020' : p.pisca > 0 ? '#5A1410' : '#35E06C', 1);
    }
  }

  const estilo = document.createElement('style');
  estilo.textContent = `#menuDoPosto{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);width:min(470px,calc(100% - 16px));max-height:70%;overflow:auto;z-index:8;background:rgba(17,17,20,.95);color:#fff;border-top:4px solid #e8741e;padding:9px 12px;font:13px Inter,system-ui,sans-serif}
    #menuDoPosto b{display:block;margin-bottom:5px;line-height:1.35}#menuDoPosto button{display:block;width:100%;text-align:left;margin-top:4px;background:#2a2a30;color:#fff;border:1px solid rgba(255,255,255,.25);padding:6px 10px;font:700 12.5px Inter,system-ui,sans-serif;cursor:pointer}#menuDoPosto button:hover{background:var(--laranja);color:#17171a}#menuDoPosto[hidden]{display:none}`;
  document.head.append(estilo);
  {
    const tela = document.querySelector('.tela');
    caixa = document.createElement('div'); caixa.id = 'menuDoPosto'; caixa.hidden = true;
    for (const t of ['pointerdown', 'mousedown', 'click', 'wheel']) caixa.addEventListener(t, ev => ev.stopPropagation());
    tela.append(caixa);
  }
  NPCCena.gancho.extras.push({passo, desenhar, zerar(){ postos = []; fechar(); }});
  Cena.ofertasExtras.push(oferta);
  return {N, montar, postos:() => postos, comEnergia, aceso};
})();
