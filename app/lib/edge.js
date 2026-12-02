// Microsoft Edge: domar (desligar o que irrita) ou remover de vez, preservando o WebView2
// (vários apps — Teams, Widgets, launchers — dependem do runtime WebView2, não do navegador Edge).
const { psJson, psStream, inject } = require('./ps');

const BROWSERS = [
  ['Google Chrome', '%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe', '%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe'],
  ['Mozilla Firefox', '%ProgramFiles%\\Mozilla Firefox\\firefox.exe', '%ProgramFiles(x86)%\\Mozilla Firefox\\firefox.exe'],
  ['Brave', '%ProgramFiles%\\BraveSoftware\\Brave-Browser\\Application\\brave.exe', '%LocalAppData%\\BraveSoftware\\Brave-Browser\\Application\\brave.exe'],
  ['Opera', '%LocalAppData%\\Programs\\Opera\\opera.exe', '%LocalAppData%\\Programs\\Opera GX\\opera.exe'],
  ['Vivaldi', '%LocalAppData%\\Vivaldi\\Application\\vivaldi.exe', '%ProgramFiles%\\Vivaldi\\Application\\vivaldi.exe'],
  ['LibreWolf', '%ProgramFiles%\\LibreWolf\\librewolf.exe'],
  ['Zen Browser', '%ProgramFiles%\\Zen Browser\\zen.exe'],
  ['Floorp', '%ProgramFiles%\\Ablaze Floorp\\floorp.exe'],
];

async function status() {
  return psJson(`$b=${inject(BROWSERS)}
$roots=@("\${env:ProgramFiles(x86)}\\Microsoft\\Edge\\Application","$env:ProgramFiles\\Microsoft\\Edge\\Application")
$exe=$roots | ForEach-Object { Join-Path $_ 'msedge.exe' } | Where-Object { Test-Path $_ } | Select-Object -First 1
$ver=''; if($exe){ try { $ver=(Get-Item $exe).VersionInfo.ProductVersion } catch {} }
$wv=@("\${env:ProgramFiles(x86)}\\Microsoft\\EdgeWebView\\Application","$env:ProgramFiles\\Microsoft\\EdgeWebView\\Application") | Where-Object { Test-Path $_ } | Select-Object -First 1
$others=@(); foreach($x in $b){ foreach($p in ($x | Select-Object -Skip 1)){ $e=[Environment]::ExpandEnvironmentVariables($p); if(Test-Path $e){ $others+=$x[0]; break } } }
$prog=''; try { $prog=(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\Shell\\Associations\\UrlAssociations\\https\\UserChoice' -ErrorAction Stop).ProgId } catch {}
$blk=$null; try { $blk=(Get-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\EdgeUpdate' -Name 'Install{56EB18F8-B008-4CBD-B6D2-8C97FE7E9062}' -ErrorAction Stop).'Install{56EB18F8-B008-4CBD-B6D2-8C97FE7E9062}' } catch {}
$procs=@(Get-Process msedge -ErrorAction SilentlyContinue).Count
[pscustomobject]@{installed=[bool]$exe;exe=[string]$exe;version=[string]$ver;webview2=[bool]$wv;others=@($others);defaultProg=[string]$prog;blocked=($blk -eq 0);procs=$procs} | ConvertTo-Json -Compress`, { label: 'examinando o Microsoft Edge', fast: true });
}

