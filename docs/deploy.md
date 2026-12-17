# Deploy na Vercel

Guia para publicar o Sua Entrevista Online. O app não tem banco, fila nem storage no servidor:
o deploy é só o projeto Next.js mais uma variável de ambiente com a chave do Gemini.

> Itens marcados **[a confirmar]** dependem de limites de plano da Vercel e do Google, que
> mudam com frequência. Confira na documentação oficial antes de publicar.

## 1. Antes de começar

- [ ] PRs das fases mesclados na `main` e CI verde (`.github/workflows/ci.yml`).
- [ ] Chave do Gemini criada no [Google AI Studio](https://aistudio.google.com/app/apikey).
- [ ] **Faturamento desligado no projeto do Google Cloud ligado à chave.** Assim, abuso não
      vira cobrança: no pior caso, a cota gratuita acaba e o app responde "limite atingido".
      Esta é a proteção de custo mais forte do projeto, mais do que qualquer rate limit.
- [ ] Se quiser restringir a chave: no Google Cloud Console, limite-a à
      "Generative Language API". Restrição por IP ou referrer não funciona aqui, porque a
      chamada sai das funções da Vercel, que não têm IP fixo.

## 2. Criar o projeto na Vercel

1. Em vercel.com → **Add New → Project**, importe `RichLapu/Sua-Entrevista-Online`.
2. Framework: Next.js (detectado). Build, output e install: deixe o padrão.
3. **Node.js:** 22.x (Settings → General → Node.js Version), igual ao `.nvmrc` e ao CI.
4. **Environment Variables:**

   | Nome                | Valor                   | Ambientes           |
   | ------------------- | ----------------------- | ------------------- |
   | `GEMINI_API_KEY`    | sua chave               | Production          |
   | `GEMINI_MODEL_FAST` | `gemini-2.5-flash-lite` | Production, Preview |
   | `GEMINI_MODEL_EVAL` | `gemini-2.5-flash`      | Production, Preview |

   A chave só em **Production** de propósito: sem ela, previews de PR respondem
   "servidor sem chave" (503) e não gastam a cota. Para testar um preview com IA, use a
   chave própria em Configurações (BYOK).
   Os nomes dos modelos são opcionais: sem eles, valem os padrões de `lib/server/env.ts`.
   Rode `npm run ai:models` com a sua chave para ver quais modelos ela enxerga.

5. **Deploy.**

## 3. Limites de execução

- As rotas `/api/generate` e `/api/evaluate` declaram `maxDuration = 60`, e o próprio
  handler corta a chamada à IA antes (50 s e 40 s). **[a confirmar]** o teto de duração de
  função no plano Hobby (o padrão atual com Fluid Compute pode ser maior que 60 s; se for
  menor, reduza `maxDuration` e os timeouts em `lib/server/handlers.ts`).
- Corpo das requisições limitado no handler (4 KB na geração, 32 KB na avaliação).

## 4. Proteção contra abuso

Em camadas, da mais forte para a mais fraca:

1. **Faturamento desligado no Google** (item 1): o teto de custo é zero.
2. **Regra de rate limit no Vercel Firewall** para `/api/*`, por IP. Sugestão: 20
   requisições por minuto, com ação "Deny" (429). **[a confirmar]** disponibilidade e limites
   de regras de rate limit no plano Hobby.
3. **Rate limit em memória** (`lib/server/rate-limit.ts`, 12/min por IP): best-effort. Cada
   instância de função tem a própria memória e ela some no cold start; com várias instâncias,
   o limite real é maior. Serve para conter rajadas, não como garantia.
4. **Checagem de origem:** requisições de outros sites são recusadas
   (`sec-fetch-site`/`origin`). Não impede scripts fora do navegador, que forjam cabeçalhos.

## 5. Depois do deploy

Smoke test na URL de produção:

- [ ] Home, setup, histórico e configurações abrem.
- [ ] Cabeçalhos: `curl -sI https://SEU-DOMINIO/ | grep -iE "content-security|x-frame|referrer"`.
- [ ] `curl -s -X POST https://SEU-DOMINIO/api/generate -H 'content-type: application/json' -d '{}'`
      responde 400 (corpo inválido), nunca 500.
- [ ] Um quiz e uma entrevista completos com a chave do servidor.
- [ ] DevTools → Console sem violações de CSP; Network sem chamadas para domínios externos
      (o navegador só fala com o próprio site).
- [ ] Recarregar no meio do teste mantém as respostas.
- [ ] Teste manual com leitor de tela (NVDA ou VoiceOver) no setup, numa questão e no
      resultado. O axe dos testes E2E não substitui isso.
- [ ] Lighthouse (mobile) em `/` e `/setup`.
- [ ] Logs da função (Vercel → Logs): só códigos de erro, nenhum texto de resposta de usuário.

Qualidade dos prompts com a API real (local, com a chave em `.env.local`):

```bash
npm run eval:prompts
```

O relatório sai em `evals/output/`. Rode de novo ao trocar de modelo ou de prompt.

## 6. Operação

- **Rollback:** Vercel → Deployments → deploy anterior → "Instant Rollback".
- **Trocar de modelo:** altere `GEMINI_MODEL_FAST`/`GEMINI_MODEL_EVAL` e faça redeploy.
  Rode `npm run eval:prompts` antes.
- **Chave vazou:** revogue no AI Studio, crie outra, atualize a variável e faça redeploy.
  Como a chave nunca vai ao navegador nem ao repositório, o vazamento teria que vir do painel
  da Vercel ou da sua máquina.
- **Cota estourando:** o app já mostra "limite atingido" e oferece BYOK. Se for recorrente,
  aperte a regra do Firewall.
- **Dados de usuário:** não há o que apagar no servidor. Cada pessoa apaga os seus em
  Configurações → Seus dados.

## Privacidade no plano gratuito

**[a confirmar]** nos termos atuais da Gemini API: no plano gratuito, o Google pode usar
prompts e respostas para melhorar os produtos. O app avisa isso no setup e em Configurações
e recomenda não colocar dados pessoais nas respostas.
