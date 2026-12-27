use crapette_domain::{Card, Deck, Suit};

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
                let expected_deck = if deck == 0 { Deck::First } else { Deck::Second };
                assert_eq!(card.deck(), expected_deck);
                assert_eq!(card.suit(), suit);
                assert_eq!(card.rank(), rank as u8);
                assert_eq!(Card::new(expected_deck, suit, rank as u8).unwrap(), card);
                assert_eq!(u8::from(card), id);
                assert_eq!(card.is_red(), matches!(suit, Suit::Diamonds | Suit::Hearts));
            }
        }
    }
}

#[test]
fn rejects_invalid_ranks() {
    assert!(Card::new(Deck::First, Suit::Clubs, 0).is_err());
    assert!(Card::new(Deck::Second, Suit::Hearts, 14).is_err());
}
