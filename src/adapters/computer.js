'use strict';
const {apply,legalMoves} = require('../domain/game');
// Track positions since the last human move to avoid reversible tableau and stock loops.
function createComputer() {
  let visited = new Set();
  function fingerprint(state) {
    // Table positions are interchangeable for repetition detection.
    const tables = state.tableau.map(p=>JSON.stringify(p)).sort();
    return JSON.stringify([state.players[1],tables,state.foundations]);
  }
  function options(state, legal) {
    return legal.filter(c => c.type === 'move')
      .map(command => ({command, next:apply(state,1,command)}))
      .filter(({next}) => next && !visited.has(fingerprint(next)))
      .sort((a,b) => score(b.command)-score(a.command));
  }
  function score(command) {
    return (command.target.zone === 'foundation' ? 100 : 15) +
      (command.source.zone === 'reserve' ? 30 : 0) +
      (command.source.zone === 'waste' ? 8 : 0);
  }
  return {
    reset() { visited = new Set(); },
    choose(state, legal) {
      if (!legal.length) return null;
      const direct = options(state,legal);
      if (direct.length) {
        visited.add(fingerprint(state));
        return direct[0].command;
      }
      // Look through the stock before drawing. A complete cycle with no
      // unvisited move means the computer has nothing useful to do.
      const firstCycle = legal.find(c => c.type === 'draw' || c.type === 'recycle');
      const scanned = new Set();
      let probe = state;
      while (!scanned.has(fingerprint(probe))) {
        scanned.add(fingerprint(probe));
        const moves = legalMoves(probe,1);
        const cycle = moves.find(c => c.type === 'draw' || c.type === 'recycle');
        if (!cycle) break;
        probe = apply(probe,1,cycle);
        if (visited.has(fingerprint(probe))) break;
        if (options(probe,legalMoves(probe,1)).length) {
          visited.add(fingerprint(state));
          return firstCycle;
        }
      }
      return null;
    }
  };
}
module.exports = {createComputer};
