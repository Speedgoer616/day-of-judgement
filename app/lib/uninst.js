// Desinstalação em massa e silenciosa, com a lógica do Bulk Crap Uninstaller (Apache-2.0):
// detecta o tipo de desinstalador (MSI, Inno Setup, NSIS ou o comando silencioso que o próprio programa
// registra) e roda um por vez, esperando cada um terminar. Sem modo silencioso, abre o desinstalador normal.
const { psJson, psStream, inject, arr } = require('./ps');

const DETECT = `function Exe($s){ if(-not $s){ return $null }; $s=$s.Trim(); if($s -match '^"([^"]+)"'){ return $Matches[1] }; if($s -match '^(.+?\\.exe)'){ return $Matches[1] }; return $null }
function Kind($e){
  if($e.msi -and $e.guid -match '^\\{[0-9A-Fa-f-]+\\}$'){ return @('msi',"msiexec.exe","/x $($e.guid) /qn /norestart") }
  if($e.un -match 'msiexec' -and $e.un -match '(\\{[0-9A-Fa-f-]+\\})'){ return @('msi',"msiexec.exe","/x $($Matches[1]) /qn /norestart") }
  if($e.quiet){ return @('quiet','cmd.exe',"/d /s /c \`"$($e.quiet)\`"") }
  $x=Exe $e.un
  if($x -and (Test-Path -LiteralPath $x)){
    $b=[IO.Path]::GetFileNameWithoutExtension($x)
    if($b -match '^unins\\d\\d\\d$' -and (Test-Path -LiteralPath ($x.Substring(0,$x.Length-3)+'dat'))){ return @('inno',$x,'/VERYSILENT /SUPPRESSMSGBOXES /NORESTART') }
    try { $fs=[IO.File]::OpenRead($x); $n=[Math]::Min($fs.Length,4MB); $buf=New-Object byte[] $n; [void]$fs.Read($buf,0,$n); $fs.Close(); if([Text.Encoding]::ASCII.GetString($buf).Contains('Nullsoft')){ return @('nsis',$x,"/S _?=$([IO.Path]::GetDirectoryName($x))") } } catch {}
  }
  return @('manual','cmd.exe',"/d /s /c \`"$($e.un)\`"")
}`;

async function analyze(entries) {
  return arr(await psJson(`${DETECT}
@(foreach($e in ${inject(entries)}){ $k=Kind $e; [pscustomobject]@{name=$e.name;kind=$k[0]} }) | ConvertTo-Json -Compress`, { timeout: 60000 }));
}

async function run(entries, onData) {
  let result = [];
  const code = await psStream(`${DETECT}
$res=@(); $i=0; $all=${inject(entries)}
foreach($e in $all){ $i++
  $k=Kind $e
  Write-Output ""; Write-Output "[$i/$($all.Count)] $($e.name)  ($($k[0]))"
  Write-Output "> $($k[1]) $($k[2])"
  try { $p=Start-Process -FilePath $k[1] -ArgumentList $k[2] -PassThru -WindowStyle Hidden -ErrorAction Stop; if(-not $p.WaitForExit(900000)){ Write-Output '! tempo esgotado (15 min), seguindo' } } catch { Write-Output "! $($_.Exception.Message)" }
  Start-Sleep -Milliseconds 800
  $gone = -not ($e.key -and (Test-Path -LiteralPath $e.key))
  if($k[0] -eq 'manual' -and -not $gone){ Write-Output '  desinstalador normal aberto - termine por ele' }
  Write-Output $(if($gone){ '  ✓ removido' } else { '  × ainda instalado' })
  $res+=[pscustomobject]@{name=$e.name;kind=$k[0];gone=$gone}
}
Write-Output ('@@RESULT@@' + (ConvertTo-Json @($res) -Compress))`, (d) => {
    const m = d.match(/@@RESULT@@(.*)/);
    if (m) { try { result = arr(JSON.parse(m[1])); } catch {} d = d.replace(/@@RESULT@@.*/, ''); }
    if (d) onData(d);
  }, { label: 'desinstalação em massa (' + entries.length + ')' });
  return { code, result };
}

module.exports = { analyze, run };
