/* Filtros e seleção do catálogo. A seleção fica neste aparelho e segue para o formulário do site. */
(() => {
  const CHAVE = "imperio-escolhidos";
  const normalizar = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const form = document.querySelector(".cat-filtros");
  const total = form.querySelector(".cat-total");
  const vazio = document.querySelector(".cat-vazio");
  const grupos = [...document.querySelectorAll(".cat-grupo")].map((el) => ({
    el, itens: [...el.querySelectorAll(".planta")].map((li) => ({
      li, luz: li.dataset.luz, aviso: li.dataset.aviso,
      texto: normalizar(li.querySelector(".planta-nome").textContent + " " + li.querySelector(".planta-cient").textContent),
    })),
  }));

  const filtrar = () => {
    const { categoria, busca, luz, seguro } = Object.fromEntries(new FormData(form));
    const termos = normalizar(busca).split(/[\s-]+/).filter(Boolean);
    let n = 0;
    grupos.forEach(({ el, itens }) => {
      let doGrupo = 0;
      itens.forEach(({ li, luz: l, aviso, texto }) => {
        const ok = (!categoria || el.id === categoria) && termos.every((t) => texto.includes(t))
          && (!luz || !l || l.includes(luz)) && !(seguro && aviso);
        li.hidden = !ok;
        if (ok) doGrupo++;
      });
      el.hidden = !doGrupo;
      n += doGrupo;
    });
    total.textContent = n === 1 ? "1 opção" : `${n} opções`;
    vazio.hidden = n > 0;
  };
  form.addEventListener("input", filtrar);
  form.addEventListener("change", filtrar);
  form.addEventListener("submit", (e) => e.preventDefault());
  document.querySelector("[data-limpar]").addEventListener("click", () => {
    form.reset();
    window.atualizarSeletores?.();
    filtrar();
    form.elements.busca.focus();
  });

  // index.html#palmeiras abre só aquela categoria
  const abrirCategoria = () => {
    const r = form.querySelector(`[name="categoria"][value="${CSS.escape(location.hash.slice(1))}"]`);
    if (!r || !r.value) return;
    r.checked = true;
    filtrar();
    r.parentElement.scrollIntoView({ block: "nearest", inline: "center" });
    scrollTo(0, 0);
  };
  addEventListener("hashchange", abrirCategoria);

  const barra = document.querySelector(".cat-barra");
  const ver = barra.querySelector(".cat-ver");
  const lista = barra.querySelector(".cat-escolhidos");
  const caixas = [...document.querySelectorAll('.planta input[name="item"]')];
  const ler = () => { try { const v = JSON.parse(localStorage.getItem(CHAVE)); return Array.isArray(v) ? v : []; } catch { return []; } };
  const mostrar = () => {
    const sel = caixas.filter((c) => c.checked);
    barra.hidden = !sel.length;
    ver.textContent = sel.length === 1 ? "1 item escolhido" : `${sel.length} itens escolhidos`;
    lista.replaceChildren(...sel.map((c) => {
      const b = Object.assign(document.createElement("button"), { type: "button", textContent: `${c.dataset.nome} ×` });
      b.setAttribute("aria-label", `Remover ${c.dataset.nome}`);
      b.addEventListener("click", () => { c.checked = false; guardar(); (lista.querySelector("button") || form.elements.busca).focus(); });
      const li = document.createElement("li");
      li.append(b);
      return li;
    }));
    if (!sel.length) { lista.hidden = true; ver.setAttribute("aria-expanded", "false"); }
    return sel;
  };
  const guardar = () => {
    const sel = mostrar().map((c) => ({ id: c.value, nome: c.dataset.nome }));
    try { localStorage.setItem(CHAVE, JSON.stringify(sel)); } catch { /* navegação privada */ }
  };
  const restaurar = () => { const ids = new Set(ler().map((i) => i.id)); caixas.forEach((c) => { c.checked = ids.has(c.value); }); mostrar(); };
  caixas.forEach((c) => c.addEventListener("change", guardar));
  ver.addEventListener("click", () => { lista.hidden = !lista.hidden; ver.setAttribute("aria-expanded", String(!lista.hidden)); });
  addEventListener("pageshow", restaurar);
  restaurar();
  filtrar();
  abrirCategoria();
})();
