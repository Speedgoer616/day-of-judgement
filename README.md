<div align="center">

<img src="docs/img/banner.jpg" alt="Day of Judgement" width="100%">

<h3>Limpeza e otimização para Windows 10/11 em forma de tribunal</h3>

<p>16 cartas de tarô · terminal ao vivo · laudos de autópsia · WinUtil e Win11Debloat integrados</p>

<p>
<a href="https://github.com/Speedgoer616/day-of-judgement/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/Speedgoer616/day-of-judgement?style=flat-square&color=c40018&label=vers%C3%A3o"></a>
<a href="https://github.com/Speedgoer616/day-of-judgement/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/Speedgoer616/day-of-judgement/total?style=flat-square&color=8a0010"></a>
<img alt="Windows 10/11" src="https://img.shields.io/badge/Windows-10%20%7C%2011%20(x64)-1a1a1a?style=flat-square">
<img alt="Electron" src="https://img.shields.io/badge/Electron-45-1a1a1a?style=flat-square">
<a href="LICENSE"><img alt="Licença MIT" src="https://img.shields.io/badge/licen%C3%A7a-MIT-1a1a1a?style=flat-square"></a>
</p>

<p><b>Português</b> · <a href="README.en.md">English</a></p>

<p>
<a href="#-download">Download</a> ·
<a href="#-as-16-cartas">Cartas</a> ·
<a href="#-segurança">Segurança</a> ·
<a href="#-atualizações-rápidas">Atualizações</a> ·
<a href="docs/">Documentação</a>
</p>

</div>

---

## 📜 Índice

