#!/bin/sh
# AUTO-01: publica SOZINHO só o conhecimento dos agentes (leis, normas, estudo). Usado pelas tarefas agendadas.
# Uso: sh scripts/assistente/publicar-conhecimento.sh "resumo do que mudou"      (--ensaio no fim = confere e não publica)
# Trava: qualquer arquivo fora da lista abaixo, base que encolhe ou teste com falha = NÃO publica.
set -e
cd "$(git rev-parse --show-toplevel)"
MSG="$1"; [ -n "$MSG" ] || { echo "Falta o resumo."; exit 2; }
git fetch -q origin main
git merge-base --is-ancestor origin/main HEAD || { echo "NÃO PUBLICADO: a main mudou; refaça a partir dela."; exit 1; }
antes=$(git show origin/main:assistente-base/orcamento.js origin/main:assistente-base/concreto.js origin/main:assistente-base/drenagem.js | wc -c)
node scripts/assistente/montar-base.js >/dev/null
node -e "require('./scripts/assistente/montar-especialistas.js')()"
depois=$(cat assistente-base/orcamento.js assistente-base/concreto.js assistente-base/drenagem.js | wc -c)
[ "$depois" -ge $((antes * 95 / 100)) ] || { echo "NÃO PUBLICADO: a base encolheu ($antes para $depois bytes)."; exit 1; }
git add -A
fora=$(git diff --cached --name-only origin/main | grep -vE '^(engenharia/(base|estudo|formulas|solucoes)/[A-Za-z0-9_/.-]+\.md|\.claude/agents/(eng-[a-z-]+|software-ia)\.md|assistente-base/[a-z0-9-]+\.js|assistente-especialistas\.js)$' || true)
apagados=$(git diff --cached --name-only --diff-filter=D origin/main)
[ -z "$fora$apagados" ] || { git reset -q; echo "NÃO PUBLICADO: só o dono publica estes arquivos:"; echo "$fora"; echo "$apagados"; exit 1; }
git diff --cached --name-only origin/main | grep -q '\.md$' || { git reset -q; echo "Nada novo para publicar."; exit 0; }
if git diff --cached origin/main | grep -E '^\+' | grep -v 'engenharia/' | grep -qE '(ghp_|github_pat_|AIza|sk-)[A-Za-z0-9_-]{16,}'; then git reset -q; echo "NÃO PUBLICADO: parece haver chave no texto."; exit 1; fi
node scripts/assistente/t-calculos.js | tail -1 | grep -q ' 0 erro' || { git reset -q; echo "NÃO PUBLICADO: teste das contas falhou."; exit 1; }
python3 scripts/assistente/t-agentes.py > /tmp/t-agentes.txt 2>&1 || { git reset -q; echo "NÃO PUBLICADO: teste dos agentes falhou:"; tail -5 /tmp/t-agentes.txt; exit 1; }
[ "$2" = "--ensaio" ] && { git diff --cached --stat origin/main | tail -3; git reset -q; echo "ENSAIO OK: publicaria."; exit 0; }
git commit -qm "Conhecimento dos agentes (automático): $MSG"
git push origin HEAD:main
echo "PUBLICADO $(git rev-parse --short HEAD). Para desfazer: git revert $(git rev-parse --short HEAD)"
