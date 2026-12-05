// Servidor local que imita o GitHub Pages: serve _site/ (gerado por `npm run build`),
// abre index.html em pastas, redireciona /aries para /aries/ e usa 404.html.

import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const SITE = fileURLToPath(new URL("./_site/", import.meta.url));
const PORTA = Number(process.env.PORT) || 8000;
const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
};

const tipo = (arquivo) => TIPOS[extname(arquivo)] || "application/octet-stream";

async function responder(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" });
    return res.end();
  }
  const url = new URL(req.url, "http://localhost");
  const alvo = normalize(join(SITE, decodeURIComponent(url.pathname)));
  if (!alvo.startsWith(SITE.slice(0, -1))) return naoEncontrado(res);

  let arquivo = alvo;
  const info = await stat(alvo).catch(() => null);
  if (info?.isDirectory()) {
    if (!url.pathname.endsWith("/")) {
      res.writeHead(301, { Location: `${url.pathname}/${url.search}` });
      return res.end();
    }
    arquivo = join(alvo, "index.html");
  }
  try {
    const dados = await readFile(arquivo);
    res.writeHead(200, { "Content-Type": tipo(arquivo) });
    res.end(dados);
  } catch {
    naoEncontrado(res);
  }
}

async function naoEncontrado(res) {
  const pagina = await readFile(join(SITE, "404.html")).catch(() => "Não encontrado");
  res.writeHead(404, { "Content-Type": TIPOS[".html"] });
  res.end(pagina);
}

createServer(async (req, res) => {
  try {
    await responder(req, res);
  } catch (erro) {
    // URL malformada (ex.: %E0%A4%A) cai aqui em vez de derrubar o servidor.
    if (!res.headersSent) res.writeHead(erro instanceof URIError ? 400 : 500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(erro instanceof URIError ? "Requisição inválida" : "Erro interno");
  }
}).listen(PORTA, () => {
  console.log(`Site rodando em http://localhost:${PORTA} (servindo _site/)`);
});
