// Geração diária do horóscopo.
//
// Quem roda isto todo dia à meia-noite é o GitHub Actions
// (.github/workflows/horoscopo-diario.yml): ele gera o horóscopo dos 12 signos,
// salva em dados/AAAA-MM-DD.json e faz commit no repositório.
// O build (scripts/build.js) publica esses arquivos no GitHub Pages; sem arquivo, gera na memória.
// Para trocar o gerador por uma fonte externa no futuro, basta mudar gerarConteudo().
//
// Uso manual:
//   npm run atualizar                    gera hoje e amanhã (pula os que já existem)
//   npm run atualizar -- 2026-12-25      gera um dia específico
//   npm run atualizar -- --forcar        regera mesmo se o arquivo já existir

import { mkdir, readFile, writeFile, rename, access } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { SIGNOS, horoscopo, chaveData } from "./public/js/horoscopo.js";

const PASTA = fileURLToPath(new URL("./dados/", import.meta.url));
const arquivo = (chave) => join(PASTA, `${chave}.json`);

function gerarConteudo(data) {
  return {
    data: chaveData(data),
    atualizadoEm: new Date().toISOString(),
    signos: Object.fromEntries(SIGNOS.map((s) => [s.id, horoscopo(s.id, data)])),
  };
}

// Gera e grava o dia. A escrita vai para um .tmp e é renomeada para não deixar arquivo pela metade.
export async function salvarDia(data) {
  const conteudo = gerarConteudo(data);
  await mkdir(PASTA, { recursive: true });
  const destino = arquivo(conteudo.data);
  await writeFile(`${destino}.tmp`, JSON.stringify(conteudo, null, 2) + "\n");
  await rename(`${destino}.tmp`, destino);
  return conteudo;
}

// Conteúdo de um dia: o arquivo gerado pelo Actions, ou gerado na hora se não houver.
export async function obterDia(data) {
  try {
    return JSON.parse(await readFile(arquivo(chaveData(data)), "utf8"));
  } catch {
    return gerarConteudo(data);
  }
}

const meioDia = (d) => {
  const c = new Date(d);
  c.setHours(12, 0, 0, 0);
  return c;
};

const existe = (caminho) => access(caminho).then(() => true, () => false);

// Execução pela linha de comando (npm run atualizar / GitHub Actions).
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  const forcar = args.includes("--forcar");
  const datas = args.filter((a) => !a.startsWith("--"));

  let dias;
  if (datas.length) {
    dias = datas.map((p) => new Date(`${p}T12:00:00`));
    // Rejeita formatos errados e datas que não existem (ex.: 2026-02-30).
    if (dias.some((d, i) => Number.isNaN(d.getTime()) || chaveData(d) !== datas[i])) {
      console.error("Use: npm run atualizar -- AAAA-MM-DD");
      process.exit(1);
    }
  } else {
    const hoje = meioDia(new Date());
    const amanha = new Date(hoje);
    amanha.setDate(amanha.getDate() + 1);
    dias = [hoje, amanha]; // amanhã já pronto cobre atrasos do agendamento
  }

  for (const dia of dias) {
    const chave = chaveData(dia);
    if (!forcar && (await existe(arquivo(chave)))) {
      console.log(`${chave}: já existe, mantido`);
      continue;
    }
    await salvarDia(dia);
    console.log(`${chave}: gerado em dados/${chave}.json`);
  }
}
