<p align="center">
  <img src="assets/banner.svg" alt="Mini Arcade" width="100%">
</p>

<p align="center">
  Uma coleção de joguinhos retrô que roda direto no navegador, sem framework, sem build e sem dependências.<br>
  Projeto de estudo pessoal: cada jogo novo é um pretexto para aprender uma coisa nova.
</p>

---

## Jogos

| Jogo | Como jogar | Arquivo | O que ele ensinou |
|:-:|---|---|---|
| <img src="assets/cobrinha.svg" width="88" alt="Cobrinha"><br>**Cobrinha** | Setas ou WASD · deslizar o dedo · D-pad | [`cobrinha.js`](js/games/cobrinha.js) | Grade, loop com `setTimeout`, fila de comandos, recorde no `localStorage` |
| <img src="assets/pong.svg" width="88" alt="Pong"><br>**Pong** | Setas ou W/S · arrastar o dedo · ▲ ▼ | [`pong.js`](js/games/pong.js) | Loop com `requestAnimationFrame`, tempo delta, colisão, IA simples |
| <img src="assets/velha.svg" width="88" alt="Jogo da Velha"><br>**Jogo da Velha** | Clique ou toque nas casas · 3 níveis · alterna quem começa | [`velha.js`](js/games/velha.js) | Recursão, minimax com poda alfa-beta, árvore de decisão, IA imbatível × IA que erra de propósito |
| <img src="assets/memoria.svg" width="88" alt="Memória"><br>**Memória** | Clique ou toque nas cartas · 7 pares | [`memoria.js`](js/games/memoria.js) | Virar carta em 3D com CSS, sprites de cartas, comparar pares, estado do tabuleiro |
| <img src="assets/breakout.svg" width="88" alt="Breakout"><br>**Breakout** | Setas ou A/D · arrastar o dedo · ◀ ● ▶ · Espaço lança e pausa | [`breakout.js`](js/games/breakout.js) | Colisão círculo × retângulo, subpassos contra o "efeito túnel", fases geradas por código, power-ups com temporizador, várias bolas |
| <img src="assets/campominado.svg" width="88" alt="Campo Minado"><br>**Campo Minado** | Clique ou toque · botão direito ou modo ⚑ para bandeira · 3 níveis | [`campominado.js`](js/games/campominado.js) | _Flood fill_ com pilha, minas sorteadas só no 1º clique, contagem de vizinhas, cronômetro e recorde por nível |
| <img src="assets/2048.svg" width="88" alt="2048"><br>**2048** | Setas ou WASD · deslizar o dedo · D-pad | [`2048.js`](js/games/2048.js) | Deslizar e fundir uma linha, uma função só para as 4 direções, peça nova em casa vazia, fim de jogo por falta de jogadas |
| <img src="assets/flappy.svg" width="88" alt="Flappy"><br>**Flappy** | Espaço, ↑ ou toque para bater as asas | [`flappy.js`](js/games/flappy.js) | Gravidade e impulso (a velocidade vertical muda a cada quadro), obstáculos gerados por código, moedas e power-ups |
| <img src="assets/dino.svg" width="88" alt="Dino Runner"><br>**Dino Runner** | Espaço ou ↑ pula (segure = mais alto) · ↓ agacha · toque na tela, ou botões PULAR e AGACHAR · P pausa · L loja · C continua | [`dino.js`](js/games/dino.js) | Colisão com caixa menor que o sprite, obstáculos em 3 alturas, buracos, dia e noite pela pontuação, pulo variável, loja de upgrades salva no `localStorage` |
| <img src="assets/invaders.svg" width="88" alt="Space Invaders"><br>**Space Invaders** | Setas ou A/D movem · Espaço atira · arrastar o dedo ou ◀ FOGO ▶ · P pausa | [`invaders.js`](js/games/invaders.js) | Sprites com 2 quadros de animação, formação que acelera, bunkers que se desgastam célula a célula, tiros em subpassos, cache de sprites no canvas |
| <img src="assets/tetris.svg" width="88" alt="Tetris"><br>**Tetris** | ← → move · ↑ ou X gira · Z gira ao contrário · ↓ desce · Espaço queda · C ou Shift guarda · P pausa · botões na tela no celular | [`tetris.js`](js/games/tetris.js) | Rotação de matrizes, _wall kick_, detecção de linhas completas, sorteio em "saco de 7" |
| <img src="assets/em-breve.svg" width="88" alt="Em breve"><br>_Próximo jogo_ | — | — | — |

