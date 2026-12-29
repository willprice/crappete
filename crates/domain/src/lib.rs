//! Platform-independent Crapette rules and state transitions.
use serde::{Deserialize, Serialize};
use thiserror::Error;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(try_from = "u8", into = "u8")]
pub struct Card {
    deck: Deck,
    suit: Suit,
    rank: u8,
}

/// Identifies the original deck, even after a card changes hands.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[repr(u8)]
pub enum Deck {
    First = 0,
    Second = 1,
}

/// Suit order also defines the foundation rows and the serialized card IDs.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[repr(u8)]
pub enum Suit {
    Clubs = 0,
    Diamonds = 1,
    Hearts = 2,
    Spades = 3,
}

impl TryFrom<u8> for Card {
    type Error = &'static str;
    fn try_from(id: u8) -> Result<Self, Self::Error> {
        if id < 104 {
            let deck = if id < 52 { Deck::First } else { Deck::Second };
            let suit = match (id % 52) / 13 {
                0 => Suit::Clubs,
                1 => Suit::Diamonds,
                2 => Suit::Hearts,
                3 => Suit::Spades,
                _ => unreachable!("card ID is validated"),
            };
            Ok(Self::new(deck, suit, id % 13 + 1).expect("valid rank"))
        } else {
            Err("card ID must be below 104")
        }
    }
}
/// Encodes a card as `deck * 52 + suit * 13 + (rank - 1)`.
/// Decks are numbered 0 and 1, suits are clubs, diamonds, hearts, spades
/// (0 through 3), and ranks run from ace (1) to king (13).
/// The resulting IDs range from 0 through 103.
impl From<Card> for u8 {
    fn from(card: Card) -> Self {
        card.deck as u8 * 52 + card.suit as u8 * 13 + card.rank - 1
    }
}
impl Card {
    pub fn new(deck: Deck, suit: Suit, rank: u8) -> Result<Self, &'static str> {
        if !(1..=13).contains(&rank) {
            return Err("rank must be between 1 and 13");
        }
        Ok(Self { deck, suit, rank })
    }
    pub fn deck(self) -> Deck {
        self.deck
    }
    pub fn rank(self) -> u8 {
        self.rank
    }
    pub fn suit(self) -> Suit {
        self.suit
    }
    pub fn is_red(self) -> bool {
        matches!(self.suit(), Suit::Diamonds | Suit::Hearts)
    }
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Variant {
    #[default]
    Mum,
    Pagat,
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Player {
    pub reserve: Vec<Card>,
    pub stock: Vec<Card>,
    pub waste: Vec<Card>,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameState {
    pub version: u32,
    #[serde(default)]
    pub variant: Variant,
    pub players: [Player; 2],
    pub tableau: [Vec<Card>; 8],
    pub foundations: [Vec<Card>; 8],
    #[serde(default)]
    pub active_player: u8,
    #[serde(default)]
    pub revealed: Option<Card>,
    #[serde(default)]
    pub recycle_counts: [u32; 2],
    pub winner: Option<u8>,
    pub revision: u64,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "zone", rename_all = "camelCase")]
pub enum Source {
    Reserve,
    Waste,
    Revealed,
    Tableau { index: usize },
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "zone", rename_all = "camelCase")]
pub enum Target {
    Foundation { index: usize },
    Tableau { index: usize },
    OpponentReserve,
    OpponentWaste,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum GameCommand {
    Draw,
    Recycle,
    Discard,
    EndTurn,
    Move { source: Source, target: Target },
}

#[derive(Debug, Error, PartialEq, Eq)]
pub enum GameError {
    #[error("invalid player")]
    InvalidPlayer,
    #[error("it is not this player's turn")]
    WrongTurn,
    #[error("the game has ended")]
    Finished,
    #[error("command is not legal in this position")]
    IllegalCommand,
    #[error("invalid game state")]
    InvalidState,
}

/// The host supplies randomness so the domain has no platform dependencies.
pub trait RandomSource {
    fn next_u64(&mut self) -> u64;
}

// Bridge the domain's randomness port to rand's shuffle API.
struct ShuffleRandom<'a, R>(&'a mut R);

impl<R: RandomSource> rand::TryRng for ShuffleRandom<'_, R> {
    type Error = std::convert::Infallible;

    fn try_next_u32(&mut self) -> Result<u32, Self::Error> {
        Ok(self.0.next_u64() as u32)
    }

    fn try_next_u64(&mut self) -> Result<u64, Self::Error> {
        Ok(self.0.next_u64())
    }

    fn try_fill_bytes(&mut self, dst: &mut [u8]) -> Result<(), Self::Error> {
        for chunk in dst.chunks_mut(8) {
            let bytes = self.0.next_u64().to_le_bytes();
            chunk.copy_from_slice(&bytes[..chunk.len()]);
        }
        Ok(())
    }
}

