# Chess Coach

Free chess game review, opening trainer and coach that runs entirely in the browser.

**Open it: https://kemonoo.github.io/chess-coach/**

- Loads public games from Chess.com or Lichess by username, or from a pasted PGN.
- Reviews them with Stockfish 19: evaluation bar, move labels from brilliant to blunder, key moments, accuracy.
- Shows win rates per opening and trains opening lines from memory, against the moves people at your level really play.
- Coaches you: set a goal, see what costs you games, and do a daily training built from your own games, openings and puzzles.

Games, reviews and progress stay in your browser. Settings has a backup file for moving them to another device.

## Run it locally

`node serve.mjs site`, then open http://localhost:5177/. There is no build step. Tests: `node --test tests/*.test.mjs`.

`tools/` rebuilds the opening book and puzzle files from the Lichess sources below (put the opening `.tsv` files in `raw/`).

## Credits and licences

This project is GPL-3.0-or-later (see `LICENSE`). It includes:

| Part | Licence |
| --- | --- |
| [Stockfish.js 19 lite](https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.2), based on [Stockfish](https://github.com/official-stockfish/Stockfish) | GPL-3.0 |
| [Chessground 9.2.1](https://github.com/lichess-org/chessground), changed so knight arrows are drawn as an L | GPL-3.0-or-later |
| [chess.js 1.4.0](https://github.com/jhlywa/chess.js) by Jeff Hlywa | BSD-2-Clause, text in `site/vendor/LICENSES.txt` |
| Pieces by Colin M.L. Burnett | GPL-2.0-or-later |
| [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) font | OFL-1.1, text in `site/vendor/LICENSES.txt` |
| [Impact Sounds](https://kenney.nl/assets/impact-sounds) and [Interface Sounds](https://kenney.nl/assets/interface-sounds) by Kenney, mixed | CC0 |
| [Games](https://database.lichess.org/#standard_games) (how often moves are played), [opening names](https://github.com/lichess-org/chess-openings) and [puzzles](https://database.lichess.org/#puzzles) by Lichess | CC0 |

Not affiliated with Chess.com, Lichess or Chessigma.
