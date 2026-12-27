// Presentation helpers delegate card interpretation to the Rust module.
const rank = id => window.CrapetteWasm.card_rank(id);
const suit = id => window.CrapetteWasm.card_suit(id);
const red = id => window.CrapetteWasm.card_is_red(id);
const top = pile => pile[pile.length - 1];
module.exports = { rank, suit, red, top };
