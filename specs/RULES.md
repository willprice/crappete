# Crapette / Russian Bank rules specification

**Status:** Draft for editing  
**Baseline:** Traditional two-player Russian Bank as described by Pagat, with choices called out where published rules vary. This is a proposed rules contract for the game. The current implementation has not yet been brought into agreement with this draft.

See [OPTIONS.md](OPTIONS.md) for configurable settings and defaults.

## 1. Vocabulary

| Term | Meaning |
| --- | --- |
| Deck | A pack of 52 cards containing four suits and thirteen ranks. Each player starts with one deck. |
| Suit | Clubs ♣, diamonds ♦, hearts ♥ or spades ♠. Clubs and spades are black. Diamonds and hearts are red. |
| Rank | A card’s value. In ascending order, the ranks are ace, 2 through 10, jack, queen and king. |
| Pile | A group of cards stacked in a particular place. |
| Exposed card | The uncovered card at the top or outer end of a pile. Only this card can be moved from that pile. |
| Reserve (crapette) | Each player’s personal pile of 13 cards at the start. Its top card is face up. |
| Stock (hand or talon) | Each player’s face-down pile of 35 cards at the start. Cards are revealed one at a time. |
| Waste (écart) | Each player’s personal face-up discard pile. It starts empty and can receive cards from the opponent. |
| Tableau | The eight shared piles used to build descending sequences. Each individual pile is called a house. |
| Foundation | One of eight shared piles built upward from ace to king in a single suit. There are two per suit. |
| Available card | An exposed card the active player may use as a source under the rules in section 6, including a revealed stock card. |
| Load | Place an available card on the opponent’s reserve or waste when the suit and rank match the loading rule. |
| Turn | The period in which one player may make a series of moves before play passes to the other player. |
| Compulsory move | A move the active player must make before taking a lower-priority action when compulsory moves are enforced. |
| Recycle | Turn the waste over without shuffling to form a new stock when the stock is empty. The selected variant determines how many recycles are allowed. |
| Stalemate | A position in which neither player can make further progress under the rules. |

## 2. Objective

Be the first player to empty your reserve, stock and waste. Cards in the shared tableau and foundations do not count toward this objective. A card may be played into either player's piles where the rules allow it, regardless of its original deck.

## 3. Cards and setup

- Use two standard 52-card decks without jokers. Distinct backs help identify the decks after play.
- Each player shuffles a deck. For physical play, the opponent cuts or shuffles it.
- Deal 13 cards to each player's reserve (also called the crapette). Keep the bottom 12 face down and turn the top card face up.
- Deal four cards face up from each deck into four separate tableau houses. There are eight shared houses in total.
- The remaining 35 cards form each player's face-down stock (also called the hand or talon).
- Each player has an initially empty waste (écart).
- Place eight empty foundation spaces between the two groups of houses. There are two foundations per suit. The app displays them in four suit rows and two columns.

## 4. Who starts

The player with the lower-ranked exposed reserve card starts. Ace is low and king is high. If the ranks tie, compare the corresponding dealt house cards in order from the reserve outward until a rank differs.

**Editable decision:** If all five compared ranks tie, choose a starter at random. Some published versions instead use the higher reserve card to start.

## 5. Turn structure

Players alternate turns. A turn may contain several moves. Only the active player moves cards. A player can continue making legal moves until they choose to turn a stock card or must end the turn.

1. Resolve compulsory foundation moves and reserve priority before other moves when the selected options require it.
2. Make any other legal moves desired using available cards.
3. When no compulsory move remains, turn the top stock card face up if continuing. First fill empty tableau houses from the reserve if possible.
4. The revealed stock card is immediately available. Play it legally and resolve any compulsory moves it opens. The player may then continue and turn another stock card.
5. If the revealed card cannot be played or the player elects to discard it when no compulsory move applies, place it face up on their waste. This ends the turn.

A player may make voluntary moves before turning a stock card. They must turn a stock card when no legal continuation remains and the stock is available. If the stock is empty, recycling is allowed only within the limit in section 9. A player may not discard a card that must be played to a foundation.

## 6. Available cards

During a turn, the active player may use:

- The exposed top card of their own reserve.
- The exposed outermost card of any of the eight shared tableau houses.
- The currently revealed stock card, if one has been turned.

