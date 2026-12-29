// Presentation helpers delegate card interpretation to the Rust module.
export const rank = (id: number) => window.CrapetteWasm.card_rank(id);
export const suit = (id: number) => window.CrapetteWasm.card_suit(id);
export const red = (id: number) => window.CrapetteWasm.card_is_red(id);
export const top = (pile: number[]) => pile[pile.length - 1];
