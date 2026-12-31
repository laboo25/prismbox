use anyhow::Result;
use std::fs;
use std::path::{Path, PathBuf};

use crate::modules::config::AppConfig;
use crate::registry::platform_registry::PlatformId;

/// Manages isolated per-session storage directories for Windows WebView2 sandboxes.
/// Each session gets separate cookies, IndexedDB, localStorage, and HTTP cache.
#[derive(Debug, Clone)]
pub struct SandboxPaths {
    pub root: PathBuf,
    pub webview_data_dir: PathBuf,
    pub cache_dir: PathBuf,
    pub cookie_export_path: PathBuf,
}

pub fn resolve_sandbox_paths(platform: PlatformId, session_id: &str) -> Result<SandboxPaths> {
    let safe_id: String = session_id
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_')
        .collect();

    let root = AppConfig::data_root()?
        .join("sandboxes")
        .join(platform.as_str())
        .join(safe_id);

    let paths = SandboxPaths {
        webview_data_dir: root.join("EBWebView"),
        cache_dir: root.join("cache"),
        cookie_export_path: root.join("cookies.txt"),
        root,
    };

    fs::create_dir_all(&paths.webview_data_dir)?;
    fs::create_dir_all(&paths.cache_dir)?;

    Ok(paths)
}

/// Clears transient cache and cookies without deleting the session record.
pub fn clear_sandbox_data(platform: PlatformId, session_id: &str) -> Result<()> {
    let paths = resolve_sandbox_paths(platform, session_id)?;
    if paths.webview_data_dir.exists() {
        fs::remove_dir_all(&paths.webview_data_dir)?;
    }
    if paths.cache_dir.exists() {
        fs::remove_dir_all(&paths.cache_dir)?;
    }
    if paths.cookie_export_path.exists() {
        fs::remove_file(&paths.cookie_export_path)?;
    }
    fs::create_dir_all(&paths.webview_data_dir)?;
    fs::create_dir_all(&paths.cache_dir)?;
    Ok(())
}

/// Computes total disk footprint of a sandbox directory in bytes.
pub fn directory_size_bytes(path: &Path) -> u64 {
    let Ok(entries) = fs::read_dir(path) else {
        return 0;
    };
    let mut total = 0u64;
    for entry in entries.flatten() {
        let p = entry.path();
        if p.is_dir() {
            total += directory_size_bytes(&p);
        } else if let Ok(meta) = entry.metadata() {
            total += meta.len();
        }
    }
    total
}
