@echo off
set DIR=D:\mbw-backup
if not exist "%DIR%" mkdir "%DIR%"
for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd_HHmm"') do set NOW=%%i
set FILE=%DIR%\mbw_%NOW%.sql
"C:\xampp\mysql\bin\mysqldump.exe" -u root --single-transaction --result-file="%FILE%" mbw_loyalty_v2
if errorlevel 1 (
  del "%FILE%" 2>nul
  echo %NOW% BACKUP FAILED >> "%DIR%\log.txt"
  exit /b 1
)
echo %NOW% OK >> "%DIR%\log.txt"
rem remove backups older than 30 days
forfiles /p "%DIR%" /m *.sql /d -30 /c "cmd /c del @path" 2>nul
exit /b 0