const REMOVE = `
$ErrorActionPreference='Continue'
Write-Output '> fechando o Edge e o atualizador...'
Get-Process msedge,MicrosoftEdgeUpdate,msedgewebview2 -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -ne 'msedgewebview2' } | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 800
Write-Output '> liberando a desinstalação (EdgeUpdateDev\\AllowUninstall)...'
foreach($k in 'HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\EdgeUpdateDev','HKLM:\\SOFTWARE\\Microsoft\\EdgeUpdateDev'){ New-Item $k -Force | Out-Null; New-ItemProperty $k -Name AllowUninstall -Value 1 -PropertyType DWord -Force | Out-Null }
$sa="$env:SystemRoot\\SystemApps\\Microsoft.MicrosoftEdge_8wekyb3d8bbwe"; $made=$false
if(-not (Test-Path "$sa\\MicrosoftEdge.exe")){ try { New-Item -ItemType Directory $sa -Force | Out-Null; New-Item -ItemType File "$sa\\MicrosoftEdge.exe" -Force | Out-Null; $made=$true } catch {} }
$roots=@("\${env:ProgramFiles(x86)}\\Microsoft\\Edge\\Application","$env:ProgramFiles\\Microsoft\\Edge\\Application")
$setups=@(); foreach($r in $roots){ if(Test-Path $r){ $setups+=@(Get-ChildItem $r -Recurse -Filter setup.exe -ErrorAction SilentlyContinue | Where-Object { $_.FullName -match '\\\\Installer\\\\setup\\.exe$' }) } }
if(-not $setups.Count){ Write-Output '! instalador do Edge não encontrado.' }
foreach($s in $setups){ Write-Output ("> desinstalando: " + $s.FullName)
  try { $p=Start-Process $s.FullName -ArgumentList '--uninstall','--system-level','--verbose-logging','--force-uninstall' -Wait -PassThru -WindowStyle Hidden; Write-Output ("  código de saída: " + $p.ExitCode) } catch { Write-Output ("  falhou: " + $_.Exception.Message) } }
Write-Output '> removendo o pacote Appx do Edge (se existir)...'
foreach($p in @(Get-AppxPackage -AllUsers -Name 'Microsoft.MicrosoftEdge.Stable' -ErrorAction SilentlyContinue)){ try { Remove-AppxPackage -Package $p.PackageFullName -AllUsers -ErrorAction Stop; Write-Output '  pacote removido' } catch { Write-Output ('  ' + $_.Exception.Message) } }
if($made){ Remove-Item "$sa\\MicrosoftEdge.exe" -Force -ErrorAction SilentlyContinue }
Write-Output '> impedindo a reinstalação automática (o WebView2 continua liberado)...'
$k='HKLM:\\SOFTWARE\\Microsoft\\EdgeUpdate'; New-Item $k -Force | Out-Null; New-ItemProperty $k -Name DoNotUpdateToEdgeWithChromium -Value 1 -PropertyType DWord -Force | Out-Null
$p='HKLM:\\SOFTWARE\\Policies\\Microsoft\\EdgeUpdate'; New-Item $p -Force | Out-Null; New-ItemProperty $p -Name 'Install{56EB18F8-B008-4CBD-B6D2-8C97FE7E9062}' -Value 0 -PropertyType DWord -Force | Out-Null
Write-Output '> apagando atalhos que sobraram...'
$l=@("$env:PUBLIC\\Desktop\\Microsoft Edge.lnk","$env:USERPROFILE\\Desktop\\Microsoft Edge.lnk","$env:ProgramData\\Microsoft\\Windows\\Start Menu\\Programs\\Microsoft Edge.lnk","$env:APPDATA\\Microsoft\\Internet Explorer\\Quick Launch\\User Pinned\\TaskBar\\Microsoft Edge.lnk","$env:APPDATA\\Microsoft\\Internet Explorer\\Quick Launch\\Microsoft Edge.lnk")
foreach($x in $l){ Remove-Item -LiteralPath $x -Force -ErrorAction SilentlyContinue }
$still=$roots | Where-Object { Test-Path (Join-Path $_ 'msedge.exe') }
if($still){ Write-Output '! o Edge continua instalado: o instalador da Microsoft recusou a remoção nesta versão do Windows.'; Write-Output '  Use "Domar o Edge" para desligar tudo que ele faz em segundo plano.'; exit 2 }
Write-Output '> MICROSOFT EDGE REMOVIDO. WebView2 preservado.'
exit 0`;

const REINSTALL = `
Write-Output '> liberando a instalação do Edge...'
Remove-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\EdgeUpdate' -Name 'Install{56EB18F8-B008-4CBD-B6D2-8C97FE7E9062}' -ErrorAction SilentlyContinue
Remove-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\EdgeUpdate' -Name DoNotUpdateToEdgeWithChromium -ErrorAction SilentlyContinue
Write-Output '> winget install Microsoft.Edge'
winget install --id Microsoft.Edge -e --accept-package-agreements --accept-source-agreements --disable-interactivity 2>&1 | ForEach-Object { Write-Output $_ }
exit $LASTEXITCODE`;

async function remove(onData) { return { code: await psStream(REMOVE, onData, { label: 'removendo o Microsoft Edge' }) }; }
async function reinstall(onData) { return { code: await psStream(REINSTALL, onData, { label: 'reinstalando o Microsoft Edge' }) }; }

module.exports = { status, remove, reinstall };
