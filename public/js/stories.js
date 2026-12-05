// Compartilhar nos stories.
//
// O Instagram não tem uma API para postar nos stories a partir de um site. O caminho
// que funciona no navegador é gerar uma imagem vertical (1080x1920, formato dos stories)
// e abrir o compartilhamento do sistema com ela: no celular, o Instagram aparece na
// lista e oferece "Story". Onde isso não existe (ex.: computador), a imagem é baixada.

const L = 1080;
const A = 1920;
const CORES_ELEMENTO = { Fogo: "#ff7a59", Terra: "#8fd18b", Ar: "#8ecbff", "Água": "#b49bff" };

// Quebra o texto em linhas que caibam na largura.
function linhas(ctx, texto, largura) {
  const saida = [];
  let atual = "";
  for (const palavra of texto.split(/\s+/)) {
    const teste = atual ? `${atual} ${palavra}` : palavra;
    if (ctx.measureText(teste).width > largura && atual) {
      saida.push(atual);
      atual = palavra;
    } else {
      atual = teste;
    }
  }
  if (atual) saida.push(atual);
  return saida;
}

function bloco(ctx, titulo, texto, y, cor) {
  ctx.textAlign = "left";
  ctx.fillStyle = cor;
  ctx.font = "600 44px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText(titulo, 110, y);
  ctx.fillStyle = "#f2eefc";
  ctx.font = "40px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  let yy = y + 62;
  for (const l of linhas(ctx, texto, L - 220)) {
    ctx.fillText(l, 110, yy);
    yy += 56;
  }
  return yy + 40;
}

export async function gerarImagemStory({ signo, horoscopo: h, dataTexto, periodo, endereco }) {
  const canvas = document.createElement("canvas");
  canvas.width = L;
  canvas.height = A;
  const ctx = canvas.getContext("2d");
  const corElemento = CORES_ELEMENTO[signo.elemento] || "#ffd86b";

  // Fundo
  const fundo = ctx.createRadialGradient(L / 2, 0, 100, L / 2, A * 0.4, A);
  fundo.addColorStop(0, "#302b63");
  fundo.addColorStop(1, "#0f0c29");
  ctx.fillStyle = fundo;
  ctx.fillRect(0, 0, L, A);

  // Estrelinhas de fundo, sempre no mesmo lugar para o mesmo signo
  let semente = [...signo.id].reduce((s, c) => s * 31 + c.charCodeAt(0), 7);
  const rnd = () => ((semente = (semente * 16807) % 2147483647) / 2147483647);
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  for (let i = 0; i < 90; i++) {
    ctx.beginPath();
    ctx.arc(rnd() * L, rnd() * A, rnd() * 2.5 + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cabeçalho
  ctx.textAlign = "center";
  ctx.fillStyle = "#b9b2d8";
  ctx.font = "500 40px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText("HORÓSCOPO DO DIA", L / 2, 170);
  ctx.fillText(dataTexto, L / 2, 225);

  ctx.font = "220px 'Segoe UI Symbol', 'Apple Symbols', 'Noto Sans Symbols', serif";
  ctx.fillStyle = corElemento;
  ctx.fillText(signo.simbolo, L / 2, 480);

  ctx.fillStyle = "#f2eefc";
  ctx.font = "bold 110px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText(signo.nome, L / 2, 640);

  ctx.fillStyle = "#b9b2d8";
  ctx.font = "40px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText(`${periodo} · ${signo.elemento}`, L / 2, 705);

  ctx.fillStyle = "#ffd86b";
  ctx.font = "64px system-ui, sans-serif";
  ctx.fillText("★".repeat(h.humor) + "☆".repeat(5 - h.humor), L / 2, 800);

  // Cartão com o texto
  ctx.fillStyle = "rgba(255,255,255,0.07)";
  ctx.strokeStyle = "rgba(255,255,255,0.15)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(70, 860, L - 140, 830, 36);
  ctx.fill();
  ctx.stroke();

  let y = 950;
  y = bloco(ctx, "O dia", h.geral, y, "#ffd86b");
  y = bloco(ctx, "Amor", h.amor, y, "#ff9db5");
  y = bloco(ctx, "Trabalho", h.trabalho, y, "#8ecbff");

  ctx.textAlign = "center";
  ctx.fillStyle = "#f2eefc";
  ctx.font = "500 38px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText(`Número da sorte ${h.numero}  ·  Cor ${h.cor}`, L / 2, Math.min(y + 10, 1650));

  // Rodapé
  ctx.fillStyle = "#b9b2d8";
  ctx.font = "36px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText(endereco, L / 2, A - 110);

  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

// Gera o arquivo antes do clique: o Safari do iPhone só permite abrir o
// compartilhamento logo após o toque, sem esperar a imagem ser desenhada.
export async function prepararStory(dados) {
  const blob = await gerarImagemStory(dados);
  return new File([blob], `horoscopo-${dados.signo.id}.png`, { type: "image/png" });
}

// Abre o compartilhamento do sistema com a imagem; sem suporte, baixa o arquivo.
// Devolve "compartilhado", "cancelado" ou "baixado".
export async function compartilharStory(arquivo) {
  if (navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo] });
      return "compartilhado";
    } catch (erro) {
      if (erro.name === "AbortError") return "cancelado";
      // outro erro: cai para o download
    }
  }

  const url = URL.createObjectURL(arquivo);
  const link = document.createElement("a");
  link.href = url;
  link.download = arquivo.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return "baixado";
}
