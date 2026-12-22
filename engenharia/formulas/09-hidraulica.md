# Formulário — Hidráulica e mecânica dos fluidos
## Hidráulica e mecânica dos fluidos
- Continuidade Q = A·V. Bernoulli: z₁ + p₁/γ + V₁²/2g = z₂ + p₂/γ + V₂²/2g + hf. Reynolds Re = V·D/ν (laminar < 2000; turbulento > 4000).
- Quantidade de movimento: ΣF = ρ·Q·(V₂ − V₁). Curva: F = 2·(p·A + ρQV)·sen(θ/2) → bloco de ancoragem.
Palavras: hidraulica, tubo, bomba, perda de carga, manning, canal, vertedor, npsh
## Conduto forçado
- Darcy-Weisbach hf = f·L/D·V²/2g; laminar f = 64/Re; Swamee-Jain f = 0,25/[log(ε/(3,7D) + 5,74/Re^0,9)]².
- Hazen-Williams hf = 10,643·Q^1,852·L/(C^1,852·D^4,87) (SI; água, D ≥ 50 mm). C: PVC 140–150; ferro novo 130; ferro velho 90–100.
- Localizada K·V²/2g. Série: mesma Q, somam-se perdas. Paralelo: mesma perda, somam-se vazões. Hardy-Cross: ΔQ = −Σhf/(1,852·Σ|hf/Q|).
Palavras: hidraulica, tubo, bomba, perda de carga, manning, canal, vertedor, npsh
## Bombas
- AMT = desnível + perdas (sucção e recalque) + pressão final. P (W) = γ·Q·AMT/η. Bresse D = K√Q (K ≈ 1,2); uso parcial D = 1,3·(h/24)^0,25·√Q.
- NPSH disponível = (patm − pv)/γ ∓ hs − hf,suc (− sucção acima do nível) > NPSH requerido + 0,5 m.
- Semelhança: Q ∝ n; H ∝ n²; P ∝ n³. Joukowsky ΔH = c·ΔV/g se o fechamento for mais rápido que 2L/c.
Palavras: hidraulica, tubo, bomba, perda de carga, manning, canal, vertedor, npsh
## Conduto livre (1)
- Manning Q = (1/n)·A·Rh^(2/3)·I^(1/2); Rh = A/P. n: concreto 0,013–0,015; PVC 0,010; terra 0,025; vegetado 0,035+.
- Trapézio: A = y(b + zy); P = b + 2y√(1 + z²); T = b + 2zy. Círculo: θ = 2arccos(1 − 2y/D); A = D²/8(θ − senθ); P = Dθ/2.
- Aplicar: achar y por bisseção; depois conferir V mínima, V máxima, borda livre e Froude.
- Froude = V/√(gA/T): < 1 subcrítico (controle a jusante), > 1 supercrítico (controle a montante). Retangular yc = (q²/g)^(1/3); E mín. = 1,5yc.
Palavras: hidraulica, tubo, bomba, perda de carga, manning, canal, vertedor, npsh
## Conduto livre (2)
- Ressalto: y₂ = y₁/2·(√(1 + 8Fr₁²) − 1); ΔE = (y₂ − y₁)³/(4y₁y₂). Remanso: dy/dx = (I − J)/(1 − Fr²).
Palavras: hidraulica, tubo, bomba, perda de carga, manning, canal, vertedor, npsh
## Orifícios e vertedores
- Orifício Q = Cd·A·√(2gh), Cd ≈ 0,61. Retangular sem contração Q = 1,838·L·H^1,5; com 2 contrações, L − 0,2H. Triangular 90° Q = 1,4·H^2,5. Soleira espessa Q = 1,71·L·H^1,5.
Palavras: hidraulica, tubo, bomba, perda de carga, manning, canal, vertedor, npsh
