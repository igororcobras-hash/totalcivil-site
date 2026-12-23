# Pasta de entrada dos bancos SINAPI e SCO

Os sites da Caixa e da Prefeitura do Rio não deixam mais os computadores do GitHub baixar os
arquivos sozinhos. Então o mês entra por aqui (de graça, direto dos sites oficiais):

**SINAPI (Caixa)**
1. Baixe `SINAPI-AAAA-MM-formato-xlsx` em https://www.caixa.gov.br/site/Paginas/downloads.aspx#categoria_888
2. Envie o `.zip` como veio (sem abrir) em https://github.com/igororcobras-hash/totalcivil-site/upload/main/bancos-entrada/sinapi

**SCO-Rio (Prefeitura)**
1. Baixe os 2 ZIPs "Excel" do mês (Onerado `...COMPOSICOES-O-EXCEL.zip` e Desonerado `...COMPOSICOES-D-EXCEL.zip`)
   em https://controladoria.prefeitura.rio/tabelas-do-sistema-de-custos-para-obras-e-servicos-de-engenharia-sco-rio/
2. Envie os 2 `.zip` juntos em https://github.com/igororcobras-hash/totalcivil-site/upload/main/bancos-entrada/sco

Na página do GitHub, deixe marcado "Commit directly to the main branch" e clique em "Commit changes".
A rotina "Bancos mensais SINAPI e SCO" roda sozinha, confere tudo (mês, colunas, Onerado/Desonerado,
preços contra o mês anterior), grava o mês em `orcamento/dados/` e apaga os arquivos desta pasta.
Se algo não bater, nada é gravado e o GitHub manda e-mail com o motivo.

O mês da SINAPI sai do nome do arquivo; o do SCO, da linha "Referência" das planilhas. Se precisar,
ponha os arquivos do SCO numa pasta com o mês: `bancos-entrada/sco/2026-10/`.
