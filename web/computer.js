function createComputer() {
  const computer = new window.CrapetteWasm.ComputerPlayer();
  return {
    reset() { computer.reset(); },
    choose(state) { return JSON.parse(computer.choose(JSON.stringify(state))); }
  };
}
module.exports = { createComputer };
