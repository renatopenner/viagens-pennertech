# Registra a tarefa diaria que atualiza as tarifas do PennerTech Viagens
# Rodar uma vez:  powershell -ExecutionPolicy Bypass -File ferramentas\registrar_tarefa.ps1
$ErrorActionPreference = 'Stop'
$nome = 'PennerTech Viagens - tarifas'
$vbs  = 'C:\Users\renat\SitesGithub\viagens-pennertech\ferramentas\tarefa-oculta.vbs'

if (-not (Test-Path $vbs)) { throw "Nao encontrei $vbs" }

$acao = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument ('//B //Nologo "' + $vbs + '"')
$gatilho = New-ScheduledTaskTrigger -Daily -At '06:10'
$config = New-ScheduledTaskSettingsSet `
    -StartWhenAvailable `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -MultipleInstances IgnoreNew `
    -ExecutionTimeLimit (New-TimeSpan -Hours 2)

Register-ScheduledTask -TaskName $nome -Action $acao -Trigger $gatilho -Settings $config `
    -Description 'Coleta tarifas (Travelpayouts), regenera as paginas de rota e publica no GitHub Pages.' `
    -Force | Out-Null

Write-Host ("Tarefa '{0}' registrada para todos os dias as 06:10." -f $nome) -ForegroundColor Green
Get-ScheduledTask -TaskName $nome | Select-Object TaskName, State | Format-Table
