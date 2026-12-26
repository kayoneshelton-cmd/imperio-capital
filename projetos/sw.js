// Entrega a ferramenta já aberta com a senha, guardada neste aparelho. Só cuida do endereço /projetos/.
const RAIZ = new URL("./", self.location).href;
const APP = `${RAIZ}app/`;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

const guardado = async () => (await caches.keys()).find((n) => n.startsWith("projetos-"));
const versaoNoAr = () => Promise.race([
  fetch(`${RAIZ}versao.json`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((v) => v?.versao).catch(() => null),
  new Promise((ok) => setTimeout(ok, 3000, null)),
]);

async function responder(pedido, url) {
  const nome = await guardado();
  if (pedido.mode === "navigate") {
    if (!nome) return Response.redirect(RAIZ);
    const v = await versaoNoAr();
    if (v && nome !== `projetos-${v}`) return Response.redirect(RAIZ);
  }
  if (!nome) return new Response("", { status: 404 });
  const caminho = url.pathname.endsWith("/") ? `${url.origin}${url.pathname}index.html` : `${url.origin}${url.pathname}`;
  return (await (await caches.open(nome)).match(caminho)) || new Response("", { status: 404 });
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || !url.href.startsWith(RAIZ)) return;
  if (url.href.startsWith(APP)) e.respondWith(responder(e.request, url));
  else if (e.request.mode === "navigate") e.respondWith(fetch(e.request).catch(async () => ((await guardado()) ? Response.redirect(APP) : Response.error()))); // sem internet na visita
});
