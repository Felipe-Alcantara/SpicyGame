import { createElement } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CATEGORIES, LEVELS, MODES, levelRank, type CardItem, type Category } from "../data/taxonomy";
import { STORAGE_KEY } from "../lib/storage";
import { EXPORT_FORMAT_VERSION } from "../lib/stateTransfer";
import { MemoryStorage } from "../test-utils";
import { useGameSession, type GameSession } from "./useGameSession";

const LEGACY_STORAGE_KEY = "couple-night-state-v1";

function makeCard(overrides: Partial<CardItem> = {}): CardItem {
  return {
    id: "custom-test-card",
    mode: "never",
    text: "Carta customizada de teste",
    level: "cute",
    cats: ["cute"],
    ...overrides,
  };
}

function readJson<T>(storage: Storage, key: string): T {
  const raw = storage.getItem(key);
  if (!raw) throw new Error(`Nenhum valor salvo em ${key}`);
  return JSON.parse(raw) as T;
}

type HookProbeProps = {
  onRender: (session: GameSession) => void;
};

function HookProbe({ onRender }: HookProbeProps) {
  onRender(useGameSession());
  return null;
}

type MountedSession = {
  get: () => GameSession;
  update: (callback: () => void) => void;
  unmount: () => void;
};

function mountSession(): MountedSession {
  let latest: GameSession | undefined;
  let renderer: ReactTestRenderer | undefined;

  act(() => {
    renderer = create(
      createElement(HookProbe, {
        onRender: (session) => {
          latest = session;
        },
      }),
    );
  });

  return {
    get: () => {
      if (!latest) throw new Error("O hook ainda não renderizou");
      return latest;
    },
    update: (callback) => {
      act(callback);
    },
    unmount: () => {
      if (!renderer) return;
      act(() => renderer?.unmount());
    },
  };
}

let storage: MemoryStorage;
let mounted: MountedSession | undefined;

beforeEach(() => {
  storage = new MemoryStorage();
  vi.stubGlobal("localStorage", storage);
});

