# Pasta de entrada dos bancos SINAPI e SCO

Os sites da Caixa e da Prefeitura do Rio não deixam mais os computadores do GitHub baixar os
arquivos sozinhos. Então o mês entra por aqui (de graça, direto dos sites oficiais):

**SINAPI (Caixa)** — o .zip da Caixa tem cerca de 75 MB e o GitHub só aceita 25 MB pela página, então:
1. Baixe `SINAPI-AAAA-MM-formato-xlsx.zip` em https://www.caixa.gov.br/site/Paginas/downloads.aspx#categoria_888
2. Abra o Orçamento (https://totalcivil.com.br/orcamento/?sinapi=zip), toque em "📥 Atualizar SINAPI (.zip da Caixa ou XLSX)"
   e escolha o .zip como veio (sem abrir). O programa descompacta e já usa o banco.
3. No quadro roxo (só administrador), toque em "⬇ 1. Preparar arquivo para o site": baixa `SINAPI-AAAA-MM-RJ-pronto.json.gz` (~2 MB).
4. Envie esse arquivo em https://github.com/igororcobras-hash/totalcivil-site/upload/main/bancos-entrada/sinapi
   (a planilha `SINAPI_Referência_AAAA_MM.xlsx` ou o .zip também valem, se tiverem menos de 25 MB)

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
