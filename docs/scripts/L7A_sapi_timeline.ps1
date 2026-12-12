# L7-A — Genera WAV + timeline (fonemi, visemi SAPI, parole) con la voce Windows it-IT "Microsoft Elsa Desktop".
# Nessuna dipendenza esterna: System.Speech (Windows). Tempi = prodotti dal motore SAPI (AudioPosition/Duration).
# ATTENZIONE (verificato 27/11): generare a 16 000 Hz. A 22 050 Hz i tempi SAPI risultano gonfiati di x1,378
# (= 22050/16000) rispetto al WAV. A 16 kHz: fine timeline = durata WAV, pause entro ~20-30 ms dai silenzi misurati.
# Controllo: python -I docs/scripts/L7A_check_timeline.py web/lyra-slice/public/l7a
# Uso: powershell -ExecutionPolicy Bypass -File L7A_sapi_timeline.ps1 -OutDir <cartella>
param([string]$OutDir = "$PSScriptRoot\..\..\web\lyra-slice\public\l7a")
Add-Type -AssemblyName System.Speech
Add-Type -ReferencedAssemblies System.Speech -TypeDefinition @"
using System; using System.Collections.Generic; using System.Speech.Synthesis; using System.Globalization;
public class L7ACollector {
  public List<string> Ph = new List<string>(), Vi = new List<string>(), Wo = new List<string>();
  static string F(double v){ return v.ToString("0.####", CultureInfo.InvariantCulture); }
  static string J(string s){ var o=""; foreach(var c in s){ if(c=='"'||c=='\\') o+="\\"+c; else if(c<32||c>126) o+="\\u"+((int)c).ToString("x4"); else o+=c; } return o; }
  public void Hook(SpeechSynthesizer s, string text){
    s.PhonemeReached += (o,e) => Ph.Add("{\"t\":"+F(e.AudioPosition.TotalSeconds)+",\"d\":"+F(e.Duration.TotalSeconds)+",\"ph\":\""+J(e.Phoneme)+"\",\"emph\":\""+e.Emphasis+"\"}");
    s.VisemeReached += (o,e) => Vi.Add("{\"t\":"+F(e.AudioPosition.TotalSeconds)+",\"d\":"+F(e.Duration.TotalSeconds)+",\"v\":"+e.Viseme+"}");
    s.SpeakProgress += (o,e) => Wo.Add("{\"t\":"+F(e.AudioPosition.TotalSeconds)+",\"w\":\""+J(e.Text)+"\",\"pos\":"+e.CharacterPosition+",\"len\":"+e.CharacterCount+"}");
  }
}
"@
New-Item -ItemType Directory -Force $OutDir | Out-Null
$frasi = [ordered]@{
  'it01' = 'Buongiorno, sono Lyra. Benvenuti a bordo: possiamo fare un viaggio favoloso, passo dopo passo, verso il futuro.'
  'it02' = 'Mamma mia, vedo una bella vista sul mare. Proviamo insieme: parla piano e ascolta bene.'
}
foreach ($id in $frasi.Keys) {
  $text = $frasi[$id]
  $s = New-Object System.Speech.Synthesis.SpeechSynthesizer
  $s.SelectVoice('Microsoft Elsa Desktop')
  $fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
  $wav = Join-Path $OutDir "$id.wav"
  $s.SetOutputToWaveFile($wav, $fmt)
  $c = New-Object L7ACollector; $c.Hook($s, $text)
  $s.Speak($text); $s.SetOutputToNull(); $s.Dispose()
  $json = '{"id":"' + $id + '","text":"' + ($text -replace '"','\"') + '","voice":"Microsoft Elsa Desktop (SAPI, it-IT)","timing_source":"engine:SAPI","sampleRate":16000,' +
    '"phonemes":[' + ($c.Ph -join ',') + '],"visemes_sapi":[' + ($c.Vi -join ',') + '],"words":[' + ($c.Wo -join ',') + ']}'
  [IO.File]::WriteAllText((Join-Path $OutDir "$id.sapi.json"), $json, (New-Object Text.UTF8Encoding $false))
  "{0}: {1} fonemi, {2} visemi, {3} parole" -f $id, $c.Ph.Count, $c.Vi.Count, $c.Wo.Count
}
