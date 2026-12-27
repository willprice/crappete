use crapette_application::*;
use crapette_domain::{GameCommand, Variant};

#[test]
fn saves_restore_and_rejections_preserve_state() {
    let mut service =
        GameService::new(MemoryStore::default(), Vec::<GameEvent>::new(), 42).unwrap();
    let player = service.snapshot().active_player;
    let before = service.snapshot().clone();
    assert!(service.dispatch(1 - player, GameCommand::Draw).is_err());
    assert_eq!(*service.snapshot(), before);
    let command = service.legal_moves(player).remove(0);
    let event = service.dispatch(player, command).unwrap();
    let saved = serde_json::to_string(&event.state).unwrap();
    let restored = GameService::new(MemoryStore(Some(saved)), NoopEvents, 0).unwrap();
    assert_eq!(restored.snapshot(), service.snapshot());
    service.new_game(9, Variant::Mum).unwrap();
}
#[test]
fn rejects_invalid_saves() {
    assert!(restore("{}").is_err());
    assert!(restore("not json").is_err());
}
struct FailingStore;
impl GameStore for FailingStore {
    fn load(&self) -> Result<Option<String>, ServiceError> {
        Ok(None)
    }
    fn save(&mut self, _: &str) -> Result<(), ServiceError> {
        Err(ServiceError::Storage("unavailable".into()))
    }
}
#[test]
fn failed_save_does_not_commit() {
    let mut service = GameService::new(FailingStore, NoopEvents, 1).unwrap();
    let before = service.snapshot().clone();
    let player = before.active_player;
    let command = service.legal_moves(player).remove(0);
    assert!(service.dispatch(player, command).is_err());
    assert_eq!(*service.snapshot(), before);
}
