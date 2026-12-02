# Atualizações rápidas

O executável (`Day of Judgement.exe` + Electron) muda pouco. O app de verdade — interface, cartas, ajustes, traduções — fica num único arquivo, `app.asar`, que pode ser trocado sem baixar outro instalador.

## Como o app se atualiza

1. **Verificação:** a cada 6 horas (ou ao clicar em "Verificar agora" em [cfg] → Automação), o app consulta `https://api.github.com/repos/<repo>/releases/latest`. O repositório padrão é `Speedgoer616/day-of-judgement`.
2. **Manifesto:** baixa o asset `doj-update.json`:
   ```json
   { "version": "3.0.1", "sha256": "…", "size": 11475048, "minShell": "3.0.0", "notes": "…", "sig": "…" }
   ```
   `minShell` é a versão mínima do executável que aceita esse pacote.
3. **Assinatura:** confere a assinatura **Ed25519** de `version \n sha256 \n minShell \n size` com a chave pública embutida em `app/lib/updater.js`. Sem assinatura válida, nada acontece.
4. **Download:** baixa `doj-app.asar`, confere tamanho e SHA-256 e grava em `%APPDATA%\day-of-judgement\updates\<versão>\app.asar`.
5. **Troca:** `boot.js` carrega o asar mais novo na próxima abertura. Se ele falhar duas vezes seguidas antes de terminar de abrir, o app volta sozinho para a versão embutida no executável. O botão "Voltar à versão do instalador" faz o mesmo manualmente.

## Publicando uma versão nova

Precisa da chave privada `tools/keys/update-private.pem`, que fica só no computador do mantenedor (está no `.gitignore`).

```bash
# 1. dependências (uma vez): o empacotador traz o @electron/asar
cd build && npm install && cd ..

# 2. suba a versão em app/package.json e anote no CHANGELOG.md

# 3. gere o pacote assinado
node tools/make_update.js 3.0.2 "o que mudou"

# 4. publique a Release com os dois arquivos
gh release create v3.0.2 dist/update/doj-app.asar dist/update/doj-update.json \
  --repo Speedgoer616/day-of-judgement --title "v3.0.2" --notes "o que mudou"
```

Os apps instalados encontram a Release na próxima verificação, mostram as notas e pedem para reiniciar.

### Quando é preciso um executável novo

- Troca da versão do Electron ou de algo em `resources/` (os `.reg` do Win11Debloat e as licenças ficam fora do asar).
- Mudança que exige uma casca mais nova: nesse caso aumente `minShell` em `tools/make_update.js` e publique também o `.zip` gerado por `build/build.js`.

## Regras da chave

- **Nunca** publique `update-private.pem`, nem em Release, gist ou secret de CI público. Quem tiver essa chave consegue assinar atualizações que todos os apps instalados aceitam.
- Se a chave vazar: gere um par novo, troque a chave pública em `app/lib/updater.js` e `tools/keys/update-public.pem` e distribua um executável novo (a casca antiga continua confiando só na chave antiga).
