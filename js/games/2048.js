function iniciar2048(palco) {
  const N = 4;
  const TECLAS = {
    ArrowUp: "cima", w: "cima", W: "cima",
    ArrowDown: "baixo", s: "baixo", S: "baixo",
    ArrowLeft: "esq", a: "esq", A: "esq",
    ArrowRight: "dir", d: "dir", D: "dir",
  };

  // Para cada direção, a lista de "linhas" (índices do tabuleiro), sempre
  // ordenadas da borda para onde as peças deslizam. Assim UMA função
  // resolve as 4 direções, sem precisar rotacionar a matriz.
  const rangeN = [...Array(N).keys()];
  const LINHAS = {
    esq: rangeN.map((y) => rangeN.map((x) => y * N + x)),
    dir: rangeN.map((y) => rangeN.map((x) => y * N + (N - 1 - x))),
    cima: rangeN.map((x) => rangeN.map((y) => y * N + x)),
    baixo: rangeN.map((x) => rangeN.map((y) => (N - 1 - y) * N + x)),
  };

  palco.innerHTML = `
    <div class="placar"><span>PONTOS <b id="g-pts">0</b></span><span>RECORDE <b id="g-rec">0</b></span></div>
    <div class="moldura"><div class="g2048" id="g-tab"></div></div>
    <p id="msg"></p>
    <div class="dpad">
      <button class="btn" data-d="cima" aria-label="Cima">▲</button>
      <button class="btn" data-d="esq" aria-label="Esquerda">◀</button>
      <button class="btn" data-d="baixo" aria-label="Baixo">▼</button>
      <button class="btn" data-d="dir" aria-label="Direita">▶</button>
    </div>
    <button class="btn" id="g-novo">NOVA PARTIDA</button>
    <p class="dica">SETAS OU WASD · DESLIZE NO TABULEIRO · ESPAÇO = DE NOVO (NO FIM)</p>`;

  const tabEl = $("#g-tab");
  let t, pontos, estado, ganhou, novos, fundidos;
  // estado: "jogando" | "fim"

  let recorde = 0;
  try {
    recorde = +localStorage.getItem("arcade:2048") || 0;
  } catch (e) {}
  $("#g-rec").textContent = recorde;

  const msg = (s) => ($("#msg").textContent = s);

  function novaPartida() {
    t = Array(N * N).fill(0);
    pontos = 0;
    estado = "jogando";
    ganhou = false;
    novos = new Set();
    fundidos = new Set();
    novos.add(sortear());
    novos.add(sortear());
    msg("JUNTE OS NÚMEROS IGUAIS");
    desenhar();
  }

  function sortear() {
    const vazias = t.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
    const i = vazias[Math.floor(Math.random() * vazias.length)];
    t[i] = Math.random() < 0.9 ? 2 : 4;
    return i;
  }

  function mover(dir) {
    if (estado !== "jogando") return;
    let mudou = false,
      ganho = 0;
    const fund = new Set();

    for (const idx of LINHAS[dir]) {
      // 1) tira os zeros  2) funde pares iguais (uma vez só por peça)  3) completa com zeros
      const vals = idx.map((i) => t[i]).filter(Boolean);
      const res = [],
        posFund = new Set();
      for (let k = 0; k < vals.length; k++) {
        if (vals[k] === vals[k + 1]) {
          res.push(vals[k] * 2);
          ganho += vals[k] * 2;
          posFund.add(res.length - 1);
          k++; // pulou a peça que foi fundida
        } else res.push(vals[k]);
      }
      idx.forEach((cel, p) => {
        const novo = res[p] || 0;
        if (t[cel] !== novo) mudou = true;
        t[cel] = novo;
        if (posFund.has(p)) fund.add(cel);
      });
    }
    if (!mudou) return; // movimento que não muda nada não conta

    pontos += ganho;
    fundidos = fund;
    novos = new Set([sortear()]);
    bip(ganho ? 660 : 300, 0.05);

    if (pontos > recorde) {
      recorde = pontos;
      $("#g-rec").textContent = recorde;
      try {
        localStorage.setItem("arcade:2048", recorde);
      } catch (e) {}
    }

    if (!ganhou && t.includes(2048)) {
      ganhou = true;
      bip(880, 0.25);
    }
    if (semMovimentos()) {
      estado = "fim";
      bip(120, 0.4, "sawtooth");
      msg("FIM DE JOGO! ESPAÇO = DE NOVO");
    } else {
      msg(ganhou ? "VOCÊ FEZ 2048! CONTINUE" : "JUNTE OS NÚMEROS IGUAIS");
    }
    desenhar();
  }

  function semMovimentos() {
    if (t.includes(0)) return false;
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const v = t[y * N + x];
        if (x < N - 1 && v === t[y * N + x + 1]) return false;
        if (y < N - 1 && v === t[(y + 1) * N + x]) return false;
      }
    return true;
  }

  function desenhar() {
    $("#g-pts").textContent = pontos;
    // recria as casas a cada jogada: assim as animações de "surgir" e "fundir" recomeçam
    tabEl.innerHTML = t
      .map((v, i) => {
        const cls = ["c"];
        if (v) cls.push("t" + (v > 2048 ? "max" : v), "d" + String(v).length);
        if (novos.has(i)) cls.push("novo");
        if (fundidos.has(i)) cls.push("fusao");
        return `<div class="${cls.join(" ")}">${v || ""}</div>`;
      })
      .join("");
  }

  // ----- controles -----
  function aoTeclar(e) {
    if (TECLAS[e.key]) {
      e.preventDefault();
      mover(TECLAS[e.key]);
    } else if (e.key === " " || e.key === "Enter") {
      if (e.target.closest && e.target.closest("button")) return;
      e.preventDefault();
      if (estado === "fim") novaPartida();
    }
  }
  document.addEventListener("keydown", aoTeclar);

  palco.querySelectorAll(".dpad .btn").forEach((b) =>
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      mover(b.dataset.d);
    })
  );
  $("#g-novo").addEventListener("click", novaPartida);

  // gesto de deslizar no tabuleiro (celular)
  let ini = null;
  tabEl.addEventListener("pointerdown", (e) => {
    ini = { x: e.clientX, y: e.clientY };
  });
  tabEl.addEventListener("pointerup", (e) => {
    if (!ini) return;
    const dx = e.clientX - ini.x,
      dy = e.clientY - ini.y;
    ini = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    mover(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "dir" : "esq") : dy > 0 ? "baixo" : "cima");
  });

  novaPartida();

  // função de limpeza: chamada ao sair do jogo
  return () => {
    document.removeEventListener("keydown", aoTeclar);
  };
}
