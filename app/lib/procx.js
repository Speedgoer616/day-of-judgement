// Ferramentas de processo no estilo do System Informer (ex-Process Hacker): árvore, detalhes,
// assinatura digital, conexões de rede, suspender/retomar e prioridade. Tudo com PowerShell nativo.
const { ps, psJson, inject, arr, run } = require('./ps');

// pid → pai, para montar a árvore
async function tree() {
  return arr(await psJson(`@(Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId | ForEach-Object { [pscustomobject]@{pid=[int]$_.ProcessId;ppid=[int]$_.ParentProcessId} }) | ConvertTo-Json -Compress`, { timeout: 30000, fast: true }));
}

async function details(pid) {
  return psJson(`$id=[int]${inject(pid)}
$w=Get-CimInstance Win32_Process -Filter "ProcessId=$id" -ErrorAction SilentlyContinue
$p=Get-Process -Id $id -ErrorAction SilentlyContinue
if(-not $w -and -not $p){ return (@{gone=$true} | ConvertTo-Json -Compress) }
$path=[string]$w.ExecutablePath; if(-not $path -and $p){ try { $path=$p.Path } catch {} }
$owner=''; try { $o=Invoke-CimMethod -InputObject $w -MethodName GetOwner -ErrorAction Stop; if($o.User){ $owner="$($o.Domain)\\$($o.User)" } } catch {}
$par=$null; if($w.ParentProcessId){ $pp=Get-Process -Id $w.ParentProcessId -ErrorAction SilentlyContinue; if($pp){ $par=[pscustomobject]@{pid=[int]$pp.Id;name=$pp.ProcessName} } }
$kids=@(Get-CimInstance Win32_Process -Filter "ParentProcessId=$id" -ErrorAction SilentlyContinue | ForEach-Object { [pscustomobject]@{pid=[int]$_.ProcessId;name=[string]$_.Name} })
$sig=$null; if($path -and (Test-Path -LiteralPath $path)){ try { $s=Get-AuthenticodeSignature -LiteralPath $path -ErrorAction Stop; $cn=''; if($s.SignerCertificate){ $cn=($s.SignerCertificate.Subject -replace '^.*?CN=("?)([^,"]+)\\1.*$','$2') }; $sig=[pscustomobject]@{status=[string]$s.Status;signer=$cn} } catch {} }
$vi=$null; if($path -and (Test-Path -LiteralPath $path)){ try { $f=(Get-Item -LiteralPath $path).VersionInfo; $vi=[pscustomobject]@{company=[string]$f.CompanyName;product=[string]$f.ProductName;version=[string]$f.FileVersion;desc=[string]$f.FileDescription} } catch {} }
$tcp=@(); try { $tcp=@(Get-NetTCPConnection -OwningProcess $id -ErrorAction Stop | ForEach-Object { [pscustomobject]@{proto='TCP';local="$($_.LocalAddress):$($_.LocalPort)";remote="$($_.RemoteAddress):$($_.RemotePort)";state=[string]$_.State} }) } catch {}
$udp=0; try { $udp=@(Get-NetUDPEndpoint -OwningProcess $id -ErrorAction Stop).Count } catch {}
$svc=@(Get-CimInstance Win32_Service -Filter "ProcessId=$id" -ErrorAction SilentlyContinue | ForEach-Object { [pscustomobject]@{name=$_.Name;display=$_.DisplayName} })
$start=$null; try { $start=$p.StartTime.ToString('o') } catch {}
$cpu=$null; try { $cpu=$p.TotalProcessorTime.TotalSeconds } catch {}
$pri=$null; try { $pri=[string]$p.PriorityClass } catch {}
$susp=$false; try { $susp=(@($p.Threads | Where-Object { $_.WaitReason -eq 'Suspended' }).Count -eq $p.Threads.Count) -and $p.Threads.Count -gt 0 } catch {}
[pscustomobject]@{pid=$id;name=[string]$w.Name;path=$path;cmd=[string]$w.CommandLine;owner=$owner;parent=$par;children=$kids;threads=[int]$w.ThreadCount;handles=[int]$w.HandleCount;
 mem=[double]$w.WorkingSetSize;priv=[double]$w.PrivatePageCount;start=$start;cpuSec=$cpu;priority=$pri;suspended=$susp;sig=$sig;ver=$vi;tcp=$tcp;udp=$udp;services=$svc} | ConvertTo-Json -Compress -Depth 4`, { timeout: 30000, fast: true });
}

const NT = `if(-not ('Doj.DojNt' -as [type])){ Add-Type -Namespace Doj -Name DojNt -MemberDefinition '[DllImport("ntdll.dll")] public static extern int NtSuspendProcess(IntPtr h); [DllImport("ntdll.dll")] public static extern int NtResumeProcess(IntPtr h);' }`;
async function suspend(pid, on) {
  return ps(`${NT}; $p=Get-Process -Id ([int]${inject(pid)}) -ErrorAction Stop; $r=if(${on ? '$true' : '$false'}){ [Doj.DojNt]::NtSuspendProcess($p.Handle) } else { [Doj.DojNt]::NtResumeProcess($p.Handle) }; if($r -ne 0){ throw "NTSTATUS $r" }; 'ok'`, { label: (on ? 'suspendendo' : 'retomando') + ' processo ' + pid });
}
const PRIOS = ['Idle', 'BelowNormal', 'Normal', 'AboveNormal', 'High'];
async function priority(pid, cls) {
  if (!PRIOS.includes(cls)) throw new Error('Prioridade inválida');
  return ps(`$p=Get-Process -Id ([int]${inject(pid)}) -ErrorAction Stop; $p.PriorityClass=${inject(cls)}; 'ok'`, { label: `prioridade ${cls} → ${pid}` });
}
async function killTree(pid) {
  const r = await run('taskkill.exe', ['/PID', String(pid | 0), '/T', '/F'], { timeout: 20000 });
  return { code: r.code, out: r.out };
}

// Todas as conexões, agrupadas por processo (aba Rede)
async function connections() {
  return arr(await psJson(`$n=@{}; Get-Process | ForEach-Object { $x=$null; try { $x=$_.Path } catch {}; $n[[int]$_.Id]=@($_.ProcessName,$x) }
$r=@(); try { $r+=@(Get-NetTCPConnection -ErrorAction Stop | Where-Object { $_.State -ne 'TimeWait' } | ForEach-Object { $q=$n[[int]$_.OwningProcess]; [pscustomobject]@{pid=[int]$_.OwningProcess;name=[string]$q[0];path=[string]$q[1];proto='TCP';local="$($_.LocalAddress):$($_.LocalPort)";remote="$($_.RemoteAddress):$($_.RemotePort)";state=[string]$_.State} }) } catch {}
try { $r+=@(Get-NetUDPEndpoint -ErrorAction Stop | ForEach-Object { $q=$n[[int]$_.OwningProcess]; [pscustomobject]@{pid=[int]$_.OwningProcess;name=[string]$q[0];path=[string]$q[1];proto='UDP';local="$($_.LocalAddress):$($_.LocalPort)";remote='';state='Bound'} }) } catch {}
@($r) | ConvertTo-Json -Compress`, { timeout: 40000, fast: true }));
}

module.exports = { tree, details, suspend, priority, killTree, connections, PRIOS };
