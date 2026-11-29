@echo off
REM ============================================================
REM  PennerTech Viagens - atualizacao diaria das tarifas
REM  1) coleta ofertas reais no Travelpayouts/Aviasales
REM  2) regenera as paginas de rota + sitemap
REM  3) publica no GitHub Pages (commit + push)
REM  Rodado pelo Agendador de Tarefas via tarefa-oculta.vbs
REM ============================================================
setlocal
set RAIZ=C:\Users\renat\SitesGithub\viagens-pennertech
set PY=C:\Users\renat\AppData\Local\Programs\Python\Python314\python.exe
set GIT=C:\Program Files\Git\cmd\git.exe
set LOG=%RAIZ%\logs\atualizacao.log

cd /d "%RAIZ%"
if not exist "%RAIZ%\logs" mkdir "%RAIZ%\logs"

echo. >> "%LOG%"
echo ===== %DATE% %TIME% ===== >> "%LOG%"

"%PY%" ferramentas\coletor_precos.py --origens BEL,GRU,GIG,BSB,FOR,REC,SSA,MAO --meses 3 --paralelo 5 >> "%LOG%" 2>&1
if errorlevel 1 echo [erro] coletor retornou %ERRORLEVEL% >> "%LOG%"

REM quinta origem em diante entra em dias alternados para nao pesar a API
for /f %%d in ('powershell -NoProfile -Command "(Get-Date).Day %% 2"') do set DIA=%%d
if "%DIA%"=="0" (
  "%PY%" ferramentas\coletor_precos.py --origens POA,CWB,CNF,VIX --meses 3 --paralelo 4 >> "%LOG%" 2>&1
)

"%PY%" ferramentas\gerar_rotas.py >> "%LOG%" 2>&1
if errorlevel 1 echo [erro] gerador retornou %ERRORLEVEL% >> "%LOG%"

"%GIT%" add -A >> "%LOG%" 2>&1
"%GIT%" commit -m "dados: atualiza tarifas registradas e paginas de rota" >> "%LOG%" 2>&1
"%GIT%" push >> "%LOG%" 2>&1

echo ----- fim %TIME% ----- >> "%LOG%"
endlocal
