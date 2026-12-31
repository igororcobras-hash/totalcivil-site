# Narração do vídeo de Ano Novo do Total Civil. Três vozes neurais pt-BR. Roda no GitHub Actions.
import asyncio, os
import edge_tts
T, A, F = "pt-BR-ThalitaMultilingualNeural", "pt-BR-AntonioNeural", "pt-BR-FranciscaNeural"
CENAS = [
 (T, "-6%", "Todo projeto começa do mesmo jeito: com uma ideia, e uma folha em branco."),
 (A, "-6%", "Hoje, a folha em branco tem trezentos e sessenta e cinco dias."),
 (T, "-4%", "Que em dois mil e vinte e sete os seus projetos saiam do papel, as contas fechem de primeira, e cada obra termine no prazo."),
 (F, "-4%", "E que não falte saúde, segurança no canteiro, e um bom café."),
 (A, "-4%", "Feliz Ano Novo! É o que deseja o Total Civil."),
 (T, "-4%", "Total Civil. Programas de engenharia, direto no navegador."),
]
async def main():
    os.makedirs("audio", exist_ok=True)
    for i, (voz, vel, texto) in enumerate(CENAS, 1):
        for nome, v in ((f"cena{i:02d}", voz), *(((f"alt{i:02d}", A if voz != A else T),))):
            for t in range(1, 5):
                try:
                    await edge_tts.Communicate(texto, v, rate=vel).save(f"audio/{nome}.mp3"); print("ok", nome); break
                except Exception as e:
                    print("falhou", nome, t, type(e).__name__)
                    if t == 4: raise
                    await asyncio.sleep(5 * t)
asyncio.run(main())
