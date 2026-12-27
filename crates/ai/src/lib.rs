//! Computer player. Its API accepts only visible information and legal commands.
use crapette_domain::{GameCommand, Source, Target, VisiblePosition};
use std::collections::HashSet;

#[derive(Default)]
pub struct Computer {
    visited: HashSet<VisiblePosition>,
}
impl Computer {
    pub fn reset(&mut self) {
        self.visited.clear();
    }
    pub fn choose(&mut self, view: &VisiblePosition, legal: &[GameCommand]) -> Option<GameCommand> {
        if view.active_player != 1 {
            return None;
        }
        let score = |command: &GameCommand| match command {
            GameCommand::Move { source, target } => {
                let destination = if matches!(target, Target::Foundation { .. }) {
                    100
                } else {
                    15
                };
                destination
                    + match source {
                        Source::Reserve => 30,
                        Source::Waste => 8,
                        Source::Revealed => 5,
                        _ => 0,
                    }
            }
            _ => 0,
        };
        if !self.visited.contains(view) {
            if let Some(best) = legal
                .iter()
                .filter(|m| matches!(m, GameCommand::Move { .. }))
                .max_by_key(|m| score(m))
            {
                self.visited.insert(view.clone());
                return Some(best.clone());
            }
        }
        legal
            .iter()
            .find(|m| !matches!(m, GameCommand::Move { .. }))
            .cloned()
    }
}
