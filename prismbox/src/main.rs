// Prevents a black terminal/console window from opening behind the GUI on Windows.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod modules;
mod registry;

use anyhow::Result;
use slint::{ComponentHandle, SharedString};
use std::sync::{Arc, Mutex};

use crate::modules::config::AppConfig;
use crate::modules::media_probe::{classify_media_url, QualityPreset};
use crate::modules::session_store::SessionStore;
use crate::registry::platform_registry::PlatformId;
use crate::registry::tool_registry::probe_all;
use crate::registry::version::{display_version, windows_release_artifact, APP_NAME};

slint::include_modules!();

#[cfg(windows)]
fn start_win32_nc_action(window: &slint::Window, hit_test: usize) {
    use raw_window_handle::{HasWindowHandle, RawWindowHandle};

    #[link(name = "user32")]
    extern "system" {
        fn ReleaseCapture() -> i32;
        fn SendMessageW(hwnd: isize, msg: u32, wparam: usize, lparam: isize) -> isize;
    }

    const WM_NCLBUTTONDOWN: u32 = 0x00A1;

    if let Ok(handle) = window.window_handle().window_handle() {
        if let RawWindowHandle::Win32(win32) = handle.as_raw() {
            let hwnd = win32.hwnd.get();
            unsafe {
                let _ = ReleaseCapture();
                let _ = SendMessageW(hwnd, WM_NCLBUTTONDOWN, hit_test, 0);
            }
        }
    }
}

#[cfg(not(windows))]
fn start_win32_nc_action(_window: &slint::Window, _hit_test: usize) {}

#[tokio::main]
async fn main() -> Result<()> {
    let config = Arc::new(Mutex::new(AppConfig::load()?));
    let store = Arc::new(Mutex::new(SessionStore::load()?));

    let window = MainWindow::new()?;
    window.set_app_title(SharedString::from(APP_NAME));
    window.set_app_version(SharedString::from(display_version()));
    window.set_release_artifact(SharedString::from(windows_release_artifact()));

    // Detect local free CLI binaries (yt-dlp, gallery-dl, ffmpeg)
    {
        let cfg = config.lock().unwrap();
        let statuses = probe_all(
            Some(&cfg.yt_dlp_path),
            Some(&cfg.gallery_dl_path),
            Some(&cfg.ffmpeg_path),
        );
        window.set_ytdlp_ready(statuses.iter().any(|s| s.binary == "yt-dlp" && s.found));
        window.set_gallerydl_ready(statuses.iter().any(|s| s.binary == "gallery-dl" && s.found));
        window.set_ffmpeg_ready(statuses.iter().any(|s| s.binary == "ffmpeg" && s.found));
        window.set_concurrent_fragments(cfg.concurrent_fragments as i32);
    }

    // Custom frameless window controls
    {
        let weak = window.as_weak();
        window.on_minimize_window(move || {
            if let Some(ui) = weak.upgrade() {
                ui.window().set_minimized(true);
            }
        });
    }

    {
        let weak = window.as_weak();
        window.on_toggle_maximize(move || {
            if let Some(ui) = weak.upgrade() {
                let next = !ui.window().is_maximized();
                ui.window().set_maximized(next);
                ui.set_is_maximized(next);
            }
        });
    }

    {
        let weak = window.as_weak();
        window.on_close_window(move || {
            if let Some(ui) = weak.upgrade() {
                let _ = ui.hide();
            }
        });
    }

    // Native Win32 frameless window dragging (HTCAPTION = 2; supports Aero Snap & smooth DPI moves)
    {
        let weak = window.as_weak();
        window.on_start_window_drag(move || {
            if let Some(ui) = weak.upgrade() {
                if ui.window().is_maximized() {
                    ui.window().set_maximized(false);
                    ui.set_is_maximized(false);
                }
                start_win32_nc_action(ui.window(), 2);
            }
        });
    }

    // Native Win32 8-direction frameless resizing
    {
        let weak = window.as_weak();
        window.on_start_window_resize(move |dir_slug| {
            if let Some(ui) = weak.upgrade() {
                if ui.window().is_maximized() {
                    return;
                }
                let hit_test: usize = match dir_slug.as_str() {
                    "w" => 10,  // HTLEFT
                    "e" => 11,  // HTRIGHT
                    "n" => 12,  // HTTOP
                    "nw" => 13, // HTTOPLEFT
                    "ne" => 14, // HTTOPRIGHT
                    "s" => 15,  // HTBOTTOM
                    "sw" => 16, // HTBOTTOMLEFT
                    "se" => 17, // HTBOTTOMRIGHT
                    _ => return,
                };
                start_win32_nc_action(ui.window(), hit_test);
            }
        });
    }

    // Create sandbox session callback
    {
        let store_ref = Arc::clone(&store);
        window.on_create_session(move |platform_slug, label| {
            if let Some(platform) = PlatformId::from_slug(platform_slug.as_str()) {
                let mut guard = store_ref.lock().unwrap();
                let _ = guard.add_session(platform, label.to_string());
            }
        });
    }

    // Probe URL callback for automatic tool routing
    {
        let weak = window.as_weak();
        window.on_probe_media_url(move |url| {
            let route = classify_media_url(url.as_str(), QualityPreset::Best);
            if let Some(ui) = weak.upgrade() {
                ui.set_detected_tool(SharedString::from(route.recommended_tool.display_name()));
            }
        });
    }

    window.run()?;
    Ok(())
}
