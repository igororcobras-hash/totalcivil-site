# SICRO, preço de aditivo, medição e recebimento de obra

## SICRO: como a composição fecha o preço
O SICRO usa composição mista: primeiro o custo de UMA HORA da equipe, depois divide pela produção.
1. Equipamento (R$/h) = quantidade × (utilização operativa × custo produtivo + utilização improdutiva × custo improdutivo).
2. Custo horário de execução (R$/h) = equipamentos + mão de obra.
3. Custo unitário de execução (R$/un) = custo horário ÷ produção da equipe (un/h).
4. Somar o custo do FIC (chuva) e do FIT (tráfego), os materiais, as atividades auxiliares, o tempo fixo e o transporte.
Exemplo (SICRO BA, abr/2023, 4011209, regularização do subleito): 1.232,8129 + 20,6810 = R$ 1.253,4939/h; ÷ 1.121,33 m²/h = R$ 1,1179/m²; FIC 0,01425 × 1,1179 = R$ 0,0159; total R$ 1,1338, publicado como R$ 1,13/m².
Erro comum: usar o SICRO como se fosse SINAPI (coeficiente × preço) e esquecer a produção da equipe, o FIC ou o transporte. O programa não tem o SICRO: use a composição própria ou lance o preço com a fonte e o mês. [FONTE: relatório de composições do SICRO; ENAP, Orçamentação de Obras Rodoviárias, módulo 2, 2021; contas refeitas] [PROGRAMA]
Palavras: sicro, composicao sicro, producao da equipe, custo horario, custo unitario de execucao, dnit, rodovia, operativo, improdutivo

## SICRO: FIC, o fator de chuva
FIC = fa × fp × fe × nd (sem unidade). fa = natureza da atividade; fp = permeabilidade do solo; fe = escoamento superficial; nd = intensidade de chuva da região. Sem estudo local, o DNIT adota fp = 0,75 e fe = 0,95, e a fórmula vira FIC = 0,7125 × fa × nd.
Incide sobre o custo unitário de execução (mão de obra e equipamentos) da composição principal, das auxiliares e dos transportes. Não incide na usinagem.
Exemplo do DNIT (fa 1,5; nd 0,0258, referência RJ): FIC = 0,7125 × 1,5 × 0,0258 = 0,02757, ou 2,757 %.
Erro comum: aplicar o FIC sobre o preço total, com materiais. O manual teve 2ª edição em 2025: confira nela o fa do serviço e o nd do local. [FONTE: DNIT, Anexo 05/2017 do Manual de Custos, item 10; forma geral no Seminário SICRO 2018] [CONFERIR na 2ª edição]
Palavras: fic, fator de chuva, influencia de chuvas, sicro, fa, nd, permeabilidade, intensidade de chuva

## SICRO: FIT, o fator de tráfego
Vale para serviço feito com a pista em uso: restauração, terceira faixa, melhoramentos, duplicação contígua e conservação na pista.
VMD (veículos por dia) até 2.000: FIT = 0. De 2.000 a 11.000: FIT (%) = (VMD − 2.000) ÷ 600. Acima de 11.000: 15 %. Em área urbana, somar 5 % ponderados pela extensão urbana do trecho (máximo combinado de 20 %).
Incide sobre mão de obra e equipamentos, não sobre os materiais.
Exemplos: VMD 6.000 → 6,67 %. VMD acima de 11.000 com 20 % do trecho urbano → 15 + 0,20 × 5 = 16 %; sobre R$ 10,2446 de execução = R$ 1,6391.
Erro comum: somar os 5 % cheios quando só parte do trecho é urbana. [FONTE: DNIT, Anexo 01/2017 do Manual de Custos, pp. 123–126] [CONFERIR na 2ª edição, 2025]
Palavras: fit, trafego, vmd, interferencia, sicro, restauracao, pista em uso, area urbana, conservacao

## Aditivo: preço do item novo (art. 127)
Item que não tem preço unitário no contrato: preço novo = preço de referência ou de mercado NA DATA DO ADITAMENTO × (valor da proposta ÷ valor do orçamento-base). Respeitar os limites do art. 125.
Exemplo: orçamento-base R$ 1.000.000,00 e proposta R$ 880.000,00 → fator 0,88 (desconto de 12 %). Item novo com referência de R$ 150,00 → 150,00 × 0,88 = R$ 132,00.
No programa: monte o item com o banco do mês do aditamento e aplique o desconto do contrato (aba 7, Desconto linear).
Erro comum: usar o preço da data-base original e depois reajustar, ou lançar o item novo sem o desconto. Compare sempre valores com a mesma situação de BDI. [FONTE: Lei 14.133, arts. 125 e 127] [PROGRAMA]
Palavras: item novo, preco novo, aditivo, art 127, servico novo, desconto do contrato, fator, aditamento

