/* OS BAÚS E COFRES DAS COMUNIDADES. O que sai depende do cômodo onde ele está. Nos cofres da casa de armas (e no do
   chefe) pode vir um ACESSÓRIO DE ARMA, bem raro; um mini drone, mais raro ainda. Munição quase nunca.
   Cada baú se abre uma vez (no criativo, volta a encher, para você ver as chances). Num forte que não é seu,
   se alguém vir você mexendo, vira briga. Só números de jogo. Carregado depois de rotinas.js. */
/* os acessórios que saem dos cofres e quanto cada um aparece, entre os acessórios (maior = mais comum) */
const ACESSORIOS_ACHAVEIS = [['mira', 'ponto', 20], ['mira', 'holografica', 12], ['mira', 'luneta', 6], ['mira', 'arame', 14], ['ponta', 'silenciador', 4], ['ponta', 'quebra_chama', 8], ['ponta', 'baioneta', 7], ['ponta', 'faca_amarrada', 8],
    ['baixo', 'lanterna', 14], ['baixo', 'laser', 7], ['baixo', 'punho_frontal', 9], ['baixo', 'bipe', 6], ['baixo', 'lanterna_fita', 10], ['carregador', 'estendido', 9], ['carregador', 'tambor', 3], ['carregador', 'duplo', 11],
    ['mira', 'ponto_tubo', 9], ['mira', 'ponto_aberto', 10], ['mira', 'holo_larga', 6], ['mira', 'luneta_curta', 5], ['mira', 'luneta_longa', 2], ['mira', 'argola', 9],
    ['ponta', 'freio_boca', 6], ['ponta', 'compensador', 7], ['ponta', 'chama_garfo', 5], ['ponta', 'baioneta_agulha', 4], ['ponta', 'prego_amarrado', 8],
    ['baixo', 'punho_curto', 8], ['baixo', 'punho_angulado', 7], ['baixo', 'lanterna_mini', 11], ['baixo', 'laser_verde', 4], ['baixo', 'modulo_luz_laser', 3],
    ['carregador', 'transparente', 8], ['carregador', 'com_puxador', 9], ['carregador', 'tambor_duplo', 2], ['carregador', 'amarrado_arame', 9]];

