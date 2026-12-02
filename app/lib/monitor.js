// THE EYE — status detalhado. Um PowerShell fica aberto em loop mandando uma linha JSON por ciclo
// (bem mais leve que abrir um processo a cada leitura). Só roda enquanto a tela está aberta.
const { spawn } = require('child_process');
const { psJson } = require('./ps');

const LOOP = (ms) => `$ProgressPreference='SilentlyContinue'; [Console]::OutputEncoding=[Text.Encoding]::UTF8
$i=0
while($true){
 $o=[ordered]@{t=[DateTimeOffset]::Now.ToUnixTimeMilliseconds()}
 try { $cp=@(Get-CimInstance Win32_PerfFormattedData_Counters_ProcessorInformation -ErrorAction Stop | Where-Object { $_.Name -notlike '*_Total' }); $tot=Get-CimInstance Win32_PerfFormattedData_Counters_ProcessorInformation -Filter "Name='_Total'"
   $o.cpu=[double]$tot.PercentProcessorTime; $o.perf=[double]$tot.PercentProcessorPerformance; $o.cores=@($cp | Sort-Object Name | ForEach-Object { [int]$_.PercentProcessorTime }) } catch {}
 try { $m=Get-CimInstance Win32_PerfFormattedData_PerfOS_Memory; $o.mem=[ordered]@{avail=[double]$m.AvailableBytes;commit=[double]$m.CommittedBytes;limit=[double]$m.CommitLimit;cache=[double]$m.CacheBytes;standby=[double]($m.StandbyCacheCoreBytes+$m.StandbyCacheNormalPriorityBytes+$m.StandbyCacheReserveBytes);modified=[double]$m.ModifiedPageListBytes;pagedPool=[double]$m.PoolPagedBytes;nonPaged=[double]$m.PoolNonpagedBytes;faults=[double]$m.PageFaultsPersec} } catch {}
 try { $o.disk=@(Get-CimInstance Win32_PerfFormattedData_PerfDisk_PhysicalDisk | Where-Object { $_.Name -ne '_Total' } | ForEach-Object { [ordered]@{n=$_.Name;busy=[double][math]::Min(100,$_.PercentDiskTime);r=[double]$_.DiskReadBytesPersec;w=[double]$_.DiskWriteBytesPersec;q=[double]$_.CurrentDiskQueueLength} }) } catch {}
 try { $o.net=@(Get-CimInstance Win32_PerfFormattedData_Tcpip_NetworkInterface | Where-Object { $_.BytesTotalPersec -ge 0 } | ForEach-Object { [ordered]@{n=$_.Name;rx=[double]$_.BytesReceivedPersec;tx=[double]$_.BytesSentPersec;bw=[double]$_.CurrentBandwidth} }) } catch {}
 try { $g=@(Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine -ErrorAction Stop | Where-Object { $_.Name -like '*engtype_3D*' }); $o.gpu=[math]::Min(100,[double](($g | Measure-Object UtilizationPercentage -Sum).Sum))
   $gm=@(Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUAdapterMemory -ErrorAction Stop); $o.vram=[double](($gm | Measure-Object DedicatedUsage -Sum).Sum); $o.vshared=[double](($gm | Measure-Object SharedUsage -Sum).Sum) } catch {}
 try { $tz=@(Get-CimInstance Win32_PerfFormattedData_Counters_ThermalZoneInformation -ErrorAction Stop | Where-Object { $_.Temperature -gt 200 }); if($tz.Count){ $o.temp=[math]::Round((($tz | Measure-Object Temperature -Maximum).Maximum)-273.15,1) } } catch {}
 try { $s=Get-CimInstance Win32_PerfFormattedData_PerfOS_System; $o.sys=[ordered]@{procs=[int]$s.Processes;threads=[int]$s.Threads;queue=[int]$s.ProcessorQueueLength;ctx=[double]$s.ContextSwitchesPersec;up=[double]$s.SystemUpTime} } catch {}
 try { $b=Get-CimInstance Win32_Battery -ErrorAction Stop | Select-Object -First 1; if($b){ $o.bat=[ordered]@{pct=[int]$b.EstimatedChargeRemaining;status=[int]$b.BatteryStatus;min=[int]$b.EstimatedRunTime} } } catch {}
 if($i % 3 -eq 0){ try { $o.top=@(Get-CimInstance Win32_PerfFormattedData_PerfProc_Process | Where-Object { $_.Name -ne '_Total' -and $_.Name -ne 'Idle' } | Sort-Object PercentProcessorTime -Descending | Select-Object -First 8 | ForEach-Object { [ordered]@{n=$_.Name;cpu=[double]$_.PercentProcessorTime;mem=[double]$_.WorkingSetPrivate;pid=[int]$_.IDProcess} }) } catch {} }
 [Console]::Out.WriteLine(($o | ConvertTo-Json -Depth 4 -Compress)); [Console]::Out.Flush()
 $i++; Start-Sleep -Milliseconds ${ms}
}`;

let proc = null, buf = '';
function start(onSample, ms = 2000) {
  stop();
  if (process.platform !== 'win32') return false;
  proc = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(LOOP(ms), 'utf16le').toString('base64')], { windowsHide: true });
  buf = '';
  proc.stdout.on('data', d => { buf += d.toString('utf8'); let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (l.startsWith('{')) { try { onSample(JSON.parse(l)); } catch {} } } });
  proc.on('close', () => { proc = null; });
  return true;
}
function stop() { if (proc) { try { proc.kill(); } catch {} proc = null; } }

