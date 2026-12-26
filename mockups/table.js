'use strict';
const suits = {C:'club',D:'diamond',H:'heart',S:'spade'};
const suitNames = {C:'Clubs',D:'Diamonds',H:'Hearts',S:'Spades'};
const rankValue = r => ({A:1,J:11,Q:12,K:13}[r] || Number(r));
const suitIcon = s => '<svg aria-hidden="true" viewBox="0 0 32 32"><use href="#'+suits[s]+'"/></svg>';
const requestedDeck = new URLSearchParams(location.search).get('deck');
const deck = ['english','victorian','french','minimal'].includes(requestedDeck) ? requestedDeck : 'pattern';
const face = deck === 'pattern' ? CardArt.pattern : CardArt.face;
function back() {
  return '<div class="card back" role="img" aria-label="Face-down stock"><span class="back-medallion">'+suitIcon('S')+'</span></div>';
}
function empty(s) {
  return '<div class="card empty" aria-label="Empty '+suitNames[s]+' foundation"><span class="empty-ace">A</span>'+suitIcon(s)+'</div>';
}
const initial = () => ({
  houses:[
    ['SK','HQ','CJ','D10'],['C9','H8','S7'],['D6','C5','H4'],['SJ','H10','C9','D8','C7'],
    ['HK','SQ','DJ'],['C10','D9','S8','H7'],['C6','D5'],['CQ','HJ','S10']
  ],
  foundations:[['C',6],['C',3],['D',4],['D',2],['H',5],['H',1],['S',7],['S',4]],
  player:{reserve:'D7',waste:'CJ'},
  opponent:{reserve:'H9',waste:'S3'}
});
let state=initial(), selected=null;
const $=id=>document.getElementById(id);
function canFoundation(code,index) {
  const [s,n]=state.foundations[index];
  return code[0]===s && rankValue(code.slice(1))===n+1;
}
function canHouse(code,index) {
  const pile=state.houses[index];
  if(!pile.length) return true;
  const other=pile.at(-1);
  return rankValue(code.slice(1))+1===rankValue(other.slice(1)) &&
    ['D','H'].includes(code[0])!==['D','H'].includes(other[0]);
}
function canLoad(code,other) {
  return code[0]===other[0] && Math.abs(rankValue(code.slice(1))-rankValue(other.slice(1)))===1;
}
function sourceCode() {
  if(!selected) return null;
  return selected==='reserve' ? state.player.reserve : selected==='waste' ? state.player.waste : state.houses[Number(selected.slice(1))].at(-1);
}
function personal(id,seat,human) {
  const code=seat.reserve;
  const canTarget=selected && !human && canLoad(sourceCode(),code);
  const reserve=human && code ? face(code,'selectable '+(selected==='reserve'?'selected':''),'select:reserve') :
    face(code,canTarget?'target':'',canTarget?'load:reserve':'');
  const wasteTarget=selected && !human && canLoad(sourceCode(),seat.waste);
  const waste=human && seat.waste ?
    face(seat.waste,'selectable '+(selected==='waste'?'selected':''),'select:waste') :
    face(seat.waste,wasteTarget?'target':'',wasteTarget?'load:waste':'');
  $(id).innerHTML=[
    ['Stock',back()],['Waste',waste],['Reserve',reserve]
  ].map(([label,content])=>'<div class="personal-slot">'+content+'<span class="card-label">'+label+'</span></div>').join('');
}
function renderHouse(index) {
  const pile=state.houses[index], key='h'+index, code=sourceCode();
  const emptyTarget=selected && selected!==key && !pile.length;
  const fan=!pile.length ? '<button class="card empty '+(emptyTarget?'target':'')+'" data-action="house:'+index+'" aria-label="Empty table '+(index+1)+'">·</button>' : pile.map((c,i)=>{
    const top=i===pile.length-1;
    const target=top && selected && selected!==key && canHouse(code,index);
    const classes=top ? (target?'target':selected===key?'selected':'selectable') : 'covered';
    const markup=face(c,classes,top?'house:'+index:'');
    return markup.replace('class="card ','style="--i:'+i+';z-index:'+(i+1)+'" class="card ');
  }).join('');
  return '<div class="house"><div class="fan" style="--count:'+Math.max(1,pile.length)+';--gaps:'+Math.max(1,pile.length-1)+'">'+fan+'</div><span class="house-name">H'+(index+1)+' · '+pile.length+' cards</span></div>';
}
function render() {
  personal('opponent',state.opponent,false);
  personal('player',state.player,true);
  $('left').innerHTML=[0,1,2,3].map(renderHouse).join('');
  $('right').innerHTML=[4,5,6,7].map(renderHouse).join('');
  $('foundations').innerHTML=state.foundations.map(([s,n],i)=>{
    const target=selected && canFoundation(sourceCode(),i);
    if(!n && !target) return empty(s);
    const r=({1:'A',11:'J',12:'Q',13:'K'}[n] || n);
    return face(s+r,target?'target':'',target?'foundation:'+i:'');
  }).join('');
  $('hint').textContent=selected ? 'Choose a highlighted destination to move '+sourceCode()+' in this preview.' : 'Drag an exposed card, your reserve or your waste to a valid destination, or select it to move by clicking.';
  $('clear').hidden=!selected;
}
function moveTo(action,arg) {
  if(!selected) return false;
  if(action==='house' && selected!=='h'+arg && canHouse(sourceCode(),Number(arg))) {
    const c=take(); state.houses[Number(arg)].push(c);
  } else if(action==='foundation' && canFoundation(sourceCode(),Number(arg))) {
    state.foundations[Number(arg)][1]++; take();
  } else if(action==='load' && canLoad(sourceCode(),state.opponent[arg])) {
    state.opponent[arg]=take();
  } else return false;
  selected=null;
  return true;
}
document.addEventListener('click',e=>{
  if(Date.now()<suppressClickUntil) {e.preventDefault();return;}
  const button=e.target.closest('[data-action]');
  if(!button) return;
  const [action,arg]=button.dataset.action.split(':');
  if(action==='select') selected=selected===arg?null:arg;
  else if(!moveTo(action,arg) && action==='house') {
    const key='h'+arg;
    selected=selected===key?null:key;
  }
  render();
});
function take() {
  if(selected==='reserve') {const c=state.player.reserve;state.player.reserve=null;return c;}
  if(selected==='waste') {const c=state.player.waste;state.player.waste=null;return c;}
  return state.houses[Number(selected.slice(1))].pop();
}
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{
  $('stage').dataset.size=b.dataset.view;
  document.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
}));
$('reset').onclick=()=>{state=initial();selected=null;render();};
$('clear').onclick=()=>{selected=null;render();};
render();