When a reserve card is played, reveal the next reserve card immediately. An empty reserve stays empty.

In this baseline, a player's own waste is not a direct source of moves. The opponent may load onto that waste. The waste becomes a stock only when recycling. Mum’s variant allows the exposed top card of one’s own waste as an available card. It may be played to a foundation, the shared tableau, or the opponent’s reserve or waste under section 7. The next waste card becomes available immediately. Pagat keeps the baseline restriction.

## 7. Legal destinations

### Foundations

An empty foundation accepts an ace. Build upward in the same suit, one rank at a time from ace through king. A completed king cannot receive more cards. Both players may use every foundation.

### Shared tableau

Build downward by one rank, alternating red and black. For example, a red seven may be placed on a black eight. An empty house accepts any available card, subject to the reserve priority in section 8.

Move only one exposed card at a time. Moving a sequence as a group is prohibited. A sequence can be rearranged through individual legal moves using available spaces.

### Opponent's reserve and waste

An available card may be placed on the exposed card of the opponent's reserve or waste if it has the same suit and is exactly one rank higher or lower. Ace and king do not wrap around.

For example, a heart eight or ten may be placed on a heart nine. The newly placed card becomes the exposed card of that pile. Under Pagat the opponent cannot move a loaded card directly from their waste. Under Mum’s variant they may play it when it is the exposed top card of their waste.

**Editable decision:** Define what happens when the opponent's reserve is empty. This draft allows loading only onto a nonempty exposed reserve or waste. An empty pile has no rank to match.

### Forbidden destinations and sources

- Do not place cards onto either stock.
- Do not place cards onto your own reserve.
- Do not place cards onto your own waste except to discard the revealed stock card and end the turn.
- Do not take cards directly from the opponent's reserve, stock or waste.
- Do not remove cards from foundations.

## 8. Compulsory moves and priority

Apply these rules before permitting a lower-priority action when compulsory-move enforcement is enabled.

1. If the top card of the active player's reserve can go to a foundation, play it there first.
2. If any other available card can go to a foundation, play a foundation move. If several qualify, the player may choose among them.
3. Before revealing a stock card, fill empty tableau houses from the active player's reserve while the reserve contains cards and spaces remain, unless a higher-priority foundation move applies.

Moving cards to the opponent's piles and rearranging tableau cards are voluntary in this baseline. There is no requirement to search for a multi-move combination that uncovers a foundation card. Stricter variants impose additional priorities.

### Compulsory-move setting

- **Allow skipping compulsory moves** defaults to **off** in Mum’s variant. See [OPTIONS.md](OPTIONS.md) for each variant’s defaults. The engine requires the priorities above before allowing a lower-priority action.
- When enabled, a player may choose a lower-priority legal action even when a compulsory move exists.
- Card-placement rules remain enforced in both modes. Skipping does not allow an invalid suit, rank, source or destination.
- This setting applies equally to the human and computer players.

## 9. Stock and waste recycling

When the stock is empty and the player needs to turn another card, they may recycle a nonempty waste if they have a recycle remaining. Turn the waste over without shuffling to form a new face-down stock, then reveal its top card.

Do not recycle immediately when the last stock card is discarded. The turn ends first, giving the opponent a chance to load onto the waste. If both stock and waste are empty, there is nothing to recycle.

### Recycle limit

- The selected variant sets the maximum number of waste recycles per player per game. Mum’s variant defaults to **1** and Pagat defaults to unlimited.
- The limit applies separately to each player. A value of 0 disables recycling.
- Count a recycle when the waste is actually turned into a new stock. Revealing a stock card or discarding does not consume a recycle.
- Once a player reaches the limit, their waste stays in place and cannot become a stock again. The opponent may still load onto it under the normal loading rules.
- A player with no stock and no remaining recycles may continue making legal moves from available cards. If no continuation remains, their turn ends without a discard.
- Recycle counts reset when a new game begins and are saved with the game state.

**Editable decision:** Adjust the default or allowed settings here if desired.

## 10. Illegal moves and calling Crapette

The engine always prevents illegal moves, including moving an unavailable card or placing a card on an invalid destination. It should explain rejected actions without changing the game state.

