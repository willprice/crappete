import type { GameState } from '../web/types';
// End-to-end smoke test of the Rust/WebAssembly web build.
// Requires Node 22+ and CHROME_BIN pointing to Chromium or Chrome.
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const equal = (actual: unknown, expected: unknown, message?: string): void =>
  assert.equal(actual, expected, message);
const deepEqual = (actual: unknown, expected: unknown, message?: string): void =>
  assert.deepEqual(actual, expected, message);
const fs = require('node:fs') as typeof import('node:fs');
const os = require('node:os') as typeof import('node:os');
const path = require('node:path') as typeof import('node:path');
const { spawn } = require('node:child_process') as typeof import('node:child_process');
const http = require('node:http') as typeof import('node:http');
const root = path.resolve('web/dist');
const types: Record<string, string> = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.wasm': 'application/wasm',
};
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url ?? '/', 'http://localhost').pathname;
  const file = path.resolve(root, '.' + pathname);
  if (!file.startsWith(root + path.sep)) {
    res.writeHead(403).end();
    return;
  }
  fs.readFile(file, (error, data) => {
    if (error) {
      res.writeHead(404).end();
      return;
    }
    res
      .writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' })
      .end(data);
  });
});
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function main() {
  const bin = process.env.CHROME_BIN || 'google-chrome';
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'crapette-smoke-'));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url =
    'http://127.0.0.1:' + (server.address() as import('node:net').AddressInfo).port + '/index.html';
  const browser = spawn(
    bin,
    [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--allow-file-access-from-files',
      '--remote-debugging-port=0',
      '--user-data-dir=' + dir,
      url,
    ],
    { stdio: 'ignore' },
  );
  let launchError;
  browser.on('error', (e) => {
    launchError = e;
  });
  let ws: WebSocket | undefined;
  try {
    const portFile = path.join(dir, 'DevToolsActivePort');
    for (let i = 0; i < 150 && !fs.existsSync(portFile); i++) {
      if (launchError) throw launchError;
      if (browser.exitCode !== null) throw Error('Chrome exited ' + browser.exitCode);
      await sleep(100);
    }
    const port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
    let pages: { type: string; url: string; webSocketDebuggerUrl: string }[] = [];
    for (let i = 0; i < 50; i++) {
      pages = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
      if (pages.some((p) => p.type === 'page' && p.url === url)) break;
      await sleep(100);
    }
    ws = new WebSocket(pages.find((p) => p.type === 'page' && p.url === url)!.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws!.onopen = () => resolve(undefined);
      ws!.onerror = reject;
    });
    let id = 0;
    const pending = new Map<
      number,
      { resolve: (value: any) => void; reject: (error: Error) => void }
    >();
    const errors: string[] = [];
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && pending.has(m.id)) {
        const { resolve, reject } = pending.get(m.id)!;
        pending.delete(m.id);
        m.error ? reject(Error(m.error.message)) : resolve(m.result);
      }
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text);
    };
    const call = (method: string, params = {}) =>
      new Promise<any>((resolve, reject) => {
        const n = ++id;
        pending.set(n, { resolve, reject });
        ws!.send(JSON.stringify({ id: n, method, params }));
      });
    async function evaluate(expression: string): Promise<any> {
      const r = await call('Runtime.evaluate', {
        expression,
        returnByValue: true,
        awaitPromise: true,
      });
      if (r.exceptionDetails) throw Error(r.exceptionDetails.text);
      return r.result.value;
    }
    await call('Runtime.enable');
    for (let i = 0; i < 100; i++) {
      if (await evaluate("document.querySelectorAll('#foundations button').length === 8")) break;
      await sleep(100);
    }
    equal(await evaluate("document.querySelectorAll('#foundations button').length"), 8);
    equal(await evaluate("document.querySelectorAll('#table-left button').length"), 4);
    equal(await evaluate("document.querySelectorAll('#table-right button').length"), 4);
    equal(
      await evaluate(`(() => {
      const card=document.querySelector('#table-left .pattern-face');
      card.classList.add('covered');
      const direction=getComputedStyle(card.querySelector('.pattern-index')).flexDirection;
      card.classList.remove('covered');
      return direction;
    })()`),
      'column',
    );
    await evaluate("document.querySelector('#help').click()");
    equal(await evaluate("document.querySelector('dialog').open"), true);
    await evaluate("document.querySelector('#close').click()");
    await call('Emulation.setDeviceMetricsOverride', {
      width: 1200,
      height: 1000,
      deviceScaleFactor: 1,
      mobile: false,
    });
    const fixture: GameState = {
      version: 2,
      variant: 'mum',
      activePlayer: 0,
      revealed: null,
      recycleCounts: [0, 0],
      foundations: Array.from({ length: 8 }, () => []),
      winner: null,
      revision: 0,
      players: [],
      tableau: [],
    };
    fixture.activePlayer = 0;
    fixture.players = [
      { reserve: [11], stock: [9, 0], waste: [] },
      { reserve: [25], stock: [24], waste: [] },
    ];
    fixture.tableau = Array.from({ length: 8 }, () => [38, 49, 10, 50]);
    await evaluate(
      "localStorage.setItem('crapette.game.v1'," + JSON.stringify(JSON.stringify(fixture)) + ')',
    );
    await call('Page.reload');
    for (let i = 0; i < 100; i++) {
      if (
        await evaluate(
          "!!document.querySelector('#table-left .covered[data-card], #table-left .covered [data-card]')",
        )
      )
        break;
      await sleep(100);
    }
    for (const width of [1200, 375]) {
      await call('Emulation.setDeviceMetricsOverride', {
        width,
        height: 1000,
        deviceScaleFactor: 1,
        mobile: false,
      });
      equal(
        await evaluate(`(() => {
        const fans=[...document.querySelectorAll('#table-left .fan-viewport:first-child .fan, #table-right .fan-viewport:first-child .fan')];
        return fans.length===2 && fans.every(fan=>{
          fan.scrollIntoView({block:'center'});
          const cards=[...fan.querySelectorAll('.card.covered')];
          return cards.length===3 && cards.every(card=>{
            const index=card.querySelector('.pattern-index'), r=index.getBoundingClientRect();
            return r.width>0 && r.height>0 &&
              document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('.card')===card;
          });
        });
      })()`),
        true,
        'covered court indices must remain visible at ' + width + 'px',
      );
    }
    await call('Emulation.setDeviceMetricsOverride', {
      width: 1200,
      height: 1000,
      deviceScaleFactor: 1,
      mobile: false,
    });
    fixture.tableau = Array.from({ length: 8 }, () => [7]);
    await evaluate(
      "localStorage.setItem('crapette.game.v1'," + JSON.stringify(JSON.stringify(fixture)) + ')',
    );
    await call('Page.reload');
    for (let i = 0; i < 100; i++) {
      if (
        await evaluate(
          "!!document.querySelector('#player-board [data-zone=stock]') && document.querySelector('#player-board [data-zone=stock]').getAttribute('aria-label')==='Stock 2'",
        )
      )
        break;
      await sleep(100);
    }
    await evaluate("document.querySelector('#player-board [data-action=stock]').click()");
    let state = await evaluate("JSON.parse(localStorage.getItem('crapette.game.v1'))");
    equal(state.revealed, 0);
    equal(state.activePlayer, 0);
    equal(state.players[0].waste.length, 0);
    const rects = await evaluate(
      "['#player-board [data-zone=revealed]','#foundations [data-index]'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})",
    );
    await call('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      button: 'left',
      clickCount: 1,
      ...rects[0],
    });
    await call('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      button: 'left',
      buttons: 1,
      ...rects[1],
    });
    await call('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      button: 'left',
      clickCount: 1,
      ...rects[1],
    });
    state = await evaluate("JSON.parse(localStorage.getItem('crapette.game.v1'))");
    deepEqual(state.foundations[0], [0]);
    equal(state.activePlayer, 0);
    await sleep(400);
    await evaluate("document.querySelector('#player-board [data-action=stock]').click()");
    await evaluate("document.querySelector('[data-action=discard]').click()");
    state = await evaluate("JSON.parse(localStorage.getItem('crapette.game.v1'))");
    equal(state.activePlayer, 1);
    deepEqual(state.players[0].waste, [9]);
    for (let i = 0; i < 100; i++) {
      state = await evaluate("JSON.parse(localStorage.getItem('crapette.game.v1'))");
      if (state.activePlayer === 0) break;
      await sleep(100);
    }
    equal(state.activePlayer, 0, 'computer should hand the turn back after discarding');
    deepEqual(state.players[1].waste, [24]);
    await call('Page.reload');
    for (let i = 0; i < 100; i++) {
      if (
        await evaluate(
          "!!document.querySelector('#player-board [data-zone=waste] [data-card=C10]')",
        )
      )
        break;
      await sleep(100);
    }
    await evaluate(
      "document.querySelector('#new-game').click(); document.querySelector('#confirm-deal').click()",
    );
    equal(
      (await evaluate("JSON.parse(localStorage.getItem('crapette.game.v1'))")).players[0].waste
        .length,
      0,
    );
    await call('Page.navigate', { url: new URL('/studies/mockups/table.html', url).href });
    for (let i = 0; i < 100; i++) {
      if (await evaluate("!!document.querySelector('#left .face-art')")) break;
      await sleep(100);
    }
    equal(await evaluate("document.querySelectorAll('#left .face-art').length > 0"), true);
    deepEqual(errors, []);
    console.log('Rust/WebAssembly browser smoke passed');
  } finally {
    if (ws) ws.close();
    browser.kill();
    server.close();
    await sleep(300);
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
