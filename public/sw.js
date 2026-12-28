// Service worker: faz o site abrir sem internet e poder ser instalado como app.
//
// O build (scripts/build.js) troca os dois marcadores abaixo pela lista de arquivos do
// site e por um hash do conteúdo deles. Quando algo muda, o hash muda, o navegador
// instala a versão nova e ela aparece na próxima vez que o site for aberto.

const VERSAO = "__VERSAO__";
const ARQUIVOS = ["__ARQUIVOS__"];

// O domínio do GitHub Pages é dividido com os outros repositórios da organização,
// então só mexemos em caches que começam com este prefixo.
const PREFIXO = "acf-zodiac-";
const CACHE_SITE = `${PREFIXO}site-${VERSAO}`;
const CACHE_API = `${PREFIXO}api`;
const MAX_API = 10; // respostas da API guardadas
const ESPERA_API = 4000; // ms até desistir da rede e usar o que estiver guardado

const BASE = new URL(self.registration.scope);
const PAGINAS = new Set(ARQUIVOS.filter((a) => a === "" || a.endsWith("/")).map((a) => BASE.pathname + a));
const NO_SITE = new Set(ARQUIVOS.map((a) => BASE.pathname + a));

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE_SITE);
    // "reload" ignora o cache HTTP, para não misturar arquivos de versões diferentes.
    await cache.addAll(ARQUIVOS.map((a) => new Request(new URL(a, BASE), { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const nome of await caches.keys()) {
      if (nome.startsWith(PREFIXO) && nome !== CACHE_SITE && nome !== CACHE_API) await caches.delete(nome);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== BASE.origin || !url.pathname.startsWith(BASE.pathname)) return;

  if (url.pathname.startsWith(`${BASE.pathname}api/`)) {
    e.respondWith(daApi(e));
  } else if (NO_SITE.has(url.pathname)) {
    e.respondWith(doSite(request, url));
  } else if (request.mode === "navigate" && PAGINAS.has(`${url.pathname}/`)) {
    e.respondWith(Response.redirect(`${url.pathname}/${url.search}`)); // /aries -> /aries/
  }
});

// Arquivos do site: sempre do cache, que é trocado inteiro a cada versão.
async function doSite(request, url) {
  const cache = await caches.open(CACHE_SITE);
  return (await cache.match(url.origin + url.pathname)) || fetch(request);
}

// Horóscopo: rede primeiro; sem rede (ou lenta demais), a última resposta guardada.
// Sem nenhuma das duas o erro chega à página, que gera o texto do dia localmente.
async function daApi(e) {
  const cache = await caches.open(CACHE_API);
  const rede = fetch(e.request).then(async (resp) => {
    if (resp.ok) await guardar(cache, e.request, resp.clone()).catch(() => {});
    return resp;
  });
  e.waitUntil(rede.catch(() => {}));

  const guardada = await cache.match(e.request);
  if (!guardada) return rede;
  const limite = new Promise((ok) => setTimeout(ok, ESPERA_API, guardada));
  return Promise.race([rede.catch(() => guardada), limite]);
}

async function guardar(cache, request, resp) {
  await cache.delete(request); // volta para o fim da fila
  await cache.put(request, resp);
  const chaves = await cache.keys();
  await Promise.all(chaves.slice(0, -MAX_API).map((c) => cache.delete(c)));
}
