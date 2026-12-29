import type { GameEvent, GameState } from './types';
('use strict');
export function createBrowserIO(storage: Storage) {
  const key = 'crapette.game.v1';
  const listeners = new Set<(event: GameEvent) => void>();
  return {
    storage: {
      load() {
        try {
          const s = JSON.parse(storage.getItem(key) ?? 'null');
          return s && [1, 2].includes(s.version) ? s : null;
        } catch {
          return null;
        }
      },
      save(s: GameState) {
        try {
          storage.setItem(key, JSON.stringify(s));
        } catch {
          /* Storage can be unavailable. */
        }
      },
    },
    events: {
      publish(event: GameEvent) {
        for (const listener of listeners) listener(event);
      },
      subscribe(listener: (event: GameEvent) => void) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    },
  };
}
