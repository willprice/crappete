// Connect to the debug WebView through adb forward.
const assert = require('node:assert/strict');
async function main() {
  const pages = await (await fetch('http://127.0.0.1:9222/json/list')).json();
  const page = pages.find(p=>p.url.includes('android_asset/index.html'));
  if (!page) throw Error('Game WebView not ready');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
  let id=0; const pending=new Map();
  ws.onmessage=e=>{
    const m=JSON.parse(e.data), p=pending.get(m.id);
    if(p) {pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}
  };
  const evaluate = expression => new Promise((resolve,reject)=>{
    const n=++id;
    pending.set(n,{resolve:r=>r.exceptionDetails?reject(Error(r.exceptionDetails.text)):resolve(r.result.value),reject});
    ws.send(JSON.stringify({id:n,method:'Runtime.evaluate',params:{expression,returnByValue:true}}));
  });
  try {
    assert.equal(await evaluate("document.querySelectorAll('#foundations button').length"),8);
    await evaluate("document.querySelector('#help').click()");
    assert.equal(await evaluate("document.querySelector('dialog').open"),true);
    await evaluate("document.querySelector('#close').click()");
    const {deal}=require('../src/domain/game');
    const fixture=deal(()=>.5);
    fixture.activePlayer=0;
    fixture.players=[{reserve:[11],stock:[9],waste:[]},{reserve:[25],stock:[24],waste:[]}];
    fixture.tableau=Array.from({length:8},()=>[7]);
    await evaluate("AndroidStorage.setItem('crapette.game.v1',"+JSON.stringify(JSON.stringify(fixture))+"); location.reload()");
    for(let i=0;i<100;i++) {
      if(await evaluate("!!document.querySelector('#player-board [data-action=stock]') && document.querySelector('#player-board [data-action=stock]').getAttribute('aria-label')==='Stock 1'")) break;
      await new Promise(r=>setTimeout(r,100));
    }
    await evaluate("document.querySelector('#player-board [data-action=stock]').click()");
    const s=await evaluate("JSON.parse(AndroidStorage.getItem('crapette.game.v1'))");
    assert.equal(s.revealed,9);assert.equal(s.players[0].waste.length,0);
    await evaluate("document.querySelector('[data-action=discard]').click()");
    const discarded=await evaluate("JSON.parse(AndroidStorage.getItem('crapette.game.v1'))");
    assert.equal(discarded.activePlayer,1);assert.deepEqual(discarded.players[0].waste,[9]);
    await evaluate("document.querySelector('#new-game').click(); document.querySelector('#confirm-deal').click()");
    assert.equal((await evaluate("JSON.parse(AndroidStorage.getItem('crapette.game.v1'))")).players[0].waste.length,0);
    console.log('Android WebView smoke passed');
  } finally { ws.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
