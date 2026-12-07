# Three Men's Morris

A tiny browser game for two players. Each player has three
pieces: place them on the 3×3 board, then slide one piece at a time to an
adjacent empty square. The first player to make a line of three wins.

**Play it:** https://alfredshingai.dev/three-men-morris/

![Three Men's Morris screenshot](docs/screenshot.png)

## Rules

1. Players take turns placing three pieces each on the 3×3 board.
2. Once all six pieces are placed, the player who placed first moves first.
3. On each turn, move one of your pieces to an adjacent empty square —
   horizontally or vertically. Diagonal moves are not allowed.
4. You cannot jump over a piece or move to a non-adjacent square.
5. The first player to line up three pieces in a row, column, or diagonal wins.
6. If a player has no legal move, that player loses.
7. If the same position occurs three times, the game is a draw.

## Features

- Local two-player play
- Placement and movement phases
- Toggleable legal-move hints
- Keyboard-friendly board navigation
- Persistent scoreboard using `localStorage`
- Responsive, reduced-motion-friendly UI
- No frameworks, no build step, no JavaScript dependencies

## Run locally

The game is plain HTML, CSS, and JavaScript. Because it uses ES modules, serve
the folder with a static server rather than opening `index.html` directly:

```bash
python3 -m http.server 8080
```

Then open <http://localhost:8080>.

## Test

The game logic has a small test suite using Node's built-in test runner:

```bash
npm test
```

## Project structure

```
index.html      Game shell
styles.css      Visual design
game.js         Pure game rules and state
script.js       DOM controller
game.test.js    Rule tests
```

## Contributing

Issues and pull requests are welcome. Please keep the game dependency-free and
add a test for any rule change.

## License

MIT
