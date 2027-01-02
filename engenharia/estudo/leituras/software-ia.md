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

## 02/01/2027 — capítulo 8 inteiro, avaliação de busca (pp. 151-175)
https://nlp.stanford.edu/IR-book/pdf/08eval.pdf (lido por relato do leitor de páginas)
**Prova de que é referência:** livro-texto recomendado na disciplina CSCI1580 da Brown (https://cs.brown.edu/courses/csci1580/syllabus.html) e leitura da INLS509 da UNC (https://ils.unc.edu/courses/2015_spring/inls509_001/inls509_spring2015_syllabus.pdf).
- Avaliar busca pede três coisas: textos, perguntas e o julgamento do que é relevante. Cerca de 50 perguntas é um mínimo usual.
- Ajustar parâmetros num grupo de perguntas e medir em outro.
- Relevância é julgada pela necessidade da pessoa, não pelas palavras digitadas.
- Precisão P = tp/(tp+fp); revocação R = tp/(tp+fn); F1 = 2PR/(P+R). Acerto total (accuracy) engana quando quase tudo é irrelevante.
- MAP: média, entre as perguntas, da precisão em cada posição onde aparece um relevante; relevante não recuperado conta zero. Precisão nos k primeiros é simples, mas instável.
- NDCG@k (relevância em graus): soma de (2^R − 1)/log2(1+posição), dividida pelo valor da ordem perfeita.
- Concordância entre avaliadores: kappa = (P(A) − P(E))/(1 − P(E)). Acima de 0,8 boa; 0,67 a 0,8 razoável.
- Teste A/B: mudar uma coisa só, numa pequena parte dos usuários.
- Resumo de resultado: mostrar o pedaço do texto em volta das palavras da pergunta.

**Conferência em código (dois caminhos):** kappa da tabela do livro = 0,776; F1, precisão média e NDCG de exemplos próprios iguais pelas duas contas.
**Não lido:** capítulos 2 e 9 (pedido de acesso sem resposta, não insisti) e os demais, fora o trecho de BM25.
**Próximo:** capítulo 6, pontuação e pesos de palavras.

**Para publicar (só com "pode publicar"):**
1. Por agente, umas 50 perguntas reais com o trecho certo marcado, separadas em grupo de ajuste e grupo de prova.
2. Robô que mede, a cada publicação, se o trecho certo vem entre os 5 enviados à IA (e a precisão média), antes de mexer na busca.
