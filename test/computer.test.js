const test=require('node:test');
const assert=require('node:assert/strict');
const {deal,legalMoves,apply}=require('../src/domain/game');
const {createComputer}=require('../src/adapters/computer');
function position() {
  const s=deal(()=>.5);s.activePlayer=1;
  s.players=[{reserve:[11],stock:[],waste:[]},{reserve:[25],stock:[52,59],waste:[]}];
  s.tableau=Array.from({length:8},()=>[7]);return s;
}
test('computer waits for its turn',()=>{
  const s=position();s.activePlayer=0;
  assert.equal(createComputer().choose(s,legalMoves(s,1)),null);
});
test('computer reveals one card without inspecting hidden stock',()=>{
  let s=position(), ai=createComputer();
  let cmd=ai.choose(s,legalMoves(s,1));assert.equal(cmd.type,'draw');
  s=apply(s,1,cmd);
  cmd=ai.choose(s,legalMoves(s,1));assert.equal(cmd.type,'discard');
  s=apply(s,1,cmd);assert.equal(s.activePlayer,0);
});
test('computer plays an available revealed card to foundation',()=>{
  let s=position(), ai=createComputer();
  s.players[1].stock=[52];
  s=apply(s,1,ai.choose(s,legalMoves(s,1)));
  const cmd=ai.choose(s,legalMoves(s,1));
  assert.equal(cmd.source.zone,'revealed');assert.equal(cmd.target.zone,'foundation');
  assert.equal(apply(s,1,cmd).activePlayer,1);
});
