# 2039

**2039** is a prime-number twist on Gabriele Cirulli's [2048](http://git.io/2048), built as a zero-dependency static browser game.

Instead of strictly doubling powers of two toward `2048`, tiles enter the 4×4 board as `1` or `2` and merge whenever two colliding tiles **have the same value** *or* **sum to a prime number**. Your goal is to forge the **`2039` tile** — the largest prime number below `2048` — or push even higher.

## Features

- **Prime-sum & equal-value merging:** Slide tiles to double matching numbers (`4 + 4 → 8`) or combine different numbers into a prime (`2 + 3 → 5`, `4 + 7 → 11`, `6 + 11 → 17`).
- **Long-press prime hints:** Press and hold any tile to pop up a transient box showing the next 5 reachable primes above it and the merge addend needed (`23 (+3)`), automatically filtering out primes that would require unreachable tile values (odd composites like `9` and their power-of-two multiples like `18`).
- **Color-coded number tiers:** Every tile is styled according to its mathematical role — base entering tiles (`1`, `2`), low values (`3`–`7`), dark composite "obstacle" tiles (`>= 8`), eight progressive prime tiers, and crimson win-tier primes (`>= 2039`).
- **Achievements & number discovery grids:** Tracks persistent tile-color tier milestones, a dynamically expanding grid of prime numbers (initially up to `100`, expanding automatically to include all primes up to your highest unlocked prime), and an unlocked-only grid of non-prime numbers (`>= 4`). Ephemeral indicators float above the **Achievements** button whenever new milestones or numbers are reached during gameplay.
- **Light & Dark mode:** Follows your OS `prefers-color-scheme` by default, with a manual toggle persisted in `localStorage` and applied before first paint to avoid flashing.
- **Desktop & mobile controls:** Supports Arrow keys, `WASD`, Vim keys (`h`/`j`/`k`/`l`), `R` to restart, and touch/pointer swipes.
- **Automatic save state:** Resumes your in-progress board and preserves your best score in `localStorage`.
- **Zero build step:** Pure vanilla ES5 JavaScript, static HTML, and CSS custom properties — no bundler, package manager, or runtime dependencies.

## How to Play

| Action | Controls |
| :--- | :--- |
| **Slide tiles** | Arrow keys, `W`/`A`/`S`/`D`, `K`/`H`/`J`/`L`, or swipe on touchscreens |
| **Prime hint** | Long-press any tile (~400ms via touch or mouse) to preview the next 5 reachable primes |
| **Restart** | `R` key or **New Game** button |
| **Achievements** | **Achievements** button to view progress; **Back to Game** or `Esc` to return |
| **Toggle theme** | **Dark Mode** / **Light Mode** button |

### Rules

1. Each move slides every tile on the 4×4 grid as far as possible in the chosen direction.
2. When two tiles collide (and neither has already merged on that turn), they merge if:
   - **They are equal** (`a === b` → `2a`), or
   - **Their sum is prime** (`isPrime(a + b)` → `a + b`).
3. Every merged tile adds its new value to your score.
4. After each valid move, a new tile spawns in a random empty cell (`1` with 90% probability, `2` with 10% probability).
5. Composite numbers `>= 8` turn dark charcoal — they can still merge with an equal tile or with another tile whose sum is prime, so managing them is key to keeping the board alive.
6. The game ends when the grid is full and no adjacent pair of tiles can merge.

## Running Locally

Clone the repository and start the included local dev server (requires Python 3):

```bash
git clone https://github.com/jrhunger/2039.git
cd 2039
./serve.sh        # Serves at http://127.0.0.1:8000/ (or pass a custom port: ./serve.sh 8080)
```

Because the game is completely static, you can also serve the directory with any static HTTP server or open `index.html` directly in a browser.

### Visual Tile Palette Test

While the dev server is running, open `http://127.0.0.1:8000/tests/index.html` to view all 12 tile color states and multi-digit font sizes on a static 4×4 board, complete with a working Light/Dark theme toggle.

---

## Architecture

The application is implemented with vanilla ES5-style browser JavaScript (no bundler, module loader, or runtime dependencies), static HTML, and CSS custom properties for Light/Dark theming.

### Repository Layout

