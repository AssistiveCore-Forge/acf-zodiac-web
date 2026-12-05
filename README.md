# acf-zodiac-web

Página estática com o horóscopo diário dos 12 signos.

- Grade com os 12 signos, resumo do dia e "energia" em estrelas.
- Clique num signo para ver amor, trabalho, saúde, número da sorte, cor e signo que combina.
- Navegação entre ontem, hoje e amanhã.
- Campo de data de nascimento para descobrir o signo.

Os textos são montados no navegador a partir de um banco de frases em português
(`js/horoscopo.js`), sorteadas de forma determinística pela data e pelo signo:
o mesmo dia sempre mostra o mesmo texto, e ele muda sozinho à meia-noite. Não há servidor nem API.

## Rodar localmente

Como usa módulos ES, abra por um servidor HTTP (não direto pelo `file://`):

```powershell
python -m http.server 8000
```

Depois acesse http://localhost:8000.
