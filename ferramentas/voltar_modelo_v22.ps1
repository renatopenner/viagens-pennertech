<#
    VOLTAR PARA O MODELO ANTERIOR (v22) — PennerTech Viagens
    --------------------------------------------------------
    Desfaz o redesenho v23 e republica exatamente o site que existia antes.

    Uso (PowerShell, na pasta do site):
        powershell -ExecutionPolicy Bypass -File ferramentas\voltar_modelo_v22.ps1

    O que faz:
      1. copia de volta index.html, js/, css/, data/, sitemap.xml, robots.txt, CNAME
      2. apaga as paginas de rota novas (rotas/) para nao ficar conteudo orfao
      3. commit + push (GitHub Pages republica em ~1 minuto)

    Alternativa mais segura: git checkout modelo-v22-2026-11-29 -- .
#>
param([switch]$SemPublicar)

$ErrorActionPreference = 'Stop'
$raiz = 'C:\Users\renat\SitesGithub\viagens-pennertech'
$backup = 'C:\PennerTech-Auditorias\backup_v22_antes_redesenho_2026-11-29'
$git = 'C:\Program Files\Git\cmd\git.exe'

if (-not (Test-Path $backup)) { throw "Backup nao encontrado: $backup" }
Set-Location $raiz

Write-Host "Restaurando modelo v22 a partir de $backup ..." -ForegroundColor Cyan
Copy-Item "$backup\index.html"      "$raiz\index.html"      -Force
Copy-Item "$backup\sitemap.xml"     "$raiz\sitemap.xml"     -Force
Copy-Item "$backup\robots.txt"      "$raiz\robots.txt"      -Force
Copy-Item "$backup\CNAME"           "$raiz\CNAME"           -Force
Copy-Item "$backup\js\*"            "$raiz\js\"             -Force
Copy-Item "$backup\css\*"           "$raiz\css\"            -Force
Copy-Item "$backup\data\*.json"     "$raiz\data\"           -Force

if (Test-Path "$raiz\rotas") {
    Remove-Item "$raiz\rotas" -Recurse -Force
    Write-Host "Paginas de rota removidas." -ForegroundColor Yellow
}

if (-not $SemPublicar) {
    & $git add -A
    & $git commit -m "rollback: volta para o modelo v22 (motor antigo)"
    & $git push
    Write-Host "Publicado. GitHub Pages atualiza em cerca de 1 minuto." -ForegroundColor Green
} else {
    Write-Host "Restaurado localmente (sem commit)." -ForegroundColor Green
}
