/* ACERVO DE ITENS: tudo o que dá para pegar no jogo, visto em 3D, com os números do jogo.
   Não desenha nada por conta própria: pede os blocos aos mesmos arquivos que a partida usa. Usado só por acervo.html. */
(() => {
  const $ = id => document.getElementById(id);
  const num = (v, c = 1) => Number(v).toFixed(c).replace(/\.0+$/, '').replace('.', ',');
  const kg = v => num(v, 2) + ' kg';

  /* ================================================================ formas -> faces */
  function bloco(q, x0, x1, y0, y1, z0, z1, cor){
    const f = (v, n) => q.push({v, n, cor});
    f([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]], [0,1,0]); f([[x0,y0,z0],[x0,y0,z1],[x1,y0,z1],[x1,y0,z0]], [0,-1,0]);
    f([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]], [0,0,-1]); f([[x1,y0,z1],[x0,y0,z1],[x0,y1,z1],[x1,y1,z1]], [0,0,1]);
    f([[x0,y0,z1],[x0,y0,z0],[x0,y1,z0],[x0,y1,z1]], [-1,0,0]); f([[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]], [1,0,0]);
  }
  const vezes = (a, b) => [a[3]*b[0] + a[0]*b[3] + a[1]*b[2] - a[2]*b[1], a[3]*b[1] - a[0]*b[2] + a[1]*b[3] + a[2]*b[0], a[3]*b[2] + a[0]*b[1] - a[1]*b[0] + a[2]*b[3], a[3]*b[3] - a[0]*b[0] - a[1]*b[1] - a[2]*b[2]];
  const roda = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
  const mais = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const virado = (lista, q, t) => lista.map(f => ({v:f.v.map(p => mais(roda(q, p), t)), n:roda(q, f.n), cor:f.cor}));
  /* a mesma "tela" que as armadilhas usam no jogo, só que juntando as faces */
  function telaDeFaces(saida){
    return {qm:vezes,
      faces(quads, p, q){ saida.push(...virado(quads, q || [0, 0, 0, 1], p)); },
      cubo(p, q, s, cor){ const l = []; bloco(l, -s[0] / 2, s[0] / 2, -s[1] / 2, s[1] / 2, -s[2] / 2, s[2] / 2, cor); saida.push(...virado(l, q || [0, 0, 0, 1], p)); },
      risco(a, b, esp, cor){
        const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], c = Math.hypot(...d) || 1, u = d.map(v => v / c), w = 1 + u[2];
        const q = w < 1e-6 ? [0, 1, 0, 0] : (() => { const r = [-u[1], u[0], 0, w], n = Math.hypot(...r); return r.map(v => v / n); })();
        const l = []; bloco(l, -esp / 2, esp / 2, -esp / 2, esp / 2, -c / 2, c / 2, cor); saida.push(...virado(l, q, [0, 1, 2].map(i => (a[i] + b[i]) / 2)));
      },
    };
  }
  /* uma arma deitada: o comprimento no eixo X, a altura em Y */
  function facesDaArma(id){
    const A = ARMAS[id], q = [], k = ESCALA;
    A.desenhar((u0, u1, v0, v1, w0, w1, mat) => {
      const cor = ARMA_CORES[mat] || mat, m = Math.min, M = Math.max;
      if (A.vertical) bloco(q, m(u0, u1) * k, M(u0, u1) * k, -M(w0, w1) * k, -m(w0, w1) * k, m(v0, v1) * k, M(v0, v1) * k, cor);
      else bloco(q, m(u0, u1) * k, M(u0, u1) * k, m(w0, w1) * k, M(w0, w1) * k, m(v0, v1) * k, M(v0, v1) * k, cor);
    });
    return q;
  }
  const facesDeCaixas = caixas => { const q = []; for (const [x, y, z, w, h, d, cor] of caixas) bloco(q, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, cor); return q; };
  /* o personagem montado, de pé. parte = só as faces dessa peça do corpo entram no enquadramento */
  function facesDoPersonagem(c, armaNaPose = null){
    c.pose = 'andando';
    const m = montar(c), rot = Animacao.parado(armaNaPose, c.modarma || {}), g = Animacao.globais(rot), faces = [], porPeca = {};
    for (const p of m.pecas){
      const quads = typeof Maos === 'object' ? Maos.quadsDaPeca(p, 'andando') : p.quads;
      const prontas = virado(quads, g[p.nome].q, g[p.nome].pos);
      porPeca[p.nome] = prontas; faces.push(...prontas);
    }
    faces.porPeca = porPeca;
    return faces;
  }
  /* o mesmo personagem com que se joga */
  const boneco = () => structuredClone(PADRAO_WASHINGTON);
  function naMao(id){
    const c = boneco(); c.arma = {estilo:id}; c.modarma = {mira:'nenhum', ponta:'nenhum', baixo:'nenhum', carregador:'nenhum'};
    return facesDoPersonagem(c, ['arco', 'estilingue', 'lanca', 'forcado'].includes(id) ? null : id);
  }
  const coresDe = estilo => Object.fromEntries(Object.entries(ROUPAS[estilo]?.cores || {}).map(([k, v]) => [k, v[1]]));
  function vestido(extra){
    const base = {camisa:Pecas.nova('camisa', {estilo:'casual', cores:coresDe('casual')}), calca:Pecas.nova('calca', {estilo:'casual', cores:coresDe('casual')}), calcado:Pecas.nova('calcado', {cor:'#E4E2DC', bota:false})};
    const original = boneco(), r = Pecas.compor(original, {...base, ...extra}), c = structuredClone(original);
    for (const [k, v] of Object.entries(r)) if (k !== 'cores') c[k] = v;
    c.cores = {...c.cores, ...r.cores}; c.arma = {estilo:'nenhum'};
    return facesDoPersonagem(c);
  }

  /* ================================================================ o catálogo */
  const CATEGORIAS = [['corpo', 'Corpo a corpo'], ['distancia', 'Arco, besta e estilingue'], ['fogo', 'Armas de fogo'], ['gambiarra', 'Gambiarras'], ['acessorio', 'Acessórios de arma'],
    ['armadilha', 'Armadilhas'], ['torreta', 'Torretas'], ['drone', 'Drones'], ['comida', 'Comida e bebida'], ['remedio', 'Remédios'], ['material', 'Materiais'], ['outros', 'Montáveis e outros'],
    ['roupa', 'Roupas'], ['equipamento', 'Mochilas e equipamentos'], ['armadura', 'Armaduras das facções'], ['missao', 'Itens de missão']];
  const itens = [];
  const por = e => itens.push(e);
  const grade = t => t[0] + ' × ' + t[1] + ' quadrados';
  const linhas = pares => pares.filter(p => p && p[1] !== undefined && p[1] !== null && p[1] !== '');
  function tentar(nome, fn){ try { fn(); } catch (erro){ console.error('acervo: ' + nome, erro); falhas.push(nome); } }
  const falhas = [];

  /* ---- armas */
  const EFEITO = {contundente:'pancada: derruba', corte:'corte: machuca e estraga membros', ponta:'ponta: mantém a distância', mao:'mãos livres'};
  const MODO = {semi:'um tiro por toque', auto:'rajada', bomba:'puxa a telha entre os tiros', ferrolho:'puxa o ferrolho entre os tiros', flecha:'segura para puxar e solta', besta:'um virote por vez'};
  const TIPO_DA_ARMA = {pancada:'Pancada', corte:'Corte', longe:'Haste e distância', militar:'Militar', gambiarra:'Gambiarra'};
  for (const [id, A] of Object.entries(ARMAS)) tentar('arma ' + id, () => {
    const perto = Combate.ARMAS_PERTO[id], tiro = Primeira.FOGO[id];
    const cat = perto ? 'corpo' : tiro && (tiro.modo === 'flecha' || tiro.modo === 'besta') ? 'distancia' : A.tipo === 'gambiarra' ? 'gambiarra' : 'fogo';
    const F = Primeira.ficha(id), item = {tipo:'arma', arma:id};
    por({id:'arma-' + id, cat, nome:A.nome, sub:(TIPO_DA_ARMA[A.tipo] || A.tipo) + (A.branca ? ' · raríssima' : ''), arma:id,
      faces:() => facesDaArma(id), outra:{rotulo:'Ver na mão', faces:() => naMao(id), foco:null},
      dados:linhas([['Peso', kg(Itens.pesoDaArma(id))], ['Espaço guardada', grade(Itens.tamanho(item))],
        perto && ['Efeito', EFEITO[perto.tipo]], perto && ['Dano do golpe', F.dano], perto && ['Alcance', num(F.alcance, 2) + ' m'], perto && ['Quanto desequilibra', perto.impacto], perto && ['Aguenta', perto.golpes + ' golpes antes de quebrar'], perto && ['Peso do golpe', perto.pesada ? 'pesada: golpes lentos e fortes' : 'leve ou média'],
        !perto && tiro && ['Como atira', MODO[tiro.modo]], !perto && tiro && ['Dano', tiro.balas > 1 ? tiro.dano + ' × ' + tiro.balas + ' projéteis' : tiro.dano], !perto && tiro && ['Cabe', tiro.pente + (tiro.pente > 1 ? ' tiros' : ' tiro')], !perto && tiro && ['Recarga', num(tiro.recarga) + ' s'], !perto && tiro?.falha && ['Falha', Math.round(tiro.falha * 100) + '% das vezes'],
        /* só as de perto mostram de que são feitas */
        perto && A.materiais && ['Ideia de materiais', A.materiais.join(', ')]]),
      nota:A.tipo === 'militar' || A.tipo === 'gambiarra' ? 'No jogo, arma de fogo é rara e munição é mais rara ainda.' : ''});
  });

  /* ---- acessórios: só os que saem dos cofres */
  const SOMA = ACESSORIOS_ACHAVEIS.reduce((s, a) => s + a[2], 0);
  for (const [slot, mod, peso] of ACESSORIOS_ACHAVEIS) tentar('acessório ' + mod, () => {
    const M = MODS_ARMA[slot]?.[mod]; if (!M) return;
    const servem = Object.keys(ARMAS).filter(a => modServe(a, slot, mod));
    por({id:'mod-' + slot + '-' + mod, cat:'acessorio', nome:M.nome, sub:SLOTS_MOD[slot],
      faces:() => { const q = []; M.desenhar((u0, u1, v0, v1, w0, w1, mat) => { const m = Math.min, X = Math.max; if (String(mat).startsWith('a_laser') && u1 - u0 > 2) return; bloco(q, m(u0, u1) * ESCALA, X(u0, u1) * ESCALA, m(w0, w1) * ESCALA, X(w0, w1) * ESCALA, m(v0, v1) * ESCALA, X(v0, v1) * ESCALA, ARMA_CORES[mat] || mat); }, 0, 0); return q; },
      dados:linhas([['Vai em', SLOTS_MOD[slot].toLowerCase()], ['Serve em', servem.length + ' armas: ' + servem.slice(0, 6).map(a => ARMAS[a].nome).join(', ') + (servem.length > 6 ? '…' : '')],
        ['De cada 100 acessórios achados', Math.round(peso / SOMA * 100) + ' são este'], ['Peso', kg(Itens.CAT.acessorio.peso)], ['Onde se acha', Itens.CAT.acessorio.onde]]),
      nota:(M.ideia ? M.ideia[0].toUpperCase() + M.ideia.slice(1) + '. ' : '') + (mod === 'silenciador' ? 'No jogo, o tiro é ouvido de mais perto.' : 'Os efeitos no jogo ainda são provisórios.')});
  });

  /* ---- armadilhas */
  const SOBRE_A_ARMADILHA = {isca:T => [['Para que serve', 'arremessada, toca e atrai os zumbis'], ['Toca por', T.toca + ' s'], ['Ouvida a', T.raio + ' m']],
    pregos:T => [['Para que serve', 'estoura quando um inimigo chega'], ['Alcance do estouro', num(T.raio) + ' m'], ['Dano no centro', T.dano], ['Cuidado', 'machuca você se estiver perto, quebra vidros e faz barulho']],
    urso:T => [['Para que serve', 'prende quem pisa'], ['Dano', T.dano], ['Prende por', T.prende + ' s (o grandalhão, ' + num(T.prendeGrandalhao) + ' s)']],
    tabua:T => [['Para que serve', 'fura o pé e atrasa quem passa'], ['Dano', T.dano], ['Anda mais devagar por', T.lento + ' s'], ['Aguenta', T.usos + ' pisadas']],
    fio:T => [['Para que serve', 'derruba quem tropeça e faz barulho'], ['Largura', num(T.largura) + ' m'], ['Fica caído por', num(T.queda) + ' s']]};
  const NOMES_DA_FAMILIA = {isca:'Isca', urso:'Armadilha que prende', tabua:'Machuca e atrasa', fio:'Derruba ou avisa', pregos:'Armadilha que estoura'};
  const sobreAFamilia = (fam, T) => fam === 'isca' ? [['Para que serve', 'arremessada, chama a atenção dos zumbis'], ['Funciona por', T.toca + ' s'], ['Percebida a', T.raio + ' m'], ['Começa depois de', num(T.atraso) + ' s no chão']]
    : fam === 'urso' ? [['Para que serve', 'prende quem pisa'], ['Dano', T.dano || 'não machuca'], ['Prende por', num(T.prende) + ' s (o grandalhão, ' + num(T.prendeGrandalhao) + ' s)'], ['Para pôr no chão', num(T.preparo) + ' s']]
    : fam === 'tabua' ? [['Para que serve', 'machuca o pé e atrasa quem passa'], ['Dano', T.dano], ['Anda mais devagar por', num(T.lento) + ' s'], ['Aguenta', T.usos + ' pisadas'], T.tonteia && ['Efeito', 'deixa tonto por ' + num(T.tonteia) + ' s'], T.barulho && ['Faz barulho', 'ouvido a ' + T.barulho + ' m'], ['Para pôr no chão', num(T.preparo) + ' s']].filter(Boolean)
    : fam === 'fio' ? [['Para que serve', !T.queda ? 'só avisa: ninguém cai' : T.escorrega ? 'quem anda por cima escorrega e cai' : 'derruba quem tropeça'], ['Largura', num(T.largura) + ' m'], T.queda && ['Fica caído por', num(T.queda) + ' s'], ['Barulho', T.barulho ? 'ouvido a ' + T.barulho + ' m' : 'nenhum'], ['Para pôr no chão', num(T.preparo) + ' s']].filter(Boolean)
    : SOBRE_A_ARMADILHA.pregos(T);
  for (const [tipo, T] of Object.entries(Armadilhas.TIPOS)) tentar('armadilha ' + tipo, () => {
    const fam = Armadilhas.familia(tipo);
    const montar_ = estado => () => { const q = []; Armadilhas.desenhar({itens:[{tipo, x:0, y:0, z:0, rumo:0, estado, giro:0}], estilhacos:[], clarao:null, ondas:.24}, telaDeFaces(q), .4); return q; };
    por({id:'armadilha-' + tipo, cat:'armadilha', nome:T.nome, sub:NOMES_DA_FAMILIA[fam], faces:montar_(fam === 'isca' ? 'caida' : 'pronta'), vista:{elev:.62},
      outra:{rotulo:fam === 'isca' ? 'Ver ligada' : fam === 'tabua' && tipo !== 'ancinho' ? 'Ver gasta' : 'Ver disparada', faces:montar_(fam === 'isca' ? 'tocando' : fam === 'pregos' ? 'armando' : fam === 'tabua' && tipo !== 'ancinho' ? 'gasta' : 'disparada')},
      dados:linhas([...sobreAFamilia(fam, T), ['No modo de teste você começa com', T.quantos]])});
  });

  /* ---- drones: o modelo em voxel (.vox) e a forma que fica no chão */
  const CHAVE_DO_VOX = v => v.split('?')[0];
  function bufferDoVox(caminho){
    const b = atob(VOX_EMBUTIDO[CHAVE_DO_VOX(caminho)]), a = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return a.buffer;
  }
  const facesDoVox = (caminho, escala) => ControleDrone.montar({malha:q => q}, ControleDrone.ler(bufferDoVox(caminho)), escala);
  for (const [id, D] of Object.entries(MODELOS_DE_DRONE)) tentar('drone ' + id, () => {
    const I = Itens.CAT[id];
    por({id:'drone-' + id, cat:'drone', nome:I?.nome || D.nome, sub:'Drone', faces:() => facesDoVox(D.vox, D.voxel), vista:{elev:.5},
      outra:{rotulo:'Ver no chão', faces:() => facesDeCaixas(Itens.FORMAS[id])},
      dados:linhas([['Bateria', D.bateria + ' s de voo'], ['Velocidade', Math.round(D.vel[0] * 3.6) + ' km/h (no turbo, ' + Math.round(D.vel[1] * 3.6) + ')'], ['Sinal', 'fica fraco a ' + D.sinal[0] + ' m e cai a ' + D.sinal[1] + ' m'],
        ['Enxerga no mapa', D.mapa + ' m'], ['Cai na', D.impactos + 'ª batida'], D.farol && ['Holofote', 'ilumina o caminho enquanto voa'], I && ['Peso', kg(I.peso)], I && ['Espaço guardado', grade(I.t)], I && ['Onde se acha', I.onde || 'fabricado, ou raro na casa de armas']])});
  });
  tentar('controle do drone', () => por({id:'drone-controle', cat:'drone', nome:'Controle do drone', sub:'Vem junto do drone', faces:() => facesDoVox('modelos/controle-drone-fino.vox', .005), vista:{elev:.8}, dados:[['Para que serve', 'é o que o personagem segura enquanto pilota']]}));

  /* ---- o catálogo de itens */
  const EFEITOS = {fome:'mata a fome', sede:'mata a sede', sono:'tira o sono', vida:'recupera vida'};
  const REMEDIOS = ['bandagem', 'kit', 'remedio', 'cha'];
  const GENERICOS = ['arma', 'peca_de_roupa', 'acessorio'];
  for (const [id, I] of Object.entries(Itens.CAT)) tentar('item ' + id, () => {
    if (GENERICOS.includes(id) || I.drone) return;
    const cat = I.comida ? 'comida' : REMEDIOS.includes(id) ? 'remedio' : I.material ? 'material' : I.missao ? 'missao' : 'outros';
    const usa = Object.entries(I.usa || {}).map(([k, v]) => (EFEITOS[k] || k) + ' ' + (v > 0 ? '+' : '') + v).join(' · ');
    por({id:'item-' + id, cat, nome:I.nome, sub:{comida:'Comida e bebida', remedio:'Remédio', material:'Material', missao:'Missão', outros:I.monta ? 'Monta-se no chão' : 'Item'}[cat], icone:I.icone,
      faces:() => typeof ComidaVoxel === 'object' && ComidaVoxel.tem(id) ? ComidaVoxel.quads(id) : facesDeCaixas(Itens.FORMAS[id] || Itens.FORMAS.caixa), vista:{elev:.5},
      outra:typeof ComidaVoxel === 'object' && ComidaVoxel.tem(id) ? {rotulo:'Ver de longe', faces:() => facesDeCaixas(Itens.FORMAS[id])} : undefined,
      dados:linhas([id !== 'montao' && ['Peso', kg(I.peso)], id !== 'montao' && ['Espaço guardado', grade(I.t)], I.junta > 1 && ['Junta no mesmo quadrado', I.junta], usa && ['Ao usar', usa],
        I.comida && ['Estraga', I.estraga >= .7 ? 'depressa (comida fresca)' : I.estraga >= .1 ? 'devagar' : I.estraga > 0 ? 'quase nunca' : 'não estraga'],
        I.comida && ['Estragada, o risco de adoecer é', I.risco >= 1.5 ? 'alto' : I.risco >= .8 ? 'médio' : 'baixo'],
        I.tratamento && ['Trata a doença em', 'cerca de ' + Math.ceil(I.tratamento / 60) + ' min'], I.valor && ['Valor numa troca', I.valor], I.onde && ['Onde se acha', I.onde]]),
      nota:id === 'montao' ? 'Pego do chão, vira 3 tábuas para tapar portas e janelas.' : I.missao ? 'Não é de uso comum: faz parte de pedidos e missões.' : ''});
  });

  /* ---- os montáveis depois de montados: a peça e, por cima, o que acende (um instante parado da animação) */
  for (const [id, nome, liga, desliga, nota] of [
    ['fogueira', 'Fogueira montada', {ligado:true, forte:1}, 'Ver apagada', 'No jogo o fogo se mexe e diminui quando a lenha está acabando.'],
    ['gerador', 'Gerador montado', {ligado:true}, 'Ver desligado', 'No jogo, ligado, ele treme e solta fumaça.'],
    ['lampada', 'Lâmpada montada', {ligado:true}, 'Ver sem energia', 'Acende com um gerador ligado por perto.'],
    ['alarme', 'Alarme montado', {ligado:true}, 'Ver sem energia', 'No jogo a luz fica verde com energia e pisca em vermelho quando dispara.']]){
    tentar('montado ' + id, () => {
      if (typeof Montados !== 'object' || !Montados?.tem(id)) return;
      const pecas = est => [...Montados.quads(id), ...facesDeCaixas(Montados.vivos(id, est, 3))];
      por({id:'posto-' + id, cat:'outros', nome, sub:'Depois de montado no chão', icone:Itens.CAT[id]?.icone, faces:() => pecas(liga), vista:{elev:.35},
        outra:{rotulo:desliga, faces:() => pecas({ligado:false})}, dados:[['Como se monta', 'usando o item no inventário']], nota});
    });
  }

  /* ---- as torretas das facções (base e cabeça juntas) e os painéis */
  if (typeof TorretasVoxel === 'object' && TorretasVoxel) for (const fac of TorretasVoxel.IDS){
    const nomeDaFac = TorretasVoxel.FAC[fac].nome;
    for (const tipo of ['sucata', 'fab']) tentar('torreta ' + fac + ' ' + tipo, () => {
      const chave = fac + '_' + tipo, D = TorretasVoxel.TORRETAS[chave];
      por({id:'torreta-' + fac + '-' + tipo, cat:'torreta', nome:D.nome, sub:(tipo === 'fab' ? 'Fabricada' : 'De sucata') + ' · ' + nomeDaFac, vista:{elev:.25, giro:.55},
        faces:() => { const T = TorretasVoxel.inteira(chave); return [...T.base, ...T.cabeca, ...facesDeCaixas([T.luz])]; },
        outra:{rotulo:'Só a cabeça', faces:() => ComidaVoxel.quads('torre_cab_' + chave)},
        dados:[['Como é', tipo === 'fab' ? 'enxerga mais longe, repara mais depressa e atira em rajadas maiores' : 'mais curta e lenta, e às vezes engasga'], ['Como passar', 'painel da área, gerador, ou embaralhador com o chip desta facção']]});
    });
    tentar('painel das torretas ' + fac, () => por({id:'painel-torre-' + fac, cat:'torreta', nome:'Painel das torretas', sub:nomeDaFac, vista:{elev:.2, giro:.45}, faces:() => ComidaVoxel.quads('painel_torre_' + fac), dados:[['Para que serve', 'desliga as torretas da área (4 s parado)']]}));
  }

  /* ---- roupas */
  const pecaDe = p => ({nome:Pecas.nome(p), dados:linhas([['Parte do corpo', Pecas.NOME_DO_SLOT[p.slot]], ['Peso', kg(Pecas.peso(p))], ['Espaço guardada', grade(Pecas.TAMANHO[p.slot] || [2, 2])], ['Bolsos', Pecas.grade(p) ? grade(Pecas.grade(p)) : 'não tem']])});
  for (const [estilo, R] of Object.entries(ROUPAS)) tentar('roupa ' + estilo, () => {
    if (Pecas.semRoupa(estilo)) return;
    const camisa = Pecas.nova('camisa', {estilo, cores:coresDe(estilo)}), calca = Pecas.nova('calca', {estilo, cores:coresDe(estilo)});
    const A = pecaDe(camisa), B = pecaDe(calca), nome = R.nome || estilo;
    por({id:'roupa-' + estilo, cat:'roupa', nome, sub:'Blusa e calça (peças separadas)', faces:() => vestido({camisa, calca}), vista:{elev:.1, giro:.45},
      outra:{rotulo:'Ver no chão', faces:() => [...facesDeCaixas(Pecas.forma(camisa).map(c => [c[0] - .22, ...c.slice(1)])), ...facesDeCaixas(Pecas.forma(calca).map(c => [c[0] + .2, ...c.slice(1)]))]},
      dados:linhas([['Blusa', kg(Pecas.peso(camisa)) + ' · bolsos ' + (Pecas.grade(camisa) ? grade(Pecas.grade(camisa)) : 'não tem')], ['Calça', kg(Pecas.peso(calca)) + ' · bolsos ' + (Pecas.grade(calca) ? grade(Pecas.grade(calca)) : 'não tem')]])});
  });
  /* ---- mochilas, coletes, chapéus e o resto */
  const VALE = (tabela, k) => k !== 'nenhum' && (typeof tabela[k] === 'string' || tabela[k]?.nome);
  const CORES_DE_AMOSTRA = {mochila:'#5C6240', colete:'#4B5340', cabeca:'#55603F'};
  const equipamento = (id, p, sub, foco) => tentar(id, () => {
    const d = pecaDe(p);
    por({id, cat:'equipamento', nome:d.nome, sub, faces:() => vestido({[p.slot]:p}), foco, vista:{elev:.14, giro:p.slot === 'mochila' ? 2.55 : .45},
      outra:{rotulo:'Ver no chão', faces:() => facesDeCaixas(Pecas.forma(p)), foco:null}, dados:d.dados});
  });
  for (const k of Object.keys(MOCHILAS)) if (VALE(MOCHILAS, k)) equipamento('mochila-' + k, Pecas.nova('mochila', {dados:{estilo:k, cor:CORES_DE_AMOSTRA.mochila, camo:k === 'militar'}}), 'Mochila', ['torax', 'cintura', 'cabeca']);
  for (const k of Object.keys(COLETES)) if (VALE(COLETES, k)) equipamento('colete-' + k, Pecas.nova('colete', {dados:{estilo:k, cor:CORES_DE_AMOSTRA.colete, camo:false}}), 'Colete', ['torax', 'cintura', 'cabeca']);
  for (const k of Object.keys(CHAPEUS)) if (VALE(CHAPEUS, k)) equipamento('cabeca-' + k, Pecas.nova('cabeca', {dados:{estilo:k, cor:CORES_DE_AMOSTRA.cabeca, camo:false}}), 'Cabeça', ['cabeca']);
  equipamento('calcado-bota', Pecas.nova('calcado', {cor:'#4A3426', bota:true}), 'Calçado', ['pe_d', 'pe_e', 'canela_d', 'canela_e']);
  equipamento('calcado-tenis', Pecas.nova('calcado', {cor:'#B8352C', bota:false}), 'Calçado', ['pe_d', 'pe_e', 'canela_d', 'canela_e']);
  equipamento('luvas', Pecas.nova('luvas', {dados:{estilo:'simples', cor:'#39413A'}}), 'Mãos', null);
  equipamento('cinto', Pecas.nova('cinto', {dados:{cor:'#55523A'}}), 'Cinto', ['quadril', 'cintura']);
  equipamento('coxa', Pecas.nova('coxa', {dados:{cor:'#55523A'}}), 'Bolsa de perna', ['quadril', 'coxa_d', 'coxa_e']);
  equipamento('joelhos', Pecas.nova('joelhos', {dados:{cor:'#33363D'}}), 'Joelheiras', ['coxa_d', 'coxa_e', 'canela_d', 'canela_e']);
  equipamento('cotovelos', Pecas.nova('cotovelos', {dados:{cor:'#33363D'}}), 'Cotoveleiras', ['torax', 'braco_d', 'braco_e']);

  /* ---- as armaduras das facções, completas */
  const protege = v => v >= 1 ? 'nada' : Math.round((1 - v) * 100) + '% a menos de dano';
  for (const [fac, T] of Object.entries(Protecao.TIPOS)) tentar('armadura ' + fac, () => {
    const P = Protecao.PROTEGE[4];
    por({id:'armadura-' + fac, cat:'armadura', nome:T.nome, sub:(typeof FACCOES === 'object' && FACCOES[fac]?.nome) || fac, vista:{elev:.1, giro:.5},
      faces:() => { const c = boneco(); c.arma = {estilo:'nenhum'}; c.reforco = {fac, nivel:4}; return facesDoPersonagem(c); },
      outra:{rotulo:'Ver de costas', faces:() => { const c = boneco(); c.arma = {estilo:'nenhum'}; c.reforco = {fac, nivel:4}; return virado(facesDoPersonagem(c), [0, 1, 0, 0], [0, 0, 0]); }},
      dados:[['Capacete', T.capacete], ['Cabeça', protege(P.cabeca)], ['Tronco', protege(P.tronco)], ['Braços', protege(P.braco)], ['Pernas', protege(P.perna)]],
      nota:'Armadura completa (nível 4). Quem a usa é o chefe; quanto mais território a facção tem, mais peças ele veste.'});
  });

  /* ================================================================ o desenho em 3D */
  function criarTela3D(canvas){
    const gl = canvas.getContext('webgl', {antialias:true, alpha:true, premultipliedAlpha:false, preserveDrawingBuffer:true});
    if (!gl) return null;
    const vs = 'attribute vec3 p, n, c; uniform mat4 mvp; varying vec3 vn, vc; void main(){ vn = n; vc = c; gl_Position = mvp * vec4(p, 1.0); }';
    const fs = `precision mediump float; varying vec3 vn, vc; uniform vec3 luz1, luz2; uniform float alfa;
      void main(){ if (alfa < 1.0){ gl_FragColor = vec4(0.0, 0.0, 0.0, alfa * max(0.0, 1.0 - dot(vc.xy, vc.xy))); return; }
        vec3 n = normalize(vn); float d = 0.58 + 0.14 * n.y + 0.40 * max(dot(n, luz1), 0.0) + 0.18 * max(dot(n, luz2), 0.0); gl_FragColor = vec4(vc * min(d, 1.14), 1.0); }`;
    const sombreador = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram(); gl.attachShader(prog, sombreador(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sombreador(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog); gl.useProgram(prog);
    const AT = ['p', 'n', 'c'].map(a => gl.getAttribLocation(prog, a)), U = Object.fromEntries(['mvp', 'luz1', 'luz2', 'alfa'].map(n => [n, gl.getUniformLocation(prog, n)]));
    const buf = gl.createBuffer(), bufSombra = gl.createBuffer();
    let total = 0, raio = 1, chao = 0, largura = 1, fundo = 1, cantos = [];
    const cores = new Map(), rgb01 = c => { let v = cores.get(c); if (!v){ const h = c.length === 4 ? c.replace(/[0-9a-f]/gi, d => d + d) : c; v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); cores.set(c, v); } return v; };
    /* centra o modelo na origem. foco = as faces que decidem o enquadramento (ou o modelo todo) */
    function carregar(faces, foco){
      const caixa = lista => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const f of lista) for (const v of f.v) for (let i = 0; i < 3; i++){ if (v[i] < a[i]) a[i] = v[i]; if (v[i] > b[i]) b[i] = v[i]; } return {a, b}; };
      const toda = caixa(faces), alvo = foco?.length ? caixa(foco) : toda, meio = [0, 1, 2].map(i => (alvo.a[i] + alvo.b[i]) / 2);
      raio = Math.max(.02, Math.hypot(...[0, 1, 2].map(i => alvo.b[i] - alvo.a[i])) / 2);
      cantos = [0, 1, 2, 3, 4, 5, 6, 7].map(n => [0, 1, 2].map(i => (n >> i & 1 ? alvo.b[i] : alvo.a[i]) - meio[i]));
      chao = toda.a[1] - meio[1]; largura = (toda.b[0] - toda.a[0]) / 2; fundo = (toda.b[2] - toda.a[2]) / 2;
      const d = new Float32Array(faces.length * 54); let o = 0;
      for (const f of faces){ const c = rgb01(f.cor); for (const i of [0, 1, 2, 0, 2, 3]){ const v = f.v[i]; d[o++] = v[0] - meio[0]; d[o++] = v[1] - meio[1]; d[o++] = v[2] - meio[2]; d[o++] = f.n[0]; d[o++] = f.n[1]; d[o++] = f.n[2]; d[o++] = c[0]; d[o++] = c[1]; d[o++] = c[2]; } }
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); total = faces.length * 6;
      const s = [], X = Math.max(.03, largura) * 1.15, Z = Math.max(.03, fundo, largura * .22) * 1.25;
      for (const [x, z] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]) s.push(x * X, chao - raio * .012, z * Z, 0, 1, 0, x, z, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufSombra); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(s), gl.STATIC_DRAW);
    }
    const ligar = b => { gl.bindBuffer(gl.ARRAY_BUFFER, b); AT.forEach((a, i) => { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 36, i * 12); }); };
    const norm = v => { const t = Math.hypot(...v) || 1; return v.map(x => x / t); }, cruz = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]], ponto = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
    function mult(a, b){ const r = new Float32Array(16); for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) r[c*4 + l] = a[l]*b[c*4] + a[4 + l]*b[c*4 + 1] + a[8 + l]*b[c*4 + 2] + a[12 + l]*b[c*4 + 3]; return r; }
    function desenhar(cam){
      const W = canvas.width, H = canvas.height, asp = W / H, meioFov = 14 * Math.PI / 180;
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      const dir = [Math.sin(cam.giro) * Math.cos(cam.elev), Math.sin(cam.elev), Math.cos(cam.giro) * Math.cos(cam.elev)];
      const z = norm(dir), x = norm(cruz([0, 1, 0], z)), y = cruz(z, x);
      const cabe = Math.min(1, asp), T = Math.tan(meioFov);
      const dist = (cam.justo ? Math.max(...cantos.map(c => Math.max(Math.abs(ponto(x, c)) / (T * asp), Math.abs(ponto(y, c)) / T) + ponto(z, c))) * 1.07 : raio / Math.sin(Math.atan(T * cabe)) * 1.04) * cam.zoom;
      const olho = dir.map(v => v * dist);
      const vista = new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -ponto(x, olho), -ponto(y, olho), -ponto(z, olho), 1]);
      const f = 1 / Math.tan(meioFov), perto = Math.max(.002, dist - raio * 5), longe = dist + raio * 9;
      const proj = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (longe + perto) / (perto - longe), -1, 0, 0, 2 * longe * perto / (perto - longe), 0]);
      gl.uniformMatrix4fv(U.mvp, false, mult(proj, vista));
      const luz = (a, e) => [Math.sin(cam.giro + a) * Math.cos(e), Math.sin(e), Math.cos(cam.giro + a) * Math.cos(e)];
      gl.uniform3fv(U.luz1, luz(.6, .75)); gl.uniform3fv(U.luz2, luz(-1.2, .15));
      gl.uniform1f(U.alfa, 1); ligar(buf); gl.drawArrays(gl.TRIANGLES, 0, total);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.uniform1f(U.alfa, .32); ligar(bufSombra); gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    return {carregar, desenhar};
  }

  /* ================================================================ a página */
  const VISTA = {giro:.5, elev:.3, zoom:1};
  const vistaDe = e => ({...VISTA, ...(e.cat === 'corpo' || e.cat === 'distancia' || e.cat === 'fogo' || e.cat === 'gambiarra' || e.cat === 'acessorio' ? {giro:.28, elev:.2} : {}), ...(e.vista || {})});
  const focoDe = (faces, nomes) => nomes && faces.porPeca ? nomes.flatMap(n => faces.porPeca[n] || []) : null;
  const tela = criarTela3D($('visor'));
  const oculta = document.createElement('canvas'); oculta.width = 320; oculta.height = 240;
  const miniatura = criarTela3D(oculta);
  if (!tela || !miniatura){ $('lista').innerHTML = '<p id="vazio">Este navegador não conseguiu abrir o desenho em 3D (WebGL).</p>'; return; }

  const cam = {...VISTA};
  let atual = null, segunda = false, girando = true, visiveis = [], categoria = 'todas';
  const cartas = new Map();

  /* ---- as miniaturas são feitas aos poucos, conforme aparecem na tela */
  const fila = [];
  let trabalhando = false;
  function fazerMiniaturas(){
    if (trabalhando) return; trabalhando = true;
    const passo = () => {
      const t0 = performance.now();
      while (fila.length && performance.now() - t0 < 24){
        const {e, destino} = fila.shift();
        tentar('miniatura ' + e.id, () => {
          const faces = e.faces(); miniatura.carregar(faces, focoDe(faces, e.foco)); miniatura.desenhar({...vistaDe(e), justo:true, zoom:1});
          const c = destino.getContext('2d'); c.clearRect(0, 0, destino.width, destino.height); c.drawImage(oculta, 0, 0, destino.width, destino.height);
        });
      }
      if (fila.length) setTimeout(passo, 0); else trabalhando = false;
    };
    setTimeout(passo, 0);
  }
  const olheiro = new IntersectionObserver(entradas => {
    for (const x of entradas) if (x.isIntersecting){ const e = itens.find(i => i.id === x.target.dataset.id); olheiro.unobserve(x.target); fila.push({e, destino:x.target.querySelector('canvas')}); }
    fazerMiniaturas();
  }, {rootMargin:'300px'});

  function carta(e){
    let c = cartas.get(e.id);
    if (!c){
      c = document.createElement('button'); c.type = 'button'; c.className = 'carta'; c.dataset.id = e.id;
      const tela_ = document.createElement('canvas'); tela_.width = 320; tela_.height = 240;
      const nome = document.createElement('strong'); nome.textContent = e.nome;
      c.append(tela_, nome); c.addEventListener('click', () => abrir(e, true));
      cartas.set(e.id, c); olheiro.observe(c);
    }
    return c;
  }
  const semAcento = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  function listar(){
    const busca = semAcento($('busca').value.trim()), area = $('lista');
    area.textContent = ''; visiveis = [];
    for (const [cat, titulo] of CATEGORIAS){
      if (categoria !== 'todas' && categoria !== cat) continue;
      const daqui = itens.filter(e => e.cat === cat && (!busca || semAcento(e.nome + ' ' + e.sub + ' ' + titulo).includes(busca)));
      if (!daqui.length) continue;
      const h = document.createElement('h2'); h.textContent = titulo + ' (' + daqui.length + ')';
      const g = document.createElement('div'); g.className = 'grade';
      for (const e of daqui){ g.append(carta(e)); visiveis.push(e); }
      area.append(h, g);
    }
    if (!visiveis.length){ const p = document.createElement('p'); p.id = 'vazio'; p.textContent = 'Nada com esse nome. Tente outra palavra ou outra categoria.'; area.append(p); }
    marcar();
  }
  const marcar = () => { for (const [id, c] of cartas) c.setAttribute('aria-current', atual?.id === id ? 'true' : 'false'); };

  function ajustar(){
    const v = $('visor'), r = v.getBoundingClientRect(), esc = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(2, Math.round(r.width * esc)), h = Math.max(2, Math.round(r.height * esc));
    if (v.width !== w || v.height !== h){ v.width = w; v.height = h; }
    if (atual) tela.desenhar(cam);
  }
  function modelo(){
    const usar = segunda && atual.outra ? atual.outra : atual;
    tentar('modelo ' + atual.id, () => { const faces = usar.faces(); tela.carregar(faces, focoDe(faces, segunda && atual.outra ? atual.outra.foco : atual.foco)); tela.desenhar(cam); });
  }
  function abrir(e, doClique){
    atual = e; segunda = false; Object.assign(cam, vistaDe(e));
    $('nome').textContent = e.nome; $('sub').textContent = e.sub; $('nota').textContent = e.nota || '';
    const t = $('dados'); t.textContent = '';
    for (const [k, v] of e.dados || []){ const tr = t.insertRow(); tr.insertCell().textContent = k; tr.insertCell().textContent = String(v); }
    $('outraVista').hidden = !e.outra; $('outraVista').textContent = e.outra?.rotulo || ''; $('outraVista').setAttribute('aria-pressed', 'false');
    if (doClique) $('detalhe').classList.add('aberto');
    $('texto').scrollTop = 0; marcar(); modelo(); ajustar();
    try { history.replaceState(null, '', '#' + e.id); } catch (x){}
  }
  const passar_ = d => { if (!visiveis.length) return; const k = visiveis.findIndex(e => e.id === atual?.id), e = visiveis[(k + d + visiveis.length) % visiveis.length]; abrir(e); cartas.get(e.id)?.scrollIntoView({block:'nearest'}); };

  /* ---- girar com o dedo ou o mouse, aproximar com a rodinha ou com dois dedos */
  const dedos = new Map(); let aberturaAntes = 0;
  const visor = $('visor');
  visor.addEventListener('pointerdown', ev => { dedos.set(ev.pointerId, [ev.clientX, ev.clientY]); try { visor.setPointerCapture(ev.pointerId); } catch (x){} girando = false; botaoDeGirar(); aberturaAntes = 0; });
  visor.addEventListener('pointermove', ev => {
    const antes = dedos.get(ev.pointerId); if (!antes) return;
    dedos.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (dedos.size === 2){ const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (aberturaAntes) cam.zoom = Math.max(.25, Math.min(3, cam.zoom * aberturaAntes / d)); aberturaAntes = d; }
    else { cam.giro -= (ev.clientX - antes[0]) * .009; cam.elev = Math.max(-1.35, Math.min(1.45, cam.elev + (ev.clientY - antes[1]) * .007)); }
    tela.desenhar(cam);
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) visor.addEventListener(t, ev => { dedos.delete(ev.pointerId); aberturaAntes = 0; });
  visor.addEventListener('wheel', ev => { ev.preventDefault(); cam.zoom = Math.max(.25, Math.min(3, cam.zoom * (ev.deltaY > 0 ? 1.1 : .91))); tela.desenhar(cam); }, {passive:false});

  const botaoDeGirar = () => { $('girar').setAttribute('aria-pressed', String(girando)); $('girar').textContent = girando ? 'Girando' : 'Girar sozinho'; };
  $('girar').addEventListener('click', () => { girando = !girando; botaoDeGirar(); });
  $('outraVista').addEventListener('click', () => { segunda = !segunda; $('outraVista').setAttribute('aria-pressed', String(segunda)); cam.zoom = 1; if (segunda && atual.outra?.rotulo === 'Ver na mão') Object.assign(cam, {giro:.7, elev:.12}); else if (!segunda) Object.assign(cam, vistaDe(atual)); modelo(); });
  $('fundo').addEventListener('click', () => { const claro = $('palco').classList.toggle('claro'); $('fundo').setAttribute('aria-pressed', String(claro)); });
  $('foto').addEventListener('click', () => {
    const antes = [visor.width, visor.height]; visor.width = 1600; visor.height = 1200; tela.desenhar(cam);
    const a = document.createElement('a'); a.href = visor.toDataURL('image/png'); a.download = 'wo-' + atual.id + '.png'; document.body.append(a); a.click(); a.remove();
    visor.width = antes[0]; visor.height = antes[1]; tela.desenhar(cam);
  });
  $('anterior').addEventListener('click', () => passar_(-1)); $('proximo').addEventListener('click', () => passar_(1));
  $('fechar').addEventListener('click', () => $('detalhe').classList.remove('aberto'));
  addEventListener('keydown', ev => {
    if (ev.target === $('busca')) return;
    if (ev.key === 'ArrowRight') passar_(1); else if (ev.key === 'ArrowLeft') passar_(-1); else if (ev.key === 'Escape') $('detalhe').classList.remove('aberto'); else return;
    ev.preventDefault();
  });

  const botoes = $('categorias');
  for (const [cat, titulo] of [['todas', 'Tudo'], ...CATEGORIAS]){
    const quantos = cat === 'todas' ? itens.length : itens.filter(e => e.cat === cat).length; if (!quantos) continue;
    const b = document.createElement('button'); b.type = 'button'; b.textContent = titulo; const s = document.createElement('small'); s.textContent = quantos; b.append(s);
    b.setAttribute('aria-pressed', String(cat === categoria));
    b.addEventListener('click', () => { categoria = cat; for (const o of botoes.children) o.setAttribute('aria-pressed', String(o === b)); listar(); scrollTo({top:0}); });
    botoes.append(b);
  }
  $('busca').addEventListener('input', listar);
  new ResizeObserver(ajustar).observe(visor);
  /* a barra de categorias muda de altura com a largura da janela: o painel do modelo fica logo abaixo dela */
  const barra = document.querySelector('.barra');
  new ResizeObserver(() => document.documentElement.style.setProperty('--topo', Math.ceil(barra.getBoundingClientRect().height + 6) + 'px')).observe(barra);

  listar();
  const pedido = itens.find(e => e.id === location.hash.slice(1));
  if (itens.length) abrir(pedido || visiveis[0], !!pedido);
  let ultimo = 0;
  const laco = t => { const dt = Math.min(.05, (t - ultimo) / 1000 || 0); ultimo = t; if (girando && atual && !dedos.size){ cam.giro += dt * .6; tela.desenhar(cam); } requestAnimationFrame(laco); };
  requestAnimationFrame(laco);

  window.Acervo = {itens, falhas, abrir:id => { const e = itens.find(i => i.id === id); if (e) abrir(e, true); return !!e; }, cam};
})();
