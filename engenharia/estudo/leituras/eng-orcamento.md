# Leituras — eng-orcamento

**Material:** *Introdução à Orçamentação de Obras Rodoviárias*, Módulo 3 (custo unitário de insumos), conteudista Betânia Alves Paulino, Brasília, fev/2022. Gratuito, repositório oficial da ENAP: https://repositorio.enap.gov.br/handle/1/7644 (o texto não declara licença).
**Por que serve:** explica como nascem os custos de material, equipamento e mão de obra (base SICRO).

## 01/01/2027 — módulo 3 (texto; fórmulas em imagem e tabelas não saíram)
- Material: pesquisa de preço local; frete CIF (fornecedor paga) ou FOB (construtora paga); converter a unidade do mercado para a do sistema; priorizar pela curva ABC.
- Reajuste: parte a reajustar V, índices Io (data-base) e Ii (mês do reajuste): R = V · Ii/Io − V.  [CONFERIR: forma deduzida das variáveis]
- Equipamento: depreciação, custo de oportunidade (Selic), seguros e impostos, manutenção e operação. Hora produtiva soma tudo; improdutiva sem manutenção e combustível, com o operador.
- Depreciação linear: Dh = (Va − Vr) / (n · HTA) — Va valor novo (R$), Vr residual (R$), n anos, HTA horas por ano.
- Mão de obra: Custo = Salário · (1 + encargos totais + condições especiais), mais encargos complementares (alimentação, transporte, ferramentas, EPI, exames) e adicionais de acordo coletivo.
- Noturno (22h às 5h): hora de 52 min 30 s (fator 1,1428) e +20 %, total +37,14 % sobre o salário-hora.

**Conferência em código:** noturno (1,2 × 60/52,5 − 1 = 37,14 %) e depreciação (R$ 500.000, residual 100.000, 5 anos, 2.000 h = R$ 40/h) bateram por dois caminhos.
**Atenção:** a parte de desoneração do módulo é de 2022; hoje vale a transição da Lei 14.973/2024.
**Não lido:** o manual de obras públicas do TCU. O portal bloqueou o acesso e a leitura de uma cópia foi barrada pela permissão automática.

---

## Troca de material (02/01/2027)
**Novo material:** U.S. GAO, *Cost Estimating and Assessment Guide*, GAO-20-195G (março/2020, 476 páginas).
Link oficial: https://www.gao.gov/products/gao-20-195g — PDF lido: https://gao.gov/pdf/product/705312
**Licença:** obra do governo dos EUA, sem direitos autorais nos EUA (p. ii); imagens de terceiros ficam de fora.
**Prova de que é referência:** as pp. 4-5 registram que a National Science Foundation, a Federal Railroad Administration e a Missile Defense Agency alinharam suas normas de estimativa a ele; apoia-se em normas da ICEAA e da AACEI.
**Por que trocou:** o módulo da ENAP é material de curso, sem prova de boas críticas. O manual do SINAPI (Caixa recusou acesso automático) e o volume 1 do SICRO (arquivo .rar; o pedido de acesso ficou sem resposta) não abriram e não foram contornados.
**Limite:** exemplos, leis e índices são dos EUA. Levamos só o método.

## 02/01/2027 — pp. i-x e 1-112 (capítulos 1 a 9 e começo do 10)
Lido por meio do leitor de páginas, que devolve um relato do texto; os números abaixo vêm desse relato. [CONFERIR na página antes de citar em documento]
- **Boa estimativa (cap. 3):** completa, bem documentada, exata e crível. São 12 passos e 18 boas práticas.
- **Escopo (cap. 4):** incluir todos os custos do ciclo de vida; o que ficar de fora tem de ser escrito e justificado.
- **Plano e base técnica (caps. 5 e 6):** plano escrito com responsáveis e prazos; a descrição técnica não leva custos; cada suposição sobre o que não se sabe fica registrada com o nível de risco.
- **EAP (cap. 7):** organizada por entregas, pelo menos 3 níveis, os filhos somam o pai; a mesma EAP para orçamento, cronograma e acompanhamento.
- **Premissas (cap. 8):** reunir num só lugar, com fonte e mensuráveis; quando uma premissa é frágil, testar quanto o total muda.
- **Dados (cap. 9):** preferir fonte primária; registrar fonte, conteúdo, data, unidade e confiabilidade; atípico só sai com justificativa (referência: 3 desvios padrão); separar custo único do repetitivo.
  - Coeficiente de variação: CV = s / média (adimensional), s = desvio padrão amostral.
  - Índice de reajuste com a cesta parecida com a obra; documentar a escolha. Valores "do ano-base" não têm inflação; "do ano do orçamento" têm.
- **Estimativa (cap. 10, até p. 112):** analogia, detalhada (de baixo para cima) e paramétrica.
  - Analogia linear: C2 = C1 · X2/X1 (C em moeda; X na mesma grandeza). Só com motivo para ser proporcional.
  - Paramétrica: C = a + b·x. Vale só dentro da faixa de x dos dados. O exemplo do livro (a = 82.800, b = 26.500 por estação, 7 a 47 estações) dá custo com zero estações, o que não faz sentido.

**Conferência em código (dois caminhos):** analogia 5,2 × 16.000/12.000 = 6,93; paramétrica com 40 estações = 1.142.800; CV de uma amostra própria igual pelas duas contas.

**Não lido:** da p. 113 em diante (estatísticas F e t, sensibilidade, risco, documentação, atualização, auditoria e apêndices).
**Próximo:** p. 113 (posição 279.312 do texto do PDF).

**Onde se aplica no programa:** memorial e ferramenta de conferência do Orçamento.

**Para publicar (só com "pode publicar"):**
1. Quadro de **premissas** no orçamento: banco, data-base, desoneração, BDI, distâncias, o que ficou de fora e por quê.
2. Na conferência, **teste de sensibilidade** dos itens A da curva ABC ("se este preço ou quantidade mudar 10 %, o total muda quanto").
3. Estimativa por m² ou paramétrica: avisar quando a obra estiver fora da faixa das obras usadas como base.
