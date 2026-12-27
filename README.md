# 🚣 Vallam Rhythm — Kerala Snake Boat Race (`Vallam Kali`)

> **Row a traditional *Chundan Vallam* snake boat to the live beat of the Chenda drum through Kerala's emerald backwaters — built for Onam!**

Submitted for **Round 2 — Festival-Based Game Development Challenge** *(Team Unstop Igniters Club, SRM University-AP · 27 December 2026)*.

[![Zero Build Step](https://img.shields.io/badge/build%20step-none-4ce0a0?style=for-the-badge)](index.html)
[![Vanilla JS](https://img.shields.io/badge/JavaScript-ES%20Modules-f4c95d?style=for-the-badge&logo=javascript&logoColor=1f1202)](src/main.js)
[![Web Audio API](https://img.shields.io/badge/Audio-Web%20Audio%20API-f08a24?style=for-the-badge)](src/audio.js)
[![License: MIT](https://img.shields.io/badge/License-MIT-d94646?style=for-the-badge)](LICENSE)

---

## Live Links

- **Deployed Game Link:** https://aadrsh404.github.io/vallam-rhythm/
- **Public GitHub Repository:** https://github.com/aadrsh404/vallam-rhythm

---

## Screenshots

| Start Menu & Race Selector | Race 1 — Aranmula Morning (96 BPM) |
| :---: | :---: |
| ![Start Menu](docs/screenshots/menu.png) | ![Race 1 Gameplay](docs/screenshots/race1-gameplay.png) |

| Race 3 — Twilight Finale & Chundan Surge Boost (128 BPM) | Finish Screen — Procedural Onam Pookalam |
| :---: | :---: |
| ![Race 3 Twilight Boost](docs/screenshots/race3-twilight.png) | ![Onam Pookalam Finish](docs/screenshots/results-pookalam.png) |

---

## Project Overview & Objectives

**Vallam Rhythm** transforms **Kerala's iconic Onam snake boat race (*Vallam Kali*)** into a high-energy, audio-clock-synchronized **2D rhythm-racing browser game**.

In real *Vallam Kali*, speed does not come from a single oarsman — it comes from **dozens of rowers pulling in perfect unison** to the chant of the *Vanchipattu* boat song and the pulse of percussion. In **Vallam Rhythm**, that exact cultural truth drives every frame of gameplay:

- **Speed comes from rhythm:** Hit `Space` (or tap `ROW` / canvas) on the beat to charge your **Crew Sync meter**, propelling your boat straight and fast.
- **Desync hurts stability:** Missing beats drops Sync, slows your boat, and causes visible hull wobble and slightly ragged oars.
- **Steer through hazards:** Guide your long *Chundan Vallam* past floating teak logs and sweeping cross-waves against **2 AI rival boats**.
- **Unleash *Chundan Surge*:** Chain **10 Perfect strokes in a row** for a golden turbo boost with roaring crowd cheers!

---

## Festival Theme & Concept

Every visual and sonic element celebrates **Onam & Kerala's *Vallam Kali*** tradition:

- **Three escalating races** progressing across a single festival day:
  1. **Race 1 — *Aranmula Morning* (`96 BPM`)**: Sunlit emerald backwaters, drifting lotuses, and a classic marigold *Pookalam*.
  2. **Race 2 — *Punnamada Clash* (`112 BPM`)**: Warm golden-hour amber waters, faster percussion, tighter obstacles, stronger AI crews, and a golden-lotus *Pookalam*.
  3. **Race 3 — *Onam Grand Finale* (`128 BPM`)**: Twilight festival river illuminated by **glowing brass *vilakku* oil lamps** lining both shores, peak crowd energy, and a royal-twilight *Pookalam*.
- **Authentic details:** Side-angled *Chundan Vallam* hulls with upturned *amarakkam* sterns, brass finials, golden *mutthukuda* umbrellas, **16 animated synchronized rowers**, rear steering oar (*adankay*), swaying coconut palms, thatched Kerala pavilions, Onam bunting flags, cheering crowds, and a multi-ring procedural **Onam Pookalam** on the finish screen!
- **100% original procedural audio:** Zero copyrighted songs or external audio clips. All Chenda, Maddalam, Elathalam cymbal grooves, Vanchipattu-inspired pentatonic motifs, oar splashes, boost conch horn, and crowd cheers are synthesized live using the **Web Audio API**.

---

## Key Features & Gameplay Mechanics

### Core Rhythm-Racing Loop
- **Audio-Clock Synchronization (`AudioContext.currentTime`):** Both look-ahead drum scheduling and player input judging share one drift-free clock.
- **Visual Beat Highway:** Converging Chenda beat markers, a pulsing center `HIT` drum ring, **10 golden boost pips**, and instant `PERFECT!` / `GOOD` / `MISS` (`EARLY` / `LATE` / `DOUBLE`) feedback.
- **Timing Windows:** `±78 ms` (**Perfect**), `±155 ms` (**Good**), outside window or double-tap (**Miss**).
- **Crew Sync Meter (`0–100%`):** Directly scales forward speed, steering responsiveness, hull stability wobble, and rower unison.
- **Chundan Surge Boost:** 10 consecutive Perfects trigger a `3.2s` turbo surge with speed lines, golden oar spray, conch horn, and roaring crowd ambience.
- **Obstacle Course & 2 AI Rivals:** Deterministic seeded layouts guarantee at least one clear lane per row while *Pulinkunnu Jade* and *Champakulam Red* actively dodge hazards and pace organically.
- **Progression & Persistence:** Finishing Race 1 unlocks Race 2; finishing Race 2 unlocks Race 3. Best times, best placements, trophies (`🏆`), and unlocked races persist in `localStorage`. *(An `"unlock all races"` quick-link is also included on the Start Menu for evaluators.)*
- **Celebration Juice:** Dynamic `OVERTAKE!` / `TAKING THE LEAD!` crowd callouts, boat-to-boat separation, soft camera shake, and falling marigold confetti petals on finish!
- **Complete UX & Mobile Support:** Start menu, quick tutorial, `3–2–1` Chenda countdown, pause, restart, mute, results breakdown (time, best, accuracy %, max streak, P/G/M counts), responsive canvas, and thumb-friendly mobile touch buttons.

---

## Controls

| Action | Desktop | Mobile / Touch |
| --- | --- | --- |
| Row on the beat | `Space` (or click canvas) | `ROW` button (or tap canvas) |
| Steer Left / Right | `←` / `→` or `A` / `D` | `◀` / `▶` buttons |
| Pause / Resume | `Esc` or `P` | Pause button |
| Mute / Unmute | `M` | Sound button |
| Quick Restart | `R` | Pause → Restart |

---

## Technology Stack & Tools

- **Markup & Styling:** HTML5, CSS3 (responsive glassmorphic Kasavu-gold UI, safe-area inset support)
- **Language & Architecture:** Vanilla JavaScript (ES Modules, **no build step**, zero runtime dependencies)
- **Graphics:** HTML5 Canvas 2D (DPR-scaled responsive rendering + procedural Onam Pookalam)
- **Audio:** Native Web Audio API (look-ahead percussion scheduler + live synthesis)
- **Persistence:** Browser `localStorage`
- **Hosting / CI:** GitHub Pages + automated [`.github/workflows/pages.yml`](.github/workflows/pages.yml)

---

## System Architecture & Project Structure

```text
vallam-rhythm/
├── .github/workflows/
│   └── pages.yml               # Zero-build GitHub Pages deployment workflow
├── docs/
│   ├── architecture.md         # Audio-clock sync, physics & Mermaid architecture diagram
│   └── screenshots/            # Real captured 1280×720 gameplay screenshots
│       ├── menu.png
│       ├── race1-gameplay.png
│       ├── race3-twilight.png
│       └── results-pookalam.png
├── styles/
│   └── main.css                # Responsive Kasavu-gold & emerald backwaters UI
├── src/
│   ├── main.js                 # Bootstrap, keyboard, mouse & multi-touch bindings
│   ├── game.js                 # Race configs (1–3), state machine, progression & storage
│   ├── rhythm.js               # Audio-clock beat scheduler, windows, streak & boost
│   ├── boat.js                 # Chundan Vallam physics, Sync meter & stability wobble
│   ├── rivals.js               # 2 AI rival snake boats with obstacle avoidance
│   ├── obstacles.js            # Seeded floating logs, cross-waves & collisions
│   ├── renderer.js             # Side-angled river, 16-rower boats, beat UI & Pookalam
│   ├── ui.js                   # HUD, race cards, tutorial, pause & results overlays
│   └── audio.js                # Procedural Chenda/Maddalam/Elathalam & crowd synthesizer
├── index.html                  # Zero-build entry point
├── README.md                   # Complete project documentation
└── LICENSE                     # MIT License
```

For deeper technical details and diagrams, see [`docs/architecture.md`](docs/architecture.md).

---

## Installation, Setup & Execution

No `npm install` or build step required! Just serve the repository root over HTTP(S):

```bash
git clone https://github.com/aadrsh404/vallam-rhythm.git
cd vallam-rhythm

# Option 1: Python 3
python -m http.server 8000

# Option 2: Node.js
npx serve .
```

Open `http://localhost:8000` in your browser.

### Verification Checks
```bash
# Syntax-check every ES module
for f in src/*.js; do node --check "$f"; done
```

### Deploy on GitHub Pages
1. Push this repository to GitHub (public repository, branch `main`).
2. Open **Settings → Pages → Build and deployment → Source**.
3. Choose **Deploy from a branch** → `main` / `/ (root)` → **Save** *(or select **GitHub Actions** to use `.github/workflows/pages.yml`)*.
4. Your live URL will be published automatically in ~30 seconds!

---

## Credits & Originality

- **All code, procedural Canvas artwork, Pookalam generator, and Web Audio sound synthesis:** Created from scratch for Round 2 (27 December 2026).
- **External assets, copyrighted songs, or third-party game frameworks:** **None** (100% vanilla web APIs).
- **Cultural Inspiration:** Kerala's traditional *Vallam Kali* (Nehru Trophy / Aranmula Boat Race) and Onam *Pookalam* floral art.

---

## License

Released under the [MIT License](LICENSE).
