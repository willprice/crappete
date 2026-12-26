'use strict';
// Inbound game port: dispatch(player, command), newGame(), snapshot(), legal(player), subscribe(listener).
// Outbound IO port: storage.load()/save(snapshot), events.publish(event)/subscribe(listener).
// Random source: () -> number in [0, 1).
function requireIO({storage, events}) {
  for (const [port, methods] of [[storage, ['load','save']], [events, ['publish','subscribe']]]) {
    if (!port || methods.some(method => typeof port[method] !== 'function')) {
      throw new TypeError('Invalid game IO adapter');
    }
  }
}
module.exports = {requireIO};
