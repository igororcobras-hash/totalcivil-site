# Plano de estudo contínuo dos agentes (ESTUDO-01)

Toda semana a tarefa agendada "Estudo semanal dos agentes" faz duas coisas:
1. **Ronda curta** (todas as áreas): norma, lei ou manual citado pelos agentes que mudou, foi cancelado ou ganhou emenda.
2. **Estudo fundo** de UMA área, pelo resto da divisão do número da semana ISO por 8.

| Resto | Área | Agentes | O que estudar | Fontes primárias |
|---|---|---|---|---|
| 0 | Estruturas e fundações | eng-calculista | NBR 6118, 6122, 6120, 8681, 9062; punção, blocos, estacas, protendido | abntcatalogo.com.br, abece.com.br, abms.com.br, ibracon.org.br |
| 1 | Drenagem e hidrologia | eng-drenagem | IPR-715, 724, 736, IDF, detenção, bueiros, soluções baseadas na natureza | gov.br/dnit, gov.br/ana, sgb.gov.br |
| 2 | Esgoto e saneamento | eng-sanitarista | NBR 9649, 14486, 12208, 12207, 17076 e tanque séptico; marco do saneamento | gov.br/ana, abes-dn.org.br, planalto.gov.br |
| 3 | Solos e pavimento flexível | eng-solos-flexivel | IPR-719, MeDiNa, normas DNIT de serviço e ensaio | gov.br/dnit |
| 4 | Intertravado, acessibilidade e residencial | eng-intertravado, agente residencial | NBR 15953, 9781-1/-2, 16416, 9050, 16537, 15575; IP-06 | abntcatalogo.com.br, abcp.org.br, prefeitura.sp.gov.br |
| 5 | Orçamento, licitação e obra pública | eng-orcamento, manutencao, visitas | Lei 14.133, TCU, SINAPI, EMOP, SCO, desoneração, NRs e ART | planalto.gov.br, in.gov.br, tcu.gov.br, caixa.gov.br, gov.br, confea.org.br |
| 6 | Topografia e georreferenciamento | eng-geo-topografia | NBR 13133, 14166, SIRGAS, GNSS/PPP, KML, DWG/DXF | ibge.gov.br, abntcatalogo.com.br, ogc.org |
| 7 | Engenharia de software e IA | software-ia | segurança, LGPD, acessibilidade, PWA, testes, busca com IA, avaliação de respostas, situação das IAs gratuitas | developer.mozilla.org, web.dev, owasp.org, w3.org, firebase.google.com, gov.br/anpd, documentação oficial das IAs |

## Regras do estudo
- Só entra com fonte primária aberta e data da consulta. Site comercial ou blog serve de pista, nunca de prova.
- Norma ABNT é paga: registrar só número, edição, título e o que a entidade técnica divulgou. O texto e os valores novos ficam [CONFERIR] até haver o exemplar. Nunca copiar trecho de norma ou livro.
- Fórmula nova: escrever unidade, validade e um exemplo; refazer a conta por outro caminho em código.
- Quem estudou não aprova: o agente `conferente` abre cada fonte e responde confirmado ou não confirmado.
- Mudança que altera cálculo de programa não é aplicada: vira item em "Impacto nos programas" para o dono decidir.
- Nada de cidade específica nas bases dos clientes. Nada é publicado sem "pode publicar".

## Onde gravar
1. `engenharia/base/<programa>/09-novidades.md`: o que o cliente precisa saber (o assistente do site lê daqui).
2. `.claude/agents/<agente>.md`: edição da norma nas Referências e marca no Índice de formação (📘 → 🟡 → ✅ só com a fonte aberta).
3. `engenharia/estudo/diario.md`: uma linha por achado. É a memória do que já foi visto.
4. Depois: `node scripts/assistente/montar-base.js` e `python3 scripts/assistente/t-agentes.py`.