```text
2039/
├── index.html                    # Main game page, DOM skeleton, early theme boot, script tags
├── serve.sh                      # Local static dev server (python3 -m http.server on 127.0.0.1)
├── README.md                     # Project overview, gameplay guide, and architecture documentation
├── js/
│   ├── application.js            # Entry point: boots ThemeManager and GameManager in rAF
│   ├── game_manager.js           # Core controller, rules engine, move/merge logic, global isPrime()
│   ├── grid.js                   # 4×4 board data structure and cell query/serialization helpers
│   ├── tile.js                   # Tile model (position, value, previousPosition, mergedFrom)
│   ├── keyboard_input_manager.js # Event emitter for keyboard, touch/pointer swipes, and UI buttons
│   ├── html_actuator.js          # DOM renderer, tile animations, color/digit classes, overlays
│   ├── local_storage_manager.js  # localStorage wrapper with in-memory fallback (score, state, theme, achievements)
│   ├── achievement_manager.js    # Persistent achievement rules, prime sieve, and shared tile color mapping
│   ├── achievements_view.js      # Achievements page renderer, view switcher, and Esc close handling
│   ├── theme_manager.js          # Light/Dark mode controller synced with OS preference and storage
│   ├── bind_polyfill.js          # Legacy Function.prototype.bind fallback
│   ├── classlist_polyfill.js     # Legacy Element.prototype.classList fallback
│   └── animframe_polyfill.js     # Legacy requestAnimationFrame / cancelAnimationFrame fallback
├── style/
│   ├── main.css                  # Production stylesheet loaded by HTML pages
│   ├── main.scss                 # Sass source mirroring main.css
│   ├── helpers.scss              # Sass mixins/functions (transitions, keyframes, media queries)
│   └── fonts/
│       ├── clear-sans.css        # @font-face declarations for Clear Sans (200, 400, 700)
│       └── ClearSans-*-webfont.{eot,svg,woff}
├── tests/
│   └── index.html                # Visual test harness showing all 12 tile color states & theme toggle
└── meta/
    ├── apple-touch-icon.png      # iOS home screen icon
    └── apple-touch-startup-image-*.png # iOS splash screens
```

### High-Level Design

The game follows a classic **Model–View–Controller (MVC) / Mediator** separation wired together via constructor dependency injection in `js/application.js`.

```mermaid
flowchart LR
    User["User Input<br/>(Keyboard / Touch / Buttons)"]

    subgraph InputTheme["Input & Theme"]
        KIM["KeyboardInputManager"]
        TM["ThemeManager"]
    end

    subgraph Controller
        GM["GameManager<br/>(Rules, State, isPrime)"]
    end

    subgraph Model
        Grid["Grid (4×4 cells)"]
        Tile["Tile instances"]
    end

    subgraph Persistence
        LSM["LocalStorageManager<br/>(localStorage / fakeStorage)"]
    end

    subgraph View
        HA["HTMLActuator"]
        DOM["DOM + style/main.css"]
    end

    User -->|"keydown / swipe / click"| KIM
    User -->|"theme toggle click"| TM
    KIM -->|"events: move, restart, keepPlaying, tileHold"| GM
    GM <-->|"read / mutate / serialize"| Grid
    Grid -->|"contains"| Tile
    GM <-->|"bestScore, gameState"| LSM
    TM <-->|"theme"| LSM
    GM -->|"actuate(grid, metadata)"| HA
    HA -->|"DOM & CSS classes"| DOM
    TM -->|"html[data-theme] & button state"| DOM
```

#### Module Roles & Dependencies

