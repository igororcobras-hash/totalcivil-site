# Leituras — eng-sanitarista

**Material desta sessão:** SAMAE de Caxias do Sul, norma interna NI-100-01 (jul/2023), projeto e execução de redes de esgoto. Gratuito, órgão oficial: https://www.samaecaxias.com.br/Upload/Paginas/Pagina/a5fa32e4-e255-48d6-918b-2b8429eea954.pdf
**Atenção:** é norma de uma concessionária (11 páginas), não um livro. O livro ainda falta: o PDF da FUNASA em site oficial não abriu.

## 01/01/2027 — documento inteiro
Critérios dessa concessionária (não são regra geral):
- Consumo 200 L/hab/dia; retorno 0,80; K1 = 1,2; K2 = 1,5.
- Vazão mínima de trecho 1,5 L/s; diâmetro mínimo 150 mm; n = 0,013.
- Tensão trativa mínima 1,0 Pa (vazão inicial); velocidade entre 0,50 e 5,0 m/s.
- Lâmina máxima 75 % na vazão final; 50 % se a velocidade passar da crítica.
- Remanso: nível na saída não pode ficar acima do nível da entrada mais baixa.
- Ligação predial DN 100, recobrimento mínimo 0,60 m.
- Recobrimento da rede: remete à NBR 17015.
- Afastamento mínimo de 1 m da rede de água, com a água 20 cm acima; em passeio, eixo a 0,80 m do lote.

Não traz fórmulas, declividade mínima nem distância entre PVs.
**No programa:** `esgoto/` já usa 1,5 L/s, 1,0 Pa, 75 %/50 % e 5 m/s.
**[CONFERIR]:** NBR 17015 (recobrimento) frente ao recobrimento padrão do programa; NBR 9649 na edição vigente.
