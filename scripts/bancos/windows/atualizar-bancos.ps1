# BANCOS-03: baixa SINAPI (Caixa) e SCO-Rio (Prefeitura do Rio) neste computador, uma vez por dia, SEM IA,
# e envia os .zip para a pasta bancos-entrada do site. Quem confere e grava e a rotina do GitHub.
# Texto sem acento de proposito (Windows PowerShell 5.1). Se o site oficial recusar, para e tenta so no dia seguinte.
param([switch]$SoConferir)
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
function Cfg($n, $p) { $v = [Environment]::GetEnvironmentVariable($n); if ($v) { $v } else { $p } }
$REPO   = 'igororcobras-hash/totalcivil-site'
$RAMO   = Cfg 'TC_RAMO' 'main'
$INDICE = Cfg 'TC_INDICE' 'https://totalcivil.com.br/orcamento/dados/indice.json'
$SINAPI = Cfg 'TC_SINAPI' 'https://www.caixa.gov.br/Downloads/sinapi-relatorios-mensais/SINAPI-{M}-formato-xlsx.zip'
$SCO    = Cfg 'TC_SCO' 'https://controladoria.prefeitura.rio/tabelas-do-sistema-de-custos-para-obras-e-servicos-de-engenharia-sco-rio/'
$PASTA  = Cfg 'TC_PASTA' (Join-Path $env:LOCALAPPDATA 'TotalCivil\Bancos')
$UA     = 'TotalCivil-Bancos/1.0 (+https://totalcivil.com.br)'
New-Item -ItemType Directory -Force $PASTA | Out-Null
$LOG = Join-Path $PASTA 'registro.txt'; $EST = Join-Path $PASTA 'enviados.json'
function Diz($t) { $l = (Get-Date -Format 'dd/MM/yyyy HH:mm') + '  ' + $t; Write-Host $l; Add-Content -Path $LOG -Value $l -Encoding UTF8 }
$gh = (Get-Command gh -ErrorAction SilentlyContinue).Source
if (-not $gh) { $gh = Join-Path $env:ProgramFiles 'GitHub CLI\gh.exe' }
function Mais($ref, $n) { ([datetime]::ParseExact($ref + '-01', 'yyyy-MM-dd', $null)).AddMonths($n).ToString('yyyy-MM') }
# baixa uma vez so; devolve $null se o arquivo ainda nao existe (404)
function Baixa($url, $arq) {
  try { Invoke-WebRequest -Uri $url -OutFile $arq -UserAgent $UA -UseBasicParsing -TimeoutSec 900 }
  catch {
    $c = 0; if ($_.Exception.Response) { $c = [int]$_.Exception.Response.StatusCode }
    if ($c -eq 404) { return $null }
    if ($c) { throw "o site respondeu HTTP $c" } else { throw $_.Exception.Message }
  }
  $arq
}
function EhZip($arq) { $f = [IO.File]::OpenRead($arq); try { ($f.ReadByte() -eq 0x50) -and ($f.ReadByte() -eq 0x4B) } finally { $f.Close() } }
function Api($metodo, $rota, $corpo) {
  $a = @('api', '-X', $metodo, "repos/$REPO/$rota"); $tmp = $null
  if ($corpo) { $tmp = Join-Path $PASTA 'corpo.json'; [IO.File]::WriteAllText($tmp, ($corpo | ConvertTo-Json -Depth 6 -Compress)); $a += @('--input', $tmp) }
  $r = & $gh @a; $ok = $LASTEXITCODE; if ($tmp) { Remove-Item $tmp -Force }
  if ($ok -ne 0) { throw "o GitHub recusou o envio ($rota)" }
  ($r -join "`n") | ConvertFrom-Json
}
# todos os arquivos num commit so: o SCO precisa dos 2 ZIPs juntos
function Envia($arqs, $msg) {
  $base = (Api 'GET' "git/ref/heads/$RAMO").object.sha
  $arv = (Api 'GET' "git/commits/$base").tree.sha
  $itens = @(foreach ($a in $arqs) {
    $b = Api 'POST' 'git/blobs' @{ content = [Convert]::ToBase64String([IO.File]::ReadAllBytes($a.arq)); encoding = 'base64' }
    @{ path = $a.destino; mode = '100644'; type = 'blob'; sha = $b.sha } })
  $t = Api 'POST' 'git/trees' @{ base_tree = $arv; tree = $itens }
  $c = Api 'POST' 'git/commits' @{ message = $msg; tree = $t.sha; parents = @($base) }
  Api 'PATCH' "git/refs/heads/$RAMO" @{ sha = $c.sha; force = $false } | Out-Null
}
$jaFoi = @{}
if (Test-Path $EST) { (Get-Content $EST -Raw | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $jaFoi[$_.Name] = $_.Value } }
function Recente($k) { $jaFoi.ContainsKey($k) -and ((Get-Date) - [datetime]::ParseExact($jaFoi[$k], 'yyyy-MM-dd', $null)).TotalDays -lt 7 }
function Marca($k) { $jaFoi[$k] = (Get-Date -Format 'yyyy-MM-dd'); $jaFoi | ConvertTo-Json | Set-Content $EST -Encoding UTF8 }
$falhas = 0
try {
  $i = (Invoke-WebRequest -Uri $INDICE -UserAgent $UA -UseBasicParsing -TimeoutSec 60).Content | ConvertFrom-Json
  $uSin = @($i.sinapi.ref | Sort-Object)[-1]; $uSco = @($i.sco.ref | Sort-Object)[-1]
  Diz "No site: SINAPI $uSin, SCO $uSco."
} catch { Diz ('Sem acesso ao site Total Civil: ' + $_.Exception.Message); exit 1 }

