# Leituras — eng-drenagem

**Material:** FHWA, *Urban Drainage Design (HEC-22)*, 4ª ed., fev/2024, FHWA-HIF-24-006 (Kilgore, Atayee e Herrmann). Gratuito, órgão oficial dos EUA: https://rosap.ntl.bts.gov/view/dot/74311
**Por que serve:** referência completa de sarjetas, bocas de lobo e galerias.

## 01/01/2027 — capítulo 5, seções 5.3 a 5.3.2.1 (p. 47 a 59)
- Sarjeta de seção transversal uniforme (fórmula de Izzard): Q = (Ku/n) · Sx^1,67 · SL^0,5 · T^2,67. SI: Ku = 0,376; Q em m³/s; T (largura molhada) em m; Sx e SL em m/m.
- Invertida: T = [Q·n / (Ku · Sx^1,67 · SL^0,5)]^0,375.
- A fórmula despreza o atrito na face do meio-fio.
- Lâmina junto ao meio-fio ≈ T · Sx (dedução geométrica).
- Manning (tabela do manual): sarjeta de concreto desempenado 0,012; asfalto liso 0,013; asfalto áspero 0,016; asfalto liso com sarjeta de concreto 0,013; áspero com sarjeta de concreto 0,015; pavimento de concreto 0,014 (desempenado) a 0,016 (vassourado). Somar cerca de 0,002 em declividade baixa com sedimento.

**Conferência em código:** exemplo 5.1 (unidades americanas) reproduzido: T ≈ 9,0 pés para Q = 1,8 pé³/s. Fórmula × integração faixa a faixa de Manning (n 0,016; Sx 2 %; SL 1 %; T 2,5 m): 0,03947 × 0,03976 m³/s, diferença de 0,7 % por causa do arredondamento de Ku e dos expoentes (a integração exata dá 3/8 = 0,375).
**No programa:** `drenagem/` usa 0,375 e expoentes exatos: de acordo. Nada a mudar.
**[CONFERIR]:** comparar os valores de n do programa com a tabela acima.
