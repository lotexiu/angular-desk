# angular-desk — Atlas em Angular

Vitrine das bibliotecas `@lotexiu/*` feita com Angular: uma mesa de trabalho com janelas arrastáveis, barra de tarefas, menu de aplicativos, temas e exemplos vivos de cada recurso.

**Ver funcionando:** https://lotexiu.github.io/ts-monorepo/angular-desk/

As outras vitrines do mesmo projeto: [react-desk](https://lotexiu.github.io/ts-monorepo/react-desk/).

## O que é

O app consome as bibliotecas do monorepo (`workspace:*`):

- `@lotexiu/typescript` — controles headless, janelas, tema, escalas, máscaras, tempo.
- `@lotexiu/dom` — ponteiro, foco, flutuantes, canvas em worker, variáveis CSS.
- `@lotexiu/angular` — `fromReactive`, `track` e a diretiva `lxPart`, que ligam os signals da lib aos do Angular.
- `@lotexiu/br` — CPF, CNPJ, CEP.

## Como está organizado

- `@lotexiu/atlas` (`packages/atlas` no monorepo): tudo o que não depende de framework, ou seja, núcleo da mesa, temas e CSS, efeitos, programas de canvas e a lógica de cada exemplo. As três vitrines usam o mesmo pacote.
- `src/app/shell/` — a mesa em Angular: janelas, barra de tarefas, menu, relógio, notificações, bloqueio.
- `src/app/ui/` — os controles visuais em cima dos controles headless.
- `src/app/apps/` — um componente por exemplo, ligados ao catálogo em `app-components.ts`.

Os 24 exemplos da vitrine React estão portados, inclusive o efeito de lente do mouse.

## Comandos

```bash
pnpm install
pnpm start        # ng serve
pnpm build        # build de produção
```

As bibliotecas são lidas da pasta `dist` de cada pacote: depois de mudar uma biblioteca, rode `pnpm build` nela.
