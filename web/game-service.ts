import type { GameCommand, GameEvent, GameState } from './types';
// Browser storage and notifications surround the Rust application service.
export function createGameService({
  storage,
  events,
}: ReturnType<typeof import('./browser-io').createBrowserIO>) {
  const { GameSession } = window.CrapetteWasm;
  const seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
  const saved = storage.load();
  const session = new GameSession(seed(), saved ? JSON.stringify(saved) : undefined);
  const snapshot = () => JSON.parse(session.snapshot()) as GameState;
  function publish(json: string) {
    const event = JSON.parse(json) as GameEvent;
    storage.save(event.state);
    events.publish(event);
  }
  return {
    snapshot,
    legal: (player: number): GameCommand[] => JSON.parse(session.legal(player)),
    subscribe: (listener: (event: GameEvent) => void) => events.subscribe(listener),
    newGame() {
      publish(session.new_game(seed()));
    },
    dispatch(player: number, command: GameCommand) {
      let event;
      try {
        event = session.dispatch(player, JSON.stringify(command));
      } catch {
        return false;
      }
      publish(event);
      return true;
    },
  };
}
