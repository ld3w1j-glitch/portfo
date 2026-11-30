/* CORPOS (pedidos do usuário):
   - você arrasta um corpo pelos ombros (B) para escondê-lo dos outros;
   - quando um NPC vê o corpo de um companheiro e a coisa está calma, ele vai até lá, fecha os olhos dele, arrasta até
     um lugar escondido, revista e leva o que for bom: comida, água, remédio, munição, o rádio e a arma, se for melhor;
   - o corpo de um inimigo também é revistado atrás de recurso.
   Quem foi escondido só é achado por quem enxergar. Números e falas PROVISÓRIOS. Carregado depois de lacos.js. */
const Corpos = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena || typeof Sobrevivencia !== 'object' || !Sobrevivencia) return null;
  const SOB = Sobrevivencia;
  const S = () => NPCCena.estado();
  const f = () => NPCCena.ferramentas();
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const um = l => l[Math.floor(Math.random() * l.length)];
  const naSala = () => typeof Multijogador === 'object' && Multijogador.estado().eu !== null;
  const N = {pegar:1.35, solta:1.9, passoMeu:1.15, passoDeles:.85, pegada:.55, espera:3, amigo:18, inimigo:13, perigo:9, cadaOlhada:1.2, limite:4,
    leva:{olhos:1.8, vasculhar:4.6, guardar:1.9}};
  const FALAS = {
    chegando:['Não vou te deixar aí.', 'Aguenta aí… tô chegando.', 'Ninguém fica no meio do caminho.'],
    olhos:['Descansa.', 'Pode fechar os olhos, parceiro.', 'Desculpa ter demorado.'],
    arrasta:['Vou te tirar da vista.', 'Aqui eles não vão te achar.'],
    amigo:['Você não vai mais precisar disso.', 'Eu levo. É pelo grupo.', 'Vai ajudar a gente a aguentar.'],
    inimigo:['Vamos ver o que esse carregava.', 'Pra ele não serve mais.', 'Tomara que tenha comida.'],
    nada:['Já levaram tudo.', 'Nada que preste.'],
  };
  const falar = (n, t, dura = 2.4) => { n.balao = {texto:t, t:dura}; };

  /* ================================================================ VOCÊ ARRASTANDO ================================ */
  let eu = null, botao = null;
  const soltoNoChao = n => n && !NPCs.vivo(n) && n.rag;
  function aoAlcance(){
    const j = f()?.api.jog; if (!j) return null;
    let melhor = null, menor = N.pegar;
    for (const n of S().lista){ if (!soltoNoChao(n) || n.cuidador) continue; const d = dist(n, j); if (d < menor){ menor = d; melhor = n; } }
    return melhor;
  }
  function podeAgora(){ const m = f().mundo(), e = Cena.estado?.(); return !m.jog.morto && !m.jog.agarrado && (!e || e.modo === 'chao') && !naSala(); }
  function pegar(){
    const n = aoAlcance(); if (!n || !podeAgora()) return false;
    eu = {n, k:0, anda:0, t:0, u:null, ant:null, ref:{x:n.x, z:n.z}};
    n.mexido = true;                                          /* saiu do lugar: agora só sabe quem enxergar */
    Cena.limitar('corpo', N.passoMeu);
    f().api.aviso('Arrastando o corpo: ande para trás de um muro ou para dentro de uma casa. B solta.', 3.2);
    return true;
  }
  function soltar(motivo){
    if (!eu) return;
    eu.n.puxado = null; eu = null; Cena.limitar('corpo', null);                 /* os ombros descem sozinhos (npc-cena.js) */
    if (motivo) f().api.aviso(motivo, 2);
  }
  /* soltar de propósito: ele se abaixa, deita o corpo no chão e só então larga (pedido do usuário: sem soltar de uma vez) */
  const DEITAR = .85;
  function deitarCorpo(){ if (eu && !eu.larga){ eu.larga = {t:0}; Cena.limitar('corpo', .001); } }
  const alternar = () => eu ? (deitarCorpo(), true) : pegar();
  function arrastando(dt){
    const n = eu.n, j = f().api.jog;
    if (!S().lista.includes(n) || !soltoNoChao(n) || !podeAgora()) return soltar();
    const P = n.rag.P, ox = (P.ombro_d.p[0] + P.ombro_e.p[0]) / 2, oz = (P.ombro_d.p[2] + P.ombro_e.p[2]) / 2;
    const dx = ox - j.x, dz = oz - j.z, d = Math.hypot(dx, dz);
    if (d > N.solta) return soltar('O corpo enganchou em alguma coisa');
    if (d > .12) eu.u = {x:dx / d, z:dz / d};
    const u = eu.u || {x:Math.sin(j.rumo), z:Math.cos(j.rumo)};
    eu.t += dt; eu.k = Math.min(1, eu.k + dt / .45);
    if (eu.larga){
      if ((eu.larga.t += dt) >= DEITAR) return soltar();
      if (n.puxado) n.puxado.baixa = Math.min(1, eu.larga.t / (DEITAR * .85));
      return;
    }
    if (eu.ant) eu.anda += Math.hypot(j.x - eu.ant.x, j.z - eu.ant.z);
    eu.ant = {x:j.x, z:j.z};
    n.puxado = {x:j.x + u.x * .52, z:j.z + u.z * .52, rumo:Math.atan2(u.x, u.z), k:eu.k};
    /* longe do começo, o corpo solto precisa conhecer as paredes de lá */
    if (Math.hypot(n.x - eu.ref.x, n.z - eu.ref.z) > 10){ eu.ref = {x:n.x, z:n.z}; n.pegou = null; }
  }
  /* o corpo do jogador enquanto arrasta: agachado, de frente para o corpo, e de vez em quando olhando por cima do ombro */
  function poseDoJogador(){
    if (!eu) return null;
    const a = Math.sin(eu.anda * 5.4), pega = Math.min(1, eu.k), ciclo = eu.t % 3.4, olha = ciclo > 2.3 ? Math.sin((ciclo - 2.3) / 1.1 * Math.PI) : 0;
    const rot = NPCCena.em(Animacao.parado('nenhum', {}), {torax:[.62 - Math.abs(a) * .05, a * .07 + olha * .5], cabeca:[-.38, olha * 1.05], braco_d:[-.95 - olha * .1, 0, .12], antebraco_d:[-.22], braco_e:[-.95, 0, -.12], antebraco_e:[-.22],
      coxa_d:[-.62 + a * .34, 0, -.12], canela_d:[.95 - a * .22], pe_d:[-.18], coxa_e:[-.62 - a * .34, 0, .12], canela_e:[.95 + a * .22], pe_e:[-.18]}, pega);
    const rumo = eu.n.puxado?.rumo ?? f().api.jog.rumo;
    if (!eu.larga) return {rot, rumo};
    /* abaixa até deitar o corpo; no fim, já começa a se endireitar */
    const u = Math.min(1, eu.larga.t / DEITAR), desce = Math.sin(Math.min(1, u / .72) * Math.PI / 2), sobe = Math.max(0, (u - .72) / .28);
    const baixo = NPCCena.em(rot, {torax:[.98, 0], cabeca:[-.5, 0], coxa_d:[-1.3, 0, -.14], canela_d:[1.8], pe_d:[-.35], coxa_e:[-.82, 0, .14], canela_e:[1.72], pe_e:[-.5], braco_d:[-.72, 0, .1], antebraco_d:[-.12], braco_e:[-.72, 0, -.1], antebraco_e:[-.12]}, desce);
    return {rot:NPCCena.em(baixo, {torax:[.2, 0], cabeca:[-.05, 0], coxa_d:[-.25, 0, -.08], canela_d:[.35], pe_d:[-.05], coxa_e:[-.15, 0, .08], canela_e:[.3], pe_e:[-.05], braco_d:[-.12, 0, -.1], antebraco_d:[-.2], braco_e:[-.12, 0, .1], antebraco_e:[-.2]}, sobe), rumo};
  }
  function tela(){
    const perto = !eu && f()?.api && podeAgora() && !(typeof Atordoamento === 'object' && Atordoamento?.executando()) ? aoAlcance() : null;
    if (!perto && !eu){ if (botao) botao.hidden = true; return; }
    if (!botao){
      botao = document.createElement('button'); botao.type = 'button'; botao.id = 'arrastarCorpo';
      botao.style.cssText = 'position:fixed;left:50%;top:122px;transform:translateX(-50%);z-index:55;background:rgba(20,22,26,.86);color:#fff;border:1px solid #f16a32;padding:9px 14px;font:800 13px Inter,system-ui,sans-serif;cursor:pointer';
      botao.addEventListener('click', () => { botao.blur(); Arena.liberarJogo(); alternar(); });
      document.body.append(botao);
    }
    botao.hidden = false; botao.textContent = eu ? '✋ Soltar o corpo (B)' : '💪 Arrastar o corpo (B)';
  }
  if (typeof addEventListener === 'function'){
    addEventListener('keydown', e => {
      if (/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName || '')) return;
      if (e.code === 'KeyB' && !e.repeat && f()?.api){ if (alternar()) e.preventDefault(); }
      else if (eu && e.code === 'Space') soltar();
    });
    addEventListener('mousedown', e => { if (eu && e.button === 0 && e.target?.tagName === 'CANVAS') soltar(); });
  }

  /* ================================================================ OS NPCs ======================================== */
  const COMIDA = new Set(['lata', 'sardinha', 'pao', 'fruta', 'biscoito', 'carne', 'rapadura', 'chocolate']);
  const AGUA = new Set(['agua', 'refri', 'suco']);
  const REMEDIO = new Set(['bandagem', 'remedio']);
  const FORCA = {nenhum:0, faca:2, faca_combate:2, arco:4, besta:4, pistola:6, revolver:6};
  const forcaDe = a => FORCA[a] ?? (/pistola|revolver|rifle|escopeta|fuzil/.test(a) ? 7 : 3);
  const sabeUsar = a => a === 'nenhum' || typeof Combate !== 'object' || !!(Combate.ARMAS?.[a] ?? true);

  function recursosEm(x){
    const bolsa = x.bolsa && (x.bolsa.comida || x.bolsa.agua || x.bolsa.remedio);
    return !!bolsa || !x.saque || x.saque.some(i => COMIDA.has(i.tipo) || AGUA.has(i.tipo) || REMEDIO.has(i.tipo) || i.tipo === 'municao' || i.tipo === 'arma');
  }
  /* o que ele tira do corpo e passa para si. Devolve a lista do que levou */
  function aproveitar(o, x, amigo){
    const levou = [], mais = t => { if (!levou.includes(t)) levou.push(t); };
    const bolsa = (o.bolsa ||= {comida:0, agua:0, remedio:0});
    if (x.bolsa) for (const k of ['comida', 'agua', 'remedio']){ const q = Math.min(x.bolsa[k] || 0, N.limite - bolsa[k]); if (q > 0){ bolsa[k] += q; x.bolsa[k] -= q; mais({comida:'comida', agua:'água', remedio:'remédio'}[k]); } }
    const saque = typeof Inventario === 'object' && Inventario ? Inventario.saqueDe(x) : x.saque || [];
    for (let k = saque.length - 1; k >= 0; k--){
      const i = saque[k], onde = COMIDA.has(i.tipo) ? 'comida' : AGUA.has(i.tipo) ? 'agua' : REMEDIO.has(i.tipo) ? 'remedio' : null;
      if (onde){ const q = Math.min(i.n || 1, N.limite - bolsa[onde]); if (q > 0){ bolsa[onde] += q; i.n = (i.n || 1) - q; mais({comida:'comida', agua:'água', remedio:'remédio'}[onde]); if (i.n <= 0) saque.splice(k, 1); } }
      else if (i.tipo === 'municao'){ o.municao = (o.municao || 0) + (i.n || 1) * 4; saque.splice(k, 1); mais('munição'); }
    }
    const k = saque.findIndex(i => i.tipo === 'arma');
    if (k >= 0 && !o.civil){
      const nova = saque[k].arma;
      if (sabeUsar(nova) && forcaDe(nova) > forcaDe(o.arma || 'nenhum')){
        const velha = o.arma, balas = saque[k].balas;
        if (velha && velha !== 'nenhum') saque[k] = {tipo:'arma', arma:velha, n:1, ...(velha === 'pistola' ? {balas:Math.max(0, o.municao || 0)} : {})}; else saque.splice(k, 1);
        o.arma = nova; if (nova === 'pistola') o.municao = Math.max(o.municao || 0, balas || 0);
        mais('uma arma melhor');
      }
    }
    if (amigo){
      if (x.radio && !o.radio){ o.radio = true; x.radio = false; mais('o rádio'); }
      if (x.minas){ o.minas = (o.minas || 0) + x.minas; x.minas = 0; mais('armadilhas'); }
    }
    x.restava = -1;                                           /* o desenho do corpo é refeito com o que sobrou */
    return levou;
  }

  /* enxerga o corpo agora? */
  const enxerga = (o, x) => { const d = dist(o, x); if (d < 2.2) return true; if (NPCCena.ateOnde(o, 1.45, x, .22) < .97) return false; const abre = Math.abs(Math.atan2(Math.sin(Math.atan2(x.x - o.x, x.z - o.z) - o.rumo), Math.cos(Math.atan2(x.x - o.x, x.z - o.z) - o.rumo))); return d < 5 || abre < 1.35; };
  function seguro(o, x){
    if (S().lista.some(q => q !== o && NPCs.vivo(q) && !q.civil && q.fac !== o.fac && !['caido', 'entregue'].includes(q.estado) && dist(q, x) < N.perigo)) return false;
    const j = f().api.jog, amigo = S().relacao?.[o.fac] === 'amiga' || S().disfarce === o.fac && !S().disfarceQuebrado?.[o.fac];
    return amigo || f().mundo().jog.morto || !(dist(j, x) < N.perigo && NPCCena.ateOnde(o, 1.45, j, 1) >= .97);
  }
  const eixoDe = x => x.eixo || {x:0, z:1};
  /* o ponto atrás da cabeça, por onde se segura; e o lado do peito, onde se ajoelha */
  const porOndeSegura = x => { const e = eixoDe(x), p = {x:x.x + e.x * .8, z:x.z + e.z * .8}; return NPCCena.livre(p.x, p.z) ? p : {x:x.x, z:x.z}; };
  function aoLado(o, x){
    const e = eixoDe(x), lado = (o.x - x.x) * e.z - (o.z - x.z) * e.x >= 0 ? 1 : -1;
    for (const s of [lado, -lado]){ const p = {x:x.x + e.z * .6 * s, z:x.z - e.x * .6 * s}; if (NPCCena.livre(p.x, p.z)) return p; }
    return porOndeSegura(x);
  }
  /* para onde levar: fora da vista de quem atirou, encostado em alguma coisa */
  function esconderijo(x, o){
    const de = x.baque?.de || x.feridoDe || o.ultimo || f().api.jog;
    let melhor = null, nota = -1e9;
    for (let a = 0; a < 6.28; a += .33) for (const r of [3.5, 5.5, 7.5, 9.5]){
      const q = {x:x.x + Math.sin(a) * r, z:x.z + Math.cos(a) * r};
      if (!NPCCena.livre(q.x, q.z) || !NPCCena.passaReto(x, q)) continue;
      let v = -r * .7;
      if (NPCCena.ateOnde(de, 1.5, q, .3) < .97) v += 22;
      for (const [dx, dz] of [[1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]]) if (!NPCCena.livre(q.x + dx, q.z + dz)) v += 4;      /* encostado em parede ou muro */
      v += Math.min(6, dist(de, q) - dist(de, x));
      if (v > nota){ nota = v; melhor = q; }
    }
    return melhor;
  }

  function largar(o){
    const T = o.corpo; if (!T) return;
    const x = S().lista.find(q => q.id === T.id);
    if (x && x.cuidador === o.id){ x.cuidador = null; x.puxado = null; }
    o.corpo = null;
  }
  /* cada parte do cuidado é uma tarefa (sobrevivencia.js); se a tarefa for interrompida, ele larga o corpo */
  function parte(o, x, mais){
    SOB.comecar(o, 'tarefa', {...mais, corpo:x.id});
  }
  const vale = (o, x) => S().lista.includes(x) && !NPCs.vivo(x) && x.cuidador === o.id;
  function ir(o, x, amigo){
    x.cuidador = o.id; o.corpo = {id:x.id, amigo};
    const onde = amigo && !x.recolhido ? porOndeSegura(x) : aoLado(o, x);
    falar(o, um(amigo ? FALAS.chegando : FALAS.inimigo));
    if (!amigo) return vasculhar(o, x, false);
    parte(o, x, {nome:'cuidando de um companheiro caído', onde, chega:.55, dura:N.leva.olhos, pose:'fechar_olhos', rumo:Math.atan2(x.x - onde.x, x.z - onde.z), desistiu:largar,
      fim:m => { if (!vale(m, x)) return largar(m); falar(m, um(FALAS.olhos), 2); arrastar(m, x); }});
  }
  function arrastar(o, x){
    const destino = x.rag ? esconderijo(x, o) : null;
    if (!destino || dist(destino, x) < 1.2) return vasculhar(o, x, true);
    falar(o, um(FALAS.arrasta));
    parte(o, x, {nome:'arrastando o companheiro para um lugar escondido', onde:{x:o.x, z:o.z}, chega:3, dura:45, pose:'arrastar_corpo', arrasta:{destino, pego:0, passos:0, melhor:dist(o, destino), parado:0},
      fim:m => { if (vale(m, x)){ x.puxado = null; vasculhar(m, x, true); } else largar(m); }});
  }
  function vasculhar(o, x, amigo){
    const onde = aoLado(o, x);
    parte(o, x, {nome:amigo ? 'guardando as coisas do companheiro' : 'revistando um corpo', onde, chega:.5, dura:N.leva.vasculhar, pose:'vasculhar', rumo:Math.atan2(x.x - onde.x, x.z - onde.z), desistiu:largar,
      fim:m => {
        if (!vale(m, x)) return largar(m);
        const levou = aproveitar(m, x, amigo);
        falar(m, levou.length ? um(amigo ? FALAS.amigo : FALAS.inimigo) : um(FALAS.nada), 2.6);
        SOB.contar(NPCs.nomeDaFaccao(m.fac) + (levou.length ? ': um levou do corpo ' + (amigo ? 'do companheiro' : 'de um inimigo') + ': ' + levou.join(', ') : ': um revistou um corpo e não achou nada'));
        parte(m, x, {nome:'guardando o que achou', onde:{x:m.x, z:m.z}, chega:3, dura:N.leva.guardar, pose:'guardar',
          fim:q => { if (amigo) x.recolhido = true; else (x.revistadoPor ||= []).push(q.fac); largar(q); }});
      }});
  }
  /* um passo do arrasto deles: andando de costas, com o corpo preso pelos ombros */
  function passoDoArrasto(o, A, x, dt){
    const R = A.arrasta, d = dist(o, R.destino);
    if (d > .05) o.rumo = Math.atan2(o.x - R.destino.x, o.z - R.destino.z);
    A.rumo = o.rumo; o.vel = 0;
    R.pego = Math.min(1, R.pego + dt / .7);
    if (R.pego >= 1 && d > .25){
      const anda = Math.min(d, N.passoDeles * dt * (.75 + .25 * Math.abs(Math.sin(R.passos * 4))));
      const nx = o.x + (R.destino.x - o.x) / d * anda, nz = o.z + (R.destino.z - o.z) / d * anda;
      if (NPCCena.livre(nx, nz)){ o.x = nx; o.z = nz; R.passos += anda; }
    }
    x.puxado = {x:o.x + Math.sin(o.rumo) * N.pegada, z:o.z + Math.cos(o.rumo) * N.pegada, rumo:o.rumo, k:R.pego};
    if (d < R.melhor - .15){ R.melhor = d; R.parado = 0; } else if (R.pego >= 1) R.parado += dt;
    if (d <= .3 || R.parado > 2.2){ x.puxado = null; vasculhar(o, x, true); }
  }

  let relogio = 0;
  function procurar(){
    const lista = S().lista;
    for (const x of lista){
      if (NPCs.vivo(x) || x.civil || x.bicho) continue;
      if (x.mortoEm === undefined) x.mortoEm = S().tempo;
      if (x.cuidador || eu?.n === x || S().tempo - x.mortoEm < N.espera) continue;
      /* primeiro os dele; depois, quem é de outro lado e quer o que ele carregava */
      const servem = lista.filter(o => o !== x && NPCs.vivo(o) && !o.civil && !o.bicho && !o.corpo && !o.carga && !o.luto && o.estado !== 'caido' && SOB.livreParaCuidar(o));
      const amigo = !x.recolhido && servem.filter(o => o.fac === x.fac && dist(o, x) < N.amigo && (enxerga(o, x) || !x.mexido && dist(o, x) < 10) && seguro(o, x)).sort((a, b) => dist(a, x) - dist(b, x))[0];
      if (amigo){ ir(amigo, x, true); continue; }
      if (!recursosEm(x)) continue;
      const outro = servem.filter(o => o.fac !== x.fac && !(x.revistadoPor || []).includes(o.fac) && dist(o, x) < N.inimigo && enxerga(o, x) && seguro(o, x)).sort((a, b) => dist(a, x) - dist(b, x))[0];
      if (outro) ir(outro, x, false);
    }
  }
  function passo(dt){
    if (eu) arrastando(dt);
    if (naSala()) return;
    for (const o of S().lista){
      if (!o.corpo) continue;
      const A = o.acao, x = S().lista.find(q => q.id === o.corpo.id);
      if (!NPCs.vivo(o) || !A || A.corpo !== o.corpo.id || !x){ largar(o); continue; }
      if (A.arrasta && A.chegou) passoDoArrasto(o, A, x, dt);
    }
    if ((relogio -= dt) <= 0){ relogio = N.cadaOlhada; procurar(); }
  }
  NPCCena.gancho.extras.push({passo, desenhar(){ tela(); }, zerar(){ soltar(); }});

  return {N, alternar, pegar, soltar, poseDoJogador, arrastando:() => eu?.n || null, aproveitar, aoAlcance};
})();
