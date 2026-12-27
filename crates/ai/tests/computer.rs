use crapette_ai::Computer;
use crapette_application::SeededRandom;
use crapette_domain::{deal, legal_moves, Variant, VisiblePosition};
#[test]
fn chooses_only_legal_commands_and_waits_for_its_turn() {
    let mut state = deal(&mut SeededRandom(18), Variant::Mum);
    let mut ai = Computer::default();
    state.active_player = 0;
    assert!(ai.choose(&VisiblePosition::from(&state), &[]).is_none());
    state.active_player = 1;
    let legal = legal_moves(&state, 1);
    let choice = ai.choose(&VisiblePosition::from(&state), &legal).unwrap();
    assert!(legal.contains(&choice));
}
