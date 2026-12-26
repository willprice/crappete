'use strict';
const rank = id => id % 13 + 1;
const suit = id => Math.floor(id % 52 / 13);
const red = id => suit(id) === 1 || suit(id) === 2;
function shuffle(cards, random) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}
function deal(random = Math.random) {
  const players = [0, 1].map(p => {
    const deck = shuffle(Array.from({length:52}, (_, i) => p * 52 + i), random);
    const reserve = deck.splice(0,13);
    const tableau = Array.from({length:4}, () => [deck.pop()]);
    return {reserve, tableau, stock:deck, waste:[]};
  });
  return {version:1, players, foundations:Array.from({length:8}, () => []), winner:null, revision:0};
}
const top = pile => pile[pile.length - 1];
function sourcePile(state, player, source) {
  if (!source || !Number.isInteger(player) || player < 0 || player > 1) return null;
  const p = state.players[player];
  if (source.zone === 'reserve' || source.zone === 'waste') return p[source.zone];
  if (source.zone === 'tableau' && Number.isInteger(source.index)) return p.tableau[source.index] || null;
  return null;
}
function legalMoves(state, player) {
  if (state.winner !== null || ![0,1].includes(player)) return [];
  const p = state.players[player], moves = [];
  if (p.stock.length) moves.push({type:'draw'});
  else if (p.waste.length) moves.push({type:'recycle'});
  const sources = [{zone:'reserve'}, {zone:'waste'}, ...p.tableau.map((_,index) => ({zone:'tableau',index}))];
  for (const source of sources) {
    const pile = sourcePile(state, player, source);
    if (!pile.length) continue;
    const card = top(pile);
    state.foundations.forEach((f,index) => {
      if ((!f.length && rank(card) === 1) || (f.length && suit(top(f)) === suit(card) && rank(top(f)) + 1 === rank(card)))
        moves.push({type:'move', source, target:{zone:'foundation',index}});
    });
    p.tableau.forEach((t,index) => {
      if (source.zone === 'tableau' && source.index === index) return;
      // Vacancies must be filled from reserve, then waste, before other cards.
      if (!t.length) {
        const required = p.reserve.length ? 'reserve' : p.waste.length ? 'waste' : null;
        if (required && source.zone !== required) return;
        if (!required && source.zone === 'tableau' && pile.length === 1) return;
        if (!required && source.zone === 'tableau') return;
        moves.push({type:'move', source, target:{zone:'tableau',index}});
      } else if (rank(top(t)) === rank(card) + 1 && red(top(t)) !== red(card)) {
        moves.push({type:'move', source, target:{zone:'tableau',index}});
      }
    });
  }
  return moves;
}
function sameCommand(a,b) {
  if (!a || !b || a.type !== b.type) return false;
  if (a.type !== 'move') return true;
  return a.source?.zone === b.source.zone && a.source?.index === b.source.index &&
    a.target?.zone === b.target.zone && a.target?.index === b.target.index;
}
function apply(state, player, command) {
  if (!legalMoves(state,player).some(m => sameCommand(command,m))) return null;
  const next = JSON.parse(JSON.stringify(state)), p = next.players[player];
  if (command.type === 'draw') p.waste.push(p.stock.pop());
  else if (command.type === 'recycle') { p.stock = p.waste.reverse(); p.waste = []; }
  else {
    const from = sourcePile(next,player,command.source);
    const to = command.target.zone === 'foundation' ? next.foundations[command.target.index] : p.tableau[command.target.index];
    to.push(from.pop());
  }
  next.revision++;
  if (!p.reserve.length && !p.stock.length && !p.waste.length && p.tableau.every(t => !t.length)) next.winner = player;
  return next;
}
module.exports = {rank,suit,red,top,deal,legalMoves,apply,sameCommand};