| Component | File | Responsibility | Collaborators |
| :--- | :--- | :--- | :--- |
| **Bootstrap** | `js/application.js` | Waits for `requestAnimationFrame`, then instantiates `ThemeManager` and `GameManager(4, ...)`. | `ThemeManager`, `GameManager`, `KeyboardInputManager`, `HTMLActuator`, `LocalStorageManager` |
| **Controller** | `js/game_manager.js` | Owns game lifecycle, board traversals, equal & prime-sum merging, win/loss detection, `isPrime()`, and reachable-prime hint helpers. | `Grid`, `Tile`, `KeyboardInputManager`, `HTMLActuator`, `LocalStorageManager` |
| **Board Model** | `js/grid.js` | Manages the 4×4 `cells[x][y]` matrix, bounds checks, empty cell lookups, and JSON serialization. | `Tile` |
| **Tile Model** | `js/tile.js` | Represents a single tile (`x`, `y`, `value`) plus animation metadata (`previousPosition`, `mergedFrom`). | None |
| **Input Adapter** | `js/keyboard_input_manager.js` | Normalizes keyboard, swipe, tile long-press, and button interactions into game and hint events. | DOM events |
| **DOM Renderer** | `js/html_actuator.js` | Renders tiles, slide/appear/pop animations, color & digit classes, prime-hint popovers, scores, and end-of-game overlays. | DOM, global `isPrime()` |
| **Storage Adapter** | `js/local_storage_manager.js` | Persists `bestScore`, `gameState`, `theme`, and `achievements` with an automatic `window.fakeStorage` fallback. | `window.localStorage` |
| **Achievements** | `js/achievement_manager.js` | Tracks unlocked primes, composites (`>= 4`), and the 10 tile-color tier milestones; generates dynamic prime grids via sieve and shares `getTileColorClass()`. | `LocalStorageManager`, global `isPrime()` |
| **Achievements View** | `js/achievements_view.js` | Toggles `.play-view` / `.achievements-view`, renders milestones and number grids, and pauses gameplay keyboard input while open. | `AchievementManager`, `GameManager`, DOM |
| **Theme Controller** | `js/theme_manager.js` | Applies light/dark theme via `html[data-theme]`, tracks `prefers-color-scheme`, updates toggle button. | `LocalStorageManager`, `window.matchMedia` |

### Bootstrapping & Script Loading

1. **Pre-paint theme initialization (`index.html` `<head>`):**
   An inline IIFE runs immediately after `<link href="style/main.css">` to read `localStorage.getItem("theme")`. If `"dark"` or `"light"` is stored, it sets `data-theme` on `<html>` before first paint to prevent a flash of the wrong color scheme.
2. **Sequential global scripts (`index.html` `<body>`):**
   Scripts execute in order into the global `window` scope:
   1. Polyfills: `bind_polyfill.js`, `classlist_polyfill.js`, `animframe_polyfill.js`
   2. Components: `keyboard_input_manager.js`, `html_actuator.js`, `grid.js`, `tile.js`, `local_storage_manager.js`, `theme_manager.js`, `game_manager.js`
   3. Entrypoint: `application.js`
3. **Initialization (`js/application.js`):**
   Inside `window.requestAnimationFrame`, the app creates:
   - `new ThemeManager(LocalStorageManager)` — hydrates the `.theme-toggle` button and attaches OS theme change listeners.
   - `new GameManager(4, KeyboardInputManager, HTMLActuator, LocalStorageManager)` — binds input events, restores any saved `gameState` from storage (or initializes a fresh 4×4 grid with 2 starting tiles), and triggers the initial `actuate()` render.

### Core Game Mechanics (`GameManager`, `Grid`, `Tile`)

#### Coordinate System & Data Model

- `Grid` stores a 4×4 array indexed as `cells[x][y]` where `x` is the column (`0..3`, left-to-right) and `y` is the row (`0..3`, top-to-bottom).
- Each occupied cell holds a `Tile` instance with:
  - `x`, `y`: current grid coordinates.
  - `value`: numeric tile value (defaults to `1` if omitted).
  - `previousPosition`: `{ x, y }` snapshot captured at the start of a move so CSS can animate the tile sliding from its old cell to its new cell.
  - `mergedFrom`: `[tileA, tileB]` references attached to a newly merged tile so the renderer can animate the two source tiles converging beneath it and prevent double-merges in a single turn.

#### Turn Execution Pipeline (`GameManager.prototype.move`)

```mermaid
sequenceDiagram
    participant Input as KeyboardInputManager
    participant GM as GameManager
    participant Grid as Grid / Tile
    participant Store as LocalStorageManager
    participant View as HTMLActuator

    Input->>GM: emit("move", direction)
    GM->>GM: isGameTerminated()? (abort if true)
    GM->>Grid: prepareTiles() (savePosition, clear mergedFrom)
    GM->>GM: getVector(direction) & buildTraversals(vector)
    loop Every cell from farthest edge inward
        GM->>Grid: findFarthestPosition(cell, vector)
        alt next.value === tile.value && !next.mergedFrom
            GM->>Grid: Merge into Tile(value * 2), add score
        else isPrime(next.value + tile.value) && !next.mergedFrom
            GM->>Grid: Merge into Tile(tile.value + next.value), add score
        else No merge
            GM->>Grid: moveTile(tile, farthest)
        end
    end
    opt At least one tile moved
        GM->>Grid: addRandomTile() (90% 1, 10% 2)
        GM->>GM: movesAvailable()? -> set over = true if none
        GM->>Store: update bestScore & save/clear gameState
        GM->>View: actuate(grid, metadata)
    end
```

