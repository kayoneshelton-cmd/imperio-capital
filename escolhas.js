/* Liga as escolhas do visitante (grama e serviço) ao formulário e ao WhatsApp. */
(() => {
  const S = window.SITE || {};
  const numero = String(S.whatsapp?.numero || "").replace(/\D/g, "");
  const link = (texto) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
  const NOMES = { sol: "sol pleno", meia: "meia-sombra", sombra: "sombra fechada", medio: "médio", alto: "alto" };
  const juntar = (l) => (l.length > 1 ? l.slice(0, -1).join(", ") + " ou " + l[l.length - 1] : l[0]);

  const form = document.querySelector(".form");
  const servico = document.getElementById("f-servico");
  let levada = "";

  const atualizarWhats = () => {
    const extra = levada ? ` ${levada}.` : "";
    document.querySelectorAll("[data-whats]").forEach((a) => {
      const base = a.hasAttribute("data-whats-visita") ? S.whatsapp.mensagemVisita : S.whatsapp.mensagem;
      a.href = link(base + extra);
    });
  };
  const definirServico = (valor) => {
    servico.value = valor;
    servico.dispatchEvent(new Event("change", { bubbles: true }));
  };

  document.querySelectorAll("[data-servico]").forEach((a) =>
    a.addEventListener("click", () => definirServico(a.dataset.servico)));

  /* Qual grama serve: as linhas ficam no lugar, só o destaque muda */
  const escolha = document.querySelector(".gramas-escolha");
  const resposta = escolha.querySelector(".gramas-resposta");
  const gramas = [...document.querySelectorAll(".grama")];
  let resumo = "";
  const avaliar = () => {
    const { luz, pisoteio } = Object.fromEntries(new FormData(escolha));
    const servem = [];
    gramas.forEach((g) => {
      const ok = g.dataset.luz.split(" ").includes(luz) && g.dataset.pisoteio.split(" ").includes(pisoteio);
      g.classList.toggle("serve", ok);
      g.classList.toggle("nao-serve", !ok);
      if (ok) servem.push(g.dataset.nome);
    });
    const local = `${NOMES[luz]}, pisoteio ${NOMES[pisoteio]}`;
    if (luz === "sombra") {
      resposta.textContent = "Nenhuma destas gramas vai bem em sombra fechada. Indicamos forrações próprias para sombra.";
      resumo = `Terreno: ${local}. Indicação: forrações para sombra`;
    } else if (!servem.length) {
      resposta.textContent = "Nenhuma destas gramas junta meia-sombra e pisoteio alto. Avaliamos esse ponto na visita.";
      resumo = `Terreno: ${local}. Indicação: avaliar na visita`;
    } else {
      resposta.textContent = `Para ${local}: ${juntar(servem)}.`;
      resumo = `Terreno: ${local}. Indicação: ${juntar(servem)}`;
    }
  };
  escolha.addEventListener("change", avaliar);
  escolha.addEventListener("submit", (e) => e.preventDefault());
  avaliar();

  const caixa = form.querySelector(".grama-levada");
  const campo = form.elements.terreno;
  const levar = (texto) => {
    levada = texto;
    caixa.hidden = !texto;
    campo.disabled = !texto;
    campo.value = texto;
    caixa.querySelector("[data-grama-texto]").textContent = texto;
    atualizarWhats();
  };
  document.querySelector("[data-levar-grama]").addEventListener("click", () => {
    levar(resumo);
    definirServico(/forrações/.test(resumo) ? "Plantas e jardins" : "Plantio de grama");
  });
  caixa.querySelector(".grama-tirar").addEventListener("click", () => { levar(""); form.elements.mensagem.focus(); });
  form.addEventListener("reset", () => levar(""));

  /* Itens marcados no catálogo (guardados neste aparelho) */
  const CHAVE = "imperio-escolhidos";
  const caixaCat = form.querySelector(".catalogo-levado");
  const campoCat = form.elements.catalogo;
  const lerCatalogo = () => {
    let nomes = [];
    try { nomes = (JSON.parse(localStorage.getItem(CHAVE)) || []).map((i) => i.nome).filter((n) => typeof n === "string"); } catch { /* sem acesso ou vazio */ }
    const texto = nomes.length ? `Itens do catálogo: ${nomes.join(", ")}` : "";
    caixaCat.hidden = !texto;
    campoCat.disabled = !texto;
    campoCat.value = texto;
    caixaCat.querySelector("[data-catalogo-texto]").textContent = texto;
  };
  form.querySelector("[data-catalogo-tirar]").addEventListener("click", () => {
    try { localStorage.removeItem(CHAVE); } catch { /* sem acesso */ }
    lerCatalogo();
    form.elements.mensagem.focus();
  });
  addEventListener("pageshow", lerCatalogo);
  lerCatalogo();
  atualizarWhats();
})();
