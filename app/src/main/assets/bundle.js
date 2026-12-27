(function(){const modules={"src/adapters/table-ui.js":function(module,exports,require){
'use strict';
const {rank,suit,red,top} = require("src/domain/game.js");
const CardArt = require("mockups/cards.js");
const {nearestTarget} = require("mockups/drag.js");
const {createGameService} = require("src/application/game-service.js");
const {createBrowserIO} = require("src/adapters/browser-io.js");
const {createComputer} = require("src/adapters/computer.js");
const io = createBrowserIO(window.AndroidStorage || window.localStorage);
const game = createGameService(io);
const computer = createComputer();
const $ = id => document.getElementById(id);
const suits = ['♣','♥','♦','♠'];
const ranks = ['','A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const suitNames=['clubs','hearts','diamonds','spades'];
let selected = null, timer = null, thinking = false, computerBlocked = false, drag=null, suppressClickUntil=0;
const matches = (a,b) => a && b && a.zone === b.zone && a.index === b.index;
function card(id, extra = '') {
  if (id == null) return '<span class="card empty '+extra+'">·</span>';
  const r=ranks[rank(id)], s=['C','H','D','S'][suit(id)];
  return CardArt.pattern(s+r,extra);
}
function zoneButton(inner,label,action,zone,index,extra='') {
  return '<div class="zone"><button class="zone-button '+extra+'" data-action="'+action+'" data-zone="'+zone+'" '+(index == null?'':'data-index="'+index+'"')+' aria-label="'+label+'">'+inner+'</button><span class="label">'+label+'</span></div>';
}
function renderSeat(p, human) {
  const targetClass = zone => selected && game.legal(0).some(m=>m.type==='move' && matches(m.source,selected) && m.target.zone===zone) ? 'legal' : '';
  const state=game.snapshot(), showing=state.activePlayer===(human?0:1) && state.revealed!=null;
  const stock = showing ? card(state.revealed) : p.stock.length ? '<span class="card back"><span class="back-medallion">♠</span></span>' : '<span class="card empty">↻</span>';
  return '<div class="zones">'+
    zoneButton(stock,showing?'Revealed':'Stock '+p.stock.length,human?(showing?'source':'stock'):'none',showing?'revealed':'stock',null,showing && human && matches(selected,{zone:'revealed'})?'selected':'')+
    zoneButton(card(top(p.waste)),'Waste',human?'source':'load',human?'waste':'opponentWaste',null,human?(matches(selected,{zone:'waste'})?'selected':''):targetClass('opponentWaste'))+
    zoneButton(card(top(p.reserve)),'Reserve '+p.reserve.length,human?'source':'load',human?'reserve':'opponentReserve',null,human?(matches(selected,{zone:'reserve'})?'selected':''):targetClass('opponentReserve'))+'</div>';
}
function renderTable(pile,index) {
  const ref = {zone:'tableau',index};
  const legal = selected && game.legal(0).some(m=>m.type==='move' && matches(m.source,selected) && matches(m.target,ref));
  const cards=pile.length ? pile.map((id,i)=>{
    const topCard=i===pile.length-1;
    const art=card(id,topCard?'':'covered');
    return '<div class="fan-card" style="--i:'+i+';z-index:'+(i+1)+'">'+
      (topCard?'<button class="zone-button '+(matches(selected,ref)?'selected':legal?'legal':'')+'" data-action="table" data-zone="tableau" data-index="'+index+'" aria-label="Table '+(index+1)+', '+ranks[rank(id)]+' of '+suitNames[suit(id)]+'">'+art+'</button>':art)+'</div>';
  }).join('') : '<div class="fan-card"><button class="zone-button '+(legal?'legal':'')+'" data-action="table" data-zone="tableau" data-index="'+index+'" aria-label="Empty table '+(index+1)+'">'+card(null)+'</button></div>';
  return '<div class="fan" style="--gaps:'+Math.max(1,pile.length-1)+';--count:'+pile.length+'">'+cards+'</div>';
}
function render() {
  clearDrag();
  const state = game.snapshot();
  $('variant-name').textContent = state.variant === 'pagat' ? 'Pagat' : 'Mum’s variant';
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
  const can=game.legal(0);
  $('turn-actions').innerHTML=can.filter(m=>['discard','endTurn'].includes(m.type)).map(m=>
    '<button class="primary" data-action="'+m.type+'">'+(m.type==='discard'?'Discard and end turn':'End turn')+'</button>').join('');
  $('status').textContent = state.winner !== null ? (state.winner === 0 ? 'You won the game!' : 'Computer wins. Deal a new game to play again.') :
    selected ? 'Choose a highlighted destination, or select the card again to cancel.' :
    thinking ? 'Computer is playing…' : state.activePlayer===1 ? 'Computer’s turn' : 'Your turn. Move a card or tap the stock to reveal a card.';
}
function schedule() {
  clearTimeout(timer);
  thinking=false;
  const state=game.snapshot();
  if(state.winner!==null || state.activePlayer!==1) {render();return;}
  const cmd=computer.choose(state,game.legal(1));
  if(!cmd) {render();return;}
  thinking=true;render();
  timer=setTimeout(()=>{
    thinking=false;
    const before=game.snapshot().activePlayer;
    game.dispatch(1,cmd);
    if(game.snapshot().activePlayer!==before) computer.reset();
    schedule();
  },850);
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
  if(Date.now()<suppressClickUntil) {e.preventDefault();return;}
  const b = e.target.closest('[data-action]');
  if (!b || game.snapshot().winner !== null || game.snapshot().activePlayer!==0) return;
  const action = b.dataset.action, index = b.dataset.index == null ? undefined : Number(b.dataset.index);
  if (action === 'none') return;
  if (action==='discard' || action==='endTurn') {selected=null;submit({type:action});return;}
  if (action === 'stock') { selected = null; if (!submit({type:'draw'})) submit({type:'recycle'}); render(); return; }
  const ref = {zone:b.dataset.zone, ...(index === undefined ? {} : {index})};
  if (action === 'foundation' || action === 'table' || action === 'load') {
    if (action === 'foundation') { ref.zone = 'foundation'; ref.index = index; }
    const move = selected && game.legal(0).find(m=>m.type==='move' && matches(m.source,selected) && matches(m.target,ref));
    if (move && submit(move)) return;
  }
  if (action === 'source' || action === 'table') {
    const state = game.snapshot();
    const pile = ref.zone === 'tableau' ? state.tableau[index] : ref.zone==='revealed' ? (state.revealed==null?[]:[state.revealed]) : state.players[0][ref.zone];
    selected = pile && pile.length && !matches(selected,ref) ? ref : null;
    render();
  }
});
const dialog = $('dialog');
function showRules() {
  $('dialog-content').innerHTML = '<h2>How to play</h2><p>Race the computer to clear your cards. Both players can use all eight shared tables and foundations.</p><ol><li>Tap a reserve, waste or shared table card, then a highlighted destination.</li><li>Foundations build up in the same suit from ace to king. Each suit has two foundations.</li><li>Shared tables build down in alternating colors. Move one exposed card at a time. In Mum’s variant, you can play the top of your waste to a table, foundation, or the opponent’s reserve or waste. Loading requires the same suit and a rank one higher or lower.</li><li>Fill an empty table from your reserve first if it has cards.</li><li>Tap the stock to reveal a card. Play it legally or discard it to end your turn. When the stock is empty, tap it to recycle the waste if a recycle remains.</li></ol><p>Players alternate turns after a discard. The first player to clear their reserve, stock and waste wins.</p>';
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

// Dragging and tapping use the same legal moves from the game service.
function buttonRef(button) {
  if(button.dataset.action==='foundation') return {zone:'foundation',index:Number(button.dataset.index)};
  return {zone:button.dataset.zone,...(button.dataset.index===undefined?{}:{index:Number(button.dataset.index)})};
}
function clearDrag() {
  if(!drag) return;
  drag.targets?.forEach(t=>t.el.classList.remove('drop-available','drop-hover'));
  drag.el.classList.remove('drag-source');
  drag.ghost?.remove();
  document.body.classList.remove('is-dragging');
  drag=null;
}
document.addEventListener('pointerdown',e=>{
  const el=e.target.closest('[data-action]');
  if(game.snapshot().activePlayer!==0 || drag || e.button!==0 || !el || !['source','table'].includes(el.dataset.action)) return;
  const source=buttonRef(el), state=game.snapshot();
  const pile=source.zone==='tableau'?state.tableau[source.index]:source.zone==='revealed'?(state.revealed==null?[]:[state.revealed]):state.players[0][source.zone];
  if(!pile?.length) return;
  drag={id:e.pointerId,el,source,x:e.clientX,y:e.clientY,rect:el.getBoundingClientRect()};
});
document.addEventListener('pointermove',e=>{
  if(!drag || drag.id!==e.pointerId) return;
  if(!drag.ghost && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6) return;
  if(!drag.ghost) {
    const moves=game.legal(0).filter(m=>m.type==='move' && matches(m.source,drag.source));
    drag.targets=[];
    document.querySelectorAll('[data-action="foundation"], [data-action="table"], [data-action="load"]').forEach(el=>{
      const move=moves.find(m=>matches(m.target,buttonRef(el)));
      if(move) {drag.targets.push({el,move,rect:el.getBoundingClientRect()});el.classList.add('drop-available');}
    });
    const ghost=drag.el.cloneNode(true);
    ghost.removeAttribute('data-action');ghost.className='drag-ghost';
    ghost.setAttribute('aria-hidden','true');ghost.tabIndex=-1;
    Object.assign(ghost.style,{width:drag.rect.width+'px',height:drag.rect.height+'px'});
    document.body.appendChild(ghost);drag.ghost=ghost;
    drag.el.classList.add('drag-source');document.body.classList.add('is-dragging');
    document.documentElement.setPointerCapture(e.pointerId);
  }
  e.preventDefault();
  drag.ghost.style.left=(e.clientX-drag.x+drag.rect.left)+'px';
  drag.ghost.style.top=(e.clientY-drag.y+drag.rect.top)+'px';
  const hit=nearestTarget(e.clientX,e.clientY,drag.targets);
  drag.targets.forEach(t=>t.el.classList.toggle('drop-hover',t===hit));
},{passive:false});
document.addEventListener('pointerup',e=>{
  if(!drag || drag.id!==e.pointerId) return;
  if(!drag.ghost) {clearDrag();return;}
  const hit=nearestTarget(e.clientX,e.clientY,drag.targets);
  const ghost=drag.ghost, from=ghost.getBoundingClientRect(), to=hit?hit.rect:drag.rect;
  suppressClickUntil=Date.now()+350;drag.ghost=null;clearDrag();
  if(hit) submit(hit.move);
  const animation=ghost.animate([
    {transform:'translate(0,0)'},
    {transform:'translate('+(to.left-from.left)+'px,'+(to.top-from.top)+'px)'}
  ],{duration:150,easing:'ease-out'});
  animation.finished.then(()=>ghost.remove(),()=>ghost.remove());
});
document.addEventListener('pointercancel',clearDrag);
document.addEventListener('lostpointercapture',e=>{if(e.target===document.documentElement) clearDrag();});
document.addEventListener('keydown',e=>{if(e.key==='Escape') clearDrag();});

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

},
"mockups/cards.js":function(module,exports,require){
// Original vector card faces for the table and the design comparison.
window.CardArt = (() => {
  const names={C:'Clubs',D:'Diamonds',H:'Hearts',S:'Spades'};
  const symbols={C:'club',D:'diamond',H:'heart',S:'spade'};
  const value=r=>({A:1,J:11,Q:12,K:13}[r] || Number(r));
  const icon=s=>'<svg aria-hidden="true" viewBox="0 0 32 32"><use href="#'+symbols[s]+'"/></svg>';
  const positions={
    1:[[50,50]],2:[[50,30],[50,70]],3:[[50,30],[50,50],[50,70]],
    4:[[29,30],[71,30],[29,70],[71,70]],5:[[29,30],[71,30],[50,50],[29,70],[71,70]],
    6:[[29,29],[71,29],[29,50],[71,50],[29,71],[71,71]],
    7:[[29,29],[71,29],[50,40],[29,50],[71,50],[29,71],[71,71]],
    8:[[29,29],[71,29],[50,40],[29,50],[71,50],[50,60],[29,71],[71,71]],
    9:[[29,28],[71,28],[29,39],[71,39],[50,50],[29,61],[71,61],[29,72],[71,72]],
    10:[[29,28],[71,28],[50,34],[29,39],[71,39],[29,61],[71,61],[50,66],[29,72],[71,72]]
  };
  function portrait(s,r) {
    const royal=r==='K', queen=r==='Q';
    const crown=royal ? 'M12 15 10 5 19 10 25 2 31 10 40 5 38 15z' :
      queen ? 'M13 15 13 7 19 12 25 5 31 12 37 7 37 15z' : 'M12 15 15 6 25 3 37 8 39 15z';
    const half = '<g><path d="M5 34 12 23 20 21 30 21 39 24 46 34z" fill="currentColor" stroke="#765e37"/>'+
      '<path d="M12 32 18 23 23 26 26 32 33 23 39 32" fill="none" stroke="#ead4a0" stroke-width="2"/>'+
      '<path d="M17 17c-2 6 0 12 7 15 7-2 11-8 9-15z" fill="#e8cca0" stroke="#765e37" stroke-width="1.2"/>'+
      '<path d="M17 19 15 24 17 29 20 26m13-7 3 6-4 4" fill="#9d7844" stroke="#765e37"/>'+
      '<path d="M21 21h3m4 0h3m-5 1-2 4 3 1m-5 2 5 1" stroke="#765e37" fill="none" stroke-width="1"/>'+
      '<path d="'+crown+'" fill="#c2a262" stroke="#765e37" stroke-width="1.2"/>'+
      '<path d="M13 16h25v3H13z" fill="#a28347"/><path d="M24 10l2 3-2 2-2-2z" fill="currentColor"/>'+
      '</g>';
    return '<span class="court"><svg viewBox="0 0 50 70" aria-hidden="true">'+half+
      '<g transform="rotate(180 25 35)">'+half+'</g>'+
      '<path d="M25 31l4 4-4 4-4-4z" fill="#f2dfaa" stroke="#765e37"/>'+
      '</svg></span>';
  }
  function face(code,extra='',action='') {
    if(!code) return '<div class="card empty" aria-label="Empty pile">·</div>';
    const s=code[0], r=code.slice(1), n=value(r);
    const index='<span class="index">'+r+icon(s)+'</span>';
    let center=n>10 ? portrait(s,r) : '<span class="pips">'+(positions[n]||[]).map(([x,y])=>
      '<span class="pip" style="left:'+x+'%;top:'+y+'%">'+icon(s)+'</span>').join('')+'</span>';
    const content=index+center+'<span class="index reverse">'+r+icon(s)+'</span>';
    const cls='card '+(['D','H'].includes(s)?'red ':'')+extra;
    const label=r+' of '+names[s];
    return action ? '<button class="'+cls+'" data-action="'+action+'" aria-label="'+label+'">'+content+'</button>' :
      '<div class="'+cls+'" role="img" aria-label="'+label+'">'+content+'</div>';
  }
  function pattern(code,extra='',action='') {
    if(!code) return '<div class="card empty" aria-label="Empty pile">·</div>';
    const s=code[0], r=code.slice(1), label=r+' of '+names[s];
    if(['J','Q','K'].includes(r)) return face(code,extra,action);
    const cls='card pattern-face '+(['D','H'].includes(s)?'red ':'')+extra;
    const art=window.CrapetteCardImages?.[code];
    const image=art ? '<span class="face-art" data-card="'+code+'" aria-hidden="true">'+art+'</span>' :
      '<img class="face-art" data-card="'+code+'" src="english-pattern/'+code+'.svg" alt="" draggable="false">';
    const content=image+'<span class="pattern-index" aria-hidden="true">'+r+icon(s)+'</span>';
    return action ? '<button class="'+cls+'" data-action="'+action+'" aria-label="'+label+'">'+content+'</button>' :
      '<div class="'+cls+'" role="img" aria-label="'+label+'">'+content+'</div>';
  }
  return {face,pattern};
})();

if(typeof module==='object' && module.exports) module.exports=window.CardArt;

},
"mockups/drag.js":function(module,exports,require){
(function(root,factory){
  const api=factory();
  if(typeof module==='object' && module.exports) module.exports=api;
  else root.CardDrag=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  // Prefer the closest card center among rectangles within the snap margin.
  function nearestTarget(x,y,targets,margin=18) {
    let best=null, distance=Infinity;
    for(const target of targets) {
      const r=target.rect;
      if(x<r.left-margin || x>r.right+margin || y<r.top-margin || y>r.bottom+margin) continue;
      const d=(x-(r.left+r.right)/2)**2+(y-(r.top+r.bottom)/2)**2;
      if(d<distance) {best=target;distance=d;}
    }
    return best;
  }
  return {nearestTarget};
});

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

}};const cache={};function require(id){if(!cache[id]){const m={exports:{}};cache[id]=m;modules[id](m,m.exports,require)}return cache[id].exports}require("src/adapters/table-ui.js")})();