Key details of the rules engine:

- **Direction vectors:** `0` = Up `(0, -1)`, `1` = Right `(1, 0)`, `2` = Down `(0, 1)`, `3` = Left `(-1, 0)`.
- **Traversal order (`buildTraversals`):** Iterates from the edge in the direction of movement backward (`x` reversed when moving Right; `y` reversed when moving Down) so leading tiles settle before trailing tiles evaluate collisions.
- **Merging rules:** When a moving tile encounters an adjacent blocking tile (`next`) that has not already merged this turn (`!next.mergedFrom`):
  1. **Equal merge:** `next.value === tile.value` produces a merged tile with value `tile.value * 2`.
  2. **Prime-sum merge:** `isPrime(next.value + tile.value)` produces a merged tile with value `tile.value + next.value`.
  - Both branches record `merged.mergedFrom = [tile, next]`, update `tile` to the merge coordinates for slide convergence, and add `merged.value` to `this.score`.
- **Spawning (`addRandomTile`):** After any valid move, inserts a new tile in a uniformly random empty cell with value `1` (90% chance) or `2` (10% chance). New games start with `startTiles = 2` tiles.
- **Game over detection (`movesAvailable`):** Play continues while either an empty cell exists (`grid.cellsAvailable()`) or any pair of orthogonally adjacent tiles can merge via equality or prime sum (`tileMatchesAvailable()`).
- **Primality & reachable-tile helpers (`isPrime`, `isReachableTileValue`, `getNextReachablePrimes`):** Global helpers in `js/game_manager.js`. `isPrime()` uses trial division from `2` to `Math.sqrt(n)` and is shared by `GameManager` and `HTMLActuator.colorClass`. `isReachableTileValue()` strips factors of `2` and checks `n === 1 || isPrime(n)` so `getNextReachablePrimes()` skips primes that would require impossible odd-composite (or `2^k × odd-composite`) addends.

### Rendering & Animation (`HTMLActuator` + CSS)

`HTMLActuator` bridges the in-memory `Grid` to the DOM inside `.tile-container`, `.score-container`, `.best-container`, and `.game-message`.

#### DOM Diffing & Frame Timing

On every `actuate(grid, metadata)` call, inside `window.requestAnimationFrame`:

1. `.tile-container` is completely cleared and rebuilt from `grid.cells`.
2. Each `Tile` is rendered as `<div class="tile ..."><div class="tile-inner">VALUE</div></div>` using 1-indexed position classes (`tile-position-1-1` through `tile-position-4-4`) mapped in CSS to `transform: translate(Xpx, Ypx)`.
3. Three CSS-driven animation paths are triggered based on tile metadata:
   - **Slide (`tile.previousPosition` is set):** The wrapper is initially placed at `previousPosition`. A nested `requestAnimationFrame` replaces the position class with the destination coordinates, triggering the `100ms ease-in-out` CSS `transform` transition.
   - **Merge (`tile.mergedFrom` is set):** Adds `tile-merged` (plays the `pop` scale keyframe for `200ms` after a `100ms` delay, at `z-index: 20`) and recursively invokes `addTile()` for both source tiles so they visually slide into the merge cell right before the pop.
   - **Spawn (new tile):** Adds `tile-new` (plays the `appear` fade/scale keyframe for `200ms` after a `100ms` delay).
4. **Score updates (`updateScore` / `updateBestScore`):** Rewrites the score text; if the score increased, appends a `.score-addition` element (`+N`) animated upward via the `move-up` keyframe (`600ms`).
5. **Win / Loss Overlays (`message` / `clearMessage`):** When `metadata.terminated` is true, adds `.game-over` (`"Game over!"`) or `.game-won` (`"You win!"`, revealing the `.keep-playing-button`) to `.game-message`, which fades in over `800ms` after a `1200ms` delay.

