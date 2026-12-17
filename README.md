# Sua Entrevista Online

Simulador de entrevistas de emprego com IA: escolha o nível e a vaga (de qualquer área), responda a um teste gerado pela IA e receba uma avaliação com feedback acionável.

> Projeto de portfólio, em construção por fases. Fase atual: **1, Fundação**.

## Princípios

- **Sem banco de dados.** Sessões, respostas, histórico e preferências ficam no navegador (`localStorage`).
- **Servidor stateless.** As rotas de API (Fase 2) só validam, chamam o Gemini e devolvem. Não guardam nem logam conteúdo.
- **A chave da IA nunca vai para o cliente.** Fica em variável de ambiente.

## Stack

|             | Escolha                                                | Por quê                                                    |
| ----------- | ------------------------------------------------------ | ---------------------------------------------------------- |
| Framework   | Next.js 16 (App Router), React 19, TypeScript `strict` | Hospedagem nativa na Vercel                                |
| Estilo      | Tailwind CSS v4 + componentes próprios                 | Identidade própria, sem cara de template                   |
| Contratos   | Zod 4                                                  | Um schema gera tipos TS e (Fase 2) o JSON Schema do Gemini |
| IA (Fase 2) | `@google/genai`, API `generateContent`                 | SDK oficial vigente; stateless                             |
| Testes      | Vitest (unitários), Playwright (E2E)                   |                                                            |

## Estrutura

```
app/                    rotas (App Router)
  (marketing)/page.tsx  página inicial
  design/               guia visual vivo
components/
  layout/               cabeçalho, rodapé, troca de tema
  ui/                   primitivos do design system
lib/
  schemas/              contratos Zod: TestConfig, Question, Answer, Evaluation, Session
  session/              máquina de estados do teste (reducer puro) e seletores
  storage/              SessionStore sobre localStorage, com versão e migração
  i18n/                 textos da interface (pt-BR)
  design/               teste de contraste dos tokens
docs/design.md          especificação visual
e2e/                    testes Playwright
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

| Script                            | O que faz                                    |
| --------------------------------- | -------------------------------------------- |
| `npm run dev`                     | Servidor de desenvolvimento                  |
| `npm run build` / `start`         | Build e servidor de produção                 |
| `npm run lint`                    | ESLint                                       |
| `npm run typecheck`               | Gera os tipos de rota e roda `tsc`           |
| `npm run format` / `format:check` | Prettier                                     |
| `npm test`                        | Testes unitários (Vitest)                    |
| `npm run e2e`                     | Testes E2E (Playwright; faz o build antes)   |
| `npm run check`                   | lint + typecheck + format + testes unitários |

Na primeira execução do E2E em uma máquina nova, rode `npx playwright install chromium`.

## Decisões da Fase 1

- **`localStorage` em vez de IndexedDB:** sessões têm poucos KB e o limite de 30 sessões no histórico mantém o total pequeno. IndexedDB traria API assíncrona sem ganho real.
- **Máquina de estados com `useReducer`/reducer puro em vez de XState:** são cinco estados; o reducer é testável sem dependência.
- **Dado corrompido vai para quarentena** (chave `seo:quarantine:*`) em vez de ser apagado na hora, e fica fora do histórico.
- **Tema sem flash:** script estático no `<head>` aplica `data-theme` antes da primeira pintura. Sem escolha salva, segue o sistema.
- **Correção do Quiz no navegador:** o gabarito vem junto das questões (uma única chamada de IA por quiz). Quem abrir o DevTools consegue ver o gabarito; aceitável para uma ferramenta de autotreino.

## Próximos passos

- Fase 2: `AIProvider` + `GeminiProvider`, prompts versionados, rotas `generate` e `evaluate`, retry com reparo, BYOK.
- Fase 3: setup, execução (Quiz e Entrevista), resultado, histórico, retomar sessão.
- Fase 4: acabamento, acessibilidade, CSP, impressão/exportação, apagar dados.
- Fase 5: deploy na Vercel, checklist de produção, limites do plano gratuito do Gemini.