const Baus = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena || typeof FortesPlanta !== 'object' || !FortesPlanta.ativa || typeof Inventario !== 'object' || !Inventario) return null;
  const f = () => NPCCena.ferramentas();
  const S = () => NPCCena.estado();
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const criativo = () => typeof Modo === 'object' && Modo.criativo;
  const N = {alcance:1.15, visto:13, reenche:20,
    /* chance por cofre */
    armas:{acessorio:.14, drone:.05, municao:.07}, chefe:{acessorio:.12, drone:.04, municao:.15, kit:.25}};

  const NOMES = {armas:'cofre de armas', chefe:'cofre do chefe', comida:'baú de comida', remedio:'baú de remédios', ferramentas:'baú de ferramentas', roupa:'baú de roupas'};
  const RARIDADE = ACESSORIOS_ACHAVEIS;
  const um = lista => lista[Math.random() * lista.length | 0];
  const entre = (a, b) => a + (Math.random() * (b - a + 1) | 0);
  function acessorioSorteado(){
    const validos = RARIDADE.filter(([s, m]) => MODS_ARMA?.[s]?.[m]);
    let a = Math.random() * validos.reduce((t, x) => t + x[2], 0);
    for (const [slot, mod, peso] of validos) if ((a -= peso) <= 0) return {tipo:'acessorio', slot, mod, n:1};
    return {tipo:'acessorio', slot:'mira', mod:'ponto', n:1};
  }
  const item = (tipo, n = 1) => { const pct = Itens.pctAchado(tipo); return {tipo, n, ...(pct !== undefined ? {pct} : {})}; };
  function sortear(tipo){
    const s = [];
    if (tipo === 'armas' || tipo === 'chefe'){
      const c = N[tipo];
      for (let i = entre(1, 2); i > 0; i--) s.push(item(um(['fita', 'sucata', 'pregos', 'pano', 'pilha']), entre(1, 2)));
      if (Math.random() < c.acessorio) s.push(acessorioSorteado());
      if (Math.random() < c.drone) s.push({tipo:um(['drone_whoop', 'drone_corrida', 'drone_sucata']), n:1});
      if (Math.random() < c.municao) s.push({tipo:'municao', n:entre(1, 3)});
      if (c.kit && Math.random() < c.kit) s.push({tipo:'kit', n:1});
    } else if (tipo === 'comida'){ for (let i = entre(2, 3); i > 0; i--) s.push(item(um(['lata', 'sardinha', 'milho', 'biscoito', 'rapadura', 'agua', 'suco', 'pao', 'queijo']))); }
    else if (tipo === 'remedio'){ s.push({tipo:'bandagem', n:entre(1, 2)}); if (Math.random() < .4) s.push({tipo:'remedio', n:1}); if (Math.random() < .08) s.push({tipo:'kit', n:1}); }
    else if (tipo === 'roupa'){ s.push({tipo:'pano', n:entre(1, 3)}); if (Math.random() < .5) s.push({tipo:um(['linha', 'couro', 'fita']), n:1}); }
    else for (let i = entre(2, 3); i > 0; i--) s.push({tipo:um(['sucata', 'eletronico', 'pilha', 'plastico', 'fita', 'pregos', 'borracha', 'corda', 'linha']), n:entre(1, 2)});
    return s;
  }

  /* ---------------------------------------------------------------- o que já foi aberto fica guardado */
  const CHAVE = typeof Modo === 'object' ? Modo.chave('wo-baus') : 'wo-baus';
  let abertos = new Set(), quando = new Map(), relogio = 0;
  try { const g = JSON.parse(localStorage.getItem(CHAVE)); if (Array.isArray(g)) abertos = new Set(g.filter(x => typeof x === 'string').slice(0, 300)); } catch (e){}
  const salvar = () => { if (!criativo()) try { localStorage.setItem(CHAVE, JSON.stringify([...abertos])); } catch (e){} };
  const vazio = b => criativo() ? relogio - (quando.get(b.id) ?? -1e9) < N.reenche : abertos.has(b.id);

  const meuForte = F => typeof Fortes === 'object' && !!Fortes && !!Fortes.estado().tomados[F.id];
  function pertoDe(corpo){
    for (const F of FortesPlanta.fortes){
      if (Math.abs(corpo.x - F.x) > F.meio + 1 || Math.abs(corpo.z - F.z) > F.meio + 1) continue;
      let melhor = null, menor = N.alcance;
      for (const b of F.baus){ const d = dist(corpo, b); if (d < menor && Math.abs(b.y - (corpo.y || 0)) < 1){ menor = d; melhor = b; } }
      if (melhor) return {F, b:melhor};
    }
    return null;
  }
  function abrir(F, b){
    abertos.add(b.id); quando.set(b.id, relogio); salvar();
    const saiu = sortear(b.tipo);
    for (const i of saiu) Inventario.receber(i);
    const nomes = saiu.map(i => Itens.nome(Itens.novo(i.tipo, i)) + (i.n > 1 ? ' ×' + i.n : ''));
    const raro = saiu.find(i => i.tipo === 'acessorio' || /^drone/.test(i.tipo));
    f().api.aviso((raro ? '✨ RARO! ' : '') + 'No ' + NOMES[b.tipo] + ': ' + (nomes.join(', ') || 'nada'), raro ? 4.5 : 3.2);
    f().api.tocar('material', [b.x, (b.y || 0) + .4, b.z], 'taco_pregos');
    if (meuForte(F)) return saiu;
    /* alguém viu? */
    const jog = f().api.jog;
    const viu = S().lista.find(n => NPCs.vivo(n) && n.forte === F.id && !n.dormindo && n.relacao !== 'amiga' && dist(n, jog) < N.visto && NPCCena.ateOnde(n, 1.5, jog, (jog.y || 0) + 1.2) >= 1);
    if (viu){ NPCs.virarHostil(S(), viu.fac, 'roubo'); viu.balao = {texto:'Ei! Isso é nosso!', t:2.4}; viu.relacao = null; }
    return saiu;
  }
  function oferta(corpo){
    const a = pertoDe(corpo); if (!a) return null;
    if (vazio(a.b)) return {tipo:'extra', pode:false, texto:NOMES[a.b.tipo] + ': vazio', faz:() => f().api.aviso('Está vazio', 1.4)};
    return {tipo:'extra', pode:true, texto:'E: vasculhar o ' + NOMES[a.b.tipo], faz:() => abrir(a.F, a.b)};
  }
  const temAcao = () => !!pertoDe(f().api.jog);

  Cena.ofertasExtras.push(oferta);
  NPCCena.gancho.extras.push({passo(dt){ relogio += dt; }, zerar(){ quando.clear(); }});
  return {N, sortear, acessorioSorteado, abrir, temAcao, abertos:() => abertos};
})();
