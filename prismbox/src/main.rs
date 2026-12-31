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

    {
        let weak = window.as_weak();
        window.on_move_window_by(move |dx, dy| {
            if let Some(ui) = weak.upgrade() {
                if ui.window().is_maximized() {
                    return;
                }
                let scale = ui.window().scale_factor();
                let pos = ui.window().position();
                let next_x = pos.x + (dx * scale).round() as i32;
                let next_y = pos.y + (dy * scale).round() as i32;
                ui.window().set_position(slint::PhysicalPosition::new(next_x, next_y));
            }
        });
    }

    {
        let weak = window.as_weak();
        window.on_resize_window_by(move |dw, dh| {
            if let Some(ui) = weak.upgrade() {
                if ui.window().is_maximized() {
                    return;
                }
                let scale = ui.window().scale_factor();
                let size = ui.window().size();
                let min_w = (720.0 * scale) as u32;
                let min_h = (520.0 * scale) as u32;
                let next_w = (size.width as i32 + (dw * scale).round() as i32).max(min_w as i32) as u32;
                let next_h = (size.height as i32 + (dh * scale).round() as i32).max(min_h as i32) as u32;
                ui.window().set_size(slint::PhysicalSize::new(next_w, next_h));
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
