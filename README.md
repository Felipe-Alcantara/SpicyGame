# Spicy Game 🔥

Jogo de cartas para casal — no estilo jogo de bebida — que roda inteiro no
navegador. Sem servidor, sem conta, sem anúncio e sem nada saindo do seu
aparelho.

## O que dá pra fazer

- **Quatro modos**: Eu Nunca, Quem é Mais Provável, Verdade e Desafio.
- **340 cartas** no baralho base, divididas em quatro níveis de intensidade
  (Fofo → Picante → Hot → Nuclear) e 15 categorias.
- **Filtros**: escolha até que nível quer ir e quais categorias entram na roda.
  Sexo, Kink, BDSM e Sexting são **limites**: desligado, sai toda carta com o
  assunto, mesmo que ela tenha outra categoria ligada. As outras categorias são
  **assuntos**: a carta entra se tiver pelo menos um ligado. Os filtros valem
  para a visita — ao abrir o jogo de novo, tudo volta ligado.
- **Baralho por modo**: cada modo tem o próprio baralho embaralhado e a carta
  não se repete até ele acabar — inclusive alternando Verdade e Desafio. Sair de
  um modo dá a carta da tela como vista; ao voltar, o baralho segue da próxima.
  Mudar filtros ou cartas não reembaralha: as já vistas ficam e as novas entram
  entre as que faltam. Carta vista que sai do filtro e volta continua vista, e
  "Embaralhar" não abre com a carta que estava na tela.
- **Aviso 18+**: na primeira visita, antes de qualquer carta. A confirmação fica
  salva no navegador, e "Resetar tudo" volta a pedi-la.
- **Palavra de segurança**: antes da primeira carta de BDSM ou Kink da partida, em
  qualquer modo, o jogo mostra a palavra ("vermelho", em `SAFEWORD` de
  `src/data/taxonomy.ts`) e só abre a carta depois do "Combinado". O aviso volta
  ao recarregar a página ou resetar a partida.
- **Placar de goles** por jogador.
- **Cartas suas**: criar, editar, excluir (com confirmação), duplicar as do
  baralho base e ocultar as que não têm a ver com vocês.
- **Exportar e importar** a partida completa em JSON versionado: jogadores, modo,
  nível, categorias, cartas próprias, cartas ocultas e placar. Dá para copiar ou
  baixar como arquivo e, ao importar, escolher entre substituir tudo e só somar
  as cartas próprias do arquivo.
- **Funciona no celular**: carta arrastável, painel de ajustes em gaveta e
  atalhos de teclado (`←` `→` e espaço) no computador.

Jogadores, modo, nível, cartas próprias, cartas ocultas e placar ficam salvos no
`localStorage` do próprio navegador. As categorias não: os limites valem só para
a visita. O baralho de cada modo também não: recarregar a página reembaralha. Se
algo salvo estiver malformado, o jogo descarta só aquele item ao abrir e mantém o
resto.

### Formato de exportação e importação

O arquivo atual usa `version: 1` e contém todos os campos configuráveis da
partida:

```json
{
  "version": 1,
  "players": ["Ela", "Ele"],
  "currentMode": "truth",
  "levelIndex": 1,
  "cats": {
    "cute": true,
    "funny": true,
    "spicy": true,
    "deep": true,
    "romantic": true,
    "relationship": true,
    "life": true,
    "confession": true,
    "drink": true,
    "twitter": true,
    "roleplay": true,
    "esex": true,
    "kink": true,
    "bdsm": true,
    "sexual": true
  },
  "customCards": [],
  "hiddenIds": [],
  "scores": {}
}
```

O baralho e o cursor não são exportados: eles são derivados novamente a partir
dos filtros e das cartas ao importar. O importador valida o documento inteiro
antes de alterar a partida, normaliza espaços e duplicatas e rejeita JSON,
versões, jogadores, filtros, cartas ou placares incompatíveis. IDs repetidos de
cartas próprias são rejeitados para evitar duas cartas com a mesma identidade.

Exportações antigas sem `version` continuam aceitas quando contêm os quatro
campos originais (`players`, `customCards`, `hiddenIds` e `scores`). Como esses
arquivos não conhecem modo, nível ou categorias, os filtros atuais são mantidos.

#### Copiar, baixar e importar

