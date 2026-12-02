# Segurança

O Day of Judgement roda como administrador, então as regras de proteção ficam no código e não dependem de cuidado do usuário. A maior parte está em [`app/lib/safety.js`](../app/lib/safety.js).

## Nada é apagado na varredura

Varrer só lista. Toda exclusão passa por uma tela com as categorias e os arquivos encontrados, e só acontece depois que você confirma.

## Pastas e arquivos bloqueados

Nunca são apagados, nem eles nem o conteúdo:

- `C:\Windows`, `Program Files`, `Program Files (x86)`, `Program Files (Arm)`
- `System Volume Information`, `$Recycle.Bin`, `Recovery`, `Boot`, `$WinREAgent`
- `ProgramData\Microsoft`, `ProgramData\Packages`, `ProgramData\Package Cache`, `ProgramData\USOPrivate`, `ProgramData\ssh`
- `AppData\Local\Packages` e o registro do usuário (`UsrClass.dat`, `ntuser.dat`)
- Arquivos de sistema em qualquer unidade: `pagefile.sys`, `hiberfil.sys`, `swapfile.sys`, `bootmgr`, `desktop.ini` e outros

Pastas como a sua pasta de usuário, Documentos, Downloads, AppData e ProgramData podem ter itens apagados, mas a pasta em si nunca. Excluir dentro de ProgramData, AppData ou do perfil Default pede confirmação dupla. Você também pode adicionar exclusões próprias nas configurações.

## Lixeira e arquivos em uso

- Arquivos pessoais (The Vast, The Lonely, resquícios) vão para a **Lixeira**, não somem.
- Arquivo travado por outro programa é pulado e fica onde está; o app não força nada.

## Alterações de sistema reversíveis

- Ponto de restauração antes da primeira alteração de sistema de cada sessão (configurável).
- Serviços: o estado original é salvo antes de mudar e pode ser restaurado.
- Ajustes do catálogo têm "desfazer"; os do Win11Debloat usam os próprios `.reg` de reversão.
- Entradas de desinstalação quebradas são removidas com backup `.reg`.
- Ajustes 🔴 perigosos pedem confirmação explícita.

## Processos protegidos

O Ceifador e a lista de processos nunca finalizam processos críticos do Windows (System, csrss, lsass, svchost, dwm, explorer, Defender e outros), drivers de áudio e vídeo, clientes de sincronização (OneDrive, Dropbox, Google Drive…), terminais, o próprio app e a janela que está em primeiro plano. Launchers de jogos não são ceifados durante uma partida. Apps com janela recebem um pedido educado de fechamento, então podem pedir para salvar.

## Atualizações

Só pacotes com assinatura Ed25519 válida, SHA-256 e tamanho corretos são aceitos. Detalhes em [atualizacoes.md](atualizacoes.md).
