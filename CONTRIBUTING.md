# Contribuindo

Obrigado por querer ajudar a julgar computadores.

## Antes de começar

- Bugs e ideias: abra uma [issue](https://github.com/Speedgoer616/day-of-judgement/issues/new/choose) usando um dos modelos.
- Falhas de segurança **não** vão em issue pública: veja [SECURITY.md](SECURITY.md).

## Rodando o código

O app só funciona no Windows 10/11 (x64) e precisa de administrador.

```bash
cd build && npm install && node build.js
```

O executável sai em `dist/Day of Judgement-win32-x64/`. Para testar sem empacotar: `cd app && npm install && npx electron .` num terminal aberto como administrador.

## Regras do tribunal

1. **Segurança primeiro.** Nada pode ser apagado sem prévia. Arquivos pessoais vão para a Lixeira. Pastas do sistema ficam bloqueadas (veja `app/lib/safety.js`). Arquivos em uso são pulados.
2. **Todo ajuste é reversível** e tem um nível de perigo (`danger` 0–3 em `app/lib/catalog.js`).
3. **Sem clones.** Antes de adicionar um ajuste, procure no catálogo; se já existir, use o `HIDE` para fundir.
4. **Seis idiomas.** Texto novo na interface é escrito em português e precisa de entrada nos dicionários `app/renderer/i18n/{en,es,ja,ru,ko}.js`. Os scripts em `tools/i18n/` ajudam a gerar os blocos.
5. **Estética edge, não pesada.** Laudos e imagens podem ser sangrentos e agressivos, mas sem suicídio, autolesão ou violência sexual.

## Pull requests

- Um assunto por PR, com descrição do que muda e como testou.
- Mudanças em `app/` entram na próxima atualização rápida; não altere a chave pública em `tools/keys/` nem em `app/lib/updater.js`.
- Commits em português ou inglês, no imperativo ("Adiciona…", "Corrige…").