afterEach(() => {
  mounted?.unmount();
  mounted = undefined;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function startSession(): MountedSession {
  const session = mountSession();
  mounted = session;
  return session;
}

describe("useGameSession — hidratação e persistência", () => {
  it("hidrata o estado salvo e monta o baralho, mas toda visita começa com as categorias ligadas", () => {
    const hiddenCustomCard = makeCard({
      id: "custom-card-hidden",
      mode: "truth",
      level: "hot",
      cats: ["spicy"],
    });
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        players: ["Ana", "Bia"],
        currentMode: "truth",
        levelIndex: 2,
        cats: { cute: false },
        customCards: [hiddenCustomCard],
        hiddenIds: [hiddenCustomCard.id],
        scores: { Ana: 3 },
      }),
    );

    const session = startSession().get();

    expect(session.players).toEqual(["Ana", "Bia"]);
    expect(session.currentMode).toBe("truth");
    expect(session.levelIndex).toBe(2);
    expect(session.level).toBe("hot");
    // decisão de 08/10/2026: limites valem só para a visita; nada de filtro salvo
    expect(Object.values(session.cats).every((value) => value)).toBe(true);
    expect(session.customCards).toEqual([hiddenCustomCard]);
    expect(session.hiddenIds).toEqual([hiddenCustomCard.id]);
    expect(session.scores).toEqual({ Ana: 3 });
    expect(session.deck.some((card) => card.id === hiddenCustomCard.id)).toBe(false);
    expect(new Set(session.deck.map((card) => card.id)).size).toBe(session.deck.length);
    expect(session.deck.every((card) => card.mode === "truth")).toBe(true);
    expect(session.deck.every((card) => levelRank(card.level) <= 2)).toBe(true);
  });

  it("nunca grava o estado padrão por cima do salvo antes de terminar de ler", () => {
    // O app roda em StrictMode, que monta os efeitos duas vezes: sem a trava `hydrated`,
    // o primeiro salvar devolve o padrão antes da segunda leitura e a visita recomeça do zero.
    // O react-test-renderer não monta efeitos em dobro (medido: 1 em 5 configurações),
    // então o teste confere a causa: nenhuma gravação pode ser do estado padrão.
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        players: ["Ana", "Bia"],
        currentMode: "truth",
        levelIndex: 2,
        customCards: [],
        hiddenIds: [],
        scores: { Ana: 3 },
      }),
    );
    const gravacoes = vi.spyOn(storage, "setItem");

    startSession();

    const jogadoresGravados = gravacoes.mock.calls
      .filter(([chave]) => chave === STORAGE_KEY)
      .map(([, valor]) => (JSON.parse(valor) as { players: string[] }).players);
    expect(jogadoresGravados.length).toBeGreaterThan(0);
    expect(jogadoresGravados.filter((jogadores) => jogadores.join() !== "Ana,Bia")).toEqual([]);
  });

  it("salva alterações somente depois da hidratação", () => {
    const session = startSession();

    session.update(() => {
      const current = session.get();
      current.addPlayer("  Lia ");
      current.addPlayer("Lia");
      current.addPlayer("   ");
      current.addPoint("Lia", 3);
      current.toggleCategory("cute", false);
    });

    const saved = readJson<{
      players: string[];
      cats: Record<Category, boolean>;
      scores: Record<string, number>;
    }>(storage, STORAGE_KEY);
    expect(saved.players).toEqual(["Ela", "Ele", "Lia"]);
    expect(saved).not.toHaveProperty("cats");
    expect(saved.scores).toEqual({ Lia: 3 });
  });

  it("migra a leitura da chave legada para a nova chave ao salvar", () => {
    storage.setItem(
      LEGACY_STORAGE_KEY,
      JSON.stringify({
        players: ["Jo"],
        currentMode: "dare",
        levelIndex: 3,
        cats: { romantic: false },
        customCards: [],
        hiddenIds: [],
        scores: { Jo: 4 },
      }),
    );

    const session = startSession().get();

    expect(session.players).toEqual(["Jo"]);
    expect(session.currentMode).toBe("dare");
    expect(session.levelIndex).toBe(3);
    expect(session.cats.romantic).toBe(true);
    expect(session.scores).toEqual({ Jo: 4 });
    expect(storage.getItem(STORAGE_KEY)).not.toBeNull();
    expect(readJson<{ currentMode: string }>(storage, STORAGE_KEY).currentMode).toBe("dare");
  });

  it("ignora persistência inválida e regrava um estado padrão utilizável", () => {
    storage.setItem(STORAGE_KEY, "{ estado quebrado");

    const session = startSession().get();

    expect(session.players).toEqual(["Ela", "Ele"]);
    expect(session.currentMode).toBe("never");
    expect(session.levelIndex).toBe(1);
    expect(readJson<{ players: string[] }>(storage, STORAGE_KEY).players).toEqual([
      "Ela",
      "Ele",
    ]);
  });

  it("abre com o estado salvo malformado: descarta só o que é inválido e mantém o resto", () => {
    const valid = makeCard({ id: "custom-valida", mode: "truth" });
    const { cats: _cats, ...withoutCats } = makeCard({ id: "custom-sem-cats" });
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        players: ["Ana", 7, "Bia"],
        currentMode: "inexistente",
        levelIndex: LEVELS.length,
        customCards: [withoutCats, valid],
        hiddenIds: ["custom-apagada", null, "n1"],
        scores: { Ana: 3, Bia: "muitos" },
      }),
    );

    const session = startSession().get();

    expect(session.currentCard).toBeDefined();
    expect(session.players).toEqual(["Ana", "Bia"]);
    expect(session.currentMode).toBe("never");
    expect(session.levelIndex).toBe(1);
    expect(session.customCards).toEqual([valid]);
    expect(session.hiddenIds).toEqual(["n1"]);
    expect(session.scores).toEqual({ Ana: 3 });
    expect(readJson<{ customCards: CardItem[] }>(storage, STORAGE_KEY).customCards).toEqual([valid]);
  });
});

