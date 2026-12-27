# Rules compliance audit

Independent section reviews of engine commit `a90d230`, before the changes following this audit. References are to [RULES.md](specs/RULES.md), [game.js](src/domain/game.js), [computer.js](src/adapters/computer.js) and [table-ui.js](src/adapters/table-ui.js).

| Section | Result at audited commit | Findings |
| --- | --- | --- |
| 1 Vocabulary | Partial | Piles, ranks and suits exist. Available revealed stock cards, turns and compulsory moves lack engine state. |
| 2 Objective | Fails | `apply` additionally checks for original-deck cards in the tableau when deciding victory. The rules exclude tableau cards. |
| 3 Setup | Pass | Two decks, reserve, stock, tableau, foundations and empty waste are dealt in the specified quantities. |
| 4 Starter | Fails | `deal` does not compare reserve ranks, corresponding tableau cards or randomize a complete tie. |
| 5 Turn structure | Fails | Drawing immediately places the card on waste. There is no discard command or active-player handoff. |
| 6 Available cards | Partial | Reserve, tableau and variant-specific direct waste access exist. Revealed stock and active-player restrictions are missing. |
| 7 Destinations | Pass | Suit/rank, alternating tableau, single-card movement and loading onto nonempty opponent piles are checked. |
| 8 Compulsory moves | Fails | Empty houses prioritize reserve, but foundation priority and restrictions before drawing are absent. |
| 9 Recycling | Fails | Order is preserved, but recycling has no per-player limit or persisted counts. |
| 10 Illegal moves and calling | Partial | Illegal commands are rejected without mutation. Rejection reasons, skip settings and calling/rollback are absent. |
| 11 Ending and scoring | Fails | Victory incorrectly depends on tableau ownership. Stalemate and match scoring are absent. |
| 12 Single-player | Fails | The UI schedules the computer after each human action. The computer probes hidden stock cards. Turn state is not saved. |
| 13 Acceptance examples | Partial | Tests cover placement, some recycling and waste access. Turn handoff, limits, priorities, calling and stalemate lack coverage. |

The specification marks calling penalties and match scoring decisions as editable. These require confirmation before implementing those decisions.

## Follow-up changes

The current implementation now tracks the active player, revealed stock card and per-player recycle counts. Discard hands over the turn, foundation priorities are enforced for Mum’s default, and the starter is selected from the dealt cards. Victory checks the personal piles only, and the computer no longer searches hidden stock.

Calling Crapette, configurable skipping, detailed rejection reasons, stalemate detection and match scoring remain unimplemented. Pagat currently allows skipping compulsory moves without a calling mechanism. Legacy saves start with zero recorded recycles because earlier saves did not track them.