fn shuffle(cards: &mut [Card], random: &mut impl RandomSource) {
    use rand::seq::SliceRandom;
    cards.shuffle(&mut ShuffleRandom(random));
}

pub fn deal(random: &mut impl RandomSource, variant: Variant) -> GameState {
    let mut tableau: [Vec<Card>; 8] = std::array::from_fn(|_| Vec::new());
    let players = std::array::from_fn(|p| {
        let mut deck: Vec<Card> = (0..52)
            .map(|i| Card::try_from((p * 52 + i) as u8).expect("valid card ID"))
            .collect();
        shuffle(&mut deck, random);
        let stock = deck.split_off(13);
        let reserve = deck;
        let mut stock = stock;
        for house in tableau.iter_mut().skip(p * 4).take(4) {
            house.push(stock.pop().expect("52-card deck"));
        }
        Player {
            reserve,
            stock,
            waste: Vec::new(),
        }
    });
    let mut starter = None;
    for i in 0..5 {
        let a = if i == 0 {
            players[0].reserve.last()
        } else {
            tableau[i - 1].last()
        };
        let b = if i == 0 {
            players[1].reserve.last()
        } else {
            tableau[i + 3].last()
        };
        let (a, b) = (a.expect("dealt card").rank(), b.expect("dealt card").rank());
        if a != b {
            starter = Some(if a < b { 0 } else { 1 });
            break;
        }
    }
    let active_player = starter.unwrap_or_else(|| (random.next_u64() % 2) as u8);
    GameState {
        version: 2,
        variant,
        players,
        tableau,
        foundations: std::array::from_fn(|_| Vec::new()),
        active_player,
        revealed: None,
        recycle_counts: [0, 0],
        winner: None,
        revision: 0,
    }
}

fn source_card(state: &GameState, player: usize, source: &Source) -> Option<Card> {
    match source {
        Source::Reserve => state.players[player].reserve.last().copied(),
        Source::Waste => state.players[player].waste.last().copied(),
        Source::Revealed => state.revealed,
        Source::Tableau { index } => state.tableau.get(*index)?.last().copied(),
    }
}

pub fn legal_moves(state: &GameState, player: u8) -> Vec<GameCommand> {
    if player > 1 || state.winner.is_some() || state.active_player != player {
        return vec![];
    }
    let p = player as usize;
    let seat = &state.players[p];
    let mut sources = vec![Source::Reserve];
    if state.variant == Variant::Mum {
        sources.push(Source::Waste);
    }
    if state.revealed.is_some() {
        sources.push(Source::Revealed);
    }
    sources.extend((0..8).map(|index| Source::Tableau { index }));
    let mut moves = Vec::new();
    for source in sources {
        let Some(card) = source_card(state, p, &source) else {
            continue;
        };
        let mut add = |target| {
            moves.push(GameCommand::Move {
                source: source.clone(),
                target,
            })
        };
        for (index, foundation) in state.foundations.iter().enumerate() {
            let next_rank = foundation.last().map_or(1, |c| c.rank() + 1);
            if index / 2 == card.suit() as usize && next_rank == card.rank() {
                add(Target::Foundation { index });
            }
        }
        let opponent = &state.players[1 - p];
        for (pile, target) in [
            (&opponent.reserve, Target::OpponentReserve),
            (&opponent.waste, Target::OpponentWaste),
        ] {
            if let Some(top) = pile.last() {
                if top.suit() == card.suit() && top.rank().abs_diff(card.rank()) == 1 {
                    add(target);
                }
            }
        }
        for (index, pile) in state.tableau.iter().enumerate() {
            if source == (Source::Tableau { index }) {
                continue;
            }
            let fits = match pile.last() {
                Some(top) => top.rank() == card.rank() + 1 && top.is_red() != card.is_red(),
                None if !seat.reserve.is_empty() => source == Source::Reserve,
                None => {
                    !matches!(source, Source::Tableau { index: i } if state.tableau[i].len() == 1)
                }
            };
            if fits {
                add(Target::Tableau { index });
            }
        }
    }
    if state.variant == Variant::Mum {
        let foundations: Vec<_> = moves
            .iter()
            .filter(|m| {
                matches!(
                    m,
                    GameCommand::Move {
                        target: Target::Foundation { .. },
                        ..
                    }
                )
            })
            .cloned()
            .collect();
        if !foundations.is_empty() {
            let reserve: Vec<_> = foundations
                .iter()
                .filter(|m| {
                    matches!(
                        m,
                        GameCommand::Move {
                            source: Source::Reserve,
                            ..
                        }
                    )
                })
                .cloned()
                .collect();
            return if reserve.is_empty() {
                foundations
            } else {
                reserve
            };
        }
    }
    if state.revealed.is_some() {
        moves.push(GameCommand::Discard);
    } else if seat.reserve.is_empty() || state.tableau.iter().all(|t| !t.is_empty()) {
        moves.push(if !seat.stock.is_empty() {
            GameCommand::Draw
        } else if !seat.waste.is_empty()
            && (state.variant == Variant::Pagat || state.recycle_counts[p] < 1)
        {
            GameCommand::Recycle
        } else {
            GameCommand::EndTurn
        });
    }
    moves
}

