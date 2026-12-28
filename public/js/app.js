import { SIGNOS, horoscopo, signoPorData, periodo, chaveData } from "./horoscopo.js";
import { prepararStory, compartilharStory } from "./stories.js";

const grade = document.getElementById("grade");
const dataAtual = document.getElementById("data-atual");
const detalhe = document.getElementById("detalhe");

// Raiz do site, que no GitHub Pages fica em /<repositório>/. Tudo é montado a partir dela.
const BASE = new URL("../", import.meta.url);
const caminho = (sub = "") => `${BASE.pathname}${sub}`;

// O dia escolhido vai na URL (?dia=ontem ou ?dia=amanha), para acompanhar os links entre as páginas.
const DIAS = { ontem: -1, amanha: 1 };
const lerOffset = () => DIAS[new URLSearchParams(location.search).get("dia")] ?? 0;
const sufixoDia = () => {
  const nome = Object.keys(DIAS).find((n) => DIAS[n] === offset);
  return nome ? `?dia=${nome}` : "";
};

let offset = lerOffset();
let dia = null; // { data, atualizadoEm, signos: { aries: {...}, ... } }

// Busca o JSON do dia publicado pelo GitHub Actions. Se ainda não existir
// (ex.: logo após a meia-noite, antes do deploy), gera o mesmo texto localmente.
async function carregarDia(data) {
  const chave = chaveData(data);
  try {
    const resp = await fetch(new URL(`api/horoscopo/${chave}.json`, BASE));
    if (!resp.ok) throw new Error(resp.statusText);
    return await resp.json();
  } catch {
    return {
      data: chave,
      atualizadoEm: null,
      signos: Object.fromEntries(SIGNOS.map((s) => [s.id, horoscopo(s.id, data)])),
    };
  }
}

function dataSelecionada() {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d;
}

const estrelas = (n) => "★".repeat(n) + "☆".repeat(5 - n);
const classeElemento = (s) => `elem-${s.elemento.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")}`;

// Signo indicado no caminho da URL (.../aries/, .../touro/), ou undefined na página inicial.
const resto = location.pathname.startsWith(BASE.pathname) ? location.pathname.slice(BASE.pathname.length) : "";
const signoDaPagina = SIGNOS.find((s) => s.id === resto.replace(/\/$/, "").toLowerCase());

async function renderizar() {
  const data = dataSelecionada();
  const carregado = await carregarDia(data);
  if (carregado.data !== chaveData(dataSelecionada())) return; // outro clique chegou antes
  dia = carregado;
  const texto = data.toLocaleDateString("pt-BR", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
  dataAtual.textContent = texto.charAt(0).toUpperCase() + texto.slice(1);
  document.querySelectorAll(".datas button").forEach((b) => b.classList.toggle("ativo", Number(b.dataset.offset) === offset));

  if (signoDaPagina) renderSigno(signoDaPagina);
  else renderGrade();
}

function renderGrade() {
  grade.innerHTML = "";
  for (const signo of SIGNOS) {
    const h = dia.signos[signo.id];
    const card = document.createElement("a");
    card.href = caminho(`${signo.id}/${sufixoDia()}`);
    card.className = `card ${classeElemento(signo)}`;
    card.innerHTML = `
      <span class="simbolo" aria-hidden="true">${signo.simbolo}</span>
      <span class="nome">${signo.nome}</span>
      <span class="periodo">${periodo(signo)}</span>
      <span class="estrelas" title="Energia do dia">${estrelas(h.humor)}</span>
      <span class="resumo">${h.geral}</span>
    `;
    grade.appendChild(card);
  }
}

function renderSigno(signo) {
  const h = dia.signos[signo.id];
  detalhe.innerHTML = `
    <a class="voltar" href="${caminho(sufixoDia())}">← Todos os signos</a>
    <h2><span aria-hidden="true">${signo.simbolo}</span> ${signo.nome}</h2>
    <p class="periodo">${periodo(signo)} · ${signo.elemento}</p>
    <p class="estrelas">${estrelas(h.humor)}</p>
    <p>${h.geral}</p>
    <h3>❤️ Amor</h3><p>${h.amor}</p>
    <h3>💼 Trabalho e dinheiro</h3><p>${h.trabalho}</p>
    <h3>🌿 Saúde</h3><p>${h.saude}</p>
    <ul class="extras">
      <li><strong>Número da sorte:</strong> ${h.numero}</li>
      <li><strong>Cor do dia:</strong> ${h.cor}</li>
      <li><strong>Combina com:</strong> ${h.combina}</li>
    </ul>
    <button type="button" class="compartilhar" disabled>📲 Compartilhar nos stories</button>
    <p class="aviso-story" role="status"></p>  `;
  prepararBotaoStory(signo, h);
}

// A imagem é gerada assim que o signo abre, para o toque no botão compartilhar na hora.
function prepararBotaoStory(signo, h) {
  const botao = detalhe.querySelector(".compartilhar");
  const aviso = detalhe.querySelector(".aviso-story");
  const data = dataSelecionada();
  const dataTexto = data.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
  const preparo = prepararStory({ signo, horoscopo: h, dataTexto, periodo: periodo(signo) });

  preparo.then(() => { botao.disabled = false; }, () => { aviso.textContent = "Não foi possível gerar a imagem."; });
  botao.addEventListener("click", async () => {
    const resultado = await compartilharStory(await preparo);
    if (resultado === "baixado") {
      aviso.textContent = "Imagem baixada. Abra o Instagram, crie um story e escolha a imagem na galeria.";
    } else if (resultado === "compartilhado") {
      aviso.textContent = "";
    }
  });
}

document.querySelectorAll(".datas button").forEach((btn) => {
  btn.addEventListener("click", () => {
    offset = Number(btn.dataset.offset);
    history.replaceState(null, "", location.pathname + sufixoDia());
    renderizar();
  });
});

document.getElementById("form-nascimento").addEventListener("submit", (e) => {
  e.preventDefault();
  const valor = document.getElementById("nascimento").value; // AAAA-MM-DD
  if (!valor) return;
  const [, m, d] = valor.split("-").map(Number);
  const signo = signoPorData(m, d);
  if (signo) location.href = caminho(`${signo.id}/${sufixoDia()}`);
});

// Quem deixar a página aberta vê o horóscopo novo logo após a meia-noite.
function agendarVirada() {
  const agora = new Date();
  const proxima = new Date(agora);
  proxima.setHours(24, 0, 5, 0);
  setTimeout(async () => {
    await renderizar();
    agendarVirada();
  }, proxima - agora);
}

// App instalado costuma voltar do segundo plano dias depois, com o timer acima congelado.
document.addEventListener("visibilitychange", async () => {
  if (document.hidden || dia?.data === chaveData(dataSelecionada())) return;
  await renderizar();
});

await renderizar();
agendarVirada();
