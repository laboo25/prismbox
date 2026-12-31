# PrismBox Beta Roadmap (`v0.4.0`)

Version convention: `major-update.new-feature.fix-bug`
Current version: **`0.4.0`** (Beta)
Release artifact: `PrismBox-v0.4.0-windows-x64.exe` (published directly to GitHub Releases with unique tags, zero GitHub Artifacts)

## Beta Phases
- [x] Custom frameless window control bar (`Minimize`, `Maximize/Restore`, `Close`) in Light & Dark themes
- [x] Superfast multi-fragment download manager (`--concurrent-fragments`, `aria2c` option, `ffmpeg -movflags +faststart`, bounded Tokio queue)
- [x] Direct GitHub Release CI workflow (`windows-latest` → unique tag → `PrismBox-v0.4.0-windows-x64.exe`)
- [x] Full-space Home layout (removed bottom bar & separate Sessions tab; Download & Settings moved to top bar)
- [x] Persistent sandbox logins + OS keyring credential vault (`prismbox/src/modules/credential_vault.rs`)
- [x] Modern minimal flat 2027-style app icon (`prismbox/assets/prismbox-icon.svg`)
- [ ] Live Windows WebView2 HWND embedding bound directly to Slint viewport bounds (`--features webview`)
- [ ] Automatic Netscape `cookies.txt` sync from each isolated WebView2 sandbox to `yt-dlp` and `gallery-dl`