describe("useGameSession — baralho e filtros", () => {
  it("percorre cada carta uma vez antes de reembaralhar", () => {
    const session = startSession();
    const initialDeck = session.get().deck.map((card) => card.id);

    expect(initialDeck.length).toBeGreaterThan(1);
    expect(new Set(initialDeck).size).toBe(initialDeck.length);

    const visited = [session.get().currentCard?.id];
    for (let index = 1; index < initialDeck.length; index += 1) {
      session.update(() => session.get().nextCard());
      visited.push(session.get().currentCard?.id);
    }

    expect(visited).toEqual(initialDeck);
    expect(session.get().cursor).toBe(initialDeck.length - 1);

    session.update(() => session.get().nextCard());
    expect(session.get().cursor).toBe(0);
    expect(new Set(session.get().deck.map((card) => card.id))).toEqual(new Set(initialDeck));
  });

  it("reinicia o cursor ao reembaralhar e não recua abaixo da primeira carta", () => {
    const session = startSession();
    const poolIds = new Set(session.get().deck.map((card) => card.id));

    session.update(() => session.get().nextCard());
    expect(session.get().cursor).toBe(1);

    session.update(() => session.get().reshuffle());
    expect(session.get().cursor).toBe(0);
    expect(new Set(session.get().deck.map((card) => card.id))).toEqual(poolIds);

    session.update(() => session.get().previousCard());
    expect(session.get().cursor).toBe(0);
  });

  it("aplica modo, nível, categoria e cartas ocultas sem depender da ordem sorteada", () => {
    const session = startSession();

    session.update(() => {
      const current = session.get();
      current.setCurrentMode("truth");
      current.setLevelIndex(2);
    });

    let current = session.get();
    expect(current.deck.every((card) => card.mode === "truth")).toBe(true);
    expect(current.deck.every((card) => levelRank(card.level) <= 2)).toBe(true);

    const categorySource = current.allCards.find(
      (card) => card.mode === current.currentMode && levelRank(card.level) <= current.levelIndex,
    );
    if (!categorySource) throw new Error("O baralho de teste não tem carta para selecionar categoria");
    const category = categorySource.cats[0];

    session.update(() => session.get().setAllCategories(false));
    expect(Object.values(session.get().cats).every((value) => value === false)).toBe(true);
    expect(session.get().poolSize).toBe(0);
    expect(session.get().deck).toEqual([]);
    expect(session.get().currentCard).toBeUndefined();

    session.update(() => session.get().toggleCategory(category, true));
    current = session.get();
    expect(current.deck.length).toBeGreaterThan(0);
    expect(current.deck.every((card) => card.cats.includes(category))).toBe(true);

    const hiddenId = current.deck[0]?.id;
    if (!hiddenId) throw new Error("O baralho filtrado deveria ter uma carta");
    session.update(() => session.get().toggleHidden(hiddenId));
    current = session.get();
    expect(current.hiddenIds).toContain(hiddenId);
    expect(current.deck.some((card) => card.id === hiddenId)).toBe(false);

    session.update(() => session.get().toggleHidden(hiddenId));
    expect(session.get().hiddenIds).not.toContain(hiddenId);
  });

  it("tira do baralho toda carta de um limite desligado, em todo modo e nível", () => {
    const limites: Category[] = ["sexual", "kink", "bdsm", "esex"];
    const session = startSession();
    for (const limite of limites) {
      session.update(() => {
        session.get().setAllCategories(true);
        session.get().toggleCategory(limite, false);
      });
      for (const mode of MODES) {
        for (const [levelIndex] of LEVELS.entries()) {
          session.update(() => {
            session.get().setCurrentMode(mode);
            session.get().setLevelIndex(levelIndex);
          });
          const { deck, poolSize } = session.get();
          const vazadas = deck.filter((card) => card.cats.includes(limite)).map((card) => card.id);
          expect(vazadas, `${limite} desligado em ${mode}/${LEVELS[levelIndex]}`).toEqual([]);
          expect(poolSize).toBe(deck.length);
        }
      }
    }
  });

  it("inclui no baralho as cartas do nível escolhido, em todo modo e nível", () => {
    const session = startSession();
    for (const mode of MODES) {
      for (const [levelIndex, level] of LEVELS.entries()) {
        session.update(() => {
          session.get().setCurrentMode(mode);
          session.get().setLevelIndex(levelIndex);
        });
        const { deck } = session.get();
        // o limite é inclusivo: "até Hot" traz Hot. Só a trava de cima não pega o `<` no lugar do `<=`
        expect(
          deck.some((card) => card.level === level),
          `${mode} até ${level}`,
        ).toBe(true);
        expect(deck.every((card) => levelRank(card.level) <= levelIndex)).toBe(true);
      }
    }
  });

  it("mantém a carta de um assunto desligado quando ela tem outro assunto ligado", () => {
    const session = startSession();
    session.update(() => {
      session.get().setCurrentMode("never");
      session.get().setLevelIndex(LEVELS.length - 1);
      session.get().toggleCategory("funny", false);
    });
    const { deck } = session.get();
    // "Zoeira" é assunto, não limite: sai só a carta que não tem outro assunto ligado
    expect(deck.some((card) => card.cats.includes("funny"))).toBe(true);
    expect(deck.every((card) => card.cats.some((cat) => cat !== "funny"))).toBe(true);
  });

  it("mantém as operações seguras quando todos os cards do modo estão ocultos", () => {
    const session = startSession();
    const idsToHide = session
      .get()
      .allCards.filter((card) => card.mode === session.get().currentMode)
      .map((card) => card.id);

    session.update(() => {
      for (const id of idsToHide) session.get().toggleHidden(id);
    });

    expect(session.get().poolSize).toBe(0);
    expect(session.get().deck).toEqual([]);
    expect(session.get().currentCard).toBeUndefined();
    expect(() => {
      session.update(() => {
        session.get().nextCard();
        session.get().previousCard();
        session.get().reshuffle();
      });
    }).not.toThrow();
  });
});

