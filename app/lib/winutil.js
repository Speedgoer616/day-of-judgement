// Funções do WinUtil (Chris Titus Tech, licença MIT) distribuídas pelas cartas.
const { ps, psJson, psStream, inject, arr } = require('./ps');
const D = require('./winutil-data.json');

const PRELUDE = `
function Invoke-WinUtilExplorerUpdate { param([string]$action='refresh')
  if($action -eq 'restart'){ taskkill.exe /F /IM explorer.exe | Out-Null; Start-Process explorer.exe }
  else { if(-not ([System.Management.Automation.PSTypeName]'DojWin32').Type){ Add-Type 'using System;using System.Runtime.InteropServices;public class DojWin32{[DllImport("user32.dll",CharSet=CharSet.Auto)]public static extern IntPtr SendMessageTimeout(IntPtr h,uint m,IntPtr w,string l,uint f,uint t,out IntPtr r);}' }
    $r=[IntPtr]::Zero; [void][DojWin32]::SendMessageTimeout([IntPtr]0xffff,0x1A,[IntPtr]::Zero,'ImmersiveColorSet',2,100,[ref]$r) } }
function Write-WinUtilLog { param($Component='WinUtil',$Message='',$Level='Info') Write-Output "[$Component] $Message" }
${D.helpers}
function Set-DojReg($o, $useOrig) { $v = if($useOrig){ $o.o } else { $o.v }
  if($null -eq $v){ Remove-ItemProperty -LiteralPath $o.k -Name $o.n -ErrorAction SilentlyContinue; return }
  if(-not (Test-Path -LiteralPath $o.k)){ New-Item -Path $o.k -Force | Out-Null }
  if($o.t -eq 'DWord'){ $n=[int64]$v; if($n -gt 2147483647){ $n-=4294967296 }; $val=[int]$n } elseif($o.t -eq 'QWord'){ $val=[int64]$v } else { $val=[string]$v }
  New-ItemProperty -LiteralPath $o.k -Name $o.n -Value $val -PropertyType $o.t -Force | Out-Null }
`;

function listTweaks() { return D.tweaks.map(({ run, undo, ...t }) => ({ ...t, hasRun: !!run, hasUndo: !!undo || t.reg.some(r => r.o !== undefined) || t.svc.length > 0 })); }

async function tweakState() {
  const reads = [], svcs = new Set();
  D.tweaks.forEach(t => { t.reg.forEach(r => reads.push({ k: r.k, n: r.n })); t.svc.forEach(s => svcs.add(s.n)); });
  const r = await psJson(`$rd=${inject(reads)}; $sv=${inject([...svcs])}
$a=New-Object System.Collections.ArrayList; foreach($o in $rd){ $v=$null; try { $v=(Get-ItemProperty -LiteralPath $o.k -Name $o.n -ErrorAction Stop).($o.n) } catch {}; [void]$a.Add($v) }
$s=@{}; foreach($n in $sv){ $x=Get-Service -Name $n -ErrorAction SilentlyContinue; if($x){ $s[$n]=[string]$x.StartType } }
[pscustomobject]@{reg=@($a);svc=$s} | ConvertTo-Json -Depth 4 -Compress`, { label: 'lendo estado dos ajustes do WinUtil', fast: true });
  let i = 0; const st = {};
  const svcState = r.svc || {};
  for (const t of D.tweaks) {
    const vals = t.reg.map(() => r.reg[i++]);
    if (!t.reg.length && !t.svc.length) { st[t.id] = null; continue; }
    const regOk = t.reg.every((o, j) => o.v === null ? (vals[j] === null || vals[j] === undefined) : (vals[j] !== null && vals[j] !== undefined && String(o.t === 'DWord' ? (Number(vals[j]) >>> 0) : vals[j]) === String(o.t === 'DWord' ? (Number(o.v) >>> 0) : o.v)));
    const svcOk = t.svc.every(s => !svcState[s.n] || svcState[s.n].toLowerCase().startsWith(String(s.t).toLowerCase().replace('automaticdelayedstart', 'automatic')));
    st[t.id] = regOk && svcOk;
  }
  return st;
}

