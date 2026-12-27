# Vallam Rhythm — Architecture & Technical Design

## Zero-Build Stack
- Pure **HTML5 Canvas 2D**, **vanilla JavaScript ES modules**, **CSS3**, and the native **Web Audio API**.
- **No bundler, no framework, no build step** — runs directly from any static server or **GitHub Pages**.

## Module Flow

```mermaid
flowchart TD
    Main["src/main.js (Input & Bootstrap)"] --> Game["src/game.js (State Machine & Races 1–3)"]
    Main --> UI["src/ui.js (DOM HUD & Overlays)"]

    Game --> Audio["src/audio.js (Web Audio + Clock)"]
    Game --> Rhythm["src/rhythm.js (Scheduler & Timing Judge)"]
    Game --> Boat["src/boat.js (Player Chundan Vallam)"]
    Game --> Rivals["src/rivals.js (2 AI Rival Crews)"]
    Game --> Obs["src/obstacles.js (Logs & Cross-Waves)"]
    Game --> Render["src/renderer.js (Backwaters & Pookalam)"]

    Rhythm -.->|"reads AudioContext.currentTime"| Audio
    Boat -.->|"oar phase synced to beat"| Rhythm
```

## Audio-Clock Synchronization

`src/audio.js` exposes `getClockTime()`, returning `AudioContext.currentTime` whenever the audio context is running (with a smooth `performance.now() / 1000` fallback before user unlock).

Both real-time systems read this **single authoritative clock**:
1. **Look-ahead percussion scheduler (`src/rhythm.js`)** schedules **Maddalam** bass, **Chenda** stick strikes, **Elathalam** off-beat cymbals, and original pentatonic **Vanchipattu** tones `140 ms` ahead of real time to avoid frame-rate jitter.
2. **Input timing judge (`judgeInput`)** measures signed millisecond offset `(now - nearestBeatTime) * 1000`:
   - `|delta| ≤ 78 ms` → **Perfect** (`+9` Sync, increments Boost streak)
   - `|delta| ≤ 155 ms` → **Good** (`+3.5` Sync, resets Perfect streak)
   - Otherwise or double-tapping an already-judged beat → **Miss** (`-11` Sync, displays `EARLY` / `LATE` / `DOUBLE`)
3. **10 Perfects in a row** triggers **Chundan Surge** (`3.2 s` turbo speed multiplier, `100%` Sync, golden oar spray, speed lines, conch horn swell, and roaring crowd).

## Module Breakdown
- `src/main.js` — Keyboard (`Space`, `Arrows`, `WASD`, `Esc`/`P`, `M`, `R`), mouse, and multi-touch pointer bindings.
- `src/game.js` — `RACES` (Race 1 Morning 96 BPM, Race 2 Golden Hour 112 BPM, Race 3 Twilight 128 BPM), state machine (`menu`, `tutorial`, `countdown`, `racing`, `paused`, `finished`), overtake callouts, boat-to-boat separation, confetti bursts, and `localStorage` persistence.
- `src/boat.js` — *Chundan Vallam* lateral steering, Sync-driven velocity curve, stability wobble, boost timer, obstacle penalty, and oar phase.
- `src/rivals.js` — 2 AI rival snake boats (*Pulinkunnu Jade* & *Champakulam Red*) with organic pacing variance and look-ahead hazard dodging.
- `src/obstacles.js` — Deterministic Mulberry32 seeded floating teak logs & sweeping cross-waves (always keeping at least one clear navigable lane per row).
- `src/renderer.js` — Side-angled emerald/golden/twilight backwaters, 16-rower animated boats, lotuses, palms, pavilions, cheering crowd, glowing *vilakku* lamps (Race 3), beat highway, minimap, and procedural **Onam Pookalam** canvas renderer.
- `src/ui.js` — Accessible HUD, interactive race cards with trophies & unlocks, tutorial, pause, and finish results screen.
- `src/audio.js` — Pure procedural Web Audio synthesizer with zero copyrighted assets.
