const test = require('node:test');
const assert = require('node:assert/strict');
const {deal,rank,suit,red,legalMoves,apply} = require('../src/domain/game');
const {seededRandom} = require('./adapters/memory');
test('deal has two complete decks and correct pile sizes', () => {
  const s = deal(seededRandom(42));
  assert.equal(s.foundations.length,8);
  for (const [i,p] of s.players.entries()) {
    assert.equal(p.reserve.length,13); assert.equal(p.stock.length,35);
    assert.deepEqual(p.tableau.map(t=>t.length),[1,1,1,1]);
    const cards = [...p.reserve,...p.stock,...p.waste,...p.tableau.flat()];
    assert.equal(new Set(cards).size,52);
    assert.ok(cards.every(c=>Math.floor(c/52)===i));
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
  s.players[0] = {reserve:[12],stock:[],waste:[],tableau:[[],[],[],[]]};
  s.foundations[0] = Array.from({length:12},(_,i)=>i+52);
  const move = legalMoves(s,0).find(m=>m.target?.zone==='foundation' && m.target.index===0);
  assert.ok(move); assert.equal(apply(s,0,move).winner,0);
  assert.equal(s.winner,null);
});
test('tableau builds down in alternating colors', () => {
  const s = deal(seededRandom(5));
  s.players[0].reserve = [4]; // five of clubs
  s.players[0].tableau[0] = [18]; // six of hearts
  const m = legalMoves(s,0).find(m=>m.source?.zone==='reserve' && m.target?.zone==='tableau' && m.target.index===0);
  assert.ok(m); assert.equal(rank(18),rank(4)+1); assert.notEqual(red(18),red(4));
  assert.equal(apply(s,0,m).players[0].tableau[0].at(-1),4);
  s.players[0].tableau[0] = [5];
  assert.ok(!legalMoves(s,0).some(m=>m.source?.zone==='reserve' && m.target?.zone==='tableau' && m.target.index===0));
});
test('empty tableau prioritizes reserve over waste', () => {
  const s = deal(seededRandom(6));
  s.players[0].tableau[0] = []; s.players[0].waste = [20];
  const moves = legalMoves(s,0).filter(m=>m.target?.zone==='tableau' && m.target.index===0);
  assert.ok(moves.some(m=>m.source.zone==='reserve'));
  assert.ok(moves.every(m=>m.source.zone==='reserve'));
});
