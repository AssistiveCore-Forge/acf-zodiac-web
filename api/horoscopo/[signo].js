// Vercel: GET /api/horoscopo/:signo?data=AAAA-MM-DD
import { consultarHoroscopo, enviarJson } from "../../lib/api.js";

export default async function handler(req, res) {
  const url = new URL(req.url, "http://localhost");
  const signo = decodeURIComponent(url.pathname.split("/").filter(Boolean).pop() || "");
  enviarJson(res, await consultarHoroscopo(signo, url.searchParams.get("data")));
}
