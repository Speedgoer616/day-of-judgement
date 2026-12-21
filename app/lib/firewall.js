// Firewall no estilo do simplewall, usando o Firewall do Windows (regras reversíveis, grupo "Day of Judgement").
// - Listas de bloqueio do simplewall (espionagem, Windows Update, extras) por endereço IP.
// - Bloquear/liberar a internet de um programa.
const { ps, psJson, inject, arr } = require('./ps');

const GROUP = 'Day of Judgement';
const LIST_GROUP = k => `Day of Judgement - blocklist ${k}`;
let BL = null;
function lists() { if (!BL) { try { BL = require('./simplewall-blocklist.json'); } catch { BL = { lists: {} }; } } return BL; }
const KINDS = ['spy', 'update', 'extra'];

async function status() {
  return psJson(`$pr=@(Get-NetFirewallProfile -ErrorAction SilentlyContinue | ForEach-Object { [pscustomobject]@{name=[string]$_.Name;on=[bool]($_.Enabled -eq 'True' -or $_.Enabled -eq 1)} })
$st=@{}; foreach($k in ${inject(KINDS)}){ $st[$k]=@(Get-NetFirewallRule -Group ('${LIST_GROUP('')}' + $k) -ErrorAction SilentlyContinue).Count -gt 0 }
[pscustomobject]@{profiles=$pr;lists=$st} | ConvertTo-Json -Compress -Depth 3`, { timeout: 30000, fast: true });
}

// liga/desliga uma lista (regras de saída em blocos de 200 endereços)
async function blocklist(kind, on) {
  if (!KINDS.includes(kind)) throw new Error('Lista desconhecida: ' + kind);
  const g = LIST_GROUP(kind);
  if (!on) return ps(`Remove-NetFirewallRule -Group ${inject(g)} -ErrorAction SilentlyContinue; 'ok'`, { label: 'liberando lista ' + kind, timeout: 120000 });
  const ips = lists().lists[kind] || [];
  const chunks = []; for (let i = 0; i < ips.length; i += 200) chunks.push(ips.slice(i, i + 200));
  return ps(`$g=${inject(g)}; $c=${inject(chunks)}; Remove-NetFirewallRule -Group $g -ErrorAction SilentlyContinue
$i=0; foreach($b in $c){ $i++; New-NetFirewallRule -DisplayName ("DoJ simplewall $($g.Split(' ')[-1]) #$i") -Group $g -Direction Outbound -Action Block -RemoteAddress @($b) -Profile Any -ErrorAction Stop | Out-Null }; 'ok'`, { label: `bloqueando lista ${kind} (${ips.length} endereços)`, timeout: 180000 });
}

async function blockedApps() {
  return arr(await psJson(`@(Get-NetFirewallRule -Group ${inject(GROUP)} -ErrorAction SilentlyContinue | ForEach-Object { $f=$_ | Get-NetFirewallApplicationFilter -ErrorAction SilentlyContinue; [pscustomobject]@{name=[string]$_.DisplayName;dir=[string]$_.Direction;on=[bool]($_.Enabled -eq 'True' -or $_.Enabled -eq 1);program=[string]$f.Program} } | Where-Object { $_.program -and $_.program -ne 'Any' }) | ConvertTo-Json -Compress`, { timeout: 30000, fast: true }));
}

async function blockApp(program, on) {
  if (!program || !/\.exe$/i.test(program)) throw new Error('Escolha um arquivo .exe');
  const name = program.split(/[\\/]/).pop();
  if (!on) return ps(`$p=${inject(program)}; Get-NetFirewallRule -Group ${inject(GROUP)} -ErrorAction SilentlyContinue | Where-Object { ($_ | Get-NetFirewallApplicationFilter).Program -eq $p } | Remove-NetFirewallRule; 'ok'`, { label: 'liberando internet de ' + name });
  return ps(`$p=${inject(program)}; $n=${inject(name)}; $g=${inject(GROUP)}
Get-NetFirewallRule -Group $g -ErrorAction SilentlyContinue | Where-Object { ($_ | Get-NetFirewallApplicationFilter).Program -eq $p } | Remove-NetFirewallRule
New-NetFirewallRule -DisplayName "DoJ: bloquear $n (saída)" -Group $g -Direction Outbound -Program $p -Action Block -Profile Any -ErrorAction Stop | Out-Null
New-NetFirewallRule -DisplayName "DoJ: bloquear $n (entrada)" -Group $g -Direction Inbound -Program $p -Action Block -Profile Any -ErrorAction Stop | Out-Null; 'ok'`, { label: 'bloqueando internet de ' + name });
}

module.exports = { status, blocklist, blockedApps, blockApp, KINDS, counts: () => Object.fromEntries(KINDS.map(k => [k, (lists().lists[k] || []).length])) };
