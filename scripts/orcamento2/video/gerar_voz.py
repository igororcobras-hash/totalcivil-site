# Gera a narração do vídeo do Orçamento de Obras V2 (Total Civil), uma cena por arquivo.
# Vozes Microsoft neurais pt-BR alternadas cena a cena, como nos vídeos de Pavimento e Esgoto.
# Uso:  pip install edge-tts   e depois   python gerar_voz.py     (saída: pasta "audio", cena01.mp3 ...)
import asyncio, os
import edge_tts
print('edge-tts', getattr(edge_tts, '__version__', '?'))

F = "pt-BR-FranciscaNeural"
A = "pt-BR-AntonioNeural"

# Siglas escritas com hífen entre as letras para a pronúncia sair correta.
CENAS = [
 (F, "Este é o Orçamento de Obras V dois, do Total Civil. Um jeito prático de orçar uma obra: bancos de preços oficiais, modelos prontos, cotações, composições abertas, curvas A-B-C, desconto e exequibilidade, tudo em uma única tela."),
 (A, "Começo escolhendo os bancos de preços: Emop, Sinapi e S-C-O, juntos ou separados. Dá para filtrar os serviços sem desoneração ou com desoneração, e pesquisar por código ou por descrição. Com um clique no botão de mais, o serviço entra na planilha."),
 (F, "Na aba Obra e B-D-I, informo o nome da obra, o local e a data-base. Defino o B-D-I principal e, se precisar, até três B-D-Is diferentes, escolhidos linha a linha. O resumo no topo mostra os itens, o total sem B-D-I e o total geral."),
 (A, "Para começar rápido, uso os modelos de obra. Escolho o banco, o tipo de obra e o porte, como casas, prédios, escolas, pavimentação e drenagem, e clico em Usar este modelo. A planilha já vem com as etapas e os serviços usuais, e eu só preencho as quantidades."),
 (F, "Na planilha, ajusto a quantidade de cada serviço, e o total é recalculado na hora. Posso incluir um título de etapa, escolher em que linha o novo item entra e criar uma composição própria, misturando insumos de bancos diferentes."),
 (A, "Com o botão Exibir todas, o programa abre a composição de todos os itens de uma vez, com os insumos, os coeficientes e os preços. E o botão Abrir todos os níveis desce até os insumos das composições auxiliares. Nada de caixa-preta: cada preço pode ser conferido."),
 (F, "Para os itens de mercado, uso a cotação por quartis. Informo de quatro a oito preços, com a fonte de cada um, e o programa faz o saneamento da pesquisa, pelos quartis ou pelo Manual do S-T-J, e calcula o preço de referência. O cálculo fica salvo e vai junto na exportação."),
 (A, "As curvas A-B-C mostram onde está o dinheiro. A curva de serviços classifica cada item em A, B ou C, com percentual e acumulado, e a de insumos faz o mesmo com os insumos das composições. Dá para ver sem B-D-I ou com B-D-I, e exportar para Excel."),
 (F, "Na proposta, o Desconto Linear aplica o mesmo percentual em todos os preços unitários, ou calcula o percentual a partir do valor total desejado. Os valores são truncados em duas casas, sem diferença de centavos. As composições são ajustadas para a exequibilidade: a mão de obra mantém o preço e muda a produtividade, e o mesmo insumo tem o mesmo preço em todas as composições."),
 (A, "Terminado o orçamento, exporto em Excel, com ou sem as composições, em Word e em P-D-F, com o cabeçalho e o rodapé da empresa. Também gero o cronograma físico-financeiro, e o orçamento fica salvo com histórico de versões e backup automático."),
 (F, "Do modelo à proposta, em um só programa. Orçamento de Obras V dois, no Total Civil, ponto com, ponto bê erre."),
 (F, "Os bancos se atualizam todo mês. No Sinapi e no S-C-O, o programa já traz o mês mais recente do site, e eu escolho outro mês no seletor ou volto ao banco embutido. Também posso importar o arquivo oficial: a planilha mensal do Sinapi, em X-L-S-X, ou o arquivo mensal do S-C-O, onerado ou desonerado. Na Emop, que é licenciada, importo os arquivos da minha assinatura, em D-B-F ou X-L-S-X, e o programa passa a usar os preços do mês."),
]

async def main():
    os.makedirs("audio", exist_ok=True)
    for i, (voz, texto) in enumerate(CENAS, 1):
        arq = f"audio/cena{i:02d}.mp3"
        if os.path.exists(arq) and os.path.getsize(arq) > 5000:
            continue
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