### Power-ups do Breakout

Cada tijolo destruído tem 22% de chance de soltar uma cápsula. Pegue com a raquete (+50 pontos).

| Letra | Nome | Efeito |
|:-:|---|---|
| **L** | Larga | Raquete maior por 10 s |
| **M** | Multibola | A bola vira três (até 6 em jogo) |
| **D** | Devagar | Bola 35% mais lenta por 8 s |
| **C** | Cola | A bola gruda na raquete por 12 s; lance de novo com Espaço ou ● |
| **V** | Vida | +1 vida (máximo 5), o mais raro |

Tijolos com moldura aguentam 2 batidas. Limpar a fase vale +100 pontos, e a próxima vem com mais linhas e bola mais rápida.

### Dino Runner: itens e loja

Cápsulas aparecem depois de alguns obstáculos. Pegue encostando nelas.

| Letra | Nome | Efeito |
|:-:|---|---|
| **E** | Escudo | Absorve uma batida (guarda até 3) |
| **T** | Turbo | 4 s correndo mais rápido, atravessando e destruindo obstáculos |
| **B** | Bomba | Destrói todos os obstáculos que estão na tela |

Os **ossos** pegos na corrida ficam salvos e compram upgrades na **Loja** (tecla L ou botão LOJA, antes de começar ou depois de perder). Se perder, dá para **continuar** uma vez por corrida por 10 ossos (tecla C).

| Upgrade | Níveis | Custo por nível (ossos) | Efeito |
|---|:-:|---|---|
| Pulo alto | 3 | 8 · 16 · 28 | +6% de altura por nível |
| Escudo inicial | 2 | 15 · 30 | Começa a corrida com escudo |
| Ímã de ossos | 3 | 6 · 12 · 20 | Puxa os ossos de mais longe |
| Pulo duplo | 1 | 40 | Um pulo extra no ar |
| Reflexo | 3 | 10 · 20 · 30 | O jogo acelera mais devagar |
| Ossos em dobro | 1 | 50 | Cada osso vale 2 |

A cada 300 pontos o jogo alterna entre dia e noite; à noite caem meteoros, e a partir de 120 pontos aparecem buracos no chão.

### Space Invaders: pontos

| Invasor | Pontos |
|:-:|:-:|
| Lula (fileira de cima) | 30 |
| Caranguejo (2 fileiras do meio) | 20 |
| Polvo (2 fileiras de baixo) | 10 |
| OVNI (passa por cima de vez em quando) | 50, 100, 150 ou 300 |

Você tem 3 vidas e ganha uma extra a cada 1500 pontos (máximo 5). Só existe um tiro seu na tela por vez. Se a formação chegar até a sua altura, o jogo acaba na hora. A cada onda os invasores começam mais baixo, andam mais rápido e atiram mais.

<!-- NOVO JOGO: copie uma linha da tabela acima, troque o ícone (assets/), o nome, os controles, o arquivo e o aprendizado. -->

## Como rodar

Não tem instalação. Abra o `index.html` no navegador e pronto.

Se preferir um servidor local (útil para testar no celular, na mesma rede Wi-Fi):

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

> A fonte pixel (**Press Start 2P**) vem do Google Fonts. Sem internet, o jogo funciona normalmente e usa `Courier New` no lugar.

## Estrutura do projeto

