//! WebAssembly boundary. JSON keeps the existing table UI and save format compatible.
use crapette_ai::Computer;
use crapette_application::{GameService, MemoryStore, NoopEvents};
use crapette_domain::{legal_moves, Card, GameCommand, GameState, Variant, VisiblePosition};
use wasm_bindgen::prelude::*;

fn js_error(error: impl std::fmt::Display) -> JsValue {
    JsValue::from_str(&error.to_string())
}
fn json<T: serde::Serialize>(value: &T) -> Result<String, JsValue> {
    serde_json::to_string(value).map_err(js_error)
}

#[wasm_bindgen]
pub struct GameSession {
    service: GameService<MemoryStore, NoopEvents>,
}
#[wasm_bindgen]
impl GameSession {
    #[wasm_bindgen(constructor)]
    pub fn new(seed: u32, save: Option<String>) -> Result<GameSession, JsValue> {
        let service =
            GameService::new(MemoryStore(save), NoopEvents, seed as u64).map_err(js_error)?;
        Ok(Self { service })
    }
    pub fn snapshot(&self) -> Result<String, JsValue> {
        json(self.service.snapshot())
    }
    pub fn legal(&self, player: u8) -> Result<String, JsValue> {
        json(&self.service.legal_moves(player))
    }
    pub fn dispatch(&mut self, player: u8, command: &str) -> Result<String, JsValue> {
        let command: GameCommand = serde_json::from_str(command).map_err(js_error)?;
        let event = self.service.dispatch(player, command).map_err(js_error)?;
        json(&event)
    }
    pub fn new_game(&mut self, seed: u32) -> Result<String, JsValue> {
        json(
            &self
                .service
                .new_game(seed as u64, Variant::Mum)
                .map_err(js_error)?,
        )
    }
}

#[wasm_bindgen]
#[derive(Default)]
pub struct ComputerPlayer {
    computer: Computer,
}

#[wasm_bindgen]
impl ComputerPlayer {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self::default()
    }
    pub fn reset(&mut self) {
        self.computer.reset();
    }
    pub fn choose(&mut self, state: &str) -> Result<String, JsValue> {
        let state: GameState = serde_json::from_str(state).map_err(js_error)?;
        if state.active_player > 1 {
            return Err(js_error("invalid player"));
        }
        let view = VisiblePosition::from(&state);
        json(&self.computer.choose(&view, &legal_moves(&state, 1)))
    }
}

#[wasm_bindgen]
pub fn card_rank(id: u8) -> Result<u8, JsValue> {
    Card::try_from(id).map(|c| c.rank()).map_err(js_error)
}
#[wasm_bindgen]
pub fn card_suit(id: u8) -> Result<u8, JsValue> {
    Card::try_from(id).map(|c| c.suit() as u8).map_err(js_error)
}
#[wasm_bindgen]
pub fn card_is_red(id: u8) -> Result<bool, JsValue> {
    Card::try_from(id).map(|c| c.is_red()).map_err(js_error)
}
