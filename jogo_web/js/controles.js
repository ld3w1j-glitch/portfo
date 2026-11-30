/* CONTROLES: escolher a tecla de cada ação. É carregado ANTES de todos os outros, porque ouve o teclado primeiro.
   Cada parte do jogo continua esperando a tecla de sempre (a "interna"). Quando você troca a tecla de uma ação,
   aqui a tecla nova é traduzida para a interna. Só o teclado de verdade é traduzido: os botões do celular não mudam.
   Em conversa, escolha de opções e telas abertas, nada é traduzido (os números continuam escolhendo respostas). */
const Controles = (() => {
  /* ordem = como aparece na tela. interna = a tecla que o jogo espera. padrao = a tecla de fábrica */
  const ACOES = [
    {id:'frente', nome:'Andar para a frente', interna:'w'}, {id:'tras', nome:'Andar para trás', interna:'s'},
    {id:'esquerda', nome:'Andar para a esquerda', interna:'a'}, {id:'direita', nome:'Andar para a direita', interna:'d'},
    {id:'correr', nome:'Correr', interna:'shift'}, {id:'pular', nome:'Pular e agarrar', interna:' '}, {id:'agachar', nome:'Abaixar e andar esgueirado', interna:'c'},
    {id:'inclinarE', nome:'Inclinar para a esquerda (segure)', interna:'1'}, {id:'inclinarD', nome:'Inclinar para a direita (segure)', interna:'3'},
    {id:'cobertura', nome:'Pegar ou soltar cobertura', interna:'2'}, {id:'esquivar', nome:'Esquivar', interna:'q'},
    {id:'usar', nome:'Usar, pegar, falar e abrir', interna:'e'}, {id:'golpe', nome:'Golpe rápido', interna:'f'}, {id:'recarregar', nome:'Recarregar', interna:'r'},
    {id:'mochila', nome:'Mochila ou bolsos', interna:'i'}, {id:'habilidades', nome:'Habilidades, fabricar e comunidade', interna:'k'},
    {id:'corda', nome:'Corda', interna:'g'}, {id:'tratar', nome:'Tratar ferimento', interna:'t'},
    {id:'armadilha', nome:'Usar armadilha', interna:'x'}, {id:'trocarArmadilha', nome:'Trocar de armadilha', interna:'z'},
    {id:'camera', nome:'Trocar a câmera', interna:'v'}, {id:'ombro', nome:'Trocar o ombro da câmera', interna:'b'},
    {id:'territorio', nome:'Mapa da guerra por território', interna:'j'},
    {id:'embaralhador', nome:'Ligar o embaralhador de sinal (torretas)', interna:'y'},
  ];
  const PADRAO = Object.fromEntries(ACOES.map(a => [a.id, a.interna]));
  /* Q e E inclinam, como nos jogos táticos; o que usava Q e E muda de lugar */
  const PRONTOS = {
    padrao:{nome:'De fábrica (1 e 3 inclinam)', teclas:{...PADRAO}},
    tatico:{nome:'Tático (Q e E inclinam)', teclas:{...PADRAO, inclinarE:'q', inclinarD:'e', usar:'f', golpe:'v', camera:'p', esquivar:'4'}},
  };
  let teclas = {...PADRAO};
  try {
    const g = JSON.parse(localStorage.getItem('wo-controles'));
    if (g) for (const a of ACOES) if (typeof g[a.id] === 'string' && g[a.id].length && g[a.id].length < 12) teclas[a.id] = g[a.id];
  } catch (e){}
  const salvar = () => { try { localStorage.setItem('wo-controles', JSON.stringify(teclas)); } catch (e){} };
  const rotulo = k => k === ' ' ? 'Espaço' : k === 'shift' ? 'Shift' : k.length === 1 ? k.toUpperCase() : k.charAt(0).toUpperCase() + k.slice(1);
  const tecla = id => rotulo(teclas[id] || PADRAO[id]);
  /* troca "E: ..." nos letreiros pela tecla escolhida para usar */
  const texto = t => typeof t === 'string' ? t.replace(/(^|\s)E: /g, '$1' + tecla('usar') + ': ') : t;

  /* de qual tecla apertada sai qual tecla interna. null = tecla que ficou sem função */
  function traduzir(k){
    const dona = ACOES.find(a => teclas[a.id] === k);
    if (dona) return dona.interna;
    return ACOES.some(a => a.interna === k) ? null : k;
  }
  /* há uma conversa, uma escolha ou uma tela aberta? */
  function emTela(){
    if (document.body.classList.contains('conversando') || document.body.classList.contains('mochilaAberta') || document.body.classList.contains('progressoAberto')) return true;
    return ['escolhaTora', 'cobrancaBrasao', 'menuDoPosto', 'menuDaOficina'].some(id => { const x = document.getElementById(id); return x && !x.hidden; });
  }
  let escutando = null;
  const soltar = new Map();                         /* tecla apertada -> interna que foi mandada, para soltar a mesma */
  function ouvir(tipo, e){
    if (!e.isTrusted) return;                        /* o que o próprio jogo manda já vem pronto */
    const k = (e.key || '').toLowerCase();
    if (escutando){
      e.stopImmediatePropagation(); e.preventDefault();
      if (tipo !== 'keydown' || e.repeat) return;
      if (k !== 'escape') definir(escutando, k);
      escutando = null; desenhar(); return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target?.matches?.('input[type=text], input[type=number], textarea')) return;
    let interna;
    if (tipo === 'keyup' && soltar.has(k)){ interna = soltar.get(k); soltar.delete(k); }
    else { interna = emTela() ? k : traduzir(k); if (tipo === 'keydown' && interna !== k) soltar.set(k, interna); }
    if (interna === k) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (interna !== null) (e.target || window).dispatchEvent(new KeyboardEvent(tipo, {key:interna, bubbles:true, repeat:e.repeat, shiftKey:e.shiftKey}));
  }
  for (const tipo of ['keydown', 'keyup']) addEventListener(tipo, e => ouvir(tipo, e), true);
  addEventListener('blur', () => soltar.clear());

  /* duas ações nunca ficam com a mesma tecla: quem tinha a tecla fica com a antiga desta */
  function definir(id, k){
    if (!k || k === 'escape' || k === 'm') return;                        /* Esc e M são do menu */
    const outra = ACOES.find(a => a.id !== id && teclas[a.id] === k);
    if (outra) teclas[outra.id] = teclas[id];
    teclas[id] = k; salvar();
  }
  function usarPronto(nome){ if (!PRONTOS[nome]) return; teclas = {...PRONTOS[nome].teclas}; salvar(); desenhar(); }

  /* ---------------------------------------------------------------- a tela */
  let janela = null, aberta = false;
  const el = (tag, t) => { const x = document.createElement(tag); if (t) x.textContent = t; return x; };
  const botao = (t, faz) => { const b = el('button', t); b.type = 'button'; b.addEventListener('click', () => { b.blur(); faz(); }); return b; };
  function desenhar(){
    if (!janela) return;
    const lista = janela.querySelector('.lista');
    lista.replaceChildren(...ACOES.map(a => {
      const d = el('div'), b = botao(escutando === a.id ? 'aperte a tecla…' : tecla(a.id), () => { escutando = a.id; desenhar(); });
      if (escutando === a.id) b.classList.add('esperando');
      d.append(el('span', a.nome), b); return d;
    }));
  }
  function abrir(sim){ aberta = sim; escutando = null; if (!janela) return; janela.hidden = !sim; if (sim){ if (typeof Estande === 'object'){ Estande.parar(); Estande.soltarMouse?.(); } desenhar(); } }
  function montar(){
    const tela = document.querySelector('.tela'); if (!tela) return;
    janela = el('div'); janela.id = 'controles'; janela.hidden = true;
    const topo = el('h3'); topo.append(el('span', 'Teclas do jogo'), botao('✕', () => abrir(false)));
    const prontos = el('p');
    for (const [id, p] of Object.entries(PRONTOS)) prontos.append(botao(p.nome, () => usarPronto(id)), ' ');
    const nota = el('small', 'Clique na tecla e aperte a nova (Esc cancela). Se ela já era de outra ação, as duas trocam. Os botões do mouse não mudam.');
    const lista = el('div'); lista.className = 'lista';
    janela.append(topo, prontos, nota, lista);
    const abre = botao('⌨ Teclas', () => abrir(!aberta)); abre.id = 'abrirControles';
    for (const x of [janela, abre]){ for (const t of ['pointerdown', 'mousedown', 'click', 'wheel']) x.addEventListener(t, ev => ev.stopPropagation()); tela.append(x); }
    const estilo = el('style');
    estilo.textContent = `#abrirControles{position:absolute;right:12px;bottom:160px;z-index:4;background:rgba(23,23,26,.8);color:#fff;border:1px solid rgba(255,255,255,.3);padding:6px 10px;font:800 12px Inter,system-ui,sans-serif;cursor:pointer}
      body.celular #abrirControles{display:none}
      #controles{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,calc(100% - 16px));max-height:calc(100% - 16px);overflow:auto;z-index:11;background:rgba(17,17,20,.97);color:#f5f5ef;border-top:4px solid var(--laranja);padding:10px 12px;font:13px Inter,system-ui,sans-serif}
      #controles h3{display:flex;gap:8px;margin:0 0 6px;font-size:15px}#controles h3 span{margin-right:auto}#controles p{margin:0 0 6px}#controles small{color:#b9b9be;display:block;margin-bottom:6px}
      #controles .lista div{display:flex;gap:8px;align-items:center;border-top:1px solid rgba(255,255,255,.12);padding:4px 0}#controles .lista span{margin-right:auto}
      #controles button{background:#2a2a30;color:#fff;border:1px solid rgba(255,255,255,.25);padding:5px 10px;font:700 12px Inter,system-ui,sans-serif;cursor:pointer;min-width:34px}#controles button:hover,#controles button.esperando{background:var(--laranja);color:#17171a}
      body.conversando #abrirControles,body.mochilaAberta #abrirControles,body.progressoAberto #abrirControles{display:none}#controles[hidden]{display:none}`;
    document.head.append(estilo);
    if (typeof NPCCena === 'object' && NPCCena?.gancho.telas) NPCCena.gancho.telas.push(() => aberta);
  }
  /* a tela é montada depois que a página inteira carregou */
  addEventListener('load', () => { try { montar(); } catch (e){ console.error(e); } });

  return {ACOES, PRONTOS, tecla, texto, definir, usarPronto, abrir, teclas:() => ({...teclas})};
})();
