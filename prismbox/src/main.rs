// Prevents a black terminal/console window from opening behind the GUI on Windows.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod modules;
mod registry;

use anyhow::Result;
use slint::winit_030::{winit, WinitWindowAccessor};
use slint::{ComponentHandle, SharedString};
use std::sync::{Arc, Mutex};

use crate::modules::config::AppConfig;
use crate::modules::media_probe::{classify_media_url, QualityPreset};
use crate::modules::session_store::SessionStore;
use crate::registry::platform_registry::PlatformId;
use crate::registry::tool_registry::probe_all;
use crate::registry::version::{display_version, windows_release_artifact, APP_NAME};

slint::include_modules!();

#[tokio::main]
async fn main() -> Result<()> {
    // Ensure winit backend is active so native OS drag_window / drag_resize_window work smoothly.
    let _ = slint::BackendSelector::new()
        .backend_name("winit".into())
        .select();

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

    // Native OS frameless window dragging (smooth 144Hz, Aero Snap, multi-monitor DPI safe)
    {
        let weak = window.as_weak();
        window.on_start_window_drag(move || {
            if let Some(ui) = weak.upgrade() {
                if ui.window().is_maximized() {
                    ui.window().set_maximized(false);
                    ui.set_is_maximized(false);
                }
                ui.window().with_winit_window(|win: &winit::window::Window| {
                    let _ = win.drag_window();
                });
            }
        });
    }

    // Native OS frameless edge & corner resizing
    {
        let weak = window.as_weak();
        window.on_start_window_resize(move |dir_slug| {
            if let Some(ui) = weak.upgrade() {
                if ui.window().is_maximized() {
                    return;
                }
                let dir = match dir_slug.as_str() {
                    "w" => winit::window::ResizeDirection::West,
                    "e" => winit::window::ResizeDirection::East,
                    "s" => winit::window::ResizeDirection::South,
                    "sw" => winit::window::ResizeDirection::SouthWest,
                    "se" => winit::window::ResizeDirection::SouthEast,
                    "n" => winit::window::ResizeDirection::North,
                    "nw" => winit::window::ResizeDirection::NorthWest,
                    "ne" => winit::window::ResizeDirection::NorthEast,
                    _ => return,
                };
                ui.window().with_winit_window(|win: &winit::window::Window| {
                    let _ = win.drag_resize_window(dir);
                });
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