- [O que é isso](#-o-que-é-isso)
- [Download](#-download)
- [As 16 cartas](#-as-16-cartas)
- [Recursos](#-recursos)
- [Segurança](#-segurança)
- [Níveis de perigo](#-níveis-de-perigo)
- [Aliados open source](#-aliados-open-source-dentro-das-cartas)
- [Atalhos de teclado](#-atalhos-de-teclado)
- [Atualizações rápidas](#-atualizações-rápidas)
- [Compilar do código-fonte](#-compilar-do-código-fonte)
- [Estrutura do repositório](#-estrutura-do-repositório)
- [Roadmap](#-roadmap)
- [Créditos e licenças](#-créditos-e-licenças)

## 🩸 O que é isso

**Day of Judgement** é um app de limpeza e otimização para Windows que trata o seu PC como um réu. Cada ferramenta é uma carta de tarô: a **Extinção** varre o lixo, o **Fim** ceifa processos inúteis, o **Escuro** apaga a telemetria, o **Expurgo** arranca o bloatware da Microsoft. No fim de cada julgamento sai um laudo de autópsia descrevendo o que morreu.

Por baixo da estética é uma ferramenta séria: PowerShell nativo, ajustes reversíveis, ponto de restauração automático e uma regra simples — **nada é apagado sem você ver**.

<div align="center">
<img src="docs/img/splash-red.jpg" width="49%" alt="Tela inicial no tema vermelho">
<img src="docs/img/tribunal-red.jpg" width="49%" alt="Tribunal com as cartas">
</div>

## ⬇ Download

1. Baixe `Day_of_Judgement_v3.0_win64.zip` na [Release mais recente](https://github.com/Speedgoer616/day-of-judgement/releases/latest) (ou na Release mais nova que tiver o `.zip`). Ao abrir, o app se atualiza sozinho para a versão mais recente.
2. Extraia a pasta inteira (não rode de dentro do .zip).
3. Abra **Day of Judgement.exe** e aceite o pedido de administrador (UAC). É obrigatório: limpeza de sistema, serviços e registro exigem admin.
4. Se o SmartScreen avisar "aplicativo não reconhecido": **Mais informações → Executar assim mesmo** (o executável não é assinado com certificado pago).

Depois de instalado, o app se atualiza sozinho pelas Releases deste repositório. Veja [Atualizações rápidas](#-atualizações-rápidas).

## 🃏 As 16 cartas

| Carta | Função | O que julga |
|---|---|---|
| **The Extinction** | Limpeza de lixo | Temporários, caches, relatórios de erro, restos de navegadores e as definições do **BleachBit** para dezenas de programas, com prévia de cada arquivo |
| **The Vast** | Mapa de espaço | Lista, **mapa em blocos** e **tipos de arquivo** (como o WinDirStat); o que você escolher vai para a Lixeira |
| **The Spiral** | Purificar RAM | Working sets, lista standby e cache de arquivos (mesmo método do Mem Reduct) |
| **The Hunt** | Inicialização | Programas e tarefas agendadas que abrem com o Windows |
| **The Flesh** | Desempenho | Modo Jogo automático (Steam), plano de energia, efeitos visuais, mouse cru |
| **The End** | Processos | Árvore e **detalhes de cada processo** (assinatura, linha de comando, pai/filhos, rede), suspender, prioridade, **Ceifador automático** e aba Rede — como o System Informer |
| **The Buried** | Lixeira | Ver, restaurar ou destruir de vez o que está na Lixeira |
| **The Lonely** | Duplicados | Cópias idênticas por conteúdo; você escolhe qual sobrevive |
| **The Desolation** | Restos do sistema | Cache do Windows Update, Otimização de Entrega, WinSxS, Windows.old |
| **The Dark** | Privacidade | Telemetria, anúncios, IA, localização — DoJ, WinUtil e Win11Debloat sem repetição, mais as **listas de bloqueio do simplewall** no firewall |
| **The Slaughter** | Serviços | Lista curada com risco de cada serviço; estado original salvo para restaurar |
| **The Stranger** | Programas | **Desinstalação em massa silenciosa** (lógica do Bulk Crap Uninstaller), apps da Store, resquícios, alternativas open source, **remoção do Edge**, instalador de 239 apps |
| **The Web** | Rede | DNS, IP, Winsock, ARP, ping e **firewall por programa** (ideia do simplewall) |
| **The Corruption** | Reparo | SFC, DISM e CHKDSK |
| **The Eye** | Monitor | CPU por núcleo, temperatura, GPU/VRAM, discos (SMART), rede, bateria e diagnóstico |
| **The Purge** | Win11Debloat | Bloatware fora pela raiz e interface do Windows do seu jeito, com desfazer |

Detalhes de cada carta em [docs/cartas.md](docs/cartas.md).

## 🤝 Aliados open source dentro das cartas

Cinco projetos open source que o Day of Judgement recomendava agora trabalham dentro dele. Instalar o original continua a um clique (winget ou, se falhar, direto da Release oficial no GitHub).

| Projeto | Onde mora | O que veio dele |
|---|---|---|
| [BleachBit](https://github.com/bleachbit/bleachbit) | The Extinction | As definições de limpeza (CleanerML) de ~40 programas e 160 opções, já traduzidas pelos tradutores do BleachBit |
| [WinDirStat](https://github.com/windirstat/windirstat) | The Vast | Mapa em blocos (treemap) e lista de tipos de arquivo |
| [System Informer](https://github.com/winsiderss/systeminformer) | The End | Árvore, painel de detalhes, assinatura digital, suspender/retomar, prioridade, finalizar árvore, aba Rede |
| [simplewall](https://github.com/henrypp/simplewall) | The Dark · The Web | Listas de bloqueio por IP (telemetria, Windows Update, extras) e bloqueio de internet por programa, no Firewall do Windows |
| [Bulk Crap Uninstaller](https://github.com/BCUninstaller/Bulk-Crap-Uninstaller) | The Stranger | Detecção do tipo de desinstalador (MSI, Inno Setup, NSIS) e desinstalação em massa silenciosa |

<div align="center">
<img src="docs/img/vast-map.jpg" width="49%" alt="Mapa em blocos da The Vast">
<img src="docs/img/end-details.jpg" width="49%" alt="Detalhes de processo da The End">
</div>

## ⌨ Atalhos de teclado

| Atalho | Ação |
|---|---|
| `Ctrl+K` | Paleta de comandos (procura qualquer carta ou ação) |
| `Ctrl+1` … `Ctrl+0` · `Ctrl+Shift+1` … `6` | Abre as cartas 01–16 |
| `Ctrl+T` · `Ctrl+Shift+R` · `Ctrl+Shift+K` · `Ctrl+Shift+P` | Cyber Tortura · purificar RAM · ceifar · ponto de restauração |
| `F1` | Lista e edição dos atalhos |
| `Ctrl+Alt+J` | **Global:** mostra o app de qualquer lugar do Windows |
| `Ctrl+Alt+T` · `R` · `K` · `P` · `E` | **Globais:** tortura, RAM, ceifar, ponto de restauração, The Eye |

Todos podem ser trocados ou desligados em **Atalhos → Teclado**. Os globais funcionam com o app aberto ou na bandeja.

## ⚙ Recursos

- **Ceifador de processos** (The End): finaliza sozinho apps da Microsoft em segundo plano, Edge escondido, atualizadores, launchers ociosos (nunca durante um jogo) e, se você ligar, apps parados há muito tempo. Listas "sempre" e "nunca", prévia e histórico.
- **Cyber Tortura**: vários instrumentos de uma vez (limpeza, RAM, ceifar...) com presets prontos e personalizados. Pode rodar sozinha quando o Windows liga.
- **Catálogo único de ajustes**: nativos, WinUtil e Win11Debloat fundidos (cerca de 45 opções clonadas viraram uma só), cada um na carta certa e com nível de perigo.
- **Microsoft Edge**: "Domar" (desliga o que irrita) ou "Exterminar" (desinstala pelo próprio instalador da Microsoft e bloqueia a volta; o WebView2 fica).
- **Setups**: Jogos, PC fraco, Notebook, Privacidade, Trabalho, Win11Debloat, presets do WinUtil e "voltar ao padrão" — ou monte o seu, com prévia, exportar e importar.
- **Atalhos**: teclado (paleta, cartas e ações, inclusive globais) e atalhos do computador — restauração do sistema, painéis clássicos, Configurações, Modo Deus e ações do app na Área de Trabalho.
- **Automação**: iniciar com o Windows (tarefa agendada com privilégio), tortura automática por boot/dia/semana, Ceifador em segundo plano.
- **Leve em qualquer PC**: um PowerShell persistente para leituras, monitor em loop único, Modo leve automático em PCs com até 4 GB ou 2 núcleos.
- **Temas e idiomas**: azul, void e vermelho; português, inglês, espanhol, japonês, russo e coreano (incluindo laudos e descrições do WinUtil).

<div align="center">
<img src="docs/img/ceifador.jpg" width="49%" alt="Ceifador automático">
<img src="docs/img/the-eye.jpg" width="49%" alt="The Eye — monitor do sistema">
<img src="docs/img/setups.jpg" width="49%" alt="Setups de otimização">
<img src="docs/img/laudo.jpg" width="49%" alt="Laudo de autópsia">
</div>

## 🛡 Segurança

| ✅ O app faz | ❌ O app nunca faz |
|---|---|
| Mostra cada categoria e arquivo antes de apagar | Apagar algo na varredura |
| Manda arquivos pessoais para a **Lixeira** | Tocar em `C:\Windows`, Arquivos de Programas, Package Cache ou licenças da ProgramData |
| Pula arquivos em uso e os deixa onde estão | Forçar a exclusão de arquivos travados |
| Cria ponto de restauração antes da primeira alteração de sistema da sessão | Finalizar processos críticos do Windows (lista protegida) |
| Salva o estado original de serviços e ajustes para desfazer | Ceifar launchers durante um jogo |
| Faz backup `.reg` antes de remover entradas quebradas | Aceitar atualização sem assinatura válida |

Mais em [docs/seguranca.md](docs/seguranca.md). Para relatar uma falha, veja [SECURITY.md](SECURITY.md).

## ☢ Níveis de perigo

Todo ajuste mostra um chip colorido:

| Nível | Significado |
|---|---|
| 🟢 **seguro** | Não quebra nada; pode ligar sem pensar |
| 🟡 **moderado** | Muda um comportamento que alguém pode sentir falta |
| 🟠 **arriscado** | Pode afetar um recurso ou app específico; leia antes |
| 🔴 **perigoso** | Pode quebrar algo do Windows; pede confirmação |

## ⚡ Atualizações rápidas

O executável é só a "casca". O app em si (`app.asar`, ~11 MB) é baixado das Releases deste repositório:

1. O app consulta `releases/latest` e lê `doj-update.json` (versão, SHA-256, tamanho, versão mínima da casca).
2. Confere a **assinatura Ed25519** do manifesto com a chave pública embutida e o SHA-256 do pacote.
3. Instala em `%APPDATA%\day-of-judgement\updates\<versão>` e reinicia.
4. Se a versão nova falhar ao abrir duas vezes seguidas, volta sozinho para a embutida.

O repositório e a verificação automática ficam em **[cfg] → Automação**. Como publicar: [docs/atualizacoes.md](docs/atualizacoes.md).

## 🔧 Compilar do código-fonte

Precisa de Node.js 20+ (o empacotamento roda em qualquer sistema; o app só funciona no Windows).

```bash
git clone https://github.com/Speedgoer616/day-of-judgement.git
cd day-of-judgement/build
npm install
node build.js          # gera dist/Day of Judgement-win32-x64
```

Para gerar um pacote de atualização: [docs/atualizacoes.md](docs/atualizacoes.md). Arquitetura do código: [docs/arquitetura.md](docs/arquitetura.md).

## 🗂 Estrutura do repositório

```
app/                 código do app (Electron)
├─ boot.js           escolhe entre o app embutido e uma atualização baixada
├─ main.js           processo principal, IPC, bandeja, automação
├─ lib/              limpeza, catálogo de ajustes, Ceifador, monitor, Edge, updater...
├─ renderer/         interface: cartas, módulos, laudos, traduções (i18n/)
└─ assets/           cartas, fontes, imagens, .reg do Win11Debloat, licenças
build/               empacotamento com @electron/packager
tools/               geradores de dados, traduções e pacote de atualização
docs/                documentação e imagens
```

## 🗺 Roadmap

- [x] 16 cartas, laudos e temas
- [x] WinUtil e Win11Debloat integrados com níveis de perigo
- [x] 6 idiomas
- [x] Ceifador automático, Cyber Tortura e automação no boot
- [x] Atualização assinada pelo GitHub
- [x] Aliados open source integrados às cartas
- [x] Atalhos de teclado (locais e globais)
- [ ] Instalador (.exe/.msi) além do .zip
- [ ] Agendar limpezas específicas por carta
- [ ] Relatório exportável do The Eye

## 🕯 Créditos e licenças

- Código do Day of Judgement: [MIT](LICENSE) © 2026 Matheus.
- [WinUtil](https://github.com/ChrisTitusTech/winutil) — Chris Titus Tech, MIT.
- [Win11Debloat](https://github.com/Raphire/Win11Debloat) — Raphire, MIT.
- [BleachBit](https://github.com/bleachbit/bleachbit) — definições de limpeza, GPL-3.0 · [simplewall](https://github.com/henrypp/simplewall) — listas de bloqueio, GPL-3.0 · ideias do [WinDirStat](https://github.com/windirstat/windirstat), [System Informer](https://github.com/winsiderss/systeminformer) e [Bulk Crap Uninstaller](https://github.com/BCUninstaller/Bulk-Crap-Uninstaller).
- Arte das cartas: **@lucilleinks**.
- Dicas de processos do canal **iGust** (@igustt).
- Fontes: JetBrains Mono, VT323, Instrument Serif e Space Grotesk (SIL Open Font License).

Imagens de terceiros (Lain, Sonic e outras referências visuais) pertencem aos seus donos e estão aqui só como referência estética de um projeto pessoal e gratuito. Detalhes e pedidos de remoção: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

> **Aviso:** otimização de sistema mexe com o Windows. O app cria pontos de restauração e permite desfazer, mas use os ajustes 🟠 e 🔴 sabendo o que fazem. Sem garantias (veja a licença).
