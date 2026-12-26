'use strict';
const domain = require('../domain/game');
const {requireIO} = require('../ports/index');
const clone = x => JSON.parse(JSON.stringify(x));
function createGameService({storage, events, random = Math.random}) {
  requireIO({storage, events});
  let state = domain.migrate(storage.load()) || domain.deal(random);
  function emit(type, extra = {}) {
    storage.save(clone(state));
    events.publish({type, state:clone(state), ...extra});
  }
  return {
    snapshot: () => clone(state),
    subscribe: listener => events.subscribe(listener),
    legal: player => domain.legalMoves(state,player),
    newGame() { state = domain.deal(random); emit('dealt'); },
    dispatch(player, command) {
      const next = domain.apply(state,player,command);
      if (!next) return false;
      state = next;
      emit(state.winner === null ? 'moved' : 'won', {player, command:clone(command)});
      return true;
    }
  };
}
module.exports = {createGameService};
