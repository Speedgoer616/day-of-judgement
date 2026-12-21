# As 16 cartas

<div align="center"><img src="img/cartas.jpg" width="520" alt="As cartas do tribunal"></div>

Cada carta abre um módulo. Algumas têm um **aliado open source** (programa recomendado, instalado via winget com um clique).

## Limpeza e espaço

### The Extinction — Limpeza de lixo
Temporários do usuário e do Windows, caches de navegadores, relatórios de erro, miniaturas, logs e caches da ProgramData. Você marca as categorias, vê cada arquivo e só então destrói. Arquivos em uso ficam onde estão.

O grupo **Programas (BleachBit)** usa as definições CleanerML do BleachBit (só as ações de apagar arquivos em caminhos do Windows; registro, ini e bancos de dados ficam de fora). Aparecem apenas os programas encontrados, nada vem marcado, e as raízes protegidas pela carta The Vast continuam intocáveis. *Aliado: BleachBit.*

### The Vast — Mapa de espaço
Mede cada pasta de uma unidade, navega pelo conteúdo e manda para a Lixeira só o que você escolher. Abas: **Pastas**, **Mapa** (treemap clicável — clique entra, botão direito sobe), **Tipos de arquivo** e **Maiores arquivos**. *Aliado: WinDirStat.*

### The Buried — Lixeira
Lista o que está na Lixeira, restaura itens ou destrói de vez.

### The Lonely — Arquivos duplicados
Compara arquivos por conteúdo (hash) e deixa você escolher qual cópia sobrevive. As outras vão para a Lixeira.

### The Desolation — Restos do sistema
Cache do Windows Update, Otimização de Entrega, limpeza do repositório de componentes (WinSxS) via DISM, Windows.old e o "Raio-X da ProgramData" (o que é crítico, importante, cache ou log). Também guarda a política de atualizações do WinUtil.

## Desempenho

### The Spiral — Purificar RAM
Esvazia working sets, lista standby e cache de arquivos pelas mesmas chamadas do kernel que o Mem Reduct usa. *Aliado: Mem Reduct.*

### The Hunt — Inicialização
Programas e tarefas agendadas que abrem com o Windows. Desativa sem apagar, do mesmo jeito que o Gerenciador de Tarefas.

### The Flesh — Desempenho
Modo Jogo automático (detecta jogos da Steam, troca o plano de energia, purifica a RAM, dá prioridade e restaura tudo ao fechar), planos de energia, efeitos visuais, mouse cru e ajustes de memória e energia do catálogo.

### The End — Processos
- **Processos:** lista ao vivo com CPU e memória, modo **árvore** e painel de detalhes (caminho, linha de comando, usuário, pai/filhos, assinatura digital, versão, serviços hospedados e conexões). Ações: finalizar, finalizar árvore, suspender/retomar, prioridade, abrir local, bloquear internet.
- **Rede:** conexões TCP e portas UDP de cada processo, com bloquear/liberar internet.
- **Ceifador:** finaliza automaticamente o que não vale a pena estar rodando — apps da Microsoft em segundo plano, Edge escondido, atualizadores e auxiliares, launchers ociosos (nunca durante um jogo), sua lista "sempre ceifar" e, se ligado, apps com janela parados e programas de fundo ociosos e pesados. Tem lista "nunca ceifar", prévia e histórico. Processos críticos do Windows e a janela em primeiro plano nunca são tocados.
- **Menos processos:** agrupar o svchost, cortar apps em segundo plano e outros ajustes (dicas do canal iGust).

*Aliado: System Informer.*

### The Slaughter — Serviços
Lista curada de serviços dispensáveis com risco de cada um. O estado original é salvo para restaurar.

## Privacidade e Windows

### The Dark — Privacidade
Telemetria, anúncios, IA (Copilot/Recall), localização, Bing na busca e navegadores. Ajustes do DoJ, WinUtil e Win11Debloat no mesmo lugar, sem repetição. A seção **Firewall (simplewall)** liga as listas de bloqueio do simplewall no Firewall do Windows: servidores de telemetria (moderado), extras da Microsoft (arriscado) e Windows Update (perigoso). *Aliado: simplewall.*

### The Purge — Win11Debloat
- **Bloatware:** remove apps da Microsoft e de parceiros pela raiz (lista do Win11Debloat), com opção de reinstalar.
- **Interface do Windows:** barra de tarefas, Explorador, menu Iniciar e aparência, com desfazer e reinício do Explorador quando necessário.
- **Setups prontos:** atalho para os setups de otimização.

### The Stranger — Programas
Programas instalados (com **desinstalação em massa silenciosa**: marque vários e eles saem um por vez — MSI, Inno Setup e NSIS sem janelas; os outros abrem o próprio desinstalador), apps da Store, resquícios de desinstalados (pastas órfãs e entradas quebradas, com backup `.reg`), alternativas open source, **Microsoft Edge** (Domar / Exterminar / Reinstalar), instalador de **239 apps** do WinUtil com descrições nos 6 idiomas e ajustes de componentes. *Aliado: Bulk Crap Uninstaller.*

### The Web — Rede
Troca de DNS (presets do WinUtil), liberar/renovar IP, reset de Winsock, limpar ARP e teste de ping, com saída ao vivo. **Firewall por programa**: bloqueie ou libere a internet de qualquer `.exe` (regras do Firewall do Windows, ideia do simplewall).

### The Corruption — Reparo
SFC, DISM (ScanHealth/RestoreHealth) e CHKDSK, além de recursos opcionais do Windows e consertos do WinUtil.

### The Eye — Monitor
- **Ao vivo:** CPU por núcleo, clock, temperatura, memória detalhada, GPU e VRAM, discos, rede, bateria e processos mais pesados.
- **Hardware:** processador, placa-mãe e BIOS, pentes de RAM, GPU, discos com SMART, Secure Boot, TPM, Defender e arquivo de paginação.
- **Saúde:** diagnóstico com atalho para a carta que resolve cada problema.

## Ferramentas transversais

- **Cyber Tortura:** executa vários instrumentos de uma vez (presets Rotina, Semanal, Pesada e os seus).
- **Setups:** pacotes de ajustes prontos ou criados por você, com prévia antes de aplicar.
- **Atalhos:** teclado (paleta `Ctrl+K`, cartas `Ctrl+1`…, ações e atalhos globais `Ctrl+Alt+…`, todos configuráveis) e atalhos do computador — restauração do sistema, painéis clássicos, Configurações, Modo Deus e ações do app.
- **Automação** ([cfg] → Automação): iniciar com o Windows, tortura automática, Ceifador em segundo plano, Modo leve, aceleração de GPU e atualizações.
