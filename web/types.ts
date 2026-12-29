export type CardId = number;
export type Source =
  { zone: 'reserve' | 'waste' | 'revealed' } | { zone: 'tableau'; index: number };
export type Target =
  { zone: 'foundation' | 'tableau'; index: number } | { zone: 'opponentReserve' | 'opponentWaste' };
export type GameCommand =
  | { type: 'draw' | 'discard' | 'recycle' | 'endTurn' }
  | { type: 'move'; source: Source; target: Target };
export interface Player {
  reserve: CardId[];
  stock: CardId[];
  waste: CardId[];
}
export interface GameState {
  version: number;
  variant: 'mum' | 'pagat';
  players: Player[];
  tableau: CardId[][];
  foundations: CardId[][];
  activePlayer: number;
  revealed: CardId | null;
  recycleCounts: number[];
  winner: number | null;
  revision: number;
}
export interface GameEvent {
  type: string;
  state: GameState;
  player?: number;
  command?: GameCommand;
}
export interface WasmSession {
  snapshot(): string;
  legal(player: number): string;
  dispatch(player: number, command: string): string;
  new_game(seed: number): string;
}
export interface WasmComputer {
  reset(): void;
  choose(state: string): string;
}
export interface WasmModule {
  GameSession: new (seed: number, save?: string) => WasmSession;
  ComputerPlayer: new () => WasmComputer;
  card_rank(id: number): number;
  card_suit(id: number): number;
  card_is_red(id: number): boolean;
}
declare global {
  interface Window {
    CrapetteWasm: WasmModule;
    CrapetteCardImages?: Record<string, string>;
    CardArt: { face: (code: string, extra?: string, action?: string) => string };
    StudyCardArt: { face: (code: string, extra?: string, action?: string) => string };
  }
}
