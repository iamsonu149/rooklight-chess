# Rooklight

A chess analysis board that runs in the browser.

- Import the latest five games of any Chess.com username, or paste a PGN or FEN
- Move ratings from Brilliant to Blunder, tuned to sit close to Chess.com's, accuracy scores and an evaluation graph
- Brilliant moves by players rated 2000 and up have their own rule, tuned on top players' games
- Every game is searched to the same depth with the same limits, so it always gets the same ratings
- A reason for every mistake, and **Show why** plays the moves that punish it on the board
- Shows where a game left known openings, and reads moves, reasons and game summaries aloud with the browser's own voice
- The material difference beside each player, and a **Material** button that colours the extra pieces on the board
- Top three engine moves as arrows on every position, and any piece can be moved to try an idea

Everything is static. Analysis runs on the visitor's own device, and results are kept in that browser's storage.

## Run it locally

```
npx serve public
```

## Deploy

Vercel serves the `public` folder as it is. No framework and no build step.

## Files

| File | What it is |
| --- | --- |
| `public/index.html` | Page and styles |
| `public/app.js` | Board, import, analysis and move ratings |
| `public/chess.js` | Chess rules, by Jeff Hlywa (BSD licence, in the file) |
| `public/explain.js` | Works out why a move was bad from the engine's line |
| `public/openings.json` | Opening positions, built from the [Lichess openings list](https://github.com/lichess-org/chess-openings) (CC0) |
| `public/engine19.js`, `public/engine19.wasm` | Stockfish 19 lite, single-threaded browser build |
| `public/stockfish.js` | Older Stockfish build, used only if the first one can't start |

Stockfish is free software under GPL v3 (`public/engine-licence.txt`). Source: https://github.com/nmrugg/stockfish.js and https://github.com/niklasf/stockfish.js