#### Tile Color Classification (12 Visual States)

`HTMLActuator.prototype.colorClass(value)` classifies every tile into one of 12 semantic color classes styled via CSS custom properties in `style/main.css`:

| Class | Matching Values | Visual Role (Light / Dark) |
| :--- | :--- | :--- |
| `tile-color-base` | `1`, `2` | Entering tiles (warm beige / neutral slate) |
| `tile-color-low` | `3`–`7` | Early merged values (soft tan / warm taupe) |
| `tile-color-composite` | Non-primes `>= 8` | Composite "obstacle" numbers (charcoal / muted slate blue) |
| `tile-color-p1` | Primes `9`–`15` (`11`, `13`) | Prime tier 1 (light orange / muted copper) |
| `tile-color-p2` | Primes `17`–`31` | Prime tier 2 (orange / burnt sienna) |
| `tile-color-p3` | Primes `37`–`61` | Prime tier 3 (coral / terracotta) |
| `tile-color-p4` | Primes `67`–`127` | Prime tier 4 (gold + subtle glow) |
| `tile-color-p5` | Primes `131`–`251` | Prime tier 5 (richer gold + glow) |
| `tile-color-p6` | Primes `257`–`509` | Prime tier 6 (deeper gold + glow) |
| `tile-color-p7` | Primes `521`–`1021` | Prime tier 7 (brighter gold + glow) |
| `tile-color-p8` | Primes `1031`–`2029` | Prime tier 8 (brightest gold + glow) |
| `tile-color-win` | Primes `>= 2039` | Target / win-tier prime (vivid red / crimson glow) |

#### Dynamic Font Scaling

To accommodate multi-digit primes and composites, `HTMLActuator.addTile` attaches digit-count classes that step down `.tile-inner` font sizes:

| Class | Value Range | Desktop Font Size | Mobile (`<= 520px`) Font Size |
| :--- | :--- | :--- | :--- |
| *(default)* | `1`–`99` | `55px` | `35px` |
| `tile-digits-3` | `100`–`999` | `45px` | `25px` |
| `tile-digits-4` | `1000`–`9999` | `35px` | `15px` |
| `tile-digits-5` | `>= 10000` | `30px` | `12px` |

### Input Handling (`KeyboardInputManager`)

`KeyboardInputManager` implements a minimal pub/sub bus (`on(event, cb)` / `emit(event, data)`) translating hardware and UI events into three abstract game events:

- **`move` (`0 | 1 | 2 | 3`):**
  - **Keyboard:** Arrow keys, `WASD`, and Vim keys (`h`/`j`/`k`/`l`) when no modifier key (`Alt`, `Ctrl`, `Meta`, `Shift`) is held. Calls `event.preventDefault()` to stop page scrolling.
  - **Touch / Pointer Swipes:** Listens on `.game-container` for `touchstart`/`touchmove`/`touchend` (or legacy IE10 `MSPointer*` events). Ignores multi-touch gestures, suppresses default touch scrolling, and emits a move along the dominant axis once drag distance exceeds `10px`.
- **`restart`:**
  - Triggered by the `R` key (without modifiers), `.restart-button` ("New Game"), or `.retry-button` ("Try again").
- **`keepPlaying`:**
  - Triggered by `.keep-playing-button` ("Keep going") on the win overlay.
- **`tileHold` (`{ x, y }`) / `tileHoldRelease` / `dismissHint`:**
  - Triggered by a `400ms` touch or primary-mouse long-press on a `.tile` (cancels if dragged past `10px`, suppresses accidental swipe on release, and suppresses `contextmenu` on `.game-container`).
  - Releasing starts a `3000ms` auto-hide timer in `HTMLActuator`; any keypress, move, restart, outside click/tap, or window resize emits `dismissHint` immediately.

All UI buttons are bound to both `click` and `touchend`/`MSPointerUp` for snappy mobile response.

### Persistence (`LocalStorageManager`)

`LocalStorageManager` probes `window.localStorage` with a write/delete test at construction time. If `localStorage` throws (e.g., restricted private browsing or disabled storage), it seamlessly falls back to an in-memory `window.fakeStorage` shim.

