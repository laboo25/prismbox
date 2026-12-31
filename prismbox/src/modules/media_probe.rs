use serde::{Deserialize, Serialize};

use crate::registry::platform_registry::{detect_platform_from_url, PlatformId};
use crate::registry::tool_registry::ToolId;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum QualityPreset {
    Best,
    Fhd1080,
    AudioOnly,
    OriginalImages,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MediaRoute {
    pub platform: Option<PlatformId>,
    pub recommended_tool: ToolId,
    pub requires_ffmpeg_mux: bool,
    pub reason: String,
}

/// Routes a Facebook, Instagram, or X URL to the optimal free CLI tool.
/// Video/reels/spaces go to yt-dlp (+ ffmpeg muxing); photo albums/carousels go to gallery-dl.
pub fn classify_media_url(url: &str, quality: QualityPreset) -> MediaRoute {
    let lower = url.trim().to_lowercase();
    let platform = detect_platform_from_url(&lower).map(|p| p.id);

    if quality == QualityPreset::OriginalImages {
        return MediaRoute {
            platform,
            recommended_tool: ToolId::GalleryDl,
            requires_ffmpeg_mux: false,
            reason: "Original full-resolution images selected".to_string(),
        };
    }

    let looks_like_gallery = lower.contains("/p/")
        || lower.contains("/photo")
        || lower.contains("/posts/")
        || lower.contains("album")
        || lower.contains("/media");

    let looks_like_video = lower.contains("/reel")
        || lower.contains("/video")
        || lower.contains("fb.watch")
        || lower.contains("/watch")
        || lower.contains("/stories/")
        || lower.contains("/status/")
        || lower.contains("/spaces/");

    if looks_like_gallery && !looks_like_video {
        MediaRoute {
            platform,
            recommended_tool: ToolId::GalleryDl,
            requires_ffmpeg_mux: false,
            reason: "Multi-image post or gallery detected".to_string(),
        }
    } else {
        MediaRoute {
            platform,
            recommended_tool: ToolId::YtDlp,
            requires_ffmpeg_mux: quality != QualityPreset::AudioOnly,
            reason: "Video or mixed media stream routed to yt-dlp with ffmpeg muxing".to_string(),
        }
    }
}
