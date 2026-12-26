const test = require('node:test');
const assert = require('node:assert/strict');
const {deal,legalMoves,apply} = require('../src/domain/game');
const {createComputer} = require('../src/adapters/computer');
const {seededRandom} = require('./adapters/memory');
function blocked() {
  const s = deal(seededRandom(1));
  s.players[1] = {reserve:[64],stock:[64,77],waste:[]};
  s.tableau=Array.from({length:8},()=>[64]);
  return s;
}
test('computer stops when the stock cycle contains no legal move', () => {
  const s=blocked(), ai=createComputer();
  assert.equal(ai.choose(s,legalMoves(s,1)),null);
});
test('computer turns stock only when a playable card can be reached', () => {
  let s=blocked(); s.players[1].stock=[52,64];
  const ai=createComputer();
  let move=ai.choose(s,legalMoves(s,1));
  assert.equal(move.type,'draw'); s=apply(s,1,move);
  move=ai.choose(s,legalMoves(s,1));
  assert.equal(move.type,'draw'); s=apply(s,1,move);
  move=ai.choose(s,legalMoves(s,1));
  assert.equal(move.type,'move'); assert.equal(move.target.zone,'foundation');
});
test('computer stops instead of reversing a tableau move', () => {
  const s=blocked();
  s.players[1] = {reserve:[],stock:[],waste:[]};
  s.tableau=[[56],[70],[],[],[],[],[],[]];
  const ai=createComputer();
  let move=ai.choose(s,legalMoves(s,1));
  assert.ok(move);
  const next=apply(s,1,move);
  assert.equal(ai.choose(next,legalMoves(next,1)),null);
});
