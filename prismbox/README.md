# PrismBox v0.7.3

Lightweight, free, and open-source Windows desktop app built with **Rust** and **Slint**. Browse **Facebook**, **Instagram**, and **X** inside isolated multi-session sandboxes, control the frameless window in both Light & Dark themes, and download media at top speed using parallel fragments with **yt-dlp**, **gallery-dl**, and **ffmpeg**.

## Prerequisites (100% Free & Open Source)

- Windows 10/11 with Microsoft Edge WebView2 Runtime (built into Windows 11)
- Rust toolchain (`rustup` stable, `x86_64-pc-windows-msvc`)
- Installed on your `PATH` (or configured inside Settings):
  - `yt-dlp` — video, reels, live streams, and X spaces
  - `gallery-dl` — image posts, carousels, and profile media
  - `ffmpeg` — lossless stream muxing, remuxing, and audio extraction

## Folder Structure

```text
prismbox/
├── Cargo.toml
├── build.rs
├── src/
│   ├── main.rs                    # App entrypoint & Slint bindings
│   ├── registry/
│   │   ├── mod.rs
│   │   ├── version.rs             # Centralized APP_VERSION & build artifact name
│   │   ├── platform_registry.rs   # Facebook, Instagram, X rules & defaults
│   │   └── tool_registry.rs       # yt-dlp, gallery-dl, ffmpeg detection & command args
│   └── modules/
│       ├── mod.rs
│       ├── config.rs              # Persistent app settings
│       ├── sandbox.rs             # Per-session WebView2 isolation directories
│       ├── session_store.rs       # Session CRUD & RAM saver state
│       ├── media_probe.rs         # URL classifier & optimal tool router
│       └── downloader.rs          # Async CLI runner with live progress parsing
└── ui/
    ├── tokens.slint               # Global centralized design tokens (colors, type, spacing)
    ├── main.slint                 # Responsive root shell
    ├── components/                # Reusable Slint UI primitives
    └── views/                     # Browser, Downloader, Sessions, and Settings views
```

## Build & Run

```powershell
# Run in development
cargo run

# Build optimized lightweight Windows executable
cargo build --release

# Build with embedded WebView2 session support
cargo build --release --features webview
```

## Versioning

Version format strictly follows `major-update.new-feature.fix-bug` (currently `0.7.3`, Beta).
GitHub Actions (`.github/workflows/release.yml`) compiles the release binary and publishes `PrismBox-v{version}-windows-x64.exe` directly to GitHub Releases with unique tags automatically when a build succeeds.
