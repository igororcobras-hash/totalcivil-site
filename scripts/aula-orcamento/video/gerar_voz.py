# Narração da Aula 1 — "Os 10 erros que mais reprovam orçamentos de obras públicas"
# Total Civil · Orçamento de Obras V2. Vozes pt-BR alternadas por cena.
# Uso: pip install edge-tts  e  python gerar_voz.py   (saída: audio/cena01.mp3 ... cena12.mp3)
import asyncio, os
import edge_tts

F = "pt-BR-FranciscaNeural"
A = "pt-BR-AntonioNeural"

CENAS = [
 (F, "No Fiscobras de dois mil e vinte e cinco, o T-C-U fiscalizou vinte e cinco obras e achou indício de irregularidade grave em quinze. Os erros se repetem. Nesta aula, eu mostro os dez que mais derrubam um orçamento, e como evitar cada um, aqui no Orçamento de Obras V2."),
 (A, "Erro um: quantidade sem memória de cálculo. No hospital de Queimados, aqui no Rio, quantitativos errados geraram mais de nove milhões de reais de sobrepreço, e o T-C-U mandou anular o contrato. No V2, cada item tem o botão Cálculo, onde eu gravo a conta, comprimento vezes largura, e ela sai junto no Excel."),
 (F, "Erro dois: projeto básico deficiente. É o primeiro achado do Fiscobras. Orçamento bom em cima de projeto ruim vira aditivo e obra parada. Antes de orçar, eu confiro levantamento, sondagem e pranchas na mesma revisão, e anoto a revisão do projeto na linha da obra."),
 (A, "Erro três: preço acima da referência. A Lei catorze mil cento e trinta e três manda usar custo menor ou igual à mediana do SINAPI. Prefeitura sem recurso federal pode usar tabela própria, como EMOP ou SCO. No V2, eu escolho a fonte aqui, e cada item mostra a etiqueta de origem."),
 (F, "Erro quatro: B-D-I errado. O acórdão dois mil seiscentos e vinte e dois, de dois mil e treze, dá as faixas por tipo de obra, e I-R-P-J e C-S-L-L não entram. Com os valores médios de edificações, o B-D-I onerado dá vinte e dois vírgula oitenta e oito por cento, dentro da faixa. O Especialista do V2 confere o B-D-I contra todas as faixas e avisa quando sai."),
 (A, "Erro cinco: administração local escondida no B-D-I. Ela vai na planilha, com composição, e é medida na proporção da execução financeira. Obra com quarenta por cento executados não pode ter mais de quarenta por cento da administração local paga. O V2 aponta administração local lançada em verba, sem composição."),
 (F, "Erro seis: misturar onerado com desonerado, ou cobrar o I-N-S-S duas vezes. E atenção: a contribuição sobre a receita, a C-P-R-B, caiu para dois vírgula setenta por cento em dois mil e vinte e seis, e vai a um vírgula oitenta em dois mil e vinte e sete. No V2, os filtros separam os regimes, e o botão Comparar monta a planilha espelho com os dois totais. Vai à licitação a de menor preço."),
 (A, "Erro sete: pesquisa de mercado com uma cotação só. Em Cotação Quartis, eu lanço de quatro a oito preços, o programa separa os valores fora da curva e indica média ou mediana pelo coeficiente de variação. E daqui eu já mando o pedido de proposta para os fornecedores."),
 (F, "Erro oito: data-base misturada. O reajuste do contrato conta a partir da data-base do orçamento. Eu informo a data-base na linha da obra, e o Especialista acusa qualquer item de outro mês."),
 (A, "Erro nove: erro de conta. Truncar num lugar e arredondar no outro muda o total. O V2 trunca em duas casas, refaz a soma linha a linha, em centavos, e mostra se o rodapé não bate."),
 (F, "Erro dez: jogo de planilha. Preço alto no item que vai crescer, e lucro no aditivo. A Curva A-B-C mostra os itens que somam oitenta por cento do valor: são esses que eu confiro primeiro. E o Especialista já calcula os limites de setenta e cinco e de oitenta e cinco por cento, para inexequibilidade e garantia adicional."),
 (A, "Esses são os dez erros. A apostila traz cada regra, os exemplos com números, o checklist antes do edital e os exercícios. Orçamento de Obras V2, no Total Civil, ponto com, ponto bê erre."),
]

async def main():
    os.makedirs("audio", exist_ok=True)
    for i, (voz, texto) in enumerate(CENAS, 1):
        arq = f"audio/cena{i:02d}.mp3"
        for tentativa in range(1, 5):
            try:
                await edge_tts.Communicate(texto, voz).save(arq)
                print("ok", arq)
                break
            except Exception as e:
                print("falhou", arq, "tentativa", tentativa, type(e).__name__)
                if tentativa == 4:
                    raise
                await asyncio.sleep(5 * tentativa)

asyncio.run(main())