| Storage Key | Type | Managed By | Lifecycle |
| :--- | :--- | :--- | :--- |
| `bestScore` | Numeric string | `GameManager` | Updated whenever `score > bestScore`; persists across restarts. |
| `gameState` | JSON string | `GameManager` | Saved after every move as `{ grid: { size, cells }, score, over, won, keepPlaying }`. Cleared on `restart()` or when `over === true` (preserved on win so refreshing after winning keeps the board). |
| `theme` | `"dark"` \| `"light"` | `ThemeManager` | Written only when the user explicitly clicks the theme toggle; absent by default so OS preference is followed. |
| `achievements` | JSON string | `AchievementManager` | Persists `{ version, primes, composites, milestones }` across games and restarts. |

### Theming & Responsive Layout (`ThemeManager` + `style/`)

#### Theme Precedence

CSS custom properties (`--bg-color`, `--board-bg`, `--tile-*-bg`, `--tile-*-shadow`, etc.) are defined in `style/main.css` with three layers of precedence:

1. **Explicit user choice:** `html[data-theme="dark"]` (or `"light"`, which falls through to `:root`). Set early by the inline `<head>` script and updated on toggle by `ThemeManager`.
2. **System preference:** `@media (prefers-color-scheme: dark)` targeting `html:not([data-theme="light"])`.
3. **Default fallback:** `:root` light palette.

`ThemeManager` keeps the `.theme-toggle` button's label (`"Light Mode"` / `"Dark Mode"`) and `aria-pressed` attribute synchronized with the active theme, and subscribes to `matchMedia("(prefers-color-scheme: dark)")` changes whenever no explicit override is saved.

#### Responsive Layout & UI Sections

- **Desktop (`> 520px`):** `500px × 500px` board (`106.25px` grid cells, `107px` tiles, `15px` gutter).
- **Mobile (`<= 520px`):** `280px × 280px` board (`57.5px` grid cells, `58px` tiles, `10px` gutter), recalculated pixel offsets for all 16 `tile-position-X-Y` classes, and a side-by-side intro + stacked `.game-controls` header.
- **Collapsible info panels:** "How to play" and "Credits" live in native `<details class="info-section">` accordions below the board to keep the main play area compact.

### Notable Implementation Quirks & Maintainer Notes

1. **Win threshold vs. win tile color (`2048` vs. `2039`):**
   - `HTMLActuator.prototype.colorClass` assigns `tile-color-win` (red) to primes `>= 2039`, and `index.html` advertises the goal as the **2039 tile**.
   - However, `GameManager.prototype.move` still checks `merged.value === 2048` (equal-merge branch) and `merged.value >= 2048` (prime-merge branch) before setting `this.won = true`. Reaching `2039` displays the red win tile style, while the `"You win!"` overlay triggers at `>= 2048`.
2. **Implicit global dependency on `isPrime()`:**
   - `HTMLActuator.prototype.colorClass` (`js/html_actuator.js`) calls `isPrime(value)`, which is defined as a global function in `js/game_manager.js`. Although `html_actuator.js` is loaded earlier in `index.html`, this works because `colorClass` is only invoked at runtime after all scripts have parsed.
3. **Stylesheet build workflow:**
   - `index.html` and `tests/index.html` link directly to `style/main.css`. There is no automated Sass build step in the repo; edits to `style/main.scss` must be compiled (or mirrored) into `style/main.css` to take effect.
4. **Instance property shadowing on `keepPlaying`:**
   - `GameManager.prototype.keepPlaying` sets `this.keepPlaying = true` on the instance, shadowing the prototype method of the same name. This works because `this.keepPlaying.bind(this)` is captured in the constructor before the first win, though invoking `gameManager.keepPlaying()` directly after winning would fail.
5. **Missing favicon asset:**
   - `index.html` references `favicon.ico`, which is not currently checked into the project root.

---

## Credits

- Derivative of [2048](http://git.io/2048) created by [Gabriele Cirulli](http://gabrielecirulli.com), based on [1024 by Veewo Studio](https://itunes.apple.com/us/app/1024!/id823499224) and conceptually similar to [Threes by Asher Vollmer](http://asherv.com/threes/).
- Hacked into **2039** by the [Gangstagrass](http://gangstagrass.com) posse.
