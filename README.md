# Sua Entrevista Online

Simulador de entrevistas de emprego com IA: escolha o nível e a vaga (de qualquer área), responda a um teste gerado pela IA e receba uma avaliação com feedback acionável.

[![CI](https://github.com/RichLapu/Sua-Entrevista-Online/actions/workflows/ci.yml/badge.svg)](https://github.com/RichLapu/Sua-Entrevista-Online/actions/workflows/ci.yml)

> Projeto de portfólio. Fase atual: **5, deploy**. Para publicar, siga [docs/deploy.md](docs/deploy.md).

## Princípios

- **Sem banco de dados.** Sessões, respostas, histórico e preferências ficam no navegador (`localStorage`).
- **Servidor stateless.** As rotas de API só validam, chamam o Gemini e devolvem. Não guardam nem logam conteúdo.
- **A chave da IA nunca vai para o cliente.** Fica em variável de ambiente.

## Stack

|           | Escolha                                                | Por quê                                                                 |
| --------- | ------------------------------------------------------ | ----------------------------------------------------------------------- |
| Framework | Next.js 16 (App Router), React 19, TypeScript `strict` | Hospedagem nativa na Vercel                                             |
| Estilo    | Tailwind CSS v4 + componentes próprios                 | Identidade própria, sem cara de template                                |
| Contratos | Zod 4                                                  | Um schema gera tipos TS e o JSON Schema enviado ao Gemini               |
| IA        | `@google/genai` (API `generateContent`)                | SDK oficial vigente; o antigo `@google/generative-ai` foi descontinuado |
| Testes    | Vitest (unitários), Playwright (E2E)                   |                                                                         |

## Estrutura

```
app/                    rotas (App Router)
  (marketing)/page.tsx  página inicial
  design/               guia visual vivo
  setup/                montar o teste (vaga, nível, modo e ajustes opcionais)
  test/[sessionId]      execução do teste (Quiz ou Entrevista)
  results/[sessionId]   resultado que ensina
  history/              histórico local
  settings/             chave própria (BYOK) e privacidade
  api/generate          gera o teste (stateless)
  api/evaluate          avalia uma resposta aberta (stateless)
components/
  layout/               cabeçalho, rodapé, troca de tema
  setup/ test/ results/ history/ settings/   telas do fluxo
  ui/                   primitivos do design system
lib/
  ai/                   AIProvider, GeminiProvider, prompts versionados, serviço, cliente HTTP
  server/               handlers das rotas, env, validação HTTP, rate limit best-effort
  schemas/              contratos Zod: TestConfig, Question, Answer, Evaluation, Session
  session/              máquina de estados (reducer puro), seletores, cálculo do resultado, repositório
  hooks/                useTestSession: liga máquina, storage e rotas de IA
  storage/              SessionStore sobre localStorage, com versão e migração
  i18n/                 textos da interface (pt-BR)
  design/               teste de contraste dos tokens
docs/design.md          especificação visual
e2e/                    testes Playwright
evals/                  avaliação dos prompts contra a API real
scripts/list-models.mjs lista os modelos disponíveis para a sua chave
```

## Rodando localmente

Requer Node 22+.

```bash
npm install
```

```bash
cp .env.example .env.local
```

```bash
npm run dev
```

### Scripts

| Script                            | O que faz                                                       |
| --------------------------------- | --------------------------------------------------------------- |
| `npm run dev`                     | Servidor de desenvolvimento                                     |
| `npm run build` / `start`         | Build e servidor de produção                                    |
| `npm run lint`                    | ESLint                                                          |
| `npm run typecheck`               | Gera os tipos de rota e roda `tsc`                              |
| `npm run format` / `format:check` | Prettier                                                        |
| `npm test`                        | Testes unitários (Vitest)                                       |
| `npm run e2e`                     | Testes E2E (Playwright; faz o build antes)                      |
| `npm run check`                   | lint + typecheck + format + testes unitários                    |
| `npm run ai:models`               | Lista os modelos Gemini que a sua chave pode usar               |
| `npm run eval:prompts`            | Roda os casos de avaliação dos prompts na API real (gasta cota) |

Na primeira execução do E2E em uma máquina nova, rode `npx playwright install chromium`.

## IA (Gemini)

### Chave

1. Gere uma chave em [Google AI Studio → API keys](https://aistudio.google.com/app/api-keys).
2. Coloque em `GEMINI_API_KEY` no `.env.local` (local) ou em _Environment Variables_ na Vercel. Nunca no código, nunca no cliente.
3. Rode `npm run ai:models` e confira se os modelos de `GEMINI_MODEL_FAST` e `GEMINI_MODEL_EVAL` aparecem na lista.

### Modelos

- `GEMINI_MODEL_FAST` (padrão `gemini-3.5-flash-lite`): gera as questões. Rápido, barato e com a cota gratuita mais folgada.
- `GEMINI_MODEL_EVAL` (padrão `gemini-3.5-flash-lite`): avalia respostas abertas. O `gemini-3.5-flash` dá um retorno um pouco mais crítico, mas levou de 5 a 45 s por avaliação (11 a 120 s com thinking MINIMAL) e estourava o corte de 40 s em produção; o `flash-lite` responde em cerca de 2 s e passou nos mesmos evals.
- Os padrões foram validados com `npm run eval:prompts` em 17/12/2026. A família 2.5 ainda aparece em `npm run ai:models`, mas a API recusa com 404 ("no longer available to new users") em chaves novas. Confirme com `npm run ai:models` e rode os evals antes de trocar.
- O "thinking" é ajustado por família (`lib/ai/gemini-provider.ts`): desligado na geração com 2.5, orçamento pequeno na avaliação, nível `LOW` no Gemini 3+.

### Como as chamadas funcionam

- **Quiz: 1 chamada.** As questões e o gabarito vêm juntos e a correção é feita no navegador.
- **Entrevista: 1 + 1 por resposta** (e mais 1 por resposta de aprofundamento, no máximo uma por questão).
- **Saída estruturada:** `responseMimeType: application/json` + `responseJsonSchema` gerado do Zod. O servidor valida de novo com Zod; se falhar, devolve os erros ao modelo e pede correção (1 tentativa de reparo). Persistindo, responde `invalid_response` e a interface oferece "Tentar de novo".
- **Prompt injection:** vaga, questão e resposta vão em tags delimitadas, com `<` e `>` neutralizados, e as instruções do sistema tratam tudo como dado. A vaga não aceita quebras de linha.
- **Safety settings:** `BLOCK_ONLY_HIGH` nas quatro categorias, para não barrar temas legítimos (saúde, segurança do trabalho, conflitos). Bloqueio vira `blocked` com mensagem amigável.
- **Erros:** cada falha vira um código (`rate_limited`, `timeout`, `invalid_key`, `blocked`...) com mensagem em pt-BR e ação de recuperação. Os logs do servidor registram só o código, nunca o conteúdo.

### Limites do plano gratuito

A chave gratuita tem limites de requisições por minuto e por dia (consulte os valores atuais em [ai.google.dev/gemini-api/docs/rate-limits](https://ai.google.dev/gemini-api/docs/rate-limits)). Como a chave do servidor é compartilhada por todos os visitantes:

- `429` com espera curta (até 4s) é repetido uma vez no servidor; acima disso a rota devolve `429` com `Retry-After` e a interface mostra "muita gente usando agora, tente em instantes".
- **Privacidade:** no plano gratuito, o Google pode usar o conteúdo enviado para melhorar os produtos dele (confira os termos atuais). A interface avisa isso. No plano pago, esse uso não se aplica e os limites são bem maiores.

### Traga sua própria chave (BYOK)

A pessoa pode usar a própria chave gratuita do Gemini. Ela fica só no navegador (`sessionStorage` por padrão; `localStorage` apenas com "lembrar neste dispositivo") e vai no cabeçalho `x-gemini-api-key`. O servidor repassa ao Gemini sem armazenar nem logar. Risco: um XSS na página conseguiria ler a chave; por isso não renderizamos HTML vindo da IA e a Fase 4 adiciona CSP estrita. A tela de configuração chega na Fase 3.

### Rate limit: o que dá e o que não dá

Sem armazenamento compartilhado (restrição do projeto), **não existe rate limit confiável no código**: cada instância serverless tem a própria memória. O limitador em `lib/server/rate-limit.ts` (12 req/min por IP, por instância) só freia rajadas. A proteção real recomendada é uma regra de rate limit no **Vercel Firewall** para `/api/*` (a verificar na Fase 5, conforme o plano), somada ao limite da própria chave. Outras defesas: limite de tamanho do corpo (4 KB / 32 KB), validação Zod, `maxOutputTokens`, timeout de 40-50s e recusa de chamadas de outra origem.

## Decisões da Fase 1

- **`localStorage` em vez de IndexedDB:** sessões têm poucos KB e o limite de 30 sessões no histórico mantém o total pequeno. IndexedDB traria API assíncrona sem ganho real.
- **Máquina de estados com `useReducer`/reducer puro em vez de XState:** são cinco estados; o reducer é testável sem dependência.
- **Dado corrompido vai para quarentena** (chave `seo:quarantine:*`) em vez de ser apagado na hora, e fica fora do histórico.
- **Tema sem flash:** script estático no `<head>` aplica `data-theme` antes da primeira pintura. Sem escolha salva, segue o sistema.
- **Correção do Quiz no navegador:** o gabarito vem junto das questões (uma única chamada de IA por quiz). Quem abrir o DevTools consegue ver o gabarito; aceitável para uma ferramenta de autotreino.

## Decisões da Fase 3

- **Páginas estáticas, dados no navegador:** `/test/[id]` e `/results/[id]` são cascas estáticas; o id vem da URL no cliente e a sessão do `localStorage`. O servidor nunca recebe o teste para renderizar.
- **Autosave a cada ação:** cada evento passa pelo reducer e é gravado na hora. Recarregar no meio de uma geração ou avaliação refaz a chamada pendente em vez de perder o estado.
- **Correção do Quiz configurável:** "a cada questão" (padrão; a resposta conferida fica travada) ou "só no final".
- **Entrevista só conclui com respostas avaliadas:** texto escrito e não enviado bloqueia a conclusão, com atalho para cada questão pendente. Questões sem resposta contam zero, com confirmação.
- **Nota geral:** média de 0 a 10. Quiz: 10 por acerto. Entrevista: nota da resposta principal (o aprofundamento aparece à parte e não altera a média).
- **"Refazer as fracas" não chama a IA:** cria uma sessão nova com as mesmas questões (erradas, sem resposta ou com nota abaixo de 6).
- **Atalhos `[` e `]`** para mudar de questão, ignorados dentro da caixa de texto. Evitei `Alt + ←/→`, que é o "voltar" do navegador.
- **Timer só informativo:** pode ser escondido e não encerra nada.

## Decisões da Fase 4

### Segurança: o que a CSP cobre e o que não cobre

Cabeçalhos em todas as rotas (`lib/security/csp.ts`): CSP, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy` e `Cross-Origin-Opener-Policy`.

**Limite honesto:** a CSP usa `script-src 'self' 'unsafe-inline'`. Testei uma política sem `unsafe-inline` (só `'self'` mais o hash do script de tema, com SRI ligado), e a página não hidratou. O App Router injeta scripts inline com o payload RSC em todo HTML. As alternativas não servem aqui:

- **Nonce:** obriga renderização dinâmica em todas as páginas e é incompatível com o Partial Prerendering usado no projeto.
- **Hash por página:** não acompanha o conteúdo transmitido em streaming.

O que de fato protege contra XSS:

- O React escapa todo texto.
- A saída da IA nunca vira HTML, e não há `dangerouslySetInnerHTML` com dados (só o script de tema, que é estático).
- `connect-src 'self'` impede que um script injetado envie dados, como a chave BYOK, para outro domínio via `fetch`.
- `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` e `frame-ancestors 'none'` fecham os outros caminhos comuns.

### Dados, impressão e acessibilidade

- **Seus dados (Configurações):**
  - Baixar todos os testes em JSON. A chave da API fica de fora de propósito.
  - Apagar tudo: remove do `localStorage` e do `sessionStorage` todas as chaves com o prefixo `seo:` (sessões, preferências, tema e chave BYOK).
- **Imprimir ou salvar PDF** no resultado: sempre no tema claro, em papel branco, sem navegação e com todas as revisões abertas.
- **Acessibilidade verificada com axe** (WCAG 2.1 A/AA) nas telas principais, nos dois temas, nos testes E2E (`e2e/a11y.spec.ts`). Os mesmos testes falham se houver violação de CSP no console. axe não substitui o teste manual com leitor de tela; isso fica na lista do deploy.
- **Telas de erro:** `error.tsx` e `global-error.tsx` não exibem a mensagem técnica (ela pode conter dados da sessão) e lembram que os dados continuam salvos.
- **Movimento:** retorno da IA e gabarito entram com uma animação curta, desligada por `prefers-reduced-motion`.

## Deploy (Fase 5)

O passo a passo, os limites de execução, as camadas de proteção contra abuso e o checklist pós-deploy estão em [docs/deploy.md](docs/deploy.md). Em resumo:

- Importar o repositório na Vercel, com Node 22 e `GEMINI_API_KEY` só em Production (previews não gastam a cota).
- **Desligar o faturamento no projeto do Google ligado à chave:** é o que garante custo zero mesmo sob abuso.
- Regra de rate limit no Vercel Firewall para `/api/*` (o Hobby permite uma regra, por IP). O limite em memória do app é só best-effort.
- O CI (`.github/workflows/ci.yml`) roda lint, tipos, formatação, testes unitários, E2E com a IA simulada e uma checagem de que nenhum código de IA chega ao bundle do navegador.

## Próximos passos

Ideias fora do escopo atual, para conversar antes de implementar:

- Modo **teste prático** (enunciado maior, entrega em texto ou código, rubrica própria).
- Outros idiomas da interface (os textos já estão centralizados em `lib/i18n`).
- Importar o JSON exportado em outro navegador.
- Rate limit compartilhado entre instâncias, se o uso crescer. Isso exigiria um serviço externo (Redis/KV), que hoje está fora por decisão de projeto.
- Streaming da avaliação, para a resposta aparecer enquanto é escrita.