pub fn apply(state: &GameState, player: u8, command: &GameCommand) -> Result<GameState, GameError> {
    if player > 1 {
        return Err(GameError::InvalidPlayer);
    }
    if state.winner.is_some() {
        return Err(GameError::Finished);
    }
    if state.active_player != player {
        return Err(GameError::WrongTurn);
    }
    if !legal_moves(state, player).contains(command) {
        return Err(GameError::IllegalCommand);
    }
    let mut next = state.clone();
    let p = player as usize;
    match command {
        GameCommand::Draw => next.revealed = next.players[p].stock.pop(),
        GameCommand::Discard => {
            next.players[p]
                .waste
                .push(next.revealed.take().ok_or(GameError::InvalidState)?);
            next.active_player = 1 - player;
        }
        GameCommand::Recycle => {
            next.players[p].stock = next.players[p].waste.drain(..).rev().collect();
            next.recycle_counts[p] = next.recycle_counts[p].saturating_add(1);
        }
        GameCommand::EndTurn => next.active_player = 1 - player,
        GameCommand::Move { source, target } => {
            let card = match source {
                Source::Reserve => next.players[p].reserve.pop(),
                Source::Waste => next.players[p].waste.pop(),
                Source::Revealed => next.revealed.take(),
                Source::Tableau { index } => next.tableau.get_mut(*index).and_then(Vec::pop),
            }
            .ok_or(GameError::InvalidState)?;
            let destination = match target {
                Target::Foundation { index } => next.foundations.get_mut(*index),
                Target::Tableau { index } => next.tableau.get_mut(*index),
                Target::OpponentReserve => Some(&mut next.players[1 - p].reserve),
                Target::OpponentWaste => Some(&mut next.players[1 - p].waste),
            }
            .ok_or(GameError::InvalidState)?;
            destination.push(card);
        }
    }
    next.revision = next.revision.saturating_add(1);
    for who in [player, 1 - player] {
        let seat = &next.players[who as usize];
        if seat.reserve.is_empty()
            && seat.stock.is_empty()
            && seat.waste.is_empty()
            && !(next.active_player == who && next.revealed.is_some())
        {
            next.winner = Some(who);
            break;
        }
    }
    Ok(next)
}

/// Visible information used by the computer. Hidden card identities are excluded.
#[derive(Clone, Debug, PartialEq, Eq, Hash)]
pub struct VisiblePosition {
    pub reserves: [(Option<Card>, usize); 2],
    pub stock_counts: [usize; 2],
    pub wastes: [(Option<Card>, usize); 2],
    pub revealed: Option<Card>,
    pub tableau: [Vec<Card>; 8],
    pub foundations: [Vec<Card>; 8],
    pub active_player: u8,
}
impl From<&GameState> for VisiblePosition {
    fn from(s: &GameState) -> Self {
        Self {
            reserves: std::array::from_fn(|i| {
                (
                    s.players[i].reserve.last().copied(),
                    s.players[i].reserve.len(),
                )
            }),
            stock_counts: std::array::from_fn(|i| s.players[i].stock.len()),
            wastes: std::array::from_fn(|i| {
                (s.players[i].waste.last().copied(), s.players[i].waste.len())
            }),
            revealed: s.revealed,
            tableau: s.tableau.clone(),
            foundations: s.foundations.clone(),
            active_player: s.active_player,
        }
    }
}

#[cfg(test)]
mod shuffle_tests {
    use super::*;
    use rand::TryRng;

    struct Fixed(u64);
    impl RandomSource for Fixed {
        fn next_u64(&mut self) -> u64 {
            self.0
        }
    }

    #[test]
    fn bridge_fills_bytes_including_partial_words() {
        let mut source = Fixed(0x0807060504030201);
        let mut bridge = ShuffleRandom(&mut source);
        assert_eq!(bridge.try_next_u32().unwrap(), 0x04030201);
        assert_eq!(bridge.try_next_u64().unwrap(), 0x0807060504030201);
        let mut bytes = [0; 10];
        bridge.try_fill_bytes(&mut bytes).unwrap();
        assert_eq!(bytes, [1, 2, 3, 4, 5, 6, 7, 8, 1, 2]);
    }

    #[test]
    fn shuffle_terminates_with_fixed_randomness_and_preserves_cards() {
        let mut cards: Vec<Card> = (0..52).map(|id| Card::try_from(id).unwrap()).collect();
        let mut expected = cards.clone();
        shuffle(&mut cards, &mut Fixed(0));
        assert_ne!(cards, expected);
        cards.sort_by_key(|card| u8::from(*card));
        expected.sort_by_key(|card| u8::from(*card));
        assert_eq!(cards, expected);
    }
}