### Calling Crapette setting

- **Allow calling Crapette** is an independent game setting. Its default depends on the variant as listed in [OPTIONS.md](OPTIONS.md).
- When off, players cannot call Crapette or impose a penalty for a skipped compulsory move.
- When on, and skipping compulsory moves is allowed, the opponent may call Crapette for a missed compulsory move before the turn ends.
- A valid call undoes the lower-priority action, performs the compulsory move and ends the offending player’s turn. If several compulsory moves qualify, apply the priority order in section 8.
- When compulsory moves are enforced, the engine rejects attempts to skip them. There is no missed move to call.
- A call cannot succeed against an illegal placement because the engine prevents that placement in the first place.

**Editable decision:** Confirm the penalty and timing for a call, including whether a call should be automatic against the computer.

## 11. Ending and scoring

A player wins immediately when their reserve, stock and waste are all empty. Shared tableau and foundation cards do not prevent a win.

A stalemate occurs when neither player can make further progress from their reserve or stock. Do not treat a single blocked turn or a single empty stock as a stalemate. A digital implementation should detect repeated complete positions across turns and verify that no progress is available.

Traditional match scoring awards the winner 30 points plus one point per card remaining in the opponent's stock and waste and two points per card in the opponent's reserve. For stalemate, compare remaining-card totals using those weights. The player with the lower total scores the difference, with no 30-point bonus.

**Editable decisions:** Use a single-game win/loss initially or add match scoring. Decide how to record equal stalemate totals and any repeated-position limit.

## 12. Single-player adaptation

- A human plays against a computer using the same legal moves and priorities.
- The computer continues during its turn, then stops when its turn ends. The human can act only during their turn.
- The computer must not inspect hidden stock or reserve cards when choosing moves.
- The engine enforces the selected compulsory-move setting for both players and reports why a command is rejected. Calling Crapette is available only when enabled.
- Save and restore the active player, face-up stock card, all piles, recycle counts and any pending turn state.

**Editable decisions:** Choose whether to show a turn handoff animation, how quickly the computer plays, and whether to support undo. These are app choices.

## 13. Acceptance examples

1. A reserve ace can be played to an empty foundation. With skipping disabled, attempting a tableau move first is rejected. With skipping enabled, an otherwise legal tableau move is permitted.
2. A visible tableau five of hearts can go on a six of clubs. A six of diamonds cannot go on a seven of hearts.
3. A player with a nonempty reserve and an empty house cannot reveal a stock card until the house is filled or the reserve is exhausted.
4. A spade nine can be loaded onto the opponent's spade ten or eight, but not a heart ten.
5. A discarded last stock card ends the turn. Recycling waits until the next time that player needs to reveal a stock card.
6. A blocked player discards a revealed stock card and hands over the turn. The computer never loops through stock recycling without a turn handoff.
7. Clearing the reserve alone does not win while stock or waste cards remain.
8. A Pagat game rejects direct waste play. In Mum’s variant, playing the top waste card to a legal tableau, foundation or opponent personal pile exposes the next waste card.
9. With Mum’s variant’s default limit, a player can recycle once. A second attempt is rejected and leaves the waste unchanged.
10. A player who has exhausted their recycles can still play available reserve and tableau cards. If no continuation exists, the turn ends.
11. An invalid card placement is rejected in every combination of the two settings.
12. With skipping enabled and calling disabled, a player can skip a compulsory move without a call or penalty.
13. With skipping and calling enabled, a valid call restores the position before the lower-priority action, performs the compulsory move and ends the turn.
14. With skipping disabled, the engine rejects a skipped compulsory move regardless of the calling setting.

## Sources and variant choices

- [Pagat — Russian Bank](https://www.pagat.com/patience/crapette.html) provides the baseline for available cards, loading, priorities, turn structure and scoring.
- [BM Web — La Crapette](https://www.bmweb.fr/crapette/index.php) describes a French version with shared columns and a narrower compulsory-move penalty.
- [Crapette.org — Les règles du jeu](https://www.crapette.org/regle-crapette/) provides another French presentation of the deal and play.

The published descriptions differ on starting player, waste access and compulsory moves. The decisions above are editable proposals. Review them before changing the engine.
