# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). Versões seguem [SemVer](https://semver.org/lang/pt-BR/).
Versões de correção (x.y.**z**) chegam como atualização rápida, sem novo executável.

## [3.1.0] — 2026-12-21

### Adicionado
- **BleachBit na The Extinction**: definições de limpeza (CleanerML) de ~40 programas e 160 opções, com as traduções do próprio BleachBit. Só aparecem os programas encontrados no PC, nada vem marcado, avisos do BleachBit aparecem em cada opção e o app avisa quando o programa está aberto.
- **WinDirStat na The Vast**: abas *Mapa* (treemap clicável) e *Tipos de arquivo*.
- **System Informer na The End**: árvore de processos, painel de detalhes (caminho, linha de comando, usuário, pai/filhos, assinatura digital, versão, serviços, conexões), suspender/retomar, prioridade, finalizar árvore e aba **Rede**.
- **simplewall**: listas de bloqueio por IP (telemetria, Windows Update, extras) como ajustes da The Dark, e bloqueio de internet por programa na The Web e na aba Rede — tudo em regras reversíveis do Firewall do Windows.
- **Bulk Crap Uninstaller na The Stranger**: desinstalação em massa e silenciosa (MSI, Inno Setup, NSIS ou o comando silencioso do programa), um por vez, conferindo no fim e oferecendo caçar os resquícios.
- **Atalhos de teclado**: paleta de comandos (`Ctrl+K`), cartas (`Ctrl+1`…), ações e atalhos globais (`Ctrl+Alt+…`), todos configuráveis.
- Aviso de **cópia travada**: abrir o app quando uma cópia escondida parou de responder oferece fechá-la.

### Corrigido
- **Instalação dos apps open source**: o winget agora é encontrado fora do PATH, usa a fonte `winget`, conserta a fonte sozinho e mostra a saída ao vivo. Se ainda falhar, os aliados são baixados da Release oficial no GitHub e instalados em silêncio, e a instalação é conferida no registro.
- A interface recarrega sozinha se o processo da tela cair.
- Textos que tinham ficado em português nos outros idiomas (Extinção, Vasto, Teia, Estranho, configuração).

## [3.0.1] — 2026-12-02

### Adicionado
- The Stranger → Instalar apps: descrições dos 239 apps do WinUtil e nomes das categorias em português, espanhol, japonês, russo e coreano.
- Código-fonte publicado neste repositório.

## [3.0.0] — 2026-12-01

### Adicionado
- **Ceifador automático** (The End): finaliza apps da Microsoft em segundo plano, Edge escondido, atualizadores, launchers ociosos e, opcionalmente, apps parados; listas "sempre/nunca", prévia e histórico. Aba "Menos processos".
- **Microsoft Edge** (The Stranger): Domar, Exterminar (com bloqueio de reinstalação) e Reinstalar.
- **Atalhos**: restauração do sistema, ferramentas e painéis do Windows, Configurações, Modo Deus e ações do app na Área de Trabalho.
- **Automação**: iniciar com o Windows e Cyber Tortura automática (por boot, dia ou semana); presets de tortura personalizados.
- **The Eye** completo: CPU por núcleo, temperatura, memória, GPU/VRAM, discos com SMART, rede, bateria, hardware e diagnóstico de saúde.
- **Setups** prontos e personalizados, com prévia, exportar e importar.
- **Atualização rápida** assinada (Ed25519) pelas Releases do GitHub, com reversão automática.
- Laudos completos em espanhol, japonês, russo e coreano; laudos do Ceifador e do Edge.

### Alterado
- WinUtil dividido pelas cartas, traduzido nos 6 idiomas e com **nível de perigo** em cada opção.
- Ajustes nativos, WinUtil e Win11Debloat fundidos num catálogo único (cerca de 45 opções clonadas viraram uma só).
- Desempenho: PowerShell persistente, monitor em loop único, Modo leve automático e opção de desligar a aceleração de GPU.

### Removido
- Uma imagem decorativa do tema vermelho com referência a suicídio.

## [2.0.0]

### Adicionado
- Funções do WinUtil distribuídas nas cartas; resquícios de programas e jogos; Modo Jogo automático com Steam.
- Idiomas: português, inglês, espanhol, japonês, russo e coreano.
- Cyber Tortura (antigo Juízo Rápido) e tema vermelho.

### Corrigido
- Erro `spawn ENAMETOOLONG` em scripts grandes.
- Imagens do canto cobrindo o botão de voltar.

## [1.2.0]

### Adicionado
- Laudos de autópsia ao fim de cada julgamento.
- Categorias da ProgramData e "Raio-X da ProgramData"; tarefas agendadas na The Hunt; alternativas open source.
- Carta The Purge com o Win11Debloat.

## [1.0.0]

### Adicionado
- Primeira versão: tela "Foda-se seu computador", configuração inicial, tribunal com as cartas, temas azul e void, limpeza segura com prévia e Lixeira.

[3.1.0]: https://github.com/Speedgoer616/day-of-judgement/releases/tag/v3.1.0
[3.0.1]: https://github.com/Speedgoer616/day-of-judgement/releases/tag/v3.0.1
[3.0.0]: https://github.com/Speedgoer616/day-of-judgement/releases/tag/v3.0.0
