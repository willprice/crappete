declare module '*pkg/crapette_web.js' {
  const init: (options?: { module_or_path: URL }) => Promise<unknown>;
  export default init;
  export const GameSession: import('./types').WasmModule['GameSession'];
  export const ComputerPlayer: import('./types').WasmModule['ComputerPlayer'];
  export const card_rank: import('./types').WasmModule['card_rank'];
  export const card_suit: import('./types').WasmModule['card_suit'];
  export const card_is_red: import('./types').WasmModule['card_is_red'];
}
declare module '*bundle.js';
