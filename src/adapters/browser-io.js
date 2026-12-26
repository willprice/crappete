'use strict';
function createBrowserIO(storage) {
  const key = 'crapette.game.v1';
  const listeners = new Set();
  return {
    storage: {
      load() { try { const s = JSON.parse(storage.getItem(key)); return s && [1,2].includes(s.version) ? s : null; } catch { return null; } },
      save(s) { try { storage.setItem(key, JSON.stringify(s)); } catch { /* Storage can be unavailable. */ } }
    },
    events: {
      publish(event) { for (const listener of listeners) listener(event); },
      subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }
    }
  };
}
module.exports = {createBrowserIO};
