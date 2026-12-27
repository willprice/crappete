use crapette_domain::*;
use proptest::prelude::*;

struct Random(u64);
impl RandomSource for Random {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9e3779b97f4a7c15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xbf58476d1ce4e5b9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94d049bb133111eb);
        z ^ (z >> 31)
    }
}

proptest! {
    #![proptest_config(ProptestConfig::with_cases(100))]
    #[test]
    fn legal_transitions_preserve_every_card(seed in any::<u64>(), choices in prop::collection::vec(any::<usize>(), 1..150)) {
        let mut state = deal(&mut Random(seed), Variant::Mum);
        for choice in choices {
            let player = state.active_player;
            let legal = legal_moves(&state, player);
            if legal.is_empty() { break; }
            let command = &legal[choice % legal.len()];
            let next = apply(&state, player, command).unwrap();
            if matches!(command, GameCommand::Discard | GameCommand::EndTurn) {
                prop_assert_eq!(next.active_player, 1 - player);
            } else {
                prop_assert_eq!(next.active_player, player);
            }
            let mut cards: Vec<u8> = next.players.iter()
                .flat_map(|p| p.reserve.iter().chain(&p.stock).chain(&p.waste))
                .chain(next.tableau.iter().flatten())
                .chain(next.foundations.iter().flatten())
                .copied().map(u8::from).collect();
            cards.extend(next.revealed.map(u8::from));
            cards.sort_unstable();
            prop_assert_eq!(cards, (0..104).collect::<Vec<u8>>());
            prop_assert!(apply(&next, 1 - next.active_player, &GameCommand::Draw).is_err());
            state = next;
        }
    }
}
