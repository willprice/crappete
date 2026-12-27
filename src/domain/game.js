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
  let starter=null;
  const comparison=[players[0].reserve,players[1].reserve];
  const exposed=[[top(comparison[0]),...tableau.slice(0,4).map(top)],
    [top(comparison[1]),...tableau.slice(4,8).map(top)]];
  for(let i=0;i<5;i++) {
    if(rank(exposed[0][i])!==rank(exposed[1][i])) {
      starter=rank(exposed[0][i])<rank(exposed[1][i])?0:1;break;
    }
  }
  if(starter===null) starter=random()<.5?0:1;
  return {version:2, variant, players, tableau, foundations:Array.from({length:8}, () => []),
    activePlayer:starter, revealed:null, recycleCounts:[0,0], winner:null, revision:0};
}
function migrate(state) {
  if (!state) return state;
  if (state.version !== 1) return {...state, variant:state.variant || 'mum',
    activePlayer:state.activePlayer ?? 0, revealed:state.revealed ?? null, recycleCounts:state.recycleCounts || [0,0]};
  const foundations = Array.from({length:8},()=>[]);
  for (const pile of state.foundations) {
    if (!pile.length) continue;
    const start = suit(pile[0])*2;
    const index = foundations[start].length ? start+1 : start;
    foundations[index] = pile;
  }
  return {...state, version:2, variant:state.variant || 'mum', activePlayer:0, revealed:null, recycleCounts:[0,0], foundations, tableau:state.players.flatMap(p=>p.tableau),
    players:state.players.map(({reserve,stock,waste})=>({reserve,stock,waste}))};
}
function sourcePile(state, player, source) {
  if (!source || ![0,1].includes(player)) return null;
  if (source.zone === 'revealed') return state.revealed == null ? [] : [state.revealed];
  if (source.zone === 'reserve' || source.zone === 'waste') return state.players[player][source.zone];
  if (source.zone === 'tableau' && Number.isInteger(source.index)) return state.tableau[source.index] || null;
  return null;
}
function legalMoves(state, player) {
  if (state.winner !== null || ![0,1].includes(player) || state.activePlayer !== player) return [];
  const p=state.players[player], moves=[];
  const sources=[{zone:'reserve'}, ...(state.variant==='pagat'?[]:[{zone:'waste'}]),
    ...(state.revealed==null?[]:[{zone:'revealed'}]),
    ...state.tableau.map((_,index)=>({zone:'tableau',index}))];
  for(const source of sources) {
    const pile=sourcePile(state,player,source);
    if(!pile?.length) continue;
    const card=top(pile);
    state.foundations.forEach((f,index)=>{
      if(Math.floor(index/2)!==suit(card)) return;
      if((!f.length && rank(card)===1) || (f.length && rank(top(f))+1===rank(card)))
        moves.push({type:'move',source,target:{zone:'foundation',index}});
    });
    const opponent=state.players[1-player];
    for(const [zone,other] of [['opponentReserve',opponent.reserve],['opponentWaste',opponent.waste]]) {
      if(other.length && suit(top(other))===suit(card) && Math.abs(rank(top(other))-rank(card))===1)
        moves.push({type:'move',source,target:{zone}});
    }
    state.tableau.forEach((t,index)=>{
      if(source.zone==='tableau' && source.index===index) return;
      if(!t.length) {
        if(p.reserve.length && source.zone!=='reserve') return;
        if(!p.reserve.length && source.zone==='tableau' && pile.length===1) return;
        moves.push({type:'move',source,target:{zone:'tableau',index}});
      } else if(rank(top(t))===rank(card)+1 && red(top(t))!==red(card)) {
        moves.push({type:'move',source,target:{zone:'tableau',index}});
      }
    });
  }
  // Mum's default enforces foundation priority.
  if(state.variant!=='pagat') {
    const foundations=moves.filter(m=>m.target.zone==='foundation');
    if(foundations.length) {
      const reserve=foundations.filter(m=>m.source.zone==='reserve');
      return reserve.length?reserve:foundations;
    }
  }
  if(state.revealed!=null) moves.push({type:'discard'});
  else {
    const mustFill=p.reserve.length && state.tableau.some(t=>!t.length);
    if(!mustFill) {
      if(p.stock.length) moves.push({type:'draw'});
      else if(p.waste.length && (state.variant==='pagat' || (state.recycleCounts?.[player] || 0)<1))
        moves.push({type:'recycle'});
      else moves.push({type:'endTurn'});
    }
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
  if(command.type==='draw') next.revealed=p.stock.pop();
  else if(command.type==='discard') {
    p.waste.push(next.revealed);next.revealed=null;next.activePlayer=1-player;
  } else if(command.type==='recycle') {
    p.stock=p.waste.reverse();p.waste=[];next.recycleCounts[player]++;
  } else if(command.type==='endTurn') next.activePlayer=1-player;
  else {
    const zone=command.target.zone;
    const to=zone==='foundation'?next.foundations[command.target.index]:
      zone==='opponentReserve'?next.players[1-player].reserve:
      zone==='opponentWaste'?next.players[1-player].waste:next.tableau[command.target.index];
    const card=command.source.zone==='revealed'?next.revealed:sourcePile(next,player,command.source).pop();
    if(command.source.zone==='revealed') next.revealed=null;
    to.push(card);
  }
  next.revision++;
  for(const who of [player,1-player]) {
    const seat=next.players[who];
    if(!seat.reserve.length && !seat.stock.length && !seat.waste.length &&
        !(next.activePlayer===who && next.revealed!=null)) {
      next.winner=who;break;
    }
  }
  return next;
}
module.exports = {rank,suit,red,top,deal,migrate,legalMoves,apply,sameCommand};
