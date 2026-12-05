# acf-zodiac-web

Página estática com o horóscopo diário dos 12 signos.

- Grade com os 12 signos, resumo do dia e "energia" em estrelas.
- Clique num signo para ver amor, trabalho, saúde, número da sorte, cor e signo que combina.
- Navegação entre ontem, hoje e amanhã.
- Campo de data de nascimento para descobrir o signo.

Os textos são montados no navegador a partir de um banco de frases em português
(`js/horoscopo.js`), sorteadas de forma determinística pela data e pelo signo:
o mesmo dia sempre mostra o mesmo texto, e ele muda sozinho à meia-noite. Não há API externa.

## Rodar localmente

Precisa de Node 18 ou mais novo. Não há dependências para instalar.

```powershell
npm start
```

Depois acesse http://localhost:8000. Para outra porta, defina `PORT` antes de rodar.

## Estrutura

- `public/`: o site (HTML, CSS e JS do navegador). `public/js/horoscopo.js` é o gerador, usado também no servidor.
- `api/`: funções serverless da Vercel, uma por endpoint.
- `lib/api.js`: lógica da API, usada pelas funções da Vercel e pelo `server.js`.
- `server.js`: servidor local, equivalente ao que a Vercel faz.
- `atualizador.js` e `dados/`: geração diária, feita pelo GitHub Actions.

## Deploy na Vercel

O `vercel.json` publica `public/` como site estático, as rotas `/aries`, `/touro` etc.
como a página principal, e `api/` como funções com acesso aos arquivos de `dados/`.
O "hoje" da API é calculado no fuso de Brasília, mesmo com a Vercel rodando em UTC.

Com o projeto ligado ao repositório do GitHub, cada commit diário do Actions dispara
um novo deploy, então o site publicado sempre tem o dia atual.

## Endpoints

Cada signo tem a própria página e o próprio endpoint JSON. Os ids são
`aries`, `touro`, `gemeos`, `cancer`, `leao`, `virgem`, `libra`, `escorpiao`,
`sagitario`, `capricornio`, `aquario` e `peixes`.

| Rota | Retorno |
| --- | --- |
| `GET /` | Página com os 12 signos |
| `GET /:signo` | Página já aberta no signo, ex.: `/aries` |
| `GET /api/signos` | Lista dos signos com período, elemento e links |
| `GET /api/horoscopo` | Horóscopo de hoje de todos os signos (aceita `?data=`) |
| `GET /api/horoscopo/:signo` | Horóscopo de hoje em JSON |
| `GET /api/horoscopo/:signo?data=AAAA-MM-DD` | Horóscopo de outra data |

Signo inexistente devolve 404 e data inválida devolve 400, ambos com um campo `erro`.

## Atualização diária

A geração roda no GitHub Actions (`.github/workflows/horoscopo-diario.yml`), todo dia
às 00:00 de Brasília (03:00 UTC). O workflow executa o `atualizador.js`, que gera o
horóscopo dos 12 signos em `dados/AAAA-MM-DD.json`, e faz commit dos arquivos novos
no repositório. O servidor responde a partir desses arquivos, e cada resposta traz `atualizadoEm`.

- O workflow gera hoje e amanhã, então um atraso do agendamento do GitHub não deixa o site sem o dia.
- Arquivos que já existem são mantidos; para regerar, rode o workflow manualmente em
  **Actions → Horóscopo diário → Run workflow** marcando "Regerar".
- Para o servidor local pegar os arquivos novos, faça `git pull`. Se o arquivo do dia não
  existir, o servidor gera o mesmo texto na memória, então a página nunca fica vazia.
- Quem estiver com a página aberta vê o texto novo logo após a meia-noite, sem recarregar.
- Para gerar localmente: `npm run atualizar` (hoje e amanhã), `npm run atualizar -- 2026-12-25`
  ou `npm run atualizar -- --forcar`.

Para trocar os textos gerados por uma fonte externa, altere `gerarConteudo()` em `atualizador.js`.
