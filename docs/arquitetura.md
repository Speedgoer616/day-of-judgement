# Arquitetura

```
Day of Judgement.exe (Electron 45, requireAdministrator)
└─ resources/
   ├─ app.asar ─────────── boot.js → main.js (embutido)
   ├─ debloat/*.reg        arquivos do Win11Debloat
   └─ licenses/            licenças de terceiros
%APPDATA%\day-of-judgement\
   ├─ config.json          configurações, setups e presets do usuário
   └─ updates\<versão>\app.asar   atualização rápida (carregada pelo boot.js)
```

## Processo principal (`app/`)

| Arquivo | Papel |
|---|---|
| `boot.js` | Decide entre o asar atualizado e o embutido; conta tentativas para reverter sozinho |
| `main.js` | Janela, bandeja, IPC (cerca de 100 handlers), automação, Ceifador em segundo plano, argumentos `--tray`, `--boot` e `--do=` |
| `preload.js` | Ponte segura entre a interface e o processo principal |
| `lib/ps.js` | Execução de PowerShell: processos avulsos, streaming ao vivo e um worker persistente para leituras rápidas |
| `lib/safety.js` | Regras de proteção (pastas bloqueadas, confirmação dupla, Raio-X da ProgramData) |
| `lib/cleaner.js`, `disk.js`, `leftovers.js`, `steam.js` | Varredura e limpeza, mapa de espaço, resquícios, bibliotecas Steam |
| `lib/system.js`, `defs.js` | Ajustes nativos, serviços, inicialização, planos de energia, reparo |
| `lib/catalog.js`, `catalog-text.json` | Catálogo único de ajustes (nativos `n:`, WinUtil `w:`, Win11Debloat `d:`), posição nas cartas, nível de perigo, fusão de clones |
| `lib/winutil.js`, `winutil-data.json`, `winutil-apps-i18n.json` | Dados do WinUtil (ajustes, recursos, DNS, apps) e traduções |
| `lib/debloat.js`, `debloat-data.json` | Dados do Win11Debloat (apps e `.reg`) |
| `lib/reaper.js` | Ceifador: instantâneos de processos, ociosidade por variação de CPU, plano e execução |
| `lib/monitor.js` | Loop único de PowerShell com métricas ao vivo + leitura de hardware |
| `lib/gamer.js` | Modo Jogo automático |
| `lib/edge.js` | Estado, remoção, bloqueio e reinstalação do Microsoft Edge |
| `lib/shortcuts.js` | Atalhos do Windows e do app |
| `lib/updater.js` | Atualização rápida assinada |
| `lib/allies.js` | Instalação dos aliados e apps do WinUtil (winget com conserto da fonte; Release oficial no GitHub como reserva) |
| `lib/procx.js` | Árvore, detalhes, assinatura, conexões, suspender e prioridade de processos (estilo System Informer) |
| `lib/firewall.js`, `simplewall-blocklist.json` | Listas de bloqueio do simplewall e bloqueio por programa no Firewall do Windows |
| `lib/uninst.js` | Desinstalação em massa silenciosa (lógica do Bulk Crap Uninstaller) |
| `lib/bleachbit-data.json` | Definições CleanerML do BleachBit usadas pela The Extinction (`cleaner.bleachbitCategories`) |

## Interface (`app/renderer/`)

| Arquivo | Papel |
|---|---|
| `index.html`, `style.css` | Estrutura e temas (azul, void, vermelho, Modo leve) |
| `core.js` | Estado, API, cartas, efeitos e utilitários |
| `screens.js` | Splash, configuração inicial, tribunal, Cyber Tortura, automação |
| `modules.js` | Módulo de cada carta e o `catalogView` com chips de perigo |
| `arsenal.js` | Setups, atalhos, ações rápidas, notificações e tela de atualização |
| `keys.js` | Atalhos de teclado: paleta de comandos, teclas das cartas, atalhos globais configuráveis |
| `autopsy*.js` | Laudos de autópsia e seus textos em cada idioma |
| `i18n.js`, `i18n/*.js` | Tradutor de DOM: dicionários indexados pelo texto em português, com padrões `{}` |

## Traduções

A interface é escrita em português. `i18n.js` observa o DOM e troca cada texto pelo do dicionário do idioma escolhido (`en`, `es`, `ja`, `ru`, `ko`). Textos que não devem ser traduzidos levam `data-noi18n`. Os scripts de `tools/i18n/` geram os blocos de tradução e validam a quantidade de `{}` em cada linha.

## Geradores de dados (`tools/`)

| Script | Gera |
|---|---|
| `gen_winutil.py` | `app/lib/winutil-data.json` a partir do repositório do WinUtil |
| `gen_debloat.py` | `app/lib/debloat-data.json` e os `.reg` a partir do Win11Debloat |
| `i18n/catalog_text.py` | `app/lib/catalog-text.json` (ajustes do catálogo nos 6 idiomas) |
| `i18n/gen_wu_apps.py` | `app/lib/winutil-apps-i18n.json` (descrições dos apps do WinUtil) |
| `i18n/merge_v3.py`, `i18n/merge_v31.py` | Blocos `/*v3*/` e `/*v31*/` dos dicionários da interface |
| `gen_bleachbit.py` | `app/lib/bleachbit-data.json` a partir do repositório do BleachBit |
| `gen_simplewall.py` | `app/lib/simplewall-blocklist.json` a partir do repositório do simplewall |
| `make_update.js` | Pacote de atualização assinado (`dist/update/`) |
