<div align="center">

<img src="docs/img/banner.jpg" alt="Day of Judgement" width="100%">

<h3>Windows 10/11 cleaning and optimization, staged as a courtroom</h3>

<p>16 tarot cards · live terminal · autopsy reports · WinUtil and Win11Debloat built in</p>

<p>
<a href="https://github.com/Speedgoer616/day-of-judgement/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/Speedgoer616/day-of-judgement?style=flat-square&color=c40018"></a>
<a href="https://github.com/Speedgoer616/day-of-judgement/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/Speedgoer616/day-of-judgement/total?style=flat-square&color=8a0010"></a>
<img alt="Windows 10/11" src="https://img.shields.io/badge/Windows-10%20%7C%2011%20(x64)-1a1a1a?style=flat-square">
<img alt="Electron" src="https://img.shields.io/badge/Electron-45-1a1a1a?style=flat-square">
<a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-1a1a1a?style=flat-square"></a>
</p>

<p><a href="README.md">Português</a> · <b>English</b></p>

</div>

---

## 🩸 What is this

**Day of Judgement** is a cleaning and optimization app for Windows that treats your PC as a defendant. Every tool is a tarot card: **The Extinction** sweeps junk, **The End** reaps useless processes, **The Dark** shuts down telemetry, **The Purge** rips out Microsoft bloatware. Each judgement ends with an autopsy report describing what died.

Under the aesthetic it is a serious tool: native PowerShell, reversible tweaks, automatic restore points and one rule — **nothing is deleted without you seeing it first**. The interface speaks Portuguese, English, Spanish, Japanese, Russian and Korean.

<div align="center">
<img src="docs/img/splash-red.jpg" width="49%" alt="Splash screen, red theme">
<img src="docs/img/tribunal-red.jpg" width="49%" alt="Courtroom with the cards">
</div>

## ⬇ Download

