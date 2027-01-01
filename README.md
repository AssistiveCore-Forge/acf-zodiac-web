# acf-zodiac-web

Site estático com o horóscopo diário dos 12 signos, publicado no GitHub Pages.

- Página inicial com a busca por aniversário, que leva à página do signo. Ela não lista os signos.
- Cada signo tem página própria (`/aries/`, `/touro/`...), com amor, trabalho, saúde, número da sorte, cor e signo que combina.
- Navegação entre ontem, hoje e amanhã (`?dia=ontem` e `?dia=amanha` na URL).
- Botão "Compartilhar nos stories": gera uma imagem 1080x1920 do signo do dia e abre o
  compartilhamento do celular, onde o Instagram oferece "Story". Sem esse recurso
  (ex.: no computador), a imagem é baixada para postar manualmente. O Instagram não tem
  API para um site postar direto nos stories, por isso o caminho é a imagem.
- PWA: pode ser instalado no celular ou no computador (botão "Instalar app"; no iPhone,
  Compartilhar → Adicionar à Tela de Início) e abre sem internet depois da primeira visita.
  Uma mensagem pergunta se a pessoa quer instalar; quem recusa só é perguntado de novo após 30 dias.

Os textos vêm de um banco de frases em português (`public/js/horoscopo.js`), sorteadas
de forma determinística pela data e pelo signo: o mesmo dia sempre mostra o mesmo texto.
Não há API externa.

## Rodar localmente

Precisa de Node 18 ou mais novo. Não há dependências para instalar.

```powershell
npm start
```

Isso monta o site em `_site/` e o serve em http://localhost:8000, imitando o GitHub Pages.
Para outra porta, defina `PORT` antes de rodar. Só montar: `npm run build`.

## Estrutura

- `public/`: o site (HTML, CSS e JS do navegador). `public/js/horoscopo.js` é o gerador, usado também no build.
- `atualizador.js` e `dados/`: geração diária dos textos em `dados/AAAA-MM-DD.json`.
- `scripts/build.js`: monta `_site/` com o site, uma página por signo e a API em JSON.
- `public/sw.js`: service worker. O build preenche a lista de arquivos e a versão (hash do conteúdo).
- `server.js`: servidor local de `_site/`.
- `.github/workflows/horoscopo-diario.yml`: geração diária e deploy no Pages.

## Endpoints

O GitHub Pages só serve arquivos estáticos, então a API é um conjunto de arquivos JSON
gerados no build. Os caminhos são relativos à raiz do site
(no Pages, `https://assistivecore-forge.github.io/acf-zodiac-web/`).

Os ids dos signos são `aries`, `touro`, `gemeos`, `cancer`, `leao`, `virgem`, `libra`,
`escorpiao`, `sagitario`, `capricornio`, `aquario` e `peixes`.

| Caminho | Retorno |
| --- | --- |
| `/` | Página inicial, com a busca por aniversário |
| `/<signo>/` | Página só daquele signo, ex.: `/aries/` |
| `/api/signos.json` | Lista dos signos com período, elemento e links |
| `/api/horoscopo.json` | Hoje, todos os signos |
| `/api/horoscopo/<signo>.json` | Hoje, um signo |
| `/api/horoscopo/AAAA-MM-DD.json` | Um dia, todos os signos |
| `/api/horoscopo/AAAA-MM-DD/<signo>.json` | Um dia, um signo |

"Hoje" é o dia de Brasília no momento do deploy. Ficam publicados todos os dias que
existem em `dados/`, e caminhos inexistentes devolvem 404.

## Atualização diária e deploy

O workflow `.github/workflows/horoscopo-diario.yml` roda todo dia às 00:00 de Brasília
(03:00 UTC) e também a cada push na `main`:

1. `npm run atualizar` gera hoje e amanhã em `dados/` (mantém os que já existem).
2. Os arquivos novos são commitados pelo bot na `main`.
3. `npm run build` monta `_site/` e o job `publicar` faz o deploy no GitHub Pages.

- Gerar o dia seguinte antes cobre atrasos do agendamento do GitHub. Se o JSON do dia
  ainda não estiver publicado, a página gera o mesmo texto no navegador.
- Quem estiver com a página aberta vê o texto novo logo após a meia-noite, sem recarregar.
- Para regerar, rode **Actions → Horóscopo diário → Run workflow** marcando "Regerar".
- Localmente: `npm run atualizar` (hoje e amanhã), `npm run atualizar -- 2026-12-25`
  ou `npm run atualizar -- --forcar`.

O Pages precisa estar ativado em **Settings → Pages → Source: GitHub Actions**. Em
organizações no plano gratuito isso só é possível com o repositório público.

Para trocar os textos gerados por uma fonte externa, altere `gerarConteudo()` em `atualizador.js`.