function tweakScript(id, undo) {
  const t = D.tweaks.find(x => x.id === id); if (!t) throw new Error('Ajuste desconhecido');
  const svcLines = t.svc.map(s => { const m = undo ? s.o : s.t; if (!m) return ''; const mode = /delayed/i.test(m) ? 'Automatic' : m; return `try { Set-Service -Name '${s.n}' -StartupType ${mode} -ErrorAction Stop } catch { Write-Output "serviço ${s.n}: $($_.Exception.Message)" }`; }).join('\n');
  return `${PRELUDE}
$ops=${inject(t.reg)}; foreach($o in $ops){ try { Set-DojReg $o ${undo ? '$true' : '$false'} } catch { Write-Output ("registro " + $o.n + ": " + $_.Exception.Message) } }
${svcLines}
${undo ? t.undo : t.run}
Write-Output '> concluído.'`;
}
async function tweakApply(id, undo, onData) { const code = await psStream(tweakScript(id, undo), onData, { label: `WinUtil: ${undo ? 'desfazendo' : 'aplicando'} ${id}` }); return { code }; }

// ---------- recursos do Windows e painéis ----------
function features(lang = 'pt') { const T = require('./catalog-text.json'); return D.features.map(({ run, ...f }) => { const t = lang !== 'en' && T['f:' + f.id] && T['f:' + f.id][lang]; return t ? { ...f, title: t[0], desc: t[1] } : f; }); }
async function featureRun(id, onData) {
  const f = D.features.find(x => x.id === id); if (!f) throw new Error('Recurso desconhecido');
  if (f.cat === 'Legacy Windows Panels') {
    const cmd = f.run.trim();
    return { code: await psStream(/^Start-Process/i.test(cmd) ? cmd : `Start-Process '${cmd.replace(/'/g, "''")}'`, onData, { label: 'abrindo ' + f.title }) };
  }
  const script = `${PRELUDE}
foreach($n in ${inject(f.feat)}){ Write-Output "> habilitando $n..."; try { Enable-WindowsOptionalFeature -Online -FeatureName $n -All -NoRestart -ErrorAction Stop | Out-Null; Write-Output "  ok" } catch { Write-Output ("  falhou: " + $_.Exception.Message) } }
${f.run}
Write-Output '> pronto. Alguns recursos só funcionam depois de reiniciar.'`;
  return { code: await psStream(script, onData, { label: 'WinUtil recurso: ' + f.title }) };
}

// ---------- DNS ----------
function dnsList() { return D.dns; }
async function dnsCurrent() {
  return arr(await psJson(`@(Get-NetAdapter | Where-Object Status -eq 'Up' | ForEach-Object { $d=(Get-DnsClientServerAddress -InterfaceIndex $_.ifIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue).ServerAddresses; [pscustomobject]@{name=$_.Name;desc=$_.InterfaceDescription;dns=@($d)} }) | ConvertTo-Json -Depth 3 -Compress`, { label: 'lendo DNS atual' }));
}
async function dnsSet(name, onData) {
  const p = D.dns[name];
  const script = name === 'DHCP' || !p ? `Get-NetAdapter | Where-Object Status -eq 'Up' | ForEach-Object { Set-DnsClientServerAddress -InterfaceIndex $_.ifIndex -ResetServerAddresses; Write-Output ("> " + $_.Name + ": DNS automático (DHCP)") }; ipconfig /flushdns | Out-Null`
    : `$p=${inject(p)}; Get-NetAdapter | Where-Object Status -eq 'Up' | ForEach-Object { $s=@($p.Primary,$p.Secondary); if($p.Primary6){ $s+=@($p.Primary6,$p.Secondary6) }; try { Set-DnsClientServerAddress -InterfaceIndex $_.ifIndex -ServerAddresses $s -ErrorAction Stop; Write-Output ("> " + $_.Name + ": " + ($s -join ', ')) } catch { Write-Output ("> " + $_.Name + ": " + $_.Exception.Message) } }; ipconfig /flushdns | Out-Null`;
  return { code: await psStream(script, onData, { label: 'DNS -> ' + name }) };
}

