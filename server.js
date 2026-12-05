// Servidor sem dependências: serve o site e um endpoint por signo.
//
//   GET /                         página com os 12 signos
//   GET /:signo                   página já aberta no signo (ex.: /aries)
//   GET /api/signos               lista dos signos
//   GET /api/horoscopo            horóscopo do dia de todos os signos (?data=AAAA-MM-DD opcional)
//   GET /api/horoscopo/:signo     horóscopo do dia em JSON (?data=AAAA-MM-DD opcional)
//
// Os textos vêm do atualizador, que roda à meia-noite e salva cada dia em dados/.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { SIGNOS, chaveData, periodo } from "./js/horoscopo.js";
import { obterDia, iniciarAgendamento } from "./atualizador.js";

const RAIZ = fileURLToPath(new URL(".", import.meta.url));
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
const ESTATICOS = new Set(["css", "js"]);

function json(res, status, corpo) {
  res.writeHead(status, {
    "Content-Type": TIPOS[".json"],
    "Access-Control-Allow-Origin": "*",
  });
  res.end(JSON.stringify(corpo, null, 2));
}

// Lê ?data=AAAA-MM-DD; sem o parâmetro, usa hoje. Meio-dia evita problemas de fuso.
function lerData(param) {
  if (!param) {
    const hoje = new Date();
    hoje.setHours(12, 0, 0, 0);
    return hoje;
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(param);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12);
  return chaveData(d) === param ? d : null;
}

const resumoSigno = (s) => ({
  id: s.id,
  nome: s.nome,
  simbolo: s.simbolo,
  elemento: s.elemento,
  periodo: periodo(s),
  endpoint: `/api/horoscopo/${s.id}`,
  pagina: `/${s.id}`,
});

async function servirArquivo(res, caminho) {
  const alvo = normalize(join(RAIZ, caminho));
  if (!alvo.startsWith(RAIZ)) return naoEncontrado(res);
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

async function tratar(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" });
    return res.end();
  }

  const url = new URL(req.url, "http://localhost");
  const partes = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);

  // API
  if (partes[0] === "api") {
    if (partes[1] === "signos" && partes.length === 2) {
      return json(res, 200, SIGNOS.map(resumoSigno));
    }
    if (partes[1] === "horoscopo" && partes.length <= 3) {
      const signo = partes[2] && SIGNOS.find((s) => s.id === partes[2].toLowerCase());
      if (partes[2] && !signo) return json(res, 404, { erro: `Signo "${partes[2]}" não existe.`, signos: SIGNOS.map((s) => s.id) });
      const data = lerData(url.searchParams.get("data"));
      if (!data) return json(res, 400, { erro: "Use ?data=AAAA-MM-DD com uma data válida." });
      const dia = await obterDia(data);
      if (!signo) return json(res, 200, dia);
      return json(res, 200, {
        ...resumoSigno(signo),
        data: dia.data,
        atualizadoEm: dia.atualizadoEm,
        horoscopo: dia.signos[signo.id],
      });
    }
    return json(res, 404, { erro: "Endpoint não encontrado." });
  }

  // Arquivos estáticos
  if (partes.length > 0 && ESTATICOS.has(partes[0])) {
    return servirArquivo(res, partes.join("/"));
  }

  // Página inicial ou página de um signo
  if (partes.length === 0 || (partes.length === 1 && SIGNOS.some((s) => s.id === partes[0].toLowerCase()))) {
    return servirArquivo(res, "index.html");
  }

  naoEncontrado(res);
}

await iniciarAgendamento();

servidor.listen(PORTA, () => {
  console.log(`Horóscopo rodando em http://localhost:${PORTA}`);
});
