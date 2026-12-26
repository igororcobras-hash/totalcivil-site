@echo off
schtasks /Delete /TN "Total Civil - SINAPI e SCO" /F
rmdir /S /Q "%LOCALAPPDATA%\TotalCivil\Bancos"
pause
