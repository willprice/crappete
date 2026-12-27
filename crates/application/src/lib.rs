//! Application orchestration and platform-independent persistence/event ports.
use crapette_domain::{
    apply, deal, legal_moves, GameCommand, GameError, GameState, Player, RandomSource, Variant,
};
use serde::{Deserialize, Serialize};
use thiserror::Error;

#[derive(Debug, Error)]
pub enum ServiceError {
    #[error(transparent)]
    Game(#[from] GameError),
    #[error("invalid save: {0}")]
    Save(String),
    #[error("storage failed: {0}")]
    Storage(String),
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameEvent {
    #[serde(rename = "type")]
    pub kind: String,
    pub state: GameState,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub player: Option<u8>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub command: Option<GameCommand>,
}

pub trait GameStore {
    fn load(&self) -> Result<Option<String>, ServiceError>;
    fn save(&mut self, json: &str) -> Result<(), ServiceError>;
}
pub trait EventSink {
    fn publish(&mut self, event: GameEvent);
}
impl EventSink for Vec<GameEvent> {
    fn publish(&mut self, event: GameEvent) {
        self.push(event);
    }
}

#[derive(Default)]
pub struct MemoryStore(pub Option<String>);
impl GameStore for MemoryStore {
    fn load(&self) -> Result<Option<String>, ServiceError> {
        Ok(self.0.clone())
    }
    fn save(&mut self, json: &str) -> Result<(), ServiceError> {
        self.0 = Some(json.into());
        Ok(())
    }
}

/// Deterministic SplitMix64. The host supplies a seed when starting a game.
pub struct SeededRandom(pub u64);
impl RandomSource for SeededRandom {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9e3779b97f4a7c15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xbf58476d1ce4e5b9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94d049bb133111eb);
        z ^ (z >> 31)
    }
}

#[derive(Deserialize)]
struct LegacyPlayer {
    #[serde(flatten)]
    player: Player,
    tableau: Vec<Vec<crapette_domain::Card>>,
}
#[derive(Deserialize)]
struct LegacyGame {
    players: Vec<LegacyPlayer>,
    foundations: Vec<Vec<crapette_domain::Card>>,
    winner: Option<u8>,
    revision: u64,
}

pub fn restore(json: &str) -> Result<GameState, ServiceError> {
    let value: serde_json::Value =
        serde_json::from_str(json).map_err(|e| ServiceError::Save(e.to_string()))?;
    let state = if value["version"].as_u64() == Some(1) {
        let old: LegacyGame =
            serde_json::from_value(value).map_err(|e| ServiceError::Save(e.to_string()))?;
        if old.players.len() != 2 || old.players.iter().any(|p| p.tableau.len() != 4) {
            return Err(ServiceError::Save("invalid legacy tableau".into()));
        }
        let mut foundations: [Vec<crapette_domain::Card>; 8] = std::array::from_fn(|_| Vec::new());
        for pile in old.foundations {
            if let Some(card) = pile.first() {
                let first = card.suit() as usize * 2;
                let index = if foundations[first].is_empty() {
                    first
                } else {
                    first + 1
                };
                if !foundations[index].is_empty() {
                    return Err(ServiceError::Save("too many foundations".into()));
                }
                foundations[index] = pile;
            }
        }
        let tableau: Vec<_> = old.players.iter().flat_map(|p| p.tableau.clone()).collect();
        let players: Vec<_> = old.players.into_iter().map(|p| p.player).collect();
        GameState {
            version: 2,
            variant: Variant::Mum,
            players: players
                .try_into()
                .map_err(|_| ServiceError::Save("invalid players".into()))?,
            tableau: tableau
                .try_into()
                .map_err(|_| ServiceError::Save("invalid tableau".into()))?,
            foundations,
            active_player: 0,
            revealed: None,
            recycle_counts: [0, 0],
            winner: old.winner,
            revision: old.revision,
        }
    } else {
        serde_json::from_value(value).map_err(|e| ServiceError::Save(e.to_string()))?
    };
    if state.version != 2 || state.active_player > 1 || state.winner.is_some_and(|p| p > 1) {
        return Err(ServiceError::Save("unsupported version or player".into()));
    }
    Ok(state)
}

pub struct GameService<S: GameStore, E: EventSink> {
    state: GameState,
    store: S,
    events: E,
}
impl<S: GameStore, E: EventSink> GameService<S, E> {
    pub fn new(store: S, events: E, seed: u64) -> Result<Self, ServiceError> {
        let state = match store.load()? {
            Some(json) => restore(&json)?,
            None => deal(&mut SeededRandom(seed), Variant::Mum),
        };
        Ok(Self {
            state,
            store,
            events,
        })
    }
    pub fn snapshot(&self) -> &GameState {
        &self.state
    }
    pub fn legal_moves(&self, player: u8) -> Vec<GameCommand> {
        legal_moves(&self.state, player)
    }
    pub fn dispatch(
        &mut self,
        player: u8,
        command: GameCommand,
    ) -> Result<GameEvent, ServiceError> {
        let next = apply(&self.state, player, &command)?;
        let kind = if next.winner.is_some() {
            "won"
        } else {
            "moved"
        };
        self.commit(next, kind, Some(player), Some(command))
    }
    pub fn new_game(&mut self, seed: u64, variant: Variant) -> Result<GameEvent, ServiceError> {
        self.commit(deal(&mut SeededRandom(seed), variant), "dealt", None, None)
    }
    fn commit(
        &mut self,
        state: GameState,
        kind: &str,
        player: Option<u8>,
        command: Option<GameCommand>,
    ) -> Result<GameEvent, ServiceError> {
        let json = serde_json::to_string(&state).map_err(|e| ServiceError::Save(e.to_string()))?;
        self.store.save(&json)?;
        self.state = state;
        let event = GameEvent {
            kind: kind.into(),
            state: self.state.clone(),
            player,
            command,
        };
        self.events.publish(event.clone());
        Ok(event)
    }
}

/// A host can publish the returned event itself, for example through a browser adapter.
pub struct NoopEvents;
impl EventSink for NoopEvents {
    fn publish(&mut self, _: GameEvent) {}
}
