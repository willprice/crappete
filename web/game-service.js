// Browser storage and notifications surround the Rust application service.
function createGameService({storage, events}) {
  const { GameSession } = window.CrapetteWasm;
  const seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
  const saved = storage.load();
  const session = new GameSession(seed(), saved ? JSON.stringify(saved) : undefined);
  const snapshot = () => JSON.parse(session.snapshot());
  function publish(json) {
    const event = JSON.parse(json);
    storage.save(event.state);
    events.publish(event);
  }
  return {
    snapshot,
    legal: player => JSON.parse(session.legal(player)),
    subscribe: listener => events.subscribe(listener),
    newGame() { publish(session.new_game(seed())); },
    dispatch(player, command) {
      let event;
      try { event = session.dispatch(player, JSON.stringify(command)); }
      catch { return false; }
      publish(event);
      return true;
    }
  };
}
module.exports = { createGameService };
