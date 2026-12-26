# Chess Coach: where things stand (26/12/2026)
Free personal version of Chessigma. Approved design: 1a + 1c's key-moment strip, 2b, 3a (mockups/). First version built and working in `site/` (plain web files, no build step).
Run: double-click `Start Chess Coach.cmd`, or `node serve.mjs site`, then http://localhost:5177/
- `site/js`: app (pages), queue (background reviews), engine (Stockfish workers), judge (labels, accuracy, comments), tactics (forks, pins, sacrifices), book (openings), store (browser storage, spaced repetition), view-*.
- Data, rebuilt with `tools/`: `build-book.mjs` (needs raw/*.tsv; every position scored at depth 14), `build-puzzles.mjs` (first 45 MB of the Lichess set).
- Tests: `node --test tests/*.test.mjs`; `tests/tactics-score.mjs` scores tactic detection against Lichess tags; `tests/weak.mjs` prints labels for weak games.
Tactic detection vs Lichess tags: hanging 100%, skewer 87%, fork 85%, trapped 73%, discovered 53%, pin 44%.
Not tested: "players near you" numbers (need a Lichess token).
Hints are two steps everywhere (mark the piece, then the arrow). Sounds: `sound.js`, all board changes go through `Board.set`; files in `site/sounds` (Kenney, CC0). `vendor/chessground.js` is changed: L-shaped knight arrows.
Testing: use `node serve.mjs site 5178`, a separate address, so real progress on 5177 stays untouched.
Labels change? Raise VER in queue.js so stored reviews are re-judged.
Licences: Stockfish and Chessground GPL-3; publishing the site means sharing its source.
Online: https://kemonoo.github.io/chess-coach/ (public repo Kemonoo/chess-coach). A push to main runs the tests and publishes `site/`.
Progress is stored per browser; the backup file in Settings moves it.
Move names in coach text: `coach(box,title,text,refs)` in ui.js + `Board.names`; hover or tap shows the move (red = mistake).
Known problems, not built yet (26/12 feedback): opponent moves in lines come from the list of NAMED openings, not from real play. 201 of 4,173 lines contain an opponent move that loses a pawn or more, and "most useful first" really sorts by number of named variations. Proposed: count real Lichess games by rating, a separate "Punish this" group, and a page to browse all openings incl. the Cow (not in the list). Mock-up first.
Own moves in a review (view-review.js: `vary`, `tryMove`, `own`, `best`): live score, best-reply arrow, next = play the best move, `Back to the game` = resume. `Board.point` updates only the arrow so drags are not interrupted; the board re-measures itself on every pointerdown (it ignored moves after the page shifted).
