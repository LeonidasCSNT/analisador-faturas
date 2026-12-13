@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo O Node.js nao esta instalado. Baixe a versao LTS em https://nodejs.org e tente de novo.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Preparando o aplicativo pela primeira vez. Pode levar alguns minutos.
  call npm install --no-audit --no-fund
)
echo Abrindo no navegador. Para encerrar, feche esta janela.
call npm start
pause
