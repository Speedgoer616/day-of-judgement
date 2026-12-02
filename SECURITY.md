# Política de segurança

## Versões suportadas

| Versão | Suporte |
|---|---|
| 3.0.x | ✅ |
| < 3.0 | ❌ (atualize pelo Download da Release mais recente) |

## Como relatar

Use **[Report a vulnerability](https://github.com/Speedgoer616/day-of-judgement/security/advisories/new)** (aba Security deste repositório). Não abra issue pública para falhas de segurança.

Inclua a versão, o passo a passo para reproduzir e o impacto. Resposta inicial em até 7 dias.

## O que interessa

- Qualquer forma de o app apagar arquivos fora do que o usuário confirmou, ou de contornar os bloqueios de `app/lib/safety.js`.
- Execução de código pela atualização rápida sem uma assinatura válida.
- Injeção de comandos nos scripts PowerShell gerados pelo app.
- Ajustes marcados como "seguro" que quebram o Windows.

## Modelo de confiança das atualizações

- O manifesto `doj-update.json` é assinado com Ed25519. A chave pública está embutida em `app/lib/updater.js` e em `tools/keys/update-public.pem`.
- A chave privada **nunca** é publicada neste repositório.
- O app recusa pacotes com assinatura inválida, SHA-256 diferente ou tamanho diferente do manifesto, e volta para a versão embutida se a nova falhar duas vezes ao abrir.
