use crapette_domain::{Card, Suit};

#[test]
fn cards_have_named_suits_in_both_decks() {
    for deck in 0..2 {
        for (index, suit) in [Suit::Clubs, Suit::Diamonds, Suit::Hearts, Suit::Spades]
            .into_iter()
            .enumerate()
        {
            for rank in 1..=13 {
                let id = (deck * 52 + index * 13 + rank - 1) as u8;
                let card = Card::try_from(id).unwrap();
                assert_eq!(card.suit(), suit);
                assert_eq!(card.rank(), rank as u8);
                assert_eq!(card.is_red(), matches!(suit, Suit::Diamonds | Suit::Hearts));
            }
        }
    }
}
