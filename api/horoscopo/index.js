// Vercel: GET /api/horoscopo?data=AAAA-MM-DD (todos os signos)
import { consultarHoroscopo, enviarJson } from "../../lib/api.js";

export default async function handler(req, res) {
  const url = new URL(req.url, "http://localhost");
  enviarJson(res, await consultarHoroscopo(null, url.searchParams.get("data")));
}
