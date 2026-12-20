# L8 (20/12/2026) — Avvia i due servizi locali della voce, ognuno nella sua finestra (per fermarli: chiudi la finestra o Ctrl+C).
#   Sara dal vivo (C0)      porta 5180  → «Ascolta con Sara», Prova con Sara
#   Ascolto / trascrizione  porta 5181  → Dettatura, «Trascrivi e rileva pause» del copione da registrazione
# Solo su questo PC (127.0.0.1); il browser li raggiunge tramite il server di sviluppo (proxy /tts e /stt).
# Uso:  powershell -ExecutionPolicy Bypass -File docs\scripts\L8_avvia_servizi_voce.ps1
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$servizi = @(
  @{ nome = 'Sara (5180)';    py = 'tools\venv_tts\Scripts\python.exe'; script = 'docs\scripts\L7C0_sara_server.py'; porta = 5180; prova = 'http://127.0.0.1:5180/tts/health' },
  @{ nome = 'Ascolto (5181)'; py = 'tools\venv_stt\Scripts\python.exe'; script = 'docs\scripts\L7C1_stt_server.py'; porta = 5181; prova = 'http://127.0.0.1:5181/stt/health' }
)
foreach ($s in $servizi) {
  $acceso = $false
  try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 $s.prova | Out-Null; $acceso = $true } catch { }
  if ($acceso) { Write-Host "$($s.nome): già acceso"; continue }
  $cmd = "`$host.UI.RawUI.WindowTitle = 'Lyra · $($s.nome)'; Set-Location '$root'; & '.\$($s.py)' -I '$($s.script)' --port $($s.porta)"
  Start-Process powershell -ArgumentList '-NoExit', '-Command', $cmd
  Write-Host "$($s.nome): avviato in una nuova finestra (pronto in 10-30 s)"
}
