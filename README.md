# Rooklight

A chess analysis board that runs in the browser.

- Import the latest five games of any Chess.com username, or paste a PGN or FEN
- Move ratings from Brilliant to Blunder, accuracy scores and an evaluation graph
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
| `public/engine17.js`, `public/engine17.wasm` | Stockfish 17.1 browser build |
| `public/stockfish.js` | Older Stockfish build, used only if the first one can't start |

Stockfish is free software under GPL v3 (`public/engine-licence.txt`). Source: https://github.com/nmrugg/stockfish.js and https://github.com/niklasf/stockfish.js
