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
