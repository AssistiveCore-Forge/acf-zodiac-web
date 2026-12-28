// Monta o site estático para o GitHub Pages em _site/.
//
//   _site/                              o site (cópia de public/)
//   _site/<signo>/index.html            página só daquele signo (ex.: /aries/)
//   _site/404.html                      página de erro
//   _site/sw.js                         service worker, com a lista de arquivos e a versão
//   _site/api/signos.json               lista dos signos
//   _site/api/horoscopo.json            hoje, todos os signos
//   _site/api/horoscopo/<signo>.json    hoje, um signo
//   _site/api/horoscopo/<data>.json     um dia, todos os signos
//   _site/api/horoscopo/<data>/<signo>.json
//
// "Hoje" é o dia de Brasília no momento do build; o workflow roda à meia-noite.
// Os dias publicados são os de dados/ (gerados pelo atualizador.js).

import { createHash } from "node:crypto";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { SIGNOS, chaveData, periodo } from "../public/js/horoscopo.js";
import { obterDia } from "../atualizador.js";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));
const SAIDA = join(RAIZ, "_site");
const FUSO = "America/Sao_Paulo";

function hojeNoFuso() {
  const [a, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(new Date()).split("-").map(Number);
  return new Date(a, m - 1, d, 12);
}

const resumoSigno = (s) => ({
  id: s.id,
  nome: s.nome,
  simbolo: s.simbolo,
  elemento: s.elemento,
  periodo: periodo(s),
  endpoint: `api/horoscopo/${s.id}.json`,
  pagina: `${s.id}/`,
});

async function gravarJson(caminho, dados) {
  const destino = join(SAIDA, caminho);
  await mkdir(join(destino, ".."), { recursive: true });
  await writeFile(destino, JSON.stringify(dados, null, 2) + "\n");
}

const porSigno = (dia, s) => ({
  ...resumoSigno(s),
  data: dia.data,
  atualizadoEm: dia.atualizadoEm,
  horoscopo: dia.signos[s.id],
});

await rm(SAIDA, { recursive: true, force: true });
await cp(join(RAIZ, "public"), SAIDA, { recursive: true });
await writeFile(join(SAIDA, ".nojekyll"), "");

// Páginas dos signos: a mesma index.html, com <base> apontando para a raiz do site,
// título próprio e a classe que mostra só o signo.
const index = await readFile(join(SAIDA, "index.html"), "utf8");
const comBase = index
  .replace("<head>", '<head>\n  <base href="../">')
  .replace("<body>", '<body class="pagina-signo">');
for (const s of SIGNOS) {
  await mkdir(join(SAIDA, s.id), { recursive: true });
  await writeFile(join(SAIDA, s.id, "index.html"), comBase.replace("<title>", `<title>${s.nome} · `));
}

// Service worker: recebe tudo que está em _site/ até aqui (o site, sem 404 nem API).
// A versão é um hash do conteúdo, então os deploys diários, que só mudam a API,
// não fazem ninguém baixar o site de novo.
const arquivos = (await readdir(SAIDA, { recursive: true, withFileTypes: true }))
  .filter((f) => f.isFile() && f.name !== ".nojekyll" && f.name !== "sw.js")
  .map((f) => relative(SAIDA, join(f.parentPath ?? f.path, f.name)).split(sep).join("/"))
  .sort();
const hash = createHash("sha256");
for (const a of arquivos) hash.update(a).update(await readFile(join(SAIDA, a)));
const sw = await readFile(join(SAIDA, "sw.js"), "utf8");
await writeFile(
  join(SAIDA, "sw.js"),
  sw
    .replace("__VERSAO__", hash.digest("hex").slice(0, 12))
    .replace('["__ARQUIVOS__"]', JSON.stringify(arquivos.map((a) => a.replace(/(^|\/)index\.html$/, "$1")), null, 2)),
);

await writeFile(
  join(SAIDA, "404.html"),
  `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="UTF-8"><title>Página não encontrada</title>
<meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="font-family:system-ui;background:#0f0c29;color:#f2eefc;text-align:center;padding:4rem 1rem">
<h1>Página não encontrada</h1><p><a style="color:#ffd86b" href="javascript:history.back()">Voltar</a></p>
</body></html>
`,
);

// API em JSON
await gravarJson("api/signos.json", SIGNOS.map(resumoSigno));

let datas = [];
try {
  datas = (await readdir(join(RAIZ, "dados")))
    .map((f) => /^(\d{4}-\d{2}-\d{2})\.json$/.exec(f)?.[1])
    .filter(Boolean);
} catch {
  // sem dados/: publica só hoje, gerado na hora
}
const hoje = chaveData(hojeNoFuso());
if (!datas.includes(hoje)) datas.push(hoje);

for (const chave of datas.sort()) {
  const dia = await obterDia(new Date(`${chave}T12:00:00`));
  await gravarJson(`api/horoscopo/${chave}.json`, dia);
  for (const s of SIGNOS) await gravarJson(`api/horoscopo/${chave}/${s.id}.json`, porSigno(dia, s));
  if (chave === hoje) {
    await gravarJson("api/horoscopo.json", dia);
    for (const s of SIGNOS) await gravarJson(`api/horoscopo/${s.id}.json`, porSigno(dia, s));
  }
}

console.log(`Site gerado em _site/ (hoje: ${hoje}, ${datas.length} dia(s) publicados)`);