describe("useGameSession — baralho por modo", () => {
  const idsDoBaralho = (session: MountedSession) => session.get().deck.map((card) => card.id);
  const irParaModo = (session: MountedSession, mode: "truth" | "dare" | "never") =>
    session.update(() => session.get().setCurrentMode(mode));
  const proxima = (session: MountedSession) => session.update(() => session.get().nextCard());

  it("alternar Verdade e Desafio não repete carta em 10 rodadas", () => {
    // random fixo: hoje cada troca de modo reembaralha igual e devolve sempre a mesma carta
    vi.spyOn(Math, "random").mockReturnValue(0);
    const session = startSession();
    const verdade: (string | undefined)[] = [];
    const desafio: (string | undefined)[] = [];

    for (let rodada = 0; rodada < 10; rodada += 1) {
      irParaModo(session, "truth");
      verdade.push(session.get().currentCard?.id);
      irParaModo(session, "dare");
      desafio.push(session.get().currentCard?.id);
    }

    irParaModo(session, "truth");
    expect(session.get().poolSize).toBeGreaterThanOrEqual(10);
    expect(new Set(verdade).size).toBe(10);
    expect(new Set(desafio).size).toBe(10);
  });

  it("voltar a um modo segue o baralho dele, já na carta seguinte à que foi vista", () => {
    const session = startSession();
    irParaModo(session, "truth");
    const antes = idsDoBaralho(session);

    irParaModo(session, "dare");
    irParaModo(session, "truth");

    expect(idsDoBaralho(session)).toEqual(antes);
    expect(session.get().cursor).toBe(1);
  });

  it("clicar no modo que já está aberto não gasta carta", () => {
    const session = startSession();
    irParaModo(session, "truth");

    irParaModo(session, "truth");

    expect(session.get().cursor).toBe(0);
  });

  it("na virada do baralho nunca abre com a carta que acabou de sair", () => {
    const session = startSession();
    const [, , ...demais] = session.get().deck;
    session.update(() => {
      for (const card of demais) session.get().toggleHidden(card.id);
    });
    expect(session.get().deck).toHaveLength(2);

    for (let passo = 0; passo < 100; passo += 1) {
      const anterior = session.get().currentCard?.id;
      proxima(session);
      expect(session.get().currentCard?.id).not.toBe(anterior);
    }
  });

  it("a virada embaralha de novo em vez de repetir a ordem do ciclo anterior", () => {
    // random fixo: cada embaralhamento vira uma rotação, então dois seguidos não devolvem a ordem original
    vi.spyOn(Math, "random").mockReturnValue(0);
    const session = startSession();
    const primeiro = idsDoBaralho(session);
    for (let passo = 0; passo < primeiro.length; passo += 1) proxima(session);

    expect(session.get().cursor).toBe(0);
    expect([...idsDoBaralho(session)].sort()).toEqual([...primeiro].sort());
    expect(idsDoBaralho(session)).not.toEqual(primeiro);
  });

  it("mudar o pool mantém as cartas vistas e a ordem das não vistas", () => {
    const session = startSession();
    for (let passo = 0; passo < 3; passo += 1) proxima(session);
    const antes = idsDoBaralho(session);
    const ocultaId = antes[10];
    if (!ocultaId) throw new Error("O baralho de teste deveria ter mais de 10 cartas");

    session.update(() => session.get().toggleHidden(ocultaId));
    expect(session.get().cursor).toBe(3);
    expect(idsDoBaralho(session)).toEqual(antes.filter((id) => id !== ocultaId));

    session.update(() =>
      session.get().addCustomCard({ mode: "never", text: "Nova", level: "cute", cats: ["cute"] }),
    );
    const depois = idsDoBaralho(session);
    const semAOcultada = antes.filter((id) => id !== ocultaId);
    expect(session.get().cursor).toBe(3);
    expect(depois.slice(0, 4)).toEqual(semAOcultada.slice(0, 4));
    expect(depois.filter((id) => id.startsWith("custom-"))).toHaveLength(1);
    expect(depois.filter((id) => !id.startsWith("custom-"))).toEqual(semAOcultada);
  });

  it("a carta nova entra em posição sorteada entre as não vistas", () => {
    const session = startSession();
    const sorteio = vi.spyOn(Math, "random");
    const somarCarta = () =>
      session.update(() =>
        session.get().addCustomCard({ mode: "never", text: "Nova", level: "cute", cats: ["cute"] }),
      );

    sorteio.mockReturnValue(0.999);
    somarCarta();
    expect(idsDoBaralho(session).pop()).toMatch(/^custom-/);

    sorteio.mockReturnValue(0);
    somarCarta();
    expect(idsDoBaralho(session)[session.get().cursor + 1]).toMatch(/^custom-/);
  });

  it("carta vista que é ocultada e reativada não se repete no mesmo ciclo", () => {
    // random fixo: entrando como nova, a carta reativada seria justamente a próxima
    vi.spyOn(Math, "random").mockReturnValue(0);
    const session = startSession();
    const vistas = [session.get().currentCard?.id];
    const verProxima = () => {
      proxima(session);
      vistas.push(session.get().currentCard?.id);
    };
    for (let passo = 0; passo < 4; passo += 1) verProxima();
    const ocultada = vistas[2];
    if (!ocultada) throw new Error("O baralho de teste deveria ter mais de 5 cartas");

    session.update(() => session.get().toggleHidden(ocultada));
    session.update(() => session.get().toggleHidden(ocultada));
    while (session.get().cursor < session.get().deck.length - 1) verProxima();

    expect(new Set(vistas).size).toBe(vistas.length);
    expect(vistas).toHaveLength(session.get().poolSize);

    // a virada recompõe o ciclo com o pool inteiro, inclusive a carta que saiu e voltou
    proxima(session);
    expect(session.get().cursor).toBe(0);
    expect(idsDoBaralho(session).sort()).toEqual([...vistas].sort());
  });

  it("desligar e religar todos os assuntos segue nas cartas não vistas", () => {
    const session = startSession();
    for (let passo = 0; passo < 4; passo += 1) proxima(session);
    const vistas = idsDoBaralho(session).slice(0, 5);

    session.update(() => session.get().setAllCategories(false));
    expect(session.get().deck).toEqual([]);
    session.update(() => session.get().setAllCategories(true));

    expect(idsDoBaralho(session).slice(0, 5)).toEqual(vistas);
    expect(session.get().cursor).toBe(5);
    expect(session.get().deck).toHaveLength(session.get().poolSize);
  });

  it("embaralhar não devolve a carta que estava na tela", () => {
    // random fixo: o embaralhamento repete a ordem e abriria com a mesma carta
    vi.spyOn(Math, "random").mockReturnValue(0);
    const session = startSession();
    const naTela = session.get().currentCard?.id;

    session.update(() => session.get().reshuffle());

    expect(session.get().cursor).toBe(0);
    expect(session.get().currentCard?.id).not.toBe(naTela);
  });

  it("ocultar a carta da tela passa para a próxima não vista", () => {
    const session = startSession();
    proxima(session);
    proxima(session);
    const antes = idsDoBaralho(session);
    const naTela = session.get().currentCard?.id;
    if (!naTela) throw new Error("O baralho deveria ter carta na tela");

    session.update(() => session.get().toggleHidden(naTela));

    expect(session.get().cursor).toBe(2);
    expect(session.get().currentCard?.id).toBe(antes[3]);
  });

  it("ocultar a última carta do baralho abre um ciclo novo em vez de ficar sem carta", () => {
    const session = startSession();
    const [, , ...demais] = session.get().deck;
    session.update(() => {
      for (const card of demais) session.get().toggleHidden(card.id);
    });
    proxima(session);
    const ultima = session.get().currentCard?.id;
    if (!ultima) throw new Error("O baralho de duas cartas deveria ter carta na tela");

    session.update(() => session.get().toggleHidden(ultima));

    expect(session.get().deck).toHaveLength(1);
    expect(session.get().currentCard).toBeDefined();
    expect(session.get().currentCard?.id).not.toBe(ultima);
  });

  it("mostra a palavra de segurança antes da primeira carta de BDSM ou Kink, uma vez por partida e sem pular carta", () => {
    const session = startSession();
    const soKinkEBdsm = () =>
      session.update(() => {
        const current = session.get();
        current.setCurrentMode("dare");
        current.setLevelIndex(LEVELS.length - 1);
        current.setAllCategories(false);
        current.toggleCategory("kink", true);
        current.toggleCategory("bdsm", true);
      });
    expect(session.get().safewordPending).toBe(false);

    soKinkEBdsm();
    const primeira = session.get().currentCard?.id;
    expect(primeira).toBeDefined();
    expect(session.get().safewordPending).toBe(true);

    // sair do modo com o aviso na tela não gasta a carta que ninguém viu
    irParaModo(session, "never");
    irParaModo(session, "dare");
    expect(session.get().currentCard?.id).toBe(primeira);
    expect(session.get().safewordPending).toBe(true);

    proxima(session);
    expect(session.get().currentCard?.id).toBe(primeira);
    expect(session.get().safewordPending).toBe(false);

    proxima(session);
    expect(session.get().cursor).toBe(1);
    expect(session.get().safewordPending).toBe(false);

    session.update(() => session.get().resetAll());
    soKinkEBdsm();
    expect(session.get().safewordPending).toBe(true);
  });

  it("editar o texto de uma carta própria atualiza a carta que já está no baralho", () => {
    const session = startSession();
    session.update(() =>
      session.get().addCustomCard({ mode: "never", text: "Texto antigo", level: "cute", cats: ["cute"] }),
    );
    const id = session.get().customCards[0]?.id;
    if (!id) throw new Error("A carta customizada não foi criada");

    session.update(() => session.get().updateCustomCard(id, { text: "Texto novo" }));

    expect(session.get().deck.find((card) => card.id === id)?.text).toBe("Texto novo");
  });
});

