/* A VIDA NA COMUNIDADE: quem mora num forte usa as casas dele. Cada um escolhe o que fazer pelo que o lugar oferece
   e por como está: ferido, procura cama ou maca; os primeiros vigiam o portão; o chefão fica na casa dele.
   Fazendo algo, ele ganha com isso (dormir e a maca devolvem vida). Dormindo, quase não percebe você: dá para chegar
   de mansinho, e quem é pego dormindo apanha o dobro. Qualquer alarme interrompe tudo.
   Na sua comunidade, você também descansa nas camas. Números provisórios. Carregado depois de guerra.js. */
const Rotinas = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena || typeof FortesPlanta !== 'object' || !FortesPlanta.ativa) return null;
  const $ = id => document.getElementById(id);
  const f = () => NPCCena.ferramentas();
  const S = () => NPCCena.estado();
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const entre = (a, b) => a + Math.random() * (b - a);

  /* dura = segundos [de, até] · cura = vida por segundo · texto = o que aparece no letreiro de teste */
  const AFAZERES = {
    dormir:{dura:[22, 45], cura:4, texto:'dormindo', arma:false},
    curar:{dura:[14, 24], cura:7, texto:'na maca, se tratando', arma:false},
    comer:{dura:[9, 15], cura:1.5, texto:'comendo', arma:false},
    descansar:{dura:[8, 16], cura:1, texto:'descansando', arma:false},
    cozinhar:{dura:[10, 18], texto:'cozinhando', arma:false},
    trabalhar:{dura:[10, 18], texto:'consertando na bancada', arma:false},
    arrumar:{dura:[5, 10], texto:'arrumando as coisas', arma:false},
    lavar:{dura:[4, 7], texto:'lavando as mãos', arma:false},
    privada:{dura:[6, 10], texto:'no banheiro', arma:false},
    vigiar:{dura:[14, 26], texto:'de vigia', arma:true},
    conversar:{dura:[8, 15], texto:'conversando', arma:false},
    radio:{dura:[7, 12], texto:'no rádio', arma:false},
    planejar:{dura:[9, 16], texto:'olhando o mapa', arma:false},
    atender:{dura:[8, 14], texto:'no balcão', arma:false},
    comandar:{dura:[20, 35], cura:1, texto:'no comando', arma:false},
  };
  /* quanto cada um quer cada coisa: normal e machucado */
  const GOSTO = {vigiar:3, conversar:2, comer:1.5, descansar:1.2, dormir:1.1, cozinhar:1, trabalhar:1.4, arrumar:.9, lavar:.35, privada:.45, radio:.7, planejar:.7, atender:.8, curar:0, comandar:0};
  const MACHUCADO = {curar:12, dormir:8, comer:3, descansar:1.5};
  const FALAS = {conversar:['Viu o movimento hoje?', 'O comboio atrasou.', 'Falta combustível.', 'Escutei tiro lá pro lado deles.', 'Fica de olho no portão.'], cozinhar:['Quase pronto.', 'Quem sujou a panela?'], comer:['Tava com uma fome…'], radio:['Portão, na escuta?', 'Tudo calmo por aqui.']};

  const ocupados = new Map();                      /* id do ponto -> npc */
  const liberar = n => { if (n.afazer && ocupados.get(n.afazer.p.id) === n) ocupados.delete(n.afazer.p.id); };
  const destinoDe = p => p.entra || p.chega || p;

  function terminar(n, pausa = true){
    const a = n.afazer; if (!a) return;
    liberar(n);
    if (n.fazendo){
      /* sai da cama ou do banco para o chão de onde chegou */
      if (n.fazendo.fixo && NPCs.vivo(n)){ const d = destinoDe(a.p); n.x = d.x; n.z = d.z; }
      if (n.dormindo && NPCs.vivo(n)){ n.acordando = .8; n.balao = n.estado === 'rotina' ? n.balao : {texto:'Hã?! Quem tá aí?', t:1.6}; }
      n.fazendo = null; n.dormindo = false; n.rot = null;
    }
    n.afazer = null;
    if (NPCs.vivo(n)){ n.quer = {x:n.x, z:n.z}; if (n.casaDe) n.posto = {...n.casaDe}; }
    n.folgaAte = S().tempo + (pausa ? entre(2, 6) : 0);
  }

  function escolher(n, F){
    const max = n.t.vida || NPCs.N.vida, ferido = n.vida < max * .72, noite = $('noite')?.checked;
    const lista = [];
    for (const p of F.pontos){
      if (p.y > 1 || !AFAZERES[p.tipo] || ocupados.has(p.id)) continue;
      if (n.chefao && !(p.edificio && p.edificio.tipo === 'comando')) continue;
      let peso = (ferido ? MACHUCADO[p.tipo] ?? .15 : GOSTO[p.tipo]) || 0;
      if (p.tipo === 'comandar') peso = n.chefao ? 9 : 0;
      if (n.chefao && p.tipo === 'planejar') peso *= 4;
      if (noite && p.tipo === 'dormir') peso *= 3.5;
      if (n.sentinela && p.tipo === 'vigiar' && !ferido) peso *= p.sala === 'praça' ? 9 : 2;
      /* o que já tem gente fazendo no mesmo cômodo fica menos atraente; cozinheiro é um por cozinha */
      if (p.tipo === 'cozinhar' && [...ocupados.values()].some(o => o.afazer?.p.tipo === 'cozinhar' && o.afazer.p.edificio === p.edificio)) peso = 0;
      if (p.tipo === 'conversar' && [...ocupados.values()].some(o => o.afazer?.p.tipo === 'conversar' && o.forte === n.forte)) peso *= 3;
      if (!peso) continue;
      peso /= 1 + dist(n, p) / 14;
      lista.push([p, peso]);
    }
    if (!lista.length) return;
    /* primeiro sorteia o que fazer, depois o lugar: senão quem tem mais pontos sempre ganha */
    const porTipo = new Map();
    for (const [p, peso] of lista){ const t = porTipo.get(p.tipo) || {peso:0, itens:[]}; t.peso = Math.max(t.peso, peso); t.itens.push([p, peso]); porTipo.set(p.tipo, t); }
    const sortear = pares => { let a = Math.random() * pares.reduce((s, x) => s + x[1], 0); for (const [v, w] of pares) if ((a -= w) <= 0) return v; return pares[pares.length - 1][0]; };
    const tipo = sortear([...porTipo].map(([t, v]) => [t, v.peso])), p = sortear(porTipo.get(tipo).itens);
    ocupados.set(p.id, n);
    n.afazer = {p, fase:'indo', t:0};
  }

  function comecar(n){
    const a = n.afazer, p = a.p, A = AFAZERES[p.tipo];
    a.fase = 'fazendo'; a.t = entre(...A.dura); a.entra = 0; a.de = {x:n.x, z:n.z, rumo:n.rumo};
    const deita = !!p.deita, senta = !!p.sentado;
    n.fazendo = {tipo:p.tipo, deitado:deita, sentado:senta, fixo:deita || senta, deita:p.deita || null, arma:A.arma};
    n.dormindo = p.tipo === 'dormir';
    n.vel = 0; n.rot = null;
    if (FALAS[p.tipo] && Math.random() < .5) n.balao = {texto:FALAS[p.tipo][Math.random() * FALAS[p.tipo].length | 0], t:3};
  }

  function passoDe(n, F, dt){
    if (!NPCs.vivo(n) || n.estado !== 'rotina' || (n.suspeita || 0) > 0 && !n.fazendo?.deitado){
      if (n.afazer) terminar(n, true);
      return;
    }
    const a = n.afazer;
    if (!a){ if ((n.folgaAte || 0) <= S().tempo) escolher(n, F); return; }
    if (a.fase === 'indo'){
      const d = destinoDe(a.p);
      n.posto = {x:d.x, z:d.z, rumo:a.p.rumo}; n.quer = {x:d.x, z:d.z}; n.espera = 5;
      a.t += dt;
      if (dist(n, d) < .42) comecar(n);
      else if (a.t > 60) terminar(n, true);
      return;
    }
    /* fazendo: vai se ajeitando no lugar e aproveita */
    const p = a.p, alvo = p.deita || (p.sentado ? p : destinoDe(p));
    a.entra = Math.min(1, a.entra + dt / .55);
    const k = a.entra * a.entra * (3 - 2 * a.entra);
    n.x = a.de.x + (alvo.x - a.de.x) * k; n.z = a.de.z + (alvo.z - a.de.z) * k;
    n.rumo = a.p.deita ? a.p.deita.rumo : Math.atan2(Math.sin(a.de.rumo) * (1 - k) + Math.sin(p.rumo) * k, Math.cos(a.de.rumo) * (1 - k) + Math.cos(p.rumo) * k);
    n.quer = {x:n.x, z:n.z}; n.vel = 0;
    const cura = AFAZERES[p.tipo].cura, max = n.t.vida || NPCs.N.vida;
    if (cura && n.vida < max){ n.vida = Math.min(max, n.vida + cura * dt); n.sombra.vida = n.vida; }
    if (n.dormindo && (n.ronco = (n.ronco || 0) - dt) <= 0){ n.ronco = entre(5, 9); n.balao = {texto:'z z z', t:1.8}; }
    a.t -= dt;
    /* o machucado fica até se recuperar */
    if (a.t <= 0 && !(cura > 3 && n.vida < max * .9)) terminar(n, true);
  }

  /* quem é morador: os defensores de um forte e os vigias da sua comunidade (a ronda de fora, não) */
  const moradores = () => S().lista.filter(n => n.forte && !n.ronda);
  function passo(dt){
    for (const [id, n] of ocupados) if (!S().lista.includes(n) || !n.afazer || !NPCs.vivo(n)) ocupados.delete(id);
    const contagem = new Map();
    for (const n of moradores()){
      const F = FortesPlanta.fortes.find(x => x.id === n.forte); if (!F) continue;
      const ordem = contagem.get(F.id) || 0; contagem.set(F.id, ordem + 1);
      if (!n.casaDe){ n.casaDe = {...n.posto}; n.sentinela = ordem === 0 && !n.chefao; n.folgaAte = S().tempo + entre(.3, 5); }
      passoDe(n, F, dt);
    }
    if (descansando) passoDoDescanso(dt);
  }

  /* ---------------------------------------------------------------- você também descansa nas camas dos seus */
  let descansando = null;
  const camaPerto = corpo => {
    if (typeof Fortes !== 'object' || !Fortes) return null;
    const E = Fortes.estado();
    for (const F of FortesPlanta.fortes){
      if (!E.tomados[F.id] || Math.abs(corpo.x - F.x) > F.meio + 1 || Math.abs(corpo.z - F.z) > F.meio + 1) continue;
      const p = F.pontos.find(p => (p.tipo === 'dormir' || p.tipo === 'curar') && Math.abs(p.y - (corpo.y || 0)) < 1 && dist(corpo, p) < .95 && !ocupados.has(p.id));
      if (p) return p;
    }
    return null;
  };
  function oferta(corpo){
    if (descansando) return {tipo:'extra', pode:true, texto:'E: levantar da cama', faz:() => { descansando = null; }};
    const p = camaPerto(corpo); if (!p) return null;
    return {tipo:'extra', pode:true, texto:p.tipo === 'curar' ? 'E: deitar na maca (recupera vida)' : 'E: descansar na cama (recupera vida)', faz:() => { descansando = {p, x:corpo.x, z:corpo.z}; f().api.aviso('Descansando… ande ou aperte E para levantar', 2.4); }};
  }
  function passoDoDescanso(dt){
    const jog = f().api.jog, m = f().mundo();
    if (Math.hypot(jog.x - descansando.x, jog.z - descansando.z) > .45 || m.jog.morto || m.jog.agarrado || S().lista.some(n => NPCs.vivo(n) && NPCs.emAlerta(n) && dist(n, jog) < 14)){ descansando = null; f().api.aviso('Você levantou', 1.2); return; }
    const antes = m.jog.vida;
    m.jog.vida = Math.min(100, m.jog.vida + (descansando.p.tipo === 'curar' ? 9 : 5) * dt);
    if (antes < 100 && m.jog.vida >= 100) f().api.aviso('Vida recuperada', 2);
  }

  Cena.ofertasExtras.push(oferta);
  NPCCena.gancho.extras.push({passo, zerar(){ ocupados.clear(); descansando = null; }});
  return {AFAZERES, terminar, texto:n => n.fazendo ? AFAZERES[n.fazendo.tipo]?.texto : null, ocupados:() => ocupados};
})();