**Copiar** e **Baixar** entregam o mesmo JSON; o arquivo se chama
`spicy-game-AAAA-MM-DD.json`, com a data local. Se o navegador negar a cópia,
um campo só de leitura mostra o texto, já selecionado. **Importar** aceita o
JSON colado ou o arquivo escolhido e tem dois caminhos:

- **Substituir tudo** troca jogadores, placar, nível, filtros, cartas ocultas e
  cartas próprias pelo que está no arquivo. Não dá para desfazer: **Baixar o que
  tenho hoje**, no mesmo modal, guarda a partida atual antes.
- **Só somar cartas** acrescenta as cartas próprias do arquivo e não mexe em mais
  nada — é o caminho para receber o baralho de outra pessoa. Carta que o baralho
  já tem (mesmo modo e mesmo texto, sem contar caixa e espaços) é ignorada, e um
  id que já está em uso ganha um id novo. O arquivo é sempre a partida completa:
  os nomes e o placar de quem envia não entram no seu jogo, mas dá para lê-los
  abrindo o arquivo.

O formato `version: 1` não mudou com isso.

## Como rodar

Requisito: Node.js 24.x (LTS) e npm 11.x. As versões suportadas estão
declaradas em `package.json`.

Forma mais simples, para quem tem Python 3.8 ou mais novo, é o menu:

```bash
python start_app.py      # no Linux e no macOS, pode ser python3
```

Nele você escolhe **Iniciar**, **Instalar**, **Build / Publicar** ou **Status**. Na
primeira vez ele baixa o que precisa para se desenhar numa pasta `.venv/` do projeto. O
menu nunca faz commit nem push: publicar continua sendo decisão de quem roda.

Sem o menu:

```bash
npm ci           # instala exatamente o lockfile
npm run dev     # sobe em http://localhost:5173/
```

Outros comandos:

```bash
npm run build      # verifica os tipos e gera o build em docs/
npm run lint       # checa regras mínimas de JavaScript/TypeScript
npm run preview    # serve o build local
npm run typecheck  # só a checagem de tipos
npm test           # suíte completa de testes (vitest)
python -m unittest # testes do menu (start_app.py)
npm run mutacao    # quebra 23 regras de propósito e confere que a suíte acusa (~30 s)
npm run acessibilidade  # mede alvos de toque e contraste do build (precisa do Chrome e de npm run build)
npm run validar    # percorre exportar, importar e excluir num Chrome (precisa do Chrome e de npm run build)
```

### Fim de linha

O repositório usa LF também no Windows (`.gitattributes`), porque CRLF quebra os
testes de `scripts/` e o build de `docs/`. Um clone do Windows anterior a essa
regra continua com CRLF nos arquivos já baixados: clone de novo.

### Teste de mutação

`npm test` verde só diz que os testes passam, não que eles protegem alguma
coisa. `npm run mutacao` quebra uma regra crítica por vez (nível, filtro,
limites, baralho por modo, persistência, placar, curingas, baralho base…), roda a suíte inteira e exige que
algum teste falhe; mutação que passa em tudo é regra sem proteção. Ele restaura
o arquivo depois de cada rodada e termina com erro se alguma sobreviver. A lista
fica em `scripts/mutacoes.mjs`, com um trecho de uma linha por regra: se o código
mudar e o trecho sumir, o `npm test` acusa (`scripts/mutacoes.test.mjs`) e a
mutação precisa ser atualizada.

O workflow `Mutation` roda a mesma medição toda segunda-feira no GitHub e pode ser
disparado à mão na aba Actions. Ele fica fora do `Quality`: sobrevivente deixa o
workflow vermelho, mas não trava push nem PR.

### Medição de acessibilidade

`npm run acessibilidade` abre o build (`docs/`) num Chrome headless, no celular
(390×844, `pointer: coarse`) e no desktop (1280×900), e mede o tamanho de cada
alvo de toque e o contraste de cada texto — no aviso 18+, na tela inicial, no
modal do Segredo e na gaveta de Ajustes. Termina com erro se algum alvo ficar abaixo de
24 px (WCAG 2.5.8, AA) ou algum texto abaixo do AA (4,5:1; 3:1 se grande);
`--detalhes` lista cada alvo abaixo de 44 px e cada texto reprovado, `--json`
devolve tudo. Rode `npm run build` antes. `CHROME_PATH` aponta para outro
Chrome/Chromium/Edge.