```
mini-arcade/
├── index.html            # esqueleto da página e ordem de carregamento dos scripts
├── README.md
├── assets/               # imagens SVG usadas neste README
├── css/
│   └── style.css         # temas (variáveis CSS), layout, botões, D-pad
└── js/
    ├── main.js           # lista JOGOS[], menu, rotas (#hash) e troca de tema
    ├── sound.js          # bip(): sons retrô com Web Audio
    ├── sprites.js        # SPRITES{} em texto + sprite(): vira SVG pixel art
    └── games/
        ├── cobrinha.js   # iniciarCobrinha(palco)
        ├── pong.js       # iniciarPong(palco)
        ├── velha.js      # iniciarVelha(palco) + IA minimax
        ├── memoria.js    # iniciarMemoria(palco)
        ├── breakout.js   # iniciarBreakout(palco) + power-ups
        ├── campominado.js # iniciarCampoMinado(palco) + flood fill
        ├── 2048.js       # iniciar2048(palco)
        ├── flappy.js     # iniciarFlappy(palco)
        ├── dino.js       # iniciarDino(palco) + itens e loja
        ├── invaders.js   # iniciarInvaders(palco) + bunkers destrutíveis
        └── tetris.js     # iniciarTetris(palco) + rotação e linhas
```

## Como é construído

<p align="center">
  <img src="assets/arquitetura.svg" alt="Diagrama: index.html carrega main.js, que inicia cada jogo; os jogos usam sound.js, sprites.js e style.css" width="760">
</p>

### Tecnologias

| Peça | Para que serve aqui |
|---|---|
| **HTML5** | Uma única página; o menu e o jogo são duas `<section>` que alternam o atributo `hidden` |
| **CSS3** | Variáveis CSS para os temas, `grid` no menu, `@media (pointer: coarse)` para mostrar o D-pad só no celular, efeito CRT com `repeating-linear-gradient` |
| **JavaScript (ES6+)** | Sem módulos e sem bibliotecas: scripts comuns carregados em ordem |
| **Canvas 2D** | Desenho dos jogos (`fillRect`, texto, transparência) |
| **SVG gerado por código** | Os ícones do menu são montados a partir de sprites escritos em texto |
| **Web Audio API** | Sons de 8 bits com um oscilador (`square`, `sawtooth`) |
| **Pointer Events** | Mouse, toque e caneta com o mesmo código (arrastar, deslizar, segurar botão) |
| **localStorage** | Tema escolhido e recordes, sempre dentro de `try/catch` |

### A ideia central: o contrato do jogo

O `main.js` não sabe nada sobre os jogos. Ele só conhece esta regra:

> Todo jogo é uma função `iniciarXxx(palco)` que **monta o próprio HTML dentro de `palco`** e **devolve uma função de limpeza**.

```js
function iniciarMeuJogo(palco) {
  palco.innerHTML = `...`;          // 1. monta a tela
  // ... lógica, eventos, loop ...
  return () => {                    // 2. devolve a limpeza
    // cancela timers e remove os listeners
  };
}
```

Quando o jogador volta ao menu, o `rotear()` chama essa limpeza. Sem isso, o loop e os eventos do jogo anterior continuariam rodando em segundo plano.

### Rotas com `#hash`

Clicar num cartucho só faz `location.hash = "pong"`. O evento `hashchange` dispara o `rotear()`, que acha o jogo na lista `JOGOS`, limpa o anterior e inicia o novo. Isso dá botão voltar do navegador e link direto para cada jogo (`index.html#pong`) sem nenhuma biblioteca de rotas.

### Sprites em texto

Cada sprite é uma lista de strings; cada caractere é um pixel:

```js
pong: [
  ".##.........",
  ".##..xx.....",   // "#" = cor principal · "x" = destaque · "." = vazio
  ".##......##.",
  // ...
]
```

A função `sprite("pong", 3)` transforma isso em um `<svg>` com um `<rect>` por pixel, usando as cores do tema atual. Por isso os ícones trocam de cor junto com o tema claro/escuro.

### Temas

Todas as cores vivem em variáveis CSS (`--accent`, `--screen`, `--food`...) no `:root`. O tema escuro é neon; o claro usa a paleta verde de Game Boy. Os jogos leem as cores com `getComputedStyle` na hora de desenhar, então mudar o tema muda o jogo sem recarregar. O `main.js` avisa os jogos com o evento `tema`.

## Como adicionar um novo jogo

