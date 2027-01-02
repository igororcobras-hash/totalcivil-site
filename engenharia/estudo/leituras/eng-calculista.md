# Leituras — eng-calculista

**Material:** Paulo Sérgio Bastos, *Blocos de Fundação* (apostila de Estruturas de Concreto III, UNESP Bauru, out/2023, NBR 6118:2023). Gratuito, página do autor: https://wwwp.feb.unesp.br/pbastos/concreto3/Blocos.pdf
**Por que serve:** base direta da aba de blocos e estacas do programa de Concreto.

## 01/01/2027 — seções 1 a 6 (até o bloco sobre duas estacas)
- Bloco rígido: flexão nas duas direções, funciona como bielas e tirantes, tirante concentrado sobre as estacas, cisalhamento resolvido pela biela comprimida. Bloco flexível pede verificações como punção. O método de Blévot vale para bloco rígido.
- Em planta: dimensão mínima = diâmetro da estaca + 2 × 15 cm (obra grande) ou + 2 × 5 cm (obra pequena).
- Duas estacas (e = distância entre eixos, ap = lado do pilar, d = altura útil, N = carga):
  - tg α = d / (e/2 − ap/4); ângulo da biela entre 40° e 55°.
  - d = tg α · (e − ap/2) / 2 → 0,419 (40°), 0,5 (45°) e 0,714 (55°) vezes (e − ap/2).
  - Tirante Rs = N (2e − ap) / (8d); biela Rc = N / (2 sen α).
  - As = 1,15 Nd (2e − ap) / (8 d fyd) (Nd em kN, comprimentos em cm, fyd em kN/cm², As em cm²; os 15 % são o acréscimo de Blévot).
  - Tensão na biela: no pilar Nd / (Ap sen² α); na estaca Nd / (2 Ae sen² α); limite 1,4 · KR · fcd, KR de 0,90 a 0,95.
  - d' ≥ maior entre 5 cm e a_est/5, com a_est = diâmetro · √π / 2; h = d + d'.
  - d também precisa cobrir a ancoragem das barras do pilar.
  - Armadura superior = 0,2 As; há ainda armadura de pele e estribos.

**Conferência em código:** os três coeficientes de d e as forças Rs e Rc bateram por dois caminhos (fórmula e equilíbrio do nó).
**No programa:** `concreto/` (geoBloco) já usa limite 1,4 para duas estacas. O programa trabalha com biela entre 45° e 55°.
**[CONFERIR]** no PDF original (as fórmulas saíram embaralhadas na extração): armadura de pele (0,075 B cm²/m por face, B em cm), espaçamentos do tirante (entre 8 e 20 cm e ≤ d/3) e dos estribos (15 cm sobre estacas, 20 cm fora), redução da ancoragem.
**Para publicar / verificar:** ver se o orçamento do programa inclui a armadura superior e de pele dos blocos.