try {
  $m = Mais $uSin 1; $lim = (Get-Date).AddMonths(-1).ToString('yyyy-MM')
  if ($m -gt $lim) { Diz 'SINAPI: em dia.' }
  while ($m -le $lim) {
    if (Recente "sinapi-$m") { Diz "SINAPI ${m}: ja enviado, aguardando a conferencia do site." }
    else {
      $n = "SINAPI-$m-formato-xlsx.zip"; $arq = Baixa ($SINAPI.Replace('{M}', $m)) (Join-Path $PASTA $n)
      if (-not $arq) { Diz "SINAPI ${m}: a Caixa ainda nao publicou."; break }
      if (-not (EhZip $arq)) { throw 'a Caixa nao devolveu um arquivo ZIP' }
      if (-not $SoConferir) { Envia @(@{ arq = $arq; destino = "bancos-entrada/sinapi/$n" }) "SINAPI $m (automatico, computador do Igor)"; Marca "sinapi-$m" }
      Diz "SINAPI ${m}: baixado e enviado."; Remove-Item $arq -Force
    }
    $m = Mais $m 1
  }
} catch { $falhas++; Diz ('SINAPI: nao deu hoje (' + $_.Exception.Message + '). Nova tentativa amanha.') }

try {
  $h = (Invoke-WebRequest -Uri $SCO -UserAgent $UA -UseBasicParsing -TimeoutSec 120).Content
  $g = @{}
  foreach ($x in [regex]::Matches($h, 'https?://[^"''\s<>]*?/uploads/sites/\d+/(\d{4})/(\d{2})/[^"''\s<>]*?COMPOSICOES-([OD])-EXCEL[^"''\s<>]*?\.zip', 'IgnoreCase')) {
    $ref = Mais ($x.Groups[1].Value + '-' + $x.Groups[2].Value) -1; $k = $x.Groups[3].Value.ToUpper()
    if (-not $g.ContainsKey($ref)) { $g[$ref] = @{} }; if (-not $g[$ref].ContainsKey($k)) { $g[$ref][$k] = $x.Value }
  }
  if (-not $g.Count) { throw 'a pagina da Prefeitura nao mostrou os arquivos' }
  $novos = @($g.Keys | Where-Object { $_ -gt $uSco -and $g[$_].O -and $g[$_].D } | Sort-Object)
  if (-not $novos.Count) { Diz 'SCO: nada novo na Prefeitura.' }
  foreach ($r in $novos) {
    if (Recente "sco-$r") { Diz "SCO ${r}: ja enviado, aguardando a conferencia do site."; continue }
    $l = @(foreach ($k in 'O', 'D') {
      $n = [IO.Path]::GetFileName(([uri]$g[$r][$k]).LocalPath); $arq = Baixa $g[$r][$k] (Join-Path $PASTA $n)
      if (-not $arq -or -not (EhZip $arq)) { throw "o arquivo $n nao veio como ZIP" }
      @{ arq = $arq; destino = "bancos-entrada/sco/$r/$n" } })
    if (-not $SoConferir) { Envia $l "SCO $r (automatico, computador do Igor)"; Marca "sco-$r" }
    Diz "SCO ${r}: os 2 arquivos baixados e enviados."; $l | ForEach-Object { Remove-Item $_.arq -Force }
  }
} catch { $falhas++; Diz ('SCO: nao deu hoje (' + $_.Exception.Message + '). Nova tentativa amanha.') }
exit $falhas
