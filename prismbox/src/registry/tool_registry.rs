use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::process::Command;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum ToolId {
    YtDlp,
    GalleryDl,
    Ffmpeg,
}

impl ToolId {
    pub fn binary_name(&self) -> &'static str {
        match self {
            ToolId::YtDlp => "yt-dlp",
            ToolId::GalleryDl => "gallery-dl",
            ToolId::Ffmpeg => "ffmpeg",
        }
    }

    pub fn display_name(&self) -> &'static str {
        match self {
            ToolId::YtDlp => "yt-dlp",
            ToolId::GalleryDl => "gallery-dl",
            ToolId::Ffmpeg => "ffmpeg",
        }
    }

    pub fn license(&self) -> &'static str {
        match self {
            ToolId::YtDlp => "Unlicense",
            ToolId::GalleryDl => "GPL-2.0",
            ToolId::Ffmpeg => "LGPL-2.1 / GPL",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ToolStatus {
    pub id: ToolId,
    pub binary: String,
    pub found: bool,
    pub resolved_path: Option<String>,
    pub version: Option<String>,
}

/// Probes local PATH (or custom configured path) for a free open-source CLI tool.
pub fn probe_tool(id: ToolId, override_path: Option<&str>) -> ToolStatus {
    let candidate = override_path
        .filter(|s| !s.trim().is_empty())
        .map(PathBuf::from)
        .or_else(|| which::which(id.binary_name()).ok());

    let Some(path) = candidate.filter(|p| p.exists() || which::which(p).is_ok()) else {
        return ToolStatus {
            id,
            binary: id.binary_name().to_string(),
            found: false,
            resolved_path: None,
            version: None,
        };
    };

    let version_flag = match id {
        ToolId::Ffmpeg => "-version",
        _ => "--version",
    };

    let version = Command::new(&path)
        .arg(version_flag)
        .output()
        .ok()
        .and_then(|out| String::from_utf8(out.stdout).ok())
        .and_then(|text| text.lines().next().map(|l| l.trim().to_string()));

    ToolStatus {
        id,
        binary: id.binary_name().to_string(),
        found: true,
        resolved_path: Some(path.to_string_lossy().to_string()),
        version,
    }
}

pub fn probe_all(
    yt_dlp_path: Option<&str>,
    gallery_dl_path: Option<&str>,
    ffmpeg_path: Option<&str>,
) -> Vec<ToolStatus> {
    vec![
        probe_tool(ToolId::YtDlp, yt_dlp_path),
        probe_tool(ToolId::GalleryDl, gallery_dl_path),
        probe_tool(ToolId::Ffmpeg, ffmpeg_path),
    ]
}
