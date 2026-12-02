// Integração com o Windows via PowerShell.
const { ps, psJson, psStream, stream, run, inject, arr } = require('./ps');
const { SERVICES, TWEAKS, TASKS } = require('./defs');
const os = require('os');

async function isAdmin() {
  if (process.platform !== 'win32') return false;
  const r = await run('net', ['session'], { timeout: 8000 });
  return r.code === 0;
}

async function info() {
  return psJson(`
$os=Get-CimInstance Win32_OperatingSystem; $cs=Get-CimInstance Win32_ComputerSystem; $cpu=Get-CimInstance Win32_Processor|Select-Object -First 1
$gpu=@(Get-CimInstance Win32_VideoController | ForEach-Object { $_.Name })
$disks=@(Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' | ForEach-Object { [pscustomobject]@{id=$_.DeviceID;label=$_.VolumeName;size=[double]$_.Size;free=[double]$_.FreeSpace;fs=$_.FileSystem} })
$phys=@(); try { $phys=@(Get-PhysicalDisk | ForEach-Object { [pscustomobject]@{name=$_.FriendlyName;type=[string]$_.MediaType;bus=[string]$_.BusType;size=[double]$_.Size;health=[string]$_.HealthStatus} }) } catch {}
[pscustomobject]@{os=$os.Caption;build=$os.BuildNumber;ver=$os.Version;host=$env:COMPUTERNAME;user=$env:USERNAME;boot=$os.LastBootUpTime.ToString('o');cpu=$cpu.Name.Trim();cores=$cpu.NumberOfCores;threads=$cpu.NumberOfLogicalProcessors;ram=[double]$cs.TotalPhysicalMemory;gpu=$gpu;disks=$disks;phys=$phys;model=("$($cs.Manufacturer) $($cs.Model)").Trim()} | ConvertTo-Json -Depth 4 -Compress`, { label: 'coletando informações do sistema' });
}

async function disks() {
  return arr(await psJson(`@(Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' | ForEach-Object { [pscustomobject]@{id=$_.DeviceID;label=$_.VolumeName;size=[double]$_.Size;free=[double]$_.FreeSpace} }) | ConvertTo-Json -Compress`, { fast: true }));
}

// ---------- RAM (inspirado no Mem Reduct) ----------
async function memStatus() {
  return psJson(`$m=Get-CimInstance Win32_PerfRawData_PerfOS_Memory; $o=Get-CimInstance Win32_OperatingSystem
[pscustomobject]@{total=[double]$o.TotalVisibleMemorySize*1024;avail=[double]$o.FreePhysicalMemory*1024;standby=[double]($m.StandbyCacheCoreBytes+$m.StandbyCacheNormalPriorityBytes+$m.StandbyCacheReserveBytes);modified=[double]$m.ModifiedPageListBytes;cache=[double]$m.CacheBytes;commit=[double]$m.CommittedBytes;commitLimit=[double]$m.CommitLimit;free=[double]$m.FreeAndZeroPageListBytes;compressed=[double]$m.PoolPagedBytes} | ConvertTo-Json -Compress`, { fast: true });
}