## Aditivo: conferir se o desconto encolheu (art. 128, jogo de planilha)
Desconto global = 1 − (valor do contrato ÷ valor de referência da mesma planilha). Depois do aditivo, esse desconto não pode ficar menor a favor do contratado. Valor máximo do contrato = novo valor de referência × (1 − desconto original).
Exemplo: item A, 100 un, referência R$ 1.000, contrato R$ 1.100; item B, 100 un, referência R$ 1.000, contrato R$ 660. Referência 200.000; contrato 176.000; desconto 12 %. O aditivo soma 40 un do item A: referência 240.000; contrato 220.000; desconto cai para 8,33 %. Máximo = 240.000 × 0,88 = R$ 211.200. Excesso de R$ 8.800.
Repare: o acréscimo é de 44.000 ÷ 176.000 = 25 %, dentro do art. 125, e mesmo assim fere o art. 128.
No programa: no Especialista, botão “Desconto no aditivo”, ou 🧮 Calculadora › Desconto depois do aditivo. [PROGRAMA]
Faça a conta com referência e contrato na mesma data-base, sem misturar reajuste. Com recurso da União vale o Decreto 7.983, art. 14: a exceção do parágrafo único foi revogada em 2023. [FONTE: Lei 14.133, art. 128; Decreto 7.983/2013, art. 14]
Palavras: jogo de planilha, desconto no aditivo, art 128, manter desconto, aditivo de quantidade, equilibrio, sobrepreco no aditivo, decreto 7.983

## Medição de obra: regra e conta
Em obra, a medição é mensal sempre que o regime de execução permitir (art. 92, § 5º). No preço unitário mede-se a quantidade executada. Nos regimes de preço global, integral, tarefa, integrada e semi-integrada paga-se por ETAPA concluída do cronograma, e a lei proíbe remunerar por preço unitário (art. 46, § 9º).
Conta: período = acumulado atual − acumulado anterior; valor = quantidade do período × preço, na regra de centavos do contrato; saldo = contratado − acumulado atual.
Exemplo: contrato 500,00 m² a R$ 84,37; anterior 180,00; atual 312,50 → período 132,50 m² → 11.179,025 → R$ 11.179,02 truncado; saldo 187,50 m².
Erro comum: medir quantidade de projeto em vez da executada, ou medir item a item em contrato de preço global. [FONTE: Lei 14.133, arts. 46, § 9º, e 92, § 5º]
Palavras: medicao, medir, boletim, mensal, acumulado, saldo, preco global, etapa, art 92, art 46, pagamento

## Fiscalização: o que o fiscal registra
O fiscal anota em registro próprio todas as ocorrências e manda regularizar faltas e defeitos (art. 117, § 1º). O que passar da competência dele vai aos superiores em tempo hábil (§ 2º). Defeito de execução ou de material é refeito por conta do contratado (art. 119). Ensaio exigido por norma técnica oficial é pago pelo contratado, salvo regra diferente no edital ou em ato normativo (art. 140, § 4º).
Na prática: data, local, serviço, foto, medida, ordem dada, prazo e resposta. Não ateste só com a medição da empresa: confira em campo. [FONTE: Lei 14.133, arts. 117, 119 e 140]
Palavras: fiscal, fiscalizacao, diario de obra, registro, ocorrencia, art 117, defeito, refazer, ensaio, quem paga

## Recebimento provisório, definitivo e os 5 anos (art. 140)
Provisório: feito por quem acompanha e fiscaliza, com termo detalhado do cumprimento das exigências técnicas. Definitivo: feito por servidor ou comissão designada, com termo detalhado do cumprimento das exigências contratuais. A lei não dá prazo em dias: ele tem de estar no regulamento ou no contrato (§ 3º).
Receber não encerra a responsabilidade: por no mínimo 5 anos o contratado responde de forma objetiva pela solidez, segurança e funcionalidade da obra e repara o defeito (§ 6º). O edital pode pedir prazo maior.
Pontos do termo: pendências com prazo, ensaios, "como construído", ART ou RRT e garantias.
Erro comum: contrato sem prazo de recebimento, ou assinar o definitivo com pendência aberta. [FONTE: Lei 14.133, art. 140; lista de pontos é prática usual]
Palavras: recebimento, provisorio, definitivo, termo de recebimento, art 140, cinco anos, garantia da obra, solidez, entrega da obra, prazo

## Prazo de resposta a pedidos do contratado
Repactuação: resposta preferencialmente em 1 mês depois da documentação completa (art. 92, § 6º). Reequilíbrio: o prazo é o que o contrato fixar (art. 92, XI). Sem prazo próprio, a Administração decide em 1 mês, prorrogável por igual período com motivo (art. 123, parágrafo único). Reajuste previsto no contrato sai por apostila, sem termo aditivo (art. 136, I). O pagamento segue a ordem cronológica por fonte de recursos, com lista própria para obras (art. 141). [FONTE: Lei 14.133, texto atualizado da Câmara dos Deputados, consulta em 31/12/2026]
Palavras: prazo de resposta, reequilibrio, repactuacao, apostila, reajuste, art 123, art 136, ordem cronologica, art 141, pagamento atrasado
