# PrismBox Beta Roadmap (`v0.7.4`)

Version convention: `major-update.new-feature.fix-bug`
Current version: **`0.7.4`** (Beta)
Release artifact: `PrismBox-v0.7.4-windows-x64.exe` (published directly to GitHub Releases with unique tags, zero GitHub Artifacts)

## Beta Phases
- [x] Custom frameless window control bar (`Minimize`, `Maximize/Restore`, `Close`) in Light & Dark themes
- [x] Superfast multi-fragment download manager (`--concurrent-fragments`, `aria2c` option, `ffmpeg -movflags +faststart`, bounded Tokio queue)
- [x] Direct GitHub Release CI workflow (`windows-latest` → unique tag → `PrismBox-v0.7.4-windows-x64.exe`)
- [x] Full-space Home layout (removed bottom bar & separate Sessions tab; Download & Settings moved to top bar)
- [x] Persistent sandbox logins + OS keyring credential vault (`prismbox/src/modules/credential_vault.rs`)
- [x] Modern minimal flat 2027-style app icon (`prismbox-icon.ico` multi-size, `prismbox-icon.png`, `prismbox-icon.svg`)
- [x] Fixed Windows console popup (`windows_subsystem = "windows"`) & embedded Win32 `.ico` via `winresource`
- [x] Migrated all simulator UI icons to free open-source Remix Icon (`@remixicon/react`)
- [x] Frameless drag-to-move, double-click maximize/restore, and edge/corner resizing in Slint + simulator
- [x] Switched dark theme tokens to pure neutral charcoal grey (`#121212` / `#1C1C1C` / `#262626`, no bluish tint)
- [x] Single unified 42px top bar combining app icon, Home, site tabs, Download, Settings, theme toggle, and window controls
- [x] Fixed Slint top bar right-edge alignment, transparent cropped app icon, structured views, and embedded 18 official Remix Icon SVGs (`prismbox/assets/icons/*.svg`)
- [x] Fixed frameless window moving/resizing using stable Slint 1.9 `raw-window-handle-06` + native Win32 `ReleaseCapture`/`SendMessageW(WM_NCLBUTTONDOWN)` for full-bar drag and all 8 resize directions (`n`, `s`, `e`, `w`, `nw`, `ne`, `sw`, `se`)
- [ ] Live Windows WebView2 HWND embedding bound directly to Slint viewport bounds (`--features webview`)
- [ ] Automatic Netscape `cookies.txt` sync from each isolated WebView2 sandbox to `yt-dlp` and `gallery-dl`
