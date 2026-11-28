# Servidor das salas do multiplayer

Ele só junta os jogadores (até 4 por sala) e repassa as mensagens. Não calcula o jogo, não grava nada em disco
e não registra nomes.

## No seu computador
1. Dê dois cliques em `Ligar o servidor do multiplayer.bat` e deixe a janela aberta.
2. Abra a Cena única em duas janelas do navegador, lado a lado (janela escondida pausa o jogo).
3. Numa, "Criar sala"; na outra, escreva o código e "Entrar".

Testes: com o servidor ligado, `.venv\Scripts\python.exe testar_servidor.py`.

## Na internet (Railway), uma vez só
1. No projeto do Railway: **New → GitHub Repo → portfo** (o mesmo repositório do site).
2. No serviço novo, em **Settings → Source → Root Directory**, escreva `servidor-jogo`.
3. Em **Settings → Networking**, clique em **Generate Domain**.
4. Copie o endereço gerado. Ele vai em `js/multijogador.js`, na linha `SERVIDOR_NA_INTERNET`, trocando
   `https://` por `wss://`. Depois é publicar o site de novo.
5. Se o endereço do site mudar, crie no serviço a variável `ORIGENS` com o endereço novo.

Um serviço a mais conta no consumo do seu plano do Railway.