// Informações que não mudam (lidas uma vez)
async function hardware() {
  return psJson(`$r=[ordered]@{}
try { $c=Get-CimInstance Win32_Processor | Select-Object -First 1; $r.cpu=[ordered]@{name=$c.Name.Trim();cores=$c.NumberOfCores;threads=$c.NumberOfLogicalProcessors;mhz=$c.MaxClockSpeed;l2=$c.L2CacheSize;l3=$c.L3CacheSize;socket=$c.SocketDesignation;virt=[bool]$c.VirtualizationFirmwareEnabled} } catch {}
try { $b=Get-CimInstance Win32_BaseBoard; $bi=Get-CimInstance Win32_BIOS; $cs=Get-CimInstance Win32_ComputerSystem; $r.board=[ordered]@{maker=$b.Manufacturer;model=$b.Product;bios=$bi.SMBIOSBIOSVersion;biosDate=([string]$bi.ReleaseDate);pc=("$($cs.Manufacturer) $($cs.Model)").Trim();type=$cs.PCSystemType} } catch {}
try { $mods=@(Get-CimInstance Win32_PhysicalMemory | ForEach-Object { [ordered]@{size=[double]$_.Capacity;speed=$_.ConfiguredClockSpeed;max=$_.Speed;maker=([string]$_.Manufacturer).Trim();part=([string]$_.PartNumber).Trim();slot=$_.DeviceLocator;type=$_.SMBIOSMemoryType} }); $arr=Get-CimInstance Win32_PhysicalMemoryArray | Select-Object -First 1; $r.ram=[ordered]@{modules=$mods;slots=[int]$arr.MemoryDevices;total=[double](($mods | Measure-Object size -Sum).Sum)} } catch {}
try { $r.gpu=@(Get-CimInstance Win32_VideoController | ForEach-Object { $v=[double]$_.AdapterRAM; $n=$_.Name
  try { Get-ChildItem 'HKLM:\\SYSTEM\\ControlSet001\\Control\\Class\\{4d36e968-e325-11ce-bfc1-08002be10318}' -ErrorAction Stop | ForEach-Object { $p=Get-ItemProperty $_.PSPath -ErrorAction SilentlyContinue; if($p.DriverDesc -eq $n -and $p.'HardwareInformation.qwMemorySize'){ $v=[double]$p.'HardwareInformation.qwMemorySize' } } } catch {}
  [ordered]@{name=$n;driver=$_.DriverVersion;date=([string]$_.DriverDate);vram=$v;res=("$($_.CurrentHorizontalResolution)x$($_.CurrentVerticalResolution)");hz=$_.CurrentRefreshRate} }) } catch {}
try { $r.disks=@(Get-PhysicalDisk | ForEach-Object { $rc=$null; try { $rc=$_ | Get-StorageReliabilityCounter -ErrorAction Stop } catch {}
  [ordered]@{name=$_.FriendlyName;type=[string]$_.MediaType;bus=[string]$_.BusType;size=[double]$_.Size;health=[string]$_.HealthStatus;temp=$(if($rc){[int]$rc.Temperature}else{$null});wear=$(if($rc){[int]$rc.Wear}else{$null});hours=$(if($rc){[int]$rc.PowerOnHours}else{$null});errors=$(if($rc){[int]$rc.ReadErrorsUncorrected}else{$null})} }) } catch {}
try { $r.vols=@(Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' | ForEach-Object { [ordered]@{id=$_.DeviceID;label=$_.VolumeName;size=[double]$_.Size;free=[double]$_.FreeSpace;fs=$_.FileSystem} }) } catch {}
try { $r.net=@(Get-NetAdapter -ErrorAction Stop | Where-Object { $_.Status -eq 'Up' } | ForEach-Object { $ip=(Get-NetIPAddress -InterfaceIndex $_.ifIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue | Select-Object -First 1).IPAddress; [ordered]@{name=$_.Name;desc=$_.InterfaceDescription;speed=[string]$_.LinkSpeed;mac=$_.MacAddress;ip=[string]$ip} }) } catch {}
try { $os=Get-CimInstance Win32_OperatingSystem; $r.os=[ordered]@{name=$os.Caption;build=$os.BuildNumber;ver=$os.Version;arch=$os.OSArchitecture;installed=$os.InstallDate.ToString('o');boot=$os.LastBootUpTime.ToString('o');user=$env:USERNAME;host=$env:COMPUTERNAME} } catch {}
try { $d=(Get-CimInstance -Namespace root\\wmi -ClassName BatteryStaticData -ErrorAction Stop | Select-Object -First 1).DesignedCapacity; $f=(Get-CimInstance -Namespace root\\wmi -ClassName BatteryFullChargedCapacity -ErrorAction Stop | Select-Object -First 1).FullChargedCapacity; if($d -and $f){ $r.battery=[ordered]@{design=[double]$d;full=[double]$f} } } catch {}
try { $mp=Get-MpComputerStatus -ErrorAction Stop; $r.defender=[ordered]@{rt=[bool]$mp.RealTimeProtectionEnabled;sig=([string]$mp.AntivirusSignatureLastUpdated)} } catch {}
try { $r.secureBoot=[bool](Confirm-SecureBootUEFI -ErrorAction Stop) } catch { $r.secureBoot=$null }
try { $t=Get-Tpm -ErrorAction Stop; $r.tpm=[bool]$t.TpmReady } catch { $r.tpm=$null }
try { $pf=Get-CimInstance Win32_PageFileUsage | Select-Object -First 1; if($pf){ $r.pagefile=[ordered]@{path=$pf.Name;size=[double]$pf.AllocatedBaseSize*1MB;used=[double]$pf.CurrentUsage*1MB;peak=[double]$pf.PeakUsage*1MB} } } catch {}
[pscustomobject]$r | ConvertTo-Json -Depth 5 -Compress`, { label: 'lendo hardware completo', timeout: 90000 });
}

module.exports = { start, stop, hardware };
