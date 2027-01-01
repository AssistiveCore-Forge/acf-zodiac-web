// Registro do service worker, mensagem que oferece a instalação e botão "Instalar app".

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register(new URL("../sw.js", import.meta.url))
    .catch((erro) => console.warn("Modo offline indisponível:", erro));
}

const ESPERA_MENSAGEM = 3000; // ms na página antes de a mensagem aparecer
const DIAS_SEM_PERGUNTAR = 30; // depois de um "Agora não"
const CHAVE = "acf-zodiac-instalar-adiado"; // o domínio é dividido com outros sites da organização

const area = document.getElementById("instalar");
const botao = area.querySelector("button");
const dica = area.querySelector("p");
const mensagem = document.getElementById("convite-instalar");
const textoMensagem = mensagem.querySelector("p");
const aceitar = mensagem.querySelector(".aceitar");
const recusar = mensagem.querySelector(".recusar");

const COMO_NO_IOS = "Toque em Compartilhar no navegador e escolha “Adicionar à Tela de Início”.";

const instalado = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
// O iPad se apresenta como Mac; a tela de toque é o que diferencia.
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

let convite = null;
let espera = null;

// O armazenamento pode estar bloqueado (ex.: cookies desativados); aí só não lembramos da resposta.
function adiado() {
  try {
    return Date.now() - Number(localStorage.getItem(CHAVE)) < DIAS_SEM_PERGUNTAR * 864e5;
  } catch {
    return false;
  }
}

function adiar() {
  try { localStorage.setItem(CHAVE, String(Date.now())); } catch { /* sem armazenamento */ }
}

// O botão fica sempre disponível; a mensagem aparece sozinha, uma vez por visita.
function oferecer() {
  area.hidden = false;
  if (espera !== null || adiado()) return;
  espera = setTimeout(() => {
    if (!convite && !ios) return; // o botão já foi usado nesse meio-tempo
    mensagem.hidden = false;
  }, ESPERA_MENSAGEM);
}

function encerrar() {
  clearTimeout(espera);
  mensagem.hidden = true;
  area.hidden = true;
}

// O navegador só abre a janela de instalação a partir de um toque da pessoa.
async function instalar() {
  const atual = convite;
  convite = null; // cada convite só pode ser usado uma vez
  encerrar();
  await atual.prompt();
  const { outcome } = await atual.userChoice;
  if (outcome === "dismissed") adiar();
}

// Chrome, Edge e Android avisam quando o site pode ser instalado.
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  convite = e;
  oferecer();
});

window.addEventListener("appinstalled", encerrar);

// No iPhone não existe esse aviso: a instalação é manual, pelo menu de compartilhar.
if (ios && !instalado) {
  textoMensagem.textContent = COMO_NO_IOS;
  aceitar.hidden = true;
  recusar.textContent = "Entendi";
  oferecer();
}

botao.addEventListener("click", () => {
  if (convite) instalar();
  else dica.textContent = COMO_NO_IOS;
});

aceitar.addEventListener("click", () => { if (convite) instalar(); });

recusar.addEventListener("click", () => {
  adiar();
  mensagem.hidden = true;
});
