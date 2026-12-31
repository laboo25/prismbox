# PrismBox Alpha Roadmap (`v0.1.0`)

Version convention: `major-update.new-feature.fix-bug`
Current version: **`0.1.0`** (Alpha)
Release artifact: `PrismBox-v0.1.0-windows-x64.zip`

## Phase 1 — Core Architecture & Registries
- [x] Separate Rust + Slint desktop project in `/prismbox/`
- [x] Centralized version registry (`src/registry/version.rs` & `src/registry/versionRegistry.ts`)
- [x] Platform registry for Facebook, Instagram, and X
- [x] Free open-source tool registry (`yt-dlp`, `gallery-dl`, `ffmpeg`)

## Phase 2 — Sandbox Engine & Persistence
- [x] Per-session isolated WebView2 data directories (`%LOCALAPPDATA%\PrismBox\sandboxes\`)
- [x] Session store with create, remove, suspend/wake RAM saver, and cache wipe
- [x] Persistent configuration module (`config.rs`)

## Phase 3 — Best-Quality Media Downloader
- [x] Smart URL classifier routing videos/reels to `yt-dlp` and galleries/carousels to `gallery-dl`
- [x] Lossless stream muxing and MP4 remux integration via `ffmpeg`
- [x] Safe parameterized CLI runner (no shell string injection) with live progress parsing

## Phase 4 — Centralized UI Tokens & Interactive Simulator
- [x] Global Slint design tokens (`prismbox/ui/tokens.slint`) and reusable components
- [x] Global simulator tokens (`src/styles/tokens.css`) with Light/Dark theme support
- [x] Fully responsive interactive React simulator (`src/`) matching the Rust + Slint architecture
- [x] Automatic GitHub Release workflow (`.github/workflows/release.yml`)

## Status
All **Alpha v0.1.0** phases are complete. You can now proceed to **`beta.md`** (`v0.2.0`) for embedded WebView2 rendering, automated cookie bridge, and installer packaging.
