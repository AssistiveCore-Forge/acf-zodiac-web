// Vercel: GET /api/signos
import { listarSignos, enviarJson } from "../lib/api.js";

export default function handler(req, res) {
  enviarJson(res, listarSignos());
}
