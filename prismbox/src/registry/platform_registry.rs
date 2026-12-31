use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum PlatformId {
    Facebook,
    Instagram,
    X,
}

impl PlatformId {
    pub fn as_str(&self) -> &'static str {
        match self {
            PlatformId::Facebook => "facebook",
            PlatformId::Instagram => "instagram",
            PlatformId::X => "x",
        }
    }

    pub fn from_slug(slug: &str) -> Option<Self> {
        match slug.trim().to_lowercase().as_str() {
            "facebook" | "fb" => Some(PlatformId::Facebook),
            "instagram" | "ig" => Some(PlatformId::Instagram),
            "x" | "twitter" => Some(PlatformId::X),
            _ => None,
        }
    }
}

#[derive(Debug, Clone)]
pub struct PlatformSpec {
    pub id: PlatformId,
    pub display_name: &'static str,
    pub home_url: &'static str,
    pub partition_prefix: &'static str,
    pub host_patterns: &'static [&'static str],
    pub default_video_tool: &'static str,
    pub default_gallery_tool: &'static str,
    pub supports_cookies: bool,
}

pub static PLATFORMS: &[PlatformSpec] = &[
    PlatformSpec {
        id: PlatformId::Facebook,
        display_name: "Facebook",
        home_url: "https://www.facebook.com/",
        partition_prefix: "fb",
        host_patterns: &["facebook.com", "fb.watch", "fb.com", "m.facebook.com"],
        default_video_tool: "yt-dlp",
        default_gallery_tool: "gallery-dl",
        supports_cookies: true,
    },
    PlatformSpec {
        id: PlatformId::Instagram,
        display_name: "Instagram",
        home_url: "https://www.instagram.com/",
        partition_prefix: "ig",
        host_patterns: &["instagram.com", "instagr.am", "www.instagram.com"],
        default_video_tool: "yt-dlp",
        default_gallery_tool: "gallery-dl",
        supports_cookies: true,
    },
    PlatformSpec {
        id: PlatformId::X,
        display_name: "X",
        home_url: "https://x.com/home",
        partition_prefix: "x",
        host_patterns: &["x.com", "twitter.com", "t.co", "mobile.twitter.com"],
        default_video_tool: "yt-dlp",
        default_gallery_tool: "gallery-dl",
        supports_cookies: true,
    },
];

pub fn get_platform(id: PlatformId) -> &'static PlatformSpec {
    PLATFORMS
        .iter()
        .find(|p| p.id == id)
        .expect("All PlatformId variants are registered")
}

pub fn detect_platform_from_url(url: &str) -> Option<&'static PlatformSpec> {
    let lower = url.trim().to_lowercase();
    PLATFORMS
        .iter()
        .find(|p| p.host_patterns.iter().any(|host| lower.contains(host)))
}
