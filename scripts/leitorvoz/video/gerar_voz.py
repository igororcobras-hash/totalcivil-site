# Narração do vídeo curto do Leitor em Voz Alta (Total Civil), uma cena por arquivo.
# Vozes Microsoft neurais pt-BR alternadas. Roda no GitHub Actions (o sandbox não alcança o serviço).
import asyncio, os
import edge_tts
F = "pt-BR-FranciscaNeural"
A = "pt-BR-AntonioNeural"
CENAS = [
 (F, "Leitor em Voz Alta, do Total Civil. Ouça P-D-Fs, livros e documentos enquanto trabalha, dirige ou descansa."),
 (A, "Abra um P-D-F ou um arquivo do Word, cole um texto, ou fotografe uma página. O programa lê para você, e a frase lida fica destacada."),
 (F, "Escolha a voz e a velocidade, de uma a três vezes. Toque em qualquer frase para ouvir a partir dela."),
 (A, "Procure livros de domínio público pelo título ou pelo autor, com até cinco palavras, e ouça com um toque."),
 (F, "No modo tela cheia, a letra fica grande, e o programa lembra onde você parou. É grátis para quem tem cadastro, em totalcivil ponto com, ponto bê erre."),
]
async def main():
    os.makedirs("audio", exist_ok=True)
    for i, (voz, texto) in enumerate(CENAS, 1):
        arq = f"audio/cena{i:02d}.mp3"
        for t in range(1, 5):
            try:
                await edge_tts.Communicate(texto, voz).save(arq); print("ok", arq); break
            except Exception as e:
                print("falhou", arq, t, type(e).__name__)
                if t == 4: raise
                await asyncio.sleep(5 * t)
asyncio.run(main())
