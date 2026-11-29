# Mobile Games

Tile, gem and logic puzzle games that run in any mobile browser. Plain HTML, CSS and
JavaScript modules: no build step, no dependencies, works offline once loaded.

| Game | Folder | What it is |
| --- | --- | --- |
| **Mahjong Pairs** | `mahjong/` | Mahjong solitaire: remove matching pairs of free tiles. Layouts: Turtle, Pagoda, Butterfly, Pyramid. Every deal can be cleared. Undo, hint, shuffle, best times. |
| **Jewel Mosaic** | `mosaic/` | A jewel picture where every jewel starts in the wrong slot. Each slot shows the colour it needs; move jewels straight into free matching slots, or park them in a 4-slot tray to free space. *Groups* mode moves touching same-colour jewels together, keeping their shape. 15 pictures, undo, hints, progress saved. |
| **Crowns** | `queens/` | Queens logic puzzle: place one crown in every row, column and coloured region, with no two crowns touching (not even diagonally). 200 puzzles from 6×6 to 12×12, each with exactly one solution, ordered by size and difficulty. × notes, drag to mark, optional auto-marking, hints, best times. |
| **Prism Painter** | `paint/` | Match three where every cleared square gets painted. Fill the canvas to reveal a hidden pixel-art picture. 10 pictures, then harder repeats. |
| **Gemfall** | `gems/` | Match three with four modes: Classic (target score in limited moves), Blitz (90 seconds), Shift (slide whole rows and columns), Zen (endless). |

Special gems in the match-three games: a line of four makes a line gem (clears its
row or column), an L or T shape makes a bomb (clears 3×3), a line of five makes a
prism (swap it with a gem to clear every gem of that colour).

## Install it

The hub and each game install as an app of their own, with its own icon. On Android or a desktop
Chrome or Edge, open a game and choose **Install the app** in its menu or help (☰ or ?), or the
browser's own Install / Add to Home screen; on an iPhone or iPad, tap **Share** then **Add to Home
Screen** in Safari. Installed, a game opens full screen from its icon. Every game plays offline,
installed or not, once a page of the site has been opened online: all five are cached together.
Progress and best scores stay in the browser.

## Run locally

```sh
python3 -m http.server 8000   # then open http://localhost:8000
npm test                      # mahjong deals + queens puzzles checks (Node 16+)
node tools/gen-queens.mjs     # regenerate queens/puzzles.js (fixed seed)
```

## Layout

- `shared/` – styles, helpers, gem artwork and the match-three engine (`match3.js`) used by Gemfall and Prism Painter.
- `mahjong/game.js` – pure mahjong logic (free-tile rule, solvable dealer), tested in `tests/`.
- `sw.js` – offline cache, one for the hub and every game. Pages and code come from the network
  first, so a new deploy shows on the next load. The Pages workflow (`.github/workflows/pages.yml`)
  stamps `__BUILD__` with the commit id, which replaces the old cache.
- `<game>/manifest.webmanifest` and `<game>/icons/` – each game installs as its own app (the
  icons are rendered from `icons/icon.svg` and `icons/maskable.svg`).

Progress and best scores are stored in the browser's `localStorage`.

## Publishing on Wavedash

Each game is its own game on [Wavedash](https://wavedash.com) ([docs](https://docs.wavedash.com)),
configured in `wavedash/<game>/wavedash.toml` (`gems`, `mahjong`, `mosaic`, `paint`, `queens`).

1. **Create the game** in the Wavedash Developer Portal, or with the CLI (`curl -fsSL
   https://wavedash.com/cli/install.sh | sh`, `wavedash auth login`, then `wavedash project create
   --title "Crowns" --team-id <TEAM_ID>`).
2. **Set its id**: `game_id` in its `wavedash.toml`, or, to keep it out of the repository,
   `WAVEDASH_GAME_ID_<GAME>` in the environment and as a repository variable (Settings › Secrets and
   variables › Actions › Variables), e.g. `WAVEDASH_GAME_ID_QUEENS`.
3. **Upload a build**: `sh tools/wavedash.sh [game]` copies each game into `wavedash/<game>/build/`
   (its page as `index.html`, with `shared/`; no hub, no offline copy) and, with the CLI on `PATH`
   and `WAVEDASH_TOKEN` set, runs `wavedash build push`. Without the CLI (or with
   `WAVEDASH_DRY_RUN=1`) it only says what it would push. On GitHub: Actions › Wavedash › Run
   workflow, with the secret `WAVEDASH_TOKEN`.
4. **Publish it**: `wavedash publish <BUILD_ID>` (the id `build push` printed), or in the Developer
   Portal.

On Wavedash the game stays behind Wavedash's loading screen until it calls `Wavedash.init()`: each
game does it through `shared/wavedash.js` once its board is drawn. Elsewhere (GitHub Pages, `python3
-m http.server`) there is no `Wavedash` object and the call does nothing.

## Publishing on itch.io

The same builds go to [itch.io](https://itch.io) with
[butler](https://itch.io/docs/butler/), each to its own page as an HTML5 build: `gems` at https://sirmmo.itch.io/gemfall, `mahjong` at https://sirmmo.itch.io/mahjong-pairs, `mosaic` at https://sirmmo.itch.io/jewel-mosaic, `paint` at https://sirmmo.itch.io/prism-painter, `queens` at https://sirmmo.itch.io/crowns.
`sh tools/itch.sh [game]` builds them as for Wavedash and runs `butler push <build>
sirmmo/<page>:html5`; without butler, or with `ITCH_DRY_RUN=1`, it only says what it would push.
In CI, Actions > Itch > Run workflow does the same, with the repository secret `BUTLER_API_KEY`
(an API key from https://itch.io/user/settings/api-keys). Each page must exist on itch.io before
its first push (Dashboard > Create new project, kind HTML); after the first upload, tick "This
file will be played in the browser" on it once.