// ---------- Windows Update (política do WinUtil) ----------
async function updatesPolicy(mode, onData) {
  const security = `$wu='HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsUpdate'; $au="$wu\\AU"
foreach($k in $wu,$au,'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\Device Metadata','HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DriverSearching'){ if(-not (Test-Path $k)){ New-Item -Path $k -Force | Out-Null } }
Set-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\Device Metadata' -Name PreventDeviceMetadataFromNetwork -Type DWord -Value 1
Set-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DriverSearching' -Name DontPromptForWindowsUpdate -Type DWord -Value 1
Set-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DriverSearching' -Name DontSearchWindowsUpdate -Type DWord -Value 1
Set-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DriverSearching' -Name DriverUpdateWizardWuSearchEnabled -Type DWord -Value 0
Set-ItemProperty $wu -Name ExcludeWUDriversInQualityUpdate -Type DWord -Value 1
Set-ItemProperty $wu -Name DeferFeatureUpdates -Type DWord -Value 1; Set-ItemProperty $wu -Name DeferFeatureUpdatesPeriodInDays -Type DWord -Value 365
Set-ItemProperty $wu -Name DeferQualityUpdates -Type DWord -Value 1; Set-ItemProperty $wu -Name DeferQualityUpdatesPeriodInDays -Type DWord -Value 4
Set-ItemProperty $au -Name NoAutoRebootWithLoggedOnUsers -Type DWord -Value 1; Set-ItemProperty $au -Name AUPowerManagement -Type DWord -Value 0
Write-Output '> política "só segurança" aplicada: drivers fora do Windows Update, recursos adiados 365 dias, qualidade 4 dias, sem reinício automático com você logado.'`;
  const def = `$list=@(@{p='HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsUpdate\\AU';n=@('NoAutoUpdate','AUOptions','NoAutoRebootWithLoggedOnUsers','AUPowerManagement')},@{p='HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsUpdate';n=@('ExcludeWUDriversInQualityUpdate','DeferFeatureUpdates','DeferFeatureUpdatesPeriodInDays','DeferQualityUpdates','DeferQualityUpdatesPeriodInDays')},@{p='HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\Device Metadata';n=@('PreventDeviceMetadataFromNetwork')},@{p='HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DriverSearching';n=@('DontPromptForWindowsUpdate','DontSearchWindowsUpdate','DriverUpdateWizardWuSearchEnabled')})
foreach($e in $list){ foreach($n in $e.n){ Remove-ItemProperty -Path $e.p -Name $n -ErrorAction SilentlyContinue } }
Write-Output '> Windows Update de volta ao padrão.'`;
  const reset = `Write-Output '> parando serviços...'; Stop-Service wuauserv,bits,cryptsvc,msiserver -Force -ErrorAction SilentlyContinue
$sd=Join-Path $env:SystemRoot 'SoftwareDistribution'; $cr=Join-Path $env:SystemRoot 'System32\\catroot2'; $ts=Get-Date -Format yyyyMMddHHmmss
foreach($p in $sd,$cr){ if(Test-Path $p){ try { Rename-Item $p ((Split-Path $p -Leaf)+'.old_'+$ts) -ErrorAction Stop; Write-Output "> $p renomeada (backup)" } catch { Write-Output ("> não foi possível renomear " + $p + ": " + $_.Exception.Message) } } }
netsh winhttp reset proxy | Out-Null
Start-Service cryptsvc,bits,wuauserv,msiserver -ErrorAction SilentlyContinue
Write-Output '> Windows Update resetado. Reinicie o PC e procure atualizações de novo. As pastas .old podem ser apagadas depois.'`;
  const ntp = `w32tm /config /manualpeerlist:"pool.ntp.org,0x8" /syncfromflags:manual /update | Out-String | Write-Output; Restart-Service w32time -ErrorAction SilentlyContinue; w32tm /resync | Out-String | Write-Output`;
  const S = { security, default: def, reset, ntp }[mode];
  if (!S) throw new Error('Modo desconhecido');
  return { code: await psStream(S, onData, { label: 'Windows Update: ' + mode }) };
}

function apps(lang = 'en') { if (lang === 'en') return D.apps; const T = require('./winutil-apps-i18n.json'); return D.apps.map(a => ({ ...a, desc: (T.desc[a.id] && T.desc[a.id][lang]) || a.desc, catLabel: (T.cat[a.cat] && T.cat[a.cat][lang]) || a.cat })); }
function presets() { return D.presets; }

module.exports = { listTweaks, tweakState, tweakApply, features, featureRun, dnsList, dnsCurrent, dnsSet, updatesPolicy, apps, presets };