1. **Crie o arquivo** `js/games/meujogo.js` com a função `iniciarMeuJogo(palco)` (veja o contrato acima). Use o Pong ou a Cobrinha como molde.
2. **Desenhe o ícone** em `js/sprites.js`, dentro de `SPRITES`, com caracteres.
3. **Registre na lista** `JOGOS` do `js/main.js` (troque um cartucho "EM BREVE" ou adicione um novo):

   ```js
   {
     id: "meujogo",
     nome: "MEU JOGO",
     icone: sprite("meujogo", 3),
     desc: "Uma frase curta.",
     iniciar: iniciarMeuJogo,
   },
   ```
4. **Carregue o script** no `index.html`, **antes** do `main.js` (ele precisa da função já definida):

   ```html
   <script src="js/games/meujogo.js"></script>
   <script src="js/main.js"></script>
   ```
5. **Atualize este README:** a tabela de jogos, o roadmap e a seção de aprendizados.

### Checklist de um bom jogo

- [ ] Devolve a função de limpeza (timers, `requestAnimationFrame`, listeners de `document` e `window`)
- [ ] Funciona com teclado **e** com toque
- [ ] Usa `cor("--accent")` e companhia, nada de cores fixas
- [ ] Redesenha no evento `tema` (ou desenha todo quadro)
- [ ] Pausa com **P** (o Espaço pode estar ocupado: pular, atirar...) e reinicia sem recarregar a página
- [ ] Guarda o recorde em `localStorage` com a chave `arcade:<id>`

## Roadmap

A ordem é livre; o que eu estiver com vontade de aprender no momento.

- [x] Cobrinha
- [x] Pong
- [x] Jogo da Velha (com IA minimax)
- [x] Memória (7 pares)
- [x] Breakout (com power-ups)
- [x] Campo Minado
- [x] 2048
- [x] Flappy
- [x] Dino Runner
- [x] Space Invaders (com bunkers e ondas)
- [x] Tetris
- [ ] Futebol estilo Nokia (inspirado no _Soccer League_)
- [ ] Corrida de carro desviando de obstáculos

## O que estou aprendendo

Este projeto é de estudo pessoal, então o objetivo não é só terminar os jogos, é entender o que cada um ensina. Esta seção cresce junto com o projeto.

**Fundamentos de jogos**
- O que é um _game loop_ e as duas formas de fazer: passos a intervalos fixos (`setTimeout`, na Cobrinha) e quadro a quadro (`requestAnimationFrame`, no Pong)
- Tempo delta: mover as coisas por segundo, e não por quadro, para o jogo andar igual em qualquer tela
- Máquina de estados simples: `pronto → jogando → pausado → fim`
- Colisão com retângulos, ângulo de rebote e aumento gradual de dificuldade
- Uma IA "burra de propósito" (atraso e erro de mira) para o jogo ser vencível
- Minimax: testar todas as jogadas até o fim, dar uma nota a cada final (positiva para a IA, negativa para o humano) e escolher o melhor caminho assumindo que o adversário joga bem
- Poda alfa-beta: ignorar ramos que não mudam o resultado e ver, pelo contador na tela, quantas posições isso economiza
- Níveis de dificuldade misturando jogadas aleatórias com minimax
- Colisão círculo × retângulo: achar o ponto do tijolo mais perto da bola e, pela menor sobreposição, decidir se o rebote é horizontal ou vertical
- Subpassos: dividir o movimento da bola em passos de até 4 px para ela não atravessar um tijolo quando está rápida (o "efeito túnel")
- Ângulo de rebote pela posição em que a bola toca a raquete, com aceleração gradual
- Power-ups: objetos que caem, efeitos com temporizador em segundos e várias bolas ao mesmo tempo num array
- Gerar fases por código: linhas a mais, tijolos duros e buracos na parede conforme o número da fase