const MEM_CS = `
using System; using System.Runtime.InteropServices;
public static class DojMem {
  [DllImport("ntdll.dll")] static extern int NtSetSystemInformation(int c, IntPtr i, int l);
  [DllImport("advapi32.dll", SetLastError=true)] static extern bool OpenProcessToken(IntPtr h, uint a, out IntPtr t);
  [DllImport("advapi32.dll", SetLastError=true, CharSet=CharSet.Unicode)] static extern bool LookupPrivilegeValue(string s, string n, out long l);
  [DllImport("advapi32.dll", SetLastError=true)] static extern bool AdjustTokenPrivileges(IntPtr t, bool d, ref TP n, int l, IntPtr p, IntPtr r);
  [DllImport("kernel32.dll")] static extern IntPtr GetCurrentProcess();
  [DllImport("kernel32.dll", SetLastError=true)] static extern bool SetSystemFileCacheSize(IntPtr a, IntPtr b, int f);
  [StructLayout(LayoutKind.Sequential, Pack=4)] struct TP { public int Count; public long Luid; public int Attr; }
  public static bool Priv(string n){ IntPtr t; if(!OpenProcessToken(GetCurrentProcess(),0x28,out t)) return false; TP p=new TP(); p.Count=1; p.Attr=2; if(!LookupPrivilegeValue(null,n,out p.Luid)) return false; bool ok=AdjustTokenPrivileges(t,false,ref p,0,IntPtr.Zero,IntPtr.Zero); return ok && Marshal.GetLastWin32Error()==0; }
  public static int Cmd(int c){ IntPtr p=Marshal.AllocHGlobal(4); Marshal.WriteInt32(p,c); int r=NtSetSystemInformation(80,p,4); Marshal.FreeHGlobal(p); return r; }
  public static int Combine(){ int sz=IntPtr.Size==8?24:12; IntPtr p=Marshal.AllocHGlobal(sz); for(int i=0;i<sz;i++) Marshal.WriteByte(p,i,0); int r=NtSetSystemInformation(130,p,sz); Marshal.FreeHGlobal(p); return r; }
  public static bool FileCache(){ return SetSystemFileCacheSize(new IntPtr(-1), new IntPtr(-1), 0); }
}`;

async function memClean(flags) {
  const f = inject(flags);
  return psJson(`
Add-Type -TypeDefinition @'
${MEM_CS}
'@
$f=${f}; $r=[ordered]@{}
[void][DojMem]::Priv('SeProfileSingleProcessPrivilege'); [void][DojMem]::Priv('SeIncreaseQuotaPrivilege')
if($f -contains 'ws'){ $r.ws=[DojMem]::Cmd(2) }
if($f -contains 'filecache'){ $r.filecache=[DojMem]::FileCache() }
if($f -contains 'modified'){ $r.modified=[DojMem]::Cmd(3) }
if($f -contains 'lowstandby'){ $r.lowstandby=[DojMem]::Cmd(5) }
if($f -contains 'standby'){ $r.standby=[DojMem]::Cmd(4) }
if($f -contains 'combine'){ try { $r.combine=[DojMem]::Combine() } catch { $r.combine=-1 } }
[pscustomobject]$r | ConvertTo-Json -Compress`, { label: 'purificando memória: ' + flags.join(', '), timeout: 90000 });
}

// ---------- Processos ----------
async function processes() {
  return arr(await psJson(`$c=@{}; try { Get-CimInstance Win32_PerfFormattedData_PerfProc_Process | ForEach-Object { $c[[int]$_.IDProcess]=[double]$_.PercentProcessorTime } } catch {}
@(Get-Process | ForEach-Object { $p=$null; try { $p=$_.Path } catch {}; $d=$null; try { $d=$_.Description } catch {}
[pscustomobject]@{pid=$_.Id;name=$_.ProcessName;mem=[double]$_.WorkingSet64;priv=[double]$_.PrivateMemorySize64;cpu=[double]$c[$_.Id];title=$_.MainWindowTitle;path=$p;desc=$d} }) | ConvertTo-Json -Compress`, { timeout: 60000, fast: true }));
}
async function kill(pids) {
  return ps(`$ids=${inject(pids)}; $ok=0; foreach($i in $ids){ try { Stop-Process -Id ([int]$i) -Force -ErrorAction Stop; $ok++ } catch {} }; $ok`, { label: 'finalizando ' + pids.length + ' processo(s)' });
}

