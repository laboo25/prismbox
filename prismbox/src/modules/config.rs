use anyhow::{Context, Result};
use directories::ProjectDirs;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ThemePreference {
    Light,
    Dark,
    System,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppConfig {
    pub download_dir: String,
    pub yt_dlp_path: String,
    pub gallery_dl_path: String,
    pub ffmpeg_path: String,
    pub max_concurrent_downloads: u8,
    pub concurrent_fragments: u8,
    pub use_aria2c: bool,
    pub faststart_remux: bool,
    pub auto_remux_mp4: bool,
    pub embed_metadata: bool,
    pub idle_suspend_minutes: u16,
    pub theme: ThemePreference,
}

impl Default for AppConfig {
    fn default() -> Self {
        let default_download = directories::UserDirs::new()
            .and_then(|d| d.download_dir().map(|p| p.join("PrismBox")))
            .unwrap_or_else(|| PathBuf::from("./downloads"));

        Self {
            download_dir: default_download.to_string_lossy().to_string(),
            yt_dlp_path: String::new(),
            gallery_dl_path: String::new(),
            ffmpeg_path: String::new(),
            max_concurrent_downloads: 3,
            concurrent_fragments: 8,
            use_aria2c: false,
            faststart_remux: true,
            auto_remux_mp4: true,
            embed_metadata: true,
            idle_suspend_minutes: 15,
            theme: ThemePreference::System,
        }
    }
}

impl AppConfig {
    pub fn data_root() -> Result<PathBuf> {
        let dirs = ProjectDirs::from("app", "PrismBox", "PrismBox")
            .context("Could not resolve local application data directory")?;
        let root = dirs.data_local_dir().to_path_buf();
        fs::create_dir_all(&root)?;
        Ok(root)
    }

    pub fn config_path() -> Result<PathBuf> {
        Ok(Self::data_root()?.join("config.json"))
    }

    pub fn load() -> Result<Self> {
        let path = Self::config_path()?;
        if !path.exists() {
            let cfg = Self::default();
            cfg.save()?;
            return Ok(cfg);
        }
        let raw = fs::read_to_string(&path)?;
        let cfg = serde_json::from_str(&raw).unwrap_or_default();
        Ok(cfg)
    }

    pub fn save(&self) -> Result<()> {
        let path = Self::config_path()?;
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent)?;
        }
        let json = serde_json::to_string_pretty(self)?;
        fs::write(path, json)?;
        Ok(())
    }
}
