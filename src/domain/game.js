'use strict';
const rank = id => id % 13 + 1;
const suit = id => Math.floor(id % 52 / 13);
const red = id => suit(id) === 1 || suit(id) === 2;
const top = pile => pile[pile.length - 1];
function shuffle(cards, random) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}
function deal(random = Math.random, variant = 'mum') {
  if (!['mum','pagat'].includes(variant)) throw Error('Unknown variant');
  const tableau = [];
  const players = [0, 1].map(p => {
    const deck = shuffle(Array.from({length:52}, (_, i) => p * 52 + i), random);
    const reserve = deck.splice(0,13);
    for (let i=0;i<4;i++) tableau.push([deck.pop()]);
    return {reserve, stock:deck, waste:[]};
  });
  // Two foundations per suit, arranged in suit order.
  return {version:2, variant, players, tableau, foundations:Array.from({length:8}, () => []), winner:null, revision:0};
}
function migrate(state) {
  if (!state) return state;
  if (state.version !== 1) return {...state, variant:state.variant || 'mum'};
  const foundations = Array.from({length:8},()=>[]);
  for (const pile of state.foundations) {
    if (!pile.length) continue;
    const start = suit(pile[0])*2;
    const index = foundations[start].length ? start+1 : start;
    foundations[index] = pile;
  }
  return {...state, version:2, variant:state.variant || 'mum', foundations, tableau:state.players.flatMap(p=>p.tableau),
    players:state.players.map(({reserve,stock,waste})=>({reserve,stock,waste}))};
}
function sourcePile(state, player, source) {
  if (!source || ![0,1].includes(player)) return null;
  if (source.zone === 'reserve' || source.zone === 'waste') return state.players[player][source.zone];
  if (source.zone === 'tableau' && Number.isInteger(source.index)) return state.tableau[source.index] || null;
  return null;
}
function legalMoves(state, player) {
  if (state.winner !== null || ![0,1].includes(player)) return [];
  const p = state.players[player], moves = [];
  if (p.stock.length) moves.push({type:'draw'});
  else if (p.waste.length) moves.push({type:'recycle'});
  const sources = [{zone:'reserve'}, ...(state.variant === 'pagat' ? [] : [{zone:'waste'}]), ...state.tableau.map((_,index) => ({zone:'tableau',index}))];
  for (const source of sources) {
    const pile = sourcePile(state, player, source);
    if (!pile.length) continue;
    const card = top(pile);
    state.foundations.forEach((f,index) => {
      if (Math.floor(index/2) !== suit(card)) return;
      if ((!f.length && rank(card) === 1) || (f.length && rank(top(f)) + 1 === rank(card)))
        moves.push({type:'move', source, target:{zone:'foundation',index}});
    });
    const opponent=state.players[1-player];
    for (const [zone,pile] of [['opponentReserve',opponent.reserve],['opponentWaste',opponent.waste]]) {
      if (pile.length && suit(top(pile)) === suit(card) && Math.abs(rank(top(pile))-rank(card)) === 1)
        moves.push({type:'move',source,target:{zone}});
    }
    state.tableau.forEach((t,index) => {
      if (source.zone === 'tableau' && source.index === index) return;
      if (!t.length) {
        const required = p.reserve.length ? 'reserve' : null;
        if (required && source.zone !== required) return;
        if (!required && source.zone === 'tableau' && pile.length === 1) return;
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
    const zone=command.target.zone;
    const to = zone === 'foundation' ? next.foundations[command.target.index] :
      zone === 'opponentReserve' ? next.players[1-player].reserve :
      zone === 'opponentWaste' ? next.players[1-player].waste : next.tableau[command.target.index];
    to.push(from.pop());
  }
  next.revision++;
  // A player's cards may be moved by either player on the shared table.
  for (const who of [player,1-player]) {
    const seat = next.players[who];
    if (!seat.reserve.length && !seat.stock.length && !seat.waste.length &&
        !next.tableau.flat().some(id=>Math.floor(id/52)===who)) {
      next.winner = who;
      break;
    }
  }
  return next;
}
module.exports = {rank,suit,red,top,deal,migrate,legalMoves,apply,sameCommand};