A medição de contraste é uma aproximação, boa para achar os piores casos e não
para certificar: usa as cores de fundo dos ancestrais (gradiente: pior caso
entre as paradas) e não considera desfoque nem sombras. Os limites estão no
topo de `scripts/acessibilidade.mjs`.

### Validação de fluxos no navegador

`npm run validar` abre o build (`docs/`) num Chrome headless e percorre, com cliques
por coordenada, o que a suíte não vê: o aviso 18+ da primeira visita, excluir com
confirmação, baixar, copiar com a permissão negada, importar (inválido, arquivo
escolhido, somar e substituir), o modal de importar em 360×560 e 740×360 e o reset. A partida de teste traz uma carta malformada,
para provar que o jogo abre mesmo assim. Também mede as linhas da Biblioteca, no celular
e no desktop, e os alvos de 44 px da gaveta. Termina com erro na primeira falha,
inclusive se o Chrome não estiver instalado. `-- --capturas <pasta>` salva imagens das
telas; sem a flag, nada é gravado. `CHROME_PATH` funciona como na medição de
acessibilidade.

O `Quality` roda esse percurso a cada push e PR, em Linux e Windows, e guarda as
imagens por 7 dias na página da execução.

### Publicar

O GitHub Pages deste repositório serve a pasta `docs/` da branch `main`. Ou
seja: `npm run build` já escreve no lugar certo — basta commitar `docs/` e dar
push que o site atualiza.

Mudou algo em `src/`? Rode o build e commite `docs/` junto. O workflow
`Quality` refaz o build e falha se `docs/` não bater com ele — sem isso, uma
correção pode ficar fora do ar enquanto o deploy continua verde.

## Estrutura

```
src/
  data/taxonomy.ts     modos, níveis, categorias e seus rótulos
  data/cards/          um arquivo de baralho por modo (+ testes)
  lib/                 utilitários puros (sorteio, curingas, storage)
  hooks/               useGameSession (todo o estado da partida), useTimer
  components/ui/       Button, Card, ChipToggle, Field, Badge, Modal, Toast
  components/game/     tela do jogo, carta, abas e painéis
  components/layout/   cabeçalho e fundo animado
```

A regra: toda a lógica de partida mora em `hooks/useGameSession.ts`. Componente
nenhum mexe em `localStorage` nem embaralha carta por conta própria.

## Escrevendo cartas

Cada carta é um objeto em `src/data/cards/<modo>.ts`:

```ts
{ id: "d42", mode: "dare", text: "Beije {p} onde você mais tem vontade.",
  level: "spicy", cats: ["spicy", "romantic"] }
```

- `{p}` e `{p2}` viram nomes de jogadores sorteados — e nunca a mesma pessoa,
  quando há gente suficiente na mesa.
- `id` precisa ser único no baralho inteiro; o teste reclama se repetir.
- `level` e `cats` só aceitam valores declarados em `data/taxonomy.ts`.

Depois de mexer no baralho, rode `npm test`.

### Revisando cartas em lote

Para corrigir várias cartas de uma vez sem perder o porquê de cada troca,
escreva um arquivo de revisão em `scripts/revisoes/` — cada item traz `id`,
`motivo` e ao menos uma mudança: texto (`de` e `para`), nível
(`"nivel": { "de": "spicy", "para": "hot" }`) ou categorias
(`"cats": { "de": [...], "para": [...] }`) — e rode:

```bash
node scripts/aplicar-revisao-cartas.mjs scripts/revisoes/<arquivo>.json            # simula
node scripts/aplicar-revisao-cartas.mjs scripts/revisoes/<arquivo>.json --aplicar  # grava
```

O script só grava quando todas as revisões batem com o baralho atual, e rodar
de novo não muda nada. Carta que muda de nível vai para o fim da seção do novo
nível, para o arquivo continuar agrupado.

## Aviso

Conteúdo adulto, para maiores de 18 anos, escrito para duas pessoas que já se
conhecem e estão de acordo. O jogo diz isso na primeira visita, antes de qualquer
carta. É um aviso, não uma proteção: o site é público e o texto das cartas pode ser
lido no código da página sem confirmar nada.

Regra da casa: qualquer um pode passar a vez a qualquer momento — vira o copo e
segue o jogo.

---

Projeto pessoal, mantido no padrão do
[Felixo System Design](https://github.com/Felipe-Alcantara/Felixo-System-Design).
O contexto técnico completo está no [`IA.md`](IA.md).
