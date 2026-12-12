function iniciarInvaders(palco) {
  const W = 360,
    H = 420;
  const PX = 2; // tamanho de cada "pixel" dos sprites na tela
  const COLS = 11,
    LINHAS = 5,
    CELX = 28,
    CELY = 24; // formação: 11 x 5 invasores
  const MARGEM = 6; // a formação vira ao chegar a 6 px da borda
  const PASSO = 4,
    DESCE = 12; // quanto anda de lado e quanto desce a cada virada
  const Y_NAVE = 368,
    CHAO = 394;
  const VEL_NAVE = 230,
    VEL_TIRO = 480;
  const MARCHA = [110, 98, 87, 82]; // as 4 notas graves que marcam o passo da formação
  const NAVE_W = 13 * PX,
    NAVE_H = 8 * PX;
  const LARG = { A: 8 * PX, B: 11 * PX, C: 12 * PX }; // largura de cada tipo de invasor
  const ALT = 8 * PX;
  const TIPO_LINHA = ["A", "B", "B", "C", "C"];
  const PONTOS = { A: 30, B: 20, C: 10 };
  const BK_W = 22,
    BK_H = 16,
    BP = 2; // bunker: grade de 22 x 16 células de 2 px

  palco.innerHTML = `
    <div class="placar">
      <span>PONTOS <b id="i-pts">0</b></span>
      <span>ONDA <b id="i-onda">1</b></span>
      <span>RECORDE <b id="i-rec">0</b></span>
    </div>
    <div class="moldura"><canvas id="i-tela" width="${W}" height="${H}"></canvas></div>
    <div class="inv-acoes">
      <button class="btn" id="i-esq" aria-label="Esquerda">◀</button>
      <button class="btn" id="i-fogo" aria-label="Atirar">FOGO</button>
      <button class="btn" id="i-dir" aria-label="Direita">▶</button>
    </div>
    <p class="dica">SETAS OU A/D = MOVER · ESPAÇO = ATIRAR · P = PAUSA</p>`;

  const cv = $("#i-tela"),
    ctx = cv.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  let recorde = 0;
  try {
    recorde = +localStorage.getItem("arcade:invaders") || 0;
  } catch (e) {}
  $("#i-rec").textContent = recorde;

  // ----- cores do tema (relidas quando o tema muda) -----
  let C;
  const cache = new Map(); // sprites já desenhados em canvas pequenos, por cor
  function lerCores() {
    const s = getComputedStyle(document.documentElement);
    const g = (v) => s.getPropertyValue(v).trim();
    C = {
      screen: g("--screen"),
      accent: g("--accent"),
      accent2: g("--accent2"),
      muted: g("--muted"),
      ink: g("--ink"),
    };
    cache.clear();
  }
  lerCores();

  /* Desenhar um sprite pixel a pixel todo quadro seria lento (a formação tem 55 invasores).
     Então cada sprite é desenhado UMA vez num canvas pequeno e depois só copiado (drawImage). */
  function img(nome, c1) {
    const k = nome + "|" + c1;
    let c = cache.get(k);
    if (c) return c;
    const m = SPRITES[nome];
    c = document.createElement("canvas");
    c.width = m[0].length * PX;
    c.height = m.length * PX;
    const g = c.getContext("2d");
    g.fillStyle = c1;
    m.forEach((linha, y) =>
      [...linha].forEach((ch, x) => {
        if (ch !== ".") g.fillRect(x * PX, y * PX, PX, PX);
      }),
    );
    cache.set(k, c);
    return c;
  }
  const sp = (nome, x, y, cor) =>
    ctx.drawImage(img(nome, cor), Math.round(x), Math.round(y));
  const corDoTipo = (t) =>
    t === "A" ? C.accent2 : t === "B" ? C.accent : C.ink;

  // estado: "pronto" | "jogando" | "pausado" | "fim"
  let estado, pontos, onda, vidas, proxExtra, novoRecorde;
  let aliens, vivos, fx, fy, dirForm, tPasso, idxPasso, anim;
  let nave, tiroJ, tirosA, bunkers, ovni, tOvni, tSomOvni, tTiroAlien, tOnda;
  let efeitos, particulas, popups;
  let raf,
    ult = 0,
    tFim = 0,
    relogioAnim = 0;
  const teclas = { esq: false, dir: false };
  let atirando = false;
  const estrelas = Array.from({ length: 36 }, () => ({
    x: Math.random() * W,
    y: Math.random() * (CHAO - 10),
  }));

  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
  const sobrepoe = (ax, ay, aw, ah, bx, by, bw, bh) =>
    ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

  // ---------- montar o jogo ----------
  function resetar() {
    pontos = 0;
    onda = 1;
    vidas = 3;
    proxExtra = 1500;
    novoRecorde = false;
    nave = { x: W / 2, invul: 0, tMorte: 0 };
    particulas = [];
    popups = [];
    atirando = false;
    estado = "pronto";
    novaOnda();
    tOnda = 0; // a primeira onda espera o jogador começar
    hud();
  }

  function novaOnda() {
    aliens = [];
    for (let r = 0; r < LINHAS; r++)
      for (let c = 0; c < COLS; c++)
        aliens.push({ c, r, viva: true, tipo: TIPO_LINHA[r] });
    vivos = aliens.length;
    fx = (W - COLS * CELX) / 2;
    fy = 52 + Math.min(onda - 1, 5) * 10; // cada onda começa um pouco mais baixo
    dirForm = 1;
    tPasso = 0;
    idxPasso = 0;
    anim = 0;
    tiroJ = null;
    tirosA = [];
    efeitos = [];
    ovni = null;
    tOvni = 12 + Math.random() * 10;
    tSomOvni = 0;
    tTiroAlien = 1.2;
    tOnda = 1.6; // faixa "ONDA N" antes de tudo se mexer
    const xs = [0, 1, 2, 3].map((i) =>
      Math.round(24 + i * (BK_W * BP + 45.33)),
    );
    bunkers = xs.map((x) => criarBunker(x, 306));
  }

  function criarBunker(x, y) {
    const c = new Uint8Array(BK_W * BK_H);
    for (let r = 0; r < BK_H; r++) {
      const ini = r < 4 ? [6, 4, 2, 1][r] : 0; // cantos de cima cortados
      const fim = BK_W - 1 - ini;
      for (let col = ini; col <= fim; col++) {
        const arco =
          r >= 12
            ? col >= 7 && col <= 14
            : r === 11
              ? col >= 9 && col <= 12
              : false; // vão embaixo
        if (!arco) c[r * BK_W + col] = 1;
      }
    }
    return { x, y, c };
  }

  function comecar() {
    if (document.activeElement && document.activeElement.blur)
      document.activeElement.blur();
    estado = "jogando";
    bip(440);
  }

  // ---------- bunkers: desgaste pixel a pixel ----------
  function corroer(bk, cx, cy, r) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const d2 = dx * dx + dy * dy;
        if (d2 > r * r) continue;
        if (d2 > (r - 1) * (r - 1) && Math.random() < 0.4) continue; // borda irregular
        const x = cx + dx,
          y = cy + dy;
        if (x >= 0 && y >= 0 && x < BK_W && y < BK_H) bk.c[y * BK_W + x] = 0;
      }
    }
  }
  // o ponto (px, py) bateu num pedaço de bunker? Se sim, desgasta ali
  function acertaBunker(px, py) {
    for (const bk of bunkers) {
      const cx = Math.floor((px - bk.x) / BP),
        cy = Math.floor((py - bk.y) / BP);
      if (cx < 0 || cy < 0 || cx >= BK_W || cy >= BK_H) continue;
      if (bk.c[cy * BK_W + cx]) {
        corroer(bk, cx, cy, 2);
        return true;
      }
    }
    return false;
  }
  // invasores que descem até os bunkers vão comendo eles
  function bunkersContraInvasores() {
    for (const a of aliens) {
      if (!a.viva) continue;
      const ax = posX(a),
        ay = posY(a),
        aw = LARG[a.tipo];
      for (const bk of bunkers) {
        if (!sobrepoe(ax, ay, aw, ALT, bk.x, bk.y, BK_W * BP, BK_H * BP))
          continue;
        const c0 = Math.max(0, Math.floor((ax - bk.x) / BP)),
          c1 = Math.min(BK_W - 1, Math.floor((ax + aw - bk.x) / BP));
        const r0 = Math.max(0, Math.floor((ay - bk.y) / BP)),
          r1 = Math.min(BK_H - 1, Math.floor((ay + ALT - bk.y) / BP));
        for (let r = r0; r <= r1; r++)
          for (let c = c0; c <= c1; c++) bk.c[r * BK_W + c] = 0;
      }
    }
  }

  // ---------- formação ----------
  const posX = (a) => fx + a.c * CELX + (CELX - LARG[a.tipo]) / 2;
  const posY = (a) => fy + a.r * CELY;

  // um passo da formação: anda de lado; se bateu na borda, desce e inverte a direção
  function passoFormacao() {
    idxPasso++;
    anim = idxPasso % 2; // alterna o quadro de animação dos invasores
    bip(MARCHA[idxPasso % 4], 0.05);
    let esq = Infinity,
      dir = -Infinity;
    for (const a of aliens)
      if (a.viva) {
        const x = posX(a);
        esq = Math.min(esq, x);
        dir = Math.max(dir, x + LARG[a.tipo]);
      }
    const prox = dirForm * PASSO;
    if (esq + prox < MARGEM || dir + prox > W - MARGEM) {
      fy += DESCE;
      dirForm = -dirForm;
    } else fx += prox;
    bunkersContraInvasores();
    if (aliens.some((a) => a.viva && posY(a) + ALT >= Y_NAVE)) fimDeJogo(); // invasão!
  }

  // quanto menos invasores, menor o intervalo entre passos: a formação acelera
  function intervaloPasso() {
    const base = 0.045 + 0.62 * (vivos / (COLS * LINHAS));
    return Math.max(0.045, base * (1 - 0.07 * Math.min(onda - 1, 6)));
  }

  function dispararAlien() {
    const fundo = {}; // o invasor mais baixo de cada coluna é quem pode atirar
    for (const a of aliens)
      if (a.viva && (!fundo[a.c] || a.r > fundo[a.c].r)) fundo[a.c] = a;
    const lista = Object.values(fundo);
    if (!lista.length) return;
    let a;
    if (Math.random() < 0.35) {
      // às vezes mira na nave
      a = lista.reduce((m, o) =>
        Math.abs(posX(o) - nave.x) < Math.abs(posX(m) - nave.x) ? o : m,
      );
    } else a = lista[Math.floor(Math.random() * lista.length)];
    tirosA.push({ x: posX(a) + LARG[a.tipo] / 2 - 2, y: posY(a) + ALT });
  }

  // ---------- atualização ----------
  function atualizar(dt) {
    relogioAnim += dt;
    particulas = particulas.filter((p) => (p.vida -= dt) > 0);
    particulas.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    });
    popups = popups.filter((p) => (p.t -= dt) > 0);
    popups.forEach((p) => (p.y -= 20 * dt));
    efeitos = efeitos.filter((e) => (e.t -= dt) > 0);
    if (estado !== "jogando") return;

    if (nave.invul > 0) nave.invul -= dt;
    if (nave.tMorte > 0) {
      // nave explodindo: o resto do jogo espera
      nave.tMorte -= dt;
      if (nave.tMorte <= 0) renascer();
      return;
    }

    // nave
    const mov = (teclas.dir ? 1 : 0) - (teclas.esq ? 1 : 0);
    nave.x = limitar(
      nave.x + mov * VEL_NAVE * dt,
      NAVE_W / 2 + 4,
      W - NAVE_W / 2 - 4,
    );
    if (atirando && !tiroJ && tOnda <= 0) {
      tiroJ = { x: nave.x - 1, y: Y_NAVE - 8 };
      bip(880, 0.05);
    }
    if (tOnda > 0) {
      tOnda -= dt;
      return;
    } // faixa de nova onda

    moverTiroJogador(dt);
    moverTirosAliens(dt);
    if (estado !== "jogando") return;

    // formação
    tPasso += dt;
    const iv = intervaloPasso();
    while (tPasso >= iv && estado === "jogando") {
      tPasso -= iv;
      passoFormacao();
    }
    if (estado !== "jogando") return;

    // tiros dos invasores
    tTiroAlien -= dt;
    if (
      tTiroAlien <= 0 &&
      tirosA.length < Math.min(2 + Math.floor((onda - 1) / 2), 4) &&
      vivos > 0
    ) {
      dispararAlien(); // no máximo 2 tiros na tela nas 2 primeiras ondas, até 4 depois
      tTiroAlien = (0.5 + Math.random() * 0.8) / (1 + 0.1 * (onda - 1));
    }

    // OVNI
    if (!ovni) {
      tOvni -= dt;
      if (tOvni <= 0 && vivos >= 8) {
        const d = Math.random() < 0.5 ? 1 : -1;
        ovni = { x: d > 0 ? -34 : W + 2, dir: d };
        tOvni = 18 + Math.random() * 14;
      }
    } else {
      ovni.x += ovni.dir * 75 * dt;
      tSomOvni -= dt;
      if (tSomOvni <= 0) {
        bip(ovni.x % 40 < 20 ? 640 : 820, 0.04, "triangle");
        tSomOvni = 0.14;
      }
      if (ovni.x < -40 || ovni.x > W + 8) ovni = null;
    }

    if (vivos === 0) {
      // onda limpa
      onda++;
      bip(660, 0.1);
      setTimeout(() => bip(880, 0.1), 110);
      setTimeout(() => bip(1100, 0.2), 220);
      novaOnda();
      hud();
    }
  }

  function moverTiroJogador(dt) {
    if (!tiroJ) return;
    let dist = VEL_TIRO * dt;
    while (dist > 0 && tiroJ) {
      // subpassos de 2 px: o tiro não atravessa nada
      const d = Math.min(2, dist);
      dist -= d;
      tiroJ.y -= d;
      if (tiroJ.y < 8) {
        tiroJ = null;
        break;
      }
      if (acertaBunker(tiroJ.x + 1, tiroJ.y)) {
        tiroJ = null;
        break;
      }
      // contra invasores
      for (const a of aliens) {
        if (
          !a.viva ||
          !sobrepoe(tiroJ.x, tiroJ.y, 2, 8, posX(a), posY(a), LARG[a.tipo], ALT)
        )
          continue;
        a.viva = false;
        vivos--;
        pontos += PONTOS[a.tipo];
        efeitos.push({
          x: posX(a) + LARG[a.tipo] / 2 - 11,
          y: posY(a),
          t: 0.22,
        });
        bip(150, 0.08, "sawtooth");
        tiroJ = null;
        ganhouPontos();
        break;
      }
      if (!tiroJ) break;
      // contra o OVNI
      if (
        ovni &&
        sobrepoe(tiroJ.x, tiroJ.y, 2, 8, ovni.x, 22, 16 * PX, 7 * PX)
      ) {
        const p = [50, 100, 150, 300][Math.floor(Math.random() * 4)];
        pontos += p;
        popups.push({ txt: String(p), x: ovni.x + 16, y: 30, t: 1 });
        efeitos.push({ x: ovni.x + 5, y: 22, t: 0.3 });
        bip(1000, 0.2, "triangle");
        ovni = null;
        tiroJ = null;
        ganhouPontos();
        break;
      }
      // tiro contra tiro
      const i = tirosA.findIndex((b) =>
        sobrepoe(tiroJ.x, tiroJ.y, 2, 8, b.x, b.y, 4, 8),
      );
      if (i >= 0) {
        tirosA.splice(i, 1);
        tiroJ = null;
        bip(300, 0.04);
        break;
      }
    }
  }

  function moverTirosAliens(dt) {
    const v = Math.min(220, 130 + 12 * onda);
    tirosA = tirosA.filter((b) => {
      let dist = v * dt,
        vivo = true;
      while (dist > 0 && vivo) {
        const d = Math.min(2, dist);
        dist -= d;
        b.y += d;
        if (b.y + 8 >= CHAO) vivo = false;
        else if (acertaBunker(b.x + 2, b.y + 8)) vivo = false;
        else if (
          nave.tMorte <= 0 &&
          nave.invul <= 0 &&
          sobrepoe(b.x, b.y, 4, 8, nave.x - NAVE_W / 2, Y_NAVE, NAVE_W, NAVE_H)
        ) {
          vivo = false;
          matarNave();
        }
      }
      return vivo;
    });
    if (nave.tMorte > 0) tirosA = []; // a nave explodiu: some com os tiros que sobraram
  }

  function ganhouPontos() {
    $("#i-pts").textContent = pontos;
    if (pontos >= proxExtra) {
      // vida extra a cada 1500 pontos (máximo 5)
      proxExtra += 1500;
      if (vidas < 5) vidas++;
      popups.push({ txt: "VIDA EXTRA", x: W / 2, y: 200, t: 1.4 });
      bip(1200, 0.25, "triangle");
    }
  }

  function matarNave() {
    vidas--;
    nave.tMorte = 1.3;
    tirosA = [];
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2,
        v = 40 + Math.random() * 90;
      particulas.push({
        x: nave.x,
        y: Y_NAVE + 8,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 20,
        vida: 0.6 + Math.random() * 0.6,
      });
    }
    bip(100, 0.5, "sawtooth");
  }
  function renascer() {
    if (vidas <= 0) return fimDeJogo();
    nave.x = W / 2;
    nave.invul = 2.2;
  }

  function fimDeJogo() {
    estado = "fim";
    tFim = performance.now();
    atirando = false;
    if (pontos > recorde) {
      recorde = pontos;
      novoRecorde = true;
      $("#i-rec").textContent = recorde;
      try {
        localStorage.setItem("arcade:invaders", recorde);
      } catch (e) {}
    }
    bip(120, 0.5, "sawtooth");
  }

  function hud() {
    $("#i-pts").textContent = pontos;
    $("#i-onda").textContent = onda;
  }

  // ---------- desenho ----------
  function texto(msg, x, y, tam, cor, alinha = "center") {
    ctx.fillStyle = cor;
    ctx.textAlign = alinha;
    ctx.font = `${tam}px "Press Start 2P", monospace`;
    ctx.fillText(msg, x, y);
  }

  function desenhar() {
    ctx.fillStyle = C.screen;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = C.muted;
    ctx.globalAlpha = 0.45;
    estrelas.forEach((e) => ctx.fillRect(e.x, e.y, 2, 2));
    ctx.globalAlpha = 1;

    ctx.fillStyle = C.accent;
    ctx.fillRect(0, CHAO, W, 2);

    // bunkers (uma faixa por sequência de células cheias)
    bunkers.forEach((bk) => {
      for (let r = 0; r < BK_H; r++) {
        let c = 0;
        while (c < BK_W) {
          if (!bk.c[r * BK_W + c]) {
            c++;
            continue;
          }
          let f = c;
          while (f < BK_W && bk.c[r * BK_W + f]) f++;
          ctx.fillRect(bk.x + c * BP, bk.y + r * BP, (f - c) * BP, BP);
          c = f;
        }
      }
    });

    // invasores (o quadro 1 ou 2 do sprite, conforme o passo da formação)
    for (const a of aliens)
      if (a.viva)
        sp(`invasor${a.tipo}${anim + 1}`, posX(a), posY(a), corDoTipo(a.tipo));

    if (ovni) sp("ovni", ovni.x, 22, C.accent2);
    efeitos.forEach((e) => sp("explosao", e.x, e.y, C.ink));

    // nave (pisca enquanto está invulnerável)
    if (
      nave.tMorte <= 0 &&
      !(nave.invul > 0 && Math.floor(nave.invul * 10) % 2 === 0)
    )
      sp("nave", nave.x - NAVE_W / 2, Y_NAVE, C.accent);

    // tiros
    ctx.fillStyle = C.ink;
    if (tiroJ) ctx.fillRect(tiroJ.x, tiroJ.y, 2, 8);
    ctx.fillStyle = C.accent2;
    const q = Math.floor(relogioAnim * 10) % 2;
    tirosA.forEach((b) => {
      // tiro dos invasores é um zigue-zague de 2 quadros
      for (let i = 0; i < 4; i++)
        ctx.fillRect(
          Math.round(b.x) + ((i + q) % 2) * 2,
          Math.round(b.y) + i * 2,
          2,
          2,
        );
    });

    ctx.fillStyle = C.accent;
    particulas.forEach((p) =>
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2),
    );
    popups.forEach((p) => texto(p.txt, p.x, p.y, 8, C.accent2));

    // rodapé: onda e vidas
    texto(`ONDA ${onda}`, 8, H - 8, 8, C.muted, "left");
    for (let i = 0; i < vidas; i++)
      ctx.drawImage(
        img("nave", C.accent),
        W - 30 - i * 30,
        H - 20,
        13 * PX,
        8 * PX,
      );

    if (estado === "jogando" && tOnda > 0)
      texto(`ONDA ${onda}`, W / 2, 200, 14, C.accent);

    if (estado !== "jogando") {
      ctx.fillStyle = C.screen;
      ctx.globalAlpha = 0.78;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    if (estado === "pronto") {
      texto("SPACE", W / 2, 100, 20, C.accent);
      texto("INVADERS", W / 2, 130, 20, C.accent2);
      const tab = [
        ["A", 30, C.accent2],
        ["B", 20, C.accent],
        ["C", 10, C.ink],
      ];
      tab.forEach(([t, pts, cor], i) => {
        const nome = `invasor${t}1`,
          w = LARG[t];
        sp(nome, 130 + (24 - w) / 2, 168 + i * 30, cor);
        texto(`= ${pts}`, 176, 182 + i * 30, 10, C.ink, "left");
      });
      sp("ovni", 122, 258, C.accent2);
      texto("= ?", 176, 270, 10, C.ink, "left");
      texto("ESPAÇO OU TOQUE", W / 2, 330, 9, C.accent);
      texto("PARA COMEÇAR", W / 2, 346, 9, C.accent);
    }
    if (estado === "pausado") texto("PAUSA", W / 2, 215, 20, C.accent);
    if (estado === "fim") {
      texto("GAME OVER", W / 2, 170, 20, C.accent2);
      texto(`PONTOS: ${pontos}`, W / 2, 210, 11, C.ink);
      texto(`ONDA: ${onda}`, W / 2, 232, 11, C.ink);
      if (novoRecorde) texto("NOVO RECORDE!", W / 2, 262, 10, C.accent);
      texto("ESPAÇO = DE NOVO", W / 2, 310, 9, C.accent);
    }
  }

  function quadro(t) {
    raf = requestAnimationFrame(quadro);
    const dt = Math.min(0.033, (t - (ult || t)) / 1000);
    ult = t;
    atualizar(dt);
    desenhar(); // desenha todo quadro, então o tema novo aparece sozinho
  }

  // ---------- controles ----------
  function iniciarOuReiniciar() {
    if (estado === "pronto") {
      comecar();
      return true;
    }
    if (estado === "fim") {
      if (performance.now() - tFim > 500) {
        resetar();
        comecar();
      }
      return true;
    }
    return false;
  }
  function alternarPausa() {
    if (estado === "jogando") estado = "pausado";
    else if (estado === "pausado") estado = "jogando";
  }

  function aoTeclar(e) {
    const k = e.key;
    if (k === "ArrowLeft" || k === "a" || k === "A") {
      e.preventDefault();
      teclas.esq = true;
    } else if (k === "ArrowRight" || k === "d" || k === "D") {
      e.preventDefault();
      teclas.dir = true;
    } else if (
      k === " " ||
      k === "ArrowUp" ||
      k === "w" ||
      k === "W" ||
      k === "Enter"
    ) {
      e.preventDefault();
      if (!iniciarOuReiniciar() && estado === "jogando") atirando = true;
    } else if (!e.repeat && (k === "p" || k === "P" || k === "Escape"))
      alternarPausa();
  }
  function aoSoltar(e) {
    const k = e.key;
    if (k === "ArrowLeft" || k === "a" || k === "A") teclas.esq = false;
    else if (k === "ArrowRight" || k === "d" || k === "D") teclas.dir = false;
    else if (
      k === " " ||
      k === "ArrowUp" ||
      k === "w" ||
      k === "W" ||
      k === "Enter"
    ) {
      if (k === " ") e.preventDefault(); // Espaço solto não "clica" num botão focado
      atirando = false;
    }
  }
  function soltarTudo() {
    teclas.esq = teclas.dir = false;
    atirando = false;
  }
  function aoMudarVisibilidade() {
    if (document.hidden) {
      soltarTudo();
      if (estado === "jogando") estado = "pausado";
    }
  }
  document.addEventListener("keydown", aoTeclar);
  document.addEventListener("keyup", aoSoltar);
  window.addEventListener("blur", soltarTudo);
  document.addEventListener("visibilitychange", aoMudarVisibilidade);
  document.addEventListener("tema", lerCores);

  // botões ◀ FOGO ▶ (celular): segura para mover/atirar
  const botoes = {
    "#i-esq": () => (teclas.esq = true),
    "#i-dir": () => (teclas.dir = true),
    "#i-fogo": () => (atirando = true),
  };
  const soltaBotao = {
    "#i-esq": () => (teclas.esq = false),
    "#i-dir": () => (teclas.dir = false),
    "#i-fogo": () => (atirando = false),
  };
  Object.keys(botoes).forEach((sel) => {
    const b = $(sel);
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (!iniciarOuReiniciar()) botoes[sel]();
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((ev) =>
      b.addEventListener(ev, soltaBotao[sel]),
    );
  });

  // arrastar o dedo (ou mexer o mouse) sobre o campo move a nave; tocar/clicar atira
  function moverPelaTela(e) {
    const r = cv.getBoundingClientRect();
    const x = (e.clientX - r.left) * (W / r.width);
    nave.x = limitar(x, NAVE_W / 2 + 4, W - NAVE_W / 2 - 4);
  }
  cv.addEventListener("pointerdown", (e) => {
    if (iniciarOuReiniciar()) return;
    if (estado === "pausado") {
      alternarPausa();
      return;
    }
    moverPelaTela(e);
    atirando = true;
  });
  cv.addEventListener("pointermove", (e) => {
    if (
      estado === "jogando" &&
      nave.tMorte <= 0 &&
      (e.pointerType === "mouse" || e.buttons)
    )
      moverPelaTela(e);
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach((ev) =>
    cv.addEventListener(ev, () => (atirando = false)),
  );

  resetar();
  raf = requestAnimationFrame(quadro);

  // função de limpeza: chamada ao voltar para o menu
  return () => {
    cancelAnimationFrame(raf);
    document.removeEventListener("keydown", aoTeclar);
    document.removeEventListener("keyup", aoSoltar);
    window.removeEventListener("blur", soltarTudo);
    document.removeEventListener("visibilitychange", aoMudarVisibilidade);
    document.removeEventListener("tema", lerCores);
  };
}
