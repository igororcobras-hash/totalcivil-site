# Instala o atualizador diario de SINAPI e SCO neste computador (sem administrador, sem IA).
$ErrorActionPreference = 'Stop'
$PASTA = Join-Path $env:LOCALAPPDATA 'TotalCivil\Bancos'; New-Item -ItemType Directory -Force $PASTA | Out-Null
Copy-Item (Join-Path $PSScriptRoot 'atualizar-bancos.ps1') $PASTA -Force
$gh = (Get-Command gh -ErrorAction SilentlyContinue).Source
if (-not $gh) { $gh = Join-Path $env:ProgramFiles 'GitHub CLI\gh.exe' }
if (-not (Test-Path $gh)) {
  Write-Host '1/3 Instalando o programa oficial do GitHub (o Windows pode pedir confirmacao)...'
  winget install --id GitHub.cli -e --source winget --accept-package-agreements --accept-source-agreements
  if (-not (Test-Path $gh)) { throw 'O programa do GitHub nao foi instalado. Baixe em https://cli.github.com e abra este instalador de novo.' }
}
& $gh auth status 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) {
  Write-Host '2/3 Entre no GitHub com a conta igororcobras-hash na pagina que vai abrir.'
  & $gh auth login --hostname github.com --git-protocol https --web
  if ($LASTEXITCODE -ne 0) { throw 'O login no GitHub nao foi concluido. Abra este instalador de novo.' }
}
Write-Host '3/3 Agendando para todo dia, 12:10 (ou assim que o computador ligar)...'
$a = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument ('-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "' + (Join-Path $PASTA 'atualizar-bancos.ps1') + '"')
$t = New-ScheduledTaskTrigger -Daily -At '12:10'
$s = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Hours 1)
Register-ScheduledTask -TaskName 'Total Civil - SINAPI e SCO' -Action $a -Trigger $t -Settings $s -Description 'Baixa SINAPI e SCO dos sites oficiais e envia ao site Total Civil' -Force | Out-Null
if (-not $env:TC_SEM_RODAR) { Write-Host 'Primeira execucao agora:'; & powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PASTA 'atualizar-bancos.ps1') }
Write-Host ''; Write-Host ('Pronto. O registro de cada dia fica em ' + (Join-Path $PASTA 'registro.txt'))
