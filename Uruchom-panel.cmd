@echo off
cd /d "%~dp0"
set "NODE_EXE="
for /f "delims=" %%N in ('where node.exe 2^>nul') do if not defined NODE_EXE set "NODE_EXE=%%N"
if not defined NODE_EXE if exist "%ProgramFiles%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
if not defined NODE_EXE if exist "%LocalAppData%\Programs\nodejs\node.exe" set "NODE_EXE=%LocalAppData%\Programs\nodejs\node.exe"
if not defined NODE_EXE for /d %%D in ("%ProgramFiles%\WindowsApps\OpenAI.CodexPrimaryRuntime*") do if exist "%%D\dependencies\node\bin\node.exe" set "NODE_EXE=%%D\dependencies\node\bin\node.exe"
if not defined NODE_EXE (
  echo Nie znaleziono Node.js. Zainstaluj Node.js LTS z https://nodejs.org/
  pause
  exit /b 1
)
echo Panel bloga: http://127.0.0.1:4176/
"%NODE_EXE%" "%~dp0scripts\editor.mjs"
if errorlevel 1 pause
