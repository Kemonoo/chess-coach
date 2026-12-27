# Chess Coach: where things stand (26/12/2026)
Free personal version of Chessigma. Approved design: 1a + 1c's key-moment strip, 2b, 3a (mockups/). First version built and working in `site/` (plain web files, no build step).
Run: double-click `Start Chess Coach.cmd`, or `node serve.mjs site`, then http://localhost:5177/
- `site/js`: app (pages), queue (background reviews), engine (Stockfish workers), judge (labels, accuracy, comments), tactics (forks, pins, sacrifices), book (openings), store (browser storage, spaced repetition), view-*.
- Data, rebuilt with `tools/`: `build-book.mjs` (needs raw/*.tsv; every position scored at depth 14), `build-puzzles.mjs` (first 45 MB of the Lichess set).
- Tests: `node --test tests/*.test.mjs`; `tests/tactics-score.mjs` scores tactic detection against Lichess tags; `tests/weak.mjs` prints labels for weak games.
Tactic detection vs Lichess tags: hanging 100%, skewer 87%, fork 85%, trapped 73%, discovered 53%, pin 44%.
Not tested: "players near you" numbers (need a Lichess token).
Hints are two steps everywhere (mark the piece, then the arrow). Sounds: `sound.js`, all board changes go through `Board.set`; files in `site/sounds` = set 2a, chosen 27/12, cut from real CC0 Freesound chess recordings by `tools/build-sounds.py`. Kemonoo wants heavy hardwood knocks: no chimes, no computer-made tones. Answer sounds wait for the move to land. `vendor/chessground.js` is changed: L-shaped knight arrows.
Testing: use `node serve.mjs site 5178`, a separate address, so real progress on 5177 stays untouched.
Labels change? Raise VER in queue.js so stored reviews are re-judged.
Licences: Stockfish and Chessground GPL-3; publishing the site means sharing its source.
Online: https://kemonoo.github.io/chess-coach/ (public repo Kemonoo/chess-coach). A push to main runs the tests and publishes `site/`.
Progress is stored per browser; the backup file in Settings moves it.
Move names in coach text: `coach(box,title,text,refs)` in ui.js + `Board.names`; hover or tap shows the move (red = mistake).
Own moves in a review (view-review.js: `vary`, `tryMove`, `own`, `best`): live score, best-reply arrow, next = play the best move, `Back to the game` = resume. `Board.point` updates only the arrow so drags are not interrupted; the board re-measures itself on every pointerdown (it ignored moves after the page shifted).
Opening lines (book.js `lines`): main = opponents' real moves by rating band, punish = the opponent makes a real mistake, named = the encyclopedia. Counts: `tools/count-games.mjs` on 876,812 non-bullet Lichess games from the start of October 2026 (raw/counts.json), merged by `tools/build-book.mjs`, which also makes the Cow lines. Band comes from your rating (Chess.com to Lichess offset is a guess in `bandOf`), changeable on each opening's page.
Browse page (`view-browse.js`, #/browse, linked from Openings): 1a cards + 1b big board, chosen 27/12. Phones show the board as its own page. FUN and MORE hold the hand-picked cards, TXT the one-line descriptions. `is()` in book.js lets a variation such as the Najdorf be trained like a family. Learned lines store fam/c/name/fen on their card, so Training brings any due line back (`dueLine`).
Publishing (27/12, owner's rule): always publish finished, tested changes to the website without asking; testing happens there, not through the .cmd file.
27/12: Explore shows the best move for whoever is to move, and › plays it. The Cow has 49 lines (7 setup, 42 in the new `attack` group: pawn hits a piece, pushes into the centre, or gives away an edge pawn), built by `cow()` in build-book.mjs. Opponent choices there are Stockfish-checked (at most about a pawn worse), not counted from real games.
Coach, built 27/12 from mock-ups 1a + message and "Is it working?" of 1c, 2a, 3a, 3b (mockups/coach.html):
- `coach.js`: no screen, tested in tests/coach.test.mjs. `slips` sorts each own mistake (10%+ winning chances lost) under a weak spot, `diagnose` adds them up over the last 30 reviewed games, `plan` fills the minutes (70% what costs you most, 30% fixed mix, more for what was not trained lately). COST (minutes per item) and PACE (rating points a month) are guesses.
- `view-coach.js`: home, goal, `todayView` (runs exercises in a row), safeView, winView. Mistakes, puzzles and lines are the normal views with a `flow` object ({n, secs, add, done}). The day's training is in localStorage `cc-day`; results per day in `cfg.log`, goal in `cfg.goal`.
- `file.js`: optional self-updating file (Chrome and Edge on a computer), merges what another computer wrote before writing. Tested with a stand-in file, not yet with the real file window or Google Drive.
- Games now keep clock times (`clk`, `base`); older stored games get them at the next sync.
"Why" panel, built 27/12 from mock-ups 1a + 1b + 2b:
- `why.js` (no screen, tests/why.test.mjs): scores the position after a move, and again with the other side's turn skipped. A threat is shown only if skipping gains 1.5 pawns or more AND wins something concrete (mate, a pin, or a capture). On 100 random book positions: 23 threats, 12 with no reason in words. The thresholds are guesses.
- `view-why.js`: `whyPanel(box,board)` with `set(fen,eval)` or `line(fen,moves,title)`; `explain(fen,move)` runs on a second engine (`think`). Used in Explore, reviews, mistakes and puzzles; lessons and Fix this first use `explain` only.
- Board: green 1 = best move, blue 2 = what it threatens, red ring = target, dashed = what stands behind it. `Board.later` holds back redraws while a named move is being shown.
- Moves are written as a piece picture and square (`fig`, `mvb` in ui.js), never bare letters where there is a board. Lists of opening lines still use letters.
