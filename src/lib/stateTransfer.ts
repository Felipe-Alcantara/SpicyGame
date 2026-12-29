import {
  CATEGORIES,
  LEVELS,
  MODES,
  type CardItem,
  type Category,
  type Mode,
} from "../data/taxonomy";
import { uid } from "./random";
import type { PersistedState } from "./storage";

/** Versão do formato compartilhado pelo export/import, independente da chave local. */
export const EXPORT_FORMAT_VERSION = 1 as const;

/**
 * O que viaja no export/import: o estado salvo mais as categorias. As
 * categorias não ficam salvas entre visitas, mas quem exporta leva o filtro
 * que está usando agora, e quem importa recebe esse filtro.
 */
export type TransferableState = PersistedState & {
  cats: Record<Category, boolean>;
};

export type ExportedGameState = TransferableState & {
  version: typeof EXPORT_FORMAT_VERSION;
};

export type StateTransferResult =
  | { ok: true; format: "current" | "legacy"; state: Partial<TransferableState> }
  | { ok: false; error: string };

/** Resultado de somar as cartas próprias de um arquivo, sem trocar o resto da partida. */
export type MergeCardsResult =
  | { ok: true; added: number; skipped: number }
  | { ok: false; error: string };

const INVALID_JSON_MESSAGE ="JSON inválido — confira se você colou o texto inteiro.";
const INVALID_STATE_MESSAGE =
  "Estado inválido — o arquivo não segue o formato esperado do Spicy Game.";
const UNSUPPORTED_VERSION_MESSAGE =
  "Versão de estado não suportada — exporte o estado novamente nesta versão do Spicy Game.";

const LEGACY_FIELDS = ["players", "customCards", "hiddenIds", "scores"] as const;
const CURRENT_FIELDS = [
  "version",
  "players",
  "currentMode",
  "levelIndex",
  "cats",
  "customCards",
  "hiddenIds",
  "scores",
] as const;

type JsonObject = Record<string, unknown>;

/** Serializa o estado configurável completo com uma versão explícita. */
export function serializeGameState(state: TransferableState): string {
  const exported: ExportedGameState = {
    version: EXPORT_FORMAT_VERSION,
    players: state.players,
    currentMode: state.currentMode,
    levelIndex: state.levelIndex,
    cats: state.cats,
    customCards: state.customCards,
    hiddenIds: state.hiddenIds,
    scores: state.scores,
  };
  return JSON.stringify(exported, null, 2);
}

/** Nome do arquivo de backup: a data local de hoje, para vários backups não se sobrescreverem. */
export function exportFileName(date: Date = new Date()): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `spicy-game-${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}.json`;
}

/** A mesma frase no mesmo modo é a mesma carta, com ou sem caixa e espaços a mais. */
const cardKey = (card: CardItem) =>
  `${card.mode}|${card.text.trim().replace(/\s+/g, " ").toLowerCase()}`;

/**
 * Escolhe quais cartas de um arquivo entram no baralho sem apagar nem trocar
 * nenhuma que já existe. Carta que o baralho já tem (ou repetida no próprio
 * arquivo) fica de fora; id já em uso ganha um novo. `reservedIds` guarda ids
 * que seguem referenciados mesmo sem carta, como os das apagadas que ficaram
 * em `hiddenIds`: reaproveitá-los entraria no baralho já oculto.
 */
export function mergeCustomCards(
  existing: CardItem[],
  incoming: CardItem[],
  reservedIds: ReadonlySet<string>,
  makeId: () => string = () => `custom-${uid()}`
): { added: CardItem[]; skipped: number } {
  const known = new Set(existing.map(cardKey));
  const taken = new Set([...existing.map((card) => card.id), ...reservedIds]);
  const added: CardItem[] = [];

  for (const card of incoming) {
    if (known.has(cardKey(card))) continue;
    let id = card.id;
    while (taken.has(id)) id = makeId();
    known.add(cardKey(card));
    taken.add(id);
    added.push({ ...card, id });
  }

  return { added, skipped: incoming.length - added.length };
}

