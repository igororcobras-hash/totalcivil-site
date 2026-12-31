/* AGENTES-01 (22/12/2026): calculadora de engenharia dos agentes do Total Civil.
   As contas são feitas aqui, sem IA. window.TC_CALC = lista de cálculos; TCCalc.rodar(id, valores).
   Cada cálculo recusa valores fora da hipótese (mensagem em português). Teste: node scripts/assistente/t-calculos.js */
(function (raiz) {
  'use strict';
  var PI = Math.PI, G = 9.81, rad = function (g) { return g * PI / 180; }, S = Math.sqrt, P = Math.pow;
  function para(cond, msg) { if (!cond) throw new Error(msg); }
  function bis(f, a, b) { var fa = f(a); para(fa * f(b) <= 0, 'Não há solução com esses valores.'); for (var i = 0; i < 200; i++) { var m = (a + b) / 2; if (fa * f(m) <= 0) b = m; else { a = m; fa = f(m); } } return (a + b) / 2; }
  function circ(D, n, I, yD) { var t = 2 * Math.acos(1 - 2 * yD), A = D * D / 8 * (t - Math.sin(t)), R = A / (D * t / 2), V = P(R, 2 / 3) * S(I) / n; return { Q: A * V, V: V, R: R }; }
  var C = [
    { id: 'viga_biapoiada', n: 'Viga biapoiada com carga uniforme', g: ['concreto', 'residencial', 'visitas'], fx: 'V = qL/2; M = qL²/8; flecha = 5qL⁴/(384EI)',
      c: [['q', 'Carga q (kN/m)', 20], ['L', 'Vão L (m)', 6], ['Eg', 'Módulo E (GPa)', 25], ['b', 'Largura b (cm)', 20], ['h', 'Altura h (cm)', 50]],
      f: function (v) { var I = v.b / 100 * P(v.h / 100, 3) / 12; return [['Cortante máximo', v.q * v.L / 2, 'kN'], ['Momento máximo', v.q * v.L * v.L / 8, 'kN·m'], ['Flecha elástica', 5 * v.q * P(v.L, 4) / (384 * v.Eg * 1e6 * I) * 1000, 'mm']]; }, o: 'Flecha sem fissuração nem deformação lenta.' },
    { id: 'viga_2vaos', n: 'Viga contínua de 2 vãos iguais', g: ['concreto', 'residencial'], fx: 'M apoio = −qL²/8; M vão = 9qL²/128; R central = 1,25qL',
      c: [['q', 'Carga q (kN/m)', 10], ['L', 'Vão L (m)', 5]],
      f: function (v) { return [['Momento no apoio', -v.q * v.L * v.L / 8, 'kN·m'], ['Momento no vão', 9 * v.q * v.L * v.L / 128, 'kN·m'], ['Reação central', 1.25 * v.q * v.L, 'kN'], ['Reação externa', 0.375 * v.q * v.L, 'kN']]; } },
    { id: 'flexao_ca', n: 'Armadura de viga ou laje à flexão', g: ['concreto', 'residencial'], fx: 'x = 1,25d[1 − √(1 − Md/(0,425·fcd·b·d²))]; As = Md/[fyd(d − 0,4x)]',
      c: [['b', 'Largura b (cm)', 20], ['d', 'Altura útil d (cm)', 45], ['fck', 'fck (MPa)', 25], ['Mk', 'Momento Mk (kN·m)', 71.43]],
      f: function (v) { para(v.fck <= 50, 'Vale até fck 50 MPa.'); var b = v.b / 100, d = v.d / 100, Md = 1.4 * v.Mk, fcd = v.fck * 1000 / 1.4, fyd = 500000 / 1.15, r = 1 - Md / (0.425 * fcd * b * d * d); para(r >= 0, 'Seção insuficiente: aumente a altura.'); var x = 1.25 * d * (1 - S(r)); para(x / d <= 0.45, 'x/d = ' + (x / d).toFixed(3).replace('.', ',') + ' passa de 0,45: aumente a seção ou use armadura dupla.'); return [['x/d', x / d, ''], ['Armadura As', Md / (fyd * (d - 0.4 * x)) * 1e4, 'cm²']]; }, o: 'CA-50, γf 1,4. Conferir armadura mínima e espaçamento na NBR 6118.' },
    { id: 'cortante_ca', n: 'Estribos (modelo I)', g: ['concreto', 'residencial'], fx: 'VRd2 = 0,27·αv·fcd·bw·d; Asw/s = (Vsd − Vc)/(0,9·d·fywd)',
      c: [['bw', 'Largura bw (cm)', 20], ['d', 'Altura útil d (cm)', 45], ['fck', 'fck (MPa)', 25], ['Vk', 'Cortante Vk (kN)', 100]],
      f: function (v) { para(v.fck <= 50, 'Vale até fck 50 MPa.'); var bw = v.bw / 100, d = v.d / 100, V = 1.4 * v.Vk, V2 = 0.27 * (1 - v.fck / 250) * v.fck / 1.4 * 1000 * bw * d, fm = 0.3 * P(v.fck, 2 / 3), Vc = 0.6 * 0.7 * fm / 1.4 * 1000 * bw * d; para(V <= V2, 'A biela não resiste: aumente a seção.'); var a = Math.max(0, V - Vc) / (0.9 * d * 435e3) * 1e4, m = 0.2 * fm / 500 * bw * 1e4; return [['VRd2', V2, 'kN'], ['Vc', Vc, 'kN'], ['Asw/s adotado', Math.max(a, m), 'cm²/m'], ['Mínimo', m, 'cm²/m']]; }, o: 'Área total de todas as pernas do estribo.' },
    { id: 'euler', n: 'Carga crítica de flambagem (Euler)', g: ['concreto', 'residencial'], fx: 'Pcr = π²EI/(kL)²',
      c: [['Eg', 'Módulo E (GPa)', 200], ['I', 'Menor inércia I (cm⁴)', 1000], ['L', 'Comprimento L (m)', 4], ['k', 'Coeficiente k', 1]],
      f: function (v) { return [['Carga crítica', PI * PI * v.Eg * 1e6 * v.I * 1e-8 / P(v.k * v.L, 2), 'kN']]; }, o: 'Só para barra esbelta em regime elástico.' },
    { id: 'aco_compressao', n: 'Pilar de aço comprimido', g: ['concreto'], fx: 'χ = 0,658^(λ₀²) ou 0,877/λ₀²; Nc,Rd = χ·Ag·fy/1,10',
      c: [['Ag', 'Área Ag (cm²)', 40], ['I', 'Menor inércia (cm⁴)', 1000], ['L', 'Comprimento (m)', 4], ['fy', 'fy (MPa)', 250]],
      f: function (v) { var Ne = PI * PI * 200000 * v.I * 1e4 / P(v.L * 1000, 2), l = S(v.Ag * 100 * v.fy / Ne), X = l <= 1.5 ? P(0.658, l * l) : 0.877 / (l * l); return [['λ₀', l, ''], ['χ', X, ''], ['Nc,Rd', X * v.Ag * 100 * v.fy / 1.1 / 1000, 'kN']]; }, o: 'Biapoiado, sem flambagem local (Q = 1). Conferir na NBR 8800.' },
    { id: 'indices_solo', n: 'Índices físicos do solo', g: ['pavimento', 'intertravado', 'concreto'], fx: 'γd = γ/(1+w); e = Gs·γw/γd − 1; S = Gs·w/e',
      c: [['gama', 'Peso específico γ (kN/m³)', 18], ['w', 'Umidade w (%)', 15], ['Gs', 'Densidade dos grãos Gs', 2.65]],
      f: function (v) { var gd = v.gama / (1 + v.w / 100), e = v.Gs * G / gd - 1; para(e > 0, 'Valores incompatíveis: índice de vazios negativo.'); var s = v.Gs * v.w / e; para(s <= 100.5, 'Valores incompatíveis: saturação acima de 100 %.'); return [['γd', gd, 'kN/m³'], ['Índice de vazios e', e, ''], ['Porosidade', e / (1 + e) * 100, '%'], ['Saturação', s, '%']]; } },
    { id: 'rankine', n: 'Empuxo ativo em muro (Rankine)', g: ['concreto', 'drenagem', 'drenagem2'], fx: 'Ka = tan²(45 − φ/2); E = Ka·γH²/2 + Ka·q·H',
      c: [['H', 'Altura H (m)', 4], ['gama', 'γ do solo (kN/m³)', 18], ['fi', 'Atrito φ (°)', 30], ['q', 'Sobrecarga q (kPa)', 10]],
      f: function (v) { var K = P(Math.tan(rad(45 - v.fi / 2)), 2), a = K * v.gama * v.H * v.H / 2, b = K * v.q * v.H; return [['Ka', K, ''], ['Empuxo', a + b, 'kN/m'], ['Altura da resultante', (a * v.H / 3 + b * v.H / 2) / (a + b), 'm']]; }, o: 'Solo SECO e drenado, sem coesão. Com água, somar o empuxo da água.' },
    { id: 'adensamento', n: 'Recalque por adensamento', g: ['concreto', 'pavimento'], fx: 'ρ = Cc·H/(1+e₀)·log(σf/σ₀)',
      c: [['Cc', 'Índice Cc', 0.4], ['H', 'Camada H (m)', 3], ['e0', 'Vazios e₀', 1.2], ['s0', 'Tensão inicial (kPa)', 50], ['ds', 'Acréscimo (kPa)', 50]],
      f: function (v) { return [['Recalque', v.Cc * v.H / (1 + v.e0) * Math.log((v.s0 + v.ds) / v.s0) / Math.LN10 * 100, 'cm']]; }, o: 'Argila normalmente adensada.' },
    { id: 'vesic', n: 'Capacidade de carga de sapata quadrada', g: ['concreto'], fx: 'σr = c·Nc·Sc + q·Nq·Sq + 0,5·γ·B·Nγ·Sγ',
      c: [['c', 'Coesão c (kPa)', 0], ['fi', 'Atrito φ (°)', 30], ['gama', 'γ do solo (kN/m³)', 18], ['B', 'Lado B (m)', 1.5], ['D', 'Profundidade D (m)', 1]], z: ['c', 'fi'],
      f: function (v) { var t = Math.tan(rad(v.fi)), Nq = Math.exp(PI * t) * P(Math.tan(rad(45 + v.fi / 2)), 2), Nc = v.fi ? (Nq - 1) / t : 5.14, Ng = 2 * (Nq + 1) * t, s = v.c * Nc * (1 + Nq / Nc) + v.gama * v.D * Nq * (1 + t) + 0.3 * v.gama * v.B * Ng; return [['Nq', Nq, ''], ['Tensão de ruptura', s, 'kPa'], ['Admissível (FS 3)', s / 3, 'kPa']]; }, o: 'Carga centrada, sem água no bulbo. O recalque costuma mandar: verificar.' },
    { id: 'decourt', n: 'Estaca por SPT (Décourt-Quaresma)', g: ['concreto'], fx: 'R = C·Np·Ap + 10(Nl/3 + 1)·U·L',
      c: [['D', 'Diâmetro D (m)', 0.4], ['L', 'Comprimento L (m)', 10], ['Np', 'SPT na ponta', 20], ['Nl', 'SPT médio do fuste', 12], ['K', 'C (kPa): argila 120, areia 400', 400]],
      f: function (v) { var a = v.K * v.Np * PI * v.D * v.D / 4, b = 10 * (v.Nl / 3 + 1) * PI * v.D * v.L; return [['Ponta', a, 'kN'], ['Lateral', b, 'kN'], ['Admissível (FS 2)', (a + b) / 2, 'kN']]; }, o: 'Estaca cravada (α = β = 1). Escavada, hélice e raiz têm fatores próprios. Compare com Aoki-Velloso.' },
    { id: 'racional', n: 'Vazão de chuva (método racional)', g: ['drenagem', 'drenagem2', 'residencial', 'manutencao'], fx: 'Q (L/s) = 2,78·C·i·A',
      c: [['C', 'Coeficiente C', 0.7], ['i', 'Chuva i (mm/h)', 120], ['A', 'Área A (ha)', 5]],
      f: function (v) { para(v.C <= 1, 'C vai até 1.'); var q = v.C * v.i * v.A / 0.36; return [['Vazão', q, 'L/s'], ['Vazão', q / 1000, 'm³/s']]; } },
    { id: 'kirpich', n: 'Tempo de concentração (Kirpich)', g: ['drenagem', 'drenagem2'], fx: 'tc = 57·(L³/H)^0,385',
      c: [['L', 'Talvegue L (km)', 1.2], ['H', 'Desnível H (m)', 18]], f: function (v) { return [['Tempo', 57 * P(P(v.L, 3) / v.H, 0.385), 'min']]; }, o: 'Comparar com o tempo mínimo exigido pelo órgão.' },
    { id: 'lamina_circular', n: 'Lâmina e velocidade em tubo', g: ['drenagem', 'drenagem2', 'esgoto', 'manutencao'], fx: 'Manning, seção circular parcial',
      c: [['Q', 'Vazão Q (L/s)', 300], ['D', 'Diâmetro D (m)', 0.6], ['n', 'Manning n', 0.013], ['I', 'Declividade (%)', 0.5]],
      f: function (v) { var I = v.I / 100, q = v.Q / 1000, m = circ(v.D, v.n, I, 0.93); para(q <= m.Q, 'O tubo não comporta: máximo de ' + (m.Q * 1000).toFixed(0) + ' L/s em conduto livre.'); var y = bis(function (y) { return circ(v.D, v.n, I, y).Q - q; }, 1e-6, 0.93), r = circ(v.D, v.n, I, y); return [['y/D', y, ''], ['Velocidade', r.V, 'm/s'], ['Tensão trativa', 9810 * r.R * I, 'Pa'], ['Vazão a tubo cheio', circ(v.D, v.n, I, 1).Q * 1000, 'L/s']]; } },
    { id: 'canal', n: 'Canal trapezoidal', g: ['drenagem', 'drenagem2'], fx: 'Manning; Froude = V/√(gA/T)',
      c: [['Q', 'Vazão Q (m³/s)', 5], ['b', 'Fundo b (m)', 1.5], ['z', 'Talude z (H:V)', 1.5], ['n', 'Manning n', 0.025], ['I', 'Declividade (%)', 0.2]], z: ['z'],
      f: function (v) { var i = v.I / 100, y = bis(function (y) { return P(y * (v.b + v.z * y), 5 / 3) / P(v.b + 2 * y * S(1 + v.z * v.z), 2 / 3) * S(i) / v.n - v.Q; }, 1e-6, 50), A = y * (v.b + v.z * y); return [['Lâmina', y, 'm'], ['Velocidade', v.Q / A, 'm/s'], ['Froude', v.Q / A / S(G * A / (v.b + 2 * v.z * y)), '']]; }, o: 'Somar borda livre e conferir a velocidade para o revestimento.' },
    { id: 'sarjeta', n: 'Capacidade da sarjeta (Izzard)', g: ['drenagem', 'drenagem2'], fx: 'Q = 0,375·(z/n)·√I·y^(8/3)',
      c: [['cx', 'Caimento transversal (%)', 3], ['n', 'Manning n', 0.016], ['I', 'Declividade da rua (%)', 1], ['y', 'Lâmina na guia y (cm)', 10]],
      f: function (v) { var z = 100 / v.cx, y = v.y / 100; return [['Vazão', 375 * z / v.n * S(v.I / 100) * P(y, 8 / 3), 'L/s'], ['Largura alagada', z * y, 'm']]; }, o: 'Aplicar o fator de redução do órgão.' },
    { id: 'reservacao', n: 'Volume de detenção simplificado', g: ['drenagem', 'drenagem2'], fx: 'V ≈ (Qe − Qs)·tb/2',
      c: [['Qe', 'Pico de entrada (m³/s)', 2], ['Qs', 'Saída permitida (m³/s)', 0.8], ['tb', 'Tempo de base (min)', 60]],
      f: function (v) { para(v.Qe > v.Qs, 'A saída já comporta a entrada.'); return [['Volume', (v.Qe - v.Qs) * v.tb * 60 / 2, 'm³']]; }, o: 'Só estudo preliminar; o projeto usa amortecimento de cheia.' },
    { id: 'risco', n: 'Risco de superar a chuva de projeto', g: ['drenagem', 'drenagem2'], fx: 'R = 1 − (1 − 1/TR)ⁿ',
      c: [['TR', 'Tempo de retorno (anos)', 25], ['n', 'Vida útil (anos)', 25]], f: function (v) { return [['Risco', (1 - P(1 - 1 / v.TR, v.n)) * 100, '%']]; } },
    { id: 'hazen', n: 'Perda de carga (Hazen-Williams)', g: ['esgoto', 'residencial'], fx: 'hf = 10,643·Q^1,852·L/(C^1,852·D^4,87)',
      c: [['Q', 'Vazão Q (L/s)', 20], ['D', 'Diâmetro interno (mm)', 150], ['L', 'Comprimento L (m)', 500], ['C', 'Coeficiente C', 140]],
      f: function (v) { var q = v.Q / 1000, d = v.D / 1000; return [['Velocidade', q / (PI * d * d / 4), 'm/s'], ['Perda', 10.643 * P(q, 1.852) * v.L / (P(v.C, 1.852) * P(d, 4.87)), 'm']]; }, o: 'Água, D a partir de 50 mm. Somar as perdas localizadas.' },
    { id: 'bomba', n: 'Potência da bomba', g: ['esgoto', 'residencial', 'drenagem2'], fx: 'P = γ·Q·AMT/η',
      c: [['Q', 'Vazão Q (L/s)', 20], ['H', 'Altura manométrica (m)', 30], ['r', 'Rendimento (%)', 65]],
      f: function (v) { para(v.r <= 100, 'Rendimento até 100 %.'); var k = G * v.Q / 1000 * v.H / (v.r / 100); return [['Potência', k, 'kW'], ['Potência', k / 0.7355, 'cv']]; }, o: 'Escolher motor comercial acima e conferir NPSH.' },
    { id: 'vazao_esgoto', n: 'Vazão de esgoto por população', g: ['esgoto', 'residencial'], fx: 'Q = K1·K2·C·P·q/86400',
      c: [['P', 'População', 2000], ['q', 'Consumo (L/hab·dia)', 150], ['C', 'Retorno C', 0.8], ['K1', 'K1', 1.2], ['K2', 'K2', 1.5]],
      f: function (v) { var m = v.C * v.P * v.q / 86400; return [['Média', m, 'L/s'], ['Máxima horária', m * v.K1 * v.K2, 'L/s']]; }, o: 'Somar a infiltração da rede.' },
    { id: 'tanque_septico', n: 'Volume do tanque séptico', g: ['residencial', 'esgoto'], fx: 'V = 1000 + N(C·T + K·Lf)',
      c: [['N', 'Pessoas N', 5], ['C', 'Esgoto C (L/dia)', 130], ['T', 'Detenção T (dias)', 1], ['K', 'Lodo K (dias)', 65], ['Lf', 'Lodo fresco Lf (L/dia)', 1]],
      f: function (v) { return [['Volume útil', 1000 + v.N * (v.C * v.T + v.K * v.Lf), 'L']]; }, o: 'Tirar C, T, K e Lf das tabelas da NBR 7229.' },
    { id: 'dner', n: 'Espessura do pavimento (DNER)', g: ['pavimento'], fx: 'H = 77,67·N^0,0482·CBR^−0,598',
      c: [['N', 'Número N', 1000000], ['CBR', 'CBR (%)', 8]], f: function (v) { para(v.CBR >= 2, 'CBR abaixo de 2 %: tratar ou trocar o subleito.'); return [['Espessura equivalente', 77.67 * P(v.N, 0.0482) * P(v.CBR, -0.598), 'cm']]; }, o: 'Material granular (K = 1). Depois aplicar os coeficientes K e os mínimos.' },
    { id: 'numero_n', n: 'Número N', g: ['pavimento', 'intertravado'], fx: 'N = 365·V·FV·Σ(crescimento)',
      c: [['V', 'Veículos comerciais/dia na faixa', 100], ['FV', 'Fator de veículo FV', 1.5], ['t', 'Crescimento (% ao ano)', 3], ['p', 'Período (anos)', 10]], z: ['t'],
      f: function (v) { var i = v.t / 100, s = i ? (P(1 + i, v.p) - 1) / i : v.p; return [['Número N', 365 * v.V * v.FV * s, '']]; }, o: 'Crescimento geométrico a partir do 1º ano.' },
    { id: 'terraplenagem', n: 'Volume entre seções e transporte', g: ['pavimento', 'intertravado', 'manutencao', 'drenagem', 'drenagem2'], fx: 'V = (A₁ + A₂)/2·d; solto = V·(1 + e)',
      c: [['A1', 'Área 1 (m²)', 4], ['A2', 'Área 2 (m²)', 6], ['d', 'Distância (m)', 20], ['e', 'Empolamento (%)', 25]], z: ['A1', 'A2', 'e'],
      f: function (v) { var x = (v.A1 + v.A2) / 2 * v.d; return [['Volume no corte', x, 'm³'], ['Volume solto', x * (1 + v.e / 100), 'm³']]; } },
    { id: 'massa_asfaltica', n: 'Massa asfáltica do reparo', g: ['manutencao', 'ocorrencias', 'pavimento', 'visitas'], fx: 'massa = área × espessura × densidade',
      c: [['c', 'Comprimento (m)', 3], ['l', 'Largura (m)', 2], ['e', 'Espessura (cm)', 5], ['d', 'Densidade (t/m³)', 2.4]],
      f: function (v) { var a = v.c * v.l, x = a * v.e / 100; return [['Área', a, 'm²'], ['Volume', x, 'm³'], ['Massa', x * v.d, 't']]; }, o: 'Espessura compactada. Usar a densidade do contrato ou do ensaio.' },
    { id: 'curva_simples', n: 'Curva horizontal circular', g: ['pavimento', 'intertravado', 'googleearth'], fx: 'T = R·tan(AC/2); D = π·R·AC/180',
      c: [['R', 'Raio R (m)', 200], ['AC', 'Ângulo central (°)', 40]], f: function (v) { para(v.AC < 180, 'Ângulo menor que 180°.'); var r = rad(v.AC); return [['Tangente', v.R * Math.tan(r / 2), 'm'], ['Desenvolvimento', v.R * r, 'm'], ['Afastamento', v.R * (1 / Math.cos(r / 2) - 1), 'm']]; } },
    { id: 'parada', n: 'Distância de parada', g: ['pavimento', 'intertravado'], fx: 'Dp = V·t + V²/[2g(f ± i)]',
      c: [['V', 'Velocidade (km/h)', 60], ['f', 'Atrito f', 0.33], ['i', 'Rampa (%, + subida)', 0], ['t', 'Reação (s)', 2.5]], z: ['i'], neg: ['i'],
      f: function (v) { var s = v.V / 3.6, k = v.f + v.i / 100; para(k > 0, 'Atrito insuficiente para essa descida.'); return [['Distância', s * v.t + s * s / (2 * G * k), 'm']]; } },
    { id: 'gms', n: 'Graus, minutos e segundos → decimal', g: ['googleearth', 'leitor-ocr', 'ocorrencias', 'manutencao'], fx: 'decimal = −(g + m/60 + s/3600) para S e W',
      c: [['g', 'Graus', 22], ['m', 'Minutos', 30], ['s', 'Segundos', 0]], z: ['g', 'm', 's'],
      f: function (v) { para(v.g <= 180 && v.m < 60 && v.s < 60, 'Minutos e segundos vão até 59,999.'); return [['Decimal (S ou W)', -(v.g + v.m / 60 + v.s / 3600), '°']]; }, o: 'Para N ou E, usar o valor positivo.', casas: 7 },
    { id: 'distancia', n: 'Distância entre dois pontos', g: ['googleearth', 'leitor-ocr', 'ocorrencias', 'manutencao'], fx: 'Haversine, R = 6371 km',
      c: [['a1', 'Latitude 1', -22.5], ['o1', 'Longitude 1', -41.9], ['a2', 'Latitude 2', -22.51], ['o2', 'Longitude 2', -41.91]], z: ['a1', 'o1', 'a2', 'o2'], neg: ['a1', 'o1', 'a2', 'o2'],
      f: function (v) { para(Math.abs(v.a1) <= 90 && Math.abs(v.a2) <= 90 && Math.abs(v.o1) <= 180 && Math.abs(v.o2) <= 180, 'Latitude até 90 e longitude até 180.'); var a = P(Math.sin(rad(v.a2 - v.a1) / 2), 2) + Math.cos(rad(v.a1)) * Math.cos(rad(v.a2)) * P(Math.sin(rad(v.o2 - v.o1) / 2), 2); return [['Distância', 2 * 6371000 * Math.asin(S(a)), 'm']]; }, o: 'Aproximada; não substitui levantamento.' },
    { id: 'consumo_cimento', n: 'Consumo de cimento do traço', g: ['concreto', 'visitas', 'residencial', 'orcamento', 'orcamento2'], fx: 'C = (1000 − ar)/(1/γc + a/γa + b/γb + x)',
      c: [['a', 'Areia a (massa)', 2], ['b', 'Brita b (massa)', 3], ['x', 'Água/cimento x', 0.5]],
      f: function (v) { var k = 980 / (1 / 3.1 + v.a / 2.63 + v.b / 2.7 + v.x); return [['Cimento', k, 'kg/m³'], ['Sacos de 50 kg', k / 50, 'por m³'], ['Água', k * v.x, 'L/m³']]; }, o: 'Massas específicas 3,10, 2,63 e 2,70 e 2 % de ar.' },
    { id: 'bdi', n: 'BDI (fórmula do TCU)', g: ['orcamento', 'orcamento2'], fx: 'BDI = (1+AC+S+G+R)(1+DF)(1+L)/(1−I) − 1',
      c: [['AC', 'Administração central (%)', 4.93], ['SG', 'Seguro + garantia (%)', 0.49], ['R', 'Risco (%)', 1.39], ['DF', 'Despesa financeira (%)', 0.99], ['L', 'Lucro (%)', 8.04], ['I', 'Tributos (%)', 6.65]], z: ['AC', 'SG', 'R', 'DF', 'L', 'I'],
      f: function (v) { para(v.I < 100, 'Tributos abaixo de 100 %.'); return [['BDI', ((1 + (v.AC + v.SG + v.R) / 100) * (1 + v.DF / 100) * (1 + v.L / 100) / (1 - v.I / 100) - 1) * 100, '%']]; } },
    { id: 'reajuste', n: 'Reajuste por índice', g: ['orcamento', 'orcamento2', 'manutencao'], fx: 'R = V·(I − I₀)/I₀',
      c: [['V', 'Valor a reajustar (R$)', 100000], ['I0', 'Índice da data-base', 1000], ['I', 'Índice atual', 1050]], f: function (v) { return [['Reajuste', v.V * (v.I - v.I0) / v.I0, 'R$'], ['Valor reajustado', v.V * v.I / v.I0, 'R$']]; }, o: 'Conferir no contrato o índice, a data e o arredondamento.', casas: 2 },
    { id: 'aditivo128', n: 'Desconto depois do aditivo', g: ['orcamento', 'orcamento2', 'manutencao'], fx: 'máximo = referência nova × contrato ÷ referência antiga (Lei 14.133, art. 128)',
      c: [['r0', 'Referência antes, com BDI (R$)', 200000], ['c0', 'Contrato antes (R$)', 176000], ['r1', 'Referência depois (R$)', 240000], ['c1', 'Contrato depois (R$)', 220000]],
      f: function (v) { var a = [v.r0, v.c0, v.r1, v.c1].map(function (x) { return Math.round(x * 100); }); para(a.every(function (x) { return x > 0; }), 'Os valores precisam ser maiores que zero.'); var m = Number(BigInt(a[2]) * BigInt(a[1]) / BigInt(a[0]));
        return [['Desconto antes', (1 - a[1] / a[0]) * 100, '%'], ['Desconto depois', (1 - a[3] / a[2]) * 100, '%'], ['Contrato máximo', m / 100, 'R$'], ['Excesso', Math.max(0, a[3] - m) / 100, 'R$']]; }, o: 'Excesso maior que zero não atende. Use os quatro valores na mesma data-base, sem reajuste. O limite do art. 125 é conferido à parte.', casas: 2 },
    { id: 'price', n: 'Parcela fixa (tabela Price)', g: ['orcamento', 'orcamento2'], fx: 'A = P·i(1+i)ⁿ/[(1+i)ⁿ − 1]',
      c: [['P', 'Valor (R$)', 100000], ['i', 'Juros (% por período)', 1], ['n', 'Número de parcelas', 12]], f: function (v) { var i = v.i / 100, k = P(1 + i, v.n); return [['Parcela', v.P * i * k / (k - 1), 'R$']]; }, casas: 2 },
    { id: 'escada', n: 'Escada (Blondel)', g: ['residencial', 'visitas'], fx: '2e + p = 63,5 cm',
      c: [['H', 'Desnível (m)', 2.88], ['e', 'Espelho máximo (cm)', 18]], f: function (v) { var n = Math.ceil(+(v.H * 100 / v.e).toFixed(9)), e = v.H * 100 / n; return [['Espelhos', n, ''], ['Altura do espelho', e, 'cm'], ['Piso', 63.5 - 2 * e, 'cm']]; }, o: 'Conferir limites no código de obras.' },
    { id: 'telhado', n: 'Área inclinada do telhado', g: ['residencial', 'orcamento', 'orcamento2'], fx: 'A = projeção·√(1 + i²)',
      c: [['A', 'Projeção (m²)', 100], ['i', 'Inclinação (%)', 30]], z: ['i'], f: function (v) { return [['Área', v.A * S(1 + v.i * v.i / 1e4), 'm²']]; } },
    { id: 'queda_mono', n: 'Queda de tensão monofásica', g: ['residencial', 'visitas'], fx: 'ΔV% = 200·ρ·L·I·cosφ/(S·V)',
      c: [['W', 'Potência (W)', 5500], ['V', 'Tensão (V)', 220], ['fp', 'Fator de potência', 1], ['L', 'Distância (m)', 20], ['S', 'Seção (mm²)', 4]], f: function (v) { para(v.fp <= 1, 'Fator de potência até 1.'); var I = v.W / (v.V * v.fp); return [['Corrente', I, 'A'], ['Queda', 200 * 0.0178 * v.L * I * v.fp / (v.S * v.V), '%']]; }, o: 'Cobre a 20 °C. A seção também precisa atender à corrente e ao disjuntor (NBR 5410), por profissional habilitado.' }
  ];
  function numero(t) { t = String(t == null ? '' : t).trim().replace(/\s/g, ''); if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.'); return /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t) ? parseFloat(t) : NaN; }
  function rodar(id, vals) {
    var c = C.filter(function (x) { return x.id === id; })[0]; para(c, 'Cálculo não encontrado.');
    var v = {};
    c.c.forEach(function (k) {
      var n = typeof vals[k[0]] === 'number' ? vals[k[0]] : numero(vals[k[0]]);
      para(isFinite(n), 'Preencha com número: ' + k[1] + '.');
      para(n > 0 || (n === 0 && (c.z || []).indexOf(k[0]) >= 0) || (n < 0 && (c.neg || []).indexOf(k[0]) >= 0), 'Valor inválido em ' + k[1] + '.');
      v[k[0]] = n;
    });
    var r = c.f(v); r.forEach(function (x) { para(isFinite(x[1]), 'O resultado não é válido: confira os valores.'); });
    return { calc: c, v: v, r: r };
  }
  function fmt(n, casas) {
    if (casas == null) { var a = Math.abs(n); casas = a >= 1000 ? 0 : a >= 100 ? 1 : a >= 1 ? 2 : a === 0 ? 0 : 4; if (Number.isInteger(n)) casas = 0; }
    return n.toLocaleString('pt-BR', { minimumFractionDigits: casas === 2 ? 2 : 0, maximumFractionDigits: casas });
  }
  function texto(R) {
    return R.calc.n + '\nDados: ' + R.calc.c.map(function (k) { return k[1] + ' = ' + R.v[k[0]].toLocaleString('pt-BR', { maximumFractionDigits: 8 }); }).join('; ') +
      '\nFórmula: ' + R.calc.fx + '\n' + R.r.map(function (x) { return x[0] + ' = ' + fmt(x[1], R.calc.casas) + (x[2] ? ' ' + x[2] : ''); }).join('\n') + (R.calc.o ? '\nAtenção: ' + R.calc.o : '');
  }
  var api = { lista: C, rodar: rodar, fmt: fmt, texto: texto, numero: numero };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.TCCalc = api;
})(typeof window !== 'undefined' ? window : this);
