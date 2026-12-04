function iniciarFlappy(palco) {
  const W = 320,
    H = 420,
    CHAO = 384; // tela interna e altura do chão
  const BX = 84; // x fixo do passarinho
  const GRAV = 950,
    PULO = -300,
    QUEDA_MAX = 460; // px/s², px/s, px/s
  const LARG = 46,
    ESPACO = 178; // largura do cano e distância entre canos
  const MEDALHAS = [
    [50, "PLATINA"],
    [30, "OURO"],
    [20, "PRATA"],
    [10, "BRONZE"],
  ];
  const POWERS = ["E", "L", "M"]; // Escudo, Lento, Mini

  palco.innerHTML = `
    <div class="placar">
      <span>PONTOS <b id="f-pts">0</b></span>
      <span>MOEDAS <b id="f-moe">0</b></span>
      <span>RECORDE <b id="f-rec">0</b></span>
    </div>
    <div class="moldura moldura-v"><canvas id="f-tela" width="${W}" height="${H}"></canvas></div>
    <div class="opcoes" style="margin:14px 0 0"><button class="btn" id="f-pausa">PAUSA</button></div>
    <p class="dica">ESPAÇO, ↑, W OU TOQUE = VOAR · P = PAUSA</p>
    <p class="dica">MOEDA = +2 · E ESCUDO · L LENTO · M MINI</p>`;

  const cv = $("#f-tela"),
    ctx = cv.getContext("2d");

  // cores do tema lidas uma vez e atualizadas no evento "tema"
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
    recorde = +localStorage.getItem("arcade:flappy") || 0;
  } catch (e) {}
  $("#f-rec").textContent = recorde;

  // estado: "pronto" | "jogando" | "pausado" | "fim"
  let estado,
    ave,
    canos,
    particulas,
    pontos,
    moedas,
    canosPassados,
    tj,
    efeitos,
    invul;
  let noite = 0,
    offBg = 0,
    offChao = 0,
    shake = 0,
    tFim = 0,
    novoRecorde = false,
    medalha = "";
  let raf,
    ult = 0;

  const estrelas = Array.from({ length: 28 }, () => ({
    x: Math.random() * W,
    y: Math.random() * (CHAO - 140),
    f: Math.random() * 6,
  }));
  const nuvens = [
    { x: 30, y: 70, s: 1 },
    { x: 190, y: 120, s: 1.4 },
    { x: 270, y: 45, s: 0.8 },
  ];

  function resetar() {
    ave = { y: H / 2 - 20, vy: 0 };
    canos = [];
    particulas = [];
    pontos = 0;
    moedas = 0;
    canosPassados = 0;
    tj = 0;
    efeitos = { escudo: false, lento: 0, mini: 0 };
    invul = 0;
    novoRecorde = false;
    medalha = "";
    estado = "pronto";
    placar();
  }
  function placar() {
    $("#f-pts").textContent = pontos;
    $("#f-moe").textContent = moedas;
    $("#f-rec").textContent = recorde;
  }
  const raio = () => (efeitos.mini > 0 ? 5.5 : 8.5);

  // ----- canos -----
  function criarCano(x) {
    const gap = Math.max(86, 124 - canosPassados * 1.2); // o vão encolhe aos poucos
    // a partir do 6º cano, alguns sobem e descem
    const movel =
      canosPassados >= 5 &&
      Math.random() < Math.min(0.7, (canosPassados - 4) * 0.1);
    const amp = movel ? 18 + Math.random() * 16 : 0;
    const lo = 44 + gap / 2 + amp,
      hi = CHAO - 44 - gap / 2 - amp;
    const ant = canos.length ? canos[canos.length - 1].base : (lo + hi) / 2;
    let base = lo + Math.random() * (hi - lo);
    base = Math.max(
      lo,
      Math.min(hi, Math.max(ant - 120, Math.min(ant + 120, base)))
    ); // vão alcançável
    const sorte = Math.random();
    const item =
      sorte < 0.5
        ? { t: "moeda" }
        : sorte < 0.62
        ? { t: POWERS[Math.floor(Math.random() * 3)] }
        : null;
    canos.push({
      x,
      gap,
      base,
      amp,
      y: base,
      movel,
      fase: Math.random() * 6,
      freq: 1.2 + Math.random() * 0.8,
      passou: false,
      item,
      oy: (Math.random() - 0.5) * gap * 0.4,
    });
  }

  function circRet(cx, cy, r, rx, ry, rw, rh) {
    const nx = Math.max(rx, Math.min(cx, rx + rw)),
      ny = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - nx,
      dy = cy - ny;
    return dx * dx + dy * dy < r * r;
  }
  function bateuCano(p, r) {
    const topo = p.y - p.gap / 2,
      base = p.y + p.gap / 2;
    return (
      circRet(BX, ave.y, r, p.x, 0, LARG, topo) ||
      circRet(BX, ave.y, r, p.x - 3, topo - 14, LARG + 6, 14) ||
      circRet(BX, ave.y, r, p.x, base, LARG, CHAO - base) ||
      circRet(BX, ave.y, r, p.x - 3, base, LARG + 6, 14)
    );
  }

  // ----- partículas -----
  function soltar(x, y, n, cor, vel = 120, vida = 0.5, tam = 3) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2,
        v = vel * (0.4 + Math.random() * 0.6);
      particulas.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        vida,
        max: vida,
        cor,
        tam,
      });
    }
  }

  // ----- regras -----
  function comecar() {
    estado = "jogando";
    tj = 0;
    ave.vy = PULO;
  }
  function pular() {
    ave.vy = PULO;
    bip(600, 0.05);
    soltar(BX - 8, ave.y + 6, 3, C.muted, 40, 0.3, 3);
  }
  function entrada() {
    if (estado === "pronto") {
      comecar();
      pular();
    } else if (estado === "jogando") pular();
    else if (estado === "pausado") alternarPausa();
    else if (estado === "fim" && performance.now() - tFim > 500) {
      resetar();
      comecar();
      pular();
    }
  }
  function alternarPausa() {
    if (estado === "jogando") estado = "pausado";
    else if (estado === "pausado") estado = "jogando";
    else return;
    $("#f-pausa").textContent = estado === "pausado" ? "CONTINUAR" : "PAUSA";
  }

  function bater(origem) {
    if (efeitos.escudo) {
      // o escudo absorve uma batida, empurra para cima e dá 1,2 s de invulnerabilidade
      efeitos.escudo = false;
      invul = 1.2;
      ave.vy = PULO;
      if (origem === "chao") ave.y = CHAO - raio() - 1;
      soltar(BX, ave.y, 12, C.food, 150, 0.5, 3);
      bip(200, 0.15);
      return;
    }
    if (invul > 0) {
      if (origem === "chao") {
        ave.vy = PULO;
        ave.y = CHAO - raio() - 1;
      }
      return;
    }
    morrer();
  }

  function morrer() {
    estado = "fim";
    tFim = performance.now();
    shake = 0.35;
    soltar(BX, ave.y, 16, C.accent, 170, 0.8, 4);
    soltar(BX, ave.y, 8, C.food, 170, 0.8, 4);
    bip(120, 0.4, "sawtooth");
    medalha = (MEDALHAS.find(([min]) => pontos >= min) || [0, ""])[1];
    if (pontos > recorde) {
      recorde = pontos;
      novoRecorde = true;
      try {
        localStorage.setItem("arcade:flappy", recorde);
      } catch (e) {}
    }
    placar();
  }

  function pegar(item) {
    if (item.t === "moeda") {
      moedas++;
      pontos += 2;
      bip(900, 0.06);
    } else {
      if (item.t === "E") efeitos.escudo = true;
      if (item.t === "L") efeitos.lento = 6;
      if (item.t === "M") efeitos.mini = 8;
      bip(700, 0.12, "triangle");
    }
    soltar(BX + 14, ave.y, 8, C.accent2, 110, 0.4, 3);
    placar();
  }

  // ----- atualização -----
  function atualizar(dt) {
    noite += ((Math.floor(pontos / 10) % 2) - noite) * Math.min(1, dt * 1.5); // dia ↔ noite a cada 10 pontos
    if (shake > 0) shake -= dt;

    if (estado === "pausado") return;

    particulas = particulas.filter((p) => (p.vida -= dt) > 0);
    particulas.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
    });

    if (estado === "pronto") {
      ave.y = H / 2 - 20 + Math.sin(performance.now() / 250) * 6;
      offBg += 20 * dt;
      offChao += 40 * dt;
      return;
    }
    if (estado === "fim") {
      if (ave.y < CHAO - 8) {
        ave.vy = Math.min(QUEDA_MAX, ave.vy + GRAV * dt);
        ave.y = Math.min(CHAO - 8, ave.y + ave.vy * dt);
      }
      return;
    }

    // timers dos efeitos usam o tempo real; o mundo usa o tempo "dilatado"
    if (efeitos.lento > 0) efeitos.lento -= dt;
    if (efeitos.mini > 0) efeitos.mini -= dt;
    if (invul > 0) invul -= dt;
    const dm = dt * (efeitos.lento > 0 ? 0.7 : 1);
    tj += dm;
    const r = raio();

    ave.vy = Math.min(QUEDA_MAX, ave.vy + GRAV * dm);
    ave.y += ave.vy * dm;
    if (ave.y < r) {
      ave.y = r;
      ave.vy = 0;
    }
    if (ave.y + r >= CHAO) return bater("chao");

    const vel = 105 + Math.min(70, canosPassados * 2.2); // acelera com o tempo
    offBg += vel * dm;
    offChao += vel * dm;
    if (!canos.length || canos[canos.length - 1].x < W - ESPACO)
      criarCano(W + 10);

    for (const p of canos) {
      p.x -= vel * dm;
      p.y = p.base + Math.sin(tj * p.freq + p.fase) * p.amp;
      if (invul <= 0 && bateuCano(p, r)) {
        bater("cano");
        if (estado === "fim") return;
      }
      if (!p.passou && p.x + LARG < BX - r) {
        p.passou = true;
        canosPassados++;
        pontos++;
        bip(700, 0.04);
        placar();
      }
      if (p.item) {
        const ix = p.x + LARG / 2,
          iy = p.y + p.oy;
        const dx = BX - ix,
          dy = ave.y - iy;
        const rr = r + (p.item.t === "moeda" ? 8 : 11);
        if (dx * dx + dy * dy < rr * rr) {
          pegar(p.item);
          p.item = null;
        }
      }
    }
    canos = canos.filter((p) => p.x + LARG + 10 > 0);
  }

  // ----- desenho -----
  function pixels(nome, cx, cy, px, c1, c2) {
    const m = SPRITES[nome];
    const w = m[0].length * px,
      h = m.length * px;
    m.forEach((linha, y) =>
      [...linha].forEach((ch, x) => {
        if (ch === ".") return;
        ctx.fillStyle = ch === "#" ? c1 : c2;
        ctx.fillRect(
          cx - w / 2 + x * px,
          cy - h / 2 + y * px,
          px + 0.4,
          px + 0.4
        );
      })
    );
  }
  function texto(msg, x, y, tam = 16, cor = C.accent) {
    ctx.font = `${tam}px "Press Start 2P", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.lineJoin = "round";
    ctx.lineWidth = 4;
    ctx.strokeStyle = C.screen;
    ctx.strokeText(msg, x, y);
    ctx.fillStyle = cor;
    ctx.fillText(msg, x, y);
  }

  function fundo() {
    ctx.fillStyle = C.screen;
    ctx.fillRect(0, 0, W, H);
    // estrelas (noite) e nuvens (dia)
    const t = performance.now() / 1000;
    ctx.fillStyle = C.ink;
    estrelas.forEach((e) => {
      ctx.globalAlpha = noite * (0.4 + 0.6 * Math.abs(Math.sin(t + e.f)));
      ctx.fillRect(Math.round(e.x), Math.round(e.y), 2, 2);
    });
    ctx.fillStyle = C.muted;
    ctx.globalAlpha = (1 - noite) * 0.35;
    nuvens.forEach((n) => {
      const x =
        ((((n.x - offBg * 0.1 * n.s) % (W + 80)) + W + 80) % (W + 80)) - 40;
      ctx.fillRect(x, n.y, 44 * n.s, 10 * n.s);
      ctx.fillRect(x + 8 * n.s, n.y - 8 * n.s, 28 * n.s, 8 * n.s);
      ctx.fillRect(x + 16 * n.s, n.y - 14 * n.s, 12 * n.s, 6 * n.s);
    });
    // sol e lua (os mesmos sprites do menu)
    ctx.globalAlpha = 1 - noite;
    pixels("sol", W - 55, 70, 3, C.food, C.food);
    ctx.globalAlpha = noite;
    pixels("lua", W - 55, 70, 3, C.ink, C.ink);
    ctx.globalAlpha = 1;
    // colinas distantes (parallax)
    ctx.fillStyle = C.muted;
    ctx.globalAlpha = 0.22;
    const d = offBg * 0.25;
    for (let i = -1; i < W / 24 + 2; i++) {
      const idx = i + Math.floor(d / 24);
      const h = 26 + (Math.abs(idx * 53) % 7) * 8;
      ctx.fillRect(i * 24 - (d % 24), CHAO - h, 24, h);
    }
    ctx.globalAlpha = 1;
    if (noite > 0.01) {
      ctx.fillStyle = "#000";
      ctx.globalAlpha = 0.3 * noite;
      ctx.fillRect(0, 0, W, CHAO);
      ctx.globalAlpha = 1;
    }
  }

  function desenharCanos() {
    for (const p of canos) {
      const topo = p.y - p.gap / 2,
        base = p.y + p.gap / 2;
      const cor = p.movel ? C.accent2 : C.accent; // cano móvel tem outra cor
      ctx.fillStyle = cor;
      ctx.fillRect(p.x, 0, LARG, topo);
      ctx.fillRect(p.x, base, LARG, CHAO - base);
      ctx.fillRect(p.x - 3, topo - 14, LARG + 6, 14);
      ctx.fillRect(p.x - 3, base, LARG + 6, 14);
      // brilho e sombra
      ctx.fillStyle = "rgba(255,255,255,0.25)";
      ctx.fillRect(p.x + 5, 0, 4, topo - 14);
      ctx.fillRect(p.x + 5, base + 14, 4, CHAO - base - 14);
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(p.x + LARG - 9, 0, 9, topo - 14);
      ctx.fillRect(p.x + LARG - 9, base + 14, 9, CHAO - base - 14);
      ctx.strokeStyle = C.screen;
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x - 2, topo - 13, LARG + 4, 12);
      ctx.strokeRect(p.x - 2, base + 1, LARG + 4, 12);
      // item no vão
      if (p.item) {
        const ix = p.x + LARG / 2,
          iy = p.y + p.oy;
        if (p.item.t === "moeda") {
          const w = Math.max(
            2,
            10 * Math.abs(Math.cos(performance.now() / 180 + p.fase))
          );
          ctx.fillStyle = C.food;
          ctx.fillRect(ix - w / 2, iy - 8, w, 16);
          ctx.fillStyle = C.screen;
          ctx.fillRect(ix - w / 2 + 2, iy - 5, Math.max(0, w - 4), 10);
        } else {
          const pulso = Math.sin(performance.now() / 120) * 1.5;
          ctx.fillStyle = C.accent2;
          ctx.fillRect(
            ix - 10 - pulso,
            iy - 10 - pulso,
            20 + pulso * 2,
            20 + pulso * 2
          );
          ctx.fillStyle = C.screen;
          ctx.font = '11px "Press Start 2P", monospace';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(p.item.t, ix + 1, iy + 1);
          ctx.textBaseline = "alphabetic";
        }
      }
    }
  }

  function desenharChao() {
    ctx.fillStyle = C.panel;
    ctx.fillRect(0, CHAO, W, H - CHAO);
    ctx.fillStyle = C.ink;
    ctx.fillRect(0, CHAO, W, 3);
    ctx.fillStyle = C.muted;
    ctx.globalAlpha = 0.5;
    for (let x = -(offChao % 16); x < W; x += 16)
      ctx.fillRect(x, CHAO + 12, 8, 8);
    ctx.globalAlpha = 1;
  }

  function desenharAve() {
    if (invul > 0 && Math.floor(invul * 10) % 2 === 0) return; // pisca enquanto invulnerável
    const esc = efeitos.mini > 0 ? 0.65 : 1;
    const ang = Math.max(-0.5, Math.min(1.1, ave.vy / 450));
    ctx.save();
    ctx.translate(BX, ave.y);
    ctx.rotate(estado === "fim" ? 1.4 : ang);
    ctx.scale(esc, esc);
    pixels("passaro", 0, 0, 2, C.accent, C.food);
    ctx.restore();
    if (efeitos.escudo) {
      ctx.strokeStyle = C.food;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(BX, ave.y, 17 * esc + 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function desenharHud() {
    if (estado === "jogando" || estado === "pausado")
      texto(String(pontos), W / 2, 50, 26);
    // efeitos ativos no canto
    let y = 22;
    const lista = [];
    if (efeitos.escudo) lista.push("E");
    if (efeitos.lento > 0) lista.push("L " + Math.ceil(efeitos.lento));
    if (efeitos.mini > 0) lista.push("M " + Math.ceil(efeitos.mini));
    ctx.textAlign = "left";
    lista.forEach((s) => {
      ctx.font = '10px "Press Start 2P", monospace';
      ctx.lineWidth = 4;
      ctx.strokeStyle = C.screen;
      ctx.strokeText(s, 10, y);
      ctx.fillStyle = C.food;
      ctx.fillText(s, 10, y);
      y += 16;
    });
  }

  function desenhar() {
    ctx.save();
    if (shake > 0)
      ctx.translate(
        (Math.random() - 0.5) * 10 * shake * 3,
        (Math.random() - 0.5) * 10 * shake * 3
      );
    fundo();
    desenharCanos();
    desenharChao();
    particulas.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.vida / p.max);
      ctx.fillStyle = p.cor;
      ctx.fillRect(p.x, p.y, p.tam, p.tam);
    });
    ctx.globalAlpha = 1;
    desenharAve();
    desenharHud();
    ctx.restore();

    if (estado !== "jogando") {
      if (estado !== "pronto") {
        ctx.fillStyle = C.screen;
        ctx.globalAlpha = 0.6;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
      }
      if (estado === "pronto") {
        texto("FLAPPY", W / 2, 130, 24);
        texto("TOQUE OU ESPAÇO", W / 2, 175, 9);
        texto("E ESCUDO · L LENTO · M MINI", W / 2, 320, 7, C.muted);
      }
      if (estado === "pausado") texto("PAUSA", W / 2, 200, 22);
      if (estado === "fim") {
        texto("GAME OVER", W / 2, 150, 22);
        texto(`PONTOS: ${pontos}`, W / 2, 190, 11);
        if (novoRecorde) texto("NOVO RECORDE!", W / 2, 215, 9, C.food);
        if (medalha) texto(`MEDALHA: ${medalha}`, W / 2, 240, 9, C.food);
        texto("ESPAÇO OU TOQUE", W / 2, 280, 9);
      }
    }
  }

  function quadro(t) {
    raf = requestAnimationFrame(quadro);
    const dt = Math.min(0.05, (t - ult) / 1000 || 0); // tempo delta, limitado
    ult = t;
    atualizar(dt);
    desenhar();
  }

  // ----- controles -----
  function aoTeclar(e) {
    if (
      e.key === " " ||
      e.key === "ArrowUp" ||
      e.key === "w" ||
      e.key === "W"
    ) {
      e.preventDefault();
      if (!e.repeat) entrada();
    } else if (e.key === "p" || e.key === "P" || e.key === "Escape") {
      alternarPausa();
    }
  }
  function aoSumir() {
    if (document.hidden && estado === "jogando") alternarPausa(); // pausa sozinho ao trocar de aba
  }
  document.addEventListener("keydown", aoTeclar);
  document.addEventListener("visibilitychange", aoSumir);
  document.addEventListener("tema", lerCores);
  cv.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    entrada();
  });
  $("#f-pausa").addEventListener("click", (e) => {
    alternarPausa();
    e.currentTarget.blur(); // para o Espaço não "clicar" o botão de novo
  });

  resetar();
  raf = requestAnimationFrame(quadro);

  // função de limpeza: chamada ao sair do jogo
  return () => {
    cancelAnimationFrame(raf);
    document.removeEventListener("keydown", aoTeclar);
    document.removeEventListener("visibilitychange", aoSumir);
    document.removeEventListener("tema", lerCores);
  };
}