/** A frase do aviso depois de somar cartas: o que entrou e o que já estava no baralho. */
export function describeMergeResult({ added, skipped }: { added: number; skipped: number }): string {
  if (added === 0 && skipped === 0) return "O arquivo não tem cartas próprias para somar.";
  if (added === 0) {
    return skipped === 1
      ? "Nenhuma carta nova: a do arquivo já estava no seu baralho."
      : `Nenhuma carta nova: as ${skipped} do arquivo já estavam no seu baralho.`;
  }
  const entered = `${added} ${added === 1 ? "carta somada" : "cartas somadas"} ao seu baralho`;
  if (skipped === 0) return `${entered}.`;
  return `${entered}; ${skipped} ${skipped === 1 ? "já estava" : "já estavam"} nele.`;
}

/**
 * Valida e normaliza um arquivo antes de qualquer setter do hook ser chamado.
 * Exportações antigas não tinham `version` nem os filtros; nesse caso só os
 * quatro campos antigos são aplicados e os filtros atuais são preservados.
 */
export function parseGameState(json: string): StateTransferResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json) as unknown;
  } catch {
    return { ok: false, error: INVALID_JSON_MESSAGE };
  }

  if (!isJsonObject(parsed)) return { ok: false, error: INVALID_STATE_MESSAGE };

  if (!hasOwn(parsed, "version")) {
    const state = parseLegacyState(parsed);
    return state
      ? { ok: true, format: "legacy", state }
      : { ok: false, error: INVALID_STATE_MESSAGE };
  }

  if (parsed.version !== EXPORT_FORMAT_VERSION) {
    return { ok: false, error: UNSUPPORTED_VERSION_MESSAGE };
  }

  const state = parseCurrentState(parsed);
  return state
    ? { ok: true, format: "current", state }
    : { ok: false, error: INVALID_STATE_MESSAGE };
}

/**
 * Lê o estado salvo neste navegador com os validadores da importação, mas item a
 * item: o que está malformado cai sozinho, porque recusar tudo aqui apagaria as
 * cartas próprias da pessoa. `undefined` manda usar o padrão do jogo.
 */
export function parseSavedState(value: unknown): Partial<PersistedState> | null {
  if (!isJsonObject(value)) return null;
  return {
    players: normalizeNames(keepValid(value.players, normalizeNames)) ?? [],
    currentMode: normalizeMode(value.currentMode) ?? undefined,
    levelIndex: normalizeLevelIndex(value.levelIndex) ?? undefined,
    customCards: withUniqueIds(keepValid(value.customCards, normalizeCards)),
    hiddenIds: normalizeIds(keepValid(value.hiddenIds, normalizeIds)) ?? [],
    scores: keepValidScores(value.scores),
  };
}

/** Passa cada item da lista pelo validador da lista inteira e fica só com os aceitos. */
function keepValid<T>(value: unknown, normalize: (list: unknown[]) => T[] | null): T[] {
  return Array.isArray(value) ? value.flatMap((item) => normalize([item]) ?? []) : [];
}

function keepValidScores(value: unknown): Record<string, number> {
  if (!isJsonObject(value)) return {};
  return Object.fromEntries(
    Object.entries(value).flatMap(([name, score]) =>
      Object.entries(normalizeScores({ [name]: score }) ?? {})
    )
  );
}

/** Carta com id repetido ganha um novo em vez de sumir. */
function withUniqueIds(cards: CardItem[]): CardItem[] {
  const ids = new Set<string>();
  return cards.map((card) => {
    const id = ids.has(card.id) ? `custom-${uid()}` : card.id;
    ids.add(id);
    return { ...card, id };
  });
}

function parseLegacyState(value: JsonObject): Partial<TransferableState> | null {
  if (!hasFields(value, LEGACY_FIELDS)) return null;

  const players = normalizeNames(value.players);
  const customCards = normalizeCards(value.customCards);
  const hiddenIds = normalizeIds(value.hiddenIds);
  const scores = normalizeScores(value.scores);
  if (!players || !customCards || !hiddenIds || !scores) return null;

  return { players, customCards, hiddenIds, scores };
}

