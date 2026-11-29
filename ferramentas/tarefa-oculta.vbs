' Abre o atualizador sem janela visivel (o .cmd nao pode ser chamado direto
' pela tarefa agendada, senao abre um console na cara do usuario).
' Modo de uso: wscript.exe //B //Nologo "C:\...\ferramentas\tarefa-oculta.vbs"
Option Explicit
Dim sh, fso, caminho, alvo
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
caminho = fso.GetParentFolderName(WScript.ScriptFullName)
alvo = fso.BuildPath(caminho, "atualizar_tarifas.cmd")
sh.CurrentDirectory = fso.GetParentFolderName(caminho)
sh.Run """" & alvo & """", 0, True
