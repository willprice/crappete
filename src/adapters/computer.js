'use strict';
// Choose only legal commands. Track recent positions to discourage reversible loops.
const {apply} = require('../domain/game');
function createComputer() {
  let recent = [];
  function fingerprint(s) { return JSON.stringify(s.players[1]) + JSON.stringify(s.foundations); }
  return {
    reset() { recent = []; },
    choose(state, legal) {
      if (!legal.length) return null;
      const scored = legal.map(command => {
        const next = apply(state,1,command);
        let score = 0;
        if (command.type === 'move') {
          score = command.target.zone === 'foundation' ? 100 : 15;
          if (command.source.zone === 'reserve') score += 30;
          if (command.source.zone === 'waste') score += 8;
        } else score = command.type === 'draw' ? 4 : 0;
        if (recent.includes(fingerprint(next))) score -= 200;
        return {command,score,next};
      }).sort((a,b) => b.score - a.score);
      recent.push(fingerprint(state));
      if (recent.length > 100) recent.shift();
      return scored[0].command;
    }
  };
}
module.exports = {createComputer};
