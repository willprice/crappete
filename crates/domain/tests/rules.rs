use crapette_domain::*;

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
fn c(id: u8) -> Card {
    Card::try_from(id).unwrap()
}
fn position() -> GameState {
    let mut s = deal(&mut Random(42), Variant::Mum);
    s.active_player = 0;
    s.players = [
        Player {
            reserve: vec![c(11)],
            stock: vec![c(10), c(9)],
            waste: vec![],
        },
        Player {
            reserve: vec![c(25)],
            stock: vec![c(24)],
            waste: vec![],
        },
    ];
    s.tableau = std::array::from_fn(|_| vec![c(7)]);
    s.foundations = std::array::from_fn(|_| vec![]);
    s
}
#[test]
fn deal_and_card_conservation() {
    for seed in 0..100 {
        let s = deal(&mut Random(seed), Variant::Mum);
        let mut cards = Vec::<u8>::new();
        for p in &s.players {
            assert_eq!(p.reserve.len(), 13);
            assert_eq!(p.stock.len(), 35);
            cards.extend(
                p.reserve
                    .iter()
                    .chain(&p.stock)
                    .chain(&p.waste)
                    .copied()
                    .map(u8::from),
            );
        }
        cards.extend(s.tableau.iter().flatten().copied().map(u8::from));
        cards.sort_unstable();
        assert_eq!(cards, (0..104).collect::<Vec<u8>>());
    }
}
#[test]
fn discard_hands_over_and_revealed_card_cannot_be_drawn_twice() {
    let drawn = apply(&position(), 0, &GameCommand::Draw).unwrap();
    assert_eq!(drawn.revealed, Some(c(9)));
    assert_eq!(
        apply(&drawn, 0, &GameCommand::Draw),
        Err(GameError::IllegalCommand)
    );
    assert_eq!(
        apply(&drawn, 1, &GameCommand::Draw),
        Err(GameError::WrongTurn)
    );
    let next = apply(&drawn, 0, &GameCommand::Discard).unwrap();
    assert_eq!(next.active_player, 1);
    assert_eq!(next.players[0].waste, vec![c(9)]);
}
#[test]
fn compulsory_foundation_precedes_draw_and_discard() {
    let mut s = position();
    s.players[0].reserve = vec![c(0)];
    s.revealed = Some(c(13));
    assert!(legal_moves(&s, 0).iter().all(|m| matches!(
        m,
        GameCommand::Move {
            source: Source::Reserve,
            target: Target::Foundation { .. }
        }
    )));
    assert_eq!(
        apply(&s, 0, &GameCommand::Discard),
        Err(GameError::IllegalCommand)
    );
}
#[test]
fn revealed_card_can_be_played_and_turn_continues() {
    let mut s = position();
    s.players[0].stock = vec![c(0)];
    let s = apply(&s, 0, &GameCommand::Draw).unwrap();
    let s = apply(
        &s,
        0,
        &GameCommand::Move {
            source: Source::Revealed,
            target: Target::Foundation { index: 0 },
        },
    )
    .unwrap();
    assert_eq!(s.active_player, 0);
    assert_eq!(s.revealed, None);
    assert_eq!(s.foundations[0], vec![c(0)]);
}
#[test]
fn recycle_limit_and_order() {
    let mut s = position();
    s.players[0].stock.clear();
    s.players[0].waste = vec![c(5), c(6)];
    let mut s = apply(&s, 0, &GameCommand::Recycle).unwrap();
    assert_eq!(s.players[0].stock, vec![c(6), c(5)]);
    assert_eq!(s.recycle_counts, [1, 0]);
    s.players[0].stock.clear();
    s.players[0].waste = vec![c(5)];
    assert!(apply(&s, 0, &GameCommand::Recycle).is_err());
    s.variant = Variant::Pagat;
    assert!(apply(&s, 0, &GameCommand::Recycle).is_ok());
}
#[test]
fn waste_destinations_and_variant_restriction() {
    for target in [
        Target::Tableau { index: 0 },
        Target::Foundation { index: 0 },
        Target::OpponentReserve,
        Target::OpponentWaste,
    ] {
        let mut s = position();
        s.players[0].waste = vec![c(12), c(4)];
        s.tableau[0] = vec![c(70)];
        s.players[1].reserve = vec![c(57)];
        s.players[1].waste = vec![c(55)];
        if matches!(target, Target::Foundation { .. }) {
            s.foundations[0] = (0..4).map(c).collect();
        }
        let command = GameCommand::Move {
            source: Source::Waste,
            target,
        };
        let next = apply(&s, 0, &command).unwrap();
        assert_eq!(next.players[0].waste, vec![c(12)]);
        s.variant = Variant::Pagat;
        assert!(apply(&s, 0, &command).is_err());
    }
}
#[test]
fn victory_ignores_tableau_cards() {
    let mut s = position();
    s.players[0] = Player {
        reserve: vec![c(0)],
        ..Player::default()
    };
    let next = apply(
        &s,
        0,
        &GameCommand::Move {
            source: Source::Reserve,
            target: Target::Foundation { index: 0 },
        },
    )
    .unwrap();
    assert_eq!(next.winner, Some(0));
}
