'use strict';
const clone = x => x == null ? x : JSON.parse(JSON.stringify(x));
function createTestIO(initial = null) {
  let saved = clone(initial);
  const events = [];
  const listeners = new Set();
  return {
    storage: {load: () => clone(saved), save: s => { saved = clone(s); }},
    events: {
      publish(e) { events.push(clone(e)); for (const listener of listeners) listener(clone(e)); },
      subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }
    },
    recorded: events
  };
}
function seededRandom(seed) {
  return () => { seed = (Math.imul(seed,1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}
module.exports = {createTestIO,seededRandom};
