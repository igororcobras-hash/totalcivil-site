# Formulário — Topografia e geodésia
## Topografia e geodésia (1)
- ΔX = D·sen(Az); ΔY = D·cos(Az). D = √(ΔX² + ΔY²); Az = atan2(ΔX, ΔY), somar 360° se negativo.
- Poligonal fechada: Σ ângulos internos = 180(n − 2). Erro linear e = √(eX² + eY²); precisão = perímetro/e. Bowditch: correção proporcional ao lado.
- Área por Gauss: 2A = |Σ(Xi·Yi+1 − Xi+1·Yi)|. Conferir com o CAD.
- Nivelamento: AI = cota + ré; cota = AI − vante; Σré − Σvante = desnível. Fechamento permitido k·√L (km).
Palavras: topografia, azimute, area, nivelamento, coordenada, utm, estadia, cota
## Topografia e geodésia (2)
- Trigonométrico: ΔN = Dh·tanα + hi − hs. Estádia: Dh = 100·m·cos²α.
- H = h − N (GNSS → ortométrica). Declividade i = Δh/Dh. Escala E = desenho/real.
- Interpolação de curva: posição = D·(c − c₁)/(c₂ − c₁). Nunca inventar cota: interpolar só entre pontos levantados e marcar como interpolada; em rua importada o programa usa só cota real.
- UTM: distância de terreno = distância na carta/(k·fator de altitude). Confirmar fuso, hemisfério e datum SIRGAS2000.
Palavras: topografia, azimute, area, nivelamento, coordenada, utm, estadia, cota
