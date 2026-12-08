# Decodify: Super Mario World 1 Edition

**Decodify** is an industry-grade 2D Mario-style action platformer built in Phaser 3 + TypeScript for the **Decode December Hackathon 2026**. Race across 6 classic World 1 stages (`1-1` Overworld through `1-6` Boss Castle) featuring `?` Question Blocks, Breakable Bricks, Super/Fire/Star/1-Up Power-Ups, Warp Pipes & Piranha Plants, Shell Beetle Bowling, Winged Hoppers, Flagpole Height Bonuses + Fireworks, and AI-crafted Bonus Sectors with offline fallback.

## Quickstart

Requires **Node 22.12+ LTS** (`node -v`).

```bash
npm install
npm run dev
```

On Windows PowerShell, use `npm.cmd` if script execution policy blocks `npm`.

## Controls

| Action | Keys |
| :--- | :--- |
| Move | `A` / `D` or Left / Right |
| Jump / Double Jump | `Space`, `W`, `Z`, or Up |
| Primary Attack / Melee Deflect | `Left-Click` or `F` |
| Signature Superpower | `Right-Click` or `E` |
| Air / Ground Dash (Dodge Orbs) | `Shift`, `X`, or `J` |
| Drop Through Bridges / Enter Warp Pipes | `S` or Down |
| Tactical Hint (AI / Fallback) | `H` |
| Mute / Unmute Audio | `M` |
| Pause / Resume | `Esc` or `P` |
| Restart Stage | `R` (on Title screen: press `R` twice to reset save) |
| Live Physics Tuning Panel | `~` (backtick) |
| AI Bonus Sector Generator | `G` (on Stage Select; `O` toggles Offline Simulation) |
| Unlock All Stages (Judges) | `U` (on Stage Select) |

## Map 1: 6 Relay Stages & Playable Heroes

1. **`1-1` Morning Trail (*ভোরের পথ*)** — **Commander Morog** (*Harbor Scattergun · `[E]` Feather Volley*): Dawn breeze; collect toll coins & battle Syndicate Scouts (`Enforcer`) before passing the Core to Raja.
2. **`1-2` Canopy Highway (*জঙ্গল হাইওয়ে রিলে*)** — **Raja the Rider** (*BD-9 Pistol · `[E]` Lotus Wheel Barrage*): Crosswind gusts, rickshaw ramps, crumbling bridges, and Jolodoshu raiders.
3. **`1-3` Monsoon Crossing (*বর্ষার নদী ও ঘাট*)** — **Majhi Babu** (*Cryo Harpoon · `[E]` Kirtankhola Tidal Surge*): Heavy dusk rain, bobbing Guava Boats, river buoys, and freezing shots against Pirates & Smugglers.
4. **`1-4` Nightfall Ambush (*রাতের অন্ধকারে হামলা*)** — **Sundar the Bengal** (*Crimson Shamshir · `[E]` Royal Dash & Slash*): Midnight darkness with spotlight aura; slash to **deflect** nocturnal **Dengue-X Drone** shots!
5. **`1-5` Forgotten Ruins (*শালবন ও ভোরের কুয়াশা*)** — **Shalban Kankal** (*Terracotta Potka · `[E]` Spirit Beam*): Pre-dawn fog; bounce clay explosives, defeat Bone Raiders, and unlock the Gold Temple Seal.
6. **`1-6` Delta Breakpoint (*বদ্বীপের শেষ সীমানা*)** — **Capt. Karim** (*Port Flare Cannon · `[E]` Flare Broadside*): Stormy dawn boss arena against **Don Kalo-Bazar** blocking the city highway overpass!

## Audio, Art & AI Offline Fallback

- **HD Cel-Shaded Vector Engine (`src/core/hdArt.ts`)**: Anti-aliased Canvas2D sprites for all 7 Bangladeshi heroes, 8 weapons, 6 villains, and 12 cultural landmarks rendered cleanly at boot.
- **Audio (`scripts/generate-audio.ts`, `public/audio/`)**: 13 original CC0 PCM-synthesized WAV sound effects and music tracks, safely guarded by `AudioManager` (`src/core/audio.ts`).
- **AI Integration (`src/ai/service.ts`)**: Bilingual AI Story Director, dynamic NPC dialogue, tactical hints (`H`), and schema-validated AI Bonus Sector generator (`G`) using `src/ai/client.ts` (`/llm/v1`), with complete deterministic offline fallbacks (and `O` Offline Simulator toggle).

## Verification Scripts

```bash
npm run check      # Identity check, secret scan, validate, typecheck, unit tests, build
npm run validate   # Validate all level JSONs
npm run typecheck  # TypeScript check
npm test           # Vitest unit tests
npm run test:e2e   # Playwright end-to-end tests
```