1. On the [Releases](https://github.com/Speedgoer616/day-of-judgement/releases) page, grab the app `.zip` (`Day.of.Judgement-win32-x64.zip`) from the newest version that has one. Once opened, the app updates itself to the latest version.
2. Extract the whole folder (don't run it from inside the .zip).
3. Open **Day of Judgement.exe** and accept the administrator prompt (UAC). It is required: system cleanup, services and registry need admin rights.
4. If SmartScreen says "unrecognized app": **More info → Run anyway** (the executable is not signed with a paid certificate).

Once installed, the app updates itself from this repository's Releases. Pick the language on the first setup screen.

## 🃏 The 16 cards

| Card | Role | What it judges |
|---|---|---|
| **The Extinction** | Junk cleanup | Temp files, caches, error reports, browser leftovers and **BleachBit**'s definitions for dozens of programs, with a preview of every file |
| **The Vast** | Space map | List, **block map** and **file types** (like WinDirStat); what you pick goes to the Recycle Bin |
| **The Spiral** | RAM purge | Working sets, standby list and file cache (same method as Mem Reduct) |
| **The Hunt** | Startup | Programs and scheduled tasks that launch with Windows |
| **The Flesh** | Performance | Automatic Game Mode (Steam), power plan, visual effects, raw mouse input |
| **The End** | Processes | Tree and **per-process details** (signature, command line, parent/children, network), suspend, priority, **automatic Reaper** and a Network tab — like System Informer |
| **The Buried** | Recycle Bin | Browse, restore or permanently destroy what's in the bin |
| **The Lonely** | Duplicates | Identical copies by content; you choose which one survives |
| **The Desolation** | System leftovers | Windows Update cache, Delivery Optimization, WinSxS, Windows.old |
| **The Dark** | Privacy | Telemetry, ads, AI, location — DoJ, WinUtil and Win11Debloat, no duplicates, plus **simplewall blocklists** in the firewall |
| **The Slaughter** | Services | Curated list with risk per service; original state saved for restore |
| **The Stranger** | Programs | **Silent bulk uninstall** (Bulk Crap Uninstaller logic), Store apps, leftovers, open source alternatives, **Edge removal**, 239-app installer |
| **The Web** | Network | DNS, IP, Winsock, ARP, ping and **per-program firewall** (simplewall's idea) |
| **The Corruption** | Repair | SFC, DISM and CHKDSK |
| **The Eye** | Monitor | Per-core CPU, temperature, GPU/VRAM, disks (SMART), network, battery and health check |
| **The Purge** | Win11Debloat | Bloatware removed at the root and the Windows UI your way, with undo |

## 🤝 Open-source allies inside the cards

| Project | Lives in | What came from it |
|---|---|---|
| [BleachBit](https://github.com/bleachbit/bleachbit) | The Extinction | CleanerML definitions for ~40 programs and 160 options, already translated by BleachBit's translators |
| [WinDirStat](https://github.com/windirstat/windirstat) | The Vast | Block map (treemap) and file-type list |
| [System Informer](https://github.com/winsiderss/systeminformer) | The End | Process tree, details pane, digital signature, suspend/resume, priority, end tree, Network tab |
| [simplewall](https://github.com/henrypp/simplewall) | The Dark · The Web | IP blocklists (telemetry, Windows Update, extras) and per-program internet blocking, in Windows Firewall |
| [Bulk Crap Uninstaller](https://github.com/BCUninstaller/Bulk-Crap-Uninstaller) | The Stranger | Uninstaller type detection (MSI, Inno Setup, NSIS) and silent bulk uninstall |

## ⌨ Keyboard shortcuts

`Ctrl+K` command palette · `Ctrl+1`…`Ctrl+0` and `Ctrl+Shift+1`…`6` open cards 01–16 · `F1` shortcut list · global `Ctrl+Alt+J` (show the app), `Ctrl+Alt+T/R/K/P/E` (torture, RAM, reap, restore point, The Eye). All can be changed or turned off under **Shortcuts → Keyboard**.

## ⚙ Features

- **Process Reaper** (The End): automatically ends Microsoft background apps, hidden Edge, updaters, idle launchers (never during a game) and, if enabled, apps left idle for a long time. "Always" and "never" lists, preview and history.
- **Cyber Torture**: several instruments at once (cleanup, RAM, reaping…) with built-in and custom presets. Can run on its own when Windows starts.
- **Single tweak catalog**: native, WinUtil and Win11Debloat tweaks merged (about 45 clones folded into one), each on the right card with a danger level.
- **Microsoft Edge**: "Tame" (turns off the annoying parts) or "Exterminate" (uninstalls through Microsoft's own installer and blocks reinstallation; WebView2 stays).
- **Setups**: Gaming, Low-end PC, Laptop, Privacy, Work, Win11Debloat, WinUtil presets and "back to default" — or build your own, with preview, export and import.
- **Shortcuts**: System Restore, classic control panels, Settings pages, God Mode and app actions on the desktop.
- **Automation**: start with Windows (elevated scheduled task), automatic torture per boot/day/week, background Reaper.
- **Light on any PC**: one persistent PowerShell for reads, single-loop monitor, automatic Lite mode on PCs with ≤4 GB or 2 cores.

<div align="center">
<img src="docs/img/ceifador.jpg" width="49%" alt="Automatic Reaper">
<img src="docs/img/the-eye.jpg" width="49%" alt="The Eye — system monitor">
</div>

## 🛡 Safety

| ✅ The app does | ❌ The app never does |
|---|---|
| Shows every category and file before deleting | Delete anything during a scan |
| Sends personal files to the **Recycle Bin** | Touch `C:\Windows`, Program Files, Package Cache or ProgramData licenses |
| Skips files in use and leaves them in place | Force-delete locked files |
| Creates a restore point before the first system change of a session | Kill critical Windows processes (protected list) |
| Saves original service and tweak state for undo | Reap launchers while you're gaming |
| Backs up `.reg` before removing broken entries | Accept an update without a valid signature |

Danger levels on every tweak: 🟢 safe · 🟡 moderate · 🟠 risky · 🔴 dangerous (asks for confirmation).

## ⚡ Fast updates

The executable is only a shell. The app itself (`app.asar`, ~11 MB) is downloaded from this repository's Releases. The manifest `doj-update.json` is signed with **Ed25519**; the app checks the signature against its embedded public key and the package SHA-256 before installing, and rolls back to the bundled version if the new one fails to open twice. See [docs/atualizacoes.md](docs/atualizacoes.md) (Portuguese).

## 🔧 Build from source

Requires Node.js 20+ (packaging runs anywhere; the app only works on Windows).

```bash
git clone https://github.com/Speedgoer616/day-of-judgement.git
cd day-of-judgement/build
npm install
node build.js          # outputs dist/Day of Judgement-win32-x64
```

## 🕯 Credits and licenses

- Day of Judgement code: [MIT](LICENSE) © 2026 Matheus.
- [WinUtil](https://github.com/ChrisTitusTech/winutil) — Chris Titus Tech, MIT.
- [Win11Debloat](https://github.com/Raphire/Win11Debloat) — Raphire, MIT.
- [BleachBit](https://github.com/bleachbit/bleachbit) cleaner definitions (GPL-3.0) · [simplewall](https://github.com/henrypp/simplewall) blocklists (GPL-3.0) · ideas from [WinDirStat](https://github.com/windirstat/windirstat), [System Informer](https://github.com/winsiderss/systeminformer) and [Bulk Crap Uninstaller](https://github.com/BCUninstaller/Bulk-Crap-Uninstaller).
- Card art: **@lucilleinks**. Process tips from the **iGust** channel (@igustt).
- Fonts: JetBrains Mono, VT323, Instrument Serif, Space Grotesk (SIL Open Font License).

Third-party images (Lain, Sonic and other visual references) belong to their owners and are used only as aesthetic reference in a free personal project. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for details and removal requests.

> **Disclaimer:** system optimization changes Windows. The app creates restore points and supports undo, but use 🟠 and 🔴 tweaks knowing what they do. No warranty (see the license).
