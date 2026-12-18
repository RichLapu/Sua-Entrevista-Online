# Deploy na Vercel

Guia para publicar o Sua Entrevista Online. O app não tem banco, fila nem storage no servidor:
o deploy é só o projeto Next.js mais uma variável de ambiente com a chave do Gemini.

> Limites da Vercel conferidos na documentação oficial em 17/12/2026. Itens marcados
> **[a confirmar]** não puderam ser verificados (a documentação do Google não estava acessível
> daqui) e devem ser conferidos antes de publicar. Planos mudam: reveja ao fazer o deploy.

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

   | Nome                    | Valor                   | Ambientes           |
   | ----------------------- | ----------------------- | ------------------- |
   | `GEMINI_API_KEY`        | sua chave               | Production          |
   | `GEMINI_MODEL_FAST`     | `gemini-3.5-flash-lite` | Production, Preview |
   | `GEMINI_MODEL_EVAL`     | `gemini-3.5-flash-lite` | Production, Preview |
   | `GEMINI_FALLBACK_MODEL` | opcional, outro modelo  | Production, Preview |

   A chave só em **Production** de propósito: sem ela, previews de PR respondem
   "servidor sem chave" (503) e não gastam a cota. Para testar um preview com IA, use a
   chave própria em Configurações (BYOK).
   Os nomes dos modelos são opcionais: sem eles, valem os padrões de `lib/server/env.ts`.
   Erros de servidor do Gemini (500, 502, 503) são repetidos uma vez, após 1 a 2 s. Se a
   repetição também falhar com 5xx e `GEMINI_FALLBACK_MODEL` estiver definido, o app faz uma
   última tentativa nesse modelo. O 504 não é repetido, porque já gastou o tempo do handler
   (50 s na geração, 40 s na avaliação). O log registra só a tentativa, o código e o status
   HTTP (ex.: `[gemini] repeticao: server 500`), nunca o conteúdo.
   Rode `npm run ai:models` com a sua chave para ver quais modelos ela enxerga. Atenção: a lista
   inclui modelos que a API já recusa para contas novas (a família 2.5 responde 404 "no longer
   available to new users"). Só confie num modelo depois de `npm run eval:prompts` passar com ele.

5. **Deploy.**

## 3. Limites de execução

- As rotas `/api/generate` e `/api/evaluate` declaram `maxDuration = 60`, e o próprio
  handler corta a chamada à IA antes (50 s e 40 s). No Hobby, com Fluid Compute (padrão em
  projetos novos), o padrão e o máximo são 300 s, então 60 s cabe com folga. O valor baixo é
  de propósito: limita quanto uma chamada travada consome.
  ([Vercel: Functions limitations](https://vercel.com/docs/functions/limitations#max-duration))
- Corpo das requisições limitado no handler (4 KB na geração, 32 KB na avaliação).

## 4. Proteção contra abuso

Em camadas, da mais forte para a mais fraca:

1. **Faturamento desligado no Google** (item 1): o teto de custo é zero.
2. **Regra de rate limit no Vercel Firewall** para `/api/*`. Disponível no Hobby, com limites:
   **1 regra de rate limit por projeto** (dentro de 3 regras personalizadas), chave por IP (ou
   JA4), janela fixa de 10 s a 10 min e 1.000.000 de requisições permitidas incluídas.
   ([Vercel: WAF Rate Limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting))
   Configuração sugerida: Firewall → Add New → Rule → If **Request Path** **Starts with**
   `/api/` → Then **Rate Limit**, Fixed Window, 60 s, 20 requisições, chave IP, ação padrão
   **429**. Deixe em **Log** por um dia antes de aplicar, se quiser observar o tráfego.
   Os contadores são por região, então o limite efetivo pode ser um pouco maior.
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
  Se o modelo principal anda instável (muitos `[gemini] ... server 500` nos logs), defina
  `GEMINI_FALLBACK_MODEL` com um modelo de outra família.
  Rode `npm run eval:prompts` antes.
- **Chave vazou:** revogue no AI Studio, crie outra, atualize a variável e faça redeploy.
  Como a chave nunca vai ao navegador nem ao repositório, o vazamento teria que vir do painel
  da Vercel ou da sua máquina.
- **Cota estourando:** o app já mostra "limite atingido" e oferece BYOK. Se for recorrente,
  aperte a regra do Firewall.
- **Dados de usuário:** não há o que apagar no servidor. Cada pessoa apaga os seus em
  Configurações → Seus dados.

## Privacidade no plano gratuito

**[a confirmar]** nos [termos atuais da Gemini API](https://ai.google.dev/gemini-api/terms)
e na página de [limites de uso](https://ai.google.dev/gemini-api/docs/rate-limits): no plano
gratuito, o Google pode usar prompts e respostas para melhorar os produtos, e os limites por
minuto e por dia variam por modelo. Confira os números de `gemini-3.5-flash-lite` no painel do AI Studio. O app avisa isso no setup e em Configurações
e recomenda não colocar dados pessoais nas respostas.