function parseCurrentState(value: JsonObject): Partial<TransferableState> | null {
  if (!hasFields(value, CURRENT_FIELDS)) return null;

  const players = normalizeNames(value.players);
  const currentMode = normalizeMode(value.currentMode);
  const levelIndex = normalizeLevelIndex(value.levelIndex);
  const cats = normalizeCategories(value.cats);
  const customCards = normalizeCards(value.customCards);
  const hiddenIds = normalizeIds(value.hiddenIds);
  const scores = normalizeScores(value.scores);
  if (
    !players ||
    !currentMode ||
    levelIndex === null ||
    !cats ||
    !customCards ||
    !hiddenIds ||
    !scores
  ) {
    return null;
  }

  return { players, currentMode, levelIndex, cats, customCards, hiddenIds, scores };
}

function normalizeNames(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const names: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item !== "string") return null;
    const name = item.trim();
    if (!name) return null;
    if (seen.has(name)) continue;
    seen.add(name);
    names.push(name);
  }
  return names;
}

function normalizeIds(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const ids: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item !== "string") return null;
    const id = item.trim();
    if (!id) return null;
    if (seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
  }
  return ids;
}

function normalizeCards(value: unknown): CardItem[] | null {
  if (!Array.isArray(value)) return null;
  const cards: CardItem[] = [];
  const ids = new Set<string>();

  for (const item of value) {
    if (!isJsonObject(item)) return null;
    const id = normalizeText(item.id);
    const mode = normalizeMode(item.mode);
    const text = normalizeText(item.text);
    const level = normalizeLevel(item.level);
    const cats = normalizeCategoryList(item.cats);
    if (!id || !mode || !text || !level || !cats || ids.has(id)) return null;

    ids.add(id);
    cards.push({ id, mode, text, level, cats });
  }

  return cards;
}

function normalizeScores(value: unknown): Record<string, number> | null {
  if (!isJsonObject(value)) return null;
  const scores: Record<string, number> = {};
  const normalizedNames = new Set<string>();

  for (const [rawName, score] of Object.entries(value)) {
    const name = rawName.trim();
    if (!name || normalizedNames.has(name)) return null;
    if (typeof score !== "number" || !Number.isFinite(score) || score < 0) return null;
    normalizedNames.add(name);
    Object.defineProperty(scores, name, {
      configurable: true,
      enumerable: true,
      value: score,
      writable: true,
    });
  }

  return scores;
}

function normalizeCategories(value: unknown): Record<Category, boolean> | null {
  if (!isJsonObject(value)) return null;
  const categories = {} as Record<Category, boolean>;
  for (const category of CATEGORIES) {
    if (!hasOwn(value, category) || typeof value[category] !== "boolean") return null;
    categories[category] = value[category];
  }
  return categories;
}

/** Lista vazia é aceita: a primeira versão do jogo criava carta sem categoria nenhuma. */
function normalizeCategoryList(value: unknown): Category[] | null {
  if (!Array.isArray(value)) return null;
  const categories: Category[] = [];
  for (const item of value) {
    const category = normalizeText(item);
    if (!isCategory(category)) return null;
    if (!categories.includes(category)) categories.push(category);
  }
  return categories;
}

function normalizeText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text || null;
}

function normalizeMode(value: unknown): Mode | null {
  const mode = normalizeText(value);
  return isMode(mode) ? mode : null;
}

function normalizeLevel(value: unknown): CardItem["level"] | null {
  const level = normalizeText(value);
  return typeof level === "string" && LEVELS.includes(level as CardItem["level"])
    ? (level as CardItem["level"])
    : null;
}

function normalizeLevelIndex(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value < LEVELS.length
    ? value
    : null;
}

function isMode(value: unknown): value is Mode {
  return typeof value === "string" && MODES.includes(value as Mode);
}

function isCategory(value: unknown): value is Category {
  return typeof value === "string" && CATEGORIES.includes(value as Category);
}

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOwn(value: JsonObject, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function hasFields(value: JsonObject, fields: readonly string[]): boolean {
  return fields.every((field) => hasOwn(value, field));
}
