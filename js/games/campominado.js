function iniciarCampoMinado(palco) {
  // colunas x linhas, quantidade de minas
  const NIVEIS = {
    facil: { nome: "FÁCIL", c: 8, l: 8, m: 8 },
    medio: { nome: "MÉDIO", c: 10, l: 10, m: 15 },
    dificil: { nome: "DIFÍCIL", c: 12, l: 12, m: 25 },
  };

  palco.innerHTML = `
    <div class="opcoes">
      ${Object.entries(NIVEIS)
        .map(([id, n]) => `<button class="btn" data-n="${id}">${n.nome}</button>`)
        .join("")}
    </div>
    <div class="placar">
      <span>MINAS <b id="cm-min">0</b></span>
      <span>TEMPO <b id="cm-t">0</b></span>
      <span>RECORDE <b id="cm-rec">--</b></span>
    </div>
    <div class="moldura"><div class="campo" id="campo"></div></div>
    <p id="msg"></p>
    <div class="opcoes">
      <button class="btn" id="cm-modo"></button>
      <button class="btn" id="cm-novo">NOVA PARTIDA</button>
    </div>
    <p class="dica">CLIQUE = ABRIR · BOTÃO DIREITO OU MODO BANDEIRA = MARCAR · ESPAÇO = NOVA</p>`;

  let nivel = "facil";
  let cfg, celulas, estado, modo, tempo, timer, abertas, bandeiras;
  // estado: "pronto" | "jogando" | "venceu" | "perdeu"
  // modo: "abrir" | "bandeira"

  // recordes (menor tempo) por nível, num único objeto no localStorage
  let recordes = {};
  try {
    recordes = JSON.parse(localStorage.getItem("arcade:campominado")) || {};
  } catch (e) {}

  const campo = $("#campo");
  const msg = (t) => ($("#msg").textContent = t);

  // ----- tabuleiro -----
  function vizinhos(i) {
    const x = i % cfg.c,
      y = Math.floor(i / cfg.c),
      r = [];
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx,
          ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < cfg.c && ny < cfg.l) r.push(ny * cfg.c + nx);
      }
    return r;
  }

  function novaPartida() {
    clearInterval(timer);
    cfg = NIVEIS[nivel];
    celulas = Array.from({ length: cfg.c * cfg.l }, () => ({
      mina: false,
      aberta: false,
      bandeira: false,
      n: 0,
    }));
    estado = "pronto";
    tempo = 0;
    abertas = 0;
    bandeiras = 0;

    campo.style.gridTemplateColumns = `repeat(${cfg.c}, 1fr)`;
    campo.style.setProperty("--fs", Math.min(18, Math.floor(150 / cfg.c)) + "px");
    campo.innerHTML = celulas
      .map((_, i) => `<button class="mc" data-i="${i}" aria-label="Casa ${i + 1}"></button>`)
      .join("");
    msg("ABRA UMA CASA PARA COMEÇAR");
    desenhar();
  }

  // as minas só são sorteadas no primeiro clique: ele e os vizinhos nunca têm mina
  function posicionarMinas(seguro) {
    const proibidas = new Set([seguro, ...vizinhos(seguro)]);
    let colocadas = 0;
    while (colocadas < cfg.m) {
      const i = Math.floor(Math.random() * celulas.length);
      if (celulas[i].mina || proibidas.has(i)) continue;
      celulas[i].mina = true;
      colocadas++;
    }
    celulas.forEach((c, i) => {
      c.n = vizinhos(i).filter((v) => celulas[v].mina).length;
    });
  }

  // ----- ações -----
  function abrir(i) {
    const c = celulas[i];
    if (c.aberta || c.bandeira) return;

    if (estado === "pronto") {
      posicionarMinas(i);
      estado = "jogando";
      timer = setInterval(() => {
        tempo = Math.min(999, tempo + 1);
        $("#cm-t").textContent = tempo;
      }, 1000);
      msg("BOA SORTE!");
    }

    if (c.mina) return perder(i);

    // flood fill: abre a casa e, se for 0, espalha pelos vizinhos (pilha, sem recursão)
    const pilha = [i];
    while (pilha.length) {
      const j = pilha.pop();
      const cj = celulas[j];
      if (cj.aberta || cj.bandeira) continue;
      cj.aberta = true;
      abertas++;
      if (cj.n === 0) pilha.push(...vizinhos(j));
    }
    bip(520, 0.05);
    if (abertas === celulas.length - cfg.m) return ganhar();
    desenhar();
  }

  function alternarBandeira(i) {
    const c = celulas[i];
    if (c.aberta || estado === "pronto") return;
    c.bandeira = !c.bandeira;
    bandeiras += c.bandeira ? 1 : -1;
    bip(300, 0.06);
    desenhar();
  }

  function perder(explodida) {
    clearInterval(timer);
    estado = "perdeu";
    celulas.forEach((c) => {
      if (c.mina && !c.bandeira) c.aberta = true;
    });
    celulas[explodida].explodiu = true;
    bip(120, 0.4, "sawtooth");
    msg("BOOM! VOCÊ PERDEU");
    desenhar();
  }

  function ganhar() {
    clearInterval(timer);
    estado = "venceu";
    celulas.forEach((c) => {
      if (c.mina) c.bandeira = true;
    });
    bandeiras = cfg.m;
    bip(880, 0.2);
    if (!recordes[nivel] || tempo < recordes[nivel]) {
      recordes[nivel] = tempo;
      try {
        localStorage.setItem("arcade:campominado", JSON.stringify(recordes));
      } catch (e) {}
      msg("CAMPO LIMPO! NOVO RECORDE!");
    } else {
      msg("CAMPO LIMPO!");
    }
    desenhar();
  }

  // ----- desenho -----
  function desenhar() {
    const botoes = campo.children;
    celulas.forEach((c, i) => {
      const b = botoes[i];
      let html = "";
      let cls = "mc";
      if (c.aberta) {
        cls += " aberta";
        if (c.mina) {
          html = sprite("mina", 6);
          if (c.explodiu) cls += " explodiu";
        } else if (c.n) {
          html = c.n;
          cls += " n" + c.n;
        }
      } else if (c.bandeira) {
        html = sprite("bandeira", 6);
        if (estado === "perdeu" && !c.mina) cls += " errada";
      }
      if (b.className !== cls) b.className = cls;
      if (b.innerHTML !== String(html)) b.innerHTML = html;
    });
    palco.querySelectorAll("[data-n]").forEach((b) => b.classList.toggle("ativo", b.dataset.n === nivel));
    $("#cm-min").textContent = cfg.m - bandeiras;
    $("#cm-t").textContent = tempo;
    $("#cm-rec").textContent = recordes[nivel] ?? "--";
    $("#cm-modo").textContent = modo === "bandeira" ? "MODO: BANDEIRA" : "MODO: ABRIR";
    $("#cm-modo").classList.toggle("ativo", modo === "bandeira");
  }

  // ----- controles -----
  const fim = () => estado === "venceu" || estado === "perdeu";

  // um único listener no campo; closest() descobre a casa
  campo.addEventListener("click", (e) => {
    const b = e.target.closest(".mc");
    if (!b || fim()) return;
    const i = +b.dataset.i;
    if (modo === "bandeira") alternarBandeira(i);
    else abrir(i);
  });
  campo.addEventListener("contextmenu", (e) => {
    e.preventDefault(); // não mostra o menu do navegador
    const b = e.target.closest(".mc");
    if (b && !fim()) alternarBandeira(+b.dataset.i);
  });

  palco.querySelectorAll("[data-n]").forEach((b) =>
    b.addEventListener("click", () => {
      nivel = b.dataset.n;
      novaPartida();
    })
  );
  $("#cm-modo").addEventListener("click", () => {
    modo = modo === "abrir" ? "bandeira" : "abrir";
    desenhar();
  });
  $("#cm-novo").addEventListener("click", novaPartida);

  function aoTeclar(e) {
    if (e.key === " ") {
      if (e.target.closest && e.target.closest("button")) return;
      e.preventDefault();
      novaPartida();
    }
  }
  document.addEventListener("keydown", aoTeclar);

  modo = "abrir";
  novaPartida();

  // função de limpeza: chamada ao sair do jogo
  return () => {
    clearInterval(timer);
    document.removeEventListener("keydown", aoTeclar);
  };
}
