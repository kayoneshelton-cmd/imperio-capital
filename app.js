(() => {
  const S = window.SITE || {};
  const mqReduzir = matchMedia("(prefers-reduced-motion: reduce)");
  const reduzir = mqReduzir.matches;
  document.documentElement.classList.toggle("estatico", reduzir);
  const celular = matchMedia("(max-width: 760px)").matches;

  /* ── Rolagem que toca o filme ─────────────────────────────────────────── */
  const cine = document.querySelector(".cine");
  const canvas = cine && cine.querySelector(".cine-canvas");
  if (cine && canvas && S.frames && S.frames.total) {
    const ctx = canvas.getContext("2d");
    const total = S.frames.total;
    const padrao = celular ? S.frames.mobile : S.frames.desktop;
    const src = (i) => padrao.replace("{n}", String(i + 1).padStart(4, "0"));
    const quadros = new Array(total);
    const barra = cine.querySelector(".cine-progresso");
    const momentos = [...cine.querySelectorAll(".momento")];
    let alvo = 0, atual = 0, desenhado = -1;

    const carregar = (i) => {
      if (quadros[i]) return quadros[i];
      const img = new Image();
      img.decoding = "async";
      img.src = src(i);
      img.onload = () => { if (Math.round(atual) === i || desenhado === -1) desenhar(i, true); };
      return (quadros[i] = img);
    };

    // Carrega em passadas (1 a cada 8, depois 1 a cada 4…) para cobrir o filme inteiro cedo
    carregar(0);
    function preCarregar() {
      const fila = [], vistos = new Set([0]);
      for (const passo of [8, 4, 2, 1]) for (let i = 0; i < total; i += passo) if (!vistos.has(i)) { vistos.add(i); fila.push(i); }
      let k = 0;
      const lote = () => { for (let n = 0; n < 6 && k < fila.length; n++) carregar(fila[k++]); if (k < fila.length) setTimeout(lote, 40); };
      lote();
    }

    const pronto = (i) => quadros[i] && quadros[i].complete && quadros[i].naturalWidth;
    const maisProximo = (i) => {
      for (let d = 0; d < total; d++) {
        if (pronto(i - d)) return i - d;
        if (pronto(i + d)) return i + d;
      }
      return -1;
    };

    const ajustar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      desenhado = -1;
      desenhar(Math.round(atual), true);
    };

    function desenhar(i, forcar) {
      const j = maisProximo(i);
      if (j < 0 || (j === desenhado && !forcar)) return;
      const img = quadros[j];
      const cw = canvas.width, ch = canvas.height;
      const escala = Math.max(cw / img.naturalWidth, ch / img.naturalHeight); // "cover"
      const w = img.naturalWidth * escala, h = img.naturalHeight * escala;
      ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
      desenhado = j;
      canvas.classList.add("pronto");
      atualizarMomentos();
    }

    const progresso = () => {
      const r = cine.getBoundingClientRect();
      const curso = cine.offsetHeight - canvas.clientHeight;
      return Math.min(1, Math.max(0, -r.top / (curso || 1)));
    };

    let ladoAtual = "";
    // A imagem e cada linha compartilham o mesmo relógio, inclusive na volta.
    const faixas = momentos.map(m => ({
      m, de: Number(m.dataset.de || 0), ate: Number(m.dataset.ate || 1), linhas: [...m.children]
    }));
    const suavizar = valor => {
      const x = Math.max(0, Math.min(1, valor));
      return x * x * (3 - 2 * x);
    };
    let ultimoProgresso = -1;
    function atualizarMomentos() {
      if (desenhado < 0 || mqReduzir.matches) return;
      // Se a imagem pedida ainda não carregou, use a que está na tela.
      const posicao = desenhado === Math.round(atual) ? atual : desenhado;
      const p = posicao / Math.max(1, total - 1);
      if (ultimoProgresso === p) return;
      ultimoProgresso = p;
      if (barra) barra.style.setProperty("--andamento", p);
      let lado = "esquerda";
      for (const {m, de, ate, linhas} of faixas) {
        const ativo = p >= de && (p < ate || ate === 1);
        m.classList.toggle("ativo", ativo);
        if (!ativo) continue;
        lado = m.dataset.lado || lado;
        const margem = Math.min(0.042, (ate - de) / 4);
        linhas.forEach((linha, i) => {
          const atraso = 0.32 * i / Math.max(1, linhas.length - 1);
          const entrada = de === 0 ? 1 : suavizar(((p - de) / margem - atraso) / 0.68);
          const saida = ate === 1 ? 0 : suavizar(((p - ate + margem) / margem - atraso) / 0.68);
          const leitura = entrada * (1 - saida);
          const estilo = linha.style;
          estilo.setProperty("--leitura", leitura);
          estilo.setProperty("--subida", (1 - entrada - saida) * 0.85 + "em");
          estilo.setProperty("--visivel", leitura > 0.02 ? "visible" : "hidden");
          if (linha.classList.contains("destaque")) {
            estilo.setProperty("--recorte-topo", (saida * 110 - 5) + "%");
            estilo.setProperty("--recorte-base", ((1 - entrada) * 110 - 5) + "%");
          }
        });
      }
      if (lado !== ladoAtual) { cine.dataset.lado = lado; ladoAtual = lado; }
    }

    let raf = 0;
    const quadro = () => {
      alvo = progresso() * (total - 1);
      atual += (alvo - atual) * 0.18; // suaviza: sensação de filme, não de slide
      if (Math.abs(alvo - atual) < 0.05) atual = alvo;
      desenhar(Math.round(atual));
      atualizarMomentos();
      raf = requestAnimationFrame(quadro);
    };

    addEventListener("resize", ajustar);
    function iniciar() {
      cancelAnimationFrame(raf);
      document.documentElement.classList.toggle("estatico", mqReduzir.matches);
      if (mqReduzir.matches) return;
      ajustar();
      preCarregar();
      raf = requestAnimationFrame(quadro);
    }
    mqReduzir.addEventListener("change", iniciar);
    iniciar();
  }

  /* ── Topo, menu do celular, WhatsApp flutuante ────────────────────────── */
  const topo = document.querySelector(".topo");
  const whats = document.querySelector(".whats");
  const formEl = document.querySelector(".form");
  let formNaTela = false; // o botão flutuante some para não cobrir o "Enviar"
  const aoRolar = () => {
    topo && topo.classList.toggle("rolou", scrollY > 40);
    whats && whats.classList.toggle("visivel", scrollY > innerHeight * 0.6 && !formNaTela);
  };
  if (formEl) new IntersectionObserver(([e]) => { formNaTela = e.isIntersecting; aoRolar(); }).observe(formEl);
  addEventListener("scroll", aoRolar, { passive: true });
  aoRolar();

  const menu = document.querySelector(".menu");
  const menuBotao = document.querySelector(".menu-botao");
  if (menu && menuBotao) {
    const fechar = () => { menu.classList.remove("aberto"); menuBotao.setAttribute("aria-expanded", "false"); menuBotao.textContent = "Menu"; };
    menuBotao.addEventListener("click", () => {
      const abrir = !menu.classList.contains("aberto");
      menu.classList.toggle("aberto", abrir);
      menuBotao.setAttribute("aria-expanded", String(abrir));
      menuBotao.textContent = abrir ? "Fechar" : "Menu";
      if (abrir) topo.classList.add("rolou");
    });
    menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", fechar));
    addEventListener("keydown", (e) => { if (e.key === "Escape") fechar(); });
  }

  /* ── Entrada discreta das seções (uma vez) ────────────────────────────── */
  const alvos = document.querySelectorAll("[data-revelar]");
  if (reduzir || !("IntersectionObserver" in window)) alvos.forEach((el) => el.classList.add("visto"));
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -12% 0px" });
    alvos.forEach((el) => io.observe(el));
  }
  document.querySelectorAll("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ── Links de WhatsApp (botão flutuante e qualquer [data-whats]) ──────── */
  if (S.whatsapp) {
    const num = String(S.whatsapp.numero || "").replace(/\D/g, "");
    const url = `https://wa.me/${num}?text=${encodeURIComponent(S.whatsapp.mensagem || "")}`;
    document.querySelectorAll("[data-whats]").forEach((a) => { a.href = url; a.target = "_blank"; a.rel = "noopener"; });
  }

  /* ── Formulário → WhatsApp com o pedido já escrito ────────────────────── */
  if (formEl && S.whatsapp) {
    const status = formEl.querySelector(".form-status");
    const avisar = (txt, tipo) => { status.textContent = txt; status.className = `form-status campo--inteiro ${tipo || ""}`; };

    formEl.addEventListener("submit", (ev) => {
      ev.preventDefault();
      let valido = true;
      formEl.querySelectorAll("[required]").forEach((c) => {
        const ok = c.value.trim().length > 1;
        c.closest(".campo").classList.toggle("erro", !ok);
        c.setAttribute("aria-invalid", String(!ok));
        if (!ok && valido) c.focus();
        if (!ok) valido = false;
      });
      if (!valido) return avisar("Informe seu nome para gerar a solicitação", "falha");

      const d = Object.fromEntries([...new FormData(formEl)].map(([k, v]) => [k, v.trim()]));
      const linhas = [
        S.whatsapp.mensagemPedido,
        `Nome: ${d.nome}`,
        `Serviço: ${d.servico}`,
        d.local && `Local: ${d.local}`,
        d.terreno,
        d.catalogo,
        d.mensagem && `Detalhes: ${d.mensagem}`,
      ].filter(Boolean);
      const num = String(S.whatsapp.numero).replace(/\D/g, "");
      const url = `https://wa.me/${num}?text=${encodeURIComponent(linhas.join("\n"))}`;

      // Os campos continuam preenchidos: se o WhatsApp não abrir, nada se perde
      avisar("Solicitação pronta. Toque em Enviar no WhatsApp para concluir. ", "ok");
      const link = Object.assign(document.createElement("a"), { href: url, target: "_blank", rel: "noopener", className: "link", textContent: "Abrir de novo" });
      status.append(link);
      const aba = window.open(url, "_blank");
      if (aba) aba.opener = null;
      else location.href = url; // navegador bloqueou a nova aba
    });
  }
})();
