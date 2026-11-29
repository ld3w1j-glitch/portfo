/* AS SITUAÇÕES. É só aqui que se mexe para trocar um texto ou criar uma situação nova.
   As causas, os líderes e as hierarquias são os aprovados em jogo/historia/BASE-DA-HISTORIA.md.
   As frases e os acontecimentos são RASCUNHO, para você ajustar. Nada daqui é fato nem lugar real.

   Campos: fac (null = qualquer facção) · obj (objetivo) · cap (capítulo da história daquela facção; só aparece depois do anterior)
   c chamados · ab abertura · oq o que aconteceu · gan o que ganho · ac "Vou ..." · ped o que ele diz quando você aceita
   q quantidade ({n} no texto) · item (o que levar) · acha (o que buscar) · guardas (zumbis no caminho) · rivais (facção adversária) · marco (nome dos pontos)
   ondas (defesa) · dest (fala de quem recebe) · fim (agradecimento) · premio · pista (vai para o diário) · recruta (profissão) · escolha (o que fazer no fim)
   Objetivos: ferido, zumbis, entrega, tabuas, itens, toras, buscar, marcos, defender, confronto. Carregado antes de eventos.js. */
const SITUACOES = (() => {
  const lista = [];
  const poe = (id, fac, obj, titulo, mais) => lista.push({id, fac, obj, titulo, ...mais});

  /* ================================================ GUARDA DO MANDU — "Quem cuida da água, cuida de todos." */
  poe('mandu_cap1', 'mandu', 'buscar', 'A água turva', {cap:1, acha:'caderno', guardas:2,
    c:['Ei! Você anda bem? Preciso de você!', 'Psiu! É sobre a água!'],
    ab:'Um dos nossos poços amanheceu turvo. Quem vigiava anotava tudo num caderno, e o caderno ficou para trás.',
    oq:'O vigia correu quando os infectados apareceram. Sem o caderno, a Guarda não sabe quem tirou água naquela noite.',
    gan:'Quem traz resposta sobre poço sobe no conceito da Barqueira.', ac:'buscar o caderno do vigia', ped:'Segue a seta. Não molha o caderno e volta inteiro.',
    fim:'Olha isto… tem nome de quem não devia estar lá.', pista:'No caderno do vigia da Guarda há uma anotação: na noite em que o poço turvou, uma escolta dos Tropeiros passou por lá “com licença de cima”.'});
  poe('mandu_cap2', 'mandu', 'itens', 'Ferver para viver', {cap:2, item:'pano', q:5,
    c:['Você voltou! Preciso de pano!', 'Aqui! É para os filtros!'],
    ab:'Os filtros do posto acabaram. Sem pano limpo, a água sai como entrou, e já tem criança de barriga ruim.',
    oq:'Gastamos os últimos filtros depois do poço turvo. A Barqueira mandou refazer todos hoje.',
    gan:'Quem arruma filtro bebe com a gente.', ac:'juntar {n} panos', ped:'Pano tem pelo chão, em corpo, em tudo. Traz {n}.', fim:'Com isto a gente filtra a semana inteira.',
    premio:[{tipo:'agua', n:2}]});
  poe('mandu_cap3', 'mandu', 'marcos', 'Os poços fechados', {cap:3, q:3, marco:'o poço marcado',
    c:['Preciso de olhos de confiança.', 'Ei. É assunto da chave.'],
    ab:'Três poços foram trancados por ordem de cima, sem aviso. Quero saber se estão mesmo secos.',
    oq:'A guarda das chaves disse que secaram. Mas ninguém da linha de frente viu o fundo.',
    gan:'Se for verdade, eu fico quieto. Se não for, alguém precisa saber.', ac:'conferir os {n} poços', ped:'Vai em cada um. Olha o fundo e volta.', fim:'Cheios. Os três. Então por que trancaram?',
    pista:'Os três poços que a Guarda do Mandu declarou secos estão cheios. Alguém ganha com a água em falta.',
    escolha:[
      {t:'Contar só para quem pediu.', fala:'Isso fica entre nós, então. Obrigado por não gritar.'},
      {t:'Dizer que vai contar para quem passa sede.', fala:'Se fizer isso, tem gente grande que não vai gostar.', perde:true, pista:'Você avisou que os poços estão cheios. A Guarda do Mandu passou a desconfiar de você.'}]});
  poe('mandu_remo', 'mandu', 'buscar', 'O barril à deriva', {acha:'galao', guardas:1,
    c:['Ei! Uma mão aqui!', 'Você! Me ajuda!'],
    ab:'Um galão cheio ficou para trás quando a gente recuou. É água limpa de um dia inteiro.', oq:'Eram muitos infectados. Larguei o galão para correr.',
    gan:'Água dividida é água ganha.', ac:'trazer o galão', ped:'É pesado. Se a mochila não aguentar, ele conta assim mesmo: só traz.', premio:[{tipo:'agua', n:2}]});
  poe('mandu_cerco', 'mandu', 'defender', 'Cerco no poço', {ondas:2, q:2,
    c:['Eles estão vindo para o poço!', 'Socorro no poço!'],
    ab:'Se os infectados caírem no poço, a água está perdida para todo mundo. Fica comigo e segura.', oq:'O barulho do balde chamou um bando.',
    gan:'Quem defende água a Guarda não esquece.', ac:'defender o ponto', ped:'Não sai de perto. Vêm em levas.', fim:'A água está limpa. Você salvou muita gente hoje.'});

  /* ================================================ OS TROPEIROS — "Todo caminho tem um preço." */
  poe('tropeiros_cap1', 'tropeiros', 'entrega', 'O preço novo', {cap:1,
    c:['Freguês! Um serviço!', 'Ô, ligeiro! Vem cá!'],
    ab:'Tenho um pacote com a tabela de preços nova. Precisa chegar na outra ponta antes da próxima troca.', oq:'A ordem mudou o preço da água de um dia para o outro.',
    gan:'Serviço bem feito vira crédito comigo.', ac:'levar a tabela', ped:'Segue a seta. Não abre.', dest:'Preço novo? … Quem mandou subir tanto a água?',
    pista:'O preço da água dos Tropeiros subiu de uma noite para a outra, sem a água ter acabado.'});
  poe('tropeiros_cap2', 'tropeiros', 'buscar', 'O caderno do Madrinheiro', {cap:2, acha:'caderno', guardas:3,
    c:['Preciso de alguém de fora para isto.', 'Psiu. Serviço discreto.'],
    ab:'Uma tropa sumiu levando um dos cadernos de contas. Se cair na mão errada, acaba o comércio.', oq:'A escolta foi atacada. O caderno ficou com a carga.',
    gan:'Dívida grande a meu favor… quer dizer, a seu favor.', ac:'recuperar o caderno', ped:'Traz fechado. Fechado, ouviu?', fim:'Você não abriu… abriu?',
    pista:'Um caderno dos Tropeiros registra pagamentos mensais de duas facções rivais para a mesma conta, marcada só com um desenho de rede de dormir.',
    escolha:[
      {t:'Devolver sem ter lido.', fala:'Bom. Assim todo mundo dorme.'},
      {t:'Copiar uma página antes de entregar.', fala:'Está faltando poeira numa página… deixa pra lá.', guarda:true, pista:'Na página copiada: “pouso” aparece como nome de uma conta, não de um lugar.'}]});
  poe('tropeiros_cap3', 'tropeiros', 'confronto', 'A rota cortada', {cap:3, rivais:'asfalto', q:2,
    c:['Cortaram a rota!', 'Preciso de braço!'],
    ab:'Os cobradores do Asfalto tomaram nosso ponto de parada. Sem ele a tropa não passa.', oq:'Chegaram cobrando pedágio em estrada que nunca foi deles.',
    gan:'Quem limpa rota ganha passagem a vida toda.', ac:'tirar os {n} cobradores do ponto', ped:'Eu fico aqui. Boa sorte, e cuidado: eles não conversam muito.', fim:'Estranho… eles disseram que alguém avisou onde a gente ia parar.',
    pista:'Os cobradores do Asfalto sabiam o horário da tropa. Só os guarda-livros dos Tropeiros tinham essa informação.'});
  poe('tropeiros_troca', 'tropeiros', 'itens', 'Carga incompleta', {item:'sucata', q:4,
    c:['Tem sucata sobrando?', 'Freguês, bora negociar!'],
    ab:'Prometi uma carga de ferro e está faltando. Tropeiro não entrega pela metade.', oq:'Uma das mulas, quer dizer, um dos carrinhos quebrou no caminho.',
    gan:'Eu pago em comida.', ac:'juntar {n} pedaços de sucata', ped:'Sucata de qualquer tipo. Traz {n}.', premio:[{tipo:'lata', n:2}, {tipo:'cafe', n:1}]});
  poe('tropeiros_ronda', 'tropeiros', 'marcos', 'Marcas da trilha', {q:3, marco:'a marca da trilha',
    c:['Sabe andar sem fazer barulho?', 'Preciso de um batedor!'],
    ab:'A próxima tropa só sai se as marcas da trilha ainda estiverem lá.', oq:'Ouvi dizer que alguém está trocando as marcas de lugar.',
    gan:'Mapa de rota vale mais que munição.', ac:'conferir as {n} marcas', ped:'Chega perto de cada uma e olha bem.', premio:[{tipo:'mapa', n:1}]});

  /* ================================================ DONOS DO ASFALTO — "Passou, pagou." */
  poe('asfalto_cap1', 'asfalto', 'buscar', 'Motor parado', {cap:1, acha:'peca', guardas:2,
    c:['Ô! Entende de motor?', 'Para aí. Quer trabalhar?'],
    ab:'O caminhão do comboio parou. Sem a peça, não chega remédio em lugar nenhum esta semana.', oq:'A peça de reserva ficou num carro abandonado cheio de infectado em volta.',
    gan:'O Graxa gosta de quem faz motor voltar a falar.', ac:'buscar a peça', ped:'É pesada. Segue a seta.', fim:'Agora ronca. Tá vendo? Sem a gente nada anda.', premio:[{tipo:'sucata', n:2}]});
  poe('asfalto_cap2', 'asfalto', 'entrega', 'Combustível marcado', {cap:2,
    c:['Preciso de um portador!', 'Ei, serviço rápido!'],
    ab:'Leva este papel para o dono do posto. É a conta do combustível do mês.', oq:'Mês que vem o comboio muda de rota.',
    gan:'Quem leva recado direito passa sem pagar uma vez.', ac:'levar a conta do posto', ped:'Direto. Sem parar.', dest:'Metade disto vai pra serra? Isso é ordem do Graxa? Esquece que eu falei.',
    pista:'Os Donos do Asfalto mandam parte do combustível para a Irmandade da Serra, a facção que dizem combater.'});
  poe('asfalto_cap3', 'asfalto', 'confronto', 'Posto sitiado', {cap:3, rivais:'serra', q:2,
    c:['A Serra desceu!', 'Cobertura aqui!'],
    ab:'Gente da Serra veio para queimar nosso posto. Se queimar, a região para.', oq:'Eles querem fechar a estrada de vez.',
    gan:'Defende o posto e eu falo com o Graxa em pessoa.', ac:'derrubar os {n} da Serra', ped:'Eu cubro o tanque. Vai.', fim:'Engraçado: nunca atacaram o tanque grande. Só fazem barulho.',
    pista:'Em todo ataque da Serra ao Asfalto, o tanque principal é poupado. Parece briga com limite combinado.'});
  poe('asfalto_pneu', 'asfalto', 'itens', 'Fita e remendo', {item:'fita', q:3,
    c:['Tem fita aí?', 'Emergência de oficina!'],
    ab:'Mangueira furada no gerador. Sem fita, o posto fica no escuro.', oq:'O gerador é velho, tudo vaza.', gan:'Pago em bebida gelada. Quase gelada.',
    ac:'arrumar {n} rolos de fita', ped:'Procura no chão e nos corpos. Traz {n}.', premio:[{tipo:'refri', n:3}]});
  poe('asfalto_pedagio', 'asfalto', 'defender', 'Segura o posto', {ondas:2, q:3,
    c:['Vem muito infectado!', 'Segura comigo!'],
    ab:'O barulho do gerador juntou um bando. Se passarem da bomba, perdemos tudo.', oq:'Ligaram o gerador sem tapar o barulho.', gan:'Quem sua pelo posto não paga pedágio.',
    ac:'segurar o posto', ped:'Não arreda. Vêm em duas levas.', premio:[{tipo:'sucata', n:2}, {tipo:'fita', n:1}]});

  /* ================================================ IRMANDADE DA SERRA — "Daqui ninguém sai sozinho." */
  poe('serra_cap1', 'serra', 'toras', 'A porteira', {cap:1, q:2,
    c:['Parado! … Sabe cortar madeira?', 'Você aí. Preciso de tronco.'],
    ab:'A porteira da passagem rachou. Se cair, qualquer um entra com a doença junto.', oq:'Bateram nela a noite inteira. De fora.',
    gan:'Quem ajuda a fechar a serra pode dormir dentro dela.', ac:'trazer {n} toras', ped:'Derruba árvore, traz as toras e larga aqui perto de mim.', fim:'Porteira nova. Hoje ninguém passa.',
    pista:'As marcas na porteira da Serra são de mãos pequenas e de ferramenta: não eram só infectados que batiam.'});
  poe('serra_cap2', 'serra', 'buscar', 'A carta de quem quis sair', {cap:2, acha:'carta', guardas:2,
    c:['Preciso de alguém que não seja da Irmandade.', 'Em segredo.'],
    ab:'Um batedor sumiu. Deixou uma carta escondida. Não posso ser visto pegando.', oq:'Ele dizia que ia embora. Aqui ninguém vai embora.',
    gan:'Minha dívida, que vale mais que brasão.', ac:'achar a carta', ped:'Traz sem mostrar a ninguém.',
    pista:'Carta de um batedor da Serra: “o Velho do Alto desce de noite. Vi ele voltar com combustível. Quem pergunta não desce mais.”',
    escolha:[
      {t:'Entregar a carta a quem pediu.', fala:'Vou queimar depois de ler. Você não viu nada.'},
      {t:'Dizer que a carta fica com você.', fala:'Então guarda bem. Se acharem com você, eu não te conheço.', guarda:true, pista:'A carta do batedor ficou com você: é uma prova de que o Velho do Alto negocia com quem jura combater.'}]});
  poe('serra_cap3', 'serra', 'marcos', 'Postos de vigia', {cap:3, q:4, marco:'o posto de vigia',
    c:['A serra precisa de ronda.', 'Quer provar que é de confiança?'],
    ab:'Quatro postos deixaram de responder. Passa em cada um e confere.', oq:'Sem sinal desde a noite em que o combustível chegou.',
    gan:'Conselho eu não dou. Passagem eu dou.', ac:'passar pelos {n} postos', ped:'Um por um. Não pula nenhum.', fim:'Todos tirados de serviço por ordem do alto. Então a passagem ficou aberta de propósito.',
    pista:'Numa mesma noite, quatro vigias da Serra receberam ordem para sair: alguém passou pela passagem “fechada” sem ser visto.'});
  poe('serra_armadilha', 'serra', 'itens', 'Fio na mata', {item:'corda', q:2,
    c:['Preciso de corda.', 'Tem corda contigo?'],
    ab:'A linha de alarme arrebentou. Sem ela, o inimigo chega calado.', oq:'Um bicho, ou um infectado, passou no meio.', gan:'Ensino a andar sem ser ouvido. Um dia.',
    ac:'trazer {n} rolos de corda', ped:'Rolo de corda. Se não achar, faz com pano.', premio:[{tipo:'pregos', n:3}, {tipo:'corda', n:1}]});
  poe('serra_cacada', 'serra', 'zumbis', 'Limpar a trilha', {q:4,
    c:['Tem coisa na trilha!', 'Silêncio… vem cá.'],
    ab:'Um bando parou na trilha. Tiro chama mais. Tem que ser no braço, com calma.', oq:'Desceram atrás de barulho.', gan:'Caçada limpa conta muito aqui.',
    ac:'acabar com os {n} infectados', ped:'Um de cada vez. Eu observo.'});

  /* ================================================ SAFRA NEGRA — "Plantamos hoje o que vocês vão pedir amanhã." */
  poe('safra_cap1', 'safra', 'itens', 'Sementes de volta', {cap:1, item:'sementes', q:3,
    c:['Está com fome? Então me ouça.', 'Ei! Semente! Viu semente?'],
    ab:'Perdemos sementes na última mudança. Cada saquinho é comida de um mês no ano que vem.', oq:'Derrubaram a sacaria na correria.',
    gan:'Quem traz semente come da colheita.', ac:'recuperar {n} saquinhos de sementes', ped:'Traz {n}. Sem abrir e sem comer.', fim:'A Semeadora vai saber que você não comeu nenhuma.', premio:[{tipo:'fruta', n:3}]});
  poe('safra_cap2', 'safra', 'buscar', 'O depósito lacrado', {cap:2, acha:'caixa', guardas:3,
    c:['Serviço de confiança.', 'Preciso de uma coisa buscada.'],
    ab:'Uma caixa lacrada do depósito ficou para fora. Só o guardião das sementes pode abrir.', oq:'A caixa tem um carimbo que não é da Safra.',
    gan:'Quem traz lacrado ganha lugar à mesa.', ac:'trazer a caixa lacrada', ped:'Lacrada.', fim:'O lacre está inteiro. Bom para você.',
    pista:'Uma caixa de sementes da Safra tinha um segundo carimbo: o mesmo desenho de rede de dormir que aparece nas contas dos Tropeiros.'});
  poe('safra_cap3', 'safra', 'entrega', 'A ordem da fome', {cap:3,
    c:['Leve este recado.', 'Rápido, antes que escureça.'],
    ab:'É a lista de quem recebe comida este mês. E de quem não recebe.', oq:'A Semeadora decidiu parar a entrega para um grupo inteiro.',
    gan:'Mensageiro bom não pergunta.', ac:'levar a lista', ped:'Não lê.', dest:'Cortar a comida da Guarda justo agora? Isso quebra o trato… que trato? Não falei nada.',
    pista:'Um capataz da Safra falou num “trato” que a fome não pode quebrar. A comida é usada para segurar alguém no acordo.'});
  poe('safra_horta', 'safra', 'defender', 'A horta cercada', {ondas:2, q:2,
    c:['Vão pisar na plantação!', 'Segura a cerca!'],
    ab:'Se passarem, perdemos a safra.', oq:'O cheiro da terra molhada trouxe um bando.', gan:'Um prato por dia, enquanto durar.',
    ac:'defender a horta', ped:'Fica na cerca.', premio:[{tipo:'fruta', n:2}, {tipo:'pao', n:2}]});
  poe('safra_estufa', 'safra', 'tabuas', 'Telhado da estufa', {q:5,
    c:['Preciso de tábua!', 'A chuva vem aí!'],
    ab:'A estufa abriu no vento. Sem fechar, as mudas morrem hoje à noite.', oq:'Telhado velho.', gan:'Muda salva é comida salva.',
    ac:'trazer {n} tábuas', ped:'Pega nas pilhas ou lasca de tora.', premio:[{tipo:'sementes', n:2}, {tipo:'lata', n:1}]});

  /* ================================================ VIRA-LATAS DO JARDIM — "A rua ensinou." (nunca foram chamados ao Conselho) */
  poe('vira_cap1', 'viralatas', 'marcos', 'Os atalhos', {cap:1, q:3, marco:'o atalho',
    c:['Ei! Você conhece o bairro?', 'Chega mais, rapidão!'],
    ab:'A gente marca os atalhos para ninguém ficar encurralado. Passa em três e vê se ainda dá.', oq:'Semana passada o Juca ficou preso num que fechou.',
    gan:'Quem conhece atalho é quase da rua.', ac:'testar os {n} atalhos', ped:'Vai lá. Se não voltar, a gente finge que não te conhece.', fim:'Boa! Agora você sabe por onde a gente some.'});
  poe('vira_cap2', 'viralatas', 'buscar', 'O gravador', {cap:2, acha:'gravador', guardas:2,
    c:['Achamos uma parada estranha!', 'Psiu! Segredo da quadra!'],
    ab:'Um corredor nosso escondeu um gravador. Disse que tem voz de gente grande combinando coisa.', oq:'Ele ouviu uma reunião de noite e saiu correndo.',
    gan:'A Faísca vai querer te conhecer.', ac:'buscar o gravador', ped:'Traz sem apertar nada!', fim:'Escuta… são cinco vozes. Cinco.',
    pista:'No gravador: cinco vozes combinam “até onde a briga vai este mês”. Ninguém cita os Vira-Latas: eles não foram chamados.'});
  poe('vira_cap3', 'viralatas', 'confronto', 'Cobrança na quadra', {cap:3, rivais:'asfalto', q:2,
    c:['Vieram cobrar da gente!', 'Ajuda aqui!'],
    ab:'Os cobradores acharam a quadra. Disseram que bairro também paga.', oq:'Alguém entregou onde a gente fica.', gan:'Defendeu a quadra, é da quadra.',
    ac:'botar os {n} cobradores para correr', ped:'A gente cuida dos pequenos.', fim:'Eles falaram: “mandaram calar quem anda gravando”. Como sabiam?',
    pista:'Depois que o gravador apareceu, o Asfalto foi atrás dos Vira-Latas. Quem está no acordo ficou sabendo.',
    escolha:[
      {t:'“Fiquem por conta própria. Eu ajudo.”', fala:'É isso. A rua ensinou.'},
      {t:'“Vocês precisam de aliados de verdade.”', fala:'Aliado adulto some. Mas… vou falar com a Faísca.', pista:'Os Vira-Latas aceitaram pensar em alianças. Eles são os únicos que não devem nada ao acordo secreto.'}]});
  poe('vira_lanche', 'viralatas', 'itens', 'Lanche da molecada', {item:'refri', q:3,
    c:['Tem refri aí?', 'Moço! Moça! Tem lanche?'],
    ab:'Os pequenos não comem direito faz dois dias. Qualquer refri já anima.', oq:'A gente gastou tudo trocando por remédio.', gan:'A gente conta onde tem coisa boa.',
    ac:'trazer {n} latas de refrigerante', ped:'Lata fechada, hein!', premio:[{tipo:'pregos', n:2}, {tipo:'fita', n:2}]});
  poe('vira_barricada', 'viralatas', 'tabuas', 'Barricada da esquina', {q:4,
    c:['Ajuda a fechar a esquina!', 'Falta madeira!'],
    ab:'Se a esquina ficar aberta, vem bicho direto na quadra.', oq:'Um carro desgovernado quebrou a barricada.', gan:'Respeito na rua.',
    ac:'trazer {n} tábuas', ped:'Traz que a gente prega.'});

  /* ================================================ FORÇA MANTIQUEIRA (não é facção; está sem contato desde o silêncio) */
  poe('mant_cap1', 'mantiqueira', 'buscar', 'A última transmissão', {cap:1, acha:'gravador', guardas:3,
    c:['Civil! Preciso de apoio.', 'Aproxime-se com as mãos visíveis.'],
    ab:'Há uma fita com a última transmissão antes do silêncio. A equipe que a levava não voltou.', oq:'Perdemos contato no trajeto.',
    gan:'Registro seu apoio. Isso abre portas.', ac:'recuperar a fita', ped:'Não reproduza. Apenas traga.',
    pista:'A fita da Força Mantiqueira: antes do silêncio, a ordem de manter posição veio por um canal civil, não pelo comando.'});
  poe('mant_cap2', 'mantiqueira', 'marcos', 'Antenas', {cap:2, q:3, marco:'a antena',
    c:['Preciso verificar o sinal.', 'Apoio civil solicitado.'],
    ab:'Três antenas precisam ser conferidas. Se uma responder, ainda há alguém do outro lado.', oq:'Ouvimos estática com padrão.',
    gan:'Missão registrada.', ac:'conferir as {n} antenas', ped:'Um ponto de cada vez.', fim:'Uma delas foi desligada à mão.',
    pista:'Uma antena foi desligada de propósito. O silêncio no rádio pode não ter sido só falta de energia.'});

  /* ================================================ QUALQUER FACÇÃO */
  poe('geral_remedio', null, 'itens', 'Falta remédio', {item:'bandagem', q:2,
    c:['Tem bandagem?', 'Por favor, tenho gente ferida!'], ab:'Tem gente nossa sangrando e não sobrou nada.', oq:'Voltaram da ronda cortados.', gan:'Quem socorre os nossos é lembrado.',
    ac:'arrumar {n} bandagens', ped:'Se não achar, faz com pano (tecla K).'});
  poe('geral_sede', null, 'itens', 'Garganta seca', {item:'agua', q:2,
    c:['Água… tem água?', 'Ei! Uma garrafa que seja!'], ab:'Faz um dia que meu grupo não bebe direito.', oq:'O galão furou na corrida.', gan:'Água hoje é favor que não se esquece.',
    ac:'trazer {n} garrafas d’água', ped:'Eu espero aqui.'});
  poe('geral_fogueira', null, 'toras', 'Lenha para a noite', {q:1,
    c:['A noite vai ser fria!', 'Sabe cortar árvore?'], ab:'Sem fogo ninguém fecha o olho. Preciso de um tronco inteiro.', oq:'Acabou a lenha e eu estou sem machado.', gan:'Fogo dividido, noite salva.',
    ac:'trazer uma tora', ped:'Larga a tora aqui perto.', premio:[{tipo:'lata', n:1}]});
  poe('geral_mochileiro', null, 'buscar', 'A bolsa perdida', {acha:'caixa', guardas:1,
    c:['Perdi uma coisa!', 'Me ajuda a achar?'], ab:'Deixei uma caixa com as coisas da minha família para correr mais.', oq:'Era a caixa ou eu.', gan:'Te dou o que der.',
    ac:'achar a caixa', ped:'Segue a seta.', premio:[{tipo:'cafe', n:1}, {tipo:'bandagem', n:1}]});
  poe('geral_cerco', null, 'defender', 'Encurralado', {ondas:3, q:2,
    c:['Estão me cercando!', 'Não me deixa sozinho!'], ab:'Estou sem saída. Se você ficar, dá para aguentar.', oq:'Entrei no beco errado.', gan:'Minha vida. Serve?',
    ac:'ficar e lutar', ped:'Vêm em três levas!'});
  poe('geral_ronda', null, 'marcos', 'Ronda perdida', {q:2, marco:'o ponto da ronda',
    c:['Pode fazer a ronda por mim?', 'Ei! Torci o pé!'], ab:'Torci o pé e a ronda não pode parar. São só dois pontos.', oq:'Caí de uma mureta.', gan:'Falo bem de você.',
    ac:'fazer a ronda de {n} pontos', ped:'Olha com atenção em cada um.'});

  /* ================================================ RECRUTAMENTO: gente sem lado, com um ofício raro */
  poe('rec_medico', null, 'itens', 'A enfermeira sem material', {recruta:'medico', item:'bandagem', q:3, quem:'Sobrevivente · cuida de feridos',
    c:['Preciso de bandagem, e rápido!', 'Tem alguém ferido aqui!'], ab:'Eu cuidava de gente antes de tudo. Estou com um paciente e sem material.', oq:'Fui expulsa do último abrigo por gastar remédio com estranho.',
    gan:'Se você tiver um lugar seguro, eu vou com você.', ac:'trazer {n} bandagens', ped:'Corre. Ele não espera muito.', fim:'Salvou. Agora eu devo uma.'});
  poe('rec_engenheiro', null, 'toras', 'A ponte de tábuas', {recruta:'engenheiro', q:2, quem:'Sobrevivente · entende de obra',
    c:['Me arruma madeira e eu te mostro!', 'Sei construir. Falta tronco.'], ab:'Fiz obra a vida inteira. Quero erguer uma passagem para tirar uma família de um telhado.', oq:'A escada deles caiu.',
    gan:'Quem me ajuda a construir ganha um construtor.', ac:'trazer {n} toras', ped:'Larga as toras aqui.', fim:'Família no chão. Onde é a sua casa?'});
  poe('rec_mecanico', null, 'buscar', 'A caixa de ferramentas', {recruta:'mecanico', acha:'peca', guardas:3, quem:'Sobrevivente · mecânica de mão cheia',
    c:['Sem minhas ferramentas não sou ninguém!', 'Ei! Busca um negócio pra mim?'], ab:'Deixei minha melhor peça num carro lá adiante. Sem ela não conserto nada.', oq:'Vieram infectados no meio do serviço.',
    gan:'Traz e eu trabalho pra você.', ac:'buscar a peça', ped:'Segue a seta.', fim:'Perfeita. Fechado: sou da sua turma.'});
  poe('rec_radio', null, 'marcos', 'Procurando sinal', {recruta:'radio', q:3, marco:'o ponto de escuta', quem:'Sobrevivente · opera rádio',
    c:['Você anda rápido? Preciso de sinal!', 'Chiado… tem alguém chamando!'], ab:'Peguei um pedido de socorro, mas preciso escutar de três pontos para achar de onde vem.', oq:'O rádio é fraco.',
    gan:'Com um lugar seguro, eu monto uma estação.', ac:'levar o rádio aos {n} pontos', ped:'Fica parado um instante em cada um.', fim:'Achei! E já sei onde quero montar a antena: com você.'});
  poe('rec_agricultor', null, 'itens', 'Terra sem semente', {recruta:'agricultor', item:'sementes', q:2, quem:'Sobrevivente · sabe plantar',
    c:['Tem semente aí?', 'Terra boa e nada pra plantar!'], ab:'Sei plantar desde criança. Me falta o começo: semente.', oq:'A Safra levou tudo que eu tinha.',
    gan:'Onde eu planto, eu moro.', ac:'trazer {n} saquinhos de sementes', ped:'Qualquer semente serve.', fim:'Isso vira comida. Me leva contigo.'});
  poe('rec_professor', null, 'defender', 'A sala improvisada', {recruta:'professor', ondas:2, q:2, quem:'Sobrevivente · ensina quem quiser aprender',
    c:['As crianças estão lá dentro!', 'Me ajuda a segurar!'], ab:'Escondi umas crianças aqui perto e os infectados acharam. Segura comigo.', oq:'Uma delas tossiu na hora errada.',
    gan:'O que eu sei, eu ensino.', ac:'defender o esconderijo', ped:'Fica comigo!', fim:'Todas vivas. Escola precisa de um lugar. Posso ir pro seu?'});
  poe('rec_armeiro', null, 'itens', 'O velho das ferramentas', {recruta:'armeiro', item:'peca', q:1, nivelMinimo:4, quem:'Sobrevivente · velho calado',
    c:['Você aí. Sabe guardar segredo?', 'Chega perto. Falo baixo.'], ab:'Faz tempo que não confio em ninguém. Preciso de uma peça boa, e só conto o porquê depois.', oq:'Gente grande me procura pelo que eu sei fazer. Fugi de todos.',
    gan:'Se eu confiar em você, vou junto. O que eu consigo é pouco e caro.', ac:'arrumar uma peça de motor', ped:'Sem perguntar demais.', fim:'Cumpriu e não perguntou. Vou com você.'});

  return lista;
})();
