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

O `atualizador.js` roda junto com o servidor. À meia-noite (horário local da máquina)
ele gera o horóscopo dos 12 signos e salva em `dados/AAAA-MM-DD.json`; o servidor
responde a partir desses arquivos, e cada resposta traz `atualizadoEm`.

- Ao iniciar, o servidor já gera hoje e amanhã, então nada se perde se ele ficou desligado na virada.
- Quem estiver com a página aberta vê o texto novo logo após a meia-noite, sem recarregar.
- Só ontem, hoje e amanhã ficam salvos automaticamente; consultas a outras datas são geradas na hora.
- Para gerar um dia manualmente: `npm run atualizar` (hoje) ou `npm run atualizar -- 2026-12-25`.

Para trocar os textos gerados por uma fonte externa, altere `gerarConteudo()` em `atualizador.js`.
