const test=require('node:test');
const assert=require('node:assert/strict');
const {deal,migrate,rank,suit,red,legalMoves,apply}=require('../src/domain/game');
const {seededRandom}=require('./adapters/memory');
function position(variant='mum') {
  const s=deal(seededRandom(42),variant);
  s.activePlayer=0;
  s.players=[{reserve:[11],stock:[10,9],waste:[]},{reserve:[25],stock:[24],waste:[]}];
  s.tableau=Array.from({length:8},()=>[7]);
  s.foundations=Array.from({length:8},()=>[]);
  return s;
}
const move=(zone,target,index)=>({type:'move',source:{zone},target:{zone:target,...(index==null?{}:{index})}});
test('deal has two decks, eight houses and the lower reserve starts',()=>{
  const s=deal(seededRandom(42));
  assert.equal(s.foundations.length,8);assert.equal(s.tableau.length,8);
  for(const p of s.players) {assert.equal(p.reserve.length,13);assert.equal(p.stock.length,35);assert.equal(p.waste.length,0);}
  const a=rank(s.players[0].reserve.at(-1)), b=rank(s.players[1].reserve.at(-1));
  if(a!==b) assert.equal(s.activePlayer,a<b?0:1);
});
test('revealing does not discard or hand over; discard ends the turn',()=>{
  const s=position();
  const drawn=apply(s,0,{type:'draw'});
  assert.equal(drawn.revealed,9);assert.deepEqual(drawn.players[0].waste,[]);
  assert.equal(drawn.activePlayer,0);
  assert.equal(apply(drawn,0,{type:'draw'}),null);
  assert.equal(apply(drawn,1,{type:'draw'}),null);
  const next=apply(drawn,0,{type:'discard'});
  assert.equal(next.activePlayer,1);assert.equal(next.revealed,null);
  assert.deepEqual(next.players[0].waste,[9]);
  assert.equal(apply(next,0,{type:'draw'}),null);
  assert.ok(legalMoves(next,1).length);
});
test('revealed stock can be played and the turn continues',()=>{
  const s=position();s.players[0].stock=[0];
  const drawn=apply(s,0,{type:'draw'});
  assert.ok(!legalMoves(drawn,0).some(m=>m.type==='discard'));
  const next=apply(drawn,0,move('revealed','foundation',0));
  assert.deepEqual(next.foundations[0],[0]);assert.equal(next.activePlayer,0);assert.equal(next.revealed,null);
});
test('foundation priority precedes other moves and drawing',()=>{
  const s=position();s.players[0].reserve=[0];s.players[0].waste=[13];
  assert.deepEqual(legalMoves(s,0).map(m=>m.source.zone),['reserve','reserve']);
  assert.equal(apply(s,0,{type:'draw'}),null);
});
test('empty houses prioritize reserve',()=>{
  const s=position();s.tableau[0]=[];s.players[0].waste=[5];
  const moves=legalMoves(s,0).filter(m=>m.target?.zone==='tableau' && m.target.index===0);
  assert.ok(moves.length);assert.ok(moves.every(m=>m.source.zone==='reserve'));
  assert.equal(apply(s,0,{type:'draw'}),null);
});
test('Mum permits top waste to each legal destination; Pagat forbids it',()=>{
  for(const target of [{zone:'tableau',index:0},{zone:'foundation',index:0},{zone:'opponentReserve'},{zone:'opponentWaste'}]) {
    const s=position();s.players[0].waste=[12,4];s.tableau[0]=[70];
    s.players[1].reserve=[57];s.players[1].waste=[55];
    if(target.zone==='foundation') s.foundations[0]=[0,1,2,3];
    const cmd={type:'move',source:{zone:'waste'},target};
    const next=apply(s,0,cmd);assert.ok(next,target.zone);assert.deepEqual(next.players[0].waste,[12]);
    s.variant='pagat';assert.equal(apply(s,0,cmd),null);
  }
});
test('invalid suit and rank placements leave state unchanged',()=>{
  const s=position(), before=JSON.stringify(s);
  assert.equal(apply(s,0,move('reserve','opponentReserve')),null);
  assert.equal(JSON.stringify(s),before);
});
test('Mum recycles once per player, preserving order; Pagat is unlimited',()=>{
  const s=position();s.players[0].stock=[];s.players[0].waste=[5,6];
  const next=apply(s,0,{type:'recycle'});
  assert.deepEqual(next.players[0].stock,[6,5]);assert.deepEqual(next.recycleCounts,[1,0]);
  next.players[0].stock=[];next.players[0].waste=[5];
  assert.equal(apply(next,0,{type:'recycle'}),null);
  assert.equal(apply(next,0,{type:'endTurn'}).activePlayer,1);
  next.variant='pagat';assert.ok(apply(next,0,{type:'recycle'}));
});
test('victory depends only on personal piles, even with owned cards on tableau',()=>{
  const s=position();s.players[0]={reserve:[0],stock:[],waste:[]};
  s.tableau[0]=[4];
  const next=apply(s,0,move('reserve','foundation',0));
  assert.equal(next.winner,0);
});
test('migrate legacy saves with turn and recycle state',()=>{
  const s=position();delete s.activePlayer;delete s.revealed;delete s.recycleCounts;
  const next=migrate(s);assert.equal(next.activePlayer,0);assert.equal(next.revealed,null);
  assert.deepEqual(next.recycleCounts,[0,0]);
});
