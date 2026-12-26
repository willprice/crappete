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
  return selected==='reserve' ? state.player.reserve : state.houses[Number(selected.slice(1))].at(-1);
}
function personal(id,seat,human) {
  const code=seat.reserve;
  const canTarget=selected && !human && canLoad(sourceCode(),code);
  const reserve=human && code ? face(code,'selectable '+(selected==='reserve'?'selected':''),'select:reserve') :
    face(code,canTarget?'target':'',canTarget?'load:reserve':'');
  const wasteTarget=selected && !human && canLoad(sourceCode(),seat.waste);
  const waste=face(seat.waste,wasteTarget?'target':'',wasteTarget?'load:waste':'');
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
  $('hint').textContent=selected ? 'Choose a highlighted destination to move '+sourceCode()+' in this preview.' : 'Select an exposed tableau card or your reserve to preview available destinations.';
  $('clear').hidden=!selected;
}
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-action]');
  if(!button) return;
  const [action,arg]=button.dataset.action.split(':');
  if(action==='select') selected=selected===arg?null:arg;
  else if(action==='house') {
    const index=Number(arg), key='h'+index;
    if(selected && selected!==key && canHouse(sourceCode(),index)) {
      const c=take(); state.houses[index].push(c); selected=null;
    } else selected=selected===key?null:key;
  } else if(action==='foundation' && selected && canFoundation(sourceCode(),Number(arg))) {
    state.foundations[Number(arg)][1]++; take(); selected=null;
  } else if(action==='load' && selected && canLoad(sourceCode(),state.opponent[arg])) {
    state.opponent[arg]=take(); selected=null;
  }
  render();
});
function take() {
  if(selected==='reserve') {const c=state.player.reserve;state.player.reserve=null;return c;}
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
