'use strict';
// The computer only evaluates the legal moves for the visible position.
function createComputer() {
  let visited=new Set();
  function fingerprint(state) {
    const tables=state.tableau.map(p=>JSON.stringify(p)).sort();
    const visible=p=>[p.reserve.at(-1),p.reserve.length,p.stock.length,p.waste.at(-1),p.waste.length];
    return JSON.stringify([state.players.map(visible),state.revealed,tables,state.foundations]);
  }
  function score(move) {
    return (move.target.zone==='foundation'?100:15)+
      (move.source.zone==='reserve'?30:0)+(move.source.zone==='waste'?8:0)+
      (move.source.zone==='revealed'?5:0);
  }
  return {
    reset() {visited=new Set();},
    choose(state,legal) {
      if(state.activePlayer!==1 || !legal.length) return null;
      const moves=legal.filter(m=>m.type==='move').sort((a,b)=>score(b)-score(a));
      // Remember positions to avoid moving a tableau card back and forth.
      const position=fingerprint(state);
      if(moves.length && !visited.has(position)) {
        visited.add(position);
        return moves[0];
      }
      return legal.find(m=>['discard','draw','recycle','endTurn'].includes(m.type)) || null;
    }
  };
}
module.exports={createComputer};
