/* O HUD DO CELULAR: um lugar só para cada coisa, sem quadros uns por cima dos outros.
   Em cima à esquerda, a vida; à direita, os atalhos e a arma; no meio, uma só faixa com o que importa agora; embaixo,
   o aviso do que dá para fazer. Os quadros do computador somem no celular, mas continuam funcionando por baixo:
   aqui só se lê o que eles mostram e se aperta os botões deles. Carregado depois de celular.js. */
const HudCelular = (() => {
  if (typeof Celular !== 'object' || !Celular || typeof Arena !== 'object') return null;
  const $ = id => document.getElementById(id);
  const el = (tag, classe, texto) => { const x = document.createElement(tag); if (classe) x.className = classe; if (texto !== undefined) x.textContent = texto; return x; };

  /* desenhos de 24 x 24, em traço: não dependem da fonte de emoji do aparelho */
  const TRACOS = {
    vida:'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.6A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z', folego:'M13 3 5 14h6l-1 7 8-11h-6z',
    fome:'M15 4a5 5 0 0 0-5 7l-3 4a2 2 0 1 0 2 3 2 2 0 1 0 3-1l3-4a5 5 0 0 0 0-9z', sede:'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z', sono:'M18 15A8 8 0 0 1 9 4a8 8 0 1 0 9 11z',
    mochila:'M6 9a6 6 0 0 1 12 0v11H6zM9 5V4h6v1M9 14h6M9 14v6M15 14v6', estrela:'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.200 9.500l6.100-.900z',
    mapa:'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14', som:'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11', bandeira:'M5 21V4M5 5h13l-3 4 3 4H5',
    zumbi:'M7 4h10v9l-2 2v3H9v-3l-2-2zM9.500 9h1.500M13 9h1.500M10 18v2M14 18v2M12 18v2', arma:'M3 8h15l3 2v3h-8l-2 6H7l2-6H3z', alvo:'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 2v5M12 17v5M2 12h5M17 12h5',
  };
  const icone = (nome, classe = '') => '<svg class="hi ' + classe + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + TRACOS[nome] + '"/></svg>';

  const VITAIS = [['vida', 'Vida', 'barraVida'], ['folego', 'Fôlego', 'barraFolego'], ['fome', 'Fome', 'barra_fome'], ['sede', 'Sede', 'barra_sede'], ['sono', 'Sono', 'barra_sono']];
  let raiz = null, partes = {}, relogio = 0, ativo = false;

  function montar(){
    raiz = el('div'); raiz.id = 'hudCel';
    /* ---- a vida ---- */
    const vitais = el('div', 'hc-vitais hc-painel');
    for (const [id, nome] of VITAIS){
      const linha = el('div', 'hc-v hc-' + id); linha.title = nome;
      linha.innerHTML = icone(id) + '<i><span></span></i>' + (id === 'vida' ? '<b></b>' : '');
      vitais.append(linha); partes[id] = linha;
    }
    const chips = el('div', 'hc-chips'); partes.zumbis = el('span', 'hc-chip hc-zumbis'); partes.modo = el('span', 'hc-chip'); chips.append(partes.zumbis, partes.modo);
    const esquerda = el('div', 'hc-esq'); esquerda.append(vitais, chips);
    /* ---- os atalhos e a arma ---- */
    const direita = el('div', 'hc-dir'), atalhos = el('div', 'hc-atalhos');
    const atalho = (id, nome, faz) => { const b = el('button', 'hc-bt hc-painel'); b.type = 'button'; b.setAttribute('aria-label', nome); b.innerHTML = icone(id) + '<em></em>'; toque(b, faz); atalhos.append(b); partes['bt_' + id] = b; };
    atalho('som', 'Ligar o som', () => $('ativarSom')?.click());
    atalho('mochila', 'Inventário', () => $('abrirMochila')?.click());
    atalho('estrela', 'Habilidades e fabricar', () => $('abrirProgresso')?.click());
    atalho('mapa', 'Mapa do território', () => { if (typeof Guerra === 'object' && Guerra){ Arena.liberarJogo(); Guerra.abrir(true); } });
    partes.arma = el('div', 'hc-arma hc-painel'); partes.arma.innerHTML = '<div><small></small><b></b></div><i><span></span></i>';
    direita.append(atalhos, partes.arma);
    /* ---- o que importa agora ---- */
    partes.objetivo = el('button', 'hc-objetivo hc-painel'); partes.objetivo.type = 'button'; partes.objetivo.innerHTML = '<span class="hc-ic"></span><div><b></b><small></small></div><em></em>';
    toque(partes.objetivo, () => alvoDoObjetivo?.());
    /* ---- o que dá para fazer ---- */
    partes.acao = el('button', 'hc-acao'); partes.acao.type = 'button'; partes.acao.innerHTML = '<kbd>USAR</kbd><span></span>';
    toque(partes.acao, () => { dispatchEvent(new KeyboardEvent('keydown', {key:'e', bubbles:true})); dispatchEvent(new KeyboardEvent('keyup', {key:'e', bubbles:true})); });
    raiz.append(esquerda, direita, partes.objetivo, partes.acao);
    for (const t of ['mousedown', 'click', 'wheel']) raiz.addEventListener(t, e => e.stopPropagation());
    document.querySelector('.tela').append(raiz);
  }
  /* o toque vale na hora, sem passar para o jogo que está por baixo */
  function toque(b, faz){
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('hc-apertado'); });
    const solta = () => b.classList.remove('hc-apertado');
    b.addEventListener('pointercancel', solta); b.addEventListener('pointerleave', solta);
    b.addEventListener('pointerup', e => { e.preventDefault(); e.stopPropagation(); solta(); faz(); });
  }
  const por = (no, texto) => { if (no && no.textContent !== texto) no.textContent = texto; };
  const largura = id => { const x = $(id); return x ? Math.max(0, Math.min(100, parseFloat(x.style.width) || 0)) : null; };

  /* ---------------------------------------------------------------- a faixa do que importa: uma coisa por vez */
  let alvoDoObjetivo = null;
  const seta = alvo => {
    const j = Estande.jog, a = Math.atan2(alvo.x - j.x, alvo.z - j.z) - j.rumo, lado = Math.atan2(Math.sin(a), Math.cos(a));
    return Math.abs(lado) < .4 ? '▲' : Math.abs(lado) > 2.6 ? '▼' : lado > 0 ? '◀' : '▶';
  };
  const metros = a => Math.round(Math.hypot(a.x - Estande.jog.x, a.z - Estande.jog.z));
  function objetivo(){
    const listaDeAvisos = [];
    if (typeof Fortes === 'object' && Fortes && typeof FortesPlanta === 'object' && FortesPlanta.ativa){
      const perto = FortesPlanta.fortes.find(F => Math.hypot(F.x - Estande.jog.x, F.z - Estande.jog.z) < F.meio + 14), E = Fortes.estado();
      if (perto){
        const quadro = $('quadroDosFortes'), botaoDele = quadro && !quadro.hidden ? quadro.querySelector('button') : null;
        const vivos = typeof NPCCena === 'object' && NPCCena ? NPCCena.estado().lista.filter(n => n.forte === perto.id && NPCs.vivo(n)).length : 0;
        listaDeAvisos.push({icone:'bandeira', cor:'#F2C230', titulo:perto.nome, texto:E.tomados[perto.id] ? 'é seu' : vivos ? vivos + (vivos > 1 ? ' defensores de pé' : ' defensor de pé') : 'sem defensores: hasteie no mastro', direita:botaoDele ? botaoDele.textContent : seta(perto) + ' ' + metros(perto) + ' m', faz:botaoDele ? () => botaoDele.click() : null});
      }
    }
    if (typeof Guerra === 'object' && Guerra?.ativa){
      const d = [...Guerra.disputas()].map(d => ({d, z:Guerra.zonas.find(z => z.id === d.zona)})).filter(x => x.z).sort((a, b) => metros(a.z) - metros(b.z))[0];
      const meus = Guerra.zonas.filter(z => Guerra.estado().donos[z.id] === 'eu').length;
      const nome = f => f === 'eu' ? 'Você' : NPCs.nomeDaFaccao(f);
      if (d) listaDeAvisos.push({icone:'mapa', cor:'#FF6A4C', titulo:'Confronto: ' + d.z.nome, texto:nome(d.d.atacante) + ' x ' + nome(Guerra.estado().donos[d.z.id]), direita:seta(d.z) + ' ' + metros(d.z) + ' m', faz:() => { Arena.liberarJogo(); Guerra.abrir(true); }, longe:metros(d.z)});
      else listaDeAvisos.push({icone:'mapa', cor:'#7EA2FF', titulo:'Território', texto:'seus pontos: ' + meus + ' de ' + Guerra.zonas.length, direita:'', faz:() => { Arena.liberarJogo(); Guerra.abrir(true); }});
    }
    /* o forte em que você está vale mais que uma briga distante */
    return listaDeAvisos.sort((a, b) => (a.longe !== undefined && a.longe < 30 ? 0 : a.icone === 'bandeira' ? 1 : 2) - (b.longe !== undefined && b.longe < 30 ? 0 : b.icone === 'bandeira' ? 1 : 2))[0] || null;
  }

  function atualizar(){
    if (!ativo || !raiz) return;
    for (const [id, , barra] of VITAIS){
      const v = largura(barra), linha = partes[id];
      linha.hidden = v === null || !$(barra);
      if (v === null) continue;
      linha.querySelector('span').style.width = v + '%';
      linha.classList.toggle('hc-baixo', v < (id === 'vida' ? 35 : 22));
    }
    const m = Arena.ativa ? Arena.mundo() : null;
    por(partes.vida.querySelector('b'), m ? String(Math.max(0, Math.round(m.jog.vida))) : '');
    const zumbis = m ? m.zumbis.filter(z => Combate.vivo(z) && Math.hypot(z.x - Estande.jog.x, z.z - Estande.jog.z) < 30).length : 0;
    partes.zumbis.hidden = !zumbis; if (zumbis) partes.zumbis.innerHTML = icone('zumbi') + zumbis + ' por perto';
    const selo = $('seloDoModo'); partes.modo.hidden = !selo; if (selo) por(partes.modo, selo.textContent.replace(/^\S+\s/, ''));
    /* a arma: o nome, as balas e o quanto ela aguenta */
    const nome = $('nomeArma')?.textContent || '', municao = $('municao')?.textContent || '';
    por(partes.arma.querySelector('small'), /\d/.test(municao) ? nome : 'na mão'); por(partes.arma.querySelector('b'), /\d/.test(municao) ? municao : nome || 'mãos livres');
    const uso = largura('barraArma'); partes.arma.querySelector('i').hidden = uso === null || /\d/.test(municao) || /livres/i.test(nome); partes.arma.querySelector('i span').style.width = (uso ?? 100) + '%';
    /* os atalhos */
    const som = $('ativarSom'); partes.bt_som.hidden = !som || som.hidden || getComputedStyle(som).visibility === 'hidden';
    const pontos = typeof Progressao === 'object' && Progressao ? Progressao.estado().pontos : 0; por(partes.bt_estrela.querySelector('em'), pontos ? String(pontos) : '');
    partes.bt_mapa.hidden = !(typeof Guerra === 'object' && Guerra?.ativa);
    partes.bt_mochila.hidden = !$('abrirMochila'); partes.bt_estrela.hidden = !$('abrirProgresso');
    /* o que importa agora */
    const o = objetivo(); partes.objetivo.hidden = !o;
    if (o){
      alvoDoObjetivo = o.faz || null;
      const ic = partes.objetivo.querySelector('.hc-ic'); if (ic.dataset.i !== o.icone){ ic.dataset.i = o.icone; ic.innerHTML = icone(o.icone); }
      partes.objetivo.style.setProperty('--hc-cor', o.cor);
      por(partes.objetivo.querySelector('b'), o.titulo); por(partes.objetivo.querySelector('small'), o.texto); por(partes.objetivo.querySelector('em'), o.direita);
    }
    /* o que dá para fazer aqui (o texto vem do mesmo lugar que o "E:" do computador) */
    const frente = typeof Cena === 'object' && Cena.ativa ? Cena.leitura().frente || '' : '', pode = /^E: /.test(frente);
    partes.acao.hidden = !pode; if (pode){ const t = frente.slice(3); por(partes.acao.querySelector('span'), t.charAt(0).toUpperCase() + t.slice(1)); }
  }

  function ligar(sim){
    if (sim === ativo) return;
    ativo = sim;
    if (sim){ if (!raiz) montar(); raiz.hidden = false; relogio = setInterval(atualizar, 160); atualizar(); }
    else { clearInterval(relogio); if (raiz) raiz.hidden = true; }
  }

  const estilo = document.createElement('style');
  estilo.textContent = `
  #hudCel{position:absolute;inset:0;z-index:4;pointer-events:none;font-family:Inter,system-ui,sans-serif;color:#F4F5F2;font-variant-numeric:tabular-nums;
    --hc-fundo:rgba(13,15,19,.66);--hc-linha:rgba(255,255,255,.13);
    padding:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left))}
  #hudCel[hidden],#hudCel [hidden]{display:none!important}
  .hc-painel{background:var(--hc-fundo);border:1px solid var(--hc-linha);border-radius:12px;box-shadow:0 6px 18px rgba(0,0,0,.25)}
  #hudCel button{pointer-events:auto;touch-action:none;color:inherit;font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
  #hudCel .hc-apertado{background:rgba(241,106,50,.85)}
  .hi{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
  .hc-esq{position:absolute;left:max(8px,env(safe-area-inset-left));top:max(8px,env(safe-area-inset-top));display:flex;flex-direction:column;gap:5px;width:172px}
  .hc-vitais{padding:8px 9px;display:grid;grid-template-columns:repeat(3,1fr);gap:6px 7px}
  .hc-v{display:flex;align-items:center;gap:4px;min-width:0}.hc-v .hi{width:13px;height:13px}
  .hc-v i{flex:1;height:5px;background:rgba(255,255,255,.14);border-radius:3px;overflow:hidden}.hc-v i span{display:block;height:100%;border-radius:3px;transition:width .2s}
  .hc-vida{grid-column:1/-1;gap:7px}.hc-vida .hi{width:18px;height:18px;color:#FF5A4E;fill:#FF5A4E;stroke:#FF5A4E}.hc-vida i{height:11px;border-radius:6px}.hc-vida i span{background:linear-gradient(180deg,#FF6D5E,#D63A2F)}
  .hc-vida b{min-width:26px;text-align:right;font-size:13px;font-weight:800}
  .hc-folego{grid-column:1/-1;gap:7px}.hc-folego .hi{width:18px;height:14px;color:#F2C230}.hc-folego i{height:6px}.hc-folego i span{background:#F2C230}
  .hc-fome .hi{color:#E09A4C}.hc-fome i span{background:#D98E3D}.hc-sede .hi{color:#52B7E8}.hc-sede i span{background:#3FA6DC}.hc-sono .hi{color:#A99BEC}.hc-sono i span{background:#9686DE}
  .hc-v.hc-baixo .hi{animation:hcPisca .9s infinite}.hc-v.hc-baixo i{box-shadow:0 0 0 1px #FF5A4E}
  @keyframes hcPisca{50%{opacity:.25}}
  .hc-chips{display:flex;gap:4px;flex-wrap:wrap}.hc-chip{background:var(--hc-fundo);border:1px solid var(--hc-linha);border-radius:20px;padding:2px 8px;font-size:10px;font-weight:700;color:#C9CCC4;display:inline-flex;align-items:center;gap:4px}
  .hc-zumbis{color:#FFB4A8;border-color:rgba(255,90,78,.5)}.hc-zumbis .hi{width:12px;height:12px}
  .hc-dir{position:absolute;right:calc(max(8px,env(safe-area-inset-right)) + 50px);top:max(8px,env(safe-area-inset-top));display:flex;flex-direction:column;align-items:flex-end;gap:6px}
  .hc-atalhos{display:flex;gap:6px}
  .hc-bt{position:relative;width:42px;height:42px;padding:10px}.hc-bt em{position:absolute;right:-4px;top:-4px;min-width:16px;height:16px;padding:0 3px;border-radius:9px;background:#F16A32;color:#17171a;font:800 10px/16px Inter,system-ui,sans-serif;font-style:normal;text-align:center}.hc-bt em:empty{display:none}
  .hc-arma{padding:5px 11px 7px;min-width:112px;text-align:right;margin-right:-50px}
  .hc-arma small{display:block;font-size:9.5px;color:#AEB2A8;text-transform:uppercase;letter-spacing:.05em;max-width:150px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-left:auto}.hc-arma b{display:block;font-size:14px;line-height:1.2;white-space:nowrap}
  .hc-arma i{display:block;height:3px;margin-top:4px;background:rgba(255,255,255,.14);border-radius:2px;overflow:hidden}.hc-arma i span{display:block;height:100%;background:#9FB4C8}
  .hc-objetivo{position:absolute;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);display:flex;align-items:center;gap:9px;padding:6px 12px 6px 9px;max-width:min(330px,calc(100% - 420px));text-align:left;border-left:3px solid var(--hc-cor,#F2C230)!important}
  .hc-objetivo .hc-ic{width:20px;height:20px;color:var(--hc-cor,#F2C230);flex:none}.hc-objetivo div{min-width:0}
  .hc-objetivo b,.hc-objetivo small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hc-objetivo b{font-size:12px;font-weight:800}.hc-objetivo small{font-size:10.5px;color:#C3C7BD}
  .hc-objetivo em{font-style:normal;font-weight:800;font-size:11.5px;white-space:nowrap;flex:none}.hc-objetivo em:empty{display:none}
  .hc-acao{position:absolute;left:44%;bottom:calc(max(8px,env(safe-area-inset-bottom)) + 48px);transform:translateX(-50%);display:flex;align-items:center;gap:8px;background:rgba(13,15,19,.82);border:1px solid #35C768;border-radius:24px;padding:8px 14px 8px 8px;max-width:min(340px,44%);text-align:left}
  .hc-acao kbd{background:#35C768;color:#0D1A10;border-radius:16px;padding:4px 9px;font:900 10px Inter,system-ui,sans-serif;letter-spacing:.05em}.hc-acao span{font-size:12px;font-weight:700;line-height:1.2;max-height:2.4em;overflow:hidden}
  /* em pé: a faixa desce para baixo da vida, e o aviso sobe para cima dos botões */
  @media (orientation:portrait){
    .hc-esq{width:150px}
    .hc-dir{right:calc(max(8px,env(safe-area-inset-right)) + 50px)}.hc-atalhos{gap:5px}.hc-bt{width:38px;height:38px;padding:9px}
    .hc-objetivo{top:calc(max(8px,env(safe-area-inset-top)) + 106px);left:max(8px,env(safe-area-inset-left));transform:none;max-width:min(300px,calc(100% - 16px))}
    .hc-acao{left:50%;bottom:auto;top:49.5%;max-width:76%}
  }
  /* deitado em aparelho pequeno: a faixa desce para debaixo da vida e os atalhos encolhem */
  @media (orientation:landscape) and (max-width:720px){
    .hc-esq{width:150px}.hc-atalhos{gap:4px}.hc-bt{width:36px;height:36px;padding:8px}
    .hc-objetivo{left:max(8px,env(safe-area-inset-left));transform:none;top:calc(max(8px,env(safe-area-inset-top)) + 103px);max-width:224px}
    body.celular #mensagem{max-width:40%}
  }
  /* o que o computador mostra e aqui já está no HUD */
  body.celular #barras,body.celular #canto,body.celular #estadoCaixa,body.celular #leituraCena,body.celular #quadroDaGuerra,body.celular #quadroDosFortes,
  body.celular #abrirMochila,body.celular #abrirProgresso,body.celular #abrirControles,body.celular #seloDoModo,body.celular #ativarSom{display:none!important}
  body.editando #hudCel,body.mochilaAberta #hudCel,body.conversando #hudCel,body.progressoAberto #hudCel,body.guerraAberta #hudCel,body.drone-fpv #hudCel,body.menu-aberto #hudCel{display:none}
  /* o que continua do jogo, no lugar certo */
  body.celular #sanduiche{top:max(8px,env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));width:42px;height:42px;background:rgba(13,15,19,.66);border:1px solid rgba(255,255,255,.13);border-radius:12px}
  body.celular #sanduiche i{width:18px;height:2px;border-radius:2px}
  body.celular #mensagem{top:calc(max(8px,env(safe-area-inset-top)) + 54px)!important;left:50%;right:auto;transform:translateX(-50%);width:max-content;max-width:min(440px,62%);padding:0!important;font-size:12.5px!important;line-height:1.3;text-align:center}
  body.celular #avisoEvento{top:calc(max(8px,env(safe-area-inset-top)) + 100px)!important;border-radius:20px;font-size:12px;padding:6px 14px}
  body.celular #faixaDoReforco{top:calc(max(8px,env(safe-area-inset-top)) + 52px);border-radius:10px;font-size:11px;padding:4px 10px}
  body.celular #botoesCobertura{top:auto!important;bottom:max(8px,env(safe-area-inset-bottom))!important;left:44%;gap:6px}
  body.celular #botoesCobertura button{padding:7px 12px!important;border-radius:18px;background:rgba(13,15,19,.7);border:1px solid rgba(255,255,255,.16);font-size:11px}
  @media (orientation:portrait){
    body.celular #mensagem{top:calc(max(8px,env(safe-area-inset-top)) + 212px)!important;max-width:86%}
    body.celular #avisoEvento{top:calc(max(8px,env(safe-area-inset-top)) + 258px)!important}
    body.celular #botoesCobertura{bottom:auto!important;top:calc(max(8px,env(safe-area-inset-top)) + 152px)!important;left:auto;right:8px;transform:none}
  }`;
  document.head.append(estilo);

  new MutationObserver(() => ligar(document.body.classList.contains('celular'))).observe(document.body, {attributes:true, attributeFilter:['class']});
  ligar(document.body.classList.contains('celular'));
  return {atualizar, objetivo, ativo:() => ativo};
})();
