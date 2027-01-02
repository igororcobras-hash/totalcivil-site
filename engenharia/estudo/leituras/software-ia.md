# Leituras — software-ia

**Material:** Manning, Raghavan e Schütze, *Introduction to Information Retrieval* (Cambridge, 2008), online e gratuito pelos autores: https://nlp.stanford.edu/IR-book/
**Por que serve:** é a teoria da busca que o assistente do site usa.

## 01/01/2027 — BM25 (https://nlp.stanford.edu/IR-book/html/htmledition/okapi-bm25-a-non-binary-model-1.html)
- Nota do texto = soma, por palavra da pergunta, de idf · (k1+1)·tf / (k1·((1−b) + b·Ld/Lmédio) + tf).
- idf = log(N/df). Variante log((N−df+0,5)/(df+0,5)) fica negativa se a palavra está em mais da metade dos textos.
- k1 entre 1,2 e 2; b = 0,75. Ajustar com um conjunto de perguntas separado, só para isso.
- Perguntas longas podem ganhar um fator para a repetição da palavra na pergunta (k3).

**Conferência em código:** duas formas da expressão deram a mesma nota (k1 = 1,2; b = 0,75).
**No programa:** `assistente.js` (função `buscar`) usa k1 = 1,2, b = 0,75 e idf = ln(1 + (N−df+0,5)/(df+0,5)), que nunca fica negativo. Está correto.
**Para publicar:** montar perguntas de teste com a resposta esperada antes de mexer nos parâmetros.
