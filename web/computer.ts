import type { GameState, GameCommand } from './types';
export function createComputer() {
  const computer = new window.CrapetteWasm.ComputerPlayer();
  return {
    reset() {
      computer.reset();
    },
    choose(state: GameState): GameCommand | null {
      return JSON.parse(computer.choose(JSON.stringify(state)));
    },
  };
}
