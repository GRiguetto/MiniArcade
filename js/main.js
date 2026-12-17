
// main.js
const JOGOS = [
  {
    id: "cobrinha",
    nome: "COBRINHA",
    icone: sprite("cobra", 6),
    desc: "Coma, cresça, não bata.",
    iniciar: iniciarCobrinha,
  },
  {
    id: "pong",
    nome: "PONG",
    icone: sprite("pong", 6),
    desc: "Rebata.",
    iniciar: iniciarPong,
  },
  {
    id: "velha",
    nome: "VELHA",
    icone: sprite("velha", 6),
    desc: "vença da IA minimax",
    iniciar: iniciarVelha,
  },
  {
    id: "memoria",
    nome: "MEMORIA",
    icone: sprite("memoria", 6),
    desc: "Ache os pares de cartas.",
    iniciar: iniciarMemoria,
  },
  {
    id: "breakout",
    nome: "BREAKOUT",
    icone: sprite("breakout", 6),
    desc: "Quebre os tijolos. Pegue power-ups.",
    iniciar: iniciarBreakout,
  },
  {
    id: "campominado",
    nome: "CAMPO MINADO",
    icone: sprite("campominado", 6),
    desc: "Abra as casas. Fuja das minas.",
    iniciar: iniciarCampoMinado,
  },
  {
    id: "2048",
    nome: "2048",
    icone: sprite("2048", 6),
    desc: "Junte os números até 2048.",
    iniciar: iniciar2048,
  },
  {
    id: "flappy",
    nome: "FLAPPY",
    icone: sprite("flappy", 6),
    desc: "Voe, pegue moedas e power-ups.",
    iniciar: iniciarFlappy,
  },
  {
    id: "dino",
    nome: "DINO",
    icone: sprite("dinoA", 6),
    desc: "Voe, pegue moedas e power-ups.",
    iniciar: iniciarDino,
  },
  {
    id: "invaders",
    nome: "INVADERS",
    icone: sprite("invasorB1", 6),
    desc: "Defenda a Terra dos invasores.",
    iniciar: iniciarInvaders,
  },
  {
    id: "tetris",
    nome: "TETRIS",
    icone: sprite("tetris", 6),
    desc: "Encaixe os blocos.",
    iniciar: iniciarTetris,
  },
  


];

const $ = (sel) => document.querySelector(sel);
let limpar = null;

function montarMenu() {
  const grade = $("#grade");
  JOGOS.forEach((j) => {
    const b = document.createElement("button");
    b.className = "cartucho";
    b.disabled = !!j.bloqueado;

    b.innerHTML = `
      <div class="icone">${j.icone}</div>
      <div class="info">
        <span class="nome">${j.nome}</span>
        <span class="desc">${j.desc}</span>
      </div>
    `;

    if (!j.bloqueado)
      b.addEventListener("click", () => {
        location.hash = j.id;
      });
    grade.appendChild(b);
  });
}

function rotear() {
  if (limpar) {
    limpar();
    limpar = null;
  }
  $("#palco").innerHTML = "";
  const jogo = JOGOS.find(
    (j) => j.id === location.hash.slice(1) && !j.bloqueado
  );
  $("#menu").hidden = !!jogo;
  $("#jogo").hidden = !jogo;
  if (jogo) {
    $("#titulo-jogo").textContent = jogo.nome;
    limpar = jogo.iniciar($("#palco"));
  }
}
$("#voltar").addEventListener("click", () => {
  location.hash = "";
});
window.addEventListener("hashchange", rotear);

function temaAtual() {
  return (
    document.documentElement.dataset.theme ||
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
  );
}
function atualizarBotaoTema() {
  const escuro = temaAtual() === "dark";
  // o botão mostra o tema para onde vai; currentColor acompanha a cor do texto
  $("#tema").innerHTML =
    sprite(escuro ? "sol" : "lua", 2, "currentColor") +
    (escuro ? "CLARO" : "ESCURO");
}
$("#tema").addEventListener("click", () => {
  const novo = temaAtual() === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = novo;
  try {
    localStorage.setItem("arcade:tema", novo);
  } catch (e) {}
  atualizarBotaoTema();
  document.dispatchEvent(new Event("tema")); 
});
atualizarBotaoTema();

montarMenu();
rotear();

