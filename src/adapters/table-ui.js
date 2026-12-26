'use strict';
const {rank,suit,red,top} = require('../domain/game');
const {createGameService} = require('../application/game-service');
const {createBrowserIO} = require('./browser-io');
const {createComputer} = require('./computer');
const io = createBrowserIO(window.AndroidStorage || window.localStorage);
const game = createGameService(io);
const computer = createComputer();
const $ = id => document.getElementById(id);
const suits = ['♣','♥','♦','♠'];
const ranks = ['','A','2','3','4','5','6','7','8','9','10','J','Q','K'];
let selected = null, timer = null, idle = 0;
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
  const sel = human ? selected : null;
  const stock = p.stock.length ? '<span class="card back"></span>' : '<span class="card empty">↻</span>';
  let html = '<div class="zones">';
  html += zoneButton(card(top(p.reserve)), 'Reserve '+p.reserve.length, human?'source':'none','reserve',null,matches(sel,{zone:'reserve'})?'selected':'');
  html += zoneButton(stock,'Stock '+p.stock.length,human?'stock':'none','stock');
  html += zoneButton(card(top(p.waste)),'Waste',human?'source':'none','waste',null,matches(sel,{zone:'waste'})?'selected':'');
  p.tableau.forEach((pile,index) => {
    const ref = {zone:'tableau',index};
    const legal = human && sel && game.legal(0).some(m => m.type==='move' && matches(m.source,sel) && matches(m.target,ref));
    html += zoneButton(card(top(pile)), 'Table '+(index+1),human?'table':'none','tableau',index, matches(sel,ref)?'selected':legal?'legal':'');
  });
  return html+'</div>';
}
function render() {
  const state = game.snapshot();
  $('opponent-board').innerHTML = renderSeat(state.players[1],false);
  $('player-board').innerHTML = renderSeat(state.players[0],true);
  $('opponent-count').textContent = state.players[1].reserve.length+' reserve cards';
  $('player-count').textContent = state.players[0].reserve.length+' reserve cards';
  $('foundations').innerHTML = state.foundations.map((f,index) => {
    const ref = {zone:'foundation',index};
    const legal = selected && game.legal(0).some(m => m.type==='move' && matches(m.source,selected) && matches(m.target,ref));
    return '<button class="zone-button '+(legal?'legal':'')+'" data-action="foundation" data-index="'+index+'" aria-label="Foundation '+(index+1)+'">'+card(top(f))+'</button>';
  }).join('');
  $('status').textContent = state.winner !== null ? (state.winner === 0 ? 'You won the game!' : 'Computer wins. Deal a new game to play again.') :
    selected ? 'Choose a highlighted destination, or select the card again to cancel.' : 'Select a card to move, or tap the stock to draw.';
}
function schedule() {
  clearTimeout(timer);
  if (game.snapshot().winner !== null || idle >= 120) return;
  timer = setTimeout(() => {
    const state = game.snapshot(), legal = game.legal(1);
    const cmd = computer.choose(state,legal);
    if (!cmd) return;
    idle = cmd.type === 'move' && cmd.target.zone === 'foundation' ? 0 : idle + 1;
    game.dispatch(1,cmd);
    schedule();
  }, 850);
}
game.subscribe(event => {
  if (event.type === 'dealt') { selected = null; idle = 0; computer.reset(); }
  if (event.player === 0) idle = 0;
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
    const move = selected && game.legal(0).find(m => m.type === 'move' && matches(m.source,selected) && matches(m.target,ref));
    if (move && submit(move)) return;
  }
  if (action === 'source' || action === 'table') {
    const p = game.snapshot().players[0];
    const pile = ref.zone === 'tableau' ? p.tableau[index] : p[ref.zone];
    selected = pile && pile.length && !matches(selected,ref) ? ref : null;
    render();
  }
});
const dialog = $('dialog');
function showRules() {
  $('dialog-content').innerHTML = '<h2>How to play</h2><p>Race the computer to clear all your cards. Both players build on the eight shared foundations.</p><ol><li>Tap a reserve, waste or table card, then a highlighted destination.</li><li>Foundations build up in the same suit from ace to king.</li><li>Your four table piles build down in alternating colors. Move one exposed card at a time.</li><li>Fill an empty table pile from your reserve first, then your waste if the reserve is empty.</li><li>Tap the stock to turn a card onto the waste. When the stock is empty, tap it to recycle the waste.</li></ol><p>Play continuously. The first player to clear every pile wins.</p>';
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