- _Flood fill_: abrir uma casa vazia e espalhar pelos vizinhos usando uma pilha em vez de recursão
- Gerar o tabuleiro só no primeiro clique, para o jogador nunca perder de cara
- Contar vizinhos numa grade (os 8 em volta, cuidando das bordas)
- Guardar recordes por nível num objeto JSON no `localStorage`
- Deslizar e fundir uma linha: tirar os zeros, juntar pares iguais (cada peça só funde uma vez) e completar com zeros
- Ordenar os índices de cada linha pela direção do movimento, para uma única função servir às 4 direções (sem rotacionar a matriz)
- Detectar fim de jogo: tabuleiro cheio e nenhum vizinho igual
- Gravidade e impulso: a velocidade vertical aumenta a cada quadro e é trocada quando o jogador toca (Flappy e o pulo do Dino)
- Colisão "justa": a caixa de colisão é menor que o sprite, e muda quando o dinossauro agacha
- Pulo variável (segurar o botão = pulo mais alto) e _buffer_ de pulo (aperto um pouco antes de tocar o chão ainda vale)
- Dificuldade pela pontuação e ciclo dia/noite com transição suave (interpolação entre dois valores)
- Economia do jogo: moeda (ossos) e upgrades que continuam entre partidas, salvos como JSON no `localStorage`
- Animação por quadros de sprite: cada invasor tem 2 desenhos que alternam a cada passo da formação
- Formação que acelera: o intervalo entre os passos depende de quantos invasores ainda estão vivos
- Bunkers destrutíveis: uma grade de células onde o tiro apaga um círculo com borda irregular, e os invasores também comem o bunker quando chegam nele
- Só o invasor mais baixo de cada coluna pode atirar, e às vezes ele mira na nave
- Tiros em subpassos de 2 px (o mesmo truque do Breakout) para nada ser atravessado

- Rotação de matrizes e detecção de linhas completas (Tetris)
- "Saco de 7": embaralhar as 7 peças para nenhuma demorar demais a aparecer
- _Wall kick_ e peça sombra: girar encostado na parede e mostrar onde ela vai cair

**JavaScript**
- Funções que guardam estado (closures) e devolvem uma função de limpeza
- Por que remover `addEventListener` ao sair de uma tela
- Organizar um projeto sem framework: separar menu, jogos e utilidades
- Remover itens de uma lista com `filter()` em vez de mexer no array enquanto ele é percorrido
- Guardar dados no navegador com segurança (`try/catch` em volta do `localStorage`)
- Recursão com "testa e desfaz" (backtracking) em cima do tabuleiro
- Testar a IA de forma exaustiva: simular todas as partidas possíveis para provar que ela nunca perde

**Web e interface**
- Canvas 2D e a diferença entre o tamanho interno e o tamanho no CSS
- Pointer Events e `touch-action: none` para jogar no celular
- Temas com variáveis CSS e `prefers-color-scheme`
- Gerar SVG por código (pixel art a partir de texto)
- Virar carta em 3D só com CSS: `perspective`, `transform-style: preserve-3d` e `backface-visibility: hidden` (frente e verso na mesma carta)
- Animação em passos com `steps()` para combinar com o visual retrô, e `prefers-reduced-motion` para quem não quer movimento
- Reaproveitar o gerador de sprites para as cartas (K, Q, J, Coringa, A, 2 e 3)
- Som sem arquivos de áudio, só com Web Audio
- Delegação de eventos: um único listener no tabuleiro e `closest()` para descobrir a casa clicada
- Pausar quando a aba some (`visibilitychange`) e soltar as teclas quando a janela perde o foco (`blur`), senão o dinossauro fica "agachado" para sempre
- Cache de sprites: desenhar cada sprite uma vez num canvas pequeno e só copiar com `drawImage` (55 invasores por quadro ficam leves)

**Para aprender nos próximos jogos**
- _(adicione aqui o que cada jogo novo te ensinar)_

## Ideias para depois

- Salvar o recorde também no Pong (contra a CPU, por exemplo, em vitórias seguidas)
- Som liga/desliga no menu
- Modo para dois jogadores no Pong
- Salvar o placar do Jogo da Velha no `localStorage`
- Jogo da Velha 4×4, onde o minimax precisa de limite de profundidade
- Breakout: fases desenhadas em texto, como os sprites (um caractere por tijolo)
- Breakout: power-up de laser e tijolos indestrutíveis
- Dino Runner: skins desbloqueáveis com ossos
- Space Invaders: chefe a cada 5 ondas, tiro duplo como power-up e invasores que mergulham
- Publicar com GitHub Pages

---

<p align="center">
  <sub>Feito com HTML, CSS e JavaScript · Gabriel Riguetto · © 2026 Mini Arcade</sub>
</p>

<!-- teste -->