describe("useGameSession — jogadores, cartas e exportação", () => {
  it("normaliza jogadores, pontua sem permitir placar negativo e remove o score junto", () => {
    const session = startSession();

    session.update(() => {
      const current = session.get();
      current.addPlayer("  Ana ");
      current.addPlayer("Ana");
      current.addPlayer("   ");
    });
    expect(session.get().players).toEqual(["Ela", "Ele", "Ana"]);

    session.update(() => {
      const current = session.get();
      current.addPoint("Ana");
      current.addPoint("Ana", 2);
      current.addPoint("Ana", -10);
      current.addPoint("Bia", -1);
    });
    expect(session.get().scores).toEqual({ Ana: 0, Bia: 0 });

    session.update(() => session.get().removePlayer("Ana"));
    expect(session.get().players).toEqual(["Ela", "Ele"]);
    expect(session.get().scores).toEqual({ Bia: 0 });

    session.update(() => {
      const current = session.get();
      current.addPoint("Ele", 2);
      current.resetScores();
    });
    expect(session.get().scores).toEqual({});
  });

  it("cria, atualiza, duplica e apaga cartas customizadas com ids distintos", () => {
    const session = startSession();
    const input: Omit<CardItem, "id"> = {
      mode: "never",
      text: "Pergunta criada no teste",
      level: "cute",
      cats: ["cute"],
    };

    session.update(() => session.get().addCustomCard(input));
    let current = session.get();
    expect(current.customCards).toHaveLength(1);
    const original = current.customCards[0];
    if (!original) throw new Error("A carta customizada não foi criada");
    expect(original.id).toMatch(/^custom-/);
    expect(current.allCards).toContainEqual(original);

    session.update(() => session.get().updateCustomCard(original.id, { text: "Texto atualizado" }));
    current = session.get();
    expect(current.customCards[0]?.text).toBe("Texto atualizado");

    session.update(() => session.get().duplicateCard(current.customCards[0]!));
    current = session.get();
    expect(current.customCards).toHaveLength(2);
    expect(new Set(current.customCards.map((card) => card.id)).size).toBe(2);

    session.update(() => session.get().deleteCustomCard(original.id));
    expect(session.get().customCards).toHaveLength(1);
    expect(session.get().customCards[0]?.id).not.toBe(original.id);
  });

  it("exporta os dados editáveis e importa estado válido ou rejeita JSON inválido", () => {
    const session = startSession();
    const hiddenId = session.get().allCards.find((card) => card.mode === "never")?.id;
    if (!hiddenId) throw new Error("O baralho não tem carta para exportar como oculta");

    session.update(() => {
      const current = session.get();
      current.setCurrentMode("truth");
      current.setLevelIndex(2);
      current.toggleCategory("cute", false);
      current.addPlayer("Carol");
      current.addPoint("Carol", 2);
      current.addCustomCard({
        mode: "truth",
        text: "Exportada",
        level: "spicy",
        cats: ["romantic"],
      });
      current.toggleHidden(hiddenId);
    });

    const exported = JSON.parse(session.get().exportState()) as {
      version: number;
      players: string[];
      currentMode: string;
      levelIndex: number;
      cats: Record<Category, boolean>;
      customCards: CardItem[];
      hiddenIds: string[];
      scores: Record<string, number>;
    };
    expect(exported.version).toBe(EXPORT_FORMAT_VERSION);
    expect(exported.players).toContain("Carol");
    expect(exported.currentMode).toBe("truth");
    expect(exported.levelIndex).toBe(2);
    expect(Object.keys(exported.cats)).toEqual(CATEGORIES);
    expect(exported.cats.cute).toBe(false);
    expect(exported.customCards.map((card) => card.text)).toContain("Exportada");
    expect(exported.hiddenIds).toContain(hiddenId);
    expect(exported.scores).toEqual({ Carol: 2 });

    let importResult: string | null = "não executado";
    const importedCard = makeCard({ id: "custom-imported", text: "Importada" });
    const importedCats = { ...session.get().cats, romantic: false };
    session.update(() => {
      importResult = session.get().importState(
        JSON.stringify({
          version: EXPORT_FORMAT_VERSION,
          players: ["Dani"],
          currentMode: "dare",
          levelIndex: 3,
          cats: importedCats,
          customCards: [importedCard],
          hiddenIds: ["custom-imported"],
          scores: { Dani: 5 },
        }),
      );
    });
    expect(importResult).toBeNull();
    expect(session.get().players).toEqual(["Dani"]);
    expect(session.get().currentMode).toBe("dare");
    expect(session.get().levelIndex).toBe(3);
    expect(session.get().cats).toEqual(importedCats);
    expect(session.get().customCards).toEqual([importedCard]);
    expect(session.get().hiddenIds).toEqual(["custom-imported"]);
    expect(session.get().scores).toEqual({ Dani: 5 });

    const beforeInvalidImport = session.get();
    importResult = null;
    session.update(() => {
      importResult = session.get().importState("{ JSON inválido");
    });
    expect(importResult).toContain("JSON inválido");
    expect(session.get().players).toEqual(beforeInvalidImport.players);
    expect(session.get().scores).toEqual(beforeInvalidImport.scores);
  });

  it("aceita o formato antigo sem versão e preserva filtros ausentes", () => {
    const session = startSession();
    session.update(() => {
      const current = session.get();
      current.setCurrentMode("dare");
      current.setLevelIndex(3);
      current.toggleCategory("cute", false);
    });

    const legacyCard = makeCard({ id: "custom-legacy", text: "Carta legada" });
    let importResult: string | null = "não executado";
    session.update(() => {
      importResult = session.get().importState(
        JSON.stringify({
          players: ["Legado"],
          customCards: [legacyCard],
          hiddenIds: ["n1"],
          scores: { Legado: 2 },
        }),
      );
    });

    expect(importResult).toBeNull();
    expect(session.get().players).toEqual(["Legado"]);
    expect(session.get().customCards).toEqual([legacyCard]);
    expect(session.get().hiddenIds).toEqual(["n1"]);
    expect(session.get().scores).toEqual({ Legado: 2 });
    expect(session.get().currentMode).toBe("dare");
    expect(session.get().levelIndex).toBe(3);
    expect(session.get().cats.cute).toBe(false);
  });

  it("soma as cartas próprias de um arquivo sem tocar em jogadores, placar, filtros nem nas cartas atuais", () => {
    const session = startSession();
    session.update(() => {
      const current = session.get();
      current.addPlayer("Carol");
      current.addPoint("Carol", 3);
      current.setLevelIndex(3);
      current.toggleCategory("cute", false);
      current.toggleHidden(current.allCards[0]!.id);
      current.addCustomCard({ mode: "truth", text: "Minha carta", level: "cute", cats: ["cute"] });
    });
    const before = session.get();
    const mine = before.customCards[0]!;

    let result: ReturnType<GameSession["importCards"]> | undefined;
    session.update(() => {
      result = session.get().importCards(
        JSON.stringify({
          version: EXPORT_FORMAT_VERSION,
          players: ["Outra pessoa"],
          currentMode: "dare",
          levelIndex: 0,
          cats: before.cats,
          customCards: [
            makeCard({ id: "custom-dela", mode: "never", text: "Carta dela" }),
            makeCard({ id: "custom-igual", mode: "truth", text: "  minha CARTA " }),
          ],
          hiddenIds: ["n1", "n2"],
          scores: { "Outra pessoa": 9 },
        }),
      );
    });

    expect(result).toEqual({ ok: true, added: 1, skipped: 1 });
    const after = session.get();
    expect(after.customCards).toEqual([mine, makeCard({ id: "custom-dela", mode: "never", text: "Carta dela" })]);
    expect(after.players).toEqual(before.players);
    expect(after.scores).toEqual(before.scores);
    expect(after.hiddenIds).toEqual(before.hiddenIds);
    expect(after.levelIndex).toBe(3);
    expect(after.currentMode).toBe(before.currentMode);
    expect(after.cats).toEqual(before.cats);
    expect(readJson<{ customCards: CardItem[] }>(storage, STORAGE_KEY).customCards).toHaveLength(2);
  });

  it("soma também as cartas de um arquivo no formato antigo e dá id novo ao id repetido", () => {
    const session = startSession();
    session.update(() => session.get().addCustomCard({ mode: "never", text: "Minha", level: "cute", cats: ["cute"] }));
    const mine = session.get().customCards[0]!;

    let result: ReturnType<GameSession["importCards"]> | undefined;
    session.update(() => {
      result = session.get().importCards(
        JSON.stringify({
          players: ["Legado"],
          customCards: [makeCard({ id: mine.id, mode: "dare", text: "Outra com o mesmo id" })],
          hiddenIds: [],
          scores: {},
        }),
      );
    });

    expect(result).toEqual({ ok: true, added: 1, skipped: 0 });
    const cards = session.get().customCards;
    expect(cards).toHaveLength(2);
    expect(cards[0]).toEqual(mine);
    expect(cards[1]?.text).toBe("Outra com o mesmo id");
    expect(cards[1]?.id).not.toBe(mine.id);
  });

  it("rejeita o arquivo inválido ao somar cartas sem alterar nada", () => {
    const session = startSession();
    session.update(() => session.get().addCustomCard({ mode: "never", text: "Minha", level: "cute", cats: ["cute"] }));
    const before = session.get().exportState();

    let result: ReturnType<GameSession["importCards"]> | undefined;
    session.update(() => {
      result = session.get().importCards("{ JSON inválido");
    });

    expect(result).toMatchObject({ ok: false, error: expect.stringContaining("JSON inválido") });
    session.update(() => {
      result = session.get().importCards(JSON.stringify({ version: EXPORT_FORMAT_VERSION + 1 }));
    });
    expect(result).toMatchObject({ ok: false, error: expect.stringContaining("Versão de estado não suportada") });
    expect(session.get().exportState()).toBe(before);
  });

  it("rejeita versão ou shape incompatível sem alterar o estado atual", () => {
    const session = startSession();
    session.update(() => {
      const current = session.get();
      current.setCurrentMode("truth");
      current.setLevelIndex(2);
      current.addPoint("Ela", 4);
    });
    const beforeInvalidImport = session.get().exportState();

    let importResult: string | null = "não executado";
    session.update(() => {
      importResult = session.get().importState(
        JSON.stringify({
          version: EXPORT_FORMAT_VERSION + 1,
          players: ["Incompatível"],
          currentMode: "truth",
          levelIndex: 2,
          cats: session.get().cats,
          customCards: [],
          hiddenIds: [],
          scores: {},
        }),
      );
    });
    expect(importResult).toContain("Versão de estado não suportada");
    expect(session.get().exportState()).toBe(beforeInvalidImport);

    session.update(() => {
      importResult = session.get().importState(
        JSON.stringify({
          version: EXPORT_FORMAT_VERSION,
          players: ["Incompatível"],
          currentMode: "truth",
          levelIndex: 2,
          cats: session.get().cats,
          customCards: [{ id: "bad", mode: "truth", text: "", level: "cute", cats: ["cute"] }],
          hiddenIds: [],
          scores: {},
        }),
      );
    });
    expect(importResult).toContain("Estado inválido");
    expect(session.get().exportState()).toBe(beforeInvalidImport);

    session.update(() => {
      importResult = session.get().importState("[]");
    });
    expect(importResult).toContain("Estado inválido");
    expect(session.get().exportState()).toBe(beforeInvalidImport);
  });

  it("restaura todos os defaults e limpa as chaves ao resetar", () => {
    storage.setItem(LEGACY_STORAGE_KEY, "estado legado");
    const session = startSession();

    session.update(() => {
      const current = session.get();
      current.setCurrentMode("dare");
      current.setLevelIndex(3);
      current.setAllCategories(false);
      current.addPlayer("Nina");
      current.addPoint("Nina", 2);
      current.addCustomCard({
        mode: "dare",
        text: "Temporária",
        level: "hot",
        cats: ["spicy"],
      });
      current.toggleHidden(current.allCards[0]!.id);
    });

    session.update(() => session.get().resetAll());
    const current = session.get();
    expect(current.players).toEqual(["Ela", "Ele"]);
    expect(current.currentMode).toBe("never");
    expect(current.levelIndex).toBe(1);
    expect(Object.values(current.cats).every((value) => value)).toBe(true);
    expect(current.customCards).toEqual([]);
    expect(current.hiddenIds).toEqual([]);
    expect(current.scores).toEqual({});
    expect(storage.getItem(LEGACY_STORAGE_KEY)).toBeNull();
    expect(readJson<{ players: string[] }>(storage, STORAGE_KEY).players).toEqual([
      "Ela",
      "Ele",
    ]);
  });
});
