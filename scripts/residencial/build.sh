#!/bin/sh
# monta residencial/index.html (arquivo único; aqui só junta os blocos)
cd "$(dirname "$0")"
OUT="${1:-../../residencial/index.html}"
mkdir -p "$(dirname "$OUT")"
{ cat 00-head.html
  for f in 10-motor.js 15-acab.js 25-legal.js; do sed '/^if (typeof module/d' $f; echo; done
  cat 20-desenho.js 30-ui.js 40-3d.js 50-export.js
  printf '\n</script>\n</body>\n</html>\n'; } > "$OUT"
echo "gerado: $OUT ($(wc -c < "$OUT") bytes)"
