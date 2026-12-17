# Especificação visual

**Em uma frase:** o caderno de um mentor exigente: papel quente, tinta escura e um único destaque terracota usado como marca-texto.

A versão viva está em `/design` (guia visual da aplicação). A fonte única dos tokens é `app/globals.css`; o contraste é verificado em `lib/design/contrast.test.ts`.

## Princípios

- **Um destaque só.** Terracota marca ação principal, foco e o que pede atenção. Nada mais é colorido.
- **Filetes, não sombras.** Conteúdo se separa com linhas de 1px. Sombra só no que flutua.
- **Serifa para voz, sans para leitura.** Fraunces em títulos e números de destaque; Public Sans no resto.
- **Mostrar o produto em vez de adjetivos.** Exemplos reais de pergunta e retorno no lugar de promessas.
- **Componentes não conhecem o tema.** Usam tokens semânticos; o modo escuro troca só os valores.

## Cores

| Token               | Claro                 | Escuro                | Uso                      |
| ------------------- | --------------------- | --------------------- | ------------------------ |
| `paper`             | `#f5f1e8`             | `#171411`             | Fundo                    |
| `surface`           | `#fbf8f2`             | `#1f1b17`             | Cartões e campos         |
| `sunken`            | `#ece6da`             | `#110f0d`             | Hover, áreas recuadas    |
| `rule`              | `#dcd4c6`             | `#342e28`             | Divisórias               |
| `rule-strong`       | `#8c806e`             | `#7a6f62`             | Borda de campos (≥ 3:1)  |
| `ink`               | `#1e1a15`             | `#eee7db`             | Texto principal          |
| `ink-2`             | `#574f45`             | `#b5ab9c`             | Texto secundário         |
| `ink-3`             | `#6e6458`             | `#8c8275`             | Legendas (ainda ≥ 4.5:1) |
| `accent`            | `#a3441c`             | `#e58a5c`             | Ação, foco, marca        |
| `accent-soft`       | `#f3e3d7`             | `#3a2519`             | Seleção                  |
| `success` / `-soft` | `#2f6b3f` / `#e2eedf` | `#7dbb8a` / `#1e2c21` | Acerto                   |
| `warning` / `-soft` | `#7f5400` / `#f5ebd3` | `#e0b45c` / `#322914` | Atenção                  |
| `danger` / `-soft`  | `#a12a2a` / `#f6deda` | `#ee8a80` / `#3a1e1b` | Erro                     |

O escuro é uma paleta própria (grafite quente), não uma inversão. O destaque fica mais claro e menos saturado para manter contraste sem brilhar.

## Tipografia

- Títulos: **Fraunces** (variável, eixo `opsz`), semibold, `text-wrap: balance`.
- Texto: **Public Sans** (variável).
- Código: monoespaçada do sistema.
- Escala (~1,25, corpo de 17px): xs 13 · sm 15 · base 17 · lg 20 · xl 25 · 2xl 31 · 3xl 39 · 4xl 49.
- Corpo com entrelinha de 1,65 e medida máxima de 40rem, pensado para respostas longas.

## Espaço, cantos, movimento

- Grade de 4px (escala padrão do Tailwind). Página: 72rem. Texto corrido: 40rem.
- Raios: 3px (chips), 5px (botões e campos), 8px (cartões). Sem pílulas.
- Uma sombra (`shadow-float`), só para menus e diálogos.
- Transições de 140ms, curva suave de saída; zeradas com `prefers-reduced-motion`.
- Foco: contorno de 2px na cor de destaque, com recuo de 3px, só no teclado (`:focus-visible`).

## Componentes base

`Button` (primary, secondary, quiet), `Input`, `Textarea`, `Field` (rótulo, dica e erro ligados por `aria-describedby`), `Chip`, `Notice` (filete lateral; o título sempre diz o que aconteceu, a cor nunca é a única pista), `ProgressTicks`.
