use anyhow::Result;
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use std::fs;
use uuid::Uuid;

use crate::modules::config::AppConfig;
use crate::modules::sandbox::{clear_sandbox_data, resolve_sandbox_paths};
use crate::registry::platform_registry::{get_platform, PlatformId};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum SessionState {
    Active,
    Background,
    Suspended,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SandboxSession {
    pub id: String,
    pub label: String,
    pub platform: PlatformId,
    pub current_url: String,
    pub state: SessionState,
    pub isolated_cookies: bool,
    pub mute_audio: bool,
    pub storage_mb: f32,
    pub created_at: DateTime<Utc>,
    pub last_active_at: DateTime<Utc>,
}

impl SandboxSession {
    pub fn new(platform: PlatformId, label: impl Into<String>) -> Result<Self> {
        let id = Uuid::new_v4().to_string();
        let spec = get_platform(platform);
        let _ = resolve_sandbox_paths(platform, &id)?;
        let now = Utc::now();
        Ok(Self {
            id,
            label: label.into(),
            platform,
            current_url: spec.home_url.to_string(),
            state: SessionState::Active,
            isolated_cookies: true,
            mute_audio: false,
            storage_mb: 0.0,
            created_at: now,
            last_active_at: now,
        })
    }
}

#[derive(Debug, Default, Serialize, Deserialize)]
pub struct SessionStore {
    pub active_session_id: Option<String>,
    pub sessions: Vec<SandboxSession>,
}

impl SessionStore {
    pub fn load() -> Result<Self> {
        let path = AppConfig::data_root()?.join("sessions.json");
        if !path.exists() {
            let mut store = Self::default();
            store.seed_defaults()?;
            store.save()?;
            return Ok(store);
        }
        let raw = fs::read_to_string(path)?;
        let store: Self = serde_json::from_str(&raw).unwrap_or_default();
        Ok(store)
    }

    pub fn save(&self) -> Result<()> {
        let path = AppConfig::data_root()?.join("sessions.json");
        let json = serde_json::to_string_pretty(self)?;
        fs::write(path, json)?;
        Ok(())
    }

    fn seed_defaults(&mut self) -> Result<()> {
        let ig = SandboxSession::new(PlatformId::Instagram, "Instagram Main")?;
        let fb = SandboxSession::new(PlatformId::Facebook, "Facebook Personal")?;
        let x = SandboxSession::new(PlatformId::X, "X Research")?;
        self.active_session_id = Some(ig.id.clone());
        self.sessions = vec![ig, fb, x];
        Ok(())
    }

    pub fn add_session(&mut self, platform: PlatformId, label: String) -> Result<SandboxSession> {
        let session = SandboxSession::new(platform, label)?;
        self.active_session_id = Some(session.id.clone());
        self.sessions.push(session.clone());
        self.save()?;
        Ok(session)
    }

    pub fn remove_session(&mut self, session_id: &str) -> Result<()> {
        if let Some(pos) = self.sessions.iter().position(|s| s.id == session_id) {
            let removed = self.sessions.remove(pos);
            let _ = clear_sandbox_data(removed.platform, &removed.id);
        }
        if self.active_session_id.as_deref() == Some(session_id) {
            self.active_session_id = self.sessions.first().map(|s| s.id.clone());
        }
        self.save()?;
        Ok(())
    }

    pub fn toggle_suspend(&mut self, session_id: &str) -> Result<()> {
        if let Some(s) = self.sessions.iter_mut().find(|s| s.id == session_id) {
            s.state = match s.state {
                SessionState::Suspended => SessionState::Background,
                _ => SessionState::Suspended,
            };
        }
        self.save()?;
        Ok(())
    }
}