if (new URLSearchParams(location.search).get('view') === 'tablet') {
  document.querySelector('[data-view=tablet]').click();
}

document.body.dataset.deck=deck;

// Pointer events support mouse, pen and touch. Keep the table in place while dragging.
let drag=null, suppressClickUntil=0;
function dragTargets(source) {
  const code=source==='reserve'?state.player.reserve:source==='waste'?state.player.waste:state.houses[Number(source.slice(1))].at(-1);
  const targets=[];
  function add(el,action,arg) {
    if(el) targets.push({el,action,arg,rect:el.getBoundingClientRect()});
  }
  document.querySelectorAll('.fan').forEach((fan,i)=>{
    if(source!=='h'+i && canHouse(code,i)) add(fan.lastElementChild,'house',String(i));
  });
  Array.from($('foundations').children).forEach((el,i)=>{
    if(canFoundation(code,i)) add(el,'foundation',String(i));
  });
  const slots=$('opponent').querySelectorAll('.personal-slot');
  for(const [i,key] of [[1,'waste'],[2,'reserve']]) {
    if(canLoad(code,state.opponent[key])) add(slots[i].querySelector('.card'),'load',key);
  }
  return targets;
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
  if(drag || e.button!==0) return;
  const el=e.target.closest('button[data-action]');
  if(!el || el.classList.contains('empty')) return;
  const [action,arg]=el.dataset.action.split(':');
  const source=action==='select' && ['reserve','waste'].includes(arg)?arg:action==='house'?'h'+arg:null;
  if(!source) return;
  drag={id:e.pointerId,el,source,x:e.clientX,y:e.clientY,rect:el.getBoundingClientRect(),ghost:null};
});
document.addEventListener('pointermove',e=>{
  if(!drag || drag.id!==e.pointerId) return;
  if(!drag.ghost && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6) return;
  if(!drag.ghost) {
    drag.targets=dragTargets(drag.source);
    drag.targets.forEach(t=>t.el.classList.add('drop-available'));
    const ghost=drag.el.cloneNode(true);
    ghost.removeAttribute('data-action'); ghost.removeAttribute('style');
    ghost.classList.add('drag-ghost'); ghost.setAttribute('aria-hidden','true'); ghost.tabIndex=-1;
    Object.assign(ghost.style,{width:drag.rect.width+'px',height:drag.rect.height+'px'});
    document.body.appendChild(ghost); drag.ghost=ghost;
    drag.el.classList.add('drag-source'); document.body.classList.add('is-dragging');
    document.documentElement.setPointerCapture(e.pointerId);
  }
  e.preventDefault();
  drag.ghost.style.left=(e.clientX-(drag.x-drag.rect.left))+'px';
  drag.ghost.style.top=(e.clientY-(drag.y-drag.rect.top))+'px';
  const hit=CardDrag.nearestTarget(e.clientX,e.clientY,drag.targets);
  drag.targets.forEach(t=>t.el.classList.toggle('drop-hover',t===hit));
}, {passive:false});
document.addEventListener('pointerup',e=>{
  if(!drag || drag.id!==e.pointerId) return;
  if(!drag.ghost) {clearDrag();return;}
  const hit=CardDrag.nearestTarget(e.clientX,e.clientY,drag.targets);
  const source=drag.source, ghost=drag.ghost;
  const from=ghost.getBoundingClientRect(), to=hit?hit.rect:drag.rect;
  suppressClickUntil=Date.now()+350;
  // Keep the floating card visible while it settles onto the destination.
  drag.ghost=null;
  clearDrag();
  if(hit) {selected=source;moveTo(hit.action,hit.arg);render();}
  const animation=ghost.animate([
    {transform:'translate(0,0) rotate(-2deg)'},
    {transform:'translate('+(to.left-from.left)+'px,'+(to.top-from.top)+'px) rotate(0deg)'}
  ],{duration:150,easing:'ease-out'});
  animation.finished.then(()=>ghost.remove(),()=>ghost.remove());
});
document.addEventListener('pointercancel',clearDrag);
document.addEventListener('lostpointercapture',e=>{if(e.target===document.documentElement) clearDrag();});
document.addEventListener('keydown',e=>{if(e.key==='Escape') clearDrag();});
