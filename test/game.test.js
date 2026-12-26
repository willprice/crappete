const test = require('node:test');
const assert = require('node:assert/strict');
const {deal,migrate,rank,suit,red,legalMoves,apply} = require('../src/domain/game');
const {seededRandom} = require('./adapters/memory');
test('deal has two complete decks and eight shared tables', () => {
  const s = deal(seededRandom(42));
  assert.equal(s.foundations.length,8); assert.equal(s.tableau.length,8);
  for (const [i,p] of s.players.entries()) {
    assert.equal(p.reserve.length,13); assert.equal(p.stock.length,35);
    const cards = [...p.reserve,...p.stock,...p.waste,...s.tableau.flat().filter(c=>Math.floor(c/52)===i)];
    assert.equal(new Set(cards).size,52);
  }
});
test('draw and recycle preserve stock order', () => {
  let s = deal(seededRandom(2));
  const original = s.players[0].stock.slice();
  for(let i=0;i<35;i++) s = apply(s,0,{type:'draw'});
  assert.deepEqual(s.players[0].waste,original.slice().reverse());
  s = apply(s,0,{type:'recycle'});
  assert.deepEqual(s.players[0].stock,original);
});
test('illegal commands do not mutate state', () => {
  const s = deal(seededRandom(3)), before = JSON.stringify(s);
  assert.equal(apply(s,0,{type:'move',source:{zone:'reserve'},target:{zone:'foundation',index:100}}),null);
  assert.equal(JSON.stringify(s),before);
});
test('foundation follows suit and rank; last card wins', () => {
  const s = deal(seededRandom(4));
  s.players[0] = {reserve:[12],stock:[],waste:[]};
  s.tableau = Array.from({length:8},()=>[]);
  s.foundations[0] = Array.from({length:12},(_,i)=>i+52);
  const move = legalMoves(s,0).find(m=>m.target?.zone==='foundation' && m.target.index===0);
  assert.ok(move); assert.equal(apply(s,0,move).winner,0); assert.equal(s.winner,null);
});
test('both players can build on and move shared tableau cards', () => {
  const s = deal(seededRandom(5));
  s.players[0].reserve = [4];
  s.tableau[0] = [70]; // six of hearts from the other deck
  const m = legalMoves(s,0).find(m=>m.source?.zone==='reserve' && m.target?.zone==='tableau' && m.target.index===0);
  assert.ok(m); assert.equal(rank(70),rank(4)+1); assert.notEqual(red(70),red(4));
  const next=apply(s,0,m);
  assert.equal(next.tableau[0].at(-1),4);
  assert.ok(legalMoves(next,1).some(m=>m.source?.zone==='tableau' && m.source.index===0 && m.target?.zone==='foundation') === false);
  next.foundations[0]=[0,1,2,3];
  assert.ok(legalMoves(next,1).some(m=>m.source?.zone==='tableau' && m.source.index===0 && m.target?.zone==='foundation'));
});
test('empty tableau prioritizes reserve over waste', () => {
  const s = deal(seededRandom(6));
  s.tableau[0] = []; s.players[0].waste = [20];
  const moves = legalMoves(s,0).filter(m=>m.target?.zone==='tableau' && m.target.index===0);
  assert.ok(moves.some(m=>m.source.zone==='reserve'));
  assert.ok(moves.every(m=>m.source.zone==='reserve'));
});
test('foundations are assigned two per suit and old saves migrate', () => {
  const s=deal(seededRandom(8));
  const old={version:1,players:s.players.map((p,i)=>({...p,tableau:s.tableau.slice(i*4,i*4+4)})),
    foundations:[[26],[0],[52],[],[],[],[],[]],winner:null,revision:3};
  const next=migrate(old);
  assert.equal(next.version,2); assert.equal(next.tableau.length,8);
  assert.deepEqual(next.foundations[4],[26]);
  assert.equal(suit(next.foundations[0][0]),0); assert.deepEqual(next.foundations[1],[52]);
});
test('a card played by the other player can complete its owner’s game', () => {
  const s=deal(seededRandom(10));
  s.players[0]={reserve:[],stock:[],waste:[]};
  s.tableau=Array.from({length:8},()=>[]);
  s.tableau[0]=[0];
  const move=legalMoves(s,1).find(m=>m.source?.zone==='tableau' && m.target?.zone==='foundation');
  assert.ok(move);
  assert.equal(apply(s,1,move).winner,0);
});

test('Mum’s variant allows the top waste card to play to each legal destination', () => {
  for (const player of [0,1]) {
    const s=deal(seededRandom(11),'mum');
    const own=s.players[player], opponent=s.players[1-player];
    own.waste=[12,4]; // five of clubs on top
    s.tableau[0]=[70]; // six of hearts
    s.foundations[0]=[0,1,2,3];
    opponent.reserve=[57]; // six of clubs
    opponent.waste=[55]; // four of clubs
    for (const target of [{zone:'tableau',index:0},{zone:'foundation',index:0},
      {zone:'opponentReserve'},{zone:'opponentWaste'}]) {
      const move={type:'move',source:{zone:'waste'},target};
      assert.ok(legalMoves(s,player).some(m=>JSON.stringify(m)===JSON.stringify(move)),target.zone);
      const next=apply(s,player,move);
      assert.deepEqual(next.players[player].waste,[12]);
      const pile=target.zone==='tableau'?next.tableau[0]:target.zone==='foundation'?next.foundations[0]:
        next.players[1-player][target.zone==='opponentReserve'?'reserve':'waste'];
      assert.equal(pile.at(-1),4);
      assert.deepEqual(own.waste,[12,4]);
    }
  }
});
test('Pagat forbids direct waste play and loading still requires adjacent ranks in suit', () => {
  const s=deal(seededRandom(12),'pagat');
  s.players[0].waste=[4]; s.players[1].reserve=[5]; s.players[1].waste=[18];
  s.tableau[0]=[18]; s.foundations[0]=[0,1,2,3];
  assert.ok(!legalMoves(s,0).some(m=>m.source?.zone==='waste'));
  s.variant='mum';
  const moves=legalMoves(s,0).filter(m=>m.source?.zone==='waste');
  assert.ok(moves.some(m=>m.target.zone==='opponentReserve'));
  assert.ok(!moves.some(m=>m.target.zone==='opponentWaste'));
  assert.equal(apply(s,0,{type:'move',source:{zone:'waste'},target:{zone:'opponentWaste'}}),null);
});
