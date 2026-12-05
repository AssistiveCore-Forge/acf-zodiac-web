// Lógica da API, compartilhada pelo servidor local (server.js) e pelas funções da Vercel (api/).
// Cada função devolve { status, corpo } e quem chama cuida de escrever a resposta.

import { SIGNOS, chaveData, periodo } from "../public/js/horoscopo.js";
import { obterDia } from "../atualizador.js";

// "Hoje" é sempre o dia de Brasília, mesmo em servidores em UTC (como a Vercel).
export const FUSO = "America/Sao_Paulo";

export function hojeNoFuso(fuso = FUSO) {
  const [a, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: fuso }).format(new Date()).split("-").map(Number);
  return new Date(a, m - 1, d, 12);
}

// Lê ?data=AAAA-MM-DD; sem o parâmetro, usa hoje. Meio-dia evita problemas de fuso.
export function lerData(param) {
  if (!param) return hojeNoFuso();
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(param);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12);
  return chaveData(d) === param ? d : null;
}

export const resumoSigno = (s) => ({
  id: s.id,
  nome: s.nome,
  simbolo: s.simbolo,
  elemento: s.elemento,
  periodo: periodo(s),
  endpoint: `/api/horoscopo/${s.id}`,
  pagina: `/${s.id}`,
});

export const ehSigno = (id) => SIGNOS.some((s) => s.id === String(id).toLowerCase());

export function listarSignos() {
  return { status: 200, corpo: SIGNOS.map(resumoSigno) };
}

// signoId vazio = todos os signos do dia.
export async function consultarHoroscopo(signoId, dataParam) {
  const signo = signoId ? SIGNOS.find((s) => s.id === String(signoId).toLowerCase()) : null;
  if (signoId && !signo) {
    return { status: 404, corpo: { erro: `Signo "${signoId}" não existe.`, signos: SIGNOS.map((s) => s.id) } };
  }
  const data = lerData(dataParam);
  if (!data) return { status: 400, corpo: { erro: "Use ?data=AAAA-MM-DD com uma data válida." } };

  const dia = await obterDia(data);
  if (!signo) return { status: 200, corpo: dia };
  return {
    status: 200,
    corpo: {
      ...resumoSigno(signo),
      data: dia.data,
      atualizadoEm: dia.atualizadoEm,
      horoscopo: dia.signos[signo.id],
    },
  };
}

// Escreve a resposta JSON num http.ServerResponse (também serve para a Vercel).
export function enviarJson(res, { status, corpo }) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Access-Control-Allow-Origin", "*");
  // Na Vercel, a CDN guarda por 5 min; o conteúdo só muda à meia-noite.
  if (status === 200) res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=60");
  res.end(JSON.stringify(corpo, null, 2));
}
