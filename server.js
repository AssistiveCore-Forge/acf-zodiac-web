// Servidor local sem dependências (na Vercel, o mesmo papel é feito por public/ + api/).
//
//   GET /                         página com os 12 signos
//   GET /:signo                   página já aberta no signo (ex.: /aries)
//   GET /api/signos               lista dos signos
//   GET /api/horoscopo            horóscopo do dia de todos os signos (?data=AAAA-MM-DD opcional)
//   GET /api/horoscopo/:signo     horóscopo do dia em JSON (?data=AAAA-MM-DD opcional)
//
// Os textos vêm de dados/AAAA-MM-DD.json, gerados todo dia à meia-noite pelo GitHub Actions.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { listarSignos, consultarHoroscopo, enviarJson, ehSigno } from "./lib/api.js";

const PUBLICO = fileURLToPath(new URL("./public/", import.meta.url));
const PORTA = Number(process.env.PORT) || 8000;
const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

async function servirArquivo(res, caminho) {
  const alvo = normalize(join(PUBLICO, caminho));
  if (!alvo.startsWith(PUBLICO)) return naoEncontrado(res);
  try {
    const dados = await readFile(alvo);
    res.writeHead(200, { "Content-Type": TIPOS[extname(alvo)] || "application/octet-stream" });
    res.end(dados);
  } catch {
    naoEncontrado(res);
  }
}

function naoEncontrado(res) {
  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Não encontrado");
}

async function tratar(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" });
    return res.end();
  }

  const url = new URL(req.url, "http://localhost");
  const partes = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);

  if (partes[0] === "api") {
    if (partes[1] === "signos" && partes.length === 2) return enviarJson(res, listarSignos());
    if (partes[1] === "horoscopo" && partes.length <= 3) {
      return enviarJson(res, await consultarHoroscopo(partes[2], url.searchParams.get("data")));
    }
    return enviarJson(res, { status: 404, corpo: { erro: "Endpoint não encontrado." } });
  }

  // Página inicial ou página de um signo
  if (partes.length === 0 || (partes.length === 1 && ehSigno(partes[0]))) {
    return servirArquivo(res, "index.html");
  }

  return servirArquivo(res, partes.join("/"));
}

const servidor = createServer(async (req, res) => {
  try {
    await tratar(req, res);
  } catch (erro) {
    // URL malformada (ex.: %E0%A4%A) cai aqui em vez de derrubar o servidor.
    if (!res.headersSent) {
      res.writeHead(erro instanceof URIError ? 400 : 500, { "Content-Type": "text/plain; charset=utf-8" });
    }
    res.end(erro instanceof URIError ? "Requisição inválida" : "Erro interno");
  }
});

servidor.listen(PORTA, () => {
  console.log(`Horóscopo rodando em http://localhost:${PORTA}`);
});
