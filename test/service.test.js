const test = require('node:test');
const assert = require('node:assert/strict');
const {createGameService} = require('../src/application/game-service');
const {createComputer} = require('../src/adapters/computer');
const {createTestIO,seededRandom} = require('./adapters/memory');
test('commands publish snapshots and persist across service instances', () => {
  const io = createTestIO(), game = createGameService({...io,random:seededRandom(7)});
  assert.equal(game.dispatch(0,{type:'bogus'}),false);
  assert.equal(io.recorded.length,0);
  assert.equal(game.dispatch(0,{type:'draw'}),true);
  assert.equal(io.recorded[0].type,'moved');
  const restored = createGameService(io);
  assert.deepEqual(restored.snapshot(),game.snapshot());
  const snapshot = game.snapshot(); snapshot.players[0].stock.length = 0;
  assert.notEqual(game.snapshot().players[0].stock.length,0);
  game.newGame(); assert.equal(io.recorded.at(-1).type,'dealt');
});
test('computer plays only legal commands through the application port', () => {
  const io = createTestIO(), game = createGameService({...io,random:seededRandom(9)}), ai = createComputer();
  for(let i=0;i<200 && game.snapshot().winner===null;i++) {
    const command = ai.choose(game.snapshot(),game.legal(1));
    if (!command) break;
    assert.equal(game.dispatch(1,command),true);
  }
  assert.ok(io.recorded.length>0);
});
