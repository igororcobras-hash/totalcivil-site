# Bancos de preços: SINAPI, EMOP, SCO e SICRO

## SINAPI — o que é e quando usar
O SINAPI (Sistema Nacional de Pesquisa de Custos e Índices da Construção Civil) é mantido pela CAIXA com o IBGE e publica todo mês, por estado, preços de insumos e composições de serviços. É a referência obrigatória das obras e serviços de engenharia com recursos da União (exceto infraestrutura de transportes, que usa o SICRO): a Lei 14.133/2021, art. 23, § 2º, I, manda usar composições com custo menor ou igual à mediana do SINAPI. O programa traz o SINAPI do Rio de Janeiro do mês escolhido. [FONTE: Lei 14.133/2021, art. 23, § 2º] [PROGRAMA]
Palavras: sinapi, caixa, ibge, referencia, mediana, uniao, recurso federal, convenio, emenda

## EMOP — Catálogo de referência do Estado do Rio de Janeiro
A EMOP (Empresa de Obras Públicas do Estado do Rio de Janeiro) publica o catálogo de custos de referência usado por órgãos do estado e por muitos municípios fluminenses. A base é paga (assinatura): no programa a EMOP completa só aparece para quem importa o arquivo do mês (XLSX ou DBF) na aba 2 · Bancos de preços. No Schueler/V2, os códigos EMOP terminados em 0, 1, 2, 3 ou 4 são SEM desoneração e os terminados em A, B, C ou D são COM desoneração. [PROGRAMA, regra informada pelo dono]
Palavras: emop, catalogo, rio de janeiro, estado, municipio, assinatura, dbf, codigo emop, sufixo

## SCO-Rio
O SCO é o Sistema de Custos de Obras da Prefeitura do Rio de Janeiro. O programa traz o SCO com itens de serviço e insumos, onerado e desonerado. Nos arquivos enviados ao programa não veio a composição analítica (serviço → insumos com coeficientes), então alguns itens SCO entram com preço fechado, sem o botão de abrir a composição. [PROGRAMA]
Palavras: sco, sco-rio, prefeitura do rio, pcrj, fgv, composicao fechada

## SICRO — obras de transportes
O SICRO é o sistema de custos do DNIT para obras rodoviárias e de infraestrutura de transportes; com recursos da União, é ele (e não o SINAPI) a referência dessas obras (Lei 14.133/2021, art. 23, § 2º, I). O programa não tem o SICRO. [FONTE: Lei 14.133/2021, art. 23, § 2º] [PROGRAMA]
Palavras: sicro, dnit, rodovia, transportes, estrada

## Município sem recurso da União pode usar EMOP ou SCO?
Sim. Nas contratações de Municípios, Estados e Distrito Federal que não envolvam recursos da União, o valor estimado pode ser definido por outros sistemas de custos adotados pelo ente (Lei 14.133/2021, art. 23, § 3º). Por isso prefeituras do RJ usam a EMOP. Se houver recurso federal (convênio, transferência, emenda), siga o SINAPI e o que o instrumento de repasse exigir. [FONTE: Lei 14.133/2021, art. 23, § 3º]
Palavras: municipio, prefeitura, recurso proprio, recurso federal, emop ou sinapi, qual banco usar, art 23

## Onerado × desonerado
“Desonerado” é o preço calculado para empresas que pagam a contribuição previdenciária sobre a receita bruta (CPRB) em vez dos 20 % sobre a folha: a mão de obra fica mais barata na tabela e a CPRB entra nos tributos do BDI. “Onerado” é o preço com os encargos sobre a folha completos. Não misture os dois no mesmo orçamento: escolha um, use o BDI coerente (CPRB só no desonerado) e informe a escolha. O botão “Onerado × desonerado” (abas 2 e 4) monta o mesmo orçamento na outra versão, item a item, e mostra qual sai mais barato. [CONFERIR as regras da CPRB vigentes no mês] [PROGRAMA]
Palavras: onerado, desonerado, desoneracao, cprb, folha, encargos, inss, misturar, comparar, mais barato

## Encargos sociais
Encargos sociais são os custos sobre a mão de obra além do salário (INSS, FGTS, férias, 13º, descanso remunerado, feriados, aviso prévio etc.), agrupados no SINAPI em grupos A (básicos), B (recebem incidência do A), C (não recebem) e D (reincidências). Horista e mensalista têm percentuais diferentes. A tabela desonerada tira os 20 % de INSS patronal do grupo A. O detalhamento dos encargos tem de constar do orçamento (Súmula TCU 258). [FONTE: TCU 2014, pp. 29–31; Súmula TCU 258] [CONFERIR os percentuais do mês no relatório de encargos do SINAPI-RJ]
Palavras: encargos sociais, horista, mensalista, grupo a, grupo b, grupo c, grupo d, fgts, inss, ferias, decimo terceiro

## Data-base e mês de referência
Todo orçamento tem de dizer o banco, o mês de referência (data-base), se é onerado ou desonerado e o BDI. A data-base é a do orçamento estimado e é ela que vale para o reajuste do contrato (Lei 14.133/2021, art. 25, § 7º). No programa: “Data-base” na linha da obra e “Data-base de todos os itens” na aba 1 (formato MM/AAAA). [FONTE: Lei 14.133/2021, art. 25, § 7º] [PROGRAMA]
Palavras: data base, data-base, mes de referencia, mes do banco, referencia, atualizar mes

## Atualizar os bancos para o mês novo
Aba 2 · Bancos de preços → “Atualizar os bancos”: SINAPI (arquivo oficial mensal XLSX), SCO (mensal) e EMOP (arquivo da sua assinatura, XLSX ou DBF). Depois use “Atualizar Base Todos” para trocar os preços dos itens já lançados pelo mês novo. Confira a data-base dos itens depois de atualizar. [PROGRAMA]
Palavras: atualizar banco, mes novo, importar sinapi, importar emop, importar sco, atualizar precos, atualizar base todos

## Item que não existe no banco (composição própria e cotação)
Se o serviço não existe no banco: (1) monte uma composição própria (aba 3 · Planilha → “Criar composição”) com insumos dos bancos ou de mercado; ou (2) faça pesquisa de mercado com no mínimo três cotações de fornecedores diferentes e guarde as propostas no processo. Nunca deixe o item sem preço ou estime em silêncio: o item sem preço fica marcado. A unidade não pode ser “verba” ou genérica (Súmula TCU 258). [FONTE: TCU 2014, p. 85; Súmula TCU 258] [PROGRAMA]
Palavras: item sem preco, nao tem no banco, composicao propria, cotacao, tres cotacoes, mercado, verba, unidade generica
