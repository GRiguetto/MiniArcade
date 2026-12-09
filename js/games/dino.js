function iniciarDino(palco) {
  const W = 480, H = 200, CHAO = 168, DX = 64; // tela interna, linha do chão, x fixo do dino
  const PXS = 3; // tamanho de cada "pixel" dos sprites na tela
  const GRAV = 2200;
  const CUSTO_CONT = 10; // ossos para continuar depois de morrer (1x por corrida)

  // loja: cada upgrade tem níveis e um custo por nível
  const UPS = [
    { id: "pulo", nome: "PULO ALTO", max: 3, custo: [8, 16, 28], desc: "+6% de altura por nível" },
    { id: "escudo", nome: "ESCUDO INICIAL", max: 2, custo: [15, 30], desc: "começa a corrida com escudo" },
    { id: "ima", nome: "ÍMÃ DE OSSOS", max: 3, custo: [6, 12, 20], desc: "puxa os ossos de mais longe" },
    { id: "duplo", nome: "PULO DUPLO", max: 1, custo: [40], desc: "um pulo extra no ar" },
    { id: "reflexo", nome: "REFLEXO", max: 3, custo: [10, 20, 30], desc: "o jogo acelera mais devagar" },
    { id: "dobro", nome: "OSSOS EM DOBRO", max: 1, custo: [50], desc: "cada osso vale 2" },
  ];

  palco.innerHTML = `
    <div class="placar">
      <span>PONTOS <b id="d-pts">0</b></span>
      <span>OSSOS <b id="d-oss">0</b></span>
      <span>RECORDE <b id="d-rec">0</b></span>
    </div>
    <div class="moldura"><canvas id="d-tela" width="${W}" height="${H}"></canvas></div>
    <div class="opcoes" style="margin:12px 0 0">
      <button class="btn" id="d-lojab">LOJA</button>
      <button class="btn" id="d-cont" hidden>CONTINUAR (${CUSTO_CONT})</button>
      <button class="btn" id="d-pausa">PAUSA</button>
    </div>
    <div class="dino-acoes">
      <button class="btn" id="d-pular">PULAR</button>
      <button class="btn" id="d-abaixar">AGACHAR</button>
    </div>
    <div class="loja" id="d-loja" hidden>
      <p class="loja-t">LOJA · OSSOS: <b id="d-banco">0</b></p>
      <div id="d-itens"></div>
    </div>
    <p class="dica">ESPAÇO OU ↑ = PULAR (SEGURE = MAIS ALTO) · ↓ = AGACHAR</p>
    <p class="dica">P = PAUSA · L = LOJA · C = CONTINUAR · E ESCUDO · T TURBO · B BOMBA</p>`;

  const cv = $("#d-tela"),
    ctx = cv.getContext("2d");

  // ----- progresso salvo: recorde, ossos e upgrades -----
  let save = { rec: 0, ossos: 0, up: {} };
  try {
    const s = JSON.parse(localStorage.getItem("arcade:dino"));
    if (s) save = { rec: +s.rec || 0, ossos: +s.ossos || 0, up: s.up || {} };
  } catch (e) {}
  const nivel = (id) => save.up[id] || 0;
  function salvar() {
    try {
      localStorage.setItem("arcade:dino", JSON.stringify(save));
    } catch (e) {}
  }

  let C;
  function lerCores() {
    const s = getComputedStyle(document.documentElement);
    const g = (v) => s.getPropertyValue(v).trim();
    C = { screen: g("--screen"), accent: g("--accent"), accent2: g("--accent2"), food: g("--food"),
          muted: g("--muted"), panel: g("--panel"), ink: g("--ink") };
  }
  lerCores();

  // estado: "pronto" | "jogando" | "pausado" | "fim"
  let estado, dino, obst, ossos, itens, meteoros, particulas, popups;
  let pontosF, pontos, ossosRun, tj, escudos, turbo, invul, bufferPulo;
  let distSpawn, tMeteoro, usouCont, novoRecorde, marco, piscaMarco;
  let seguraPulo = false, abaixaTeclado = false, abaixaBotao = false;
  let emTurbo = false, caindo = false;
  let noite = 0, offChao = 0, offBg = 0, shake = 0, tFim = 0, vel = 250;
  let raf, ult = 0;

  const estrelas = Array.from({ length: 24 }, () => ({ x: Math.random() * W, y: Math.random() * 90, f: Math.random() * 6 }));
  const nuvens = [{ x: 60, y: 40, s: 1 }, { x: 250, y: 70, s: 1.4 }, { x: 400, y: 28, s: 0.8 }];

  const dim = (spr) => ({ w: SPRITES[spr][0].length * PXS, h: SPRITES[spr].length * PXS });

  function resetar() {
    dino = { y: CHAO, vy: 0, noChao: true, pulos: 0 };
    obst = [];
    ossos = [];
    itens = [];
    meteoros = [];
    particulas = [];
    popups = [];
    pontosF = 0;
    pontos = 0;
    ossosRun = 0;
    tj = 0;
    escudos = nivel("escudo");
    turbo = 0;
    emTurbo = false;
    caindo = false;
    invul = 0;
    bufferPulo = 0;
    distSpawn = 260;
    tMeteoro = 3;
    usouCont = false;
    novoRecorde = false;
    marco = 0;
    piscaMarco = 0;
    vel = 250;
    estado = "pronto";
    atualizarUI();
  }

  function atualizarUI() {
    $("#d-pts").textContent = pontos;
    $("#d-oss").textContent = save.ossos;
    $("#d-rec").textContent = save.rec;
    $("#d-banco").textContent = save.ossos;
    $("#d-cont").hidden = !(estado === "fim" && !usouCont && save.ossos >= CUSTO_CONT);
    $("#d-lojab").disabled = !(estado === "pronto" || estado === "fim");
  }

  // ----- loja -----
  function desenharLoja() {
    $("#d-itens").innerHTML = UPS.map((u) => {
      const n = nivel(u.id);
      const maxed = n >= u.max;
      const custo = maxed ? 0 : u.custo[n];
      const pips = "●".repeat(n) + "○".repeat(u.max - n);
      return `<button class="btn" data-u="${u.id}" ${maxed || save.ossos < custo ? "disabled" : ""}>
        <span>${u.nome} ${pips}</span><span>${maxed ? "MAX" : custo + " OSSOS"}</span>
        <small>${u.desc}</small></button>`;
    }).join("");
  }
  function alternarLoja(abrir) {
    const el = $("#d-loja");
    el.hidden = abrir === undefined ? !el.hidden : !abrir;
    if (!el.hidden) desenharLoja();
  }
  $("#d-itens").addEventListener("click", (e) => {
    const b = e.target.closest("[data-u]");
    if (!b) return;
    const u = UPS.find((x) => x.id === b.dataset.u);
    const n = nivel(u.id);
    if (n >= u.max || save.ossos < u.custo[n]) return;
    save.ossos -= u.custo[n];
    save.up[u.id] = n + 1;
    salvar();
    bip(700, 0.1, "triangle");
    escudos = nivel("escudo");
    desenharLoja();
    atualizarUI();
  });

  // ----- criação de obstáculos -----
  function criarCacto(x, spr) {
    const d = dim(spr);
    const o = { tipo: "cacto", spr, x, y: CHAO - d.h, w: d.w, h: d.h, ox: 4, passou: false, folga: 999 };
    obst.push(o);
    return o;
  }

  function arcoDeOssos(x0, x1, yBase, altura) {
    for (let k = 0; k < 5; k++) {
      const t = k / 4;
      ossos.push({ x: x0 + (x1 - x0) * t, y: yBase - Math.sin(t * Math.PI) * altura, fase: Math.random() * 6 });
    }
  }

  function spawnar() {
    const x0 = W + 20;
    const r = Math.random();
    let larg = 0;
    const chancePtero = pontos >= 200 ? Math.min(0.35, 0.15 + (pontos - 200) / 2000) : 0;
    const chanceBuraco = pontos >= 120 ? 0.16 : 0;

    if (r < chancePtero) {
      // pterodáctilo em 3 alturas: alto (passa por cima), médio (agache) e baixo (pule)
      const alt = [CHAO - 100, CHAO - 60, CHAO - 34][Math.floor(Math.random() * 3)];
      const d = dim("pteroA");
      obst.push({ tipo: "ptero", spr: "pteroA", x: x0, y: alt, w: d.w, h: d.h, ox: 7, passou: false, folga: 999 });
      larg = d.w;
    } else if (r < chancePtero + chanceBuraco) {
      const w = 56 + Math.random() * 30;
      obst.push({ tipo: "buraco", x: x0, y: CHAO, w, h: 0, passou: false });
      arcoDeOssos(x0 + 4, x0 + w - 4, CHAO - 40, 40);
      larg = w;
    } else {
      // grupo de 1 a 3 cactos, pequenos e grandes misturados
      const n = 1 + Math.floor(Math.random() * (pontos > 400 ? 3 : 2));
      let x = x0, maxH = 0;
      for (let i = 0; i < n; i++) {
        const o = criarCacto(x, Math.random() < 0.5 ? "cactoP" : "cactoG");
        x += o.w + 3;
        maxH = Math.max(maxH, o.h);
      }
      larg = x - x0;
      if (Math.random() < 0.6) arcoDeOssos(x0 - 8, x0 + larg + 8, CHAO - maxH - 16, 20);
    }
    // ossos soltos e power-ups de vez em quando
    if (Math.random() < 0.12) for (let k = 0; k < 3; k++) ossos.push({ x: x0 + larg + 60 + k * 22, y: CHAO - 16, fase: k });
    if (Math.random() < 0.08) itens.push({ t: ["E", "T", "B"][Math.floor(Math.random() * 3)], x: x0 + larg + 120, y: CHAO - 62 });

    distSpawn = Math.max(200, vel * 0.78) + larg + Math.random() * vel * 0.7;
  }

  // ----- partículas e textos flutuantes -----
  function soltar(x, y, n, cor, v = 140, vida = 0.5, tam = 3) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = v * (0.4 + Math.random() * 0.6);
      particulas.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, vida, max: vida, cor, tam });
    }
  }
  const aviso = (txt, x, y) => popups.push({ txt, x, y, t: 0.9 });

  // ----- controles -----
  const abaixando = () => abaixaTeclado || abaixaBotao;

  function pular() {
    if (dino.noChao) {
      dino.vy = -640 * (1 + 0.06 * nivel("pulo"));
      dino.noChao = false;
      dino.pulos = 1;
      bip(520, 0.06);
      soltar(DX + 14, CHAO, 3, C.muted, 60, 0.3, 3);
    } else if (nivel("duplo") && dino.pulos === 1) {
      dino.vy = -560 * (1 + 0.04 * nivel("pulo"));
      dino.pulos = 2;
      bip(700, 0.06);
      soltar(DX + 22, dino.y - 4, 6, C.accent2, 80, 0.3, 3);
    } else bufferPulo = 0.12; // apertou um pouco antes de pousar: vale quando pousar
  }

  function comecar() {
    estado = "jogando";
    alternarLoja(false);
    atualizarUI();
  }

  function acaoPular(apertou) {
    if (!apertou) {
      seguraPulo = false;
      return;
    }
    seguraPulo = true;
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
    $("#d-pausa").textContent = estado === "pausado" ? "CONTINUAR" : "PAUSA";
  }

  function reviver() {
    if (estado !== "fim" || usouCont || save.ossos < CUSTO_CONT) return;
    save.ossos -= CUSTO_CONT;
    salvar();
    usouCont = true;
    obst = obst.filter((o) => o.x > DX + 320); // limpa o que está em cima do dino
    meteoros = [];
    dino.y = CHAO;
    dino.vy = 0;
    dino.noChao = true;
    caindo = false;
    invul = 2;
    estado = "jogando";
    bip(660, 0.2, "triangle");
    atualizarUI();
  }

  // ----- regras -----
  function morrer(causa) {
    estado = "fim";
    tFim = performance.now();
    shake = 0.35;
    soltar(DX + 22, dino.y - 22, 18, C.accent, 190, 0.8, 4);
    bip(120, 0.45, "sawtooth");
    if (pontos > save.rec) {
      save.rec = pontos;
      novoRecorde = true;
    }
    salvar();
    atualizarUI();
  }

  function pegarItem(t) {
    if (t === "E") {
      escudos = Math.min(3, escudos + 1);
      aviso("ESCUDO!", DX, dino.y - 70);
    } else if (t === "T") {
      turbo = 4;
      emTurbo = true;
      aviso("TURBO!", DX, dino.y - 70);
    } else if (t === "B") {
      let n = 0;
      obst.forEach((o) => {
        if (o.tipo === "buraco" || o.x > W) return;
        soltar(o.x + o.w / 2, o.y + o.h / 2, 8, C.accent2, 160, 0.5, 3);
        o.morto = true;
        n++;
      });
      obst = obst.filter((o) => !o.morto);
      meteoros = [];
      shake = 0.3;
      aviso("BOMBA!", DX, dino.y - 70);
    }
    bip(800, 0.14, "triangle");
  }

  function caixaDino() {
    return abaixando() && dino.noChao
      ? { x: DX + 6, y: dino.y - 22, w: 44, h: 22 }
      : { x: DX + 12, y: dino.y - 44, w: 30, h: 44 };
  }
  const sobrepoe = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  // ----- atualização -----
  function atualizar(dt) {
    noite += ((Math.floor(pontos / 300) % 2) - noite) * Math.min(1, dt * 1.5); // dia ↔ noite a cada 300 pontos
    if (shake > 0) shake -= dt;
    if (piscaMarco > 0) piscaMarco -= dt;
    if (estado === "pausado") return;

    particulas = particulas.filter((p) => (p.vida -= dt) > 0);
    particulas.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt;
    });
    popups = popups.filter((p) => (p.t -= dt) > 0);
    popups.forEach((p) => (p.y -= 22 * dt));

    if (estado === "pronto") {
      offChao += 30 * dt;
      offBg += 10 * dt;
      return;
    }
    if (estado === "fim") return;

    // ----- corrida -----
    const base = Math.min(620, 250 + pontos * 0.35 * (1 - 0.12 * nivel("reflexo")));
    if (turbo > 0) turbo -= dt;
    if (invul > 0) invul -= dt;
    vel = base * (turbo > 0 ? 1.7 : 1);
    tj += dt;
    pontosF += (vel * dt) / 25;
    pontos = Math.floor(pontosF);
    offChao += vel * dt;
    offBg += vel * dt;
    if (Math.floor(pontos / 100) > marco) {
      marco = Math.floor(pontos / 100);
      piscaMarco = 1;
      bip(880, 0.1);
    }
    if (emTurbo && turbo <= 0) {
      // fim do turbo: 1 s de invulnerabilidade para não morrer na saída
      emTurbo = false;
      turbo = 0;
      invul = Math.max(invul, 1);
    }
    if (bufferPulo > 0) bufferPulo -= dt;

    // dino: gravidade maior ao soltar o pulo (pulo curto) e ao agachar no ar (queda rápida)
    let g = GRAV;
    if (dino.vy < 0 && !seguraPulo) g *= 2;
    if (!dino.noChao && abaixando()) g *= 2.4;
    dino.vy += g * dt;
    dino.y += dino.vy * dt;
    const centro = DX + 26;
    const sobreBuraco = turbo <= 0 && invul <= 0 &&
      obst.some((o) => o.tipo === "buraco" && centro > o.x + 8 && centro < o.x + o.w - 8);
    if (sobreBuraco && dino.y >= CHAO) caindo = true; // pisou no buraco: não tem volta
    if (caindo) dino.vy = Math.max(dino.vy, 300);
    if (dino.y >= CHAO && !caindo) {
      dino.y = CHAO;
      dino.vy = 0;
      if (!dino.noChao) {
        dino.noChao = true;
        dino.pulos = 0;
        soltar(DX + 22, CHAO, 3, C.muted, 50, 0.25, 3);
        if (bufferPulo > 0) {
          bufferPulo = 0;
          pular();
        }
      }
    }
    if (dino.y >= CHAO + 30) return morrer("queda");

    // obstáculos
    distSpawn -= vel * dt;
    if (distSpawn <= 0) spawnar();
    const cx = caixaDino();
    for (const o of obst) {
      o.x -= (vel + (o.tipo === "ptero" ? 40 : 0)) * dt;
      if (o.tipo === "ptero") o.spr = Math.floor(tj * 8) % 2 ? "pteroB" : "pteroA";
      if (o.tipo === "buraco" || o.morto) continue;
      const hb = { x: o.x + o.ox, y: o.y + 3, w: o.w - o.ox * 2, h: o.h - 6 };
      if (sobrepoe(cx, hb)) {
        if (turbo > 0) {
          o.morto = true;
          pontosF += 10;
          soltar(o.x + o.w / 2, o.y + o.h / 2, 10, C.accent2, 180, 0.5, 3);
          bip(300, 0.05, "square");
        } else if (invul > 0) {
          // invulnerável: atravessa
        } else if (escudos > 0) {
          escudos--;
          invul = 0.9;
          o.morto = true;
          shake = 0.2;
          soltar(DX + 22, dino.y - 22, 14, C.food, 160, 0.5, 3);
          bip(200, 0.15);
        } else return morrer("batida");
      } else if (!o.passou) {
        // "raspão": quanto mais perto passa sem encostar, melhor o bônus
        if (cx.x + cx.w > hb.x && cx.x < hb.x + hb.w) {
          const folga = cx.y + cx.h <= hb.y ? hb.y - (cx.y + cx.h) : cx.y >= hb.y + hb.h ? cx.y - (hb.y + hb.h) : 999;
          o.folga = Math.min(o.folga, folga);
        }
        if (o.x + o.w < DX + 8) {
          o.passou = true;
          if (o.folga < 12) {
            pontosF += 5;
            ossosGanha(1);
            aviso("RASPÃO! +5", DX + 10, dino.y - 60);
          }
        }
      }
    }
    obst = obst.filter((o) => !o.morto && o.x + o.w > -30);

    // ossos (com ímã)
    const alcance = nivel("ima") * 35;
    const dcx = DX + 22, dcy = dino.y - 22;
    for (const b of ossos) {
      b.x -= vel * dt;
      const dx = dcx - b.x, dy = dcy - b.y, d = Math.hypot(dx, dy);
      if (alcance && d < alcance + 30 && d > 1) {
        b.x += (dx / d) * 520 * dt;
        b.y += (dy / d) * 520 * dt;
      }
      if (d < 22) {
        b.pego = true;
        ossosGanha(nivel("dobro") ? 2 : 1);
        bip(900, 0.05);
      }
    }
    ossos = ossos.filter((b) => !b.pego && b.x > -20);

    // power-ups
    for (const it of itens) {
      it.x -= vel * dt;
      if (Math.hypot(dcx - it.x, dcy - it.y) < 26) {
        it.pego = true;
        pegarItem(it.t);
      }
    }
    itens = itens.filter((it) => !it.pego && it.x > -20);

    // meteoros: só à noite e depois dos 250 pontos; aviso → queda → viram pedras no chão
    if (noite > 0.6 && pontos >= 250) {
      tMeteoro -= dt;
      if (tMeteoro <= 0) {
        meteoros.push({ x: DX + 190 + Math.random() * (W - DX - 230), y: -20, aviso: 0.9 });
        tMeteoro = 2.2 + Math.random() * 2;
      }
    }
    for (const m of meteoros) {
      if (m.aviso > 0) {
        m.aviso -= dt;
        continue;
      }
      m.y += 760 * dt;
      if (m.y >= CHAO - 12) {
        m.fim = true;
        const d = dim("pedra");
        obst.push({ tipo: "pedra", spr: "pedra", x: m.x - d.w / 2, y: CHAO - d.h, w: d.w, h: d.h, ox: 3, passou: false, folga: 999 });
        soltar(m.x, CHAO - 6, 14, C.food, 170, 0.5, 3);
        shake = Math.max(shake, 0.15);
        bip(90, 0.2, "sawtooth");
      }
    }
    meteoros = meteoros.filter((m) => !m.fim);
    $("#d-pts").textContent = pontos;
  }

  function ossosGanha(n) {
    ossosRun += n;
    save.ossos += n;
    salvar();
    $("#d-oss").textContent = save.ossos;
  }

  // ----- desenho -----
  function sp(nome, x, y, px, c1, c2) {
    const m = SPRITES[nome];
    m.forEach((linha, j) => {
      for (let i = 0; i < linha.length; i++) {
        const ch = linha[i];
        if (ch === ".") continue;
        ctx.fillStyle = ch === "#" ? c1 : c2;
        ctx.fillRect(Math.round(x + i * px), Math.round(y + j * px), px, px);
      }
    });
  }
  function texto(msg, x, y, tam = 12, cor = C.accent, alinha = "center") {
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

  function fundo() {
    ctx.fillStyle = C.screen;
    ctx.fillRect(0, 0, W, H);
    const t = performance.now() / 1000;
    ctx.fillStyle = C.ink;
    estrelas.forEach((e) => {
      ctx.globalAlpha = noite * (0.4 + 0.6 * Math.abs(Math.sin(t + e.f)));
      ctx.fillRect(Math.round(e.x), Math.round(e.y), 2, 2);
    });
    ctx.fillStyle = C.muted;
    ctx.globalAlpha = (1 - noite) * 0.35;
    nuvens.forEach((n) => {
      const x = ((((n.x - offBg * 0.08 * n.s) % (W + 80)) + W + 80) % (W + 80)) - 40;
      ctx.fillRect(x, n.y, 44 * n.s, 10 * n.s);
      ctx.fillRect(x + 8 * n.s, n.y - 8 * n.s, 28 * n.s, 8 * n.s);
    });
    ctx.globalAlpha = 1 - noite;
    sp("sol", W - 70, 22, 3, C.food, C.food);
    ctx.globalAlpha = noite;
    sp("lua", W - 70, 22, 3, C.ink, C.ink);
    ctx.globalAlpha = 1;
    // colinas distantes (parallax)
    ctx.fillStyle = C.muted;
    ctx.globalAlpha = 0.2;
    const d = offBg * 0.2;
    for (let i = -1; i < W / 24 + 2; i++) {
      const idx = i + Math.floor(d / 24);
      const h = 16 + (Math.abs(idx * 53) % 7) * 6;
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

  function chao() {
    ctx.fillStyle = C.panel;
    ctx.fillRect(0, CHAO, W, H - CHAO);
    ctx.fillStyle = C.ink;
    ctx.fillRect(0, CHAO, W, 2);
    ctx.fillStyle = C.muted;
    ctx.globalAlpha = 0.6;
    const i0 = Math.floor(offChao / 24);
    for (let k = -1; k < W / 24 + 2; k++) {
      const h = Math.abs((i0 + k) * 37) % 5;
      ctx.fillRect(k * 24 - (offChao % 24) + h * 4, CHAO + 8 + ((h * 7) % 22), 4, 2);
    }
    ctx.globalAlpha = 1;
    // buracos: o chão some
    obst.forEach((o) => {
      if (o.tipo !== "buraco") return;
      ctx.fillStyle = C.screen;
      ctx.fillRect(o.x, CHAO, o.w, H - CHAO);
      ctx.fillStyle = C.ink;
      ctx.fillRect(o.x - 2, CHAO, 2, 14);
      ctx.fillRect(o.x + o.w, CHAO, 2, 14);
    });
  }

  function desenharObjetos() {
    obst.forEach((o) => {
      if (o.tipo === "buraco") return;
      sp(o.spr, o.x, o.y, PXS, o.tipo === "cacto" ? C.accent : C.accent2, C.food);
    });
    const agora = performance.now();
    ossos.forEach((b) => sp("osso", b.x - 8, b.y - 3 + Math.sin(agora / 200 + b.fase) * 2, 2, C.food, C.food));
    itens.forEach((it) => {
      const p = Math.sin(agora / 120) * 1.5;
      ctx.fillStyle = C.accent2;
      ctx.fillRect(it.x - 11 - p, it.y - 11 - p, 22 + p * 2, 22 + p * 2);
      ctx.fillStyle = C.screen;
      ctx.font = '11px "Press Start 2P", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(it.t, it.x + 1, it.y + 1);
      ctx.textBaseline = "alphabetic";
    });
    // meteoros: aviso piscando no alto e linha tracejada até o chão
    meteoros.forEach((m) => {
      if (m.aviso > 0) {
        if (Math.floor(m.aviso * 10) % 2) {
          texto("!", m.x, 22, 14, C.food);
          ctx.fillStyle = C.food;
          ctx.globalAlpha = 0.4;
          for (let y = 30; y < CHAO; y += 12) ctx.fillRect(m.x - 1, y, 2, 6);
          ctx.globalAlpha = 1;
        }
      } else {
        ctx.fillStyle = C.food;
        ctx.fillRect(m.x - 7, m.y - 7, 14, 14);
        ctx.globalAlpha = 0.4;
        ctx.fillRect(m.x - 4, m.y - 28, 8, 20);
        ctx.fillRect(m.x - 2, m.y - 46, 4, 16);
        ctx.globalAlpha = 1;
      }
    });
  }

  function desenharDino() {
    const agach = abaixando() && dino.noChao && estado !== "fim";
    const frameB = Math.floor(tj * (vel / 28)) % 2 === 1;
    let spr;
    if (agach) spr = frameB ? "dinoBaixoB" : "dinoBaixoA";
    else if (!dino.noChao || estado !== "jogando") spr = "dinoA";
    else spr = frameB ? "dinoB" : "dinoA";
    const d = dim(spr);
    if (invul > 0 && Math.floor(invul * 10) % 2 === 0 && turbo <= 0) return; // pisca invulnerável
    if (turbo > 0) {
      // rastro do turbo
      ctx.globalAlpha = 0.25;
      sp(spr, DX - 22, dino.y - d.h, PXS, C.accent2, C.accent2);
      ctx.globalAlpha = 0.45;
      sp(spr, DX - 11, dino.y - d.h, PXS, C.accent2, C.accent2);
      ctx.globalAlpha = 1;
    }
    sp(spr, DX, dino.y - d.h, PXS, C.accent, C.food);
    if (escudos > 0) {
      ctx.strokeStyle = C.food;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(DX + 24, dino.y - (agach ? 14 : 24), agach ? 34 : 36, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function hud() {
    const piscar = piscaMarco > 0 && Math.floor(piscaMarco * 8) % 2 === 0;
    if (estado !== "pronto") {
      if (!piscar) texto(String(pontos).padStart(5, "0"), W - 12, 24, 12, C.accent, "right");
      texto("HI " + String(save.rec).padStart(5, "0"), W - 110, 24, 10, C.muted, "right");
    }
    let y = 22;
    if (escudos > 0) {
      texto("E x" + escudos, 12, y, 10, C.food, "left");
      y += 16;
    }
    if (turbo > 0) {
      texto("T", 12, y, 10, C.food, "left");
      ctx.fillStyle = C.food;
      ctx.fillRect(30, y - 9, Math.max(0, (turbo / 4) * 60), 8);
    }
  }

  function desenhar() {
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * 10 * shake * 3, (Math.random() - 0.5) * 10 * shake * 3);
    fundo();
    chao();
    desenharObjetos();
    particulas.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.vida / p.max);
      ctx.fillStyle = p.cor;
      ctx.fillRect(p.x, p.y, p.tam, p.tam);
    });
    ctx.globalAlpha = 1;
    desenharDino();
    popups.forEach((p) => {
      ctx.globalAlpha = Math.min(1, p.t * 2);
      texto(p.txt, p.x + 24, p.y, 9, C.food);
    });
    ctx.globalAlpha = 1;
    hud();
    ctx.restore();

    if (estado === "pronto") {
      texto("DINO RUNNER", W / 2, 70, 20);
      texto("ESPAÇO OU TOQUE PARA CORRER", W / 2, 100, 9);
      texto("L = LOJA (UPGRADES)", W / 2, 120, 8, C.muted);
    } else if (estado === "pausado" || estado === "fim") {
      ctx.fillStyle = C.screen;
      ctx.globalAlpha = 0.6;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      if (estado === "pausado") texto("PAUSA", W / 2, 100, 20);
      else {
        texto("GAME OVER", W / 2, 60, 20);
        texto(`PONTOS: ${pontos}   OSSOS: +${ossosRun}`, W / 2, 88, 9);
        if (novoRecorde) texto("NOVO RECORDE!", W / 2, 108, 9, C.food);
        if (!usouCont && save.ossos >= CUSTO_CONT) texto(`C = CONTINUAR (${CUSTO_CONT} OSSOS)`, W / 2, 130, 8, C.food);
        texto("ESPAÇO OU TOQUE = DE NOVO", W / 2, 152, 8);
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

  // ----- eventos -----
  function aoTeclar(e) {
    const k = e.key;
    if (k === " " || k === "ArrowUp" || k === "w" || k === "W") {
      e.preventDefault();
      if (!e.repeat) acaoPular(true);
    } else if (k === "ArrowDown" || k === "s" || k === "S") {
      e.preventDefault();
      abaixaTeclado = true;
    } else if (k === "p" || k === "P" || k === "Escape") alternarPausa();
    else if (k === "l" || k === "L") {
      if (estado === "pronto" || estado === "fim") alternarLoja();
    } else if (k === "c" || k === "C") reviver();
  }
  function aoSoltar(e) {
    const k = e.key;
    if (k === " " || k === "ArrowUp" || k === "w" || k === "W") acaoPular(false);
    else if (k === "ArrowDown" || k === "s" || k === "S") abaixaTeclado = false;
  }
  function aoSumir() {
    if (document.hidden && estado === "jogando") alternarPausa();
  }
  document.addEventListener("keydown", aoTeclar);
  document.addEventListener("keyup", aoSoltar);
  document.addEventListener("visibilitychange", aoSumir);
  document.addEventListener("tema", lerCores);

  cv.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    acaoPular(true);
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => cv.addEventListener(ev, () => acaoPular(false)));

  const botaoSegurar = (el, aoMudar) => {
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      aoMudar(true);
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => el.addEventListener(ev, () => aoMudar(false)));
  };
  botaoSegurar($("#d-pular"), acaoPular);
  botaoSegurar($("#d-abaixar"), (v) => (abaixaBotao = v));

  $("#d-pausa").addEventListener("click", (e) => {
    alternarPausa();
    e.currentTarget.blur();
  });
  $("#d-lojab").addEventListener("click", (e) => {
    alternarLoja();
    e.currentTarget.blur();
  });
  $("#d-cont").addEventListener("click", (e) => {
    reviver();
    e.currentTarget.blur();
  });

  resetar();
  raf = requestAnimationFrame(quadro);

  // função de limpeza: chamada ao sair do jogo
  return () => {
    cancelAnimationFrame(raf);
    document.removeEventListener("keydown", aoTeclar);
    document.removeEventListener("keyup", aoSoltar);
    document.removeEventListener("visibilitychange", aoSumir);
    document.removeEventListener("tema", lerCores);
  };
}
