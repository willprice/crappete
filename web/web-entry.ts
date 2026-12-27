import init, * as wasm from './pkg/crapette_web.js';

try {
  await init();
  window.CrapetteWasm = wasm;
  await import('./bundle.js');
} catch (error) {
  document.getElementById('status')!.textContent = 'Unable to start the game: ' + String(error);
  console.error(error);
}
