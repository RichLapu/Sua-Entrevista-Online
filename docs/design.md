# Especificação visual

**Em uma frase:** Brasa: fundo quase preto, texto claro e um único destaque laranja que brilha, para um público de 20 a 45 anos.

A versão viva está em `/design` (guia visual da aplicação). A fonte única dos tokens é `app/globals.css`; o contraste é verificado em `lib/design/contrast.test.ts`.

## Princípios

- **Escuro por padrão.** Sem nada salvo, o site abre escuro. O claro é uma escolha no botão de tema e fica salvo no navegador.
- **Um destaque só.** Laranja marca ação principal, foco e o que pede atenção. Nada mais é colorido.
- **Brilho só no principal.** O botão principal e a marca têm um brilho laranja (`shadow-glow`); o topo da página inicial tem um brilho de fundo decorativo.
- **Mostrar o produto em vez de adjetivos.** Exemplos reais de pergunta e retorno no lugar de promessas.
- **Componentes não conhecem o tema.** Usam tokens semânticos; o tema claro troca só os valores.

## Cores

| Token               | Escuro (padrão)       | Claro                 | Uso                      |
| ------------------- | --------------------- | --------------------- | ------------------------ |
| `paper`             | `#0d0b0a`             | `#fbf7f3`             | Fundo                    |
| `surface`           | `#17120f`             | `#ffffff`             | Cartões e campos         |
| `sunken`            | `#211a16`             | `#f3ebe4`             | Hover, áreas recuadas    |
| `rule`              | `#2e2520`             | `#e8ddd4`             | Divisórias               |
| `rule-strong`       | `#7f7067`             | `#8c7c70`             | Borda de campos (≥ 3:1)  |
| `ink`               | `#f5efe8`             | `#17110d`             | Texto principal          |
| `ink-2`             | `#b9ada2`             | `#594d44`             | Texto secundário         |
| `ink-3`             | `#9a8d82`             | `#6c5f55`             | Legendas (ainda ≥ 4.5:1) |
| `accent`            | `#ff6a2b`             | `#b33a0a`             | Ação, foco, marca        |
| `accent-soft`       | `#3b1d0f`             | `#ffe7da`             | Seleção                  |
| `success` / `-soft` | `#6fcf8a` / `#11261a` | `#1f7a3f` / `#e3f4e8` | Acerto                   |
| `warning` / `-soft` | `#f2c25c` / `#2e2410` | `#855600` / `#fdf0d5` | Atenção                  |
| `danger` / `-soft`  | `#ff8f80` / `#3a1a16` | `#b42318` / `#fde4e1` | Erro                     |
| `glow` / `-strong`  | laranja a 22% / 45%   | laranja a 16% / 30%   | Brilho (não é texto)     |

No claro, o laranja fica mais fechado para passar AA sobre fundo claro. A impressão usa sempre a paleta clara, sem brilho.

## Tipografia

- Títulos: **Space Grotesk**, negrito, `letter-spacing: -0.025em`, `text-wrap: balance`.
- Texto: **Inter**.
- Código: monoespaçada do sistema.
- Escala (~1,25, corpo de 17px): xs 13 · sm 15 · base 17 · lg 20 · xl 25 · 2xl 31 · 3xl 39 · 4xl 49. O título da página inicial cresce com a tela (até 68px).
- Corpo com entrelinha de 1,65 e medida máxima de 40rem, pensado para respostas longas.

## Espaço, cantos, movimento

- Grade de 4px (escala padrão do Tailwind). Página: 72rem. Texto corrido: 40rem.
- Raios: 6px (chips), 10px (botões e campos), 18px (cartões).
- Sombras: `shadow-float` para o que flutua; `shadow-glow` só no botão principal.
- Transições de 140ms, curva suave de saída; zeradas com `prefers-reduced-motion`. O botão principal sobe 2px no hover.
- Foco: contorno de 2px na cor de destaque, com recuo de 3px, só no teclado (`:focus-visible`).

## Componentes base

`Button` (primary, secondary, quiet), `Input`, `Textarea`, `Field` (rótulo, dica e erro ligados por `aria-describedby`), `Chip`, `Notice` (filete lateral; o título sempre diz o que aconteceu, a cor nunca é a única pista), `ProgressTicks`.