// ---------- Inicialização ----------
async function startupList() {
  return arr(await psJson(`
function St($h,$s,$n){ try { $v=(Get-ItemProperty -Path "$h\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\$s" -Name $n -ErrorAction Stop).$n; return -not ($v[0] -band 1) } catch { return $true } }
$res=@()
$keys=@(@{h='HKCU:';p='Software\\Microsoft\\Windows\\CurrentVersion\\Run';a='Run';s='Usuário'},@{h='HKLM:';p='SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run';a='Run';s='Todos'},@{h='HKLM:';p='SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Run';a='Run32';s='Todos (32 bits)'})
foreach($k in $keys){ $path="$($k.h)\\$($k.p)"; if(Test-Path $path){ $it=Get-Item $path; foreach($n in $it.GetValueNames()){ if($n -eq ''){continue}; $res+=[pscustomobject]@{name=$n;cmd=[string]$it.GetValue($n);type='reg';hive=$k.h;approved=$k.a;scope=$k.s;enabled=(St $k.h $k.a $n)} } } }
$fs=@(@{p=[Environment]::GetFolderPath('Startup');h='HKCU:';s='Usuário'},@{p=[Environment]::GetFolderPath('CommonStartup');h='HKLM:';s='Todos'})
foreach($f in $fs){ if($f.p -and (Test-Path $f.p)){ Get-ChildItem -LiteralPath $f.p -File | Where-Object { $_.Name -ne 'desktop.ini' } | ForEach-Object { $res+=[pscustomobject]@{name=$_.Name;cmd=$_.FullName;type='folder';hive=$f.h;approved='StartupFolder';scope=$f.s;enabled=(St $f.h 'StartupFolder' $_.Name)} } } }
@($res) | ConvertTo-Json -Compress`, { label: 'caçando programas de inicialização', fast: true }));
}
async function startupSet(e, enabled) {
  return ps(`$e=${inject({ hive: e.hive, approved: e.approved, name: e.name, enabled })}
$p="$($e.hive)\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\$($e.approved)"
if(-not (Test-Path $p)){ New-Item -Path $p -Force | Out-Null }
if($e.enabled){ $b=[byte[]](2,0,0,0,0,0,0,0,0,0,0,0) } else { $b=[byte[]](@(3,0,0,0)+[BitConverter]::GetBytes((Get-Date).ToFileTime())) }
New-ItemProperty -Path $p -Name $e.name -Value $b -PropertyType Binary -Force | Out-Null; 'ok'`, { label: `${enabled ? 'liberando' : 'aprisionando'} inicialização: ${e.name}` });
}

