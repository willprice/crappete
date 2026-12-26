'use strict';
const suits = {C:'club',D:'diamond',H:'heart',S:'spade'};
const suitNames = {C:'Clubs',D:'Diamonds',H:'Hearts',S:'Spades'};
const rankValue = r => ({A:1,J:11,Q:12,K:13}[r] || Number(r));
const suitIcon = s => '<svg aria-hidden="true" viewBox="0 0 32 32"><use href="#'+suits[s]+'"/></svg>';
const pipPositions = {
  1:[[50,50]],2:[[50,26],[50,74]],3:[[50,26],[50,50],[50,74]],
  4:[[29,26],[71,26],[29,74],[71,74]],
  5:[[29,26],[71,26],[50,50],[29,74],[71,74]],
  6:[[29,24],[71,24],[29,50],[71,50],[29,76],[71,76]],
  7:[[29,24],[71,24],[50,37],[29,50],[71,50],[29,76],[71,76]],
  8:[[29,24],[71,24],[50,37],[29,50],[71,50],[50,63],[29,76],[71,76]],
  9:[[29,23],[71,23],[29,41],[71,41],[50,50],[29,59],[71,59],[29,77],[71,77]],
  10:[[29,23],[71,23],[50,32],[29,41],[71,41],[29,59],[71,59],[50,68],[29,77],[71,77]]
};
function court(s) {
  return '<span class="court"><svg viewBox="0 0 50 64" aria-hidden="true">'+
    '<path d="M9 14 7 4l10 6 8-9 8 9 10-6-2 10z" fill="#b19453" stroke="#72582e" stroke-width="1.5"/>'+
    '<path d="M10 16h30v4H10z" fill="#ab8846"/>'+
    '<path d="M17 21c-6 6-4 15 1 20l-9 16 16 6 16-6-9-16c5-5 7-14 1-20z" fill="#b59b65" stroke="#735b35" stroke-width="1.4"/>'+
    '<path d="M20 23c-4 8-2 15 5 18 7-3 9-10 5-18z" fill="#f0dab0" stroke="#735b35"/>'+
    '<path d="M14 45l11 13 11-13m-20 9 9 6 9-6" fill="none" stroke="#735b35" stroke-width="1.5"/>'+
    '<path d="M25 43l5 6-5 6-5-6z" fill="currentColor"/>'+
    '</svg></span>';
}
function face(code, extra='', action='') {
  if (!code) return '<div class="card empty" aria-label="Empty pile">·</div>';
  const s=code[0], r=code.slice(1), value=rankValue(r);
  let body='<span class="index">'+r+suitIcon(s)+'</span>';
  if(value>10) body+=court(s);
  else body+=(pipPositions[value]||[]).map(([x,y])=>'<span class="pip" style="left:'+x+'%;top:'+y+'%">'+suitIcon(s)+'</span>').join('');
  const cls='card '+(['D','H'].includes(s)?'red ':'')+extra;
  const name=r+' of '+suitNames[s];
  return action ? '<button class="'+cls+'" data-action="'+action+'" aria-label="'+name+'">'+body+'</button>' :
    '<div class="'+cls+'" role="img" aria-label="'+name+'">'+body+'</div>';
}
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
