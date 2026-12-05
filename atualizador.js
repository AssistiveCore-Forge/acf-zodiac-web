// Atualização diária do horóscopo.
//
// À meia-noite (horário local do servidor) gera o horóscopo dos 12 signos e salva
// em dados/AAAA-MM-DD.json. O servidor responde a partir desses arquivos.
// Para trocar o gerador por uma fonte externa no futuro, basta mudar gerarConteudo().

import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { SIGNOS, horoscopo, chaveData } from "./js/horoscopo.js";

const PASTA = fileURLToPath(new URL("./dados/", import.meta.url));
const cache = new Map(); // "AAAA-MM-DD" -> conteúdo do dia

const arquivo = (chave) => join(PASTA, `${chave}.json`);

function gerarConteudo(data) {
  return {
    data: chaveData(data),
    atualizadoEm: new Date().toISOString(),
    signos: Object.fromEntries(SIGNOS.map((s) => [s.id, horoscopo(s.id, data)])),
  };
}

// Gera e grava o dia. A escrita vai para um .tmp e é renomeada para não deixar arquivo pela metade.
export async function atualizarDia(data) {
  const conteudo = gerarConteudo(data);
  await mkdir(PASTA, { recursive: true });
  const destino = arquivo(conteudo.data);
  await writeFile(`${destino}.tmp`, JSON.stringify(conteudo, null, 2));
  await rename(`${destino}.tmp`, destino);
  cache.set(conteudo.data, conteudo);
  return conteudo;
}

// Conteúdo de um dia: memória, depois arquivo salvo, por fim gera na hora.
// Só grava em disco os dias próximos de hoje, para uma consulta com ?data= qualquer
// não encher a pasta de arquivos.
export async function obterDia(data) {
  const chave = chaveData(data);
  if (cache.has(chave)) return cache.get(chave);
  try {
    const conteudo = JSON.parse(await readFile(arquivo(chave), "utf8"));
    if (diaProximo(chave)) cache.set(chave, conteudo);
    return conteudo;
  } catch {
    return diaProximo(chave) ? atualizarDia(data) : gerarConteudo(data);
  }
}

function diaProximo(chave) {
  const hoje = meioDia(new Date());
  return [-1, 0, 1].some((n) => {
    const d = new Date(hoje);
    d.setDate(d.getDate() + n);
    return chaveData(d) === chave;
  });
}

function meioDia(d) {
  const c = new Date(d);
  c.setHours(12, 0, 0, 0);
  return c;
}

function msAteMeiaNoite() {
  const agora = new Date();
  const proxima = new Date(agora);
  proxima.setHours(24, 0, 1, 0); // 00:00:01 do dia seguinte, com folga
  return proxima - agora;
}

// Mantém só ontem, hoje e amanhã na memória.
function limparCache() {
  for (const chave of cache.keys()) if (!diaProximo(chave)) cache.delete(chave);
}

// Atualiza hoje e amanhã agora (caso o servidor tenha ficado desligado na virada)
// e agenda a próxima execução para a meia-noite seguinte.
export async function iniciarAgendamento(log = console.log) {
  const rodar = async () => {
    try {
      const hoje = meioDia(new Date());
      const amanha = new Date(hoje);
      amanha.setDate(amanha.getDate() + 1);
      const feito = await obterDia(hoje);
      await obterDia(amanha);
      limparCache();
      log(`[atualizador] horóscopo de ${feito.data} pronto (${feito.atualizadoEm})`);
    } catch (erro) {
      log(`[atualizador] falha ao atualizar: ${erro.message}`);
    } finally {
      const espera = msAteMeiaNoite();
      setTimeout(rodar, espera);
      log(`[atualizador] próxima atualização em ${Math.round(espera / 60000)} min`);
    }
  };
  await rodar();
}

// Execução manual: `npm run atualizar` (ou `npm run atualizar -- 2026-12-25`).
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const param = process.argv[2];
  const data = param ? new Date(`${param}T12:00:00`) : meioDia(new Date());
  if (Number.isNaN(data.getTime())) {
    console.error("Use: npm run atualizar -- AAAA-MM-DD");
    process.exit(1);
  }
  const feito = await atualizarDia(data);
  console.log(`Horóscopo de ${feito.data} salvo em ${arquivo(feito.data)}`);
}
