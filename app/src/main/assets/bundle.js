(function(){const modules={"src/adapters/table-ui.js":function(module,exports,require){
'use strict';
const {rank,suit,red,top} = require("src/domain/game.js");
const {createGameService} = require("src/application/game-service.js");
const {createBrowserIO} = require("src/adapters/browser-io.js");
const {createComputer} = require("src/adapters/computer.js");
const io = createBrowserIO(window.AndroidStorage || window.localStorage);
const game = createGameService(io);
const computer = createComputer();
const $ = id => document.getElementById(id);
const suits = ['♣','♥','♦','♠'];
const ranks = ['','A','2','3','4','5','6','7','8','9','10','J','Q','K'];
let selected = null, timer = null, thinking = false, computerBlocked = false;
const matches = (a,b) => a && b && a.zone === b.zone && a.index === b.index;
function card(id, extra = '') {
  if (id == null) return '<span class="card empty '+extra+'">·</span>';
  const s = suits[suit(id)], r = ranks[rank(id)];
  return '<span class="card '+(red(id)?'red ':'')+extra+'"><span class="corner">'+r+'<small>'+s+'</small></span><span class="pip">'+s+'</span></span>';
}
function zoneButton(inner,label,action,zone,index,extra='') {
  return '<div class="zone"><button class="zone-button '+extra+'" data-action="'+action+'" data-zone="'+zone+'" '+(index == null?'':'data-index="'+index+'"')+' aria-label="'+label+'">'+inner+'</button><span class="label">'+label+'</span></div>';
}
function renderSeat(p, human) {
  const stock = p.stock.length ? '<span class="card back"></span>' : '<span class="card empty">↻</span>';
  return '<div class="zones">'+
    zoneButton(card(top(p.reserve)), 'Reserve '+p.reserve.length, human?'source':'none','reserve',null,matches(selected,{zone:'reserve'}) && human?'selected':'')+
    zoneButton(stock,'Stock '+p.stock.length,human?'stock':'none','stock')+
    zoneButton(card(top(p.waste)),'Waste',human?'source':'none','waste',null,matches(selected,{zone:'waste'}) && human?'selected':'')+'</div>';
}
function renderTable(pile,index) {
  const ref = {zone:'tableau',index};
  const legal = selected && game.legal(0).some(m=>m.type==='move' && matches(m.source,selected) && matches(m.target,ref));
  return zoneButton(card(top(pile)), 'Table '+(index+1)+' · '+pile.length,'table','tableau',index,
    matches(selected,ref)?'selected':legal?'legal':'');
}
function render() {
  const state = game.snapshot();
  $('opponent-board').innerHTML = renderSeat(state.players[1],false);
  $('player-board').innerHTML = renderSeat(state.players[0],true);
  $('opponent-count').textContent = state.players[1].reserve.length+' reserve cards';
  $('player-count').textContent = state.players[0].reserve.length+' reserve cards';
  $('table-left').innerHTML = state.tableau.slice(0,4).map((p,i)=>renderTable(p,i)).join('');
  $('table-right').innerHTML = state.tableau.slice(4).map((p,i)=>renderTable(p,i+4)).join('');
  $('foundations').innerHTML = state.foundations.map((f,index) => {
    const ref = {zone:'foundation',index};
    const legal = selected && game.legal(0).some(m=>m.type==='move' && matches(m.source,selected) && matches(m.target,ref));
    const face = f.length ? card(top(f)) : '<span class="card empty foundation-empty">'+suits[Math.floor(index/2)]+'</span>';
    return '<button class="zone-button '+(legal?'legal':'')+'" data-action="foundation" data-index="'+index+'" aria-label="'+suits[Math.floor(index/2)]+' foundation '+(index%2+1)+'">'+face+'</button>';
  }).join('');
  $('status').textContent = state.winner !== null ? (state.winner === 0 ? 'You won the game!' : 'Computer wins. Deal a new game to play again.') :
    selected ? 'Choose a highlighted destination, or select the card again to cancel.' :
    thinking ? 'Computer is playing…' : computerBlocked ? 'Computer is blocked. It will check again after your next move.' : 'Select a card to move, or tap the stock to draw.';
}
function schedule() {
  clearTimeout(timer);
  thinking = false;
  computerBlocked = false;
  if (game.snapshot().winner !== null) return;
  const cmd = computer.choose(game.snapshot(),game.legal(1));
  if (!cmd) { computerBlocked = true; render(); return; }
  thinking = true;
  render();
  timer = setTimeout(() => {
    thinking = false;
    game.dispatch(1,cmd);
    schedule();
  }, 850);
}
game.subscribe(event => {
  if (event.type === 'dealt') { selected = null; computer.reset(); }
  if (event.player === 0) { selected = null; computer.reset(); }
  render();
});
function submit(cmd) {
  if (game.dispatch(0,cmd)) { selected = null; render(); schedule(); return true; }
  return false;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-action]');
  if (!b || game.snapshot().winner !== null) return;
  const action = b.dataset.action, index = b.dataset.index == null ? undefined : Number(b.dataset.index);
  if (action === 'none') return;
  if (action === 'stock') { selected = null; if (!submit({type:'draw'})) submit({type:'recycle'}); render(); return; }
  const ref = {zone:b.dataset.zone, ...(index === undefined ? {} : {index})};
  if (action === 'foundation' || action === 'table') {
    if (action === 'foundation') { ref.zone = 'foundation'; ref.index = index; }
    const move = selected && game.legal(0).find(m=>m.type==='move' && matches(m.source,selected) && matches(m.target,ref));
    if (move && submit(move)) return;
  }
  if (action === 'source' || action === 'table') {
    const state = game.snapshot();
    const pile = ref.zone === 'tableau' ? state.tableau[index] : state.players[0][ref.zone];
    selected = pile && pile.length && !matches(selected,ref) ? ref : null;
    render();
  }
});
const dialog = $('dialog');
function showRules() {
  $('dialog-content').innerHTML = '<h2>How to play</h2><p>Race the computer to clear your cards. Both players can use all eight shared tables and foundations.</p><ol><li>Tap a reserve, waste or shared table card, then a highlighted destination.</li><li>Foundations build up in the same suit from ace to king. Each suit has two foundations.</li><li>Shared tables build down in alternating colors. Move one exposed card at a time.</li><li>Fill an empty table from your reserve first, then your waste if your reserve is empty.</li><li>Tap the stock to turn a card onto the waste. When the stock is empty, tap it to recycle the waste.</li></ol><p>Play continuously. The first player to clear all their cards wins.</p>';
  dialog.showModal();
}
$('help').onclick = $('rules').onclick = showRules;
$('close').onclick = () => dialog.close();
$('new-game').onclick = () => {
  $('dialog-content').innerHTML = '<h2>Deal a new game?</h2><p>Your current game will be replaced.</p><button class="primary" id="confirm-deal">Deal cards</button>';
  dialog.showModal();
  $('confirm-deal').onclick = () => { dialog.close(); game.newGame(); schedule(); };
};
window.handleBack = () => { if (dialog.open) { dialog.close(); return true; } if (selected) { selected = null; render(); return true; } return false; };
render();
schedule();

},
"src/domain/game.js":function(module,exports,require){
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
function deal(random = Math.random) {
  const tableau = [];
  const players = [0, 1].map(p => {
    const deck = shuffle(Array.from({length:52}, (_, i) => p * 52 + i), random);
    const reserve = deck.splice(0,13);
    for (let i=0;i<4;i++) tableau.push([deck.pop()]);
    return {reserve, stock:deck, waste:[]};
  });
  // Two foundations per suit, arranged in suit order.
  return {version:2, players, tableau, foundations:Array.from({length:8}, () => []), winner:null, revision:0};
}
function migrate(state) {
  if (!state || state.version !== 1) return state;
  const foundations = Array.from({length:8},()=>[]);
  for (const pile of state.foundations) {
    if (!pile.length) continue;
    const start = suit(pile[0])*2;
    const index = foundations[start].length ? start+1 : start;
    foundations[index] = pile;
  }
  return {...state, version:2, foundations, tableau:state.players.flatMap(p=>p.tableau),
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
  const sources = [{zone:'reserve'}, {zone:'waste'}, ...state.tableau.map((_,index) => ({zone:'tableau',index}))];
  for (const source of sources) {
    const pile = sourcePile(state, player, source);
    if (!pile.length) continue;
    const card = top(pile);
    state.foundations.forEach((f,index) => {
      if (Math.floor(index/2) !== suit(card)) return;
      if ((!f.length && rank(card) === 1) || (f.length && rank(top(f)) + 1 === rank(card)))
        moves.push({type:'move', source, target:{zone:'foundation',index}});
    });
    state.tableau.forEach((t,index) => {
      if (source.zone === 'tableau' && source.index === index) return;
      if (!t.length) {
        const required = p.reserve.length ? 'reserve' : p.waste.length ? 'waste' : null;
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
    const to = command.target.zone === 'foundation' ? next.foundations[command.target.index] : next.tableau[command.target.index];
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

},
"src/application/game-service.js":function(module,exports,require){
'use strict';
const domain = require("src/domain/game.js");
const {requireIO} = require("src/ports/index.js");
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

},
"src/ports/index.js":function(module,exports,require){
'use strict';
// Inbound game port: dispatch(player, command), newGame(), snapshot(), legal(player), subscribe(listener).
// Outbound IO port: storage.load()/save(snapshot), events.publish(event)/subscribe(listener).
// Random source: () -> number in [0, 1).
function requireIO({storage, events}) {
  for (const [port, methods] of [[storage, ['load','save']], [events, ['publish','subscribe']]]) {
    if (!port || methods.some(method => typeof port[method] !== 'function')) {
      throw new TypeError('Invalid game IO adapter');
    }
  }
}
module.exports = {requireIO};

},
"src/adapters/browser-io.js":function(module,exports,require){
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

},
"src/adapters/computer.js":function(module,exports,require){
'use strict';
const {apply,legalMoves} = require("src/domain/game.js");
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

}};const cache={};function require(id){if(!cache[id]){const m={exports:{}};cache[id]=m;modules[id](m,m.exports,require)}return cache[id].exports}require("src/adapters/table-ui.js")})();
