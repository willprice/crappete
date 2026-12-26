// End-to-end smoke test of the exact HTML, CSS and bundle shipped in the APK.
// Requires Node 22+ and CHROME_BIN pointing to Chromium or Chrome.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {pathToFileURL} = require('node:url');
const {deal,legalMoves} = require('../src/domain/game');
const sleep = ms => new Promise(r=>setTimeout(r,ms));
async function main() {
  const bin = process.env.CHROME_BIN || 'google-chrome';
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'crapette-smoke-'));
  const url = pathToFileURL(path.resolve('app/src/main/assets/index.html')).href;
  const browser = spawn(bin,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage',
    '--allow-file-access-from-files','--remote-debugging-port=0','--user-data-dir='+dir,url],{stdio:'ignore'});
  let launchError;
  browser.on('error',e=>{ launchError=e; });
  let ws;
  try {
    const portFile = path.join(dir,'DevToolsActivePort');
    for(let i=0;i<150 && !fs.existsSync(portFile);i++) {
      if (launchError) throw launchError;
      if (browser.exitCode !== null) throw Error('Chrome exited '+browser.exitCode);
      await sleep(100);
    }
    const port = fs.readFileSync(portFile,'utf8').split('\n')[0];
    let pages = [];
    for(let i=0;i<50;i++) {
      pages = await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
      if(pages.some(p=>p.type==='page' && p.url===url)) break;
      await sleep(100);
    }
    ws = new WebSocket(pages.find(p=>p.type==='page' && p.url===url).webSocketDebuggerUrl);
    await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
    let id=0; const pending=new Map(); const errors=[];
    ws.onmessage = e => {
      const m=JSON.parse(e.data);
      if(m.id && pending.has(m.id)) { const {resolve,reject}=pending.get(m.id);pending.delete(m.id);m.error?reject(Error(m.error.message)):resolve(m.result); }
      if(m.method==='Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text);
    };
    const call = (method,params={}) => new Promise((resolve,reject)=>{
      const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));
    });
    async function evaluate(expression) {
      const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
      if(r.exceptionDetails) throw Error(r.exceptionDetails.text);
      return r.result.value;
    }
    await call('Runtime.enable');
    for(let i=0;i<100;i++) { if(await evaluate("document.querySelectorAll('#foundations button').length === 8")) break; await sleep(100); }
    assert.equal(await evaluate("document.querySelectorAll('#foundations button').length"),8);
    assert.equal(await evaluate("document.querySelectorAll('#player-board button').length"),3);
    assert.equal(await evaluate("document.querySelectorAll('#opponent-board button').length"),3);
    assert.equal(await evaluate("document.querySelectorAll('#table-left button').length"),4);
    assert.equal(await evaluate("document.querySelectorAll('#table-right button').length"),4);
    await evaluate("document.querySelector('#help').click()");
    assert.equal(await evaluate("document.querySelector('dialog').open"),true);
    await evaluate("document.querySelector('#close').click()");
    await evaluate("document.querySelector('#player-board [data-action=stock]').click()");
    const state = await evaluate("JSON.parse(localStorage.getItem('crapette.game.v1'))");
    assert.equal(state.players[0].waste.length,1);
    await evaluate("document.querySelector('#player-board [data-zone=waste]').click()");
    assert.match(await evaluate("document.querySelector('#status').textContent"),/highlighted/);
    await evaluate("document.querySelector('#player-board [data-zone=waste]').click()");
    let current = state;
    let move = legalMoves(current,0).find(m=>m.type==='move');
    for(let i=0; !move && i<35; i++) {
      await evaluate("document.querySelector('#player-board [data-action=stock]').click()");
      current = await evaluate("JSON.parse(localStorage.getItem('crapette.game.v1'))");
      move = legalMoves(current,0).find(m=>m.type==='move');
    }
    assert.ok(move,'a playable card should be available');
    const source = move.source.zone === 'tableau'
      ? '[data-zone=tableau][data-index="'+move.source.index+'"]'
      : '#player-board [data-zone='+move.source.zone+']';
    const target = move.target.zone === 'foundation'
      ? '#foundations [data-index="'+move.target.index+'"]'
      : move.target.zone === 'opponentReserve' || move.target.zone === 'opponentWaste'
        ? '#opponent-board [data-zone="'+move.target.zone+'"]'
        : '[data-zone=tableau][data-index="'+move.target.index+'"]';
    await evaluate("document.querySelector("+JSON.stringify(source)+").click()");
    await evaluate("document.querySelector("+JSON.stringify(target)+").click()");
    const played = await evaluate("JSON.parse(localStorage.getItem('crapette.game.v1'))");
    assert.ok(played.revision > current.revision,'selected move should be applied');
    await sleep(1200);
    const after = await evaluate("JSON.parse(localStorage.getItem('crapette.game.v1'))");
    assert.ok(after.revision > played.revision,'computer should make a move');
    await call('Page.reload');
    for(let i=0;i<100;i++) { if(await evaluate("document.querySelectorAll('#foundations button').length === 8")) break; await sleep(100); }
    assert.deepEqual((await evaluate("JSON.parse(localStorage.getItem('crapette.game.v1'))")).players[0],played.players[0]);
    await evaluate("document.querySelector('#new-game').click(); document.querySelector('#confirm-deal').click()");
    assert.equal((await evaluate("JSON.parse(localStorage.getItem('crapette.game.v1'))")).players[0].waste.length,0);
    // Exercise a real pointer drag from the waste to a foundation.
    await call('Emulation.setDeviceMetricsOverride',{width:1200,height:1000,deviceScaleFactor:1,mobile:false});
    const fixture=deal(()=>0.5);
    fixture.players=[{reserve:[12],stock:[],waste:[4]},{reserve:[],stock:[],waste:[]}];
    fixture.tableau=[[17],[],[],[],[],[],[],[]];
    fixture.foundations=[[0,1,2,3],[],[],[],[],[],[],[]];
    await evaluate("localStorage.setItem('crapette.game.v1',"+JSON.stringify(JSON.stringify(fixture))+")");
    await call('Page.reload');
    for(let i=0;i<100;i++) {
      if(await evaluate("!!document.querySelector('#player-board [data-zone=waste] img') && document.querySelector('#player-board [data-zone=waste] img').getAttribute('src').endsWith('/C5.svg')")) break;
      await sleep(100);
    }
    const rects=await evaluate("['#player-board [data-zone=waste]','#foundations [data-index]'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})");
    await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...rects[0]});
    await call('Input.dispatchMouseEvent',{type:'mouseMoved',button:'left',buttons:1,...rects[1]});
    await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...rects[1]});
    const dragged=await evaluate("JSON.parse(localStorage.getItem('crapette.game.v1'))");
    assert.deepEqual(dragged.players[0].waste,[]);
    assert.equal(dragged.foundations[0].at(-1),4);
    assert.deepEqual(errors,[]);
    console.log('Browser smoke passed');
  } finally {
    if(ws) ws.close();
    browser.kill();
    await sleep(300);
    fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
