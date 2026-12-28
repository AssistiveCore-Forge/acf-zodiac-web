// Registro do service worker e botão "Instalar app".

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register(new URL("../sw.js", import.meta.url))
    .catch((erro) => console.warn("Modo offline indisponível:", erro));
}

const area = document.getElementById("instalar");
const botao = area.querySelector("button");
const dica = area.querySelector("p");

const instalado = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
// O iPad se apresenta como Mac; a tela de toque é o que diferencia.
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

let convite = null;

// Chrome, Edge e Android avisam quando o site pode ser instalado.
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  convite = e;
  area.hidden = false;
});

window.addEventListener("appinstalled", () => { area.hidden = true; });

// No iPhone não existe esse aviso: a instalação é manual, pelo menu de compartilhar.
if (ios && !instalado) area.hidden = false;

botao.addEventListener("click", async () => {
  if (!convite) {
    dica.textContent = "Toque em Compartilhar no navegador e escolha “Adicionar à Tela de Início”.";
    return;
  }
  const atual = convite;
  convite = null; // cada convite só pode ser usado uma vez
  area.hidden = true;
  await atual.prompt();
});
