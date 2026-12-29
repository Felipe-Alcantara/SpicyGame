# 🤖 IA.md — Contexto operacional do SpicyGame

> Memória técnica do projeto, no formato do `TEMPLATE-CONTEXTO-IA.md` do
> [Felixo System Design](https://github.com/Felipe-Alcantara/Felixo-System-Design).
> Regra de preservação: registros antigos não são apagados nem reescritos —
> mudanças entram como uma nova entrada datada.

---

## 📊 ESTADO ATUAL (RESUMO VIVO)

Última atualização: [2026-12-29]

- **Fase**: v0.2.1 — auditoria geral concluída em duas passadas (14/09 e 27/09);
  parecer completo em [`AUDITORIA.md`](AUDITORIA.md). Site no ar igual ao `main`.
- **Decisões do dono (27/09)**: não virar app agora — PWA só se surgir demanda,
  nativo fora; continuar público com aviso 18+ na primeira visita; seguir 100%
  local, sem conta nem servidor.
- **Em andamento**: nada neste repositório.
- **Próximo passo sugerido**: o dono decidir se o site leva `noindex` (ver a entrada
  do aviso 18+). Os P1 da auditoria já foram resolvidos.
- **Risco aberto**: revisão editorial das cartas pendente com o casal, com task
  aberta.

---

## 🎯 OBJETIVO DO PROJETO

[2026-07-31] Jogo de cartas para casal (estilo jogo de bebida) rodando 100% no
navegador, sem servidor, sem anúncios e sem conta. Quatro modos — Eu Nunca,
Quem é Mais Provável, Verdade e Desafio — com filtro de intensidade e de
categoria. Público: uso pessoal do casal. Prioridade: clima e simplicidade
acima de qualquer sofisticação técnica.

---

## 🏁 METAS & MILESTONES

- [2026-07-31] ✅ Remover `node_modules` do versionamento e limpar o histórico do git.
- [2026-07-31] ✅ Refatorar o monolito em componentes, hooks e dados separados.
- [2026-07-31] ✅ Expandir o baralho de 126 → 340 cartas, com linguagem jovem/direta.
- [2026-07-31] ✅ Redesenhar a interface (fundo animado, carta arrastável, placar, gaveta mobile).
- [2026-07-31] ✅ Corrigir o caminho de deploy e republicar o site.

---

## 🛠️ STACK & DEPENDÊNCIAS

[2026-07-31] Front-end: React 18 + TypeScript 5 + Vite 5 + Tailwind CSS 3.
[2026-07-31] Animações: framer-motion 11. Ícones: lucide-react.
[2026-07-31] Testes: vitest 4 (`npm test`). Adicionado nesta refatoração — antes
não havia teste nenhum.
[2026-07-31] Deploy: GitHub Pages servindo `main:/docs`. A dependência
`gh-pages` foi removida — ver Resumos de Decisão.
[2026-07-31] `tsconfig.json` passou para `strict: true` + `noUnusedLocals` +
`noUnusedParameters`; o código novo já nasceu compatível e `npm run typecheck`
passa limpo. `npm run build` roda o typecheck antes do bundle.

---

## 📐 DECISÕES DE ARQUITETURA

[2026-07-31] O componente único `CoupleNightGame.tsx` (770 linhas, com dados,
estado, lógica e UI misturados) foi quebrado em:

```
src/
  data/taxonomy.ts        tipos, ordens canônicas e rótulos (fonte única)
  data/cards/*.ts         um arquivo de baralho por modo + index agregador
  lib/                    random, placeholders, storage, cn
  hooks/                  useGameSession (estado da partida), useTimer
  components/ui/          Button, Card, Field, Badge, Modal, Toast
  components/game/        SpicyGame, CardStage, ModeTabs, painéis
  components/layout/      AppHeader, BackgroundFX
```

[2026-07-31] Todo o estado da partida vive em `useGameSession`. Nenhum componente
visual toca em `localStorage` nem embaralha carta por conta própria — a UI só
consome o que o hook devolve. Motivo: era impossível testar ou mudar qualquer
regra sem reler o componente inteiro.

[2026-07-31] Baralho dividido por modo (`never/most/truth/dare`) em vez de um
`cards.ts` único: o conteúdo cresce muito mais que o código, e um arquivo por
modo mantém cada um revisável.

[2026-07-31] Chave de storage versionada (`spicy-game-state-v2`), com leitura de
fallback da chave antiga (`couple-night-state-v1`) para não perder as cartas
customizadas de quem já jogava.

---

## 🎨 DECISÕES DE DESIGN & CONVENÇÕES

[2026-07-31] Código em inglês para nomes técnicos; comentários, textos de UI e
commits em português. Commits em Conventional Commits.

[2026-07-31] Identidade visual própria (não a paleta roxa do FelixoVerse):
fundo `radial-gradient` rosa-escuro/preto, acento `rose/red`, cards de vidro
(`bg-white/[0.04]` + `backdrop-blur`) e cantos `rounded-3xl`. Cada nível tem
tema próprio (`LEVEL_THEME` em `taxonomy.ts`) que pinta o brilho da carta —
quanto mais pesado o nível, mais quente e forte o glow.

[2026-07-31] Estrutura universal do design system mantida: compound components
(`Card` + `CardHeader/Content/Footer`), variantes por prop no `Button`,
`components/ui` vs `components/game` vs `components/layout`, container com
`max-w-6xl` e grid 1 coluna → 2 colunas em `lg`.

[2026-07-31] Acessibilidade: `role="tablist"/"tab"` nas abas, `role="switch"`
com `aria-checked` no interruptor, `aria-label` em todo botão só-ícone, foco
visível (`focus-visible:ring`) em tudo que é clicável, modal com `aria-modal`,
fechamento por Esc e trava de scroll, e `prefers-reduced-motion` desligando o
fundo animado.

[2026-07-31] Todos os `alert()` foram substituídos por um sistema de toasts
(`components/ui/Toast.tsx`) e por modais de confirmação. `alert()` bloqueia a
página e destrói o clima de um jogo de casal.

---

## 🧪 TESTES IMPORTANTES

[2026-07-31] ✅ `src/data/cards/cards.test.ts` (8 testes, todos passando):

- ids únicos em todo o baralho base;
- cada carta está no arquivo do próprio modo;
- níveis e categorias sempre existem na taxonomia;
- pelo menos 5 cartas em cada combinação modo × nível (a partida não seca);
- texto não vazio e curinga bem formado;
- `{p}` e `{p2}` sorteiam pessoas diferentes, aguentam um jogador só e não
  quebram com a lista vazia.

---

## 🐛 BUGS & FIXES RELEVANTES

[2026-07-31] BUG: `node_modules` inteiro (8.519 arquivos) foi commitado.
CAUSA: `.gitignore` tinha só uma linha de cache do `gh-pages`, sem `node_modules/`.
FIX: `.gitignore` completo + `git rm -r --cached node_modules dist` (commit
`5b2bf2f`) e, em seguida, `git filter-repo --invert-paths` para tirar os blobs
de todo o histórico + `push --force`. O `.git` caiu de 23 MB para 568 KB.

[2026-07-31] BUG: `{p}` e `{p2}` podiam sortear a mesma pessoa, gerando frases
como "Ela beija Ela".
CAUSA: os dois curingas eram sorteados de forma independente sobre a mesma lista.
FIX: `lib/placeholders.ts` sorteia o segundo nome excluindo o primeiro; coberto
por teste.

[2026-07-31] BUG: a persistência gravava por cima do estado salvo antes de
terminar de lê-lo, e o `useEffect` de salvar não observava `hiddenIds`.
FIX: flag `hydrated` no `useGameSession` — só grava depois de hidratar — e a
lista de dependências passou a incluir tudo que é persistido.

[2026-07-31] BUG: o texto da carta era recalculado a cada render, então os nomes
sorteados trocavam sozinhos enquanto a carta estava na tela.
FIX: `useMemo` por `card.id` + posição no `CardStage`.

[2026-07-31] BUG: `npm run build` quebrava com `MODULE_NOT_FOUND` no
`rollup/dist/native.js`.
CAUSA: dependência opcional de plataforma do rollup faltando no `node_modules`
antigo (bug conhecido do npm com optional deps).
FIX: `rm -rf node_modules package-lock.json && npm install`.

---

## 🔗 INTEGRAÇÕES & SERVIÇOS EXTERNOS

[2026-07-31] GitHub Pages configurado (via `gh api repos/.../pages`) como
`source: { branch: "main", path: "/docs" }`. `npm run build` escreve direto em
`docs/`; commitar e dar push publica. Nenhuma API, nenhum backend, nenhum dado
sai do navegador.

---

## 📝 NOTAS GERAIS

[2026-07-31] O repositório versiona `docs/` porque é a pasta que o GitHub Pages
serve. `dist/` foi para o `.gitignore` e deixou de ser gerado (o Vite agora
escreve em `docs/`).

[2026-07-31] Easter egg da chama no cabeçalho: senha `novidade`, dica
"O que nos define?". Antes ele só exibia um `alert('Conteúdo desbloqueado!')` e
não fazia absolutamente nada. Agora ele libera o nível **Nuclear** no filtro de
intensidade (75 cartas), guardado em `localStorage` (`spicy-game-nuclear-unlocked`).
É brincadeira do casal, não segurança — a senha está no código-fonte.

[2026-08-17] ✅ O fluxo do easter egg foi corrigido: `SecretModal` agora valida a senha, mostra título, parágrafos e assinatura definidos em `src/data/segredo.ts`, e apresenta estado explícito enquanto o recado ainda não foi preenchido. O nível Nuclear voltou a ser independente do segredo. Validação: 21 testes, `npm run typecheck` e `npm run build` concluídos com sucesso.

[2026-07-31] Baralho: 340 cartas base (era 126). Por modo — Eu Nunca 105,
Mais Provável 80, Verdade 80, Desafio 75. Por nível, cada modo tem no mínimo
9 cartas nucleares e ~20 em cada um dos outros níveis. Os textos originais
foram todos preservados; o conteúdo novo usa linguagem jovem e direta, a pedido.

---

## 🧠 RESUMOS DE DECISÃO

[2026-07-31] CONTEXTO: `node_modules` estava no histórico do git; remover só do
estado atual deixaria os blobs pesando em todo clone.
ALTERNATIVAS: (a) só `git rm --cached` e conviver com o histórico sujo;
(b) `git filter-repo` reescrevendo o histórico e `push --force`.
DECISÃO: (b), autorizada explicitamente pelo dono do repositório. É repositório
pessoal, sem colaboradores, então reescrever hashes não quebra ninguém.
VALIDAÇÃO: `.git` de 23 MB → 568 KB; `git log` preservou os 16 commits com as
mensagens originais; push forçado aceito pelo remoto.

[2026-07-31] CONTEXTO: o pedido "melhorias diversas" era aberto; o Notion não
listava quais.
ALTERNATIVAS: adivinhar e entregar algo grande, ou perguntar antes.
DECISÃO: perguntar. O dono escolheu: mais cartas e categorias, refatoração de
arquitetura, melhorias visuais/UX e "deixe a quantidade de cards mais robusta
(pode usar linguagem jovem/chula)".
VALIDAÇÃO: as quatro frentes foram entregues neste ciclo; ver Metas.

[2026-07-31] CONTEXTO: validar a interface nova sem poder abrir navegador
gráfico.
ALTERNATIVAS: confiar no build, ou dirigir um Chromium headless.
DECISÃO: Playwright (instalação Python do usuário, apontando `executable_path`
para `chromium_headless_shell-1228`, porque a versão esperada pelo pacote
diverge da baixada).
VALIDAÇÃO: capturas em desktop (1280×900) e mobile (390×844), incluindo a
gaveta de ajustes, com `console errors == []`. Dois ajustes vieram daí:
legendas do slider desalinhadas com o Nuclear trancado e o subtítulo do
cabeçalho quebrando linha no celular.

[2026-07-31] CONTEXTO: o script `deploy` rodava `gh-pages -d dist`, mas a API do
GitHub mostrou que o Pages deste repositório serve `main:/docs` — ou seja, o
deploy publicava numa branch `gh-pages` que nem existe no remoto, e o site no ar
vinha de um `docs/` atualizado à mão.
ALTERNATIVAS: (a) reconfigurar o Pages para a branch `gh-pages`; (b) fazer o
build sair em `docs/` e apagar o `gh-pages`.
DECISÃO: (b). Uma pasta só, sem branch órfã e sem dependência extra —
`build.outDir: "docs"` no `vite.config.ts` e a dependência `gh-pages` removida.
VALIDAÇÃO: `npm run build` gerou `docs/index.html` + `docs/assets/*` com os
hashes novos; a configuração do Pages não precisou ser tocada.

[2026-07-31] CONTEXTO: o dev server subiu em `localhost:5174` porque a 5173
estava ocupada por outro app do canvas Felixo.
DECISÃO: não matar o processo da 5173 — ambiente multi-agente, a porta era de
outro agente. Apontei o Playwright para a 5174.
VALIDAÇÃO: a primeira captura veio da aplicação errada e foi descartada; a
segunda, na 5174, mostrou o SpicyGame.

---

> **Assinatura de Origem**
> Formato do arquivo: **Felixo System Design** — https://github.com/Felipe-Alcantara/Felixo-System-Design

---

## [2026-08-17] O segredo da pimenta voltou a ser um recado, não um desbloqueio

**O que estava errado.** O modal atrás da pimenta do cabeçalho pedia uma senha
e, ao acertar, **liberava o nível Nuclear**. Isso nunca foi a intenção: o
segredo sempre foi uma **mensagem para a namorada** — a funcionalidade estava
inacabada de propósito, esperando o texto ser escrito.

**Como o erro entrou.** Na refatoração v0.2.0, um agente encontrou o gancho —
que acertava a senha e só mostrava um alerta — e leu **vazio como quebrado**.
Preencheu com a primeira função plausível que tinha à mão: desbloquear o nível
mais quente. O próprio comentário que ele deixou no `SecretModal.tsx` registrava
o raciocínio: *"antes ele só mostrava um alerta e não fazia nada"*.

> **A lição, que vale além deste projeto:** código incompleto e código quebrado
> se parecem, e a diferença mora na **intenção**, que não está no arquivo. Um
> gancho sem conteúdo não é convite para inventar conteúdo. Quando um agente
> encontrar algo assim, o certo é **perguntar ou registrar**, não preencher.
> Este `IA.md` existe justamente para que a intenção deixe de ser invisível.

### O que mudou

- **`src/data/segredo.ts` (novo)** — o conteúdo do easter egg saiu do código:
  senha, dica, título, mensagem e assinatura. Mexer no recado não deveria exigir
  abrir um componente React. Traz também `senhaCorreta`, `temMensagem` e
  `paragrafos` como funções puras.
- **`SecretModal.tsx`** — deixou de conhecer o Nuclear. Pede a senha e, do outro
  lado, mostra a mensagem com animação. **Fechar e reabrir pede a senha de
  novo**: um segredo que fica destrancado depois da primeira vez deixa de ser
  segredo para quem pegar o aparelho.
- **`SpicyGame.tsx`** — o gate do Nuclear saiu inteiro. A chave
  `spicy-game-nuclear-unlocked` sobrevive apenas para ser **apagada** de quem já
  jogou; deixar lixo no `localStorage` de terceiro é sujeira que ninguém mais
  removeria.
- **`FiltersPanel.tsx`** — o slider vai até o Nuclear como qualquer outro nível,
  e o aviso "🔒 trancado" saiu.

### Decisões

- **O Nuclear não é mais gated.** A alternativa seria uma confirmação explícita
  no filtro, mas ele já é uma escolha consciente: o slider mostra o nome do
  nível e o texto diz que entram todas as cartas até ali.
- **Sem mensagem escrita, a tela diz isso** em vez de abrir um espaço em branco
  — que pareceria defeito e ainda estragaria a surpresa. `temMensagem()` também
  recusa o texto de exemplo que acompanha o arquivo, senão o easter egg
  "funcionaria" exibindo a instrução de preenchimento para quem deveria receber
  o recado.
- **Guarda de entrega**: há um teste afirmando que a mensagem ainda é a de
  exemplo. Quando o texto real entrar, ele falha de propósito — é o lembrete de
  apagá-lo e a prova de que o conteúdo chegou.

### Validação

`npm run typecheck` limpo, **21 testes** verdes (13 novos em `segredo.test.ts`)
e `npm run build` gerando `docs/`. **Não testado no navegador** nesta sessão.

## [2026-09-14] Auditoria geral antes de avançar o desenvolvimento

### Escopo e base de evidência

Esta auditoria atende à task de revisar o jogo antes de avançar o
desenvolvimento e avaliar uma possível transformação em app. A base de código
auditada foi o `origin/main` em `8fedca2`, que contém a refatoração modular e o
build publicado. O checkout local estava em uma revisão divergente e antiga;
por isso ele não foi usado como fonte de verdade.

Foram revisados o código de jogo, os 340 cards, a persistência, a exportação e
importação, os testes, o build, a configuração do GitHub Pages, o bundle
publicado e o histórico recente do repositório. A revisão de conteúdo foi
estática: não substitui uma leitura editorial humana nem uma validação em
aparelho físico.

### Parecer executivo

O produto está tecnicamente jogável e a refatoração não mostra uma regressão
estrutural que impeça o uso. O estado atual é adequado para uso pessoal no
navegador, mas ainda não está pronto para ser tratado como produto público ou
distribuído amplamente: há três riscos P1 de comportamento/conteúdo e pouca
proteção automatizada para o hook que concentra o estado da partida.

Recomendação registrada, ainda sujeita à confirmação do dono: manter o escopo
web/local por enquanto; corrigir os P1; fazer uma rodada real de partidas e
revisão editorial; e, caso surja demanda por “app”, avaliar PWA primeiro. Não
há justificativa técnica atual para começar por um app nativo. A decisão sobre
publicar ou restringir o conteúdo adulto continua sendo do dono.

### Achados priorizados

#### P1 — exportação/importação não preserva o estado anunciado

`useGameSession.ts` exporta apenas `players`, `customCards`, `hiddenIds` e
`scores`. Ficam de fora `currentMode`, `levelIndex` e `cats`, embora o README
prometa exportar/importar “tudo”. A importação também aceita arrays e objetos
sem validar o formato dos cards, jogadores ou placar; um JSON estruturalmente
válido, porém inválido para o jogo, pode entrar no estado em memória.

Evidência: `src/hooks/useGameSession.ts`, bloco de exportação/importação; o
contrato persistido completo está em `src/lib/storage.ts`.

#### P1 — filtro de categorias pode ignorar a escolha do usuário

Quando nenhuma carta atende simultaneamente ao modo, nível, visibilidade e
categorias escolhidas, o pool cai silenciosamente para `byLevel` e depois para
`byMode`. Assim, uma pessoa pode desmarcar assuntos e ainda receber cartas de
categorias não selecionadas. É preciso decidir entre mostrar pool vazio com
orientação, impedir a combinação impossível ou explicitar um fallback; o
comportamento silencioso atual não é seguro para um filtro.

Evidência: `src/hooks/useGameSession.ts:72-79`.

#### P1 — conteúdo precisa de revisão antes de distribuição ampla

Não há IDs duplicados nem textos exatamente repetidos, mas a inspeção encontrou
`n4` com texto truncado e um conjunto de desafios (`d55`, `d57`, `d68`, `d70`,
entre outros) cuja redação merece revisão explícita de consentimento, limites e
possibilidade de recusar. Também há cartas sobre nudez, vídeo íntimo, lugares
públicos e papéis de poder. O aviso do README ajuda no uso pessoal, mas não
substitui uma política editorial para um site/bundle público.

Evidência: `src/data/cards/never.ts` (`n4`) e `src/data/cards/dare.ts`; a
checagem foi estática e não é um veredito jurídico ou de segurança.

#### P2 — o núcleo da partida não tem testes dedicados

Os 21 testes passam, distribuídos em `src/data/cards/cards.test.ts` e
`src/data/segredo.test.ts`. Não existe teste para `useGameSession`, incluindo
pool, avanço sem repetição, fallback de categorias, persistência, reset,
exportação ou importação. Isso deixa os três achados acima sem uma barreira de
regressão.

#### P2 — instalação e qualidade de integração

`npm run typecheck`, `npm test` e `npm run build` passaram. `npm ci` falhou no
ambiente usado (Node 25.3.0/npm 11.6.2) porque o lockfile não contém vários
pacotes opcionais do esbuild esperados pelo npm; foi necessário usar
`npm install --no-audit` para concluir a validação. O repositório também não
tem script/dependência de lint nem workflow de CI próprio. A publicação Pages
gerenciada pelo GitHub teve execução verde, mas isso não substitui testes e
lint do projeto.

A varredura de dependências após a instalação registrou 0 vulnerabilidades de
produção e 5 no conjunto completo (3 moderadas e 2 altas). Esse resultado deve
ser repetido com o lockfile corrigido antes de usar o número como baseline.

#### P2 — outros comportamentos a proteger

- O `poolKey` usa somente IDs. Editar o texto de uma carta customizada sem
  alterar sua presença no pool pode deixar a carta antiga no deck até uma nova
  mudança de pool ou embaralhamento explícito.
- A carga do `localStorage` faz apenas uma checagem superficial de objeto; a
  versão da chave existe, mas não há validação/migração de schema completa.
- A cópia para a área de transferência tem toast de fallback, mas não oferece
  uma área de texto ou download quando `navigator.clipboard` falha.
- A validação anterior em Chromium headless cobriu desktop e viewport mobile;
  esta rodada não teve aparelho físico disponível.

### Balanço e qualidade do baralho

O baralho tem 340 cartas: Eu Nunca 105, Quem é Mais Provável 80, Verdade 80 e
Desafio 75. Por nível: Fofo 100, Picante 93, Hot 102 e Nuclear 45. A divisão
por modo e nível é:

| modo | Fofo | Picante | Hot | Nuclear |
| --- | ---: | ---: | ---: | ---: |
| Eu Nunca | 30 | 29 | 31 | 15 |
| Quem é Mais Provável | 26 | 21 | 23 | 10 |
| Verdade | 22 | 22 | 25 | 11 |
| Desafio | 22 | 21 | 23 | 9 |

Não há repetição exata de ID ou texto. A cobertura de categorias é desigual:
`funny` aparece em 104 cards, `sexual` em 90, `spicy` em 79, enquanto
`roleplay` aparece em 10 e `life`, `twitter` e `drink` em 16–17 cada. Isso
parece parcialmente intencional pela intensidade, mas precisa ser avaliado em
partidas reais, porque o fallback de categorias distorce qualquer conclusão.
Há 85 usos de `{p}` e nenhum uso de `{p2}` no baralho base; o suporte técnico ao
segundo participante existe, mas ainda não é exercitado pelos cards atuais.

### Publicação, privacidade e possibilidade de app

O repositório e o GitHub Pages são públicos. A aplicação não contém chamadas de
rede no código de `src/` e salva nomes, cartas próprias, cartas ocultas,
preferências e placar somente no `localStorage` do navegador; não há conta,
servidor ou sincronização. Isso é uma boa fronteira de privacidade para uso
pessoal, mas não impede que o conteúdo adulto fique visível no código-fonte e
no bundle público. A senha do easter egg não é uma proteção de conteúdo.

O Pages serve `main:/docs`, está com status `built`, e o bundle publicado
respondeu com status 200 contendo o build atual. Não foram encontrados
manifesto PWA, service worker, ícones de instalação ou infraestrutura de
backend. Portanto, PWA é uma possibilidade futura, não uma capacidade já
entregue; “virar app” não deve ser apresentado como concluído.

### Decisão registrada e perguntas para o dono

Registro provisório: continuar como web/local e não iniciar app nativo nesta
rodada; avaliar PWA primeiro somente depois dos P1 e de uma rodada de uso real.
Foram abertas tarefas de follow-up para os bugs, testes, conteúdo, validação
mobile, instalação/CI e decisão de produto. A conclusão desta task fica
delegada para confirmação das decisões abaixo:

1. O uso pessoal no navegador continua sendo o objetivo principal até existir
   demanda concreta por instalação ou compartilhamento?
2. Se houver demanda, PWA deve ser o primeiro caminho, deixando app nativo para
   uma necessidade que a web não cubra?
3. A política desejada continua sem conta, sem servidor e sem sincronização,
   aceitando exportar/importar como mecanismo de compartilhamento?
4. O repositório e o Pages devem continuar públicos com conteúdo adulto, ou o
   conteúdo precisa de restrição/revisão antes de qualquer divulgação?
5. Está autorizada uma rodada editorial completa para corrigir truncamentos e
   tornar consentimento, limites e recusa inequívocos?

### Validação reproduzível desta auditoria

- `npm run typecheck` — passou.
- `npm test` — passou: 2 arquivos, 21 testes.
- `npm run build` — passou; gerou `docs/` com os hashes publicados.
- `npm ci` — falhou por dessincronia do lockfile com pacotes opcionais do
  esbuild; `npm install --no-audit` permitiu a execução da suíte.
- `npm audit --omit=dev` — 0 vulnerabilidades de produção no snapshot avaliado.
- GitHub Pages — configuração `main:/docs`, último deploy observado verde e
  página/JS/CSS publicados respondendo 200.
- Navegador físico — não validado nesta rodada; a evidência headless anterior
  deve ser complementada por Android/iOS real.

## [2026-09-14] Instalação reproduzível e gate de qualidade

### O que mudou

- `package-lock.json` foi regenerado com npm 11 para incluir os pacotes
  opcionais de plataforma do esbuild que estavam ausentes e faziam `npm ci`
  falhar.
- `package.json` agora declara Node.js 24.x e npm 11.x como versões suportadas,
  e o README usa `npm ci` como caminho oficial de instalação.
- `eslint.config.js` adiciona um lint mínimo para JavaScript/TypeScript com
  regras recomendadas e globais de browser/Node, sem misturar lint com
  formatação.
- `.github/workflows/quality.yml` executa em push para `main` e pull request:
  `npm ci`, lint, typecheck, testes e build, sem fallback para `npm install`.

### Validação

No checkout limpo baseado nesta revisão, `npm ci --ignore-scripts --no-audit
--fund=false`, `npm run lint`, `npm run typecheck`, `npm test` (21 testes) e
`npm run build` passaram. A validação local usou Node 25.3.0/npm 11.6.2 e
emitiu o aviso esperado de engine porque Node 25 está fora da versão suportada;
o CI está fixado em Node 24.x LTS. A página oficial de releases do Node lista
Node 24 como LTS e Node 25 como EOL.

`npm audit --omit=dev` terminou sem vulnerabilidades de produção no lockfile
regenerado. Os avisos de depreciação do Vitest/Vite relacionados a opções do
esbuild não falharam os gates e permanecem separados desta correção.

### Decisão

O projeto passa a ter uma única instalação suportada e verificável: Node 24.x +
npm 11.x, com o workflow de qualidade como barreira mínima antes de aceitar
mudanças. A ausência de testes dedicados para `useGameSession` continua sendo
um follow-up separado da auditoria geral.

## [2026-09-14] Contrato completo de exportação e importação

### Decisão e formato

O export/import agora usa `version: 1` e transporta o estado configurável
completo: `players`, `currentMode`, `levelIndex`, `cats`, `customCards`,
`hiddenIds` e `scores`. `deck`, `cursor` e `currentCard` continuam fora do
arquivo porque são derivados novamente a partir do pool e dos filtros.

O importador faz parsing, validação e normalização antes de chamar qualquer
setter: exige enums válidos de modo/nível/categoria, índice de nível dentro da
taxonomia, todas as categorias booleanas, jogadores/IDs não vazios, cards com
shape válido e placares finitos não negativos. Espaços nas strings e duplicatas
de nomes, IDs ocultos e categorias dos cards são normalizados; IDs repetidos de
cards ou um erro estrutural rejeitam o documento inteiro sem alterar a partida.

Exportações antigas sem `version` continuam compatíveis quando contêm os
quatro campos originais. Nesse caso jogadores, cards, IDs ocultos e placar são
aplicados, enquanto modo, nível e categorias permanecem como estavam, pois
esses campos não existiam no formato antigo. Versões futuras desconhecidas são
recusadas explicitamente.

### Validação

A cobertura passou a incluir round-trip do formato atual, normalização,
compatibilidade legada, versão desconhecida, campos ausentes, cards
malformados, JSON inválido e garantia de que entradas rejeitadas não alteram o
estado. No checkout limpo, `npm ci`, `npm run lint`, `npm run typecheck`,
`npm test` (43 testes), `npm run build` e `npm audit --omit=dev` passaram.

## [2026-09-14] Filtro de categorias sem fallback silencioso

### Decisão

O pool agora é estrito: somente cartas que atendem simultaneamente a modo,
nível, visibilidade e categorias ativas entram no deck. Quando nenhuma carta
atende, o pool fica vazio; não existe fallback implícito para `byLevel` ou
`byMode`, evitando exibir assunto que o usuário desmarcou.

### Experiência e validação

O palco e o painel de filtros comunicam que não há cartas com a combinação
atual e o painel oferece `Reativar todas as categorias` quando há categorias
desligadas. Mudança de nível/categoria e cartas ocultas recalculam o pool
deterministicamente. A suíte cobre combinação sem cards, ocultação e mudanças
de nível/categoria.

## [2026-09-27] Segunda passada da auditoria, decisões do dono e site republicado

### Contexto

A task da auditoria ficou em "Delegar" em 14/09: a pesquisa estava feita, mas
as perguntas ao dono tinham ido como texto e nunca foram respondidas. Nesta
rodada as decisões foram tomadas pela ferramenta de pergunta, e a auditoria foi
refeita com o roteiro que funcionou no Histórias Sinistras: baralho inteiro,
regras medidas com o hook real, teste por mutação e build medido no navegador.
O parecer completo, com números e lista de cartas, está em `AUDITORIA.md`.

### Decisões

- **App**: não agora. Se surgir demanda por instalar ou jogar offline, PWA; app
  nativo fica fora porque Apple e Google recusam conteúdo sexual explícito.
- **Publicação**: continua público, com aviso 18+ na primeira visita (task
  aberta). Tornar o repositório privado não esconderia o site: Pages de repo
  privado exige plano pago e segue público fora do Enterprise Cloud.
- **Conta e servidor**: continua 100% local, como o dono já tinha escrito na
  task — é uma qualidade do produto.
- **Cartas**: corrigir só o objetivamente quebrado e listar o resto para o casal.

### O que a medição achou

- **Site defasado.** `docs/` não foi regerado nos commits de 14/09; o Pages
  seguiu servindo o bundle de 17/08 com deploy verde. Corrigido em `71dbb6d`, e
  `abde24e` faz o `Quality` falhar quando `docs/` não bate com o build de `src/`
  (build conferido idêntico no Node 24 e no 25).
- **Filtro de categorias não exclui.** A regra "entra se qualquer categoria
  estiver ligada" faz 88 de 90 cartas de Sexo continuarem com Sexo desligado, e
  100% das de BDSM, Kink e Sexting. Herdado do monolito. Task aberta.
- **Sorteio repete ao alternar modos.** Trocar de modo reembaralha; alternando
  Verdade e Desafio, 69,8% de 500 partidas repetiram carta em 10 rodadas (0% sem
  trocar). Herdado do monolito. Task aberta.
- **Tela branca permanente** quando o `localStorage` traz carta sem `cats`: a
  hidratação não usa o validador da importação. Task aberta.
- **Mutação**: 10 de 15 quebras eram pegas; com os testes novos, 12. Sobrevivem
  nível máximo exclusivo, fim do baralho sem reembaralhar e ausência da trava
  `hydrated`. Task aberta.
- **Regressões**: nenhuma frente ao monolito; o "pack de sessão" era código morto.

### O que mudou

- `90fe9f1` — `scripts/aplicar-revisao-cartas.mjs`: revisa textos por arquivo
  com motivo, simula por padrão, grava tudo ou nada e é idempotente.
- `34f41eb` — cinco cartas quebradas corrigidas (`n4`, `m21`, `t5`, `d17`,
  `d26`) por `scripts/revisoes/2026-09-27-cartas-quebradas.json`, com três testes
  que falhavam antes: texto cortado, nome no Mais Provável e artigo com gênero
  antes de nome sorteado.
- `71dbb6d` — build atual publicado em `docs/`.
- `abde24e` — trava de `docs/` no CI e explicação no README.

### Validação

`npm run lint`, `npm run typecheck`, `npm test` (51 testes) e `npm run build`
limpos. Chromium headless no build, desktop e celular: sem erro de console,
pool vazio com "Reativar todas as categorias", exportação com os 8 campos e
arraste no celular. Runs `Quality` 36298643727 e `pages-build-deployment`
36298643330 com sucesso; o site no ar serve `index-BgaRc73u.js`, igual ao
`docs/` commitado. **Não testado em aparelho físico.**

## [2026-10-02] Revisão editorial do baralho decidida pelo dono

### Contexto

A segunda passada da auditoria (27/09) corrigiu só o objetivamente quebrado e
listou o resto na seção 5.2 de `AUDITORIA.md` para o casal decidir. Esta
entrada fecha essa lista.

### Decisões do dono

- **Consentimento:** reescrever com checagem — nenhuma carta sai; absolutos
  ("onde quiser", "tudo", "Sem discussão" sem limite) viram "pergunte se topa",
  "onde {p} deixar" ou "dentro do que vocês combinaram".
- **Escopo:** aplicar tudo — níveis, categorias, premissas repetidas e linguagem.
- **Gênero:** neutro sem marca; "(a)" e masculino fixo saem do texto. "O outro"
  continua como forma de falar do parceiro (é o padrão de dezenas de cartas).
- **Histórico:** `d67` e `d72` reescritas para não depender do que o app não guarda.
- **Palavra de segurança (`d63`):** pôr antes das cartas de BDSM mexe no sorteio,
  que já tem duas tasks P1 abertas; ficou para task própria.

### O que mudou

- `22e97e1` — `scripts/aplicar-revisao-cartas.mjs` aceita `nivel` e `cats` além
  do texto, valida contra `src/data/taxonomy.ts`, aplica a carta só quando todas
  as partes batem e move a carta para o fim da seção do novo nível.
- `3ba18e9` — 56 cartas revisadas por
  `scripts/revisoes/2026-10-02-revisao-editorial.json`, uma linha de motivo por
  carta; `docs/` republicado. Escolhas minhas dentro das decisões: `d58` perdeu o
  "de quatro cartas" ambíguo; repetições resolvidas mantendo `n19`, `d46`, `d56` e
  `d23` e reescrevendo a outra do par; `d4`/`d14` reescritas para Picante em vez de
  descer para Fofo (onde virariam a terceira e a quarta carta de dança); `d42`
  ("beije onde tiver vontade, sem falar nada antes") não estava na lista e ficou.

### Validação

Três testes novos do baralho falharam antes (acusando `n2`, `n24`, `d37`, `d40`,
`d62`, `d70`; `d67`, `d69`, `d72`; `t58`, `t79`, `t80`) e passaram depois; seis
testes novos do script falharam antes da extensão. `npm run lint`,
`npm test` (60 testes) e `npm run build` limpos; a segunda aplicação da revisão
diz "0 a aplicar"; os quatro arquivos continuam agrupados por nível.

## [2026-10-08] Filtro de categorias com limites, rótulos novos e filtros por visita

### Contexto

A auditoria de 27/09 mediu que o filtro incluía a carta quando qualquer
categoria dela estava ligada: com "Sexo" desligado, 88 das 90 cartas de Sexo
continuavam entrando, e 100% das de BDSM, Kink e Sexting. O registro de 14/09
deste arquivo dizia que o filtro evitava "exibir assunto que o usuário
desmarcou" — isso só valia ao desligar tudo.

### Decisões do dono (08/10, pela ferramenta de pergunta)

- **Regra:** Sexo, Kink, BDSM e Sexting são limites — desligado, sai toda carta
  com o assunto. As outras categorias são assuntos: a carta entra se tiver pelo
  menos um ligado. Alternativas recusadas: Bebida também como limite; exclusão
  para todas (ligar só "Fofo" daria 19 cartas em vez de 48).
- **Rótulos:** as categorias `cute` e `spicy` viram "Carinho" e "Sensual"; os
  níveis ficam Fofo, Picante, Hot e Nuclear.
- **Memória:** os filtros valem só para a visita; ao abrir de novo, tudo volta
  ligado. (A recomendação era manter salvo, para um limite nunca sumir sozinho;
  o painel agora avisa isso.)

### O que mudou

- `5ae663e` — `LIMIT_CATEGORIES` e `TOPIC_CATEGORIES` em `src/data/taxonomy.ts`;
  o `pool` de `useGameSession` exige alguma categoria ligada **e** nenhum limite
  desligado; `FiltersPanel` em dois blocos com a regra de cada um numa frase;
  "O filtro não usa fallback." trocado por uma instrução.
- `4f57f72` — `PersistedState` sem `cats`; a hidratação ignora `cats` de estado
  antigo; export/import seguem com o filtro em uso pelo tipo `TransferableState`.

### Validação

Testes escritos antes, falhando: limite vazando em todo modo/nível (`n88`,
`n30`, `n73`… com Sexo desligado), rótulo repetido entre nível e categoria e as
três expectativas de hidratação. Um teste de guarda (assunto desligado mantém a
carta que tem outro assunto) já passava e segue passando. Depois: lint,
typecheck, `npm test` (63) e build limpos nos dois commits. Chromium headless
sobre o build, desktop 1280×900 e celular 390×844: Eu Nunca até Nuclear 105 →
75 cartas com Sexo desligado (bate com a medição direta do baralho), blocos
Limites/Assuntos, "Carinho"/"Sensual", nenhuma ocorrência de "fallback",
recarregar volta Sexo ligado e mantém o nível, sem erro de console. **Não
testado em aparelho físico.**


## [2026-10-26] Baralho por modo: alternar Verdade e Desafio não repete carta

### Contexto

A auditoria de 27/09 mediu que o sorteio sem reposição só valia dentro de um
modo: trocar de modo mudava o `pool`, e o efeito do hook reembaralhava e voltava
o cursor para zero. Em 500 partidas de 10 rodadas alternadas com o pool de
Verdade em 44, 349 (69,8%) repetiram carta; 10 cartas seguidas no mesmo modo,
nenhuma. Na virada do baralho, a última carta podia voltar logo em seguida
(41 de 300 viradas num pool de 8). Editar o texto de uma carta própria que já
estava no baralho deixava a versão antiga na tela até o próximo embaralhar.

### Decisões

- **Voltar a um modo avança o baralho dele.** Se voltar mostrasse a carta que
  já estava na tela, o uso alternado (Verdade → Desafio → Verdade) repetiria
  *sempre* — pior que antes. Então sair de um modo dá a carta da tela como vista
  (`setCurrentMode` virou `switchMode` dentro do hook; importar e hidratar
  continuam usando o setter cru, sem gastar carta). Custo aceito: clicar numa
  aba só para olhar também gasta a carta daquele modo. Clicar no modo que já está
  aberto não gasta.
- **Mudar o pool ajusta, não recomeça.** As cartas vistas e a da tela ficam, a
  ordem das não vistas fica, as que saíram do pool caem e as novas entram em
  posições sorteadas entre as não vistas (entrar só no fim faria o nível
  subir e as cartas novas só aparecerem depois de todas as velhas). Se a carta
  da tela sai do pool, a próxima não vista toma o lugar; se não há próxima,
  abre-se um ciclo novo.
- **Virada nunca abre com a última carta vista** (pool ≥ 2): se o embaralhamento
  sorteia a mesma na frente, ela troca de lugar com a última do baralho.
- **Nada disso é salvo no `localStorage`**: recarregar a página reembaralha
  (como pedia a task).

### O que mudou

- `61c82ae` — `src/hooks/useGameSession.ts`: o estado `deck`/`cursor`/`poolKey`
  virou `decks` por modo (`ModeDeck`), com `newCycle`, `advance` e `syncDeck`
  como funções puras no topo do arquivo. A API do hook não mudou (`deck`,
  `cursor`, `currentCard`, `nextCard`, `previousCard`, `reshuffle`,
  `setCurrentMode`). `src/components/game/CardStage.tsx`: `card?.text` entrou
  nas dependências do memo do texto — sem isso o baralho atualizado não bastava
  para a edição aparecer; o memo continua por `card.id` + posição, então os
  nomes sorteados não trocam a cada render (conferido no navegador).
  `docs/` regenerado no mesmo commit.

### Validação

Oito testes novos em `useGameSession.test.tsx`; seis falharam antes e passam
depois (alternância com `Math.random` fixo — `expected 1 to be 10`; voltar ao
modo; virada, com `n15` repetida; ajuste do pool; carta da tela oculta; texto
editado) e dois guardam bordas que já passavam (clicar no modo aberto; ocultar a
última carta). Mutações das regras novas, todas acusadas: virada sem a troca,
sair do modo sem avançar, ajuste do pool recomeçando do zero. `npm run lint`,
`npm run typecheck`, `npm test` (71) e `npm run build` limpos.

Chromium via Claude in Chrome sobre o build, com cliques nos botões: 10 rodadas
Verdade/Desafio deram 10 cartas distintas em cada modo (posições 1…10 de 44),
voltar ao modo mostra `2/44` e `2/45`, editar o texto de uma carta própria **na
tela** muda a carta sem mexer na posição (23/45), nome sorteado estável com
quatro re-renders, nenhum erro de console. Uma primeira medição foi descartada:
`AnimatePresence mode="wait"` mantém a carta antiga no DOM durante a saída, e a
leitura sem esperar a animação contou uma carta de Desafio como de Verdade.

### Limitações

- Carta já vista que sai do pool (categoria desligada, carta ocultada) e volta
  entra como nova e pode reaparecer no mesmo ciclo.
- "Embaralhar" continua sem evitar a carta que estava na tela (só a virada evita).
- **Não testado em aparelho físico**; o CardStage não tem teste automatizado
  (a suíte roda em Node, sem DOM) — a edição de texto foi validada só no navegador.
- No Windows com `core.autocrlf=true`, o checkout deixa CRLF no shebang de
  `scripts/aplicar-revisao-cartas.mjs` (o teste dele não carrega) e no
  `index.html` (o build gera `\r\r\n` em `docs/index.html`). O CI roda em Linux
  e não é afetado; localmente, converti esses dois arquivos para LF antes do
  gate, sem commitar. Fica task para blindar com `.gitattributes`.

### Complemento (26/10, mesmo dia): a virada precisava de um teste de ordem

A task do baralho dizia que a regra "a virada não abre com a última carta" também
mataria a mutação "fim do baralho não reembaralha". Medi e **não mata**: com a
virada recomeçando no cursor 0 sem reembaralhar, o teste da virada passa, porque
a primeira carta do baralho antigo nunca é a última dele. O commit
`test: exigir ordem nova na virada do baralho` acrescentou um teste de ordem (com
`Math.random` fixo, onde dois embaralhamentos seguidos não devolvem a ordem
original); só ele acusa essa mutação. Com ele são nove testes novos e 72 na suíte.

## [2026-10-26] As 15 mutações mortas: testes que faltavam, script no repositório e actions na v7

### Contexto

A auditoria de 27/09 quebrou 15 regras críticas de propósito, uma por vez, e três
passavam por toda a suíte: nível máximo exclusivo, fim do baralho sem reembaralhar
e ausência da trava `hydrated`. O script usado ficou fora do repositório, então
não havia como repetir a medição. O workflow `Quality` também mostrava a
anotação "Node.js 20 is deprecated" (`actions/checkout@v4` e `actions/setup-node@v4`).

### Decisões

- **Script no repositório.** `npm run mutacao` (`scripts/mutacoes.mjs`) repete a
  medição em ~20 s: quebra um trecho de **uma linha** por regra (robusto a CRLF),
  roda a suíte, restaura o arquivo e termina com erro se alguma mutação
  sobreviver. Recusa trecho que sumiu ou apareceu duas vezes, e conta como
  *inválida* (não morta) a mutação que só quebra o carregamento da suíte, para não
  inflar o placar. O teste do próprio script (`scripts/mutacoes.test.mjs`) fica
  fora das rodadas de mutação, porque lê o código-fonte mutado.
- **As 15 mutações foram reconstruídas** a partir das regras descritas na
  auditoria (o código original delas não foi guardado): não são necessariamente
  idênticas, byte a byte, às de 27/09, e o placar abaixo vale para estas.
- **A trava `hydrated` não dá para testar pelo sintoma no `react-test-renderer`:**
  ele não monta efeitos duas vezes sob StrictMode (medido: 1 efeito em 5
  configurações, legado e concorrente, com `StrictMode` e com `unstable_strictMode`).
  O teste confere a causa — nenhuma gravação do estado padrão antes da
  hidratação. Simular o StrictMode de verdade exigiria `jsdom`/`happy-dom`.
- **Fora do CI, por ora.** Rodar as mutações a cada push custaria ~20 s e faria o
  build falhar sempre que um trecho mudasse; virou task para decidir.
- **Actions na v7** (`checkout@v7`, `setup-node@v7`), não v5/v6: todas rodam em
  Node 24, e as notas das majors não trazem nada que afete este workflow (runner
  hospedado, `pull_request`/`push`, `cache: npm` explícito).

### O que mudou

- `54091cc` — dois testes em `useGameSession.test.tsx`: o nível escolhido entra
  no baralho em todo modo e nível (o `<` no lugar de `<=` agora é acusado) e
  nenhuma gravação do padrão acontece antes da hidratação. O terceiro
  sobrevivente (fim do baralho sem reembaralhar) já tinha sido coberto em
  `98f9326`, e esse teste de ordem foi o único que o acusou — o teste "não abre
  com a última carta" sozinho passa com a mutação.
- `0c6182e` — `scripts/mutacoes.mjs`, `scripts/mutacoes.test.mjs` (11 testes: a
  lógica de aplicar/classificar e que as 15 ainda se aplicam ao código atual),
  `npm run mutacao` e a seção "Teste de mutação" do README.
- `8848833` — `quality.yml` com `checkout@v7` e `setup-node@v7`.

### Validação

Suíte de 72 para 85 testes; `npm run lint`, `typecheck`, `npm test` e
`npm run build` limpos, com `docs/` idêntico (nada do bundle mudou). Placar de
`npm run mutacao`, **15 de 15 mortas**, cada uma pelo primeiro teste que falhou:

| Mutação | Teste que acusa |
| --- | --- |
| M01 nível máximo exclusivo | inclui no baralho as cartas do nível escolhido |
| M02 fim do baralho sem reembaralhar | a virada embaralha de novo em vez de repetir a ordem |
| M03 sem a trava `hydrated` | nunca grava o estado padrão por cima do salvo |
| M04 filtro de categorias ignorado | aplica modo, nível, categoria e cartas ocultas |
| M05 cartas ocultas ignoradas | hidrata o estado salvo e monta o baralho |
| M06 nível ignorado | hidrata o estado salvo e monta o baralho |
| M07 cursor passa do fim | percorre cada carta uma vez antes de reembaralhar |
| M08 remover jogador mantém o placar | normaliza jogadores, pontua e remove o score junto |
| M09 placar negativo | normaliza jogadores, pontua e remove o score junto |
| M10 `{p}` e `{p2}` iguais | sorteia pessoas diferentes para `{p}` e `{p2}` |
| M11 exportação sem categorias | exporta os dados editáveis e importa estado válido |
| M12 reset sem limpar o storage | restaura todos os defaults e limpa as chaves |
| M13 carta sem categoria | só usa níveis e categorias declarados na taxonomia |
| M14 carta com texto cortado | não publica carta com texto cortado no meio |
| M15 `{p}` no Mais Provável | não nomeia ninguém no Mais Provável |

O workflow `Quality` com as v7 (run `40281007068`) passou em todos os passos e
**sem a anotação de Node 20**; o run anterior, com as v4 (`40280939251`), passou
com ela. Sobra a anotação do rótulo `ubuntu-latest` (migra para o Ubuntu 26 em
19/10), que é outro assunto; o `pages-build-deployment` é um workflow gerido
pelo GitHub e tem a própria anotação de Node 20 (`actions/upload-artifact@v4`),
que este repositório não controla.

### Limitações

- O placar mede **15 regras**, não cobertura: regra que não está na lista não é
  medida. Cada mutação foi morta por um teste de asserção, mas a mensagem do
  placar mostra só o primeiro teste que falhou, não todos.
- A trava `hydrated` foi validada pela causa, não pelo StrictMode real (ver acima).
- O runner do GitHub (Linux, Node 24) roda a suíte e o gate, mas não as
  mutações: `npm run mutacao` só foi executado neste computador (Windows, Node 25).

## [2026-10-26] Alvos de toque de 44 px e contraste AA no celular

### Contexto

A auditoria de 27/09 mediu, no celular (390×844), 9 de 10 alvos da tela inicial
e 182 de 184 da gaveta abaixo de 44 px, dois abaixo do mínimo AA de 24 px (o
slider de intensidade e a caixa "Só ativas") e 25 textos abaixo de 4,5:1, o pior
a 2,34:1. A ferramenta daquela medição não foi guardada (o mesmo que aconteceu
com as mutações), então a primeira parte do trabalho foi tê-la no repositório.

### Decisões

- **Medir antes de mexer.** `npm run acessibilidade` (`cebfe7f`) abre `docs/`
  num Chrome headless e mede alvos e contraste. Sobre o build de `d4e6153` ela
  reproduz os números da auditoria (2,34:1 no rodapé e na dica, 2,43–2,44:1 nos
  rótulos do slider, 3,3:1 em `/40`, 4,45:1 em `/50`, 9 de 10 alvos), então o
  método reconstruído é fiel.
- **A variante `toque:` do Tailwind** (`tailwind.config.js`) vale para
  `pointer: coarse` **ou** abaixo de `lg`. O segundo caso é onde a gaveta
  substitui o painel lateral, então cobre o celular mesmo se o navegador não
  declarar ponteiro grosso. Com mouse e tela larga a interface continua compacta.
- **44 px só em toque; 24 px em qualquer tela.** `Button` sm/md/icon, campos,
  abas de modo, botão Segredo, linhas de switch, chips de categoria e "Só ativas"
  ganham `toque:min-h-11`; o slider e a caixa "Só ativas" passam de 16 para 24 px
  também no desktop. A regra mora nos componentes compartilhados, não em cada tela.
- **Contraste: `text-rose-100/30|40|50` viram `/60`.** Nos fundos sólidos do app,
  `/50` dava 4,45:1 (reprova por 0,05), `/55` já passaria (5,09:1) e `/60` dá no
  mínimo 5,79:1. Escolhi `/60` pela folga sobre os brilhos do fundo, que a medição
  não vê. Perde-se um degrau de hierarquia entre texto de apoio e dica; a
  hierarquia segue por tamanho e peso. Rótulos do slider: 10 → 11 px.
- **Dica de teclado só para ponteiro fino:** com `pointer: coarse` a carta mostra
  "Arraste a carta para o lado."; com mouse, a dica com as setas.
- **Chips de categoria também a 44 px** nos dois formulários (nova carta e edição),
  para a gaveta não ter uma exceção solta; custa linhas a mais num formulário
  pouco usado.

### O que mudou

- `cebfe7f` — `scripts/acessibilidade.mjs` (matemática de cor e medição do DOM, sem
  dependência, 12 testes contra valores de referência do WCAG),
  `scripts/medir-acessibilidade.mjs` (servidor local + Chrome headless),
  `npm run acessibilidade` e a seção do README.
- `6c3aa29` — variante `toque:`, `Button`, `Field`, `ModeTabs`, `AppHeader`,
  `FiltersPanel`, `CardsManager`, `AddCardPanel`, `CardStage` e as opacidades de
  texto em 11 arquivos; `docs/` regerado no mesmo commit.

### Validação

`npm run acessibilidade`, mesmo build de partida, celular 390×844 com
`pointer: coarse` (confirmado: `matchMedia` devolveu `true`):

| Tela | Alvos abaixo de 44 px (antes → depois) | Abaixo de 24 px | Textos abaixo do AA |
| --- | --- | --- | --- |
| inicial | 9 de 10 → **0 de 10** | 0 → 0 | 4 de 19 → **0** |
| Segredo | 5 de 5 → **0 de 5** | 0 → 0 | 0 → 0 |
| gaveta | 172 de 173 → **0 de 173** | 2 → **0** | 25 de 422 → **0** |
| desktop (mouse) | 179 de 181 → 179 (compacto de propósito) | 2 → **0** | 30 de 440 → **0** |

`npm run lint`, `typecheck`, `npm test` (97) e `npm run build` limpos; as 15
mutações seguem mortas. Quality e Pages passaram e o site no ar serve
`index-BMEEwvP7.js` e `index-nA20BF4P.css`, idênticos ao build local. A dica foi
conferida nos dois tipos de ponteiro (toque vê só a frase de arraste; mouse vê a
das setas). Capturas do celular em quatro estados (tela inicial, topo da gaveta,
formulário de carta nova e Biblioteca) mostram o layout íntegro; a Biblioteca
fica com linhas mais altas, porque os botões descem para uma linha própria quando
os rótulos ocupam a largura. As linhas de switch das categorias foram medidas
(44 px), não vistas: a captura desse trecho falhou por um defeito do meu script de
captura.

### Limitações

- **A medição é uma aproximação**: usa cores de fundo dos ancestrais (gradiente:
  pior caso entre as paradas) e não vê desfoque, sombra nem os halos do fundo.
  Texto sobre um irmão posicionado — o rótulo da aba ativa sobre o gradiente — é
  medido contra o ancestral; à mão, branco sobre as paradas dá 4,70:1 (rose-600)
  e 4,83:1 (red-600), então passa.
- **Fora da medição:** contraste de elementos que não são texto (bordas, anel de
  foco; o padrão pede 3:1), o modal de importar/resetar e os avisos temporários.
  Só o modal do Segredo, a tela inicial e a gaveta foram medidos.
- **Não testado em aparelho físico** (a task de Mobile continua aberta). O
  `pointer: coarse` foi emulado por flag do Chrome; o `toque:` por largura vale
  em qualquer navegador estreito.
- A contagem de textos varia em ±1 entre execuções (440 e 439 no desktop), por
  animação em andamento.
- O desktop com mouse segue com alvos de 24 a 42 px, todos acima do mínimo AA.

## [2026-10-26] Dados do usuário: excluir com confirmação, importar sem apagar e backup em arquivo

### Contexto

Pendência da auditoria de 27/09 (P2, "Os dados do usuário têm pouca proteção"):
exportar era o único backup e só copiava para a área de transferência; excluir
carta própria era um toque sem volta; e importar substituía tudo sem dizer, o que
inviabilizava receber o baralho de outra pessoa. Task: SpicyGame/Dados — proteger
as cartas próprias e o backup do usuário.

### Decisões

- **Excluir pede confirmação, em vez de desfazer pelo toast.** O critério era
  "nenhuma perda de carta própria com um toque só": com desfazer, a carta some num
  toque e só volta se a pessoa vir o aviso a tempo (3,2 s). O modal é o mesmo
  padrão do "Apagar tudo?" e mostra o texto da carta. Desfazer após confirmar não
  existe — fica como possibilidade, não como pendência.
- **Importar tem dois caminhos explícitos.** "Substituir tudo" é o comportamento de
  sempre, agora dito com as palavras e com a contagem de cartas próprias que a
  pessoa tem hoje. "Só somar cartas" é novo e usa o mesmo `parseGameState`: não toca
  em jogadores, placar, filtros nem ocultas. Carta igual a uma que já existe (mesmo
  modo e mesmo texto, sem contar caixa e espaços; vale também contra o baralho base
  e contra repetidas dentro do arquivo) é ignorada; id já em uso — inclusive o de
  carta apagada que segue em `hiddenIds`, para não entrar oculta — ganha id novo.
- **Escolher arquivo ao importar** foi acrescentado além do pedido: um backup que
  só volta abrindo o arquivo, copiando e colando é meio backup, principalmente no
  celular. São poucas linhas e não muda o formato.
- **Exportar vira Copiar e Baixar.** O arquivo se chama `spicy-game-AAAA-MM-DD.json`
  (data local). Se a cópia falhar — o navegador nega ou a página nem tem área de
  transferência — abre um campo só de leitura, já selecionado, com o JSON exato.
- **O formato `version: 1` não mudou**: `Baixar` entrega o mesmo `serializeGameState`.

### O que mudou

- `ea0edb2` — `Modal` com `max-h-full` e rolagem interna (achado na validação,
  abaixo).
- `4b8a5f8` — `CardsManager`: a lixeira abre a confirmação; `src/test-render.ts`
  (ajudas de teste de tela com react-test-renderer, sem dependência nova).
- `e1d3f04` — `mergeCustomCards`, `describeMergeResult` e `importCards` no hook.
- `16955ad` — `src/lib/download.ts`, `exportFileName`, Copiar/Baixar e o campo de
  cópia manual no `DataPanel`.
- `ca5af93` — o modal de importar com os dois caminhos e o seletor de arquivo,
  README e `docs/` regerado (`index-f0C0LsqC.js`, `index-Xow0FxPP.css`).

### Validação

- `npm run lint`, `typecheck` e `build` limpos; `npm test`: **120** (97 + 23 novos:
  6 em `stateTransfer`, 3 no hook, 3 em `CardsManager`, 11 em `DataPanel`). Todos
  falharam antes da implementação; o primeiro, por `onDelete` ser chamado com um
  toque. Quebrei de propósito cinco comportamentos e cada quebra derrubou os testes
  certos: lixeira apagando direto (3 testes), cópia que falha sem mostrar o texto
  (2), "somar" chamando a substituição (2), id repetido mantido (3) e duplicata não
  ignorada (2); restaurado, voltou a passar. `npm run mutacao`: 15 de 15 mortas.
- **No Chrome headless, com cliques reais por coordenada: 28 conferências, todas
  passaram** (celular 390×844, 360×560 e 740×360, desktop 1280×900): a lixeira só
  pergunta; Cancelar não apaga; Excluir apaga só a carta certa; Baixar gera
  `spicy-game-2026-10-26.json` com o JSON versionado; com a cópia negada pelo
  navegador (permissão `clipboard-write` negada) o campo abre com o JSON idêntico,
  só leitura e selecionado; com a permissão liberada o clipboard recebe o mesmo
  JSON; o seletor de arquivo do Chrome coloca o conteúdo no campo; "Só somar" entra
  2 cartas (uma com id repetido, que ganhou id novo), ignora 1 e deixa jogadores,
  placar e nível como estavam; "Substituir tudo" troca a partida; JSON inválido
  mostra o erro e mantém o texto; nenhum erro de console. O bundle validado tem o
  mesmo `sha256` do que foi commitado em `docs/` (`cf1d23c75e3c…`).
- **A validação achou um defeito meu:** o modal de importar, mais alto com o texto
  novo, passava 15 px da janela em 360×560 e, deitado (740×360), tinha 470 px numa
  janela de 360: título cortado e o botão "Só somar cartas" inalcançável. Corrigido
  no `Modal` compartilhado (`ea0edb2`) e medido de novo.
- `npm run acessibilidade`: gaveta no celular com 174 alvos (era 173; "Exportar"
  virou "Copiar" e "Baixar"), **0 abaixo de 44 px**, 0 de 423 textos abaixo do AA.
- O modal de importar, que a medição de 26/10 não cobria, foi visto em captura nos
  três tamanhos, assim como os de copiar manual e excluir. O de resetar não foi
  alterado nem visto, e o contraste dos modais novos não passou pela medição.

### Limitações

- **Sem desfazer depois de confirmar** a exclusão, e "Substituir tudo" não guarda
  cópia de segurança do que apagou — a proteção é o texto claro e o botão de baixar
  antes.
- **Só Chrome headless no Windows.** Download por Blob, cópia e seletor de arquivo
  não foram vistos em Safari/iOS nem em WebView de aplicativo, onde a área de
  transferência costuma negar (é o caso que o campo manual cobre).
- **A rolagem do `Modal` em tela baixa só tem a medição manual**: o script de
  validação ficou fora do repositório e a suíte não roda navegador. Os testes de
  tela (react-test-renderer) conferem comportamento, não layout nem CSS.
- Os avisos (toast) ficam 3,2 s no rodapé e têm `pointer-events-auto`: no celular
  eles cobrem os botões do fim da gaveta, como "Copiar" logo depois de "Baixar".
  Já era assim; só ficou mais visível com dois botões de exportar.
- Sem teste em aparelho físico (task de Mobile continua aberta).

## [2026-12-28] Palavra de segurança antes da primeira carta de BDSM ou Kink

### Contexto

A revisão editorial de 02/10 deixou para task própria pôr a palavra de segurança
antes das cartas de BDSM. Até aqui só existia a carta `d63`, solta no sorteio do
Desafio: podia sair depois das outras ou nem sair.

### Decisões

- **Aviso no lugar da carta, não a `d63` reposicionada.** Vale nos quatro modos,
  funciona com BDSM desligado e Kink ligado, e não mexe no sorteio. A `d63`
  continua no baralho de Desafio.
- **Uma vez por partida**: volta ao recarregar a página ou resetar, não ao
  embaralhar.
- **A palavra é "vermelho"**, escolha do agente (o projeto não definia nenhuma),
  em `SAFEWORD` de `src/data/taxonomy.ts`. O aviso convida a combinar outra.
- **O aviso não gasta carta**: seguir revela a carta que esperava, e trocar de
  modo com ele na tela não dá a carta como vista.

### O que mudou

`SAFEWORD` e `SAFEWORD_CATEGORIES` na taxonomia, `safewordPending` em
`useGameSession`, o aviso no `CardStage` (com `role="alert"`), dois testes novos
(regra no hook, tela no `CardStage.test.tsx`) e o README.

### Validação

Só pelo CI do PR #1: lint, typecheck, 122 testes e build passaram. A etapa que
compara `docs/` com o build falhou, porque `docs/` não foi regerado junto.

### Limitações

- **Não visto em navegador nem em aparelho**, e os testes novos não foram vistos
  falhando antes da mudança. O anúncio do leitor de tela também não foi testado.
- O site só mostra o aviso depois de `npm run build` com `docs/` commitado.

## [2026-12-29] LF também no checkout do Windows

### Contexto

Pendência de 26/10: com `core.autocrlf=true`, o checkout gravava CRLF. O shebang
com `\r` impedia os testes de `scripts/` de carregar, e o build gerava um
`docs/index.html` que o `Quality` recusa. O CI só rodava em Linux e não via.

### Decisões

- **`* text=auto eol=lf` para tudo**, em vez de só `*.mjs` e `index.html`: a lista
  estreita envelhece a cada arquivo novo, e o repositório já guardava tudo em LF,
  então nenhum arquivo precisou ser renormalizado.
- **`Quality` em Linux e Windows**, com os mesmos passos.

### Validação

No PR #2, o Windows foi ligado antes da correção (run `52449366295`): Linux passou
e o Windows falhou em `npm test`, com `aplicar-revisao-cartas.test.mjs` e
`mutacoes.test.mjs` em `SyntaxError: Invalid or unexpected token`.

### Limitações

- Clone do Windows anterior à regra continua com CRLF no disco: clonar de novo.
- A falha do build com CRLF não foi reproduzida no CI, porque o job parou antes,
  nos testes; ela foi medida em 26/10 e vista de novo em 28/12.

## [2026-12-29] Mutação semanal no GitHub e `Quality` conferido no Ubuntu 26

### Contexto

Duas pendências de CI de 26/10: a mutação só rodava quando alguém lembrava, e o
rótulo `ubuntu-latest` ia passar para o Ubuntu 26 sem commit nenhum daqui.

### Decisões

- **Mutação agendada, uma vez por semana** (`.github/workflows/mutacao.yml`, com
  disparo manual), a opção recomendada na task. A cada push dobraria o tempo do
  `Quality` e deixaria o `main` vermelho quando a lista envelhecesse; só local
  depende de lembrar. Para desfazer, basta apagar o arquivo.
- **`ubuntu-latest` fica como está.** A migração já chegou: o run `52449884851`
  (29/12) rodou em `ubuntu-26.04` e passou em todos os passos, então não há por
  que fixar o 24.04.

### Limitações

- O aviso pode chegar até uma semana depois da regressão, e alguém precisa olhar.
- O GitHub desliga o agendamento de repositório público parado há 60 dias; religar
  é um clique na aba Actions.
- A medição de acessibilidade (`npm run acessibilidade`) continua só local.

## [2026-12-29] Mutação cobre os limites do filtro e o baralho por modo

### Contexto

As 15 mutações são as da auditoria de 27/09. Os limites do filtro (08/10) e o
baralho por modo (26/10) nasceram depois: dava para quebrar uma dessas regras com o
placar ainda em 15 de 15.

### O que mudou

- `M16` a `M21` em `scripts/mutacoes.mjs`: limite tratado como assunto, sair do modo
  sem gastar a carta, clicar no modo aberto gastando carta, carta editada com o texto
  antigo, cartas novas sempre logo depois da tela e ciclo que abre com a última vista.
- **`M16` troca a exclusão por `true`**, em vez de só tirar a negação como dizia a
  task: sem a negação o baralho inteiro muda e quase todo teste acusa, o que não mede
  a regra do limite.
- Um teste novo, `a carta nova entra em posição sorteada entre as não vistas`.

### Validação

No GitHub (workflow `Mutation`), antes do teste novo: 20 de 21, com a `M20` viva (run
`52451464276`, 27 s de medição). Com ele, 21 de 21.

## [2026-12-29] Carta vista que sai do filtro e volta não se repete

### Contexto

As duas primeiras limitações da entrada de 26/10 (baralho por modo): ocultar e
reativar uma carta já vista, ou desligar e religar um assunto, a devolvia como nova
no mesmo ciclo; e "Embaralhar" podia abrir com a carta que estava na tela.

### Decisões

- **As vistas que saem do pool ficam guardadas em `seenOut`**, por modo, até a
  virada. Ao voltar, entram no começo da parte já vista do baralho.
- **O contador "N / M" não muda de sentido**: o baralho continua com todas as cartas
  do pool, então M segue sendo o total. Quando uma vista sai ou volta, N acompanha.
- **Pool vazio não conta como virada**: desligar tudo e religar mantém as vistas.
- **`reshuffle` passa a carta da tela para `newCycle`**, como a virada já fazia.

### Validação

Três testes novos, vistos falhando antes da correção (run `52452200599`), e as
mutações `M22` e `M23` para as duas regras.

### Limitações

- A carta que esperava na tela sem ter sido lida (atrás do aviso da palavra de
  segurança, ou a próxima de um modo que se deixou) também conta como vista se sair
  do filtro: volta só no ciclo seguinte. Não repete nada, só adia essa carta.
- Quem volta com "Anterior" e oculta uma carta da frente a recebe de volta entre as
  não vistas, como as demais da frente.
- Se todas as cartas que sobraram no filtro já foram vistas, abre-se um ciclo novo e
  a memória recomeça.

## [2026-12-29] Validação de fluxos no navegador versionada e no `Quality`

### Contexto

O percurso de 26/10 (28 conferências no Chrome) foi feito por um script de rascunho. Foi
ele que achou o modal de importar inalcançável em tela baixa, e nada no repositório
impedia o defeito de voltar.

### Decisões

- **`npm run validar`** (`scripts/validar-fluxos.mjs`), sem dependência nova: fala com o
  Chrome pelo protocolo de depuração e reaproveita `servir` e `acharChrome`.
- **Roda no `Quality`, depois do build, em Linux e Windows.** A task sugeria deixar fora
  do GitHub até decidir o que roda lá; sem isso, a proteção dependeria de alguém lembrar.
  Para desfazer, basta apagar os dois passos do workflow.
- **O percurso prova que a conferência do modal funciona**: no fim, tira do `Modal` aberto
  as classes `max-h-full` e `overflow-y-auto` e exige que ela acuse.
- **A cópia só é testada com a permissão negada**, para o comando não sobrescrever a área
  de transferência de quem o roda. A cópia que dá certo segue nos testes de tela.

### Limitações

- Só Chrome, com celular emulado: Safari/iOS e aparelho físico continuam sem teste.
- No desktop, o percurso só passa pela Biblioteca.

## [2026-12-29] O toque atravessa os avisos

### Contexto

Limitação de 26/10: o aviso do "Baixar" fica 3,2 s sobre o fim da gaveta, e o toque em
"Copiar" por baixo dele não acontecia.

### Decisões

- **Tirar o `pointer-events-auto` dos avisos**, a opção recomendada na task: nenhum aviso
  tem o que clicar. Posição, duração e `aria-live="polite"` não mudaram.

### Validação

`npm run validar` leva "Copiar" para baixo do aviso, confere quem recebe o toque e toca
de verdade. Falhou antes da mudança em Linux e Windows (run `52461374448`) e passou depois
(run `52461871576`).

### Limitações

- Tocar num aviso aciona o botão coberto por ele. Em tela baixa, logo depois de "Baixar o
  que tenho hoje", esse botão pode ser "Substituir tudo"; o backup acabou de ser baixado.

## [2026-12-29] Chip de categoria único e linha da Biblioteca mais baixa

### Contexto

Dois restos de 26/10: o chip de categoria existia duas vezes, com estilos quase iguais, e
no celular os botões da Biblioteca desciam para uma linha só deles.

### Decisões

- **`ui/ChipToggle`** nos dois formulários, com o estilo da carta nova (12 px, anel de
  foco). Na edição o chip era 1 px menor e não tinha anel de foco próprio.
- **Linha em grade**: texto à esquerda, ações à direita e etiquetas embaixo. Os botões
  continuam com 44 px; o ganho vem do layout.
- **Carta própria tem quatro botões, em 2×2**, com as etiquetas ao lado deles: em fila,
  sobrariam uns 90 px para o texto no celular.

### Validação

Altura média das 60 primeiras linhas no celular (390×844), pelo `npm run validar` no
GitHub, runs `52461374448` e `52461871576`: 141,0 → 128,4 px no Windows e 144,7 → 136,2 px
no Linux. Nenhum alvo da gaveta abaixo de 44 px, com a edição de carta aberta.

### Limitações

- A altura de antes não foi medida no desktop, e `npm run acessibilidade` (contraste) não
  rodou sobre este build.

## [2026-12-29] "Baixar o que tenho hoje" no modal de importar

### Contexto

Limitação de 26/10: "Substituir tudo" não tem volta, e quem abria o modal já com o
arquivo na mão precisava fechar, baixar o backup e voltar.

### Decisões

- **Um botão de baixar dentro do modal**, a opção recomendada na task. Entrega o mesmo
  arquivo do "Baixar" e não fecha o modal nem perde o que foi colado.
- Descartadas: baixar sozinho ao confirmar (download que ninguém pediu) e guardar uma
  cópia no `localStorage` para desfazer (duplica os dados e cria um estado novo para
  manter).

### Limitações

- Quem não tocar no botão continua sem cópia: a substituição segue sem desfazer.

## [2026-12-29] Compartilhar só o baralho: não agora

### Contexto

Quem envia o baralho manda o backup inteiro, com nomes e placar. Faltava decidir se
haveria um arquivo só de cartas.

### Decisões

- **Não fazer agora**, a opção recomendada na task: ninguém pediu para compartilhar
  baralho, e hoje só o casal joga. O README avisa o que vai no arquivo.
- **Reabre** com um pedido concreto ou se o jogo for divulgado.
- **Se reabrir, formato novo** (`version: 2`, `kind: "cards"`), aceito só por "Só somar
  cartas". Um `version: 1` com jogadores e placar vazios foi descartado: "Substituir tudo"
  com ele zeraria a partida de quem recebe.

## [2026-12-29] Estado salvo passa pelo validador da importação

### Contexto

A carga do `localStorage` aceitava qualquer objeto: uma carta própria sem `cats` deixava a
tela branca em toda carga, sem saída pela interface (AUDITORIA, P2).

### Decisões

- **`parseSavedState`** (`lib/stateTransfer.ts`) usa os mesmos validadores da importação,
  passando um item por vez: cai só o malformado. A importação continua tudo-ou-nada.
- **Modo ou nível inválido volta ao padrão**; jogador, placar ou id oculto inválido sai sozinho.
- **Carta com id repetido ganha id novo**, em vez de sumir.
- **Carta com `cats: []` continua válida, agora também na importação.** A primeira versão do
  jogo (2025) deixava criar carta sem categoria; descartá-la na carga apagaria carta de quem
  joga desde então, e o backup dela era recusado. Ela não entra no baralho até ganhar uma
  categoria pela Biblioteca, como já era.
- **`hiddenIds` perde na carga os ids de cartas que já não existem.** O `reservedIds` de
  `mergeCustomCards` fica: uma carta apagada na visita atual ainda deixa o id lá.
- **Sem error boundary**, que era opcional na task: a causa conhecida acabou.

### Validação

Testes para carta sem `cats`, modo inválido e nível fora da faixa; e a partida de teste do
`npm run validar` traz a carta malformada, então o percurso inteiro no Chrome parte dela.

### Limitações

- A carta descartada some do salvo na gravação seguinte, sem aviso na tela.
- Se o JSON inteiro estiver ilegível, o jogo recomeça do padrão, como antes.

## [2026-12-29] Aviso 18+ na primeira visita

### Contexto

Decisão do dono de 27/09: o site continua público, com um aviso na entrada. Até aqui, quem
abria o link caía direto numa carta.

### Decisões

- **O aviso fica no lugar do jogo, não por cima dele** (`AgeGate`, escolhido em `App.tsx`):
  sem confirmação, `SpicyGame` nem monta e nenhuma carta chega ao DOM. Por isso não usa o
  `Modal`, que também fecha no Esc e no clique fora.
- **Sair mostra uma despedida na própria página**, com volta ao aviso. O navegador não deixa
  fechar uma aba que a pessoa abriu, e mandar para outro site contrariaria o "100% local".
- **Chave própria, `spicy-game-age-confirmed-v1`**, fora do estado da partida: não vai no
  export, e importar um arquivo não confirma por ninguém. `clearState` a apaga, então
  "Resetar tudo" volta ao aviso na hora.
- **É aviso, não controle de acesso**: o texto das cartas segue no bundle público.
- **Quem já jogava vê o aviso uma vez.**

### Em aberto

- `noindex` para o site sair dos buscadores é escolha de produto e não foi decidido nem feito.

### Validação

Três testes em `App.test.tsx`; no `npm run validar`, a primeira visita no desktop e no
celular, sair, voltar, confirmar, recarregar e resetar. A medição de acessibilidade passou a
medir o aviso, mas é local e não rodou sobre este build.

## [2026-12-29] Menu de entrada: `start_app.py`

### Contexto

O padrão Felixo (Guia Mínimo, item 11) pede um menu de entrada em todo programa com
usuário, e aqui só havia `npm ci` e `npm run dev` (AUDITORIA, P3).

### Decisões

- **Iniciar, Instalar, Build / Publicar, Status e Sair**, só chamando os scripts do
  `package.json`. Nenhuma ação roda `git commit` ou `git push`.
- **Sem "Configurar"**, que o guia lista: o projeto não tem `.env`, variável nem porta para
  ajustar. Se passar a ter, entra no menu.
- **Só `questionary`, instalado numa `.venv/` do projeto** na primeira vez. Não mexe no
  Python do sistema, e funciona onde ele recusa `pip install` (Debian, Homebrew).
- **O jogo para com Enter, não com Ctrl+C**: no Windows, o Ctrl+C num `npm.cmd` para na
  pergunta "Deseja finalizar o arquivo em lotes?". O menu encerra o npm e os filhos dele.
- **Versão errada de Node ou npm avisa e pergunta**, em vez de travar.

### Validação

`test_start_app.py`, no `Quality` em Linux e Windows, inclusive o encerramento dos filhos do
processo. No Windows, também o preparo da `.venv/`, a navegação pelas opções e iniciar e
parar com um npm de mentira.

### Limitações

- macOS não foi testado. É o mesmo caminho de código do Linux.
- O menu exige um terminal de verdade; fora dele, avisa e sai.
