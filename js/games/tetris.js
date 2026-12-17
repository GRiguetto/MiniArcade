function iniciarTetris(palco) {
  const COLS = 10,
    LINS = 20,
    CEL = 20; // tabuleiro 10x20, células de 20px
  const BW = COLS * CEL,
    BH = LINS * CEL;
  const W = 310,
    H = BH; // tabuleiro à esquerda, painel (guardada/próximas/nível) à direita
  const LOCK = 0.5; // tempo para ainda mexer a peça depois de encostar

  // cada peça é uma matriz; girar = girar a matriz
  const PECAS = {
    I: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    O: [
      [1, 1],
      [1, 1],
    ],
    T: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    S: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
    Z: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0],
    ],
    J: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    L: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
  };
  const NOMES = Object.keys(PECAS);
  // só cores do tema: 4 cores x (cheio | vazado) distinguem as 7 peças
  const ESTILO = {
    I: ["accent", false],
    O: ["accent2", false],
    T: ["ink", false],
    S: ["accent", true],
    Z: ["accent2", true],
    J: ["muted", false],
    L: ["muted", true],
  };
  const PONTOS_LINHAS = [0, 100, 300, 500, 800];

  palco.innerHTML = `
    <div class="placar">
      <span>PONTOS <b id="t-pts">0</b></span>
      <span>LINHAS <b id="t-lin">0</b></span>
      <span>RECORDE <b id="t-rec">0</b></span>
    </div>
    <div class="moldura moldura-v"><canvas id="t-tela" width="${W}" height="${H}"></canvas></div>
    <div class="opcoes" style="margin:12px 0 0"><button class="btn" id="t-pausa">PAUSA</button></div>
    <div class="tetris-acoes">
      <button class="btn" data-a="guardar">GUARDAR</button>
      <button class="btn" data-a="girar">GIRAR</button>
      <button class="btn" data-a="queda">QUEDA</button>
      <button class="btn" data-a="esq">◀</button>
      <button class="btn" data-a="baixo">▼</button>
      <button class="btn" data-a="dir">▶</button>
    </div>
    <p class="dica">← → MOVE · ↑ OU X GIRA · Z GIRA AO CONTRÁRIO · ↓ DESCE</p>
    <p class="dica">ESPAÇO = QUEDA · C OU SHIFT = GUARDAR · P = PAUSA</p>`;

  const cv = $("#t-tela"),
    ctx = cv.getContext("2d");

  let C;
  function lerCores() {
    const s = getComputedStyle(document.documentElement);
    const g = (v) => s.getPropertyValue(v).trim();
    C = {
      screen: g("--screen"),
      accent: g("--accent"),
      accent2: g("--accent2"),
      food: g("--food"),
      muted: g("--muted"),
      panel: g("--panel"),
      ink: g("--ink"),
    };
  }
  lerCores();

  let recorde = 0;
  try {
    recorde = +localStorage.getItem("arcade:tetris") || 0;
  } catch (e) {}
  $("#t-rec").textContent = recorde;

  // estado: "pronto" | "jogando" | "pausado" | "fim"
  let estado, tab, atual, guardada, jaGuardou, fila, saco;
  let pontos,
    linhas,
    nivel,
    acumulado,
    lockT,
    tocando,
    resets,
    limpando,
    descendo = false;
  let tFim = 0,
    shake = 0,
    novoRecorde = false;
  let raf,
    ult = 0;
  const paradores = []; // limpezas dos botões com repetição

  // ----- peças -----
  function embaralhar(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  // "saco de 7": todas as peças saem uma vez antes de qualquer uma repetir
  function proxima() {
    while (fila.length < 4) {
      if (!saco.length) saco = embaralhar([...NOMES]);
      fila.push(saco.pop());
    }
    return fila.shift();
  }
  function criar(n) {
    const m = PECAS[n].map((l) => l.slice());
    return { n, m, x: Math.floor((COLS - m.length) / 2), y: 0 };
  }
  function colide(m, x, y) {
    for (let r = 0; r < m.length; r++)
      for (let c = 0; c < m[r].length; c++) {
        if (!m[r][c]) continue;
        const nx = x + c,
          ny = y + r;
        if (nx < 0 || nx >= COLS || ny >= LINS) return true;
        if (ny >= 0 && tab[ny][nx]) return true;
      }
    return false;
  }
  // girar uma matriz quadrada: a linha r vira a coluna (n-1-r)
  function girarMat(m, dir) {
    const n = m.length;
    const nova = Array.from({ length: n }, () => Array(n).fill(0));
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) {
        if (dir > 0) nova[c][n - 1 - r] = m[r][c];
        else nova[n - 1 - c][r] = m[r][c];
      }
    return nova;
  }

  // ----- jogo -----
  function resetar() {
    tab = Array.from({ length: LINS }, () => Array(COLS).fill(null));
    fila = [];
    saco = [];
    guardada = null;
    jaGuardou = false;
    pontos = 0;
    linhas = 0;
    nivel = 1;
    acumulado = 0;
    limpando = null;
    novoRecorde = false;
    estado = "pronto";
    atual = criar(proxima());
    tocando = false;
    resets = 0;
    placar();
  }
  function placar() {
    $("#t-pts").textContent = pontos;
    $("#t-lin").textContent = linhas;
    $("#t-rec").textContent = recorde;
  }
  function comecar() {
    estado = "jogando";
  }

  function novaPeca(n) {
    atual = criar(n || proxima());
    jaGuardou = n ? true : false;
    acumulado = 0;
    tocando = false;
    resets = 0;
    if (colide(atual.m, atual.x, atual.y)) fimDeJogo();
  }

  function fimDeJogo() {
    estado = "fim";
    tFim = performance.now();
    shake = 0.3;
    bip(120, 0.45, "sawtooth");
    if (pontos > recorde) {
      recorde = pontos;
      novoRecorde = true;
      try {
        localStorage.setItem("arcade:tetris", recorde);
      } catch (e) {}
    }
    placar();
  }

  function resetaLock() {
    if (tocando && resets < 12) {
      lockT = LOCK;
      resets++;
    }
  }
  function mover(dx) {
    if (!atual || colide(atual.m, atual.x + dx, atual.y)) return;
    atual.x += dx;
    resetaLock();
  }
  // gira e, se bater, tenta "chutar" a peça para o lado/para cima (wall kick simples)
  function girar(dir) {
    if (!atual || atual.n === "O") return;
    const nm = girarMat(atual.m, dir);
    const kicks = [
      [0, 0],
      [-1, 0],
      [1, 0],
      [0, -1],
      [-1, -1],
      [1, -1],
      [-2, 0],
      [2, 0],
    ];
    for (const [dx, dy] of kicks) {
      if (!colide(nm, atual.x + dx, atual.y + dy)) {
        atual.m = nm;
        atual.x += dx;
        atual.y += dy;
        bip(500, 0.03);
        resetaLock();
        return;
      }
    }
  }
  function descerUma(pontua) {
    if (colide(atual.m, atual.x, atual.y + 1)) return false;
    atual.y++;
    if (pontua) pontos++;
    return true;
  }
  function queda() {
    if (!atual) return;
    let n = 0;
    while (!colide(atual.m, atual.x, atual.y + 1)) {
      atual.y++;
      n++;
    }
    pontos += 2 * n;
    shake = 0.08;
    travar();
  }
  function guardar() {
    if (!atual || jaGuardou) return;
    const troca = guardada;
    guardada = atual.n;
    bip(400, 0.05);
    novaPeca(troca || undefined);
    jaGuardou = true;
  }

  function travar() {
    atual.m.forEach((l, r) =>
      l.forEach((v, c) => {
        const y = atual.y + r;
        if (v && y >= 0) tab[y][atual.x + c] = atual.n;
      }),
    );
    bip(200, 0.04);
    const cheias = [];
    tab.forEach((l, y) => {
      if (l.every(Boolean)) cheias.push(y);
    });
    atual = null;
    if (cheias.length) {
      limpando = { linhas: cheias, t: 0.3 };
      bip(cheias.length === 4 ? 880 : 660, 0.15, "triangle");
    } else {
      placar();
      novaPeca();
    }
  }
  function finalizarLimpeza() {
    const n = limpando.linhas.length;
    tab = tab.filter((_, y) => !limpando.linhas.includes(y));
    while (tab.length < LINS) tab.unshift(Array(COLS).fill(null));
    pontos += PONTOS_LINHAS[n] * nivel;
    linhas += n;
    const novo = 1 + Math.floor(linhas / 10); // sobe de nível a cada 10 linhas
    if (novo > nivel) bip(990, 0.2, "triangle");
    nivel = novo;
    limpando = null;
    if (n === 4) shake = 0.2;
    placar();
    novaPeca();
  }

  const intervalo = () => {
    const seg = Math.max(0.03, Math.pow(0.8 - (nivel - 1) * 0.007, nivel - 1)); // fórmula do Tetris oficial
    return descendo ? Math.min(seg, 0.04) : seg;
  };

  function atualizar(dt) {
    if (shake > 0) shake -= dt;
    if (estado !== "jogando") return;
    if (limpando) {
      limpando.t -= dt;
      if (limpando.t <= 0) finalizarLimpeza();
      return;
    }
    if (!atual) return;
    if (!colide(atual.m, atual.x, atual.y + 1)) {
      tocando = false;
      acumulado += dt;
      const seg = intervalo();
      while (acumulado >= seg) {
        acumulado -= seg;
        if (!descerUma(descendo)) break;
      }
      $("#t-pts").textContent = pontos;
    } else {
      if (!tocando) {
        tocando = true;
        lockT = LOCK;
      }
      lockT -= dt;
      if (lockT <= 0) travar();
    }
  }

  // ----- desenho -----
  function bloco(px, py, t, n, a = 1) {
    const [cor, vazado] = ESTILO[n];
    ctx.globalAlpha = a;
    ctx.fillStyle = C[cor];
    ctx.fillRect(px, py, t, t);
    if (vazado) {
      const m = Math.max(2, Math.round(t * 0.22)),
        p = Math.max(3, Math.round(t * 0.36));
      ctx.fillStyle = C.screen;
      ctx.fillRect(px + m, py + m, t - 2 * m, t - 2 * m);
      ctx.fillStyle = C[cor];
      ctx.fillRect(px + p, py + p, t - 2 * p, t - 2 * p);
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      ctx.fillRect(px, py, t, 2);
      ctx.fillRect(px, py, 2, t);
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.fillRect(px, py + t - 2, t, 2);
      ctx.fillRect(px + t - 2, py, 2, t);
    }
    ctx.globalAlpha = 1;
  }
  function texto(msg, x, y, tam = 10, cor = C.accent, alinha = "center") {
    ctx.font = `${tam}px "Press Start 2P", monospace`;
    ctx.textAlign = alinha;
    ctx.textBaseline = "alphabetic";
    ctx.lineJoin = "round";
    ctx.lineWidth = 4;
    ctx.strokeStyle = C.screen;
    ctx.strokeText(msg, x, y);
    ctx.fillStyle = cor;
    ctx.fillText(msg, x, y);
  }
  // desenha uma peça pequena centralizada numa caixa (guardada / próximas)
  function mini(n, bx, by, bw, bh, a = 1) {
    if (!n) return;
    const m = PECAS[n],
      t = 11;
    let r0 = 9,
      r1 = -1,
      c0 = 9,
      c1 = -1;
    m.forEach((l, r) =>
      l.forEach((v, c) => {
        if (v) {
          r0 = Math.min(r0, r);
          r1 = Math.max(r1, r);
          c0 = Math.min(c0, c);
          c1 = Math.max(c1, c);
        }
      }),
    );
    const ox = bx + (bw - (c1 - c0 + 1) * t) / 2,
      oy = by + (bh - (r1 - r0 + 1) * t) / 2;
    m.forEach((l, r) =>
      l.forEach((v, c) => {
        if (v) bloco(ox + (c - c0) * t, oy + (r - r0) * t, t - 1, n, a);
      }),
    );
  }

  function desenhar() {
    ctx.save();
    if (shake > 0)
      ctx.translate(
        (Math.random() - 0.5) * 12 * shake,
        (Math.random() - 0.5) * 12 * shake,
      );
    ctx.fillStyle = C.screen;
    ctx.fillRect(0, 0, W, H);
    // grade sutil
    ctx.fillStyle = C.muted;
    ctx.globalAlpha = 0.1;
    for (let y = 0; y < LINS; y++)
      for (let x = 0; x < COLS; x++)
        if ((x + y) % 2) ctx.fillRect(x * CEL, y * CEL, CEL, CEL);
    ctx.globalAlpha = 1;
    ctx.fillStyle = C.ink;
    ctx.fillRect(BW, 0, 2, H);

    // peças travadas (as linhas completas piscam)
    const pisca = limpando && Math.floor(limpando.t * 20) % 2 === 0;
    tab.forEach((l, y) =>
      l.forEach((n, x) => {
        if (!n) return;
        if (pisca && limpando.linhas.includes(y)) {
          ctx.fillStyle = C.ink;
          ctx.fillRect(x * CEL, y * CEL, CEL - 1, CEL - 1);
        } else bloco(x * CEL, y * CEL, CEL - 1, n);
      }),
    );

    if (atual && estado !== "pronto") {
      // sombra: onde a peça vai cair
      let gy = atual.y;
      while (!colide(atual.m, atual.x, gy + 1)) gy++;
      atual.m.forEach((l, r) =>
        l.forEach((v, c) => {
          if (!v) return;
          ctx.strokeStyle = C[ESTILO[atual.n][0]];
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 2;
          ctx.strokeRect(
            (atual.x + c) * CEL + 2,
            (gy + r) * CEL + 2,
            CEL - 5,
            CEL - 5,
          );
          ctx.globalAlpha = 1;
        }),
      );
      atual.m.forEach((l, r) =>
        l.forEach((v, c) => {
          if (v && atual.y + r >= 0)
            bloco((atual.x + c) * CEL, (atual.y + r) * CEL, CEL - 1, atual.n);
        }),
      );
    }

    // painel lateral
    const px = BW + 12;
    texto("GUARDA", px, 16, 8, C.muted, "left");
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(px, 22, 86, 50);
    mini(guardada, px, 22, 86, 50, jaGuardou ? 0.4 : 1);
    texto("PRÓXIMAS", px, 100, 8, C.muted, "left");
    for (let i = 0; i < 3; i++) {
      ctx.strokeRect(px, 108 + i * 52, 86, 46);
      mini(fila[i], px, 108 + i * 52, 86, 46);
    }
    texto("NÍVEL", px, 288, 8, C.muted, "left");
    texto(String(nivel), px, 312, 14, C.accent, "left");
    ctx.restore();

    if (estado === "pronto") {
      ctx.fillStyle = C.screen;
      ctx.globalAlpha = 0.7;
      ctx.fillRect(0, 0, BW, H);
      ctx.globalAlpha = 1;
      texto("TETRIS", BW / 2, 150, 20);
      texto("ESPAÇO OU TOQUE", BW / 2, 190, 8);
    } else if (estado === "pausado" || estado === "fim") {
      ctx.fillStyle = C.screen;
      ctx.globalAlpha = 0.75;
      ctx.fillRect(0, 0, BW, H);
      ctx.globalAlpha = 1;
      if (estado === "pausado") texto("PAUSA", BW / 2, 200, 18);
      else {
        texto("GAME OVER", BW / 2, 150, 16);
        texto(`PONTOS: ${pontos}`, BW / 2, 182, 9);
        if (novoRecorde) texto("NOVO RECORDE!", BW / 2, 206, 8, C.food);
        texto("ESPAÇO = DE NOVO", BW / 2, 240, 8);
      }
    }
  }

  function quadro(t) {
    raf = requestAnimationFrame(quadro);
    const dt = Math.min(0.05, (t - ult) / 1000 || 0);
    ult = t;
    atualizar(dt);
    desenhar();
  }

  // ----- controles -----
  function alternarPausa() {
    if (estado === "jogando") estado = "pausado";
    else if (estado === "pausado") estado = "jogando";
    else return;
    $("#t-pausa").textContent = estado === "pausado" ? "CONTINUAR" : "PAUSA";
  }
  // fora do jogo, qualquer ação de "confirmar" começa, reinicia ou despausa
  function entrada() {
    if (estado === "pronto") comecar();
    else if (estado === "pausado") alternarPausa();
    else if (estado === "fim" && performance.now() - tFim > 400) {
      resetar();
      comecar();
    }
  }
  const noJogo = (fn) => () =>
    estado === "jogando" && !limpando
      ? fn()
      : estado !== "jogando"
        ? entrada()
        : 0;

  const AC = {
    esq: noJogo(() => mover(-1)),
    dir: noJogo(() => mover(1)),
    girar: noJogo(() => girar(1)),
    queda: noJogo(queda),
    guardar: noJogo(guardar),
  };

  function aoTeclar(e) {
    const k = e.key;
    if (k === "ArrowLeft" || k === "a" || k === "A") {
      e.preventDefault();
      AC.esq();
    } else if (k === "ArrowRight" || k === "d" || k === "D") {
      e.preventDefault();
      AC.dir();
    } else if (
      k === "ArrowUp" ||
      k === "x" ||
      k === "X" ||
      k === "w" ||
      k === "W"
    ) {
      e.preventDefault();
      if (!e.repeat) AC.girar();
    } else if (k === "z" || k === "Z") {
      if (!e.repeat && estado === "jogando" && !limpando) girar(-1);
    } else if (k === "ArrowDown" || k === "s" || k === "S") {
      e.preventDefault();
      descendo = true;
    } else if (k === " ") {
      e.preventDefault();
      if (!e.repeat) AC.queda();
    } else if (k === "Enter") {
      if (estado !== "jogando") entrada();
    } else if (k === "c" || k === "C" || k === "Shift") {
      if (!e.repeat) AC.guardar();
    } else if (k === "p" || k === "P" || k === "Escape") alternarPausa();
  }
  function aoSoltar(e) {
    if (e.key === "ArrowDown" || e.key === "s" || e.key === "S")
      descendo = false;
  }
  function aoSumir() {
    if (document.hidden && estado === "jogando") alternarPausa();
  }
  document.addEventListener("keydown", aoTeclar);
  document.addEventListener("keyup", aoSoltar);
  document.addEventListener("visibilitychange", aoSumir);
  document.addEventListener("tema", lerCores);
  const soltarTeclas = () => (descendo = false);
  window.addEventListener("blur", soltarTeclas);

  cv.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (estado !== "jogando") entrada();
  });

  // botões de toque; ◀ ▶ repetem enquanto seguram, ▼ acelera a queda
  palco.querySelectorAll(".tetris-acoes .btn").forEach((b) => {
    const a = b.dataset.a;
    let t1 = null,
      t2 = null;
    const parar = () => {
      clearTimeout(t1);
      clearInterval(t2);
      t1 = t2 = null;
      if (a === "baixo") descendo = false;
    };
    paradores.push(parar);
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (a === "baixo") {
        if (estado !== "jogando") entrada();
        else descendo = true;
        return;
      }
      AC[a]();
      if (a === "esq" || a === "dir") {
        t1 = setTimeout(() => (t2 = setInterval(AC[a], 70)), 220);
      }
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((ev) =>
      b.addEventListener(ev, parar),
    );
  });

  $("#t-pausa").addEventListener("click", (e) => {
    alternarPausa();
    e.currentTarget.blur();
  });

  resetar();
  raf = requestAnimationFrame(quadro);

  // função de limpeza: chamada ao sair do jogo
  return () => {
    cancelAnimationFrame(raf);
    paradores.forEach((p) => p());
    document.removeEventListener("keydown", aoTeclar);
    document.removeEventListener("keyup", aoSoltar);
    document.removeEventListener("visibilitychange", aoSumir);
    document.removeEventListener("tema", lerCores);
    window.removeEventListener("blur", soltarTeclas);
  };
}