// ---------- Programas instalados ----------
async function apps() {
  return arr(await psJson(`$paths='HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*'
@(Get-ItemProperty $paths -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -and $_.SystemComponent -ne 1 -and -not $_.ParentKeyName -and ($_.UninstallString -or $_.QuietUninstallString) } | ForEach-Object { [pscustomobject]@{name=[string]$_.DisplayName;pub=[string]$_.Publisher;ver=[string]$_.DisplayVersion;size=[double]$_.EstimatedSize*1024;date=[string]$_.InstallDate;un=[string]$_.UninstallString;loc=[string]$_.InstallLocation} } | Sort-Object name -Unique) | ConvertTo-Json -Compress`, { label: 'listando estranhos (programas instalados)' }));
}
async function storeApps() {
  return arr(await psJson(`@(Get-AppxPackage -PackageTypeFilter Main | Where-Object { $_.SignatureKind -eq 'Store' -and -not $_.IsFramework -and -not $_.NonRemovable } | ForEach-Object { [pscustomobject]@{id=$_.PackageFullName;name=$_.Name;ver=[string]$_.Version;loc=[string]$_.InstallLocation} }) | ConvertTo-Json -Compress`, { label: 'listando apps da Store' }));
}
async function removeStoreApp(id) {
  return ps(`Remove-AppxPackage -Package ${inject(id)} -ErrorAction Stop; 'ok'`, { label: 'removendo app da Store: ' + id, timeout: 180000 });
}
function uninstall(un) {
  const { spawn } = require('child_process');
  let cmd = un.trim();
  if (/msiexec/i.test(cmd)) cmd = cmd.replace(/\s\/I(\{)/i, ' /X$1');
  const p = spawn('cmd.exe', ['/d', '/s', '/c', `"${cmd}"`], { detached: true, windowsVerbatimArguments: true, stdio: 'ignore' });
  p.unref();
  return true;
}

// ---------- Serviços ----------
async function services() {
  const st = arr(await psJson(`$r=@(); foreach($n in ${inject(SERVICES.map(s => s.name))}){ $s=Get-Service -Name $n -ErrorAction SilentlyContinue; if($s){ $r+=[pscustomobject]@{name=$n;display=$s.DisplayName;status=[string]$s.Status;start=[string]$s.StartType} } }; @($r) | ConvertTo-Json -Compress`, { label: 'verificando serviços', fast: true }));
  return SERVICES.map(d => ({ ...d, ...(st.find(s => s.name === d.name) || { missing: true }) })).filter(s => !s.missing);
}
async function serviceSet(name, mode) {
  const sc = { Disabled: 'disabled', Manual: 'demand', Automatic: 'auto' }[mode];
  return ps(`$a=${inject({ name, mode, sc })}
if($a.mode -eq 'Disabled'){ Stop-Service -Name $a.name -Force -ErrorAction SilentlyContinue }
try { Set-Service -Name $a.name -StartupType $a.mode -ErrorAction Stop } catch { & sc.exe config $a.name start= $a.sc | Out-Null }
if($a.mode -eq 'Automatic'){ Start-Service -Name $a.name -ErrorAction SilentlyContinue }
[string](Get-Service -Name $a.name).StartType`, { label: `serviço ${name} -> ${mode}` });
}

// ---------- Ajustes de registro ----------
const u32 = v => (typeof v === 'number' ? v >>> 0 : v);
const same = (a, b) => {
  if (Array.isArray(b)) return Array.isArray(a) && a.length === b.length && a.every((x, i) => x === b[i]);
  if (typeof b === 'number') return a !== null && a !== undefined && u32(Number(a)) === u32(b);
  return a !== null && a !== undefined && String(a) === String(b);
};

async function tweaks(card) {
  const list = Array.isArray(card) ? TWEAKS.filter(t => card.includes(t.id)) : TWEAKS.filter(t => t.card === card);
  const psOnes = list.filter(t => t.statePs);
  const psState = {};
  if (psOnes.length) {
    const r = await psJson(`$r=[ordered]@{}; ${psOnes.map(t => `try { $r['${t.id}']=[bool](& { ${t.statePs} }) } catch { $r['${t.id}']=$false }`).join('; ')}; [pscustomobject]$r | ConvertTo-Json -Compress`, { fast: true }).catch(() => ({}));
    Object.assign(psState, r || {});
  }
  const reads = list.filter(t => !t.statePs).flatMap(t => (t.stateOps || t.ops).map(o => ({ k: o.k, n: o.n })));
  const vals = arr(await psJson(`$r=@(); foreach($o in ${inject(reads)}){ $v=$null; try { $v=(Get-ItemProperty -Path $o.k -Name $o.n -ErrorAction Stop).($o.n) } catch {}; if($v -is [byte[]]){ $v=@($v | ForEach-Object { [int]$_ }) }; $r+=[pscustomobject]@{k=$o.k;n=$o.n;v=$v} }; ConvertTo-Json -InputObject @($r) -Depth 4 -Compress`, { label: 'lendo ajustes', fast: true }));
  let i = 0;
  return list.map(t => {
    if (t.statePs) return { id: t.id, name: t.name, desc: t.desc, risk: t.risk, reboot: !!t.reboot, on: !!psState[t.id] };
    const ops = t.stateOps || t.ops;
    const cur = ops.map(() => vals[i++]);
    const on = ops.every((o, j) => same(cur[j] && cur[j].v, o.v));
    return { id: t.id, name: t.name, desc: t.desc, risk: t.risk, reboot: !!t.reboot, on };
  });
}

async function tweakSet(id, on) {
  const t = TWEAKS.find(x => x.id === id);
  if (!t) throw new Error('Ajuste desconhecido');
  if (t.onPs) return ps(on ? t.onPs : t.offPs, { label: `${on ? 'aplicando' : 'revertendo'}: ${t.name}` });
  if (t.onCmd) { const r = await run('cmd.exe', ['/c', on ? t.onCmd : t.offCmd]); return r.code === 0 ? 'ok' : r.out; }
  const ops = t.ops.map(o => {
    let v = on ? o.v : o.off;
    if (o.t === 'DWord' && typeof v === 'number' && v > 2147483647) v = v - 4294967296;
    return { k: o.k, n: o.n, t: o.t, v };
  });
  return ps(`foreach($o in ${inject(ops)}){
 if($null -eq $o.v){ Remove-ItemProperty -Path $o.k -Name $o.n -ErrorAction SilentlyContinue; continue }
 if(-not (Test-Path $o.k)){ New-Item -Path $o.k -Force | Out-Null }
 if($o.t -eq 'Binary'){ $val=[byte[]]@($o.v | ForEach-Object { [byte]$_ }) } elseif($o.t -eq 'DWord'){ $val=[int]$o.v } else { $val=[string]$o.v }
 New-ItemProperty -Path $o.k -Name $o.n -Value $val -PropertyType $o.t -Force | Out-Null }
'ok'`, { label: `${on ? 'aplicando' : 'revertendo'}: ${t.name}` });
}

// ---------- Plano de energia ----------
async function powerPlans() {
  return arr(await psJson(`@(powercfg /list | ForEach-Object { if($_ -match '([0-9a-fA-F-]{36})\\s+\\((.+)\\)'){ [pscustomobject]@{guid=$matches[1];name=$matches[2];active=($_ -match '\\*\\s*$')} } }) | ConvertTo-Json -Compress`, { label: 'lendo planos de energia', fast: true }));
}
async function powerSet(kind, guid) {
  const G = { balanced: '381b4222-f694-41f0-9685-ff5bb260df2e', high: '8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c', ultimate: 'e9a42b02-d5df-448d-aa00-03f14749eb61' };
  return ps(`$k=${inject({ kind, guid: guid || '', G })}
$list=powercfg /list | Out-String
if($k.guid){ $g=$k.guid } elseif($k.kind -eq 'ultimate'){
  $m=[regex]::Matches($list,'([0-9a-fA-F-]{36})\\s+\\((.+?)\\)') | Where-Object { $_.Groups[2].Value -match 'Ultimate|Máximo|Maximo|Desempenho M' } | Select-Object -First 1
  if($m){ $g=$m.Groups[1].Value } else { $o=powercfg -duplicatescheme $k.G.ultimate | Out-String; if($o -match '([0-9a-fA-F-]{36})'){ $g=$matches[1] } }
} elseif($k.kind -eq 'high'){ $g=$k.G.high; if($list -notmatch $g){ $o=powercfg -duplicatescheme $g | Out-String; if($o -match '([0-9a-fA-F-]{36})'){ $g=$matches[1] } } } else { $g=$k.G.balanced }
if(-not $g){ throw 'Plano não disponível neste PC (comum em notebooks com Modern Standby).' }
powercfg /setactive $g; if($LASTEXITCODE -ne 0){ throw 'Não foi possível ativar o plano.' }; 'ok'`, { label: 'plano de energia -> ' + (guid || kind) });
}

// ---------- Lixeira ----------
async function recycleList() {
  return arr(await psJson(`$sh=New-Object -ComObject Shell.Application; $rb=$sh.NameSpace(10)
@($rb.Items() | Select-Object -First 3000 | ForEach-Object { [pscustomobject]@{name=$_.Name;from=$rb.GetDetailsOf($_,1);date=$rb.GetDetailsOf($_,2);size=[double]$_.Size;path=$_.Path;dir=$_.IsFolder} }) | ConvertTo-Json -Compress`, { label: 'exumando a lixeira' }));
}
async function recycleEmpty() { return ps(`Clear-RecycleBin -Force -ErrorAction SilentlyContinue; 'ok'`, { label: 'esvaziando a lixeira', timeout: 300000 }); }
async function recycleAction(items, action) {
  return psJson(`$a=${inject({ items, action })}; $ok=0; $fail=0
foreach($it in $a.items){ try {
  $info=[IO.Path]::Combine([IO.Path]::GetDirectoryName($it.path), ([IO.Path]::GetFileName($it.path) -replace '^\\$R','$I'))
  if($a.action -eq 'restore'){ $dest=Join-Path $it.from $it.name; if(Test-Path -LiteralPath $dest){ $dest=Join-Path $it.from ("restaurado_"+$it.name) }; if(-not (Test-Path -LiteralPath $it.from)){ New-Item -ItemType Directory -Path $it.from -Force | Out-Null }; Move-Item -LiteralPath $it.path -Destination $dest -Force -ErrorAction Stop }
  else { Remove-Item -LiteralPath $it.path -Recurse -Force -ErrorAction Stop }
  Remove-Item -LiteralPath $info -Force -ErrorAction SilentlyContinue; $ok++ } catch { $fail++ } }
[pscustomobject]@{ok=$ok;fail=$fail} | ConvertTo-Json -Compress`, { label: (action === 'restore' ? 'desenterrando ' : 'destruindo ') + items.length + ' item(ns)' });
}

// ---------- Ponto de restauração ----------
async function restorePoint() {
  return ps(`try { Enable-ComputerRestore -Drive "$env:SystemDrive\\" -ErrorAction SilentlyContinue } catch {}
$k='HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\SystemRestore'
$old=(Get-ItemProperty $k -Name SystemRestorePointCreationFrequency -ErrorAction SilentlyContinue).SystemRestorePointCreationFrequency
New-ItemProperty $k -Name SystemRestorePointCreationFrequency -Value 0 -PropertyType DWord -Force | Out-Null
try { Checkpoint-Computer -Description 'Day of Judgement' -RestorePointType MODIFY_SETTINGS -ErrorAction Stop; $r='ok' } catch { $r='erro: '+$_.Exception.Message }
if($null -eq $old){ Remove-ItemProperty $k -Name SystemRestorePointCreationFrequency -ErrorAction SilentlyContinue } else { Set-ItemProperty $k -Name SystemRestorePointCreationFrequency -Value $old }
$r`, { label: 'criando ponto de restauração', timeout: 600000 });
}

// ---------- Comandos com saída ao vivo (rede, reparo, restos do sistema) ----------
const ACTIONS = {
  // THE WEB
  flushdns: { label: 'Limpar cache DNS', cmd: 'ipconfig /flushdns' },
  renew: { label: 'Renovar IP', cmd: 'ipconfig /release & ipconfig /renew' },
  winsock: { label: 'Resetar Winsock', cmd: 'netsh winsock reset', reboot: true },
  ipreset: { label: 'Resetar pilha TCP/IP', cmd: 'netsh int ip reset', reboot: true },
  ping: { label: 'Teste de ping', cmd: 'ping -n 6 1.1.1.1 & ping -n 6 8.8.8.8' },
  ipconfig: { label: 'Ver configuração de rede', cmd: 'ipconfig /all' },
  arp: { label: 'Limpar cache ARP', cmd: 'netsh interface ip delete arpcache' },
  // THE CORRUPTION
  sfc: { label: 'SFC /scannow', cmd: 'sfc /scannow' },
  dismcheck: { label: 'DISM ScanHealth', cmd: 'DISM /Online /Cleanup-Image /ScanHealth' },
  dismfix: { label: 'DISM RestoreHealth', cmd: 'DISM /Online /Cleanup-Image /RestoreHealth' },
  chkdsk: { label: 'CHKDSK online (somente leitura)', cmd: 'chkdsk %SystemDrive% /scan' },
  // THE DESOLATION
  analyze: { label: 'Analisar repositório de componentes', cmd: 'DISM /Online /Cleanup-Image /AnalyzeComponentStore' },
  compclean: { label: 'Limpar repositório de componentes', cmd: 'DISM /Online /Cleanup-Image /StartComponentCleanup' },
  shadow: { label: 'Espaço de pontos de restauração', cmd: 'vssadmin list shadowstorage' },
  wuclean: { label: 'Limpar cache do Windows Update', ps: `Write-Output '> parando serviços wuauserv e bits...'
Stop-Service wuauserv,bits -Force -ErrorAction SilentlyContinue
$d=Join-Path $env:SystemRoot 'SoftwareDistribution\\Download'; $ok=0; $fail=0; $bytes=0
Get-ChildItem -LiteralPath $d -Recurse -Force -File -ErrorAction SilentlyContinue | ForEach-Object { try { $s=$_.Length; Remove-Item -LiteralPath $_.FullName -Force -ErrorAction Stop; $ok++; $bytes+=$s } catch { $fail++ } }
Get-ChildItem -LiteralPath $d -Directory -Force -ErrorAction SilentlyContinue | ForEach-Object { Remove-Item -LiteralPath $_.FullName -Recurse -Force -ErrorAction SilentlyContinue }
Start-Service wuauserv,bits -ErrorAction SilentlyContinue
Write-Output ("> {0} arquivos removidos, {1:N1} MB liberados, {2} em uso mantidos." -f $ok, ($bytes/1MB), $fail)` },
  doclean: { label: 'Limpar cache de Otimização de Entrega', ps: `try { Delete-DeliveryOptimizationCache -Force -ErrorAction Stop; Write-Output '> cache de Otimização de Entrega apagado.' } catch { Write-Output ('> ' + $_.Exception.Message) }` },
  // THE FLESH — manutenção de disco
  trim: { label: 'TRIM no SSD', ps: `$d=$env:SystemDrive.TrimEnd(':'); Write-Output ('> enviando TRIM para a unidade ' + $d + ':'); Optimize-Volume -DriveLetter $d -ReTrim -Verbose 4>&1 | ForEach-Object { Write-Output $_ }` },
  defrag: { label: 'Analisar fragmentação', ps: `$d=$env:SystemDrive.TrimEnd(':'); Optimize-Volume -DriveLetter $d -Analyze -Verbose 4>&1 | ForEach-Object { Write-Output $_ }; Write-Output '> SSD não precisa de desfragmentação — o Windows só faz TRIM nele.'` },
  adapters: { label: 'Adaptadores de rede', ps: `Get-NetAdapter | Format-Table -AutoSize Name, InterfaceDescription, Status, LinkSpeed | Out-String -Width 200; Get-DnsClientServerAddress -AddressFamily IPv4 | Where-Object { $_.ServerAddresses } | Format-Table -AutoSize InterfaceAlias, ServerAddresses | Out-String -Width 200` },
};

async function action(id, onData) {
  const a = ACTIONS[id];
  if (!a) throw new Error('Ação desconhecida');
  onData(`\n$ ${a.cmd || a.label}\n`);
  const code = a.ps ? await psStream(a.ps, onData, { label: a.label }) : await stream(a.cmd, onData, { label: a.label });
  return { code, reboot: !!a.reboot };
}

// ---------- Tarefas agendadas (THE HUNT) ----------
async function tasks() {
  return arr(await psJson(`$cur=${inject(TASKS)}
@(Get-ScheduledTask -ErrorAction SilentlyContinue | Where-Object { ($cur -contains ($_.TaskPath + $_.TaskName)) -or ($_.TaskPath -notlike '\\Microsoft\\*' -and $_.TaskPath -ne '\\') -or ($_.TaskPath -eq '\\' ) } | ForEach-Object {
 $a=($_.Actions | Where-Object { $_.Execute } | Select-Object -First 1)
 [pscustomobject]@{path=$_.TaskPath;name=$_.TaskName;state=[string]$_.State;author=[string]$_.Author;exe=[string]$a.Execute;args=[string]$a.Arguments;telemetry=($cur -contains ($_.TaskPath + $_.TaskName))} }) | ConvertTo-Json -Compress`, { label: 'caçando tarefas agendadas', timeout: 90000 }));
}
async function taskSet(p, name, enabled) {
  return ps(`$a=${inject({ p, name, enabled })}; if($a.enabled){ Enable-ScheduledTask -TaskPath $a.p -TaskName $a.name -ErrorAction Stop | Out-Null } else { Disable-ScheduledTask -TaskPath $a.p -TaskName $a.name -ErrorAction Stop | Out-Null }; 'ok'`, { label: `${enabled ? 'liberando' : 'aprisionando'} tarefa ${name}` });
}

// ---------- winget (aliados open source) ----------
async function wingetInstall(id, onData) {
  onData(`\n$ winget install --id ${id} -e\n`);
  const code = await stream(`winget install --id ${id} -e --accept-package-agreements --accept-source-agreements --disable-interactivity`, onData, { label: 'instalando ' + id });
  return { code };
}

function cpuSample() {
  const c = os.cpus();
  return c.reduce((acc, x) => { const t = x.times; acc.idle += t.idle; acc.total += t.user + t.nice + t.sys + t.idle + t.irq; return acc; }, { idle: 0, total: 0 });
}

module.exports = { isAdmin, info, disks, memStatus, memClean, processes, kill, startupList, startupSet, apps, storeApps, removeStoreApp, uninstall,
  services, serviceSet, tweaks, tweakSet, tasks, taskSet, wingetInstall, powerPlans, powerSet, recycleList, recycleEmpty, recycleAction, restorePoint, action, ACTIONS, cpuSample };
