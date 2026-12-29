/**
 * Persistência local do jogo.
 *
 * Tudo mora no navegador (localStorage): nenhuma carta, nome ou preferência
 * sai do dispositivo. A chave é versionada para que um formato novo não tente
 * ler um estado antigo incompatível.
 */

import { CardItem, Mode } from "../data/taxonomy";
import { parseSavedState } from "./stateTransfer";

export const STORAGE_KEY = "spicy-game-state-v2";

/** Chave da versão anterior, migrada automaticamente na primeira carga. */
const LEGACY_STORAGE_KEY = "couple-night-state-v1";

/** Confirmação do aviso 18+. Se o teor do aviso mudar, uma versão nova da chave volta a pedir. */
const AGE_KEY = "spicy-game-age-confirmed-v1";

/**
 * O que fica salvo entre visitas. As categorias ficam de fora de propósito:
 * os limites ("hoje sem BDSM") valem só para a visita (decisão de 08/10/2026).
 * Estados antigos que ainda trazem `cats` são lidos e o campo é ignorado.
 */
export interface PersistedState {
  players: string[];
  currentMode: Mode;
  levelIndex: number;
  customCards: CardItem[];
  hiddenIds: string[];
  scores: Record<string, number>;
}

/** Lê o estado salvo, já sem os itens malformados. Devolve `null` quando não há nada utilizável. */
export function loadState(): Partial<PersistedState> | null {
  const raw =
    safeGet(STORAGE_KEY) ?? safeGet(LEGACY_STORAGE_KEY);
  if (!raw) return null;
  try {
    return parseSavedState(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** Grava o estado. Falha em silêncio se o navegador bloquear o storage. */
export function saveState(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* modo anônimo ou cota cheia — o jogo continua funcionando em memória */
  }
}

export function hasConfirmedAge(): boolean {
  return safeGet(AGE_KEY) === "true";
}

/** Sem storage, a confirmação vale só até recarregar a página. */
export function confirmAge(): void {
  try {
    localStorage.setItem(AGE_KEY, "true");
  } catch {
    /* modo anônimo ou cota cheia: o aviso volta na próxima visita */
  }
}

/** Apaga tudo que o jogo salvou neste navegador, inclusive a confirmação do aviso 18+. */
export function clearState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    localStorage.removeItem(AGE_KEY);
  } catch {
    /* nada a fazer */
  }
}

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